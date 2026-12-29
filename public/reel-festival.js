import { escapeHtml as h, source, ext } from './text.js'
import { art, arrow, brand, time, credit, film, info, ledger, finding, recordedAnswer } from './reel-view.js'
import { boxOffice, questionNotes } from './reel-entry.js'
import { evidence } from './reel-engine.js'
import { dateAt, festival, openingPair, printedTicket, ticketCode } from './reel-model.js'
import { coverStory, fridayPlan, newOpening, oncePerWeek, openingEvidence } from './reel-discovery.js'
import { featureEntry, firstFeature, featureProof, undoProposal, starterText, fourWeeks, openingText, stepShortcut, ticketFinding } from './reel-feature.js'
import { programme } from './reel-programme.js'
import { penLayer, penPath } from './reel-cut-model.js'
import { defaultLine } from './reel-pencil.js'
import { viewing, watchLinks } from './reel-watch.js'

const filmName = (slug) => h(programme[slug].title)
const at = (date) => date.slice(5).replace('-', '.')
const names = (list) => list.map((key) => `〈${filmName(key)}〉`).join(' ')
const mark = '<span class="ink">.</span>'
const title = 'id="headline" tabindex="-1"'
const microSource = (issue) => `<a href="${source('q', issue.slug)}" ${ext}>GenRank.com ↗</a> · ${h(issue.week)} 기준 4주`
const question = (issue) => `<a href="${source('q', issue.slug)}" ${ext}>${h(issue.text)} ↗</a>`
const checkIcon = '<svg viewBox="0 0 20 20" width="16" height="16" stroke="currentColor" fill="none" stroke-width="2" aria-hidden="true"><path d="m3 10 5 5L18 5"/></svg>'
const rollIcon = '<svg viewBox="0 0 24 24" width="21" height="21" fill="none" stroke="currentColor" stroke-width="1.75" aria-hidden="true"><rect x="2" y="4" width="20" height="16" rx="2"/><path d="M6 4v16M18 4v16M2 9h4m-4 6h4m12-6h4m-4 6h4M6 12h12"/></svg>'
const editIcon = '<svg viewBox="0 0 24 24" width="19" height="19" fill="none" stroke="currentColor" stroke-width="1.9" aria-hidden="true"><path d="M3 5h12M3 12h8M3 19h7M13 17l4 3 5-8"/></svg>'
const proofLink = (issue, row) => `<a class="from-answer" href="${source('q', issue.slug)}" ${ext}>${brand(row.ai)} ${time(row.week)} ↗</a>`
const seedsLabel = (keys) => !keys.length ? '처음 고른 영화' : keys.length === 1 ? names(keys) : `${names(keys.slice(0, 1))} 외 ${keys.length - 1}편`
const countLabel = (n) => n ? n + '주' : '0주'
const personButton = '<button data-do="custom" class="choose-personal">' + editIcon + ' 본 영화 다시 고르기' + arrow + '</button>'

function cover(key, year, prompt) {
  return `<button data-demo="${h(key)}" aria-label="${filmName(key)} 한 편으로 시작" class="premiere">
    ${art(key)}<span class="premiere-info"><span><strong>${filmName(key)}</strong>
      <small>${h(year)} · ${h(prompt)}</small></span>${arrow}</span></button>`
}

function originStory(issue, pair) {
  const { a, b } = pair
  const seed = [b.slug]
  const data = evidence(issue, new Set(seed))
  const { steps, hinge } = festival(issue, seed)
  return `<details class="origin festival-origin"><summary>어떤 영화로 시작하느냐에 따라 왜 ${pair.gap}주 차이가 날까요?</summary>
    <div class="details" id="festival-story">
      <p>${question(issue)} 같은 질문에 대한 AI 여섯 곳의 답변을 모았어요. ${microSource(issue)}</p>
      <p>〈${film(issue, a.slug)}〉 한 편에서 출발하면 ${a.count}편, 〈${film(issue, b.slug)}〉에서 시작하면 ${b.count}편이 이어져요.
        목록마다 본 제목을 지우고 남은 영화가 딱 하나인 답변을 찾아요. 다음 주에는 그 영화까지 봤다고 가정하고 같은 방식으로 찾아요.</p>
      ${hinge ? `<p>${proofLink(issue, hinge)} 답변 하나를 빼고 처음부터 계산하면 ${b.count}편 중 ${hinge.rest.length}편이 남아요.</p>` : ''}
      <ol class="origin-runs">${steps.map((step, i) => `<li><span>${i + 1}주 차 · 〈${film(issue, step.slug)}〉</span> ${proofLink(issue, step)} ${watchLinksSimple(step.slug)}</li>`).join('')}</ol>
      ${ledger(issue, data)}
    </div>
  </details>`
}

function watchLinksSimple(slug) {
  const offer = viewing(slug)
  return `<a href="${h(offer.href)}" ${ext}>${h(offer.caption)} ↗</a>`
}

export function festivalEntry(issue, pair = openingPair(issue), feature = coverStory(issue)) {
  const booth = boxOffice(issue)
  if (feature) return booth + featureEntry(issue, feature)
  if (!pair) return booth + questionNotes(issue)
  const { a, b, gap } = pair
  return booth + `<section class="sheet exhibition">
    <div class="brief">
      <p class="edition">감독 특집 · ${h(a.director)}</p>
      <h2>같은 감독의 영화인데<br>상영표는 <em>${gap}주</em>나 차이 나요.</h2>
      <p class="dek">둘 중 한 편만 봤다면 다음엔 어떤 영화가 이어질까요?</p>
    </div>
    <div class="playbill">
      <div class="stub"><span>${rollIcon} 한 편을 눌러 미리 보기</span><strong>FRI <i></i> 20:00</strong></div>
      <div class="festival-pair">${cover(b.slug, programme[b.slug].year, b.director)}${cover(a.slug, programme[a.slug].year, a.director)}</div>
    </div>
  </section>
  <div class="entry-tail">${originStory(issue, pair)}</div>`
}

function filmLine(issue, row) {
  return row.titles.map((key) => `〈${film(issue, key)}〉`).join(' ')
}

function crucial(issue, run, removed) {
  const { hinge, steps } = run
  if (run.first && steps.length === 1) return ''
  if (!hinge) return `<p class="robust">답변 ${issue.rows.length}개를 하나씩 빼고 다시 짜 봐도 상영 편수는 같아요.</p>`
  const amount = steps.length - hinge.rest.length
  const question = hinge.rest.length
    ? `이 답변이 빠지면 ${amount}주가 사라져요.`
    : `이 답변이 빠지면 ${steps.length === 1 ? '이 영화가' : '전부'} 사라져요.`
  return `<div class="crucial${removed ? ' subtracted' : ''}">
    <div class="source-hinge">${proofLink(issue, hinge)}<span>${hinge.titles.length}편</span></div>
    <div class="source-films">${filmLine(issue, hinge)}</div>
    <strong>${removed ? `${steps.length}주에서 ${hinge.rest.length}주로 줄었어요.` : question}</strong>
    <button data-do="omit" aria-pressed="${removed}">${removed ? '답변 다시 넣기' : '이 답변 빼 보기'} ${arrow}</button>
    <details><summary>이 답변을 고른 이유</summary>
      <p>${issue.rows.length}개 답변을 하나씩 빼고 같은 출발점에서 상영표를 매번 다시 짰어요. 빠진 주 수가 가장 많은 답변${hinge.tied === 1 ? '은 이 답변 하나예요.' : ' ' + hinge.tied + '개 중 날짜와 서비스 순서로 첫 번째를 보여 드려요.'}
      ${run.first ? '직접 고른 첫 영화는 빼지 않아요. ' : ''}나머지 조건과 원래의 4주간 언급 횟수는 그대로 두었어요. ${microSource(issue)}</p>
    </details>
  </div>`
}

function billRow(issue, row, i, state, lost) {
  const watched = state.done.includes(row.slug)
  const date = dateAt(state.start, i)
  const label = viewing(row.slug).caption
  const tag = lost ? '빠진 영화' : watched ? '관람' : '상세'
  return `<li class="showing${lost ? ' lost' : watched ? ' stamped' : ''}">
    <button type="button" data-film="${row.id}"${lost ? ' disabled' : ''} aria-label="${i+1}주 차 ${filmName(row.slug)} ${tag}">
      <span class="friday"><b>${at(date)}</b><span>금요일</span></span>
      ${art(row.slug)}
      <span class="feature-title"><strong>${filmName(row.slug)}</strong>
        <small>${lost ? '한 편으로 좁힐 수 없어요' : h(label)}</small></span>
      ${watched && !lost ? '<span class="ink-stamp">관람</span>' : lost ? '<span class="lost-sign">―</span>' : '<span class="open-month" aria-hidden="true">›</span>'}
    </button>
    <a class="bill-record" href="${source('q', issue.slug)}" ${ext} aria-label="${filmName(row.slug)} · ${h(row.ai)} ${h(row.week)} 측정 · GenRank 최신 질문 열기">${brand(row.ai)}<time datetime="${row.week}">${at(row.week)}</time></a>
  </li>`
}

function bill(issue, run, state) {
  const { steps, hinge } = run
  const active = state.omit && hinge ? hinge.rest : steps
  const lost = steps.filter((row) => !active.some((other) => other.slug === row.slug))
  const completed = active.filter((row) => state.done.includes(row.slug)).length
  return `<section class="playbill schedule${state.omit ? ' truncated' : ''}" aria-label="금요일별 상영표">
    <div class="stub"><span>${rollIcon} ${state.omit ? '답변 하나를 뺀 상영표' : '금요 상영표'}</span>
      <strong>${state.omit ? '다시 계산' : 'FRI <i></i> 20:00'}</strong></div>
    <div class="bill-title"><span>${h(state.start.slice(0, 4))}년 ${time(state.start)} 시작</span>
      ${state.omit ? `<span>${countLabel(steps.length)} → ${countLabel(active.length)}</span>` : '<button data-do="date">시작일 바꾸기</button>'}</div>
    <ol class="programme">${active.map((row, i) => billRow(issue, row, i, state, false)).join('')}
      ${lost.map((row) => billRow(issue, row, steps.indexOf(row), state, true)).join('')}</ol>
    ${state.omit ? `<div class="dropped">${lost.length}편이 더는 한 편씩 이어지지 않아요.</div>` :
      `<div class="export-links">
        <button data-do="poster">티켓 이미지</button>
        ${!completed && steps.length ? '<button data-do="calendar">남은 ' + (steps.length - completed) + '편 달력 파일 받기</button>' : ''}
        <button data-do="share">상영표 공유</button>
      </div>`}
    <div class="bill-source">${!state.omit && (!run.first || run.opening || !state.seeds.length) && state.seeds.length <= 3 ? '티켓의 QR로 이 상영표를 열 수 있어요. 관람 도장은 사진에만 남아요.<br>' : ''}${microSource(issue)}<br>날짜 옆 로고를 누르면 GenRank의 최신 질문 페이지가 열려요.${steps.some((row) => viewing(row.slug).href.includes('deep.wavve.com')) ? '<br>영화를 누르면 구독처도 볼 수 있어요. 대여료는 2026. 12. 29. 확인했어요.' : ''}</div>
  </section>`
}

const testSeed = (state, pair) => {
  if (!pair || state.seeds.length !== 1) return ''
  const slug = state.seeds[0]
  const other = slug === pair.a.slug ? pair.b.slug : slug === pair.b.slug ? pair.a.slug : null
  return other ? `<button data-demo="${h(other)}" class="compare-seed">〈${filmName(other)}〉에서 시작하면? ${arrow}</button>` : ''
}
const back = '<button class="back" data-do="back"><span aria-hidden="true">←</span> 처음으로</button>'

function stopped(issue, state, run, pair) {
  const { seeds } = state
  if (state.reply || state.previous || !Object.keys(issue.films).some(key => issue.films[key].eligible && !seeds.includes(key))) {
    return `<div class="sheet no-run">
      <div class="brief">${back}
        <p class="edition">${time(state.start)} 금요일 저녁 8시</p>
        <h1 ${title}>이번엔 더 권할<br>영화가 없어요${mark}</h1>
        <p class="dek">${seeds.length}편을 빼고 나니 지난 4주간의 답변에는 관람처를 확인한 영화가 더 없어요.</p>
        <p class="basis">${microSource(issue)}</p>
        <div class="last-proposal">${undoProposal(state) || '<button data-do="custom">본 영화 다시 고르기</button>'}</div>
      </div>
      <div class="playbill">
        <div class="stub"><span>이번에 뺀 영화</span><strong>${seeds.length}편</strong></div>
        <p>${seeds.map(key => '〈' + film(issue, key) + '〉').join(' ')}</p>
        <a class="primary" href="${issue.path === '/reel/world' ? '/' : '/reel/world'}">${issue.path === '/reel/world' ? '한국' : '세계'} 영화에서 찾기 ${arrow}</a>
      </div>
    </div>`
  }
  const selected = new Set(seeds)
  const matches = issue.rows.filter((row) => row.titles.some((key) => selected.has(key)))
  const left = matches.map((row) => row.titles.filter((key) => !selected.has(key)).length)
  const smallest = Math.min(...left)
  const why = smallest > 1
    ? `어느 답변에서 지워도 다른 영화가 최소 ${smallest}편 남아요.`
    : '본 영화를 지운 뒤 소개할 작품이 딱 한 편만 남는 답변은 없었어요.'
  return `<div class="sheet no-run">
    <div class="brief">${back}
      <p class="edition">${seedsLabel(seeds)} · ${state.preview ? '미리보기' : '내 상영표'}</p>
      <h1 ${title}>한 편으로<br>좁혀지지 않아요${mark}</h1>
      <p class="dek">답변 ${matches.length}개에서 ${seeds.length === 1 ? '〈' + film(issue, seeds[0]) + '〉 한 편을' : '고른 영화를'} 지웠어요. ${why}</p>
      <p class="basis">${microSource(issue)}</p>
      ${testSeed(state, pair)}
    </div>
    <div class="playbill">
      <div class="stub"><span>${rollIcon} 금요 상영표</span><strong>0주</strong></div>
      ${run.alternatives.length ? `<h2>첫 주는 직접 고를까요?</h2>
        <p>같은 답변에 나온 영화예요. 하나를 고르면 그다음 주부터 다시 한 편씩 찾아요.</p>
        ${run.alternatives.map(({ slug, row, rest }) => `<div class="try-a-film">
          <button data-extra="${h(slug)}">${art(slug)}<span><strong>${filmName(slug)}</strong>${rest.length ? '이어서 ' + rest.length + '편 더 보기' : '이 한 편으로 시작하기'}</span>${arrow}</button>
          <div>${watchLinksSimple(slug)} ${proofLink(issue, row)}</div>
        </div>`).join('')}` :
        '<h2>이 목록은 여기까지예요.</h2><p>다른 영화로 시작하거나 아래에서 다른 질문을 골라 보세요.</p>'}
      ${personButton}
    </div>
  </div>
  <div class="entry-tail">
    <details class="origin"><summary>${matches.length}개 답변에서 어떤 영화가 남았나요?</summary>
      <div class="details"><p>${question(issue)} · ${credit(issue)}</p><ol>
        ${matches.map((row) => `<li>${proofLink(issue, row)}<div>${row.titles.map((key) => selected.has(key)
          ? '<s>' + film(issue, key) + '</s>' : film(issue, key)).join(' · ')}</div></li>`).join('')}
      </ol></div>
    </details>
  </div>`
}

function recordFilm(remaining, following) {
  return `<div class="after-watching">
    <p>〈${filmName(remaining.slug)}〉 다 보셨나요?<small>${following ? '기록하면 ' + time(following) + '에 볼 영화가 나와요.' : '기록하면 이번 영화제가 끝나요.'}</small></p>
    <button data-record="${remaining.id}" data-pencil aria-label="〈${filmName(remaining.slug)}〉 관람 기록하기">${checkIcon}관람 기록하기${penLayer}</button>
  </div>`
}

function nextFilm(remaining) {
  const offer = viewing(remaining.slug)
  if (remaining.slug === '하녀') {
    return `<a class="primary archive-vod" href="${h(offer.href)}" ${ext}><span>한국영상자료원 <small>무료 VOD 찾기</small></span><span aria-hidden="true">↗</span></a>`
  }
  const [service, price] = offer.caption.split(' · ')
  const label = service === '상암 영상도서관' ? '상암 영상도서관에서 보기' :
    service.includes('찾기') ? service : service + '에서 보기'
  return `<button data-film="${remaining.id}" class="primary"><span>${h(label)}${price ? '<small>' + h(price) + '</small>' : ''}</span> ${arrow}</button>`
}

function trailerButton(row, line = defaultLine, reply = false) {
  if (!row) return ''
  return `<button data-teaser="${row.id}" class="cut-launch">
    <span aria-hidden="true">${art(row.slug)}
      <svg class="pen-print" viewBox="0 0 240 56" preserveAspectRatio="none"><path d="${penPath(line)}"/></svg>
      <svg class="roll-play" width="22" height="22" viewBox="0 0 24 24"><circle cx="12" cy="12" r="11" fill="#20241f"/><path d="M9 6.5v11L18 12z" fill="white"/></svg>
    </span>
    <span>${reply ? '답장에 담긴 10초 예고편 보기' : '친구에게 보낼 초대장 만들기'}<small>${reply ? '새로 고른 영화와 약속 날짜를 담았어요' : '10초 예고편 · 링크는 바로 복사할 수 있어요'}</small></span>${arrow}
  </button>`
}

function replyView(issue, state, run) {
  const row = run.steps[0]
  const offer = viewing(row.slug)
  return `<section class="sheet festival-result counter-offer">
    <div class="brief feature-story">
      <p class="received">〈${filmName(state.seeds.at(-1))}〉 대신 이 영화는 어때요?</p>
      ${state.moved ? '<p class="service-hint">원래 약속 시간이 지나서 다가오는 금요일로 옮겼어요.</p>' : ''}
      ${firstFeature(issue, state, run)}
      <button class="primary" data-counter disabled>답장 링크 복사 ${arrow}</button>
      <div class="copy-feedback" role="status">이번에 뺀 영화도 친구에게 보여요. 복사한 링크를 대화창에 붙여 넣으세요.</div>
      ${trailerButton(row, state.line, true)}
      <a class="counter-venue" href="${h(offer.href)}" ${ext}>${h(offer.caption)} ↗</a>
    </div>
    ${featureProof(issue, state, run, row)}
  </section>`
}

function featuredBrief(issue, state, run, remaining) {
  const { seeds } = state
  const finished = `<p class="edition">내 금요 영화제</p><h1 ${title}>마지막 영화까지<br>다 보셨어요${mark}</h1>`
  const last = state.done.at(-1)
  const watchedOn = last && dateAt(state.start, run.steps.findIndex(row => row.slug === last))
  const next = remaining && dateAt(state.start, run.steps.indexOf(remaining))
  const later = run.steps.findIndex(step => step !== remaining && !state.done.includes(step.slug))
  const following = later > -1 ? dateAt(state.start, later) : undefined
  const original = !state.done.length && run.opening?.type === 'unique' &&
    fridayPlan(issue, seeds, state.original ? state.original.first : newOpening(issue, seeds)).steps[0]
  const other = !state.done.length && run.opening?.type === 'companion' && fridayPlan(issue, seeds).steps[0]
  return `<div class="brief feature-story">
    ${original || state.shared ? `<div class="top-line">${original ? `<button class="back" data-do="original"><span aria-hidden="true">←</span> 첫 추천 〈${filmName(original.slug)}〉로 돌아가기</button>` : back}</div>` : ''}
    ${state.shared ? '<p class="received">친구가 보낸 상영표예요. 내 관람 기록은 그대로예요.</p>' : ''}
    ${state.done.length ? `<div class="attended"><span>${checkIcon} ${time(watchedOn)} 〈${filmName(last)}〉 관람 완료</span>
      ${state.undoStamp ? '<button data-do="undo-stamp">기록 취소</button>' : ''}
      ${remaining ? `<button data-do="calendar">남은 ${run.steps.length - state.done.length}편 달력 파일 받기</button>` : ''}</div>
      <output class="calendar-note"></output>` : ''}
    ${remaining ? firstFeature(issue, state, run, remaining) : finished}
    <div class="poster-actions">${remaining ? nextFilm(remaining) : '<button class="primary" data-do="custom">다음 상영표 만들기</button>'}</div>
    ${remaining?.slug === '하녀' ? `<p class="service-hint">김기영 감독의 1960년작 〈하녀〉를 고르세요. <button data-film="${remaining.id}">작품 정보</button></p>` : ''}
    ${other && other.slug !== remaining.slug ? `<button class="advance" data-do="familiar">다른 영화로 바꾸기 · 〈${filmName(other.slug)}〉 ${arrow}</button>` : ''}
    ${trailerButton(remaining, state.line)}
    <div class="keep-bill">
      ${remaining ? `<button data-do="custom" class="edit-films">${editIcon} 본 영화 목록 수정</button>` : ''}
      ${state.saved ? '<button data-do="manage">저장한 상영표 관리</button>' : '<button data-do="pin">이 기기에 상영표 저장</button>'}
    </div>
    ${state.saved && next && !state.done.length ? `<p class="saved-note">이 기기에 상영표를 저장했어요. 다시 오시면 ${time(next)}에 볼 〈${filmName(remaining.slug)}〉부터 이어져요.</p>` : ''}
    ${remaining && !state.undoStamp ? recordFilm(remaining, following) : ''}
    ${!state.done.length && !run.first && !state.passed?.length ? stepShortcut(issue, seeds, run.steps) : ''}
  </div>`
}

export function runningView(issue, state, run = fridayPlan(issue, state.seeds)) {
  const pair = openingPair(issue)
  const { steps, hinge } = run
  if (!steps.length) return stopped(issue, state, run, pair)
  const remaining = steps.find((row) => !state.done.includes(row.slug))
  if (state.reply) return replyView(issue, state, run)
  const current = state.omit ? hinge.rest : steps
  const n = current.length
  const heading = state.omit && !n ? '상영표가 <br>비었어요' :
    `<span class="ink">${n}주</span> 동안 <br>한 편씩 봐요`
  const seed = seedsLabel(state.seeds)
  const label = state.shared ? '공유받은 상영표' : state.preview ? '미리 보기' : state.saved ? '내 상영표' : state.seeds.length ? '본 영화로 만든 상영표' : '첫 추천'
  const featured = !state.omit
  const data = run.opening ? openingEvidence(issue, state.seeds, run.opening) :
    evidence(issue, new Set(run.first ? [...state.seeds, run.first] : state.seeds))
  return `<div class="sheet festival-result${featured && remaining ? ' take-one' : ''}">
    ${featured ? featuredBrief(issue, state, run, remaining) : `<div class="brief">${back}
      <p class="edition">${seed} · ${label}</p>
      <h1 ${title}>${heading}${mark}</h1>
      <p class="festival-lead">${!n ? '이번에는 첫 영화부터 고를 수 없어요.' : '나머지 답변으로 다시 짠 상영표예요. 저장한 일정은 바뀌지 않아요.'}</p>
      ${state.seeds.length > 1 ? `<details class="starting"><summary>출발 영화 ${state.seeds.length}편</summary>${names(state.seeds)}</details>` : ''}
      ${crucial(issue, run, state.omit)}
      ${!run.first ? testSeed(state, pair) : ''}
      <button data-do="custom" class="edit-films">${editIcon} 본 영화 고르기</button>
    </div>`}
    ${featured && remaining ? featureProof(issue, state, run, remaining) : ''}
    <div class="next-fridays">
      ${!state.omit && steps.length > 1 ? `<h2>다음 금요일에도 한 편씩</h2><p>${run.opening?.type === 'unique' ? '여러 답변에 나온 영화는 첫 주에만 뺐어요. 다음 주부터는 본 영화만 지우고 한 편을 찾아요.' : '한 편을 보고 나면 무엇이 남을지, 같은 방법으로 미리 골라 봤어요.'}</p>` : ''}
      ${bill(issue, run, state)}
    </div>
    <div class="entry-tail bill-evidence">
      ${featured && !state.shared && run.opening?.type !== 'unique' ? back : ''}
    ${run.hinge && !state.omit ? `<details class="sensitivity"><summary>답변 하나만 빼도 상영표가 달라질까요?</summary>${crucial(issue, run, false)}</details>` : ''}
    <p>${question(issue)} · ${credit(issue)}</p>
    <p>같은 질문에 AI 여섯 곳이 네 번씩 답했어요. 각 답변에서 처음에 뺀 영화와 앞선 금요일에 볼 영화를 차례로 지워 봤어요. 다 보고 ‘관람 기록하기’를 누르면 관람 도장이 찍혀요.</p>
    ${state.omit ? '<p>아래에는 답변을 빼기 전의 기록을 표시해요.</p>' : ''}
    ${run.first && !run.opening && steps.length > 1 ? '<p>첫 영화까지 지운 뒤 두 번째 영화를 고른 과정이에요.</p>' : ''}
    ${run.first && !run.opening && steps.length === 1 ? '' : ledger(issue, data)}
    </div>
  </div>`
}

export function screeningDetails(issue, state, rows, index, record = false) {
  const row = rows[index]
  const done = state.done.includes(row.slug)
  const m = programme[row.slug]
  const friday = dateAt(state.start, index)
  const watched = new Set([...state.seeds, ...rows.slice(0, index).map((step) => step.slug)])
  const data = evidence(issue, watched)
  const offer = viewing(row.slug)
  const note = oncePerWeek(issue, row.slug)
  const stamp = state.omit ? '<p>답변을 뺀 결과를 보고 있어요. 원래 상영표에서 관람을 기록할 수 있어요.</p>' :
      `<button class="attend" data-stamp="${row.id}" ${done ? '' : 'data-pencil'}>${checkIcon}
        ${done ? '관람 기록 취소' : '다 봤어요 · 관람 도장 찍기' + penLayer}</button>
      ${!done && rows.some((s) => s.id !== row.id && !state.done.includes(s.slug)) ?
        '<p class="after-stamp">도장을 찍으면 다음에 볼 영화가 나와요. 버튼을 가로질러 선을 그으면 다음 영화의 예고편도 열려요.</p>' : ''}`
  return `<div class="dialog-head"><strong>${time(friday)} 금요일 · ${index + 1}주 차</strong>
    <button data-do="close">닫기</button></div>
    <div class="now-playing${record ? ' recording' : ''}">${art(row.slug)}
      <h2 id="drawer-title">〈${filmName(row.slug)}〉</h2>
      <div class="film-credit">${info(m)}</div>
      ${record ? stamp : ''}
      <p>${h(m.intro)}</p>
    </div>
    <strong class="offer-info">${h(offer.caption)}</strong>${watchLinks(row.slug)}
    ${!record ? stamp : ''}
    <section class="next-source">
      <h3>이 영화가 ${index + 1}주 차인 이유</h3>
      ${proofLink(issue, row)}
      ${recordedAnswer(issue, row)}
      <p class="answer-cut">${row.titles.map((key) => key === row.slug ?
        `<b>${film(issue, key)}</b>` : watched.has(key) ? `<s>${film(issue, key)}</s>` : film(issue, key)).join(' · ')}</p>
      <p>${row.type ? openingText(issue, row) : row.starter ? starterText(issue, row) : row.manual ? '한 편으로 좁혀지지 않아, 이 답변에 함께 나온 영화 중에서 직접 고른 개막작이에요.' : (index ? '앞에서 본 것으로 가정한 영화까지' : '처음 고른 영화를') + ' 지우면 이 답변에는 〈' + filmName(row.slug) + '〉 한 편만 남아요.'}</p>
      ${note ? fourWeeks(issue, note) : !state.omit && data.pick?.id === row.id ? finding(issue, data) : credit(issue)}
      <a class="more-source" href="/e/movie/${encodeURIComponent(row.slug)}?week=${issue.week}">〈${filmName(row.slug)}〉의 다른 추천 기록 보기</a>
    </section>`
}

export function makeTicket(issue, state, run, origin) {
  const { seeds, start, done } = state
  const print = printedTicket(issue, seeds, start, run.first)
  return {
    scan: print && origin + print,
    seeds, question: issue.text, answers: issue.rows.length, source: source('q', issue.slug), week: issue.week,
    discovery: ticketFinding(issue, seeds, run),
    link: origin + ticketCode(issue, seeds, start, run.first),
    steps: run.steps.map(({ slug, week, ai, manual, starter }, i) => ({
      slug, manual, starter, date: dateAt(start, i), seen: done.includes(slug), week, ai, watch: viewing(slug).href,
    })),
    hinge: run.hinge ? { week: run.hinge.week, ai: run.hinge.ai, left: run.hinge.rest.length } : null,
  }
}
