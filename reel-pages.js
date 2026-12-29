import { escapeHtml as h, ext, source } from './public/text.js'
import { reels, programmeFor } from './reel.js'
import { coverStory } from './public/reel-discovery.js'
import { openingPair } from './public/reel-model.js'
import { festivalEntry } from './public/reel-festival.js'
import { entryView, nFilms } from './public/reel-view.js'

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
  const issue = issues.get(path)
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
    title: pair || feature ? '남은 한 편 · 본 영화로 만드는 금요 영화제' : '남은 한 편 · ' + name + (sample && path !== '/reel/korean' ? ' ' + nFilms(sample.titles.length) + ', 다 보셨어요?' : ''),
    body: `<div id="stage"${pair || feature ? ' data-festival' : ''}>${pair || feature ? festivalEntry(issue, pair, feature) : issue ? entryView(issue) : waiting(edition, week)}</div>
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
        ${path === '/' && week > '2026-12-27' ? '<a href="/?week=2026-12-27">12월 특집 · 〈기생충〉이 빠진 단 한 번</a>' : ''}
        <a href="/arcade">오락실</a>
      </div>`,
  }
}

export function reelFrame(head, page, version) {
  const week = page.liveWeek || page.week
  return `${head}
    <link rel="stylesheet" href="/reel.css?v=${version}">
    <link rel="stylesheet" href="/reel-festival.css?v=${version}">
    <link rel="stylesheet" href="/reel-feature.css?v=${version}">
    <link rel="stylesheet" href="/reel-trailer.css?v=${version}">
    <script type="module" src="/reel.js?v=${version}"></script>
    </head><body>
    <a href="#main" class="skip">본문으로</a>
    <header><a class="mast" href="/">${logo}<span>남은 한 편</span></a>
      ${page.ready ? '<button id="saved" hidden>본 영화 <span>0</span></button>' : ''}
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
