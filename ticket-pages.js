import { icon } from './public/art.js'
import { endsInConsonant } from './public/arcade/film-view.js'
import { escapeHtml as h, source, ext } from './public/text.js'
import { ticketDeck, ticketPath, envelopePath } from './ticket-pairs.js'
import { ask, filmStrip, letter, pen, record, swap, whyThis, writeLabel } from './public/arcade/ticket-view.js'

const base = { ticket: true, art: 'movie' }
const badge = `<svg aria-hidden="true" viewBox="0 0 36 28" width="36" height="28" fill="none">
  <path d="M1 2h34v24H1z" fill="currentColor"/><path stroke="#fff8ec" stroke-width="2.4" stroke-dasharray="3 2" d="M4 5h28M4 23h28"/>
  <path d="M5 9h26v10H5zm0 0 13 8L31 9" stroke="#fff8ec" stroke-width="1.4"/>
</svg>`

export const ticketHeader = `<header class="mt-header">
  <a class="mt-logo" href="/ticket" aria-label="THE ONE 영화 편지 처음으로">${badge}<strong>THE ONE</strong> <span>영화 편지</span></a>
  <a class="mt-inbox" href="/ticket/mail">${letter} 편지함<span data-unread hidden></span></a>
</header>`

export function ticketFooter(video = false) {
  return `<footer class="mt-footer">
  ${video ? '<a href="/about#letter-guide" class="mt-home">편지 쓰는 법</a>' :
    `<a href="/demo/ticket" class="mt-home">${icon('play', 15)} 30초 영상</a>`}
  <a href="/arcade">오락실 ${icon('right', 14)}</a>
  <a href="${source('c', 'content-film')}" ${ext}>출처: GenRank.com ${icon('open', 13)}</a>
</footer>`
}

export function ticketStyles(version) {
  return `<link rel="preload" href="/arcade/cinema.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="/arcade/ticket-nav.css?v=${version}">`
}

function layout(content, state) {
  return `<div class="mt-shell">
    ${ticketHeader}
    <section id="mt-work">${content}</section>
    <noscript>편지를 쓰거나 답장하려면 브라우저에서 자바스크립트를 켜 주세요.</noscript>
    <div id="mt-message" role="status" aria-live="polite" hidden></div>
    ${ticketFooter()}
    <dialog id="mt-dialog" aria-labelledby="mt-dialog-title"></dialog>
    ${state ? `<script type="application/json" id="mt-data">${JSON.stringify(state).replaceAll('<', '\\u003c')}</script>` : ''}
  </div>`
}

const empty = (heading, text, label = '새 영화 편지 쓰기', home = '/ticket') => `<div class="mt-empty">
  ${letter}<h1>${heading}</h1><p>${text}</p><a class="mt-main" href="${home}">${label} ${icon('arrow', 18)}</a></div>`

function intro(pair, week, index, stats, next, prev) {
  const number = String(index + 1).padStart(2, '0')
  return `<div class="mt-stage" data-state="front">
    <div class="mt-lead">
      <h1>요즘 그 친구에게 <br>어떤 영화를 권할까요?</h1>
      <p>친구가 좋아할 만한 쪽을 골라 보세요.<br>AI 답변에 더 자주 나온 영화로 편지를 써요.</p>
    </div>
    <div class="mt-rack">
      <article class="mt-card mt-front" aria-label="두 질문에 따라 달라지는 영화 추천">
        <div class="mt-cap"><b>영화 두 편</b><span>NO. ${number} &nbsp; / &nbsp; ${String(stats.total).padStart(2, '0')}</span></div>
        <div class="mt-question">
          <h2>두 질문 중 하나를 눌러 보세요.</h2>
          <div role="group" aria-label="질문 선택" class="mt-tabs">
            ${pair.questions.map((q, i) => `<button type="button" data-question="${i}" aria-pressed="${i === 0}" title="${h(q.text)}">${h(ask(q))}</button>`).join(swap)}
          </div>
        </div>
        <div class="mt-panel" aria-live="polite" aria-atomic="true">
          <div class="sr-only" data-asked>${h(pair.questions[0].text)}</div>
          <div class="mt-tally">${filmStrip(pair, 0)}</div>
        </div>
        <div class="mt-foot"><span>AI 6곳 · 4주</span><span>답변 24개 중 나온 횟수</span></div>
      </article>
    </div>
    <div class="mt-actions">
      <button class="mt-main" type="button" data-mail="write">${pen} <span data-write-label>${h(writeLabel(pair.movies[0]))}</span></button>
      ${pair.proof ? `<button class="mt-why" type="button" data-mail="proof">${h(whyThis(pair))} ${icon('down', 14)}</button>` : ''}
      ${next ? `<nav class="mt-other" aria-label="다른 영화">
        ${prev ? `<a href="${prev}" aria-label="이전 두 편" class="mt-prev">${icon('back', 17)}</a>` : ''}
        <a href="${next}" data-next>다른 두 편 보기 ${icon('arrow', 18)}</a>
      </nav>` : ''}
    </div>
  </div>
  ${record(pair, week, stats)}`
}

export function ticketPage(topic, slug) {
  const deck = ticketDeck(topic)
  const { pairs, stats, week } = deck
  const pair = slug ? deck.byId.get(slug) : pairs[0]
  if (!pair) return {
    ...base, path: '/ticket', private: Boolean(slug), title: '영화 편지',
    status: slug ? 404 : 200, desc: '친구에게 권하고 싶은 영화 한 편에 마음을 적어 보내세요.',
    body: layout(slug
      ? empty('이 두 편은 지금 고를 수 없어요.', '새 측정 주가 되면 질문과 영화가 달라질 수 있어요.')
      : empty('지금은 짝을 이룬 영화가 없어요.', '최근 4주 동안 두 질문에 모두 나온 영화가 더 필요해요. 기존 편지는 편지함에서 확인하세요.', '편지함 열기', '/ticket/mail')),
  }
  const index = pairs.indexOf(pair)
  const next = pairs.length > 1 ? ticketPath(pairs[(index + 1) % pairs.length]) : ''
  const prev = slug && pairs.length > 1 ? ticketPath(pairs[(index - 1 + pairs.length) % pairs.length]) : ''
  const [a, b] = pair.movies
  const [p, q] = pair.questions
  return {
    ...base, path: slug ? ticketPath(pair) : '/ticket',
    ...(!slug ? { coverFile: 'movie-ticket' } : {}),
    title: slug ? `${a.name} · ${b.name} 중 친구에게 권할 한 편 | 영화 편지` : '영화 편지 · 친구에게 영화 한 편과 한 줄을 보내세요',
    desc: slug ? `‘${ask(p)}’에는 〈${a.name}〉${endsInConsonant(a) ? '이' : '가'} ${p.counts[0]}번, ‘${ask(q)}’에는 〈${b.name}〉${endsInConsonant(b) ? '이' : '가'} ${q.counts[1]}번 나왔어요. ${week} 기준 GenRank 질문 두 개를 보고 영화 편지를 써 보세요.` :
      `같은 두 영화도 질문을 바꾸면 더 자주 나온 쪽이 달라집니다. GenRank에서 찾은 ${stats.total}쌍 중 한 편을 골라 친구에게 편지를 쓰고, 답장과 함께 한 장으로 간직하세요.`,
    body: layout(intro(pair, week, index, stats, next, prev), { pair, week, stats }),
  }
}

export function mailPage(id, available = true) {
  const title = id ? '영화 한 편과 편지가 왔어요' : '내 영화 편지함'
  const content = available ? `<div class="mt-empty"><h1>${title}</h1>
    <p role="status">${id ? '편지를 여는 중이에요.' : '이 브라우저에 저장한 편지를 확인하고 있어요.'}</p></div>`
    : empty('편지를 열 수 없어요.', '만든 지 14일이 지났거나 보낸 사람이 편지를 지웠어요.')
  return {
    ...base, status: available ? 200 : 404, private: true, coverFile: 'movie-letter',
    path: id ? envelopePath(id) : '/ticket/mail', title: available ? title : '닫힌 영화 편지',
    desc: id ? '친구가 고른 영화와 한 줄을 읽고 답장을 남겨 보세요.' : '주고받은 편지와 도착한 답장을 이 브라우저에서 확인하세요.',
    body: layout(content, available ? { id: id || null } : null),
  }
}

export function ticketFrame(head, page, version) {
  return `${head}
${ticketStyles(version)}
<link rel="stylesheet" href="/arcade/ticket.css?v=${version}">
<link rel="modulepreload" href="/arcade/ticket-view.js">
<link rel="modulepreload" href="/arcade/film-view.js">
<link rel="modulepreload" href="/art.js">
<script type="module" src="/arcade/ticket.js"></script>
<script src="/arcade/ticket-start.js"></script>
</head><body class="mt-page">
<a class="mt-skip" href="#main">본문으로</a>
${page.delayed ? `<aside class="mt-alert" role="status">
  ${page.retryNotice ? 'GenRank API에서 새 기록을 불러오지 못했어요.' : 'GenRank API에서 새 기록을 확인하고 있어요.'}
  ${h(page.week)} 기준으로 편지를 쓸 수 있어요. ${h(page.retryNotice || '')}
</aside>` : ''}
<main id="main">${page.body}</main>
</body></html>`
}
