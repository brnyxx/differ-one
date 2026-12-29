import { face, icon, illustration, logo } from './art.js'
import { invitationId, inviteCode } from './invite.js'
import { openInvite } from './arcade/pass.js'
import {
  enablePrograms,
  showPrograms,
  currentBill,
  redrawBill,
  remember,
  calendar as pairCalendar,
  downloadPlan,
} from './program.js'
import { matchOrder, selectionFrom, setSelection } from './bill.js'
import { durations, localValue, timeLabel, timeParts, calendarFile, download } from './appointment.js'
import {
  escapeHtml as h,
  source,
  ext,
  sourceLine,
  entitySource,
  originalQuestion,
  qFor,
  label,
  formHeader,
  faces,
  partyCounter,
  sizeForm,
  secondaryHeader,
  samplePanel,
  twoDatePanel,
  comparison,
  comparisonPair,
  results,
} from './ui.js'

const $ = (selector) => document.querySelector(selector)
const flow = $('#flow') || $('#sample')
const host = $('[data-page]')
const page = host?.dataset.page
const modal = $('#modal')
const params = new URLSearchParams(location.search)
const code = page === 'r' ? location.pathname.split('/').pop() : ''
const storage = 'igyeon:rooms:1'
const roomPath = '/api/rooms/' + code
const roomLink = location.origin + '/r/' + code
const pattern = /^[23456789ABCDEFGHJKMNPQRSTUVWXYZ]{9}$/
const topicNames = { outing: '나들이', movie: '영화', game: 'PC 게임', trip: '해외여행' }
let t,
  room,
  matches,
  editing,
  latestRequest = 0,
  working = false,
  polling,
  toastTimeout
let people = 3,
  picks = [],
  removed = [],
  picker,
  stopRefresh = false
let currentView = 0
let limit = 5,
  draftTitle = '',
  draftPick = null,
  round = null
const together = host?.dataset.local === 'true'
const secureId = () =>
  Array.from(crypto.getRandomValues(new Uint8Array(16)), (b) => b.toString(16).padStart(2, '0')).join('')
const displayTitle = (r) => r.title || topicNames[r.topic] + ' 모임'
const entered = () => readMine()[code]?.key
const compact = (p) => ({ q: p.q, id: p.id || null })
function readMine() {
  try {
    const entries = JSON.parse(localStorage.getItem(storage) || '{}')
    const current = Object.fromEntries(
      Object.entries(entries).filter(
        ([id, v]) =>
          pattern.test(id) &&
          v &&
          Object.hasOwn(topicNames, v.topic) &&
          /^[\w-]{32}$/.test(v.key) &&
          Number.isFinite(v.expires) &&
          v.expires + 368 * 86400000 > Date.now()
      )
    )
    if (Object.keys(current).length !== Object.keys(entries).length) {
      try {
        localStorage.setItem(storage, JSON.stringify(current))
      } catch {}
    }
    return current
  } catch {
    return {}
  }
}
function storeMine(value) {
  try {
    localStorage.setItem(storage, JSON.stringify(value))
  } catch {
    throw new Error('이 브라우저에 모임을 저장할 수 없어요. 사이트 데이터 저장을 허용한 뒤 다시 시도해 주세요.')
  }
  badge()
}
function badge() {
  const counter = $('#mine-count')
  const resume = $('#resume')
  if (!counter && !resume) return
  const mine = readMine()
  const count = Object.keys(mine).length
  if (counter) {
    counter.hidden = !count
    counter.textContent = count > 99 ? '99+' : count
  }
  if (resume) {
    resume.hidden = !count
    const key = Object.keys(mine).at(-1)
    resume.innerHTML = key
      ? `<a href="/r/${key}">${illustration(mine[key].topic)}<span><b>${h(mine[key].title || topicNames[mine[key].topic] + ' 모임')}</b> ${formatCode(key)}</span><strong>이어 보기 ${icon('right', 16)}</strong></a>`
      : ''
  }
}
// A different member can confirm both dates after this browser closes. The
// previous local expiry is a hint until we have checked it with the server.
async function resumeLatest() {
  const target = $('#resume')
  if (!target) return
  delete target.dataset.agreed
  for (const [id, entry] of Object.entries(readMine()).reverse()) {
    try {
      const r = await request('/api/rooms/' + id, { token: entry.key })
      if (!r.member) {
        forget(id)
        continue
      }
      if (!target.querySelector('a[href="/r/' + id + '"]')) return
      if (r.final) {
        const title = r.finalPair ? orderTitle(r.finalPair.dates) : r.matches.top[0].name
        const times = r.schedule
          ? [r.schedule.start, r.schedule.nextStart]
              .filter(Boolean)
              .map((start) => timeParts({ ...r.schedule, start }))
          : []
        const summary = times.length
          ? times
              .map(([date, , zone]) => h(date) + (zone !== times[0][2] ? ' ' + h(zone) : ''))
              .join('<br>') +
            '<br>' +
            h(times[0][2])
          : '함께 정한 약속'
        target.querySelector('span').innerHTML = `<b>${h(title)}</b>${summary}`
        target.dataset.agreed = 'true'
      }
      break
    } catch (error) {
      if (error.status === 404) {
        forget(id)
        continue
      }
      break
    }
  }
  showPrograms()
}
function announce(message) {
  $('#room-status').textContent = message
}
function toast(message) {
  const inline = modal.querySelector('[role="alert"]')
  if (modal.open && inline) {
    inline.textContent = message
    inline.scrollIntoView({ block: 'nearest' })
    return
  }
  clearTimeout(toastTimeout)
  $('#toast').textContent = message
  $('#toast').classList.add('visible')
  toastTimeout = setTimeout(() => $('#toast').classList.remove('visible'), 3400)
}
function dialog(title, body, cls = '') {
  modal.className = cls
  modal.innerHTML = `<div class="dialog-top"><h2 id="dialog-title">${h(title)}</h2>
      <button class="round" type="button" aria-label="닫기" data-action="cancel">${icon('close')}</button></div><div class="dialog-status" role="status" hidden></div>${body}<p class="dialog-feedback" role="alert"></p>`
  if (!modal.open) modal.showModal()
  else modal.querySelector('[data-action=cancel]').focus()
  modal.scrollTop = 0
}
function confirmAction(title, body, action = '확인', danger = false, evidence = '') {
  return new Promise((resolve) => {
    dialog(
      title,
      `<form method="dialog" class="confirm"><p>${h(body)}</p>${evidence}<div class="actions">
      <button class="btn line" value="no">취소</button><button value="yes" class="btn ${danger ? 'danger' : 'solid'}">${h(action)}</button></div></form>`
    )
    modal.returnValue = ''
    modal.addEventListener('close', () => resolve(modal.returnValue === 'yes'), { once: true })
  })
}
async function copy(value, success = '복사했어요.') {
  try {
    await navigator.clipboard.writeText(value)
    toast(success)
  } catch {
    dialog(
      '직접 복사해 주세요',
      `<textarea id="copy-value" aria-label="복사할 내용" readonly rows="6">${h(value)}</textarea>`
    )
    $('#copy-value').select()
  }
}
async function share(text, url = '') {
  if (navigator.share) {
    try {
      await navigator.share({ title: 'THE ONE', text, url: url || undefined })
      return
    } catch (error) {
      if (error.name === 'AbortError') return
    }
  }
  await copy([text, url].filter(Boolean).join('\n'), '공유할 내용을 복사했어요.')
}
async function request(url, { post, token = entered(), controller = new AbortController() } = {}) {
  const headers = {}
  if (token) headers.Authorization = 'Bearer ' + token
  if (post) headers['Content-Type'] = 'application/json'
  let response, value
  const status = (modal.open && modal.querySelector('.dialog-status')) || $('#connection-status')
  const indicator = document.createElement('p')
  const slow = setTimeout(() => {
    indicator.textContent = '조금 더 걸리고 있어요. 잠시만 기다려 주세요.'
    status.append(indicator)
    status.hidden = false
  }, 1800)
  const deadline = setTimeout(() => controller.abort(), 12000)
  try {
    response = await fetch(url, {
      headers,
      method: post ? 'POST' : 'GET',
      body: post ? JSON.stringify(post) : undefined,
      signal: controller.signal,
      cache: 'no-store',
    })
    value = await response.json().catch(() => null)
  } catch {
    throw new Error(
      navigator.onLine === false
        ? '인터넷 연결을 확인한 뒤 다시 시도해 주세요.'
        : '연결이 불안정해요. 잠시 후 다시 시도해 주세요.'
    )
  } finally {
    clearTimeout(deadline)
    clearTimeout(slow)
    indicator.remove()
    status.hidden = !status.childElementCount
  }
  if (!value) throw new Error('내용을 끝까지 불러오지 못했어요. 다시 시도해 주세요.')
  if (!response.ok)
    throw Object.assign(new Error(value.error || '잠시 후 다시 시도해 주세요.'), {
      status: response.status,
    })
  return value
}
function showError(error) {
  if (!host) return toast(error.message)
  host.innerHTML = `<div class="error-box">${logo}<h1>${h(error.message)}</h1>
  <div class="actions"><a href="/arcade" class="btn line">오락실로</a>
  ${error.status === 404 ? '<a href="/join" class="btn solid">코드 다시 입력</a>' : '<button class="btn solid" data-action="reload">다시 시도</button>'}</div></div>`
}
async function loadTopic(key, ids = []) {
  const query = new URLSearchParams()
  if (t?.week) query.set('week', t.week)
  if (code) query.set('room', code)
  for (const id of ids.filter(Boolean).slice(0, 6)) query.append('id', id)
  return request('/api/topic/' + key + '?' + query, { token: null })
}
const stepHeader = (...args) => formHeader(t, ...args)
function chooseSize() {
  currentView = 2
  flow.innerHTML = sizeForm(t, people, draftTitle, params)
}
function updateSize(delta) {
  const min = page === 'r' ? Math.max(room.joined, 2) : 2
  people = Math.min(6, Math.max(min, people + delta))
  const root = page === 'r' ? modal : flow
  root.querySelector('.counter b').textContent = people + '명'
  root.querySelector('.faces').outerHTML = faces(people, page === 'r' ? room.joined : people)
  const less = root.querySelector('[data-action=less]'),
    more = root.querySelector('[data-action=more]')
  less.disabled = people === min
  more.disabled = people === 6
  if (less.disabled || more.disabled) (less.disabled ? more : less).focus({ preventScroll: true })
  if (page === 'r') {
    root.querySelector('[data-action=save-size]').disabled = people === room.size
    $('#adjust-note').textContent = resizeHint()
  }
}
function makePicker(start, mode) {
  const selected = start?.id ? t.picks.find((e) => e.id === start.id) : null
  picker = {
    mode,
    start,
    choice: selected,
    reason: start?.q || '',
    query: '',
    items: [],
    tab: selected ? 'item' : 'reason',
  }
  const copy =
    mode === 'round'
      ? round.index + 1 === people
        ? '함께 고른 후보 보기'
        : '다음 사람에게 건네기'
      : mode === 'create'
        ? '모임 만들고 초대하기'
        : mode === 'join'
          ? '내 의견 보내고 참여하기'
          : mode === 'add'
            ? '의견 추가하기'
            : '의견 바꾸기'
  return `<div class="picker">
    <div class="switch"><button type="button" data-action="reason-tab" aria-pressed="${!selected}">조건으로 고르기</button>
      <button type="button" data-action="item-tab" aria-pressed="${!!selected}">${h(t.unit)} 이름으로 찾기</button></div>
    <div id="pick-list"></div><div id="pick-foot"><div id="selection" aria-live="polite"></div>
    <button type="button" class="btn solid large" data-action="submit-pick" disabled>${copy} ${icon('arrow', 19)}</button></div></div>`
}
function startCreate(local = false) {
  draftTitle = $('#room-title')?.value.trim() || ''
  round = local ? { items: [], index: 0 } : null
  currentView = 3
  history.pushState({ picker: true }, '', '#pick')
  showStep()
}
function showStep() {
  const q = params.get('q')
  const id = params.get('id')
  const initial = qFor(t, q)
    ? { q, id: t.picks.some((p) => p.id === id && p.reasons.includes(q)) ? id : null }
    : null
  if (round) {
    flow.innerHTML =
      stepHeader(
        3,
        `${round.index + 1}번째 사람 차례예요`,
        `${people}명이 돌아가며 하나씩 골라요. 결과 링크에는 각자 고른 내용이 담겨요.`
      ) + makePicker(round.items[round.index] || (round.index === 0 ? initial : null), 'round')
  } else {
    flow.innerHTML =
      stepHeader(
        3,
        '어떤 조건이 가장 중요한가요?',
        `${people}명이 함께할 때 내가 원하는 조건을 하나 골라 주세요.`
      ) + makePicker(draftPick || initial, 'create')
  }
  drawPicker()
  const title = flow.querySelector('h1')
  title.tabIndex = -1
  title.focus({ preventScroll: true })
  scrollTo(0, 0)
}
function selectedQuestion() {
  if (picker.tab === 'item' && !picker.choice?.reasons.includes(picker.reason)) return
  return qFor(t, picker.reason)
}
function pickFooter() {
  const q = selectedQuestion()
  $('#selection').innerHTML = q
    ? `<a href="${source('q', q.slug)}" ${ext}>${icon('check', 16)} ${h(q.text)} ${icon('open', 14)}</a>`
    : `<span>${picker.tab === 'item' && !picker.choice ? (picker.query ? '검색 결과에서 하나를 골라 주세요.' : '원하는 ' + h(t.unit) + ' 이름을 입력해 주세요.') : '원하는 조건을 하나 골라 주세요.'}</span>`
  $('[data-action="submit-pick"]').disabled = !q
}
function drawPicker() {
  const p = picker
  if (!p || !$('#pick-list')) return
  const item = p.tab === 'item'
  $('[data-action="reason-tab"]').setAttribute('aria-pressed', String(!item))
  $('[data-action="item-tab"]').setAttribute('aria-pressed', String(item))
  if (item && !p.choice) {
    $('#pick-list').innerHTML = `<label class="search">${icon('search', 21)}
       <input type="search" maxlength="70" autocomplete="off" id="query" placeholder="${h(t.unit)} 이름 검색" value="${h(p.query)}" aria-label="${h(t.unit)} 이름 검색"></label>
       <div id="suggestions" aria-live="polite"></div>`
    clearTimeout(searchTimer)
    searchItems()
  } else {
    const reasons = p.choice ? p.choice.reasons.map((q) => qFor(t, q)).filter(Boolean) : t.questions
    $('#pick-list').innerHTML = `${
      p.choice
        ? `<div class="selected-item">
      <strong>${h(p.choice.name)}</strong><button class="quiet" type="button" data-action="clear-item">다시 찾기 ${icon('reset', 14)}</button></div>
      <p class="hint">어떤 점이 마음에 드세요? 이 ${h(t.unit)}에 어울리는 조건을 하나 골라 주세요.</p>`
        : ''
    }
      <div class="chips">${reasons.map((q) => `<button type="button" aria-pressed="${q.slug === p.reason}" data-action="reason" data-q="${h(q.slug)}">${h(q.label)}</button>`).join('')}</div>
      ${sourceLine(t, p.choice ? 'e' : 'q', p.choice?.slug || p.reason || reasons[0]?.slug)}`
  }
  pickFooter()
}
let searchTimer
async function searchItems() {
  const seq = ++latestRequest,
    p = picker
  if (!p || p.tab !== 'item') return
  const query = new URLSearchParams({ q: p.query, week: t.week })
  if (code) query.set('room', code)
  const target = $('#suggestions')
  if (!target) return
  target.setAttribute('aria-busy', 'true')
  target.innerHTML = '<div class="search-status">이름을 찾고 있어요…</div>'
  try {
    const items = await request('/api/picks/' + t.key + '?' + query, { token: null })
    if (seq !== latestRequest || !target.isConnected || picker !== p) return
    p.items = items
    target.innerHTML = items.length
      ? `<div class="search-list">${items
          .map(
            (e, i) => `<div><button type="button" data-action="item" data-index="${i}">
      <span>${h(e.name)}</span><small>조건 ${e.reasons.length}개 ${icon('right', 14)}</small></button>
      <a href="${source('e', e.slug)}" ${ext} aria-label="${h(e.name)} GenRank 출처">${icon('open', 15)}</a></div>`
          )
          .join('')}</div>
      ${sourceLine(t, 'e', items[0].slug)}`
      : `<div class="empty-state"><p>이번 자료에선 찾지 못했어요.<br>대신 원하는 조건을 골라 볼까요?</p><button class="btn line" data-action="reason-tab">조건으로 고르기</button></div>`
  } catch (error) {
    if (seq === latestRequest && error.status === 409) {
      target.innerHTML = `<div class="search-status">${h(error.message)} <button class="text-link" data-action="refresh-search">최신 자료로 다시 찾기 ${icon('reset', 15)}</button></div>`
    } else if (seq === latestRequest)
      target.innerHTML = `<div class="search-status">${h(error.message)} <button class="text-link" data-action="retry-search">다시 찾기 ${icon('reset', 15)}</button></div>`
  } finally {
    if (seq === latestRequest) target.removeAttribute('aria-busy')
  }
}
function picked() {
  return { q: picker.reason, id: picker.choice?.id || null, name: picker.choice?.name }
}
async function editPick(index) {
  editing = index
  const start = page === 'r' ? room.pick : picks[index]
  if (start?.id && !t.picks.some((v) => v.id === start.id)) {
    const info = await loadTopic(t.key, [start.id])
    t.picks.push(...info.picks)
  }
  const mode = page === 'r' ? 'change' : start ? 'edit' : 'add'
  dialog(mode === 'add' ? '새로 참여할 사람의 의견' : '의견 바꾸기', makePicker(start, mode), 'edit-dialog')
  drawPicker()
}
// The operation ID stays in this tab only, so a lost response can be retried safely.
async function enterRoom(post) {
  storeMine(readMine())
  const creating = post.action !== 'join'
  const url = creating ? '/api/rooms' : roomPath
  const retryKey = 'igyeon:pending:' + url
  if (creating) post = { ...post, week: post.week || t?.week }
  const signature = JSON.stringify(post)
  let pending
  try {
    pending = JSON.parse(sessionStorage.getItem(retryKey) || 'null')
  } catch {}
  if (pending?.signature !== signature || pending?.until < Date.now()) {
    pending = { signature, id: secureId(), until: Date.now() + 15 * 60000 }
    try {
      sessionStorage.setItem(retryKey, JSON.stringify(pending))
    } catch {}
  }
  const result = await request(url, { post: { ...post, requestId: pending.id } })
  const title = creating ? post.title : room.title
  storeMine({
    ...readMine(),
    [result.code]: {
      key: result.key,
      topic: creating ? post.topic : t.key,
      title,
      expires: result.expires,
    },
  })
  try {
    sessionStorage.removeItem(retryKey)
  } catch {}
  location.replace('/r/' + result.code)
}
async function savePick() {
  if (!selectedQuestion()) return
  const p = picked()
  const mode = picker.mode
  if (mode === 'round') {
    round.items[round.index] = p
    if (round.index + 1 === people) {
      location.replace(sampleUrl(round.items, true))
    } else {
      round.index++
      showStep()
    }
  } else if (mode === 'create' || mode === 'join') {
    return enterRoom(
      mode === 'create'
        ? { topic: t.key, size: people, title: draftTitle, pick: compact(p) }
        : { action: 'join', pick: compact(p) }
    )
  } else if (mode === 'change') {
    await changeMyPick(p)
    if (modal.open) modal.close()
  } else {
    const next = [...picks]
    next[editing] = p
    await preview(next, removed)
    modal.close()
    flowToResults()
    toast('의견을 반영했어요.')
  }
}
async function changeMyPick(p) {
  if (
    Object.keys(room.tally || {}).length &&
    !(await confirmAction(
      '내 의견을 바꿀까요?',
      '바꾼 조건으로 다시 찾아요. 지금까지의 표는 모두 사라져요.',
      '의견 바꾸기'
    ))
  )
    return
  await act('pick', { pick: compact(p) })
}
function sampleUrl(items, local = false) {
  const u = new URL('/try/' + t.key, location.origin)
  if (local) u.searchParams.set('together', '1')
  for (const p of items) u.searchParams.append('p', p.q + (p.id ? '~' + p.id : ''))
  return u.toString()
}
function flowToResults() {
  const heading = $('.result-heading h2')
  if (!heading) return
  heading.focus({ preventScroll: true })
  if (heading.getBoundingClientRect().top > innerHeight * 0.4) heading.scrollIntoView({ block: 'start' })
}
async function preview(next, past, count = 5) {
  const result = await request('/api/preview', {
    post: {
      topic: t.key,
      week: t.week,
      picks: next.map(compact),
      exclude: past.map((v) => v.id),
      limit: count,
    },
  })
  picks = next
  matches = result
  removed = past
  limit = count
  const preferred = $('[data-bill]') ? currentOrder() : selectionFrom(new URL(location.href).searchParams)
  $('#sample').innerHTML = samplePanel(t, picks, matches, removed, together, preferred)
  const url = new URL(sampleUrl(picks, together))
  if ($('[data-bill]')) setSelection(url, currentOrder())
  history.replaceState(null, '', url)
}
function currentMatches() {
  return page === 'r' ? room.matches : matches
}
function conditionKeys() {
  return page === 'r' ? room.qs : [...new Set(picks.map((p) => p.q))]
}
function compare() {
  const rows = currentMatches().top
  if (rows.length < 2) return
  const pair = comparisonPair(rows, room?.tally, room?.vote)
  dialog(
    '두 후보 비교',
    `<div id="comparison">${comparison(t, rows, conditionKeys(), ...pair)}</div>`,
    'compare-dialog'
  )
  $('#comparison').addEventListener('change', (e) => {
    if (!e.target.matches('[data-compare]')) return
    const fields = [...modal.querySelectorAll('[data-compare]')]
    const values = fields.map((field) => Number(field.value))
    const changed = Number(e.target.dataset.compare)
    if (values[0] === values[1])
      values[1 - changed] = fields[changed].querySelector('option[selected]').index
    $('#comparison').innerHTML = comparison(t, rows, conditionKeys(), ...values)
    modal.querySelectorAll('[data-compare]')[changed].focus()
  })
}
function jumpTo(id) {
  if (modal.open) modal.close()
  const item = [...document.querySelectorAll('.candidate')].find((el) => el.dataset.row === id)
  if (!item) return
  if (item.tagName === 'DETAILS') item.open = true
  item.querySelector('h3 a').focus({ preventScroll: true })
  item.scrollIntoView({ block: 'center' })
}
async function moreResults() {
  const before = currentMatches()
  const count = Math.min(before.closest, limit + 10, 5000)
  if (page === 'r') {
    const next = await request(roomPath + '?limit=' + count)
    limit = count
    replaceRoom(next)
  } else {
    const open = [...document.querySelectorAll('details.candidate[open]')].map((el) => el.dataset.row)
    await preview(picks, removed, count)
    for (const item of document.querySelectorAll('details.candidate'))
      if (open.includes(item.dataset.row)) item.open = true
  }
  const previous = new Set(before.top.map((r) => r.id))
  const first = [...document.querySelectorAll('details.candidate')].find(
    (item) => !previous.has(item.dataset.row)
  )
  first?.querySelector('summary').focus({ preventScroll: true })
  first?.scrollIntoView({ block: 'nearest' })
}
function asText(row, confirmed = false) {
  return [
    confirmed ? (room.title || '우리의 결정') + ' · ' + row.name : '이건 어때요? ' + row.name,
    ...(confirmed && room.schedule ? [timeLabel(room.schedule)] : []),
    ...row.evidence.map((e) => label(t, e.q) + '에서 ' + e.n + '/' + e.d + '회 언급'),
    ...row.missing.map((q) => label(t, q) + '에서는 언급 없음'),
    '최근 4주 · ' + t.week + ' 기준 · 출처: GenRank.com',
    source('e', row.slug),
    ...[...new Set([...row.evidence.map((e) => e.q), ...row.missing])].map((q) => source('q', q)),
    row.game?.shop ||
      location.origin + '/e/' + t.key + '/' + encodeURIComponent(row.slug) + '?week=' + t.week,
  ].join('\n')
}
function convert() {
  dialog(
    '어떤 의견으로 모임을 만들까요?',
    `<p>내 의견을 하나 골라 주세요. 나머지 ${picks.length - 1}명은 초대 링크를 열고 직접 조건을 골라요.</p><div class="founders">${picks.map((p, i) => `<button data-action="found" data-index="${i}">${face(i)}<span>${h(p.name || '조건만 선택')}<b>${h(label(t, p.q))}</b></span>${icon('arrow', 17)}</button>`).join('')}</div>`
  )
}
function inputCode() {
  $('#join-form').addEventListener('submit', async (e) => {
    e.preventDefault()
    const button = e.currentTarget.querySelector('button')
    if (button.disabled) return
    const v = invitationId($('#room-code').value)
    if (!v) {
      $('#join-error').textContent = '초대 코드 9자리를 다시 확인해 주세요.'
      $('#room-code').focus()
      return
    }
    try {
      button.disabled = true
      $('#join-error').textContent = '초대를 확인하고 있어요…'
      await openInvite(v, true)
    } catch (error) {
      $('#join-error').textContent = error.message
      $('#room-code').select()
    } finally { button.disabled = false }
  })
}
const formatCode = (id) => id.match(/.{1,3}/g).join(' ')
const dateOf = (ms) => new Date(ms).toLocaleDateString('ko-KR', { month: 'long', day: 'numeric' })
async function mine() {
  const entries = Object.entries(readMine()).reverse()
  flow.innerHTML = `${secondaryHeader(null, '내 모임', '이 브라우저로 참여한 모임을 다시 볼 수 있어요.')}<div id="my-list" class="my-list"></div>
  <div class="actions"><a class="btn solid" href="/new">${icon('plus', 18)} 새 모임 만들기</a><a href="/join" class="btn line">초대 코드 입력하기</a></div>`
  $('#my-list').insertAdjacentHTML('beforebegin', '<section id="programs" hidden></section>')
  showPrograms()
  const target = $('#my-list')
  for (const [id, entry] of entries) {
    const row = document.createElement('a')
    row.href = '/r/' + id
    const show = (status, sub) => {
      row.innerHTML = `${illustration(entry.topic)}<span><small>${topicNames[entry.topic]} · ${formatCode(id)}</small><strong>${h(status)}</strong><small>${h(sub)}</small></span>${icon('right')}`
    }
    show(entry.title || '모임을 확인하고 있어요…', dateOf(entry.expires) + '까지')
    target.append(row)
    try {
      const r = await request('/api/rooms/' + id, { token: entry.key })
      if (!r.member) {
        forget(id)
        row.remove()
        continue
      }
      const status = r.final
        ? (r.finalPair ? orderTitle(r.finalPair.dates) : r.matches.top[0].name) + ' 결정'
        : r.joined === r.size
          ? r.vote
            ? Object.keys(r.tally).length > 1
              ? '표가 갈렸어요. 후보를 비교해 보세요'
              : '다른 사람의 투표를 기다리고 있어요'
            : '후보를 골라 주세요'
          : r.joined + ' / ' + r.size + '명 참여'
      show(
        r.title || status,
        [
          r.title ? status : '',
          r.schedule
            ? [r.schedule.start, r.schedule.nextStart]
                .filter(Boolean)
                .map((start) => timeLabel({ ...r.schedule, start }))
                .join(' · ')
            : dateOf(r.expires) + '까지',
        ]
          .filter(Boolean)
          .join(' · ')
      )
    } catch (error) {
      if (error.status === 404) {
        forget(id)
        row.remove()
      } else show('열어서 다시 확인해 주세요', dateOf(entry.expires) + '까지')
    }
  }
  if (!target.children.length && $('#programs').hidden)
    target.innerHTML = `<div class="empty-state">${logo}<p>아직 참여한 모임이 없어요.<br>새 모임을 만들어 보세요.</p></div>`
}
function forget(id) {
  const mine = readMine()
  delete mine[id]
  storeMine(mine)
}

function resizeHint() {
  if (people === room.size) return '인원은 이미 참여한 사람 수까지만 줄일 수 있어요.'
  const left = people - room.joined
  return (
    (left ? left + '명이 더 참여하면 후보를 볼 수 있어요.' : '지금 모인 사람끼리 투표할 수 있어요.') +
    (room.matches ? ' 지금까지의 표는 사라져요.' : '')
  )
}
function resizeRoom() {
  people = room.size
  dialog(
    '참여 인원 바꾸기',
    `<div class="resize size-select">${faces(people, room.joined)}
    ${partyCounter(people, Math.max(2, room.joined))}
    <p id="adjust-note" aria-live="polite">${resizeHint()}</p>
    <button class="btn solid" data-action="save-size" disabled>인원 바꾸기</button></div>`
  )
}
const reconnect = () =>
  `<div id="live-note" class="live-note" role="status" ${disconnected ? '' : 'hidden'}>연결이 끊겨 다시 연결하고 있어요.<button class="text-link" data-action="reconnect">다시 연결하기 ${icon('reset', 15)}</button></div>`
function currentOrder() {
  const root = flow?.querySelector('[data-bill]') || $('[data-bill]')
  return currentBill(root)
}
function orderTitle(dates) {
  return dates.map((d) => d.name).join(' → ')
}
async function openOrder(button) {
  const { bill, dates } = currentBill(button.closest('[data-bill]'))
  if (!dates.length) return
  const { topic, size } = bill
  if (
    !(await confirmAction(
      size + '명이 함께 투표할까요?',
      orderTitle(dates) +
        ' 순서로 제안해요. 각자 순서를 바꿀 수 있어요. 모두 같은 순서에 투표하면 약속이 확정돼요.',
      '투표 열기'
    ))
  )
    return
  await enterRoom({
    topic: topic.key,
    week: topic.week,
    title: topic.key === 'movie' ? '두 주 상영표' : '두 번의 약속',
    size,
    proposal: {
      qs: topic.questions.map((q) => q.slug),
      slugs: dates.map((d) => d.slug),
      resized: topic.questions.length > size,
    },
  })
}
async function voteOrder() {
  const { dates } = currentOrder()
  if (!dates.length) return
  const slugs = dates.map((d) => d.slug)
  const previous = room.vote
  await act('vote', { slugs, previous, ballotVersion: room.ballotVersion })
  if (!room.final) announce(room.vote ? orderTitle(dates) + ' 순서에 투표했어요.' : '내 표를 취소했어요.')
}
async function decideOrder() {
  if (!together) return
  const { bill, dates } = currentOrder()
  if (
    !dates.length ||
    !(await confirmAction(
      '이 순서로 정할까요?',
      orderTitle(dates) + ' 순서와 약속 시간은 이 탭에만 남아요.',
      '이대로 정하기'
    ))
  )
    return
  const pair = matchOrder(
    bill.plans,
    dates.map((d) => d.slug)
  )
  if (!pair) return
  history.pushState({ decision: { week: t.week, query: location.search, pair, schedule: null } }, '')
  showLocal()
  scrollTo(0, 0)
}
function orderSummary() {
  const choices = room.pairVotes || []
  return choices
    .map(
      (pair, i) =>
        `<button type="button" data-action="inspect-order" data-index="${i}"><span>${room.vote === pair.id ? icon('check', 15) : ''}${h(orderTitle(pair.dates))}</span><b>${room.tally[pair.id]}명 ${icon('right', 14)}</b></button>`
    )
    .join('')
}
function inspectOrder(index) {
  const selected = room.pairVotes[index]
  const root = flow.querySelector('[data-bill]')
  if (!selected || !root) return
  redrawBill(root, { pin: selected.dates.map((d) => d.slug) })
  root.scrollIntoView({ block: 'center' })
  root.querySelector('[data-action=vote-order]')?.focus({ preventScroll: true })
}
function orderTimes() {
  const s = room.schedule
  const pair = room.finalPair
  const values = s ? [s.start, s.nextStart] : []
  return `<section class="order-times"><h2>두 약속의 날짜와 시간</h2>
    ${s ? values.map((start, i) => `<p><b>${h(pair.dates[i].name)}</b><span>${h(timeLabel({ ...s, start }))}</span></p>`).join('') : `<p>${room.owner ? '첫 약속과 둘째 약속은 언제가 좋을까요?' : '모임장이 날짜와 시간을 정하면 여기서 확인할 수 있어요.'}</p>`}
    <div class="actions">${room.owner ? `<button class="btn line" data-action="order-times">${icon('calendar', 18)} ${s ? '시간 바꾸기' : '날짜와 시간 정하기'}</button>` : ''}
    ${s ? `<button class="btn solid" data-action="order-download">${icon('download', 17)} 일정 2개 받기</button>` : ''}</div>
    <button class="bottom-link" data-action="${room.local ? 'reconsider' : 'again'}">${icon('reset', 16)} ${room.local ? '후보 다시 보기' : '같은 인원수로 새 모임 만들기'}</button>
    </section>`
}
function exportOrder() {
  const p = remember(currentOrder())
  const s = room.schedule
  if (!s?.nextStart) return
  downloadPlan({ ...p, id: s.uid }, [s.start, s.nextStart], s.minutes, s.version)
}

function ballotSummary() {
  const tally = Object.values(room.tally)
  const total = tally.reduce((sum, n) => sum + n, 0)
  const split = tally.length > 1
  const own = room.matches.top.find((row) => row.id === room.vote)
  return `<div class="ballot-summary">
    <div class="section-head"><strong>${split ? '표가 갈렸어요' : total ? '투표가 진행 중이에요' : '마음에 드는 후보에 투표해 주세요'}</strong><b>${total} / ${room.size}명</b></div>
    ${
      tally.length
        ? `<div class="tally-list">${room.matches.top
            .filter((row) => room.tally[row.id])
            .map(
              (row) =>
                `<button type="button" data-action="open-candidate" data-id="${h(row.id)}"><span>${own?.id === row.id ? icon('check', 15) : ''} ${h(row.name)}</span><b>${room.tally[row.id]}명 ${icon('right', 14)}</b></button>`
            )
            .join('')}${orderSummary()}</div>`
        : ''
    }
    ${room.pairVotes?.length ? '<p>순서를 누르면 두 약속을 볼 수 있어요. 같은 두 후보라도 순서가 다르면 표를 따로 세요.</p>' : split ? '<button type="button" class="text-link split-compare" data-action="compare">표가 갈린 후보 비교하기</button>' : own ? '<p>내가 투표한 후보에 체크 표시가 있어요.</p>' : ''}
  </div>`
}
// A shared phone records a decision in this tab, without casting anyone's vote.
async function decide(id) {
  const row = matches.top.find((r) => r.id === id)
  if (!together || !row) return
  const missing = row.missing.length
    ? '‘' + row.missing.map((q) => label(t, q)).join(' · ') + '’ 질문의 AI 답변에는 이 후보가 없었어요.\n\n'
    : ''
  if (
    !(await confirmAction(
      '모두 ‘' + row.name + '’에 동의하나요?',
      missing +
        `${picks.length}명이 정한 약속은 이 탭에만 남아요. 약속 카드를 저장하거나 친구에게 보내세요.`,
      '이대로 정하기'
    ))
  )
    return
  history.pushState({ decision: { week: t.week, query: location.search, row, schedule: null } }, '')
  showLocal()
  scrollTo(0, 0)
  announce(row.name + ' 후보로 정했어요.')
}
function showLocal() {
  const saved = history.state?.decision
  if (!saved || saved.week !== t.week || saved.query !== location.search) {
    room = null
    flow.classList.remove('board-screen', 'is-final')
    flow.innerHTML = samplePanel(
      t,
      picks,
      matches,
      removed,
      true,
      selectionFrom(new URL(location.href).searchParams)
    )
    if (saved) toast('측정 자료나 참여자의 의견이 바뀌었어요. 다시 골라 주세요.')
    return
  }
  room = {
    local: true,
    final: true,
    owner: true,
    member: true,
    size: picks.length,
    joined: picks.length,
    qs: conditionKeys(),
    matches: { top: saved.pair ? [] : [saved.row] },
    finalPair: saved.pair,
    schedule: saved.schedule,
  }
  renderRoom()
}
async function setSchedule(schedule) {
  if (!room.local) return act('schedule', { schedule })
  const value = schedule
    ? { ...schedule, uid: room.schedule?.uid || secureId(), version: (room.schedule?.version || 0) + 1 }
    : null
  history.replaceState({ decision: { ...history.state.decision, schedule: value } }, '')
  showLocal()
}
function timePanel() {
  const saved = room.schedule
  if (!saved && !room.owner) return ''
  const [when, duration, zone] = saved ? timeParts(saved) : []
  const guide = room.local
    ? '시간을 정하면 공유할 메시지와 약속 카드에 함께 나와요.'
    : '시간을 정하면 참여한 사람 모두 일정 파일을 받을 수 있어요.'
  return `<section class="time-panel"><div>${icon('clock', 19)} <h2>약속 시간</h2>
   ${room.owner ? `<button type="button" class="text-link" data-action="schedule">${saved ? '시간 바꾸기' : '시간 정하기'} ${icon('right', 15)}</button>` : ''}</div>
   ${saved ? `<strong>${h(when)}</strong><p>${h([duration, zone, room.local ? '이 탭에서 정한 시간' : '모임장이 정한 시간'].filter(Boolean).join(' · '))}</p>` : `<p>${guide}</p>`}</section>`
}
function renderRoom() {
  const { size, joined, member, final, owner, pick, expires } = room
  const full = joined === size
  const title = room.title || t.title
  const adjust =
    owner && !final && !room.survivors
      ? `<button type="button" class="quiet" data-action="resize">${icon('users', 16)} 인원 바꾸기</button>`
      : ''
  const progress = `<div class="attendance">${faces(size, joined)}<strong>${joined} / ${size}명 참여</strong>${adjust}</div>`
  flow.classList.toggle('board-screen', !!member && full)
  flow.classList.toggle('is-final', !!final)
  if (!member) {
    if (full) {
      flow.innerHTML = `${secondaryHeader(t, '이미 인원이 다 찼어요', '이미 참여했다면 처음 쓰던 브라우저에서 초대 링크를 열어 주세요. 새로 참여하려면 모임장에게 인원을 늘릴 수 있는지 물어보세요.')}${progress}
        <div class="actions"><a class="btn line" href="/mine">내 모임</a><a class="btn solid" href="/new">새 모임 만들기</a></div>`
      return
    }
    if (room.paired) {
      flow.innerHTML = `${secondaryHeader(t, title, `${size}명이 두 약속의 순서를 정해요. 모임에 참여한 뒤 원하는 순서에 투표해 주세요.`)}
      ${progress}<div class="actions"><button class="btn solid" data-action="join-order">투표에 참여하기 ${icon('arrow', 17)}</button></div>`
      return
    }
    flow.innerHTML = `${secondaryHeader(t, title, `${size}명이 함께할 모임에 초대받았어요. 가장 중요한 조건을 하나 골라 주세요.`)}
      ${progress}${makePicker(null, 'join')}`
    drawPicker()
    return
  }
  const options = room.local
    ? ''
    : `<div class="room-controls">
    <span>${dateOf(expires)} 만료 · ${formatCode(code)}</span>
    ${owner ? '<button class="quiet" data-action="close">모임 삭제하기</button>' : final || room.survivors ? '' : '<button class="quiet" data-action="leave">모임 나가기</button>'}
  </div>`
  const ownIndex = Math.max(0, room.qs?.indexOf(pick?.q) ?? 0)
  const mine =
    final || room.paired || room.survivors
      ? ''
      : `<div class="my-pick">${face(ownIndex)}<span>내 의견<b>${h(pick.name ? pick.name + ' · ' : '')}${h(label(t, pick.q))}</b></span>
    <button class="quiet" data-action="edit" data-index="0">${icon('edit', 15)} 바꾸기</button></div>`
  if (!full) {
    const qr = inviteCode(roomLink)
    flow.innerHTML = `${secondaryHeader(t, room.title || '친구를 초대하세요', `${size - joined}명이 더 참여하면 투표할 수 있어요.`, '/mine')}
      ${reconnect()}
      <section class="paper invitation">${progress}
        <div class="invite-body">
        <div class="invite-main"><p>초대 코드</p>
          <button class="room-code" data-action="copy-code" aria-label="초대 코드 ${formatCode(code)} 복사하기">${formatCode(code)} ${icon('copy')}</button>
          <div class="actions"><button class="btn solid" data-action="copy-invite">${icon('link', 18)} 링크 복사하기</button>
          <button class="btn line" data-action="invite">${icon('share', 18)} 초대장 보내기</button></div>
        </div>
        ${qr ? `<button type="button" class="show-qr" data-action="qr">${qr}<span>${icon('qr', 16)} 초대 QR 코드 보기</span></button>` : ''}
        </div>
        <p class="hint">초대 링크는 함께할 사람에게만 보내 주세요.</p>
      </section>
      ${room.invitedPair ? twoDatePanel(t, room.qs, [room.invitedPair], false, size, { mode: 'preview' }) : mine}<p class="hint center">다시 오려면 이 브라우저에서 ‘내 모임’을 열어 주세요.</p>${options}`
    return
  }
  const ownOrder = room.pairVotes?.find((v) => v.id === room.vote)
  const selection = ownOrder ? { pin: ownOrder.dates.map((d) => d.slug) } : undefined
  const state = { ...room, room: true, named: false, selection }
  const conditions = `<div class="room-opinions">${room.qs.map((q, i) => `<span><i class="dot f${i}"></i>${h(label(t, q))}</span>`).join('')}</div>`
  const actions = room.finalPair
    ? orderTimes()
    : final
      ? `${timePanel()}<div class="decision-actions">
    <button class="btn line" data-action="calendar">${icon('calendar', 18)} 일정 파일 받기</button>
    <button class="btn solid" data-action="summary">${icon('share', 17)} 약속 공유하기</button></div>
    <button class="text-link card-link" data-action="save-card">${icon('download', 17)} 약속 카드 받기</button>
    <button class="bottom-link" data-action="${room.local ? 'reconsider' : 'again'}">${icon('reset', 16)} ${room.local ? '후보 다시 보기' : '같은 인원수로 새 모임 만들기'}</button>`
      : `<div class="change-party">${adjust}</div>`
  flow.innerHTML = `${reconnect()}<div class="decision-board">
    <div class="decision-context">
      ${secondaryHeader(t, final ? '이걸로 정했어요!' : title, room.local ? size + '명이 한 기기에서 골랐어요. 결정은 이 탭에만 남아요.' : final ? (room.title ? room.title + ' · ' : '') + size + '명 모두 동의했어요.' : room.survivors ? 'AI가 낸 카드는 뺐어요. 친구들이 낸 후보 중 하나에 모두 동의하면 약속이 확정돼요.' : room.paired ? '두 약속을 확인하고 원하는 순서에 투표해 주세요.' : size + '명이 고른 조건이에요. 같은 조건은 한 번만 반영해요.', room.local ? sampleUrl(picks, true) : '/mine')}
      ${final ? '' : mine}${conditions}
      ${final ? '<div class="knot">' + logo + '</div>' : ballotSummary()}
    </div>
    <div class="decision-content">${room.finalPair ? twoDatePanel(t, room.qs, [room.finalPair], false, size, { mode: 'final', schedule: room.schedule, receipt: room.receipt, discovery: room.discovery }) : room.paired ? twoDatePanel(t, room.qs, room.matches.plans, false, size, { mode: 'vote', tally: room.tally, vote: room.vote, selection, discovery: room.discovery }) : results(t, room.matches, state)}</div>
    <div class="decision-bottom">${actions}${options}</div>
  </div>`
}
function replaceRoom(next) {
  const programme = flow.querySelector('[data-bill]')
  const expanded = [...flow.querySelectorAll('details[open]')].map((d) => [
    d.className,
    d.closest('.candidate')?.dataset.row,
  ])
  const active = document.activeElement
  const action = active?.dataset.action,
    id = active?.dataset.id
  const old = room
  room = next
  if (room.member && !room.local && old.expires !== room.expires) {
    const all = readMine()
    if (all[code]) {
      all[code].expires = room.expires
      try {
        storeMine(all)
      } catch {}
    }
  }
  renderRoom()
  // A vote can repaint the room while I'm choosing the order of the two dates.
  // Keep that choice only as long as the available plans and their evidence match.
  const updated = flow.querySelector('[data-bill]')
  if (programme && updated && !room.final && old?.ballotVersion === room.ballotVersion) {
    const prior = currentBill(programme)
    const next = currentBill(updated)
    if (JSON.stringify(prior.bill.plans) === JSON.stringify(next.bill.plans)) redrawBill(updated, prior)
    const previousButton = active?.dataset
    if (previousButton?.billAct || previousButton?.keep)
      [...updated.querySelectorAll('button')]
        .find((b) =>
          previousButton.keep
            ? b.dataset.keep === previousButton.keep
            : b.dataset.billAct === previousButton.billAct
        )
        ?.focus({ preventScroll: true })
  }
  if (old?.matches && room.matches && !!old.final === !!room.final) {
    flow.querySelectorAll('details').forEach((d) => {
      if (
        expanded.some(([cls, row]) => d.className === cls && row === d.closest('.candidate')?.dataset.row)
      )
        d.open = true
    })
    if (action)
      [...flow.querySelectorAll('[data-action]')]
        .find((b) => b.dataset.action === action && b.dataset.id === id)
        ?.focus({ preventScroll: true })
  }
  if ((!old?.matches && room.matches) || (!old?.final && room.final))
    window.scrollTo({ top: 0, behavior: 'instant' })
}
let disconnected = false
const inviting = () => !!modal.querySelector('#copy-value,.qr-large')
// A background refresh can be discarded. A vote or a join must finish.
function pauseRefresh() {
  polling?.abort()
  polling = null
}
async function poll(force = false) {
  if (
    stopRefresh ||
    polling ||
    !room?.member ||
    (!force && (document.hidden || (modal.open && !inviting()) || working))
  )
    return
  const current = room.version
  const controller = new AbortController()
  polling = controller
  try {
    const next = await request(roomPath + '?version=' + current + '&limit=' + limit, { controller })
    if (polling !== controller || stopRefresh || (!force && ((modal.open && !inviting()) || working)) || room.version !== current)
      return
    if (disconnected) {
      disconnected = false
      if ($('#live-note')) $('#live-note').hidden = true
      toast('다시 연결했어요.')
    }
    if (!next.unchanged) {
      if (modal.open && inviting() && next.matches) modal.close()
      const old = room
      replaceRoom(next)
      if (next.final && old.final) toast('약속 시간이 바뀌었어요.')
      else if (next.final) toast('모두 동의했어요!')
      else if (next.size !== old.size) toast('참여 인원이 바뀌었어요.')
      else if (!next.member) forget(code)
      else if (next.ballotVersion !== old.ballotVersion) toast('모임의 의견이 바뀌었어요.')
      else announce('투표 결과가 바뀌었어요.')
    }
  } catch (error) {
    if (polling !== controller) return
    if (error.status === 404) {
      stopRefresh = true
      forget(code)
      showError(error)
    } else if (!disconnected) {
      disconnected = true
      if ($('#live-note')) $('#live-note').hidden = false
    }
  } finally {
    if (polling === controller) polling = null
  }
}
async function act(action, data = {}) {
  const next = await request(roomPath, { post: { action, version: room.version, limit, ...data } })
  if (next.left || next.closed) {
    stopRefresh = true
    forget(code)
    location.replace('/mine')
  } else replaceRoom(next)
}
async function exclude(id) {
  if (page === 'r') {
    if (
      await confirmAction(
        '이 후보를 모두의 목록에서 뺄까요?',
        '목록에서 빠진 후보가 받은 표도 사라져요. 나중에 후보를 다시 넣을 수 있어요.',
        '후보 빼기'
      )
    )
      await act('exclude', { id })
  } else {
    if (removed.length >= 40) return toast('후보는 40개까지 뺄 수 있어요. 먼저 하나를 다시 넣어 주세요.')
    const { name } = matches.top.find((row) => row.id === id)
    await preview(picks, [...removed, { id, name }], limit)
    toast('후보에서 뺐어요. 목록 아래에서 되돌릴 수 있어요.')
  }
}
async function swap(old, q) {
  const personal = page === 'r'
  const initial = personal ? room.pick : picks.find((p) => p.q === old)
  const data = personal ? room.matches : matches
  const before = data.changes.find((change) => change.from === old)
  const suggestion = before?.alternatives.find((a) => a.q === q)
  if (!initial || initial.q !== old || !suggestion) return
  const remaining = suggestion.total - suggestion.examples.length
  const names = suggestion.examples.join(' · ') + (remaining > 0 ? ' 외 ' + remaining + '개' : '')
  const msg = `조건을 바꾸면 모든 질문에 공통으로 나온 답이 ${suggestion.total}개예요.
${names}

‘${label(t, old)}’ 대신 ‘${label(t, q)}’ 조건으로 찾아요. ${initial.name ? '처음 제안한 후보와 ' : ''}다른 사람의 의견은 그대로예요.${personal && Object.keys(room.tally).length ? ' 지금까지의 표는 사라져요.' : ''}`
  if (
    !(await confirmAction(
      personal ? '내 조건을 바꿀까요?' : picks.indexOf(initial) + 1 + '번째 의견을 바꿀까요?',
      msg,
      '조건 바꾸기',
      false,
      `<div class="change-sources">${[old, q].map((slug) => originalQuestion(t, slug)).join(' → ')}
      <p>${suggestion.examples.map((name, i) => entitySource({ name, slug: suggestion.exampleSlugs[i] })).join(' · ')}</p>
      ${sourceLine(t, 'q', q)}</div>`
    ))
  )
    return
  const next = { ...initial, q }
  if (personal) await act('pick', { pick: compact(next) })
  else
    await preview(
      picks.map((p) => (p === initial ? next : p)),
      removed
    )
  $('.result-heading')?.scrollIntoView({ block: 'center' })
}
function calendar(shared = false) {
  const next = new Date()
  next.setHours(18, 0, 0, 0)
  if (+next <= Date.now()) next.setDate(next.getDate() + 1)
  const saved = room.schedule
  const start = shared && saved?.start <= Date.now() ? +next : saved?.start || +next
  const dates = `<label>시작 날짜와 시간<input required name="date" type="datetime-local" value="${localValue(start)}" min="${localValue(Date.now() + 60000)}" max="${localValue(Date.now() + 366 * 86400000)}"></label>
    <label>예상 소요 시간<select name="duration">${[...durations].map(([mins, label]) => `<option value="${mins}" ${mins === (saved?.minutes || 120) ? 'selected' : ''}>${label}</option>`).join('')}</select></label>`
  const row = room.matches.top[0]
  const message =
    shared && room.local
      ? '약속 시간은 이 탭에만 저장돼요. 친구에게 보낼 메시지와 약속 카드에도 시간이 나와요.'
      : shared
        ? '각자 있는 곳의 시간으로 보여요. 약속 시간이 바뀌면 일정 파일을 다시 받아 주세요.'
        : saved
          ? '이 기기의 시간대에 맞춰 표시한 약속이에요. 받은 파일을 달력 앱에서 열어 주세요.'
          : '여기서 정한 시간은 내 일정 파일에만 들어가요. 받은 파일을 달력 앱에서 열어 주세요.'
  dialog(
    shared ? '우리 약속 시간 정하기' : '내 달력에 약속 추가하기',
    `<form id="calendar"><strong>${h(row.name)}</strong>
      ${shared || !saved ? dates : `<p>${h(timeLabel(saved))}</p>`}
      <p class="hint">${message}</p>
      <button type="submit" class="btn solid">${shared ? (room.local ? '약속 시간 저장하기' : '모임에 시간 공유하기') : '일정 파일 받기'} ${icon('calendar', 18)}</button>
      ${shared && saved ? '<button type="button" class="quiet" data-action="unschedule">약속 시간 지우기</button>' : ''}</form>`
  )
  $('#calendar').addEventListener('submit', async (e) => {
    e.preventDefault()
    if (working) return
    const form = e.currentTarget
    const data = new FormData(form)
    const date = data.get('date')
    const event = date ? { start: +new Date(date), minutes: Number(data.get('duration')) } : saved
    if (
      date &&
      (!Number.isFinite(event.start) || localValue(event.start) !== date || event.start <= Date.now())
    )
      return toast('지금보다 늦은 날짜와 시간을 골라 주세요.')
    working = true
    form.querySelector('button').disabled = true
    try {
      if (shared) {
        await setSchedule(event)
        modal.close()
        toast(room.local ? '약속 시간을 저장했어요.' : '약속 시간을 공유했어요.')
      } else {
        const body = calendarFile({
          ...event,
          uid: event.uid || secureId(),
          title: row.name + ' · ' + (room.title || t.name),
          location: t.key === 'outing' ? row.name : '',
          description: asText(row, true),
        })
        download(new Blob([body], { type: 'text/calendar;charset=utf-8' }), 'THE ONE.ics')
        modal.close()
      }
    } catch (error) {
      if (error.status === 409 || error.status === 404) {
        modal.close()
        await poll(true)
      }
      toast(error.message)
    } finally {
      working = false
      form.querySelector('button').disabled = false
    }
  })
}
async function vote(id) {
  const candidate = room.matches.top.find((r) => r.id === id)
  if (!candidate) return
  if (room.vote !== id && candidate.missing.length) {
    const missing = candidate.missing.map((q) => label(t, q)).join(', ')
    if (
      !(await confirmAction(
        '일부 조건이 빠져도 괜찮나요?',
        `‘${missing}’ 질문에 대한 AI 답변에는 ‘${candidate.name}’ 이름이 나오지 않았어요. 이 조건에 맞는지 확인하고 투표해 주세요.`,
        '확인하고 투표하기'
      ))
    )
      return
  }
  const previous = room.vote
  await act('vote', { id, previous, ballotVersion: room.ballotVersion })
  if (!room.final)
    announce(room.vote ? '투표했어요. 모두 같은 후보를 고르면 약속이 확정돼요.' : '내 표를 취소했어요.')
}
function setupFilm(script) {
  const openTranscript = () => { if (location.hash === '#script') script.open = true }
  openTranscript()
  window.addEventListener('hashchange', openTranscript)
  const video = $('.demo-player video')
  const cover = $('.play-cover')
  const toggle = $('#film-captions')
  const track = video.querySelector('track')
  if (track?.track && video.textTracks) {
    const syncCaptions = () => {
      const enabled = track.track.mode === 'showing'
      toggle.setAttribute('aria-pressed', String(enabled))
      toggle.textContent = enabled ? '자막 끄기' : '자막 켜기'
      toggle.hidden = track.readyState === HTMLTrackElement.ERROR
      $('.demo-cc-error').hidden = !toggle.hidden
    }
    toggle.addEventListener('click', () => {
      track.track.mode = track.track.mode === 'showing' ? 'disabled' : 'showing'
      syncCaptions()
    })
    track.addEventListener('error', syncCaptions)
    video.textTracks.addEventListener('change', syncCaptions)
    syncCaptions()
  }
  const chapters = [...document.querySelectorAll('[data-action=play-chapter]')].reverse()
  // A link such as /demo?t=7 uses the chapter's displayed second. Sound still waits for a tap.
  const second = params.get('t')
  const entry = chapters.find((b) => String(Math.floor(Number(b.dataset.start))) === second)
  if (entry && Number(entry.dataset.start) > 0) {
    cover.dataset.start = entry.dataset.start
    const label = entry.querySelector('span').textContent + '부터 재생'
    cover.querySelector('span').textContent = label
    cover.setAttribute('aria-label', '홍보 영상 ' + label)
  }
  let active = chapters.at(-1)
  const updateChapter = () => {
    const at = !cover.hidden && entry ? Number(entry.dataset.start) : video.currentTime
    const current = chapters.find((b) => Number(b.dataset.start) <= at) || chapters.at(-1)
    if (current === active) return
    active.removeAttribute('aria-current')
    current.setAttribute('aria-current', 'step')
    active = current
  }
  const showControls = () => {
    cover.hidden = true
    video.controls = true
  }
  const showFailure = () => {
    showControls()
    $('.demo-error').hidden = false
  }
  video.addEventListener('timeupdate', updateChapter)
  video.addEventListener('seeked', updateChapter)
  video.addEventListener('error', showFailure)
  video.querySelector('source:last-of-type').addEventListener('error', showFailure)
  video.addEventListener('play', showControls)
  video.addEventListener('playing', () => { $('.demo-error').hidden = true })
  if (video.error || video.networkState === video.NETWORK_NO_SOURCE) showFailure()
  else if (video.paused && !video.currentTime) {
    video.controls = false
    cover.hidden = false
  }
  updateChapter()
}
async function playFilm(start) {
  const video = $('.demo-player video')
  $('.play-cover').hidden = true
  video.controls = true
  if (start !== undefined) {
    // Chromium can retain both touching WebVTT cues when seeking exactly to their boundary.
    const seek = () => { video.currentTime = Number(start) > 0 ? Number(start) + 0.001 : 0 }
    if (video.readyState) seek()
    else video.addEventListener('loadedmetadata', seek, { once: true })
    const { top, bottom } = video.getBoundingClientRect()
    if (top < 0 || bottom > innerHeight) video.scrollIntoView({ block: 'center' })
  }
  video.focus({ preventScroll: true })
  try {
    await video.play()
  } catch (error) {
    if (error.name !== 'AbortError') $('.demo-error').hidden = false
  }
}
const actions = {
  'play-film': (b) => playFilm(b.dataset.start),
  'play-chapter': (b) => playFilm(b.dataset.start),
  'play-scene': (b) => playFilm(b.dataset.start),
  cancel: () => modal.close(),
  reload: () => location.reload(),
  back: () => {
    if (currentView === 3) {
      if (round?.index > 0) {
        round.items[round.index] = picked()
        round.index--
        showStep()
      } else history.back()
    } else location.assign('/new')
  },
  less: () => (page === 'try' ? preview(picks.slice(0, -1), removed) : updateSize(-1)),
  more: () => (page === 'try' ? editPick(picks.length) : updateSize(1)),
  next: () => startCreate(),
  together: () => startCreate(true),
  fresh: () => location.assign('/new/' + t.key + '?size=' + picks.length + '&mode=together'),
  'retry-search': () => searchItems(),
  'refresh-search': () => {
    history.replaceState(
      { ...history.state, search: { query: picker.query, editing, people, draftTitle, round } },
      ''
    )
    location.reload()
  },
  'show-more': moreResults,
  decide: (b) => decide(b.dataset.id),
  reconsider: () => history.back(),
  compare,
  'open-candidate': (b) => jumpTo(b.dataset.id),
  'save-size': async () => {
    await act('resize', { size: people })
    modal.close()
    toast('참여 인원을 바꿨어요.')
  },
  resize: resizeRoom,
  qr: () =>
    dialog(
      '카메라로 QR 코드를 비춰 주세요',
      `<div class="qr-large">${inviteCode(roomLink)}<strong>${formatCode(code)}</strong><p>${h(displayTitle(room))}</p></div>`
    ),
  reconnect: () => poll(true),
  edit: (b) => editPick(Number(b.dataset.index)),
  'item-tab': () => {
    if (picker.tab !== 'item') {
      picker.tab = 'item'
      picker.reason = ''
      picker.choice = null
      drawPicker()
    }
    $('#query')?.focus()
  },
  'reason-tab': () => {
    picker.tab = 'reason'
    picker.choice = null
    drawPicker()
  },
  reason: (b) => {
    picker.reason = b.dataset.q
    if (!picker.choice) $('#pick-list .source a').href = source('q', picker.reason)
    for (const o of document.querySelectorAll('[data-action="reason"]'))
      o.setAttribute('aria-pressed', String(o === b))
    pickFooter()
  },
  item: (b) => {
    picker.choice = picker.items[Number(b.dataset.index)]
    if (!t.picks.some((item) => item.id === picker.choice.id)) t.picks.push(picker.choice)
    picker.reason = picker.choice.reasons.length === 1 ? picker.choice.reasons[0] : ''
    drawPicker()
    $('[data-action=reason]')?.focus({ preventScroll: true })
  },
  'clear-item': () => {
    picker.choice = null
    picker.reason = ''
    drawPicker()
    $('#query').focus()
  },
  'submit-pick': savePick,
  convert,
  found: (b) =>
    enterRoom({ topic: t.key, size: picks.length, pick: compact(picks[Number(b.dataset.index)]) }),
  'share-pick': (b) => share(asText(matches.top.find((v) => v.id === b.dataset.id))),
  share: () => copy(sampleUrl(picks), '의견 링크를 복사했어요. 어떤 후보를 뺐는지는 공유하지 않아요.'),
  'copy-code': () => copy(code, '초대 코드를 복사했어요.'),
  'copy-invite': () => copy(roomLink, '초대 링크를 복사했어요.'),
  invite: () =>
    share(
      (room.title ? room.title + ' · ' : '') + t.title + ' 함께 정해요!\n초대 코드 ' + formatCode(code),
      roomLink
    ),
  summary: () => share(asText(room.matches.top[0], true)),
  calendar: () => calendar(),
  schedule: () => calendar(true),
  unschedule: async () => {
    if (
      await confirmAction(
        '약속 시간을 지울까요?',
        '함께 고른 후보는 그대로예요. 이미 받은 일정 파일도 남아요.',
        '시간 지우기'
      )
    )
      await setSchedule(null)
  },
  'save-card': async () => {
    const { decisionCard } = await import('./card.js')
    const file = await decisionCard(t, room)
    download(file, 'THE ONE-결정.png')
    toast('약속 카드를 만들었어요.')
  },
  again: () => location.assign('/new/' + t.key + '?size=' + room.size),
  vote: (b) => vote(b.dataset.id),
  'start-order': openOrder,
  'join-order': () => enterRoom({ action: 'join' }),
  'inspect-order': (b) => inspectOrder(Number(b.dataset.index)),
  'vote-order': voteOrder,
  'decide-order': decideOrder,
  'order-times': () =>
    pairCalendar(remember(currentOrder()), dialog, toast, {
      saved: room.schedule,
      local: room.local,
      save: setSchedule,
    }),
  'order-download': exportOrder,
  exclude: (b) => exclude(b.dataset.id),
  restore: async (b) => {
    const id = b.dataset.id
    if (page !== 'r') return preview(picks, id ? removed.filter((r) => r.id !== id) : [], limit)
    const name = id
      ? '‘' + room.removedItems.find((v) => v.id === id)?.name + '’ 후보를'
      : '내가 뺀 후보를 모두'
    if (
      await confirmAction(
        '후보 목록에 다시 넣을까요?',
        name + ' 다시 넣으면 지금까지의 표가 모두 사라져요.',
        '다시 넣기'
      )
    )
      await act('restore', { id })
  },
  swap: (b) => swap(b.dataset.old, b.dataset.q),
  close: async () => {
    if (
      await confirmAction(
        '모임을 삭제할까요?',
        '모두의 의견과 함께 정한 약속이 사라져요. 삭제한 모임은 되살릴 수 없어요.',
        '모임 삭제하기',
        true
      )
    )
      await act('close')
  },
  leave: async () => {
    if (
      await confirmAction(
        '모임에서 나갈까요?',
        '내 의견과 내가 뺀 후보 목록이 지워져요. 지금까지의 표도 모두 사라져요.',
        '모임 나가기',
        true
      )
    )
      await act('leave')
  },
}
document.addEventListener('input', (e) => {
  if (e.target.id === 'room-code') {
    const parsed = invitationId(e.target.value)
    $('#join-error').textContent = parsed
      ? '초대 코드 9자리를 찾았어요. 아래에서 초대를 확인해 주세요.'
      : '초대 링크나 친구가 보낸 메시지를 붙여 넣어도 돼요.'
    return
  }
  if (e.target.id !== 'query') return
  picker.query = e.target.value.trim()
  $('#suggestions').innerHTML = '<div class="search-status">이름을 찾고 있어요…</div>'
  latestRequest++
  clearTimeout(searchTimer)
  searchTimer = setTimeout(searchItems, 180)
})
document.addEventListener('keydown', (e) => {
  if (e.isComposing || e.key !== 'Enter') return
  if (e.target.id === 'room-title') {
    e.preventDefault()
    $('[data-action=next]')?.click()
  }
  if (e.target.id === 'query') $('#suggestions [data-action=item]')?.focus()
})
document.addEventListener('click', async (e) => {
  const b = e.target.closest('[data-action]')
  if (!b || b.disabled || !Object.hasOwn(actions, b.dataset.action)) return
  if (b.dataset.action === 'cancel') {
    modal.close()
    return
  }
  if (working) return
  working = true
  const slow = setTimeout(() => {
    if (!b.isConnected || (modal.open && !modal.contains(b))) return
    b.classList.add('pending')
    announce('잠시만 기다려 주세요.')
  }, 450)
  b.setAttribute('aria-busy', 'true')
  try {
    await actions[b.dataset.action](b)
  } catch (error) {
    if (page === 'r' && [404, 409].includes(error.status) && modal.open) modal.close()
    toast(error.message)
    if (error.status === 409 && page === 'r') {
      if (room.member) await poll(true)
      else location.reload()
    }
    if (error.status === 404 && page === 'r') {
      forget(code)
      showError(error)
    }
  } finally {
    working = false
    clearTimeout(slow)
    b.classList.remove('pending')
    b.removeAttribute('aria-busy')
  }
})
async function initialize() {
  badge()
  enablePrograms({ share, toast, dialog, confirmAction, announce })
  const script = $('#script')
  if (script) setupFilm(script)
  if (!host) return
  if (page === 'join') return inputCode()
  if (page === 'mine') return mine()
  if (page === 'r') {
    const context = await request(roomPath + '?context=1')
    room = context.room
    t = context.topic
    $('[data-measured-week]').textContent = t.week + ' 기준'
    renderRoom()
    if (room.member) {
      const track = readMine()
      if (track[code]) {
        const latest = track[code]
        delete track[code]
        try {
          storeMine({ ...track, [code]: { ...latest, title: room.title, expires: room.expires } })
        } catch {}
      }
      setInterval(poll, 3500)
      window.addEventListener('pagehide', pauseRefresh)
      window.addEventListener('pageshow', (event) => {
        if (event.persisted) poll()
      })
      window.addEventListener('online', () => poll(true))
      window.addEventListener('offline', () => {
        disconnected = true
        if ($('#live-note')) $('#live-note').hidden = false
      })
      document.addEventListener('visibilitychange', () => {
        if (document.hidden) pauseRefresh()
        else poll()
      })
    }
    return
  }
  const resumeSearch = history.state?.search
  if (resumeSearch) history.replaceState({ ...history.state, search: null }, '')
  const reopen = () => {
    picker.tab = 'item'
    picker.query = resumeSearch.query
    picker.reason = ''
    picker.choice = null
    picker.items = []
    drawPicker()
    $('#query')?.focus()
  }
  if (page === 'try') {
    const state = JSON.parse($('#sample-data').textContent)
    t = state.topic
    picks = state.picks
    matches = state.matches
    if (resumeSearch) {
      await editPick(resumeSearch.editing)
      reopen()
    }
    if (together) {
      if (history.state?.decision) showLocal()
      window.addEventListener('popstate', showLocal)
    }
    return
  }
  if (page === 'new') {
    t = JSON.parse($('#new-data').textContent)
    people = [2, 3, 4, 5, 6].includes(+params.get('size')) ? +params.get('size') : 3
    if (resumeSearch) {
      people = resumeSearch.people
      draftTitle = resumeSearch.draftTitle
      history.replaceState(null, '', location.pathname + location.search)
    }
    chooseSize()
    if (resumeSearch) {
      startCreate(!!resumeSearch.round)
      if (resumeSearch.round) {
        const valid = resumeSearch.round.items.slice(0, resumeSearch.round.index)
        if (valid.every((item) => !item?.id && qFor(t, item?.q))) {
          round = resumeSearch.round
          showStep()
        } else toast('추천 자료가 바뀌었어요. 앞사람이 고른 후보도 다시 확인해 주세요.')
      }
      reopen()
    } else if (params.get('mode') === 'together' && location.hash !== '#pick') startCreate(true)
    else if (location.hash === '#pick') history.replaceState(null, '', location.pathname + location.search)
    window.addEventListener('popstate', () => {
      if (history.state?.picker) {
        currentView = 3
        showStep()
      } else {
        if (!round && picker?.mode === 'create') draftPick = picked()
        chooseSize()
        scrollTo(0, 0)
      }
    })
    return
  }
}
window.addEventListener('pageshow', (e) => {
  if (e.persisted && ['mine', 'r'].includes(page)) location.reload()
  else {
    badge()
    resumeLatest()
  }
})
window.addEventListener('storage', (e) => {
  if (e.key === storage || e.key === null) {
    badge()
    resumeLatest()
  }
})
initialize().catch((error) => {
  if (error.status === 404 && code) forget(code)
  showError(error)
})
