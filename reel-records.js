import { logo } from './reel-pages.js'
import { programmeFor } from './reel.js'
import { available, firstFriday, screenings, ticketCode } from './public/reel-model.js'
import { programme } from './public/reel-programme.js'
import { arrow, art as poster, brand, film, info as filmInfo, nFilms } from './public/reel-view.js'
import { aiMark } from './public/ai.js'
import { escapeHtml as h, encoded, entityUrl, ext, source } from './public/text.js'
import { actionLink } from './public/ui.js'
import { filmBook, filmPath, measuredFilms } from './film-quiz.js'
import { appearanceNote } from './film-pages.js'
import { ticketDeck, ticketPath } from './ticket-pairs.js'
import { scoreComparison } from './findings.js'
import { scoreGuideUrl } from './score-pages.js'
import { linkPoints } from './public/arcade/party.js'

const away = '<span aria-hidden="true">↗</span><span class="sr"> (새 창)</span>'
const external = (url, label) => `<a href="${h(url)}" ${ext}>${h(label)} ${away}</a>`
const time = (week) => `<time datetime="${h(week)}">${h(week)}</time>`
const credit = (t, kind, slug, example) => `<div class="record-source">
  ${external(source(kind, slug), '출처: GenRank.com')}
  ${example ? external(source('e', example.slug), '작품 기록') : ''}
  <span>${time(t.week)} 기준 4주</span></div>`
const editionFor = (slug) => Object.hasOwn(programme, slug) && programme[slug]
const titleOf = (e) => editionFor(e.slug)?.title || e.name
const questionPath = (q, suffix) => '/q/' + encoded(q.slug) + suffix
const catalogue = (suffix) => `<a class="overline" href="/topic/movie${suffix}">영화 추천 기록</a>`
const section = (category, suffix, categoryTitle) => `<a href="/c/${encoded(category)}${suffix}">${h(categoryTitle(category))}</a>`

export function recordFrame(head, page, version) {
  const week = page.liveWeek || page.week
  return `${head}
    <link rel="stylesheet" href="/reel.css?v=${version}">
    <link rel="stylesheet" href="/reel-records.css?v=${version}">
    </head><body class="records">
    <a href="#main" class="skip">본문으로</a>
    <header><a class="mast" href="/">${logo}<span>남은 한 편</span></a>
      <a class="back" href="${page.returnTo}"><span aria-hidden="true">←</span> 영화 고르기</a>
    </header>
    ${page.delayed ? `<aside class="delayed" role="status">
      <strong>${page.retryNotice ? 'GenRank API에서 새 추천 기록을 불러오는 중 오류가 났어요.' : 'GenRank API에서 새 추천 기록을 확인하고 있어요.'}</strong>
      저장해 둔 ${h(week)} 기준 자료를 보여 드려요. ${h(page.retryNotice || '')} <a href="">다시 확인</a></aside>` : ''}
    <main id="main">${page.body}</main>
    <footer><a href="${page.returnTo}">본 영화로 만드는 나만의 금요 영화제 · 남은 한 편</a>
      <a href="/topic/movie${page.suffix}">영화 추천 기록 전체 보기</a></footer>
    </body></html>`
}

function record(t, suffix, issue, meta, summary, list, more = '') {
  return {
    ...meta, reelRecord: true, week: t.week, art: 'movie', suffix,
    returnTo: (issue?.path || '/') + suffix,
    body: `<div class="record-layout">
        <section class="record-summary">${summary}</section>
        <section class="record-list">${list}</section>
      </div>${more}`,
  }
}

function features(t, suffix, field, slug, quiz, other) {
  const movie = field === 'movies'
  const pair = !suffix && ticketDeck(t).pairs.find((p) => p[field].some((entry) => entry.slug === slug))
  return `<section class="record-more" aria-label="관련 활동">
    ${quiz ? `<a class="btn" href="${filmPath(quiz.anchor.slug)}${suffix}">〈${h(quiz.anchor.name)}〉 퀴즈 풀기</a>` : ''}
    ${quiz && movie && !suffix ? `<a class="btn" href="/film?title=${encoded(slug)}">이 영화로 문제 내기</a>` : ''}
    ${pair ? `<a class="btn" href="${ticketPath(pair)}">${movie ? '이 영화로' : '이 질문으로'} 편지 쓰기</a>` : ''}
    ${other}
  </section>`
}

// Preserve the four-week total when per-answer evidence is missing. Only use
// rows that agree with both the aggregate and the individual service counts.
const sheets = new WeakMap()
function verified(t, q) {
  if (!sheets.has(t)) sheets.set(t, new Map())
  const cache = sheets.get(t)
  if (!cache.has(q)) cache.set(q, measuredFilms(t, q))
  return cache.get(q)
}

function timeline(t, q, movie, initial) {
  const sheet = verified(t, q)
  const hits = sheet?.titles.find((item) => item.slug === movie.slug)?.hits
  if (!hits) return '<p class="record-hint">주별 답변은 확인할 수 없어 4주 합계만 보여 드려요.</p>'
  const weeks = new Map()
  for (const [index, row] of sheet.records.entries()) {
    if (!weeks.has(row.week)) weeks.set(row.week, [])
    if (hits.includes(index)) weeks.get(row.week).push(row.ai)
  }
  return `<details class="record-weeks"${initial ? ' open' : ''}>
    <summary>언제, 어느 AI가 추천했나요?</summary>
    <ol>${[...weeks].reverse().map(([week, providers]) => `<li>
      ${time(week)}<span>${providers.map((ai) => `<span title="${h(ai)}">${aiMark(ai, 17)}<span class="sr">${h(ai)} </span></span>`).join('')}</span>
      <b>${providers.length}곳</b></li>`).join('')}</ol>
    <p>한 주에 AI 여섯 곳이 한 번씩 답했어요.</p>
  </details>`
}

// Only link to a result that the public player will actually replay. The
// selected films stay in the fragment, separate from a visitor's saved list.
function replay(issue, movie) {
  if (!issue) return ''
  const opening = issue.rows[issue.start]
  const rows = movie ? [opening, ...issue.rows.filter((row) => row.titles.includes(movie.slug))] : [opening]
  for (const row of rows) {
    const seen = row.titles.filter((slug) => slug !== movie?.slug)
    if (!seen.length || seen.length > 6 || !seen.every((slug) => available(issue, slug))) continue
    const steps = screenings(issue, seen)
    const pick = steps[0]
    if (!pick || (movie && pick.slug !== movie.slug)) continue
    const list = seen.map((slug) => `<s>〈${film(issue, slug)}〉</s>`).join(' ')
    const url = ticketCode(issue, seen, firstFriday())
    return `<section class="record-replay">
      <h2>이 ${nFilms(seen.length)}을 이미 봤다면?</h2>
      <p class="record-seen">${list}</p>
      ${movie ? `<p class="record-prompt">“${h(issue.text)}”</p>` : ''}
      <p>${time(pick.week)} ${brand(pick.ai)} 답변에서 본 영화를 지우면 <strong>〈${film(issue, pick.slug)}〉</strong> 한 편이 남아요.</p>
      <a class="primary" href="${h(url)}">금요 상영표 보기 · ${nFilms(steps.length)} ${arrow}</a>
      <noscript>상영표를 열려면 자바스크립트를 켜 주세요.</noscript>
      ${credit(issue, 'q', issue.slug)}
    </section>`
  }
  return ''
}

export function filmIndexRecord(t, suffix, categoryTitle, category) {
  const questions = category ? t.questions.filter((q) => q.category === category) : t.questions
  const categories = [...new Set(questions.map((q) => q.category).filter(Boolean))]
  const name = category ? categoryTitle(category) : '영화 추천 기록'
  const issue = [...programmeFor(t).values()].find((item) => questions.some((q) => q.slug === item.slug))
  const desc = `${name} · ${t.week} 기준 4주 동안 AI에 물어본 질문 ${questions.length}개와 각 답변에 나온 영화예요. 영화 제목을 누르면 어느 질문에 몇 번 나왔는지 확인할 수 있어요.`
  const summary = `${category ? catalogue(suffix) : '<p class="overline">남은 한 편</p>'}
    <h1>${h(name)}</h1>
    <p class="record-intro">어떤 영화를 찾고 계세요? 궁금한 질문을 고르면 지난 4주 동안 AI가 추천한 영화를 볼 수 있어요.</p>
    ${category ? credit(t, 'c', category) : `<nav class="record-categories" aria-label="영화 분류">
      ${categories.map((key) => `<div>${section(key, suffix, categoryTitle)}
        ${external(source('c', key), 'GenRank 분류')}</div>`).join('')}
    </nav>`}
    ${issue ? `<a class="primary" href="${issue.path}${suffix}">${h(issue.name)}에서 한 편 찾기 ${arrow}</a>` : ''}
    ${!category && !questions.length ? credit(t, 'c', 'content-film') : ''}`
  const list = `<h2>AI에 물어본 질문 ${questions.length}개</h2>
    ${questions.map((q) => {
      const titles = t.byQuestion.get(q.slug)
      const example = titles.find((e) => editionFor(e.slug)) || titles[0]
      return `<article>
        <a class="record-row" href="${questionPath(q, suffix)}">
          ${example ? poster(example.slug) : ''}
          <span><b>${h(q.text)}</b>
            ${example ? `<small>〈${h(titleOf(example))}〉${titles.length > 1 ? ' 등 ' + titles.length + '편' : ''}</small>` : '<small>기록된 영화가 없어요.</small>'}</span>
          ${arrow}
        </a>
        ${credit(t, 'q', q.slug, example)}
      </article>`
    }).join('') || '<p>이번 주에는 확인한 질문이 없어요. 다음 기록이 들어오면 다시 보여 드릴게요.</p>'}`
  return record(t, suffix, issue, {
    path: category ? '/c/' + encoded(category) : '/topic/movie',
    title: category ? name + ' 질문으로 함께 정하기' : t.title, desc,
  }, summary, list, `<details class="record-extra"><summary>친구와 함께 정하기</summary>
    <a href="/new/movie">모임 만들기</a><a href="/try/movie">혼자 먼저 해 보기</a></details>`)
}

export function filmQuestionRecord(t, q, suffix, categoryTitle) {
  const quiz = filmBook(t).list.find((p) => p.sheet.q.slug === q.slug)
  const issue = [...programmeFor(t).values()].find((item) => item.slug === q.slug)
  const titles = [...t.byQuestion.get(q.slug)]
    .sort((a, b) => b.signals.get(q.slug).n - a.signals.get(q.slug).n)
  const intro = titles.length ? `지난 4주 동안 이 질문에 나온 제목 ${titles.length}개를 모았어요. 한 답변에 여러 편이 함께 나오기도 해요.` :
    '이번 주에는 이 질문에 나온 영화를 확인하지 못했어요. 다른 질문을 골라 보세요.'
  const summary = `<nav class="record-path">${catalogue(suffix)}
      ${q.category ? section(q.category, suffix, categoryTitle) : ''}</nav>
    <h1>${h(q.text)}</h1>
    <p class="record-intro">${intro}</p>
    ${credit(t, 'q', q.slug)}
    ${q.category ? `<div class="record-group">${external(source('c', q.category), 'GenRank ' + categoryTitle(q.category))}</div>` : ''}
    ${replay(issue)}`
  const row = (e, i) => {
    const s = e.signals.get(q.slug)
    return `<article>
      <a class="record-row" href="${entityUrl(t, e)}${suffix}">
        ${i < 6 ? poster(e.slug) : ''}
        <span><b>${h(titleOf(e))}</b><small>답변 ${s.d}개 중 <strong>${s.n}개</strong>에 등장</small></span>
        ${arrow}
      </a>
      ${credit(t, 'e', e.slug)}
    </article>`
  }
  const list = `<h2>이 질문에 나온 영화</h2>
    <p class="record-hint">제목을 누르면 이 영화를 추천한 다른 질문도 볼 수 있어요.</p>
    ${titles.slice(0, 6).map(row).join('')}
    ${titles.length > 6 ? `<details class="record-rest"><summary>나머지 ${titles.length - 6}편 보기</summary>
      ${titles.slice(6).map((e, i) => row(e, i + 6)).join('')}</details>` : ''}`
  const more = `${quiz ? appearanceNote(t, quiz.sheet) : ''}
    ${features(t, suffix, 'questions', q.slug, quiz, `<details class="record-extra">
      <summary>친구와 함께 정하기</summary>
      <a href="/new/movie?q=${encoded(q.slug)}">이 질문으로 모임 만들기</a>
      <a href="/try/movie?q=${encoded(q.slug)}">다른 의견과 합쳐 보기</a></details>`)}`
  return record(t, suffix, issue, {
    path: '/q/' + q.slug, title: q.text,
    desc: `${q.label} · ${t.week} 기준. ${intro}`,
  }, summary, list, more)
}

export function filmRecord(t, e, suffix, categoryTitle) {
  const quiz = filmBook(t).pool.get(e.slug)?.[0]
  const questions = t.questions.filter((q) => e.signals.has(q.slug))
    .sort((a, b) => e.signals.get(b.slug).n - e.signals.get(a.slug).n)
  let sample = ''
  let issue
  for (const item of programmeFor(t).values()) {
    if (!available(item, e.slug)) continue
    issue ||= item
    sample = replay(item, e)
    if (sample) {
      issue = item
      break
    }
  }
  const edition = editionFor(e.slug)
  const name = titleOf(e)
  const intro = edition?.intro || `지난 4주 동안 AI가 영화에 관한 질문 ${questions.length}개에 답하면서 이 작품을 언급했어요.`
  const summary = `${catalogue(suffix)}
    <div class="record-film">${poster(e.slug)}
      <div><h1>${h(name)}</h1>
        ${edition ? `<p>${filmInfo(edition)}</p>` : ''}
      </div>
    </div>
    <p class="record-intro">${h(intro)}</p>
    <div class="record-watch">${edition ? external(edition.watch, edition.watchLabel) + external(edition.source, '작품 정보') : actionLink(t, e)}</div>
    ${credit(t, 'e', e.slug)}
    ${sample}`
  const list = `<h2>어떤 질문에 나왔나요?</h2>
    <p class="record-hint">질문마다 지난 4주 동안 이 영화가 나온 답변을 셌어요.</p>
    ${questions.map((q, i) => {
      const s = e.signals.get(q.slug)
      return `<article>
        <a class="record-row" href="${questionPath(q, suffix)}">
          <span><b>${h(q.text)}</b><small>답변 ${s.d}개 중 <strong>${s.n}개</strong>에 등장</small></span>${arrow}
        </a>
        ${credit(t, 'q', q.slug)}
        ${q.category ? `<div class="record-group">${section(q.category, suffix, categoryTitle)}
          ${external(source('c', q.category), 'GenRank 분류')}</div>` : ''}
        ${timeline(t, q, e, i === 0)}
      </article>`
    }).join('')}`
  const comparison = !suffix && scoreComparison(t, e)
  const more = features(t, suffix, 'movies', e.slug, quiz, `<details class="record-extra">
    <summary>친구와 함께 정하기${comparison?.contrast ? ' · 카드 게임' : ''}</summary>
    ${comparison?.contrast ? `<a href="${h(scoreGuideUrl(comparison))}">친구와 같은 카드 고르기</a>` : ''}
    ${questions.map((q) => `<p>
      <a href="/new/movie?q=${encoded(q.slug)}&amp;id=${encoded(e.id)}">${h(q.label)} 모임 만들기</a>
      ${comparison?.contrast ? `<span>둘이 고르면 ${linkPoints(e.signals.get(q.slug))}점</span>` : ''}
    </p>`).join('')}
  </details>`)
  return record(t, suffix, issue, {
    path: entityUrl(t, e),
    title: quiz ? e.name + ' · AI 추천 기록과 영화 퀴즈' : e.name + ' · ' + t.name + '에서 고른 이유',
    desc: `〈${e.name}〉 · ${t.week} 기준 4주간 이 영화가 나온 질문 ${questions.length}개와 질문별 추천 횟수를 확인하세요. ${edition?.intro || ''}`.trim(),
  }, summary, list, more)
}
