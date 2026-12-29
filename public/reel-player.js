import { escapeHtml as h, source, ext } from './text.js'
import { advance, coverStory, fridayPlan, openingEvidence } from './reel-discovery.js'
import { openingPair, available, firstFriday, dateAt, readTicket, ticketCode } from './reel-model.js'
import { festivalEntry, runningView, screeningDetails, makeTicket } from './reel-festival.js'
import { calendarText, posterBlob } from './reel-export.js'
import { programme } from './reel-programme.js'
import { inspect, art, arrow } from './reel-view.js'
import { defaultLine, sampleLine, bindPencil } from './reel-pencil.js'
import { makeCut, penPath } from './reel-cut-model.js'
import { cut } from './reel-engine.js'
import { readPin, pinKey, forgetEverywhere, savedProgrammes } from './reel-library.js'

function download(blob, filename) {
  const a = document.createElement('a')
  a.href = URL.createObjectURL(blob)
  a.download = filename
  document.body.append(a)
  a.click()
  a.remove()
  setTimeout(() => URL.revokeObjectURL(a.href), 30000)
}

const sameTicket = (a, b) => a && b && a.first === b.first && a.start === b.start && a.week === b.week &&
  a.seeds.length === b.seeds.length && a.seeds.every((key) => b.seeds.includes(key))
const heading = (text) => `<div class="dialog-head"><h2 id="drawer-title">${text}</h2><button data-do="close">닫기</button></div>`
const canSave = (slug) => Object.hasOwn(programme, slug)

export function playFestival(issue, book, storage) {
  const pair = openingPair(issue)
  const feature = coverStory(issue)
  const stage = document.getElementById('stage')
  const base = stage.innerHTML
  const live = document.getElementById('live')
  const drawer = document.getElementById('drawer')
  const saved = document.getElementById('saved')
  const link = readTicket(issue, location.hash)
  let pin = readPin(issue)
  let line = defaultLine
  let state, run, draft, timer, activeRow, sharedLink, advancing
  const eligible = Object.keys(issue.films).filter((key) => available(issue, key))
  const visible = (slug) => available(issue, slug)
  const seen = () => [...book.seen].filter(visible)
  const notice = (text) => {
    live.textContent = text
    live.className = 'festival-message'
    clearTimeout(timer)
    timer = setTimeout(() => { live.className = 'sr' }, 2200)
  }
  function focusTop() {
    stage.querySelector('#headline')?.focus({ preventScroll: true })
    window.scrollTo(0, 0)
  }
  function showDialog(html, cls = '') {
    drawer.className = 'festival-dialog ' + cls
    drawer.innerHTML = html
    if (!drawer.open) drawer.showModal()
    drawer.scrollTop = 0
  }
  function updateBadge() {
    saved.hidden = false
    saved.querySelector('span').textContent = String(book.seen.size)
  }
  function writeBook() {
    updateBadge()
    try {
      localStorage.setItem(storage, JSON.stringify({ seen: [...book.seen], last: book.last }))
    } catch {
      notice('이 기기에 저장할 수 없어 지금 연 탭에서만 기억해요.')
    }
  }
  function commitPin() {
    const item = { seeds: state.seeds, first: run.first, start: state.start, week: issue.week, line: state.line, done: [...state.done] }
    try {
      localStorage.setItem(pinKey(issue), JSON.stringify(item))
      pin = item
      state.saved = true
      state.shared = state.preview = false
      return true
    } catch {
      notice('저장 공간을 사용할 수 없어요. 티켓 이미지를 받아 주세요.')
      return false
    }
  }
  function render(focus = false) {
    stage.innerHTML = runningView(issue, state, run)
    if (focus) focusTop()
  }
  function begin(seeds, options = {}) {
    if (!seeds.length || !seeds.every(visible)) return
    const start = options.start || firstFriday()
    run = fridayPlan(issue, seeds, options.first)
    const saved = !!sameTicket(pin, { week: issue.week, start, seeds, first: run.first })
    line = options.line || (saved && pin.line) || line
    state = { seeds: [...seeds], start, line, reply: options.reply, preview: !saved && !!options.preview, shared: !saved && !!options.shared,
      advanced: options.advanced, omit: false, saved, done: saved ? run.steps.map((row) => row.slug).filter((key) => pin.done.includes(key)) : [] }
    if (drawer.open) drawer.close()
    render(true)
  }
  function resume() {
    if (!pin) return
    if (pin.week !== issue.week) {
      location.assign(ticketCode({ ...issue, week: pin.week }, pin.seeds, pin.start, pin.first))
      return
    }
    begin(pin.seeds, pin)
  }
  function returning() {
    const slot = stage.querySelector('#returning')
    if (!slot) return
    const old = pin?.week !== issue.week
    if (pin) {
      const plan = old ? [] : fridayPlan(issue, pin.seeds, pin.first).steps
      const next = plan.findIndex((step) => !pin.done.includes(step.slug))
      const progress = old ? pin.week + ' 기준' : `${pin.done.length} / ${plan.length}편 관람`
      const nextFilm = next < 0 ? '' : `<span>${dateAt(pin.start, next).slice(5).replace('-', '.')} · 다음 영화 〈${h(programme[plan[next].slug].title)}〉</span>`
      slot.innerHTML = `<strong>내 금요 영화제 · ${h(progress)}</strong>
        <button data-do="resume">상영표 열기</button>${nextFilm}`
    } else if (seen().length) {
      slot.innerHTML = `이 기기에 본 영화 ${seen().length}편이 있어요. <button data-do="custom">이어서 고르기</button>`
    }
    slot.insertAdjacentHTML('beforeend', savedProgrammes(issue.path))
  }
  function startOver() {
    drawer.close()
    line = defaultLine
    state = run = undefined
    if (location.hash.startsWith('#fri=')) {
      location.assign(issue.path)
      return
    }
    stage.innerHTML = pair || feature ? festivalEntry(issue, pair, feature) : base
    if (!pair && !feature) return location.assign(issue.path)
    returning()
    focusTop()
  }
  function choose() {
    const actual = seen()
    draft = new Set([...actual, ...(state?.seeds || [])])
    showDialog(`${heading('본 영화 고르기')}
      <p>${h(issue.text)}<br>이 질문에 나온 영화 중 본 작품에 표시해 주세요.</p>
      <div class="selection">
        ${eligible.map((key) => `<button data-draft="${h(key)}" aria-pressed="${draft.has(key)}">
          ${art(key)}<span>${h(programme[key].title)}<small>${h(programme[key].year)} · ${h(programme[key].director)}</small></span>
          <b aria-hidden="true">✓</b></button>`).join('')}
      </div>
      <p class="selection-source"><a href="${source('q', issue.slug)}" ${ext}>GenRank.com ↗</a> · ${issue.week} 기준 4주</p>
      <div class="choose-footer">
        <button data-do="clear">선택 해제</button>
        <button class="primary" data-do="build"></button>
      </div>`, 'choose')
    draftLabel()
  }
  function draftLabel() {
    const submit = drawer.querySelector('[data-do="build"]')
    submit.disabled = !draft.size
    submit.textContent = draft.size ? '본 영화 ' + draft.size + '편으로 만들기' : '본 영화를 골라 주세요'
  }
  function showRecord() {
    showDialog(`${heading('본 영화 ' + book.seen.size + '편')}
      <p>‘본 영화 고르기’에서 선택하거나 관람 도장을 찍은 작품만 이 기기에 저장해요.</p>
      ${pin ? '<button class="primary" data-do="resume">저장한 상영표 열기</button>' : ''}
      ${savedProgrammes(issue.path)}
      <ul>${[...book.seen].reverse().map((key) => `<li><a href="${source('e', key)}" ${ext}>${h(programme[key].title)} ↗</a>
        <button data-forget="${h(key)}">삭제</button></li>`).join('')}</ul>
      <button class="primary" data-do="custom">본 영화 고르기</button>
      ${book.seen.size || pin || savedProgrammes(issue.path) ? '<button class="clear-book" data-do="reset">모든 관람 기록과 상영표 지우기</button>' : ''}`)
  }
  function manage() {
    showDialog(`${heading('내 금요 영화제')}
      <p>${h(state.start)}부터 금요일마다 한 편씩, 총 ${run.steps.length}편이에요. 관람 도장은 이 기기에만 남아요. 이미지를 저장하면 도장도 함께 찍혀요.</p>
      <button class="primary" data-do="date">첫 금요일 바꾸기</button>
      <button class="clear-book" data-do="unpin">상영표만 지우기</button>`)
  }
  function requestPin() {
    if (pin && !state.saved) {
      showDialog(`${heading('저장한 상영표를 바꿀까요?')}<p>이 목록에서는 상영표 한 장을 보관할 수 있어요. 기존 상영표를 교체해도 본 영화 기록은 남아요.</p>
        <button class="primary" data-do="replace">새 상영표 저장</button>`)
    } else save()
  }
  function save() {
    drawer.close()
    if (!commitPin()) return
    render()
    notice('상영표를 저장했어요. 다음에 이 기기에서 이어 볼 수 있어요.')
  }
  function firstDay() {
    const start = firstFriday()
    showDialog(`${heading('언제부터 볼까요?')}
      <p>상영표와 달력의 날짜가 함께 바뀌어요. 시간은 매주 금요일 저녁 8시예요.</p>
      ${Array.from({ length: 6 }, (_, i) => dateAt(start, i)).map((d) =>
        `<button class="friday-pick" data-day="${d}">${d} 금요일 ${arrow}</button>`).join('')}`)
  }
  function showFilm(id) {
    const active = state.omit ? run.hinge.rest : run.steps
    const index = active.findIndex((row) => row.id === id)
    if (index === -1) return
    activeRow = active[index]
    showDialog(screeningDetails(issue, state, active, index), 'programme-detail')
  }
  async function trailer(row) {
    const clip = makeCut(issue, row, dateAt(state.start, run.steps.indexOf(row)), state.line)
    if (!clip) return notice('이번 작품은 예고편을 만들 수 없어요. 상영표를 공유해 보세요.')
    const current = state
    try {
      const { preview } = await import('./reel-trailer.js')
      if (current === state && !drawer.open && !document.querySelector('.cut-dialog')) preview(issue, clip)
    } catch {
      notice('예고편을 열지 못했어요. 연결을 확인하고 다시 시도해 주세요.')
    }
  }
  function stamp(id, stroke) {
    if (id !== activeRow?.id || state.omit) return
    const key = activeRow.slug
    const wasSeen = state.done.includes(key)
    if (wasSeen) {
      state.done = state.done.filter((slug) => slug !== key)
      book.seen.delete(key)
      try { forgetEverywhere(key) } catch { notice('저장 공간을 확인해 주세요.') }
    } else {
      state.reply = false
      if (stroke) state.line = line = stroke
      state.done.push(key)
      book.seen.add(key)
    }
    writeBook()
    drawer.close()
    if (pin && !state.saved) {
      render()
      notice('본 영화 목록을 바꿨어요. 이 도장을 보관하려면 상영표도 저장해 주세요.')
      return
    }
    if (!commitPin()) return render()
    render()
    notice(wasSeen ? '관람 도장을 지웠어요.' : '〈' + programme[key].title + '〉 관람 도장을 찍었어요.')
    const next = run.steps.find((row) => !state.done.includes(row.slug))
    if (!wasSeen && next) trailer(next)
  }
  async function exportTicket(which, button) {
    if (!run?.steps.length || state.omit) return
    const ticket = makeTicket(issue, state, run, location.origin)
    const filename = '남은-한-편-' + ticket.steps[0].date
    button.disabled = true
    try {
      if (which === 'calendar') {
        download(new Blob([calendarText(ticket)], { type: 'text/calendar;charset=utf-8' }), filename + '.ics')
        notice('달력 앱에서 받은 파일을 열면 남은 날짜가 추가돼요.')
      } else {
        download(await posterBlob(ticket), filename + '.png')
        notice('금요 영화제 티켓을 이미지로 만들었어요.')
      }
    } catch {
      notice('이 기기에서는 파일을 만들지 못했어요. 링크 공유를 이용해 주세요.')
    } finally { button.disabled = false }
  }
  function share() {
    sharedLink = location.origin + ticketCode(issue, state.seeds, state.start, run.first)
    showDialog(`${heading('내 상영표 공유')}
      <p>${state.seeds.map((key) => '〈' + h(programme[key].title) + '〉').join(' ')}에서 시작하는 ${run.steps.length}주 상영표예요.</p>
      <p>받는 사람은 출발 영화와 날짜를 볼 수 있어요. 관람 도장은 공유하지 않아요.</p>
      <button class="primary" data-do="copy">${navigator.share ? '공유하기' : '링크 복사'}</button><p id="feedback" role="status"></p>`)
  }
  async function copy() {
    const status = drawer.querySelector('#feedback')
    try {
      if (navigator.share) {
        await navigator.share({ title: '남은 한 편', text: `내 금요 영화제 · ${run.steps.length}주 상영표`, url: sharedLink })
        drawer.close()
      } else {
        await navigator.clipboard.writeText(sharedLink)
        status.textContent = '링크를 복사했어요.'
      }
    } catch (e) {
      if (e.name === 'AbortError') return
      status.innerHTML = '<label>주소를 직접 복사해 주세요.<input readonly></label>'
      status.querySelector('input').value = sharedLink
      status.querySelector('input').select()
    }
  }

  function manageRecord(removed) {
    if (removed) book.seen.delete(removed)
    else book.seen.clear()
    if (state) state.done = removed ? state.done.filter((key) => key !== removed) : []
    try {
      forgetEverywhere(removed)
      pin = readPin(issue)
    } catch { notice('기기에서 저장 상태를 확인해 주세요.') }
    if (!removed) {
      pin = undefined
      if (state) state.saved = false
    }
    book.last = {}
    writeBook()
    if (state) render()
    else {
      stage.querySelector('#returning')?.replaceChildren()
      returning()
    }
    showRecord()
  }

  function action(event, stroke) {
    const b = event.target.closest('button')
    if (!b) return
    if (advancing) return
    const { demo, seat, extra, draft: toggle, forget, day, film, teaser, stamp: mark, do: act } = b.dataset
    if (seat != null) {
      const root = b.closest('.ledger')
      const starts = state?.seeds || [feature?.slug || pair.b.slug]
      const opening = run ? run.opening : feature?.run.opening
      const { cuts, pick } = opening ? openingEvidence(issue, starts, opening) :
        cut(issue, new Set(run?.first ? [...starts, run.first] : starts))
      for (const btn of root.querySelectorAll('[data-seat]')) btn.setAttribute('aria-pressed', btn === b)
      root.querySelector('.inspect').innerHTML = inspect(issue, cuts[Number(seat)], pick.id, opening?.slug)
    } else if (demo) {
      const reveal = b.closest('.reveal')
      line = stroke || defaultLine
      if (reveal && matchMedia('(prefers-reduced-motion: no-preference)').matches) {
        advancing = true
        const path = penPath(line)
        b.querySelector('.drawn path').setAttribute('d', path)
        for (const cell of reveal.querySelectorAll('.repeated')) {
          cell.insertAdjacentHTML('beforeend', `<svg class="trace" viewBox="0 0 240 100" preserveAspectRatio="none"><path transform="translate(0 22)" d="${path}"/></svg>`)
        }
        reveal.classList.add('developing')
        b.setAttribute('aria-busy', 'true')
        setTimeout(() => {
          advancing = false
          begin([demo], { preview: true })
        }, 630)
      } else begin([demo], { preview: true })
    } else if (act === 'advance') {
      const suggestion = advance(issue, state.seeds, run.steps)
      if (suggestion) {
        const index = run.steps.findIndex((row) => row.slug === suggestion.slug) + 1
        const advanced = { add: suggestion.add, index, seeds: state.seeds, preview: state.preview, shared: state.shared }
        begin([...state.seeds, ...suggestion.add], { start: state.start, preview: true, advanced })
      }
    } else if (act === 'restore' && state.advanced) {
      begin(state.advanced.seeds, { ...state.advanced, start: state.start })
    } else if (extra) begin(state.seeds, { preview: state.preview, first: extra, start: state.start })
    else if (film != null) showFilm(Number(film))
    else if (teaser != null) trailer(run.steps.find((row) => row.id === Number(teaser)))
    else if (mark != null) stamp(Number(mark), stroke)
    else if (day) {
      state.start = day
      drawer.close()
      if (state.saved) commitPin()
      render()
    } else if (toggle && visible(toggle)) {
      if (draft.has(toggle)) draft.delete(toggle)
      else draft.add(toggle)
      b.setAttribute('aria-pressed', draft.has(toggle))
      draftLabel()
    } else if (forget && canSave(forget)) {
      manageRecord(forget)
    } else if (act === 'unpin') {
      try { localStorage.removeItem(pinKey(issue)) } catch { notice('삭제할 수 없어요. 저장 설정을 확인해 주세요.'); return }
      state.saved = false
      pin = undefined
      drawer.close()
      render()
    } else if (act === 'reset') {
      b.textContent = '모든 목록에서 기록과 상영표를 지울까요?'
      b.dataset.do = 'reset-all'
    } else if (act === 'reset-all') manageRecord()
    else if (act === 'build') {
      for (const key of eligible) {
        if (book.seen.has(key) && !draft.has(key)) {
          try { forgetEverywhere(key) } catch { notice('저장 공간을 확인해 주세요.') }
          if (pin) pin.done = pin.done.filter((slug) => slug !== key)
        }
        book.seen.delete(key)
      }
      for (const key of draft) book.seen.add(key)
      writeBook()
      begin([...draft])
    } else if (act === 'clear') {
      draft.clear()
      for (const choice of drawer.querySelectorAll('[data-draft]')) choice.setAttribute('aria-pressed', false)
      draftLabel()
    } else if (act === 'omit') {
      state.omit = !state.omit
      render()
      const button = stage.querySelector('[data-do="omit"]')
      const parent = button.closest('.sensitivity')
      if (parent) parent.open = true
      button.focus({ preventScroll: true })
      const header = stage.querySelector('.festival-result')
      if (header.getBoundingClientRect().top < -80) header.scrollIntoView()
      live.className = 'sr'
      live.textContent = (state.omit ? '답변을 뺐어요. ' : '답변을 다시 넣었어요. ') +
        (state.omit ? run.hinge.rest.length : run.steps.length) + '편이 남아요.'
    } else if (act === 'calendar' || act === 'poster') exportTicket(act, b)
    else if (act === 'pin') requestPin()
    else if (act === 'resume') resume()
    else if (act === 'replace') save()
    else if (act === 'share') share()
    else if (act === 'copy') copy()
    else if (act === 'close') drawer.close()
    else if (act === 'back') startOver()
    else if (act === 'custom') choose()
    else if (act === 'manage') manage()
    else if (act === 'date') firstDay()
  }

  for (const root of [stage, drawer]) bindPencil(root, (target, code) => action({ target }, code))
  saved.addEventListener('click', showRecord)
  drawer.addEventListener('click', action)
  stage.addEventListener('click', action)
  updateBadge()
  if (link && new URLSearchParams(location.search).get('week') === issue.week) {
    const stroke = new URLSearchParams(location.hash.slice(1)).get('pen')
    const drawn = sampleLine(stroke) && link.seeds.length === 1
    begin(link.seeds, { reply: !!drawn, shared: !drawn, preview: !!drawn, line: drawn ? stroke : defaultLine, start: link.start, first: link.first })
  } else if (location.hash.startsWith('#fri=')) {
    if (!pair && !feature) return location.replace(issue.path)
    const message = document.createElement('aside')
    message.className = 'delayed'
    message.setAttribute('role', 'status')
    message.textContent = '상영표의 원래 기록을 열 수 없어요. 아래에서 새로 만들어 보세요.'
    stage.before(message)
  } else returning()
}
