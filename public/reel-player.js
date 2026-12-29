import { escapeHtml as h, source, ext } from './text.js'
import { advance, alternativeOpening, coverStory, fridayPlan, newOpening, openingEvidence } from './reel-discovery.js'
import { openingPair, available, firstChoice, firstFriday, dateAt, readTicket, ticketCode } from './reel-model.js'
import { festivalEntry, runningView, screeningDetails, makeTicket } from './reel-festival.js'
import { calendarText, download, posterBlob } from './reel-export.js'
import { programme } from './reel-programme.js'
import { actionLabel, pickFact } from './reel-entry.js'
import { inspect, art, arrow, time } from './reel-view.js'
import { defaultLine, bindPencil } from './reel-pencil.js'
import { makeCut, invitationCut, cutCode, penPath, excluded, readReply } from './reel-cut-model.js'
import { cut } from './reel-engine.js'
import { readPin, pinKey, forgetEverywhere, savedProgrammes } from './reel-library.js'

const sameTicket = (a, b) => a && b && a.first === b.first && a.start === b.start && a.week === b.week &&
  a.seeds.length === b.seeds.length && a.seeds.every((key) => b.seeds.includes(key))
const heading = (text) => `<div class="dialog-head"><h2 id="drawer-title">${text}</h2><button data-do="close">닫기</button></div>`
const canSave = (slug) => Object.hasOwn(programme, slug)

export function playFestival(issue, book, storage) {
  const pair = openingPair(issue)
  const feature = coverStory(issue)
  const stage = document.getElementById('stage')
  const live = document.getElementById('live')
  const drawer = document.getElementById('drawer')
  const saved = document.getElementById('saved')
  const link = readTicket(issue, location.hash)
  let pin = readPin(issue)
  let line = defaultLine
  let state, run, draft, draftPicks, timer, activeRow, sharedLink, advancing
  const eligible = Object.keys(issue.films).filter((key) => available(issue, key))
  const visible = (slug) => available(issue, slug)
  const seen = () => [...book.seen].filter(visible)
  const quick = new Set(seen())
  const strokes = new Map()
  const notice = (text) => {
    live.textContent = text
    live.className = 'festival-message'
    clearTimeout(timer)
    timer = setTimeout(() => { live.className = 'sr' }, 2200)
  }
  function focusTop() {
    stage.querySelector('#headline')?.focus({ preventScroll: true })
    window.scrollTo({ top: 0, behavior: 'instant' })
  }
  function showDialog(html, cls = '') {
    drawer.className = 'festival-dialog ' + cls
    drawer.innerHTML = html
    if (!drawer.open) drawer.showModal()
    drawer.scrollTop = 0
  }
  function updateBadge() {
    saved.hidden = false
    saved.setAttribute('aria-label', book.seen.size ? '내 기록, 본 영화 ' + book.seen.size + '편' : '내 기록, 본 영화와 저장한 상영표')
    const count = saved.querySelector('span')
    count.textContent = String(book.seen.size)
    count.hidden = !book.seen.size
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
    if (state.passed.length) item.passed = [...state.passed]
    if (state.chosen.length) item.chosen = [...state.chosen]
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
    if (state.reply) wireReply()
    if (focus) focusTop()
  }
  function begin(seeds, options = {}) {
    if ((!seeds.length && (!options.first || options.first !== firstChoice(issue))) || !seeds.every(visible)) return
    const start = options.start || firstFriday()
    run = fridayPlan(issue, seeds, options.first)
    const saved = !options.reply && !options.previous && !!sameTicket(pin, { week: issue.week, start, seeds, first: run.first })
    line = options.line || (saved && pin.line) || line
    state = { seeds: [...seeds], start, line, reply: options.reply, preview: !saved && !!options.preview, shared: !saved && !!options.shared,
      chosen: options.chosen || [],
      passed: options.passed?.length ? options.passed : (saved && pin.passed) || [], previous: options.previous, via: options.via, moved: options.moved,
      advanced: options.advanced, original: options.original, omit: false, saved, done: saved ? run.steps.map((row) => row.slug).filter((key) => pin.done.includes(key)) : [] }
    if (drawer.open) drawer.close()
    render(true)
  }
  // Crossing out a result replaces the proposal for that same Friday. Only
  // the attendance stamp may advance the programme and write a watch record.
  function passFilm(stroke) {
    const row = run.steps.find(step => !state.done.includes(step.slug))
    if (!row || state.omit) return
    const start = dateAt(state.start, run.steps.indexOf(row))
    const clip = proposal(row, start)
    if (!clip) return
    const passed = [...excluded(clip), row.slug]
    const seeds = [...new Set([...state.seeds, ...state.done, row.slug])]
    begin(seeds, { start, passed, line: stroke || defaultLine, preview: true, reply: state.reply,
      via: state.via, moved: state.moved, shared: state.shared, previous: { state, run } })
    live.className = 'sr'
    live.textContent = '〈' + programme[row.slug].title + '〉도 뺐어요. 날짜는 그대로예요.'
  }
  function undoPass(hops = 1) {
    if (!Number.isInteger(hops) || hops < 1) return
    let previous = state.previous
    while (previous && hops > 1 && !previous.state.done.length) {
      previous = previous.state.previous
      hops--
    }
    if (!previous || hops !== 1) return
    const start = state.start
    state = previous.state
    state.restored = true
    run = previous.run
    if (state.saved && !sameTicket(pin, { ...state, first: run.first, week: issue.week })) state.saved = false
    if (!state.done.length && !state.saved) state.start = start
    line = state.line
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
  function resetQuick() {
    quick.clear()
    strokes.clear()
    for (const key of seen()) quick.add(key)
  }
  function paintQuick() {
    const submit = stage.querySelector('[data-do="decide"]')
    if (!submit) return
    for (const button of stage.querySelectorAll('[data-pick]')) {
      const key = button.dataset.pick
      button.setAttribute('aria-pressed', quick.has(key))
      button.querySelector('.drawn path').setAttribute('d', quick.has(key) ? penPath(strokes.get(key) || defaultLine) : '')
    }
    submit.querySelector('span').textContent = actionLabel(quick.size)
    submit.querySelector('small').hidden = !!quick.size
    submit.classList.toggle('ready', !!quick.size)
    stage.querySelector('[data-selection]').textContent = quick.size ? '본 영화 ' + quick.size + '편 선택 · 눌러서 취소' : '눌러서 선택 · 다시 눌러 취소'
    stage.querySelector('[data-fact]').innerHTML = pickFact(issue, quick)
  }
  function returning(expanded = false) {
    const slot = stage.querySelector('#returning')
    if (!slot) return
    paintQuick()
    const booth = stage.querySelector('.box-office')
    if (booth) booth.hidden = !!pin && !expanded
    const old = pin?.week !== issue.week
    if (pin) {
      const plan = old ? [] : fridayPlan(issue, pin.seeds, pin.first).steps
      const i = plan.findIndex(step => !pin.done.includes(step.slug))
      const slug = plan[i]?.slug
      const date = slug && dateAt(pin.start, i)
      slot.innerHTML = `<div class="resume-bill">
        ${slug ? art(slug) : ''}
        <div role="heading" aria-level="1">${slug ? `<span>${time(date)} 금요일 저녁 8시</span><strong>다음 영화 〈${h(programme[slug].title)}〉</strong>` :
          `<strong>${old ? h(pin.week) + ' 기준 상영표' : '마지막 영화까지 다 보셨어요'}</strong>`}
        </div>
        ${slug ? '<button data-do="next">관람 기록하기</button>' : ''}
        <button data-do="resume">저장한 상영표 열기 ${arrow}</button>
      </div>
      <button class="new-choice" data-do="fresh" aria-controls="new-programme" aria-expanded="${expanded}">${expanded ? '새 영화 고르기 접기' : '다른 영화로 새 상영표 만들기'}</button>`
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
    stage.innerHTML = festivalEntry(issue, pair, feature)
    resetQuick()
    returning(true)
    focusTop()
  }
  function choose() {
    // A passed proposal is not a viewing record. Do not preselect it when
    // the viewer edits their own list, even on a resumed programme.
    draft = new Set(state ? seen() : quick)
    draftPicks = new Set(state ? state.chosen.filter(key => draft.has(key)) : strokes.keys())
    const preview = state?.advanced && !state.advanced.shared && !state.passed.length
    if (preview) for (const key of state.seeds) draft.add(key)
    const guidance = preview ? '미리 보기에서 고른 영화도 표시했어요. 보지 않은 영화는 눌러서 빼 주세요.' :
      state?.passed?.length ? '추천에서 넘긴 영화는 본 영화로 표시하지 않았어요.' : '이미 본 영화를 모두 골라 주세요.'
    showDialog(`${heading('본 영화 고르기')}
      <p>${guidance} ‘금요일에 볼 영화 찾기’를 누르면 이 기기에 관람 기록이 남아요.</p>
      <div class="selection">
        ${eligible.map((key) => `<button data-draft="${h(key)}" aria-pressed="${draft.has(key)}">
          ${art(key)}<span>${h(programme[key].title)}<small>${h(programme[key].year)} · ${h(programme[key].director)}</small></span>
          <b aria-hidden="true">✓</b></button>`).join('')}
      </div>
      <p class="selection-source"><a href="${source('q', issue.slug)}" ${ext}>GenRank.com ↗</a> · ${issue.week} 기준 4주</p>
      <div class="choose-footer">
        <output class="chosen-films"></output>
        <button data-do="clear">선택 해제</button>
        <button class="primary" data-do="build"></button>
      </div>`, 'choose')
    draftLabel()
  }
  function draftLabel() {
    const submit = drawer.querySelector('[data-do="build"]')
    const summary = drawer.querySelector('.chosen-films')
    const titles = [...draft].slice(-2).map(key => '〈' + programme[key].title + '〉').join(' ')
    summary.textContent = draft.size ? '본 영화 ' + draft.size + '편 선택 · ' + titles + (draft.size > 2 ? ' 외 ' + (draft.size - 2) + '편' : '') : ''
    submit.disabled = !draft.size && !firstChoice(issue)
    submit.textContent = draft.size ? actionLabel(draft.size) : '첫 영화 추천받기'
  }
  function showRecord() {
    showDialog(`${heading(book.seen.size ? '본 영화 ' + book.seen.size + '편' : '본 영화와 저장한 상영표')}
      <p>${book.seen.size ? '본 영화로 고르거나 관람 도장을 찍은 영화예요.' : '아직 본 영화로 기록한 작품이 없어요.'} 상영표를 저장해도 관람 기록은 바뀌지 않아요.</p>
      ${pin?.seeds.some(key => !book.seen.has(key)) ? `<p>상영표에서 뺀 영화 중 ${pin.seeds.filter(key => !book.seen.has(key)).map(key => '〈' + h(programme[key].title) + '〉').join(' ')}도 봤다면 아래에서 ‘본 영화 고르기’를 눌러 추가하세요.</p>` : ''}
      ${pin ? '<button class="primary" data-do="resume">저장한 상영표 열기</button>' : ''}
      ${savedProgrammes(issue.path)}
      <ul>${[...book.seen].reverse().map((key) => `<li><a href="${source('e', key)}" ${ext}>${h(programme[key].title)} ↗</a>
        <button data-forget="${h(key)}">삭제</button></li>`).join('')}</ul>
      <button class="primary" data-do="custom">본 영화 고르기</button>
      ${book.seen.size || pin || savedProgrammes(issue.path) ? '<button class="clear-book" data-do="reset">모든 관람 기록과 상영표 지우기</button>' : ''}`)
  }
  function manage() {
    const left = run.steps.length - state.done.length
    showDialog(`${heading('내 금요 영화제')}
      <p>${time(state.start)}부터 금요일마다 한 편씩, 모두 ${run.steps.length}편이에요. 관람 도장은 이 기기에만 남아요.</p>
      ${left ? `<button class="primary" data-do="calendar">남은 ${left}편 달력 파일 받기</button><p>관람 도장을 찍은 영화는 빼고 일정 파일(.ics)을 내려받아요.</p>` : ''}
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
    live.className = 'sr'
    live.textContent = '이 기기에 상영표를 저장했어요.'
  }
  function firstDay() {
    const start = firstFriday()
    showDialog(`${heading('언제부터 볼까요?')}
      <p>상영표와 달력의 날짜가 함께 바뀌어요. 시간은 매주 금요일 저녁 8시예요.</p>
      ${Array.from({ length: 6 }, (_, i) => dateAt(start, i)).map((d) =>
        `<button class="friday-pick" data-day="${d}">${d} 금요일 ${arrow}</button>`).join('')}`)
  }
  function showFilm(id, record = false) {
    const active = state.omit ? run.hinge.rest : run.steps
    const index = active.findIndex((row) => row.id === id)
    if (index === -1) return
    activeRow = active[index]
    showDialog(screeningDetails(issue, state, active, index, record), 'programme-detail')
  }
  async function wireReply() {
    const button = stage.querySelector('[data-counter]')
    if (!button) return
    const clip = makeCut(issue, run.steps[0], state.start, state.line, state.passed)
    const feedback = stage.querySelector('.copy-feedback')
    if (!clip) return
    const link = location.origin + cutCode(issue, clip)
    try {
      const { bindCopy } = await import('./reel-trailer.js')
      bindCopy(button, feedback, link, '답장 링크', { issue, clip })
      button.disabled = false
    } catch {
      button.hidden = true
      feedback.textContent = '이 주소를 복사해 보내세요. ' + link
    }
  }
  function proposal(row, date) {
    return row === run.steps[0] && !state.done.length
      ? invitationCut(issue, row, date, state.line, state.passed, state.chosen)
      : makeCut(issue, row, date, state.line)
  }
  async function trailer(row) {
    const clip = proposal(row, dateAt(state.start, run.steps.indexOf(row)))
    if (!clip) return notice('이번 작품은 예고편을 만들 수 없어요. 상영표를 공유해 보세요.')
    const current = state
    try {
      const { preview } = await import('./reel-trailer.js')
      if (current === state && !drawer.open && !document.querySelector('.cut-dialog')) preview(issue, clip, state.reply)
    } catch {
      notice('예고편을 열지 못했어요. 연결을 확인하고 다시 시도해 주세요.')
    }
  }
  function undoStamp() {
    const item = state.undoStamp
    if (!item || state.done.at(-1) !== item.key) return
    state.undoStamp = undefined
    state.done.pop()
    state.line = line = item.line
    if (!item.already) book.seen.delete(item.key)
    writeBook()
    if (state.saved) commitPin()
    render(true)
    notice('〈' + programme[item.key].title + '〉 관람 도장을 취소했어요.')
  }
  function stamp(id, stroke) {
    if (id !== activeRow?.id || state.omit) return
    const key = activeRow.slug
    const wasSeen = state.done.includes(key)
    if (wasSeen) {
      state.undoStamp = undefined
      state.done = state.done.filter((slug) => slug !== key)
      book.seen.delete(key)
      try { forgetEverywhere(key) } catch { notice('저장 공간을 확인해 주세요.') }
    } else {
      state.undoStamp = { key, line: state.line, already: book.seen.has(key) }
      state.reply = false
      if (stroke) state.line = line = stroke
      state.done.push(key)
      book.seen.add(key)
    }
    writeBook()
    drawer.close()
    if (pin && !state.saved) {
      render(true)
      notice('본 영화 목록을 바꿨어요. 이 도장을 보관하려면 상영표도 저장해 주세요.')
      return
    }
    if (!commitPin()) return render(true)
    render(true)
    if (wasSeen) notice('관람 도장을 지웠어요.')
    else {
      live.className = 'sr'
      live.textContent = '〈' + programme[key].title + '〉 관람을 기록했어요.'
    }
    const next = run.steps.find((row) => !state.done.includes(row.slug))
    if (stroke && !wasSeen && next) trailer(next)
  }
  async function exportTicket(which, button) {
    if (!run?.steps.length || state.omit) return
    const ticket = makeTicket(issue, state, run, location.origin)
    const pending = ticket.steps.filter(row => !row.seen)
    if (which === 'calendar' && !pending.length) return notice('모든 영화를 봤어요. 달력에 담을 일정이 없어요.')
    const filename = which === 'calendar' ? '금요-영화제-' + pending[0].date + '-부터-' + pending.length + '편' :
      '남은-한-편-' + ticket.steps[0].date
    button.disabled = true
    try {
      if (which === 'calendar') {
        download(new Blob([calendarText(ticket)], { type: 'text/calendar;charset=utf-8' }), filename + '.ics')
        if (drawer.open) drawer.close()
        const { date, slug } = pending[0]
        const when = Number(date.slice(5, 7)) + '월 ' + Number(date.slice(-2)) + '일'
        const note = pending.length > 1 ? `${when} 〈${programme[slug].title}〉부터 ${pending.length}편을 담았어요.` : `${when} 〈${programme[slug].title}〉 일정을 담았어요.`
        const receipt = stage.querySelector('.calendar-note')
        if (receipt) receipt.textContent = note + ' 받은 파일을 달력 앱에서 여세요.'
        else notice(note + ' 파일을 달력 앱에서 여세요.')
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
      <p>${time(state.start)}부터 금요일마다 한 편씩, 모두 ${run.steps.length}편이에요.</p>
      <p>${state.seeds.length ? '처음에 뺀 영화(' + state.seeds.map(key => '〈' + h(programme[key].title) + '〉').join(' ') + ')도 함께 보여요. ' : ''}관람 기록은 공유하지 않아요.</p>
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
      resetQuick()
      stage.querySelector('#returning')?.replaceChildren()
      returning()
    }
    showRecord()
  }

  function action(event, stroke) {
    const b = event.target.closest('button')
    if (!b) return
    if (advancing) return
    const { pick, demo, seat, extra, draft: toggle, forget, day, film, teaser, stamp: mark, do: act } = b.dataset
    if (pick && visible(pick)) {
      if (quick.has(pick)) {
        quick.delete(pick)
        strokes.delete(pick)
      } else {
        quick.add(pick)
        strokes.set(pick, stroke || defaultLine)
      }
      line = [...strokes.values()].at(-1) || defaultLine
      paintQuick()
    } else if (seat != null) {
      const root = b.closest('.ledger')
      const starts = state?.seeds || (feature || pair ? [feature?.slug || pair.b.slug] : issue.rows[issue.start].titles)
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
    } else if (act === 'exception') {
      const story = stage.querySelector('#festival-story').closest('details')
      story.open = true
      const summary = story.querySelector('summary')
      summary.focus({ preventScroll: true })
      summary.scrollIntoView({ block: 'start', behavior: 'instant' })
    } else if (act === 'fresh') {
      const booth = stage.querySelector('.box-office')
      booth.hidden = !booth.hidden
      b.setAttribute('aria-expanded', !booth.hidden)
      b.textContent = booth.hidden ? '다른 영화로 새 상영표 만들기' : '새 영화 고르기 접기'
      if (!booth.hidden) booth.querySelector('[data-pick]')?.focus()
    } else if (act === 'pass') {
      passFilm(stroke)
    } else if (act === 'undo-pass') {
      undoPass(Number(b.dataset.hops || 1))
    } else if (act === 'familiar') {
      begin(state.seeds, { start: state.start, chosen: state.chosen })
    } else if (act === 'rare') {
      begin(state.seeds, { first: newOpening(issue, state.seeds), start: state.start, chosen: state.chosen })
    } else if (act === 'unique') {
      const pick = alternativeOpening(issue, state.seeds, run.steps[0].slug)
      if (pick) {
        const original = { preview: state.preview, shared: state.shared, line: state.line, first: run.first,
          passed: state.passed, previous: state.previous, chosen: state.chosen }
        begin(state.seeds, { first: pick.slug, start: state.start, line: stroke || state.line, preview: true, original, passed: state.passed, previous: state.previous })
      }
    } else if (act === 'original') {
      const original = state.original || { preview: true, first: newOpening(issue, state.seeds) }
      begin(state.seeds, { ...original, start: state.start })
    } else if (act === 'advance') {
      const suggestion = advance(issue, state.seeds, run.steps)
      if (suggestion) {
        const index = run.steps.findIndex((row) => row.slug === suggestion.slug) + 1
        const advanced = { add: suggestion.add, index, seeds: state.seeds, preview: state.preview, shared: state.shared, chosen: state.chosen }
        begin([...state.seeds, ...suggestion.add], { start: state.start, preview: true, advanced })
      }
    } else if (act === 'restore' && state.advanced) {
      begin(state.advanced.seeds, { ...state.advanced, start: state.start })
    } else if (extra) begin(state.seeds, { preview: state.preview, first: extra, start: state.start, chosen: state.chosen })
    else if (b.dataset.record != null) {
      const next = run.steps.find(row => !state.done.includes(row.slug))
      if (next?.id !== Number(b.dataset.record)) return
      activeRow = next
      stamp(next.id, stroke)
    } else if (act === 'undo-stamp') undoStamp()
    else if (film != null) showFilm(Number(film))
    else if (teaser != null) trailer(run.steps.find((row) => row.id === Number(teaser)))
    else if (mark != null) stamp(Number(mark), stroke)
    else if (day) {
      state.start = day
      drawer.close()
      if (state.saved) commitPin()
      render()
    } else if (toggle && visible(toggle)) {
      if (draft.has(toggle)) {
        draft.delete(toggle)
        draftPicks.delete(toggle)
      } else {
        draft.add(toggle)
        draftPicks.add(toggle)
      }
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
    else if (act === 'build' || act === 'decide') {
      if (act === 'decide') draft = new Set(quick)
      if (!draft.size) return begin([], { first: firstChoice(issue) })
      for (const key of eligible) {
        if (book.seen.has(key) && !draft.has(key)) {
          try { forgetEverywhere(key) } catch { notice('저장 공간을 확인해 주세요.') }
          if (pin) pin.done = pin.done.filter((slug) => slug !== key)
        }
        book.seen.delete(key)
      }
      for (const key of draft) book.seen.add(key)
      writeBook()
      const chosen = act === 'decide' ? [...strokes.keys()] : [...draftPicks]
      begin([...draft], { first: newOpening(issue, [...draft]), chosen })
    } else if (act === 'clear') {
      draft.clear()
      draftPicks.clear()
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
    else if (act === 'next') {
      resume()
      const next = run?.steps.find(row => !state.done.includes(row.slug))
      if (next) showFilm(next.id, true)
    }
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
    const reply = readReply(issue, location.hash, link)
    begin(link.seeds, { ...reply, reply: !!reply, shared: !reply, preview: !!reply, line: reply?.line || defaultLine,
      passed: reply ? link.seeds : [], start: link.start, first: link.first })
    requestAnimationFrame(focusTop)
  } else if (location.hash.startsWith('#fri=')) {
    returning()
    const message = document.createElement('aside')
    message.className = 'delayed'
    message.setAttribute('role', 'status')
    message.textContent = '상영표의 원래 기록을 열 수 없어요. 아래에서 새로 만들어 보세요.'
    stage.before(message)
  } else returning()
}
