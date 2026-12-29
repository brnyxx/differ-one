import { escapeHtml as h, ext, source } from './public/text.js'
import { reels, programmeFor } from './reel.js'
import { coverStory, fridayPlan } from './public/reel-discovery.js'
import { cutCode, makeCut } from './public/reel-cut-model.js'
import { openingPair } from './public/reel-model.js'
import { festivalEntry } from './public/reel-festival.js'
import { entryView, nFilms, film, brand, arrow } from './public/reel-view.js'

export const logo = `<svg class="wordmark" viewBox="0 0 153 29" fill="currentColor" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="THE ONE">
<path d="M0 1h22v6h-7v21H7V7H0zM24 1h8v10h6V1h8v27h-8V17h-6v11h-8zM49 1h19v6H57v4h10v6H57v5h11v6H49zM79 10Q79 0 90.8 0T103 10v9q0 10-12 10T79 19Zm8 0v9q0 4 4 4t4-4v-9q0-4-4-4t-4 4ZM106 1h8l7 14V1h7.4v27h-8L113 14v14h-7zM132 1h20v6h-12v4h11v6h-11v5h12v6h-20z" fill-rule="evenodd"/></svg>`
function waiting(edition, week) {
  return `<section class="empty" role="status">
    <p class="edition">${h(edition.name)} · ${h(week)} 기준</p>
    <h1 id="headline">아직 한 편을<br>고를 수 없어요<span class="ink">.</span></h1>
    <p class="dek">최근 4주간의 영화 목록을 모두 확인하지 못했거나, 한 편만 남는 답변을 찾지 못했어요.</p>
    <p>새 기록이 들어오면 다시 찾아볼게요. 지금은 <a href="${source('q', edition.slug)}" ${ext}>GenRank에서 실제 답변</a>을 확인할 수 있어요.</p>
    <a href="" class="primary">다시 확인하기</a></section>`
}

export function reelPage(topic, path, archive = '') {
  const issues = programmeFor(topic)
  const issue = issues.has(path) ? { ...issues.get(path), routes: [...issues.keys()], archive } : undefined
  const guided = issue && path !== '/reel/korean'
  const edition = issue || reels.find((entry) => entry.path === path)
  if (!edition) return
  const sample = issue?.rows[issue.start]
  const pair = issue && openingPair(issue)
  const feature = issue && coverStory(issue)
  const name = edition.name
  const week = topic.week
  const others = Array.from(issues.values()).filter((entry) => entry.path !== path)
  const desc = feature
    ? `본 영화는 빼고 금요일마다 볼 영화와 관람처를 찾아보세요. GenRank가 모은 AI 답변 ${issue.rows.length}개 중 ${feature.count}개에 나온 〈${issue.films[feature.slug].name}〉. 이 영화가 빠진 한 번의 기록으로 금요 상영표를 만들어요.`
    : pair
    ? `본 영화로 금요 영화제를 열어 보세요. ${pair.a.director} 감독의 두 영화 중 한 편만 바꿔도 상영표가 ${pair.gap}주 달라져요. GenRank가 기록한 AI 답변 ${issue.rows.length}개에서 한 편씩 찾아요.`
    : sample
    ? `${sample.titles.map((key) => '〈' + issue.films[key].name + '〉').join(', ')}. 다 본 영화라면, 같은 질문에 AI가 답한 ${issue.rows.length}개 목록에서 딱 한 편만 더 나온 날을 찾아보세요. GenRank 기록과 관람처를 함께 보여 드려요.`
    : `${name} 추천을 받았는데 이미 다 보셨나요? GenRank에 기록된 4주간의 AI 답변에서 본 영화를 지우고 남은 한 편을 찾아보세요.`
  const category = issue?.category || topic.questions.find((q) => q.slug === edition.slug)?.category
  const state = issue ? `<script type="application/json" id="reel-data">${JSON.stringify(issue).replaceAll('<', '\\u003c')}</script>` : ''
  return {
    path, reel: true, art: 'movie', coverFile: edition.cover, ready: !!issue, week, desc,
    title: guided ? '남은 한 편 · ' + (path === '/' ? '본 영화로 만드는 금요 영화제' : name + ' · 금요일에 볼 영화 찾기') : '남은 한 편 · ' + name + (sample && path !== '/reel/korean' ? ' ' + nFilms(sample.titles.length) + ', 다 보셨어요?' : ''),
    body: `<div id="stage"${guided ? ' data-festival' : ''}>${guided ? festivalEntry(issue, pair, feature) : issue ? entryView(issue) : waiting(edition, week)}</div>
      ${others.length ? `<nav class="more-issues" aria-label="다른 추천 목록">
        <h2>다른 목록에서 찾기</h2>
        ${others.map((entry) => `<a href="${entry.path}${archive}">${h(entry.name)} <span aria-hidden="true">↗</span></a>`).join('')}
      </nav>` : ''}
      ${state}`,
    footer: `<div class="links">
        <a href="${source('q', edition.slug)}" ${ext}>출처: GenRank.com ↗</a>
        <time datetime="${week}">${week} 기준 4주</time>
        ${category ? `<a href="${source('c', category)}" ${ext}>영화 분류 ↗</a>` : ''}
      </div><div class="links">
        ${issue ? `<a href="/q/${h(issue.slug)}?week=${week}">질문별 기록</a>${category ? `<a href="/c/${h(category)}?week=${week}">분류별 기록</a>` : ''}` : ''}
        ${path === '/' && week > '2026-12-27' ? '<a href="/?week=2026-12-27#special">12월 특집 · 〈기생충〉이 빠진 단 한 번</a>' : ''}
        <a href="/arcade">오락실</a>
      </div>`,
  }
}

export function reelFrame(head, page, version) {
  const week = page.liveWeek || page.week
  return `${head}
    <link rel="stylesheet" href="/reel.css?v=${version}">
    ${page.video ? `<link rel="stylesheet" href="/reel-video.css?v=${version}">
    <script type="module" src="/demo-controls.js?v=${version}"></script>` : `<link rel="stylesheet" href="/reel-festival.css?v=${version}">
    <link rel="stylesheet" href="/reel-feature.css?v=${version}">
    <link rel="stylesheet" href="/reel-trailer.css?v=${version}">
    <link rel="stylesheet" href="/reel-entry.css?v=${version}">
    <script type="module" src="/reel.js?v=${version}"></script>`}
    </head><body>
    <a href="#main" class="skip">본문으로</a>
    <header><a class="mast" href="/">${logo}<span>남은 한 편</span></a>
      ${page.video ? '<a class="screen-return" href="/">상영표 만들기 →</a>' : page.ready ? `<nav class="mast-links" aria-label="영화제">
        <a href="/demo/reel" aria-label="45초 소개 영상"><svg width="13" height="14" viewBox="0 0 13 14" aria-hidden="true"><path fill="currentColor" d="M1 0v14l12-7z"/></svg>소개 영상</a>
        <button id="saved" hidden>내 기록 <span hidden>0</span></button></nav>` : ''}
    </header>
    ${page.delayed ? `<aside class="delayed" role="status">
      <strong>${page.retryNotice ? 'GenRank API에서 새 추천 기록을 불러오는 중 오류가 났어요.' : 'GenRank API에서 새 추천 기록을 확인하고 있어요.'}</strong>
      저장된 자료(${h(week)} 기준)로 계속 볼 수 있어요. ${h(page.retryNotice || '')} <a href="">다시 확인</a></aside>` : ''}
    <main id="main">${page.body}</main>
    <footer>${page.footer}</footer>
    <dialog id="drawer" aria-labelledby="drawer-title"></dialog>
    <div id="live" role="status" aria-live="polite" class="sr"></div>
    </body></html>`
}

// A chapter or showtime can point at the exact list of names in the film.
// Older GenRank pages can roll forward. Never substitute a different week.
function filmedAnswers(issue, week) {
  if (!issue) return '<p class="archive-unavailable">촬영한 주의 영화 목록을 불러오지 못했어요. 영상과 대본은 그대로 볼 수 있어요.</p>'
  return `<details id="recording"><summary>촬영 당시 답변 ${issue.rows.length}개에 나온 영화</summary>
    <p>${issue.from}부터 ${week}까지 GenRank API가 집계한 영화 제목이에요. 질문 링크에서는 최근 답변을 볼 수 있어요.</p>
    <ol class="filmed-answers">${issue.rows.map(row => `<li id="record-${row.id}">
      <a href="#record-${row.id}" class="record-time">${brand(row.ai)} <time datetime="${row.week}">${row.week}</time></a>
      <div>${row.titles.map(key => film(issue, key)).join(' · ') || '집계된 영화가 없어요.'}</div>
      <a href="${source('q', issue.slug)}" ${ext}>GenRank 질문 ↗</a>
    </li>`).join('')}</ol>
  </details>`
}

// Replay the two selections from the shoot against its archived responses.
// If the archive no longer matches, keep the film but omit the deep links.
function filmedInvitation(issue) {
  if (!issue || issue.week !== '2026-12-27') return
  const passed = ['기생충', '하녀']
  if (!passed.every(key => issue.films[key]?.eligible)) return
  const host = fridayPlan(issue, passed).steps[0]
  if (host?.slug !== '살인의-추억') return
  const friend = fridayPlan(issue, [...passed, host.slug]).steps[0]
  if (friend?.slug !== '명량') return
  const clip = makeCut(issue, host, '2027-01-01', undefined, passed)
  if (!clip || clip.kind !== 's' || friend.left.length !== 1 || friend.id < 0) return
  return { url: cutCode(issue, clip), host: clip.row.id, friend: friend.id }
}

export function reelScreening(video, version, topic) {
  const { title, file, week, desc, duration, chapters, transcript, finding, questions, audio } = video
  const url = '/' + file
  const issue = topic?.week === week && programmeFor(topic).get('/')
  const invite = filmedInvitation(issue)
  const chapterButtons = chapters.map(({ start, title }, i) =>
    `<button type="button" data-action="play-chapter" data-start="${start}" aria-controls="demo-video"${i ? '' : ' aria-current="step"'}>
      <span>0:${String(Math.floor(start)).padStart(2, '0')}</span>${h(title)}<span class="sr">부터 재생</span></button>`).join('')
  return {
    reel: true, path: '/demo/reel', video, week, title: title + ' · 45초 소개 영상', desc, art: file,
    body: `<article class="reel-screening" data-reel-video>
      <div class="reel-heading"><p class="edition">소개 영상 · ${duration}초 · ${audio}</p>
        <h1>집에서 여는 금요 영화제</h1></div>
      <div class="reel-film">
        <div class="demo-player">
          <video width="${video.width}" height="${video.height}" id="demo-video" controls playsinline preload="metadata"
            poster="/share/${file}.png?v=${version}" aria-label="${h(title)}" aria-describedby="demo-description">
            <source src="${url}.mp4?v=${version}" type="video/mp4">
            <source src="${url}.webm?v=${version}" type="video/webm">
            <track kind="captions" label="한국어" srclang="ko" src="${url}.ko.vtt?v=${version}">
            <a href="${url}.mp4">영상 열기</a>
          </video>
          <button type="button" class="play-cover" data-action="play-film" aria-label="45초 홍보 영상 재생" hidden>
            <span>재생</span></button>
        </div>
        <p class="demo-error" role="status" hidden>재생할 수 없어요. <a href="${url}.mp4" download>MP4로 내려받기</a></p>
        <p class="demo-cc-error" role="status" hidden>자막을 불러오지 못했어요. <a href="#script">대본 보기</a></p>
        <div class="screen-options">
          <button type="button" id="film-captions" aria-label="한국어 자막" aria-controls="demo-video" aria-pressed="false" hidden>자막 켜기</button>
          <a href="#script">대본 보기</a><a href="#downloads">내려받기 ↓</a>
        </div>
        <p id="demo-description">${h(desc)}</p>
      </div>
      <aside class="programme-chapters">
        <nav aria-label="장면 바로 가기"><h2>장면 바로 가기</h2>${chapterButtons}</nav>
        <a class="primary" href="${invite ? h(invite.url) : '/?week=' + week}">${invite ? '영상 속 초대장 열기' : '영상 속 상영표 만들기'} ${arrow}</a>
      </aside>
      <section class="demo-finding">
        <h2>${h(finding[0])}</h2>
        <p>${h(finding[1])} <a href="/?week=${week}#special">12월 특집에서 직접 지워 보기</a></p>
        <p><a href="${source('q', questions[0].slug)}" ${ext}>GenRank에서 질문 보기 ↗</a> · ${week} 기준 4주</p>
        ${invite ? `<p>〈하녀〉도 이미 보셨나요? <a href="#record-${invite.host}">12월 13일 ChatGPT 답변</a>에서 〈기생충〉과 〈하녀〉를 빼면 〈살인의 추억〉만 남아요. 친구가 이 영화도 봤다면 <a href="#record-${invite.friend}">12월 20일 네이버 AI 브리핑 답변</a>에서 세 편을 지워 보세요.</p>` : ''}
      </section>
      <div class="screening-notes">
        ${filmedAnswers(issue, week)}
        <details id="script"><summary>한국어 대본과 장면 설명</summary>${transcript}</details>
        <section id="downloads"><h2>영상과 자막 내려받기</h2>
          <div>${[['mp4', 'MP4'], ['webm','WebM'], ['ko.vtt','한국어 자막 VTT']].map(([type, label]) =>
            `<a href="${url}.${type}?v=${version}" download="THE-ONE-남은-한-편.${type}">${label} ↓</a>`).join('')}
            <a href="/share/${file}.png?v=${version}" download="THE-ONE-남은-한-편.png">표지 PNG ↓</a></div>
        </section>
      </div>
    </article>`,
    footer: `<div class="links"><a href="https://www.genrank.com/data/api" ${ext}>GenRank API ↗</a> · ${week} 기준 4주</div>
      <div class="links"><a href="/about#credits">제작 정보</a><a href="/">상영표 만들기</a></div>`,
  }
}
