import { aiMark, aiServices } from './ai.js'
import { escapeHtml as h, ext, source } from './text.js'
import { printFor } from './reel-art.js'
import { programme } from './reel-programme.js'
import { evidence, switchCut } from './reel-engine.js'

export const arrow = '<svg height="20" width="25" viewBox="0 0 25 20" aria-hidden="true" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="2"><path d="M2 10h20m-8-8 8 8-8 8"/></svg>'
const tick = '<svg viewBox="0 0 22 22" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M4 12l4.6 4.5L18 6"/></svg>'
const line = '<svg viewBox="0 0 160 23" preserveAspectRatio="none" aria-hidden="true" class="strike"><path fill="currentColor" d="M4 15Q73 7 149 3q9-1 8 3t-8 2Q63 12 18 20Q0 23 4 15Z"/></svg>'
export const art = (slug) => `<span class="art" aria-hidden="true">${printFor(slug)}</span>`
const away = '<span class="away" aria-hidden="true">↗</span><span class="sr"> (새 창)</span>'
const external = (url, text, cls = '') => `<a href="${h(url)}" ${ext} class="${cls}">${text}${away}</a>`
export const brand = (ai) => `<span class="brand">${aiMark(ai, 16)}${h(ai)}</span>`
const units = ['', '한', '두', '세', '네', '다섯', '여섯', '일곱', '여덟', '아홉', '열']
export const nFilms = (n) => n < units.length && n > 0 ? units[n] + ' 편' : n + '편'
const short = (week) => Number(week.slice(5, 7)) + '월 ' + Number(week.slice(-2)) + '일'
export const time = (week) => `<time datetime="${h(week)}">${short(week)}</time>`
const by = (row) => `<span>${brand(row.ai)} ${time(row.week)}</span>`
const question = (issue) => `<div class="ask">${external(source('q', issue.slug), h(issue.text))}</div>`
const name = (issue, slug) => h(issue.films[slug].name)
export const film = (issue, slug) => `<a href="${source('e', slug)}" ${ext}>${name(issue, slug)}<span class="sr"> (GenRank 새 창)</span></a>`
// The promotional film preserves its source edition even after the live question changes.
export function recordedAnswer(issue, row, label = '당시 영화 목록 보기') {
  if (issue.week !== '2026-12-27' || issue.slug !== 'korean-films-all-time-ko') return ''
  const answer = issue.rows.find((item) => item.week === row.week && item.ai === row.ai)
  if (!answer) return ''
  return `<a class="recording-link" href="/demo/reel#record-${answer.id}" ${ext} aria-label="${h(row.week)} ${h(row.ai)} 당시 영화 목록 · 남은 한 편 새 창">${h(label)} ↗</a>`
}

export const credit = (issue) => `${external(source('q', issue.slug), 'GenRank.com')} · ${h(issue.week)} 기준 4주`
const rowCredit = (issue, row) => external(source('q', issue.slug), by(row))
const titles = (issue, list) => list.map((key) => `<span class="cut">${name(issue, key)}</span>`).join('')
const watch = (m, cls = '') => external(m.watch, h(m.watchLabel), cls)
export const info = (m) => [m.director + ' 감독', m.year, m.minutes && m.minutes + '분', m.age].filter(Boolean).map(h).join(' · ')
const sourceLink = (m) => external(m.source, '작품 정보')
const listLink = (issue, slug) => `<a href="/e/movie/${encodeURIComponent(slug)}?week=${h(issue.week)}">〈${name(issue, slug)}〉 언급 기록</a>`
const heading = 'id="headline" tabindex="-1"'

function choice(issue, key, checked) {
  const m = programme[key]
  return `<button class="choice" data-key="${h(key)}" aria-label="${name(issue, key)} 봤어요" aria-pressed="${checked}">
    ${art(key)}<span class="label"><strong>${name(issue, key)}${line}</strong>
    <span class="info">${h(m.year)} <i></i> ${h(m.director)}</span></span>
    <span class="check" aria-hidden="true">${tick}</span></button>`
}

export function promptFor(issue, checked) {
  const start = issue.rows[issue.start]
  const n = start.titles.filter((key) => checked.has(key)).length
  const all = n === start.titles.length
  const caption = !n ? '다 봤어요. 남은 한 편 보기' : all ? '남은 한 편 보기' : nFilms(n) + ' 봤어요. 결과 보기'
  const hint = !n ? '몇 편만 보셨다면 그 제목을 눌러 주세요.' :
    all ? '모두 지웠어요. 어떤 영화가 남을까요?' : '잘못 고른 영화는 한 번 더 눌러 주세요.'
  return { caption, hint, reset: n ? '선택 지우기' : '한 편도 안 봤어요', n }
}

export function entryView(issue, checked = new Set()) {
  const start = issue.rows[issue.start]
  const { caption, hint, reset } = promptFor(issue, checked)
  const count = nFilms(start.titles.length)
  const full = new Set(start.titles)
  const data = evidence(issue, full)
  const { pick, previous, together, oneMore } = data
  const twin = previous && pick.hit.length === start.titles.length && pick.ai === start.ai
  const subtitle = twin ? `본 영화를 지우면 ${h(start.ai)}${['네이버 AI탭', '네이버 AI 브리핑'].includes(start.ai) ? '이' : '가'}<br>이 ${count}과 함께 꼽은 한 편이 남아요.` :
    '이미 본 영화를 지우면 다른 날의 추천 목록에서 한 편을 찾아드려요.'
  const teaser = twin
    ? `답변 ${issue.rows.length}개 중 ${together.length}개에 이 ${count}이 모두 나왔어요. ${oneMore.length === 1
      ? '그중 한 편만 더 나온 답변은 딱 하나예요.' : '그중 ' + oneMore.length + '개에 딱 한 편만 더 나왔어요.'}`
    : '같은 질문에 AI 여섯 곳이 답했어요. 본 영화를 하나씩 지우고 한 편만 남은 답변을 찾아보세요.'
  return `<div class="sheet entry${start.titles.length > 3 ? ' long' : ''}">
    <div class="brief">
      <p class="edition">${issue.path === '/' ? '금요일 밤, 볼 영화 고르는 중이라면' : h(issue.name)}</p>
      <h1 ${heading}>이 ${count},<br>다 보셨어요<span class="ink">?</span></h1>
      <p class="dek">${subtitle}</p>
      <div id="returning"></div>
      <p class="colophon">${credit(issue)}<br>${teaser}</p>
    </div>
    <div class="paper">
      ${question(issue)}
      <div class="paper-label">${by(start)}<span>${start.titles.length}편</span></div>
      <div class="choices">${start.titles.map((key) => choice(issue, key, checked.has(key))).join('')}</div>
      <div class="footnote" id="hint">${hint}</div>
      <a href="#all-result" id="reveal" class="primary" data-act="reveal"><span>${caption}</span>${arrow}</a>
      <button class="minor" data-act="none">${reset}</button>
    </div>
  </div>
  <div class="entry-tail">
    <div class="mobile-credit">${teaser}<br>${credit(issue)}</div>
    <details class="origin"><summary>이 ${count}을 다 지우면 어떤 영화가 남나요?</summary>
      <div id="all-result" class="details">
        <h2>〈${film(issue, pick.left[0])}〉</h2>
        <p>${rowCredit(issue, pick)} 답변에서 이미 본 ${nFilms(pick.hit.length)}을 지우니 이 영화가 남았어요.</p>
        <p>${h(programme[pick.left[0]].intro)} ${watch(programme[pick.left[0]])}</p>
        ${finding(issue, data)}
        ${ledger(issue, data)}
      </div>
    </details>
  </div>`
}

// A seat is one answer, even when no films in it matched. Keep the basis of
// the count visible when the user opens a different answer in the inspector.
export function ledger(issue, data) {
  const { cuts, pick, together, oneMore, single, opening } = data
  const isTogether = new Set(together.map((row) => row.id))
  const weeks = [...new Set(cuts.map((row) => row.week))]
  const seats = weeks.map((week) => `<div class="seat-row"><span>${time(week)}</span>${
    cuts.filter((row) => row.week === week).map((row) => {
      const here = row.id === pick.id
      const state = here ? 'chosen' : isTogether.has(row.id) ? 'joined' : 'outside'
      const label = row.ai + ' ' + short(week) + ' · ' + (here ? '선정한 답변' :
        state === 'joined' ? '지운 영화가 모두 나온 답변' : '다른 답변')
      return `<button class="seat ${state}" data-seat="${row.id}" aria-label="${h(label)}" aria-pressed="${here}">
        <svg width="32" height="27" viewBox="0 0 32 27" aria-hidden="true" fill="currentColor">
        <path d="M5 14V5c0-3 2-4 6-4h10q6 0 6 4v9l-2 2H7zM2 12h1l2 6h22l2-6h1v8q0 2-3 2h-1v4h-3v-4H9v4H6v-4H5q-3 0-3-2z"/></svg>
        ${here ? '<span aria-hidden="true">1</span>' : ''}</button>`
    }).join('')
  }</div>`).join('')
  return `<details class="ledger"><summary>답변 ${cuts.length}개에서 어떻게 골랐나요?</summary>
    <div class="details">
      <p>의자 하나가 답변 하나예요. 눌러 보면 그날의 영화가 나와요.</p>
      <div class="seats" role="group" aria-label="날짜별 AI 답변">
        <div class="seat-row seat-ai"><span></span>${aiServices.map((ai) => `<span title="${h(ai)}">${aiMark(ai)}</span>`).join('')}</div>
        ${seats}
      </div>
      <p class="legend"><b>${opening ? '개막작을 고른 답변' : '남은 한 편'}</b><span>${opening ? '본 영화가 모두 나온 답변' : '지운 ' + nFilms(pick.hit.length) + '이 모두 나온 답변'} ${together.length}개</span></p>
      <div class="inspect" aria-live="polite">${inspect(issue, pick, pick.id, opening?.slug)}</div>
      <p>${credit(issue)} · ${short(issue.from)}부터 ${short(issue.week)}까지 AI 여섯 곳이 같은 질문에 답했어요. 한 답변에 영화가 여러 편 나올 수 있어요.</p>
      ${opening ? openingNotes(issue, opening) : `<p>지운 ${nFilms(pick.hit.length)}이 모두 나오고 제목이 하나만 더 있는 답변은 ${oneMore.length}개예요. 일부만 겹친 경우까지 합치면, 소개할 영화가 한 편 남는 답변이 ${single.length}개예요.</p>
      <p>본 영화와 많이 겹치는 답변부터 골라요. 같으면 남은 영화가 더 드물게 나온 쪽, 그마저 같으면 더 최근 답변, 같은 주라면 위 표의 왼쪽부터 골라요.</p>
      <p>GenRank가 집계한 제목을 하나도 빼지 않고 세요. 남은 영화의 작품 정보와 관람처를 확인한 답변만 골라요.</p>`}
      <details class="all"><summary>날짜별 영화 목록 모두 보기</summary><ol>${
        cuts.map((row) => `<li>${inspect(issue, row, pick.id, opening?.slug)}</li>`).join('')
      }</ol></details>
    </div>
  </details>`
}

function openingNotes(issue, row) {
  if (row.type === 'unique') return `<p>다른 답변에도 나온 제목을 지운 뒤 집에서 볼 수 있는 한 편이 남는 답변만 추렸어요. 그중 내가 고른 영화가 가장 많이 들어 있는 답변을 골랐어요. 수가 같으면 고른 영화가 앞쪽에 모인 답변, 목록이 긴 답변, 더 최근 답변 순으로 정해요.</p>
    <p>다른 답변에도 나온 영화는 이번 한 번만 뺐어요. 본 영화로 기록하지 않아요. 다음 주부터는 내가 고른 영화와 앞선 금요일에 볼 영화만 빼고 한 편이 남는 답변을 찾아요.</p>`
  if (row.type === 'companion') return `<p>본 영화만 지워서는 한 편으로 좁혀지지 않았어요. 첫 화면의 세 작품에 한 편만 더 나온 답변을 찾았어요. 그 한 편인 〈${film(issue, row.slug)}〉부터 시작해요. 줄을 긋지 않은 영화는 나중에 다시 나올 수 있어요.</p>`
  const why = row.type === 'absent' ? '본 영화가 빠진 답변이 딱 하나라서 그 안에서 첫 영화를 골랐어요.' :
    '본 영화와 많이 겹치는 답변에서 첫 편을 골라요. 겹치는 수가 같다면 남은 제목이 더 적은 쪽을 택해요.'
  return `<p>${why} 후보가 여럿이면 작품 정보와 관람처를 확인한 영화 가운데 네 주 동안 더 적게 나온 영화를 골라요. 그래도 같다면 최근 답변, 위 표의 왼쪽, 답변에 적힌 순서로 정해요.</p>
    <p>첫 영화는 〈${film(issue, row.slug)}〉예요. 그다음부터는 앞에 나온 영화까지 지우고 딱 한 편이 남는 답변을 찾아요. 그런 답변이 여럿이면 겹치는 영화가 많고, 한 편이 더 드물게 나온 쪽을 골라요.</p>`
}

export function inspect(issue, row, winner, lead) {
  return `<b>${rowCredit(issue, row)}${row.id === winner ? ' · 고른 답변' : ''}</b>
    <div>${row.titles.map((key) => row.hit.includes(key) ? `<s>${film(issue, key)}</s>` :
    row.id === winner && (!lead || lead === key) ? `<mark>${film(issue, key)}</mark>` : film(issue, key)).join(' · ') || '집계된 영화가 없어요.'}</div>`
}

export function finding(issue, { pick, together, oneMore, common }) {
  const slug = pick.left[0]
  const n = issue.films[slug].count
  const comparison = common && issue.films[common].count > n
    ? `<h2 class="why">${issue.films[common].count}번 나온 〈${film(issue, common)}〉 대신<br>${n}번 나온 〈${film(issue, slug)}〉, 이유가 뭘까요?</h2>`
    : `<h2 class="why">답변 ${issue.rows.length}개 중 〈${film(issue, slug)}〉 등장 ${n}회</h2>`
  const unique = oneMore.length === 1 ? '그중 딱 한 편만 더 나온 건 이 답변뿐이에요.' : `그중 ${oneMore.length}개에 한 편만 더 나왔어요.`
  return `${comparison}<p>답변 ${issue.rows.length}개 중 ${together.length}개에 내가 지운 ${nFilms(pick.hit.length)}이 모두 나왔어요. ${unique}</p>
    <p class="basis">${credit(issue)}</p>`
}

function alternateView(issue, seen, nextPreview) {
  const variant = switchCut(issue, seen)
  if (!variant || nextPreview) return ''
  const { slug, removing, next } = variant
  const word = name(issue, slug)
  const m = programme[next.left[0]]
  const question = removing ? `〈${word}〉만 안 봤다면?` : `〈${word}〉도 봤다면?`
  return `<details class="alternate">
    <summary>${question}</summary>
    <div class="alternative-result">
      ${art(next.left[0])}
      <div><strong>〈${film(issue, next.left[0])}〉</strong><div>${rowCredit(issue, next)}</div></div>
    </div>
    <p>${next.hit.map((key) => `〈${name(issue, key)}〉`).join(', ')}${next.hit.length === 1 ? ' 한 편을' : ' ' + nFilms(next.hit.length) + '을'} 지운 결과예요. 내가 본 영화는 그대로예요.</p>
    <p>${h(m.intro)} ${watch(m)}</p>
  </details>`
}

function sheetHeader(issue, { pick, previous }) {
  const both = previous && previous.id !== pick.id
  const first = both ? previous : pick
  return `${question(issue)}
    <div class="paper-label">${brand(pick.ai)}<span>${both ? '같은 질문, 두 번의 답변' : '이 영화가 나온 답변'}</span></div>
    <div class="old-day"><b>${time(first.week)}</b><div class="roll">${titles(issue, both ? first.titles : pick.hit)}</div></div>
    ${both ? `<div class="new-day"><b>${time(pick.week)}</b><span>같은 ${nFilms(first.titles.length)}에 <strong>한 편 더</strong></span></div>` : ''}`
}

function moreView(issue, data, back) {
  const { pick } = data
  if (!pick) return `<div class="empty">${back}
    <h1 ${heading}>소개할 영화를<br>다 보셨어요<span class="ink">.</span></h1>
    <p class="dek">지금까지 표시한 영화와 함께 나온 작품 중에 더 소개할 영화가 없어요. 다음 측정 주에 다시 확인해 보세요.</p>
    <p>${credit(issue)}</p></div>`
  const count = nFilms(pick.left.length)
  return `<div class="sheet pick-again">
    <div class="brief">${back}
      <h1 ${heading}>${count}이<br>남았어요<span class="ink">.</span></h1>
      <p class="dek">${pick.hit.length ? '딱 한 편만 남는 답변은 없었어요. 이 중에 더 본 영화가 있다면 지워 보세요.' : '그럼 이 중에서 한 편을 골라 볼까요?'}</p>
      <p class="basis">${credit(issue)}</p>
    </div>
    <div class="paper">${question(issue)}
      <div class="paper-label">${by(pick)}<span>${pick.titles.length}편</span></div>
      ${pick.hit.length ? `<div class="roll">${titles(issue, pick.hit)}</div>` : ''}
      <div class="shortlist">${pick.left.map((key) => {
        const m = programme[key]
        return `<section><div class="mini">${art(key)}<div>
          <h2>〈${film(issue, key)}〉</h2><small>${info(m)}</small></div></div>
          <p>${h(m.intro)}</p><div class="row-links">${watch(m)}
          <button data-seen="${h(key)}">이 영화는 봤어요</button></div></section>`
      }).join('')}</div>
    </div>
  </div>`
}

export function resultView(issue, seen, { undo = false, shared = false } = {}) {
  const data = evidence(issue, seen)
  const back = `<button class="back" data-act="back"><span aria-hidden="true">←</span> ${shared ? '내가 본 영화 고르기' : undo ? '이전 결과' : '다시 고르기'}</button>`
  if (!data.single.length) return moreView(issue, data, back)
  const key = data.pick.left[0]
  const m = programme[key]
  return `<div class="sheet result">
    <div class="brief">${back}
      ${shared ? '<p class="shared">공유받은 목록이에요. 내 관람 기록에는 남지 않아요.</p>' : ''}
      <div class="evidence">${sheetHeader(issue, data)}
        <div class="titleblock">${art(key)}<div>
          <h1 ${heading} data-title="${name(issue, key)}">〈${name(issue, key)}〉</h1>
          <p class="film-credit">${info(m)}</p>
        </div></div>
      </div>
      <div class="source-row"><span>${credit(issue)}</span> ${sourceLink(m)}</div>
    </div>
    <div class="paper story">
      <p class="edition">영화 소개</p><p class="intro">${h(m.intro)}</p>
      <div class="actions">${watch(m, 'primary')}
        <button class="back more" data-act="${shared ? 'back' : 'seen'}">${shared ? '내가 본 영화로 해 보기' : '이 영화도 봤어요'} ${arrow}</button>
      </div>
      <div class="record">
        ${finding(issue, data)}
        <button class="compare-seed" data-act="festival">금요일마다 한 편씩 보기 ${arrow}</button>
        ${alternateView(issue, seen, shared)}
        ${ledger(issue, data)}
        <div class="row-links">${listLink(issue, key)}
          <button type="button" data-act="share">이 결과 공유하기 ${away}</button></div>
      </div>
    </div>
  </div>`
}
