import { escapeHtml as h, ext, source } from './text.js'
import { programme } from './reel-programme.js'
import { art, arrow, credit, film, ledger, nFilms } from './reel-view.js'
import { openingTrio } from './reel-model.js'
import { evidence } from './reel-engine.js'
import { penLayer } from './reel-cut-model.js'

const shelves = [['/', '한국 영화'], ['/reel/family', '가족과 볼 한국 영화'], ['/reel/world', '세계 영화']]

export function actionLabel(n) {
  return n ? '금요일에 볼 영화 찾기' : '셋 다 안 봤어요'
}

function poster(slug) {
  const m = programme[slug]
  return `<button type="button" data-pick="${h(slug)}" data-pencil aria-pressed="false" aria-label="${h(m.title)} 봤어요">
    ${art(slug)}<span class="check" aria-hidden="true"><svg viewBox="0 0 22 22" fill="none" stroke="currentColor" stroke-width="2.3"><path d="M4 11l5 5 9-10"/></svg></span>
    <b>${h(m.title)}${penLayer}</b><small>${h(m.year)}</small>
  </button>`
}

export function pickFact(issue, selected, front = openingTrio(issue)) {
  const { keys, joint, exact, total } = front
  const n = selected.size
  if (!n) {
    const clue = joint > 1 && exact === 1
      ? '친구에게 보내면 <strong>친구도 본 영화를 뺄 수 있어요.</strong>'
      : `목록을 열면 ${total}편 중에서 고를 수 있어요.`
    const hint = issue.path === '/' ? '한 편만 골라도 돼요.' : '본 영화가 없으면 ‘셋 다 안 봤어요’를 누르세요.'
    return hint + '<br>' + clue
  }
  const [first] = selected
  if (n === 1 && issue.films[first].count === issue.rows.length - 1) {
    return `AI 답변 ${issue.rows.length}개 중 <strong>${issue.rows.length - 1}개</strong>에 이 영화가 나왔어요.<br>나머지 한 번엔 뭘 추천했을까요?`
  }
  if (n === keys.length && joint > 1 && exact === 1 && keys.every(key => selected.has(key))) {
    return `세 편이 모두 나온 답변은 ${joint}개예요.<br>그중 하나는 <strong>딱 한 편</strong>을 더 꼽았어요.`
  }
  return `고른 ${nFilms(n)}만 빼고 찾을게요.<br>더 본 영화가 없다면 바로 추천받으세요.`
}

export function boxOffice(issue) {
  const front = openingTrio(issue)
  const choices = shelves.filter(([path]) => !issue.routes || issue.routes.includes(path))
  const question = `<a href="${source('q', issue.slug)}" ${ext}>${h(issue.text)} ↗</a>`
  return `<div id="returning"></div>
  <section class="sheet opening box-office" id="new-programme">
    <div class="brief">
      <p class="edition">집에서 여는 금요 영화제 · 저녁 8시</p>
      <h1 id="headline" tabindex="-1">본 영화는 빼고,<br>이번엔 뭘 볼까<span class="ink">?</span></h1>
      <p class="dek">AI 여섯 곳의 답변에서 한 편을 골라<br>어디서 볼 수 있는지도 알려 드려요.</p>
      <div class="colophon">${question}<br>${credit(issue)} · <span class="answer-count">AI 답변 ${issue.rows.length}개</span></div>
    </div>
    <div class="playbill box-ticket">
      <div class="stub"><nav aria-label="영화 고르기">${choices.map(([path, label]) =>
        `<a href="${path}${h(issue.archive || '')}"${path === issue.path ? ' aria-current="page"' : ''}>${label}</a>`).join('')}</nav></div>
      <h2>본 영화만 눌러 주세요</h2>
      <div class="pick-strip" role="group" aria-label="이미 본 영화">${front.keys.map(poster).join('')}</div>
      <div class="pick-tools"><span data-selection aria-live="polite">눌러서 선택 · 다시 눌러 취소</span>
        <button data-do="custom">다른 영화도 고르기 ${arrow}</button>
      </div>
      <button class="primary" data-do="decide"><span>${actionLabel(0)}</span><small>한 편 추천받기</small>${arrow}</button>
      <div class="pick-fact"><span class="unknown-frame" aria-hidden="true">?</span><span data-fact>${pickFact(issue, new Set(), front)}</span></div>
      <noscript><p>영화를 고르려면 자바스크립트를 켜 주세요. 아래에서 실제 답변을 볼 수 있어요.</p></noscript>
    </div>
  </section>
  <div class="mobile-credit">${question}<br>${credit(issue)} · <span class="answer-count">AI 답변 ${issue.rows.length}개</span></div>`
}

// These links remain available to readers without JavaScript. The first
// recommendation only appears after the viewer has made a choice.
export function questionNotes(issue) {
  const films = issue.rows[issue.start].titles
  const count = nFilms(films.length)
  const data = evidence(issue, new Set(films))
  const joint = issue.rows.filter(row => films.every(key => row.titles.includes(key)))
  return `<details class="origin"><summary>이 ${count}, 다 봤다면 어떤 영화가 남을까요?</summary>
    <div class="details"><p>${h(issue.text)} 같은 질문에 AI 여섯 곳이 4주 동안 답했어요. ${credit(issue)}</p>
      <p>${films.map(key => '〈' + film(issue, key) + '〉').join(' ')}. 답변 ${issue.rows.length}개 중 ${joint.length}개에 이 ${count}이 모두 나왔어요.</p>
      ${data.single.length ? `<p>본 영화를 빼고 딱 한 편만 남는 답변을 찾으면 〈${film(issue, data.single[0].left[0])}〉부터 볼 수 있어요.</p>${ledger(issue, data)}` : ''}
      <p>딱 한 편이 남는 답변이 없다면 이미 본 작품이 가장 많이 겹치는 답변부터 살펴봐요. 처음 고를 때는 가장 자주 나온 영화로 시작할 수 있어요.</p>
      <a href="/q/${h(issue.slug)}?week=${issue.week}">질문별 기록 보기 ↗</a>
    </div></details>`
}
