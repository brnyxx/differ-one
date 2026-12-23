import { face, icon, illustration, logo } from './art.js'
import {
  escapeHtml as h,
  source,
  ext,
  sourceLine,
  qFor,
  label,
  steps,
  secondaryHeader,
  sampleHeader,
  results,
} from './ui.js'

const $ = (selector) => document.querySelector(selector)
const flow = $('#flow')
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
  polling = false,
  toastTimeout
let people = 3,
  picks = [],
  removed = [],
  picker,
  stopRefresh = false
let currentView = 0
const entered = () => readMine()[code]?.key
const compact = (p) => ({ q: p.q, id: p.id || null })
function readMine() {
  try {
    const entries = JSON.parse(localStorage.getItem(storage) || '{}')
    return Object.fromEntries(
      Object.entries(entries).filter(([id, v]) => pattern.test(id) && v.expires > Date.now())
    )
  } catch {
    return {}
  }
}
function storeMine(value) {
  try {
    localStorage.setItem(storage, JSON.stringify(value))
  } catch {
    throw new Error('이 브라우저에서 저장소를 사용할 수 없어요. 저장을 허용한 뒤 다시 시도해 주세요.')
  }
  badge()
}
function badge() {
  const count = Object.keys(readMine()).length
  $('#mine-count').hidden = !count
  $('#mine-count').textContent = count
}
function toast(message) {
  clearTimeout(toastTimeout)
  $('#toast').textContent = message
  $('#toast').classList.add('visible')
  toastTimeout = setTimeout(() => $('#toast').classList.remove('visible'), 3400)
}
function dialog(title, body, cls = '') {
  modal.className = cls
  modal.innerHTML = `<div class="dialog-top"><h2 id="dialog-title">${h(title)}</h2>
      <button class="round" type="button" aria-label="닫기" data-action="cancel">${icon('close')}</button></div>${body}`
  modal.showModal()
  modal.scrollTop = 0
}
function confirmAction(title, body, action = '확인', danger = false) {
  return new Promise((resolve) => {
    dialog(
      title,
      `<form method="dialog" class="confirm"><p>${h(body)}</p><div class="actions">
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
    dialog('직접 복사해 주세요', `<textarea id="copy-value" readonly rows="6">${h(value)}</textarea>`)
    $('#copy-value').select()
  }
}
async function share(text, url = '') {
  if (navigator.share) {
    try {
      await navigator.share({ title: '이견일치', text, url: url || undefined })
      return
    } catch (error) {
      if (error.name === 'AbortError') return
    }
  }
  await copy([text, url].filter(Boolean).join('\n'), '공유할 내용을 복사했어요.')
}
async function request(url, { post, token = entered() } = {}) {
  const headers = {}
  if (token) headers.Authorization = 'Bearer ' + token
  if (post) headers['Content-Type'] = 'application/json'
  let response
  try {
    response = await fetch(url, {
      headers,
      method: post ? 'POST' : 'GET',
      body: post ? JSON.stringify(post) : undefined,
      signal: AbortSignal.timeout(12000),
      cache: 'no-store',
    })
  } catch {
    throw new Error('연결이 불안정해요. 잠시 후 다시 시도해 주세요.')
  }
  const value = await response.json().catch(() => ({}))
  if (!response.ok)
    throw Object.assign(new Error(value.error || '잠시 후 다시 시도해 주세요.'), {
      status: response.status,
    })
  return value
}
function showError(error) {
  if (!host) return toast(error.message)
  host.innerHTML = `<div class="error-box">${logo}<h1>${h(error.message)}</h1>
  <div class="actions"><a href="/" class="btn line">처음으로</a>
  ${error.status === 404 ? '<a href="/join" class="btn solid">코드 다시 입력</a>' : '<button class="btn solid" data-action="reload">다시 시도</button>'}</div></div>`
}
async function loadTopic(key, ids = []) {
  const query = new URLSearchParams()
  if (code) query.set('room', code)
  for (const id of ids.filter(Boolean).slice(0, 6)) query.append('id', id)
  return request('/api/topic/' + key + '?' + query, { token: null })
}
const stepHeader = (n, title, subtitle) =>
  `${steps(n)}<div class="inner-title"><button type="button" data-action="back" class="go-back" aria-label="이전으로">${icon('back', 24)}</button><div><span class="overline">${h(t.name)}</span><h1>${h(title)}</h1><p>${h(subtitle)}</p></div>${illustration(t.key)}</div>`
const faces = (count, joined = count) =>
  `<div class="faces">${Array.from({ length: count }, (_, i) => face(i, i >= joined)).join('')}</div>`
function chooseSize() {
  currentView = 2
  flow.innerHTML = `${stepHeader(2, '몇 명이 함께 정하나요?', '나를 포함해 2~6명이 참여할 수 있어요.')}
    <div class="paper size-select">${faces(people)}
    <div class="counter">
      <button type="button" data-action="less" aria-label="한 명 줄이기" ${people === 2 ? 'disabled' : ''}>${icon('minus', 22)}</button>
      <b aria-live="polite">${people}명</b>
      <button type="button" data-action="more" aria-label="한 명 더하기" ${people === 6 ? 'disabled' : ''}>${icon('plus', 22)}</button>
    </div><p class="hint">정한 인원이 모두 참여하면 결과가 공개돼요.</p></div>
    <div class="continue"><button type="button" data-action="next" class="btn solid large">내 의견 고르기 ${icon('arrow')}</button></div>`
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
    mode === 'create'
      ? '모임 만들고 초대하기'
      : mode === 'join'
        ? '의견 내고 참여하기'
        : mode === 'add'
          ? '의견 추가'
          : '의견 바꾸기'
  return `<div class="picker">
    <div class="switch"><button type="button" data-action="reason-tab" aria-pressed="${!selected}">원하는 조건부터</button>
      <button type="button" data-action="item-tab" aria-pressed="${!!selected}">${h(t.unit)} 이름으로 찾기</button></div>
    <div id="pick-list"></div><div id="pick-foot"><div id="selection"></div>
    <button type="button" class="btn solid large" data-action="submit-pick" disabled>${copy} ${icon('arrow', 19)}</button></div></div>`
}
function startCreate() {
  currentView = 3
  const q = params.get('q')
  const id = params.get('id')
  const start = qFor(t, q)
    ? { q, id: t.picks.some((p) => p.id === id && p.reasons.includes(q)) ? id : null }
    : null
  flow.innerHTML =
    stepHeader(
      3,
      '어떤 점이 가장 중요해요?',
      `${people}명이 함께 정할 때 꼭 반영하고 싶은 한 가지를 골라 주세요.`
    ) + makePicker(start, 'create')
  drawPicker()
  window.scrollTo({ top: 0 })
}
function pickFooter() {
  const q = qFor(t, picker.reason)
  $('#selection').innerHTML = q
    ? `<a href="${source('q', q.slug)}" ${ext}>${icon('check', 16)} ${h(q.text)} ${icon('open', 14)}</a>`
    : `<span>${picker.tab === 'item' && !picker.choice ? '떠오르는 ' + h(t.unit) + ' 이름을 찾아보세요.' : '원하는 이유를 한 가지 골라 주세요.'}</span>`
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
    searchItems()
  } else {
    const reasons = p.choice ? p.choice.reasons.map((q) => qFor(t, q)).filter(Boolean) : t.questions
    $('#pick-list').innerHTML = `${
      p.choice
        ? `<div class="selected-item">
      <strong>${h(p.choice.name)}</strong><button class="quiet" type="button" data-action="clear-item">다시 찾기 ${icon('reset', 14)}</button></div>
      <p class="hint">이 ${h(t.unit)} 이름이 나온 질문이에요. 마음에 든 이유를 골라 주세요.</p>`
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
  const query = new URLSearchParams({ q: p.query })
  if (code) query.set('room', code)
  const target = $('#suggestions')
  if (!target) return
  try {
    const items = await request('/api/picks/' + t.key + '?' + query, { token: null })
    if (seq !== latestRequest || !target.isConnected || picker !== p) return
    p.items = items
    target.innerHTML = items.length
      ? `<div class="search-list">${items
          .map(
            (e, i) => `<div><button type="button" data-action="item" data-index="${i}">
      <span>${h(e.name)}</span><small>이유 ${e.reasons.length}개 ${icon('right', 14)}</small></button>
      <a href="${source('e', e.slug)}" ${ext} aria-label="${h(e.name)} GenRank 출처">${icon('open', 15)}</a></div>`
          )
          .join('')}</div>
      ${sourceLine(t, 'e', items[0].slug)}`
      : `<div class="empty-state"><p>이번 측정에는 없는 이름이에요.<br>대신 마음에 든 이유를 골라 볼까요?</p><button class="btn line" data-action="reason-tab">조건에서 고르기</button></div>`
  } catch (error) {
    if (seq === latestRequest) target.textContent = error.message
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
  dialog(mode === 'add' ? '한 사람의 의견 추가' : '의견 바꾸기', makePicker(start, mode), 'edit-dialog')
  drawPicker()
}
async function savePick() {
  const p = picked()
  if (!qFor(t, p.q)) return
  const mode = picker.mode
  if (mode === 'create' || mode === 'join') {
    storeMine(readMine())
    const post =
      mode === 'create'
        ? { topic: t.key, size: people, pick: compact(p) }
        : { action: 'join', pick: compact(p) }
    const v = await request(mode === 'create' ? '/api/rooms' : roomPath, { post })
    storeMine({
      ...readMine(),
      [v.code]: { key: v.key, topic: t.key, expires: room?.expires || Date.now() + 7 * 86400000 },
    })
    location.assign('/r/' + v.code)
  } else if (mode === 'change') {
    modal.close()
    await changeMyPick(p)
  } else {
    const next = [...picks]
    next[editing] = p
    await preview(next, removed)
    modal.close()
    toast('의견을 반영했어요.')
  }
}
async function changeMyPick(p) {
  if (
    Object.keys(room.tally || {}).length &&
    !(await confirmAction(
      '내 의견을 바꿀까요?',
      '후보를 다시 찾고 모두의 동의 기록을 초기화해요.',
      '의견 변경'
    ))
  )
    return
  await act('pick', { pick: compact(p) })
}
function sampleUrl(items) {
  const u = new URL('/try/' + t.key, location.origin)
  for (const p of items) u.searchParams.append('p', p.q + (p.id ? '~' + p.id : ''))
  return u.toString()
}
async function preview(next, past, initial = false) {
  const result = await request('/api/preview', {
    post: { topic: t.key, picks: next.map(compact), exclude: past },
  })
  picks = next
  matches = result
  removed = past
  const state = {
    qs: [...new Set(picks.map((p) => p.q))],
    named: picks.some((p) => p.id),
    removed: removed.length,
  }
  if (!initial) {
    $('#sample').innerHTML = sampleHeader(t, picks) + results(t, matches, state)
    history.replaceState(null, '', sampleUrl(picks))
  }
}
function asText(row, confirmed = false) {
  return [
    confirmed ? '우리의 결정 · ' + row.name : '이건 어때요? ' + row.name,
    ...row.evidence.map((e) => label(t, e.q) + '에서 ' + e.n + '/' + e.d + '회 언급'),
    ...row.missing.map((q) => label(t, q) + '에서는 언급 없음'),
    '최근 4주 · ' + t.week + ' 측정 주 · 출처: GenRank.com',
    row.game?.shop || location.origin + '/e/' + t.key + '/' + encodeURIComponent(row.slug),
  ].join('\n')
}
function convert() {
  dialog(
    '누가 모임을 만들까요?',
    `<p>내 의견 하나만 넣어 모임을 만들어요. 나머지 ${picks.length - 1}명은 초대 링크에서 각자 골라요.</p><div class="founders">${picks.map((p, i) => `<button data-action="found" data-index="${i}">${face(i)}<span>${h(p.name || '이유만 선택')}<b>${h(label(t, p.q))}</b></span>${icon('arrow', 17)}</button>`).join('')}</div>`
  )
}
function inputCode() {
  flow.innerHTML = `${secondaryHeader(null, '초대 코드 입력', '친구에게 받은 아홉 자리 코드를 입력해 주세요.')}
  <form id="join-form" class="paper code-form"><label for="room-code">모임 초대 코드</label>
  <input id="room-code" required autocapitalize="characters" autocomplete="off" spellcheck="false" placeholder="ABC DEF 234" maxlength="180">
  <p class="hint" id="join-error" role="alert">초대 링크를 그대로 붙여 넣어도 돼요.</p>
  <button class="btn solid large">모임 찾기 ${icon('arrow')}</button></form>`
  $('#join-form').addEventListener('submit', (e) => {
    e.preventDefault()
    const v = $('#room-code')
      .value.trim()
      .split('/')
      .pop()
      .split(/[?#]/)[0]
      .replace(/[\s-]+/g, '')
      .toUpperCase()
    if (!pattern.test(v)) {
      $('#join-error').textContent = '코드 아홉 자리를 다시 확인해 주세요.'
      $('#room-code').focus()
      return
    }
    location.assign('/r/' + v)
  })
}
const formatCode = (id) => id.match(/.{1,3}/g).join(' ')
const dateOf = (ms) => new Date(ms).toLocaleDateString('ko-KR', { month: 'long', day: 'numeric' })
async function mine() {
  const entries = Object.entries(readMine()).reverse()
  flow.innerHTML = `${secondaryHeader(null, '내 모임', '이 브라우저에서 참여한 모임이 여기에 남아요.')}<div id="my-list" class="my-list"></div>
  <div class="actions"><a class="btn solid" href="/new">${icon('plus', 18)} 새 모임 만들기</a><a href="/join" class="btn line">초대 코드 입력</a></div>`
  const target = $('#my-list')
  for (const [id, entry] of entries) {
    const row = document.createElement('a')
    row.href = '/r/' + id
    const show = (status, sub) => {
      row.innerHTML = `${illustration(entry.topic)}<span><small>${topicNames[entry.topic]} · ${formatCode(id)}</small><strong>${h(status)}</strong><small>${h(sub)}</small></span>${icon('right')}`
    }
    show('확인 중…', dateOf(entry.expires) + '까지')
    target.append(row)
    try {
      const r = await request('/api/rooms/' + id, { token: entry.key })
      if (!r.member) {
        forget(id)
        row.remove()
        continue
      }
      show(
        r.final
          ? r.matches.top[0].name + ' · 결정 완료'
          : r.joined === r.size
            ? '후보에 동의해 주세요'
            : r.joined + ' / ' + r.size + '명 참여 중',
        dateOf(r.expires) + '까지'
      )
    } catch (error) {
      if (error.status === 404) {
        forget(id)
        row.remove()
      } else show('열어서 다시 확인해 주세요', dateOf(entry.expires) + '까지')
    }
  }
  if (!target.children.length)
    target.innerHTML = `<div class="empty-state">${logo}<p>아직 참여한 모임이 없어요.<br>첫 번째 모임을 만들어 보세요.</p></div>`
}
function forget(id) {
  const mine = readMine()
  delete mine[id]
  storeMine(mine)
}

function renderRoom() {
  const { size, joined, member, final, owner, pick, expires } = room
  const full = joined === size
  const progress = `<div class="attendance">${faces(size, joined)}<strong>${joined} / ${size}명 참여</strong></div>`
  if (!member) {
    if (full) {
      flow.innerHTML = `${secondaryHeader(t, '이미 인원이 다 모였어요.', '먼저 참여하셨다면 같은 브라우저에서 초대 링크를 열어 주세요.')}${progress}
       <div class="actions"><a class="btn line" href="/mine">내 모임</a><a class="btn solid" href="/new">새 모임 만들기</a></div>`
      return
    }
    flow.innerHTML = `${secondaryHeader(t, t.title, `${size}명이 함께할 모임에 초대받았어요. 내게 가장 중요한 이유를 하나 골라 주세요.`)}
     ${progress}${makePicker(null, 'join')}`
    drawPicker()
    return
  }
  const options = `<div class="room-controls">
    <span>${dateOf(expires)} 만료 · ${formatCode(code)}</span>
    ${owner ? '<button class="quiet" data-action="close">모임 삭제</button>' : final ? '' : '<button class="quiet" data-action="leave">모임 나가기</button>'}
  </div>`
  const mine = `<div class="my-pick">${face(0)}<span>내 의견<b>${h(pick.name ? pick.name + ' · ' : '')}${h(label(t, pick.q))}</b></span>
      <button class="quiet" data-action="edit" data-index="0">${icon('edit', 15)} 변경</button></div>`
  if (!full) {
    flow.innerHTML = `${secondaryHeader(t, '친구에게 초대장을 보내세요.', `${size - joined}명이 더 참여하면 함께 볼 후보가 열려요.`, '/mine')}
      <section class="paper invitation">${progress}<p>초대 코드</p>
      <button class="room-code" data-action="copy-code" aria-label="초대 코드 ${formatCode(code)} 복사">${formatCode(code)} ${icon('copy')}</button>
      <div class="actions"><button class="btn solid" data-action="copy-invite">${icon('link', 18)} 초대 링크 복사</button>
      <button class="btn line" data-action="invite">${icon('share', 18)} 초대장 공유</button></div>
      <p class="hint">각자 다른 기기나 브라우저로 참여해 주세요.</p></section>
      ${mine}<p class="hint center">이 화면을 닫아도 ‘내 모임’에서 이어 볼 수 있어요.</p>${options}`
    return
  }
  const summary = final
    ? `<div class="decision-actions"><button class="btn line" data-action="calendar">${icon('calendar', 18)} 일정에 넣기</button>
      <button class="btn solid" data-action="summary">${icon('share', 17)} 결정 공유하기</button></div>
      <button class="bottom-link" data-action="again">${icon('reset', 16)} 같은 인원으로 새 모임</button>`
    : ''
  const state = { ...room, room: true, named: false }
  flow.innerHTML = `${secondaryHeader(t, final ? '우리, 이걸로 정했어요!' : t.title, final ? '함께 고른 결과를 공유하고 약속을 일정에 넣어 보세요.' : size + '명의 의견이 도착했어요. 같은 이유는 하나로 모았어요.', '/mine')}
    ${final ? '' : mine}
    <div class="room-opinions">${room.qs.map((q, i) => `<span><i class="dot f${i}"></i>${h(label(t, q))}</span>`).join('')}</div>
    <p class="sr-only" role="status">동의한 사람 ${Object.values(room.tally).reduce((a, b) => a + b, 0)}명</p>
    ${results(t, room.matches, state)}${summary}${options}`
}
function replaceRoom(next) {
  const expanded = [...document.querySelectorAll('details')].map((d) => d.open)
  const active = document.activeElement
  const action = active?.dataset.action,
    id = active?.dataset.id
  const old = room
  room = next
  renderRoom()
  if (
    old?.matches &&
    !room.final &&
    room.matches &&
    old.matches.top.map((v) => v.id).join() === room.matches.top.map((v) => v.id).join()
  ) {
    document.querySelectorAll('details').forEach((d, i) => {
      if (expanded[i]) d.open = true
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
async function poll(force = false) {
  if (
    stopRefresh ||
    polling ||
    !room?.member ||
    (!force && (document.hidden || (modal.open && !$('#copy-value')) || working))
  )
    return
  const current = room.version
  polling = true
  try {
    const next = await request(roomPath + '?version=' + current)
    if (
      stopRefresh ||
      (!force && ((modal.open && !$('#copy-value')) || working)) ||
      room.version !== current
    )
      return
    if (disconnected) {
      disconnected = false
      toast('다시 연결했어요.')
    }
    if (!next.unchanged) {
      if ($('#copy-value') && next.matches) modal.close()
      replaceRoom(next)
      if (next.final) toast('모두 동의했어요!')
      else toast('새로운 의견이 도착했어요.')
    }
  } catch (error) {
    if (error.status === 404) {
      stopRefresh = true
      forget(code)
      showError(error)
    } else if (!disconnected) {
      disconnected = true
      toast('연결이 끊겼어요. 다시 연결하고 있어요.')
    }
  } finally {
    polling = false
  }
}
async function act(action, data = {}) {
  const next = await request(roomPath, { post: { action, version: room.version, ...data } })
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
        '모두의 후보에서 뺄까요?',
        '내가 뺀 후보는 다른 사람에게도 보이지 않아요. 나중에 다시 넣을 수 있어요.',
        '후보 빼기'
      )
    )
      await act('exclude', { id })
  } else {
    if (removed.length >= 40) return toast('먼저 제외한 후보를 복원해 주세요.')
    await preview(picks, [...removed, id])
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
  const msg = `공통 후보 ${suggestion.total}개가 생겨요.
${names}

‘${label(t, old)}’ 대신 ‘${label(t, q)}’ 조건을 적용해요. ${initial.name ? '처음 제안한 이름과 ' : ''}다른 사람의 의견은 유지돼요.${personal && Object.keys(room.tally).length ? ' 기존 동의는 초기화돼요.' : ''}`
  if (
    !(await confirmAction(
      personal ? '내 이유를 바꿀까요?' : picks.indexOf(initial) + 1 + '번째 의견을 바꿀까요?',
      msg,
      '이유 바꾸기'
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
function calendar() {
  const v = new Date(Date.now() + 86400000)
  v.setHours(18, 0, 0, 0)
  const date = new Date(v.getTime() - v.getTimezoneOffset() * 60000).toISOString().slice(0, 16)
  dialog(
    '약속을 일정에 넣기',
    `<form id="calendar"><p>${h(room.matches.top[0].name)}</p><label>시작 날짜와 시간<input required name="date" type="datetime-local" value="${date}"></label>
    <label>예상 시간<select name="duration"><option value="60">1시간</option><option value="120" selected>2시간</option><option value="180">3시간</option><option value="240">4시간</option><option value="480">8시간</option></select></label>
    <p class="hint">기기의 현지 시간을 사용해요. 내려받은 .ics 파일을 캘린더에서 여세요.</p>
    <button class="btn solid">일정 파일 받기 ${icon('calendar', 18)}</button></form>`
  )
  $('#calendar').addEventListener('submit', (e) => {
    e.preventDefault()
    const data = new FormData(e.currentTarget)
    const start = new Date(data.get('date'))
    const end = new Date(+start + Number(data.get('duration')) * 60000)
    const dt = (d) => d.toISOString().replace(/[-:]/g, '').replace('.000', '')
    const clean = (s) =>
      s
        .replace(/\\/g, '\\\\')
        .replace(/\r?\n/g, '\\n')
        .replace(/[,;]/g, (v) => '\\' + v)
    const row = room.matches.top[0]
    const text = [
      'BEGIN:VCALENDAR',
      'VERSION:2.0',
      'PRODID:-//Differ One//KO',
      'BEGIN:VEVENT',
      'UID:' + crypto.randomUUID() + '@' + location.hostname,
      'DTSTAMP:' + dt(new Date()),
      'DTSTART:' + dt(start),
      'DTEND:' + dt(end),
      'SUMMARY:' + clean(row.name + ' · ' + t.name),
      'DESCRIPTION:' + clean(asText(row, true)),
      ...(t.key === 'outing' ? ['LOCATION:' + clean(row.name)] : []),
      'END:VEVENT',
      'END:VCALENDAR',
      '',
    ].join('\r\n')
    const link = document.createElement('a')
    link.href = URL.createObjectURL(new Blob([text], { type: 'text/calendar;charset=utf-8' }))
    link.download = '이견일치.ics'
    link.click()
    setTimeout(() => URL.revokeObjectURL(link.href), 5000)
    modal.close()
  })
}
function playFilm(start) {
  const video = $('.demo-player video')
  $('.play-cover').hidden = true
  video.controls = true
  if (start !== undefined) {
    video.currentTime = Number(start)
    video.scrollIntoView({ block: 'center' })
  }
  video.focus({ preventScroll: true })
  return video.play()
}
const actions = {
  'play-film': () => playFilm(),
  'play-scene': (b) => playFilm(b.dataset.start),
  cancel: () => modal.close(),
  reload: () => location.reload(),
  back: () => {
    if (currentView === 3) chooseSize()
    else location.assign('/new')
  },
  less: () => {
    if (page === 'try') return preview(picks.slice(0, -1), removed)
    people = Math.max(2, people - 1)
    chooseSize()
  },
  more: () => {
    if (page === 'try') return editPick(picks.length)
    people = Math.min(6, people + 1)
    chooseSize()
  },
  next: startCreate,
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
    for (const o of document.querySelectorAll('[data-action="reason"]'))
      o.setAttribute('aria-pressed', String(o === b))
    pickFooter()
  },
  item: (b) => {
    picker.choice = picker.items[Number(b.dataset.index)]
    picker.reason = picker.choice.reasons.length === 1 ? picker.choice.reasons[0] : ''
    drawPicker()
  },
  'clear-item': () => {
    picker.choice = null
    picker.reason = ''
    drawPicker()
    $('#query').focus()
  },
  'submit-pick': savePick,
  convert,
  found: async (b) => {
    storeMine(readMine())
    const p = picks[Number(b.dataset.index)]
    const result = await request('/api/rooms', {
      post: { topic: t.key, size: picks.length, pick: compact(p) },
    })
    storeMine({
      ...readMine(),
      [result.code]: { key: result.key, topic: t.key, expires: Date.now() + 7 * 86400000 },
    })
    location.assign('/r/' + result.code)
  },
  'share-pick': (b) => share(asText(matches.top.find((v) => v.id === b.dataset.id))),
  share: () => copy(sampleUrl(picks), '의견 링크를 복사했어요. 제외 기록은 공유되지 않아요.'),
  'copy-code': () => copy(code, '초대 코드를 복사했어요.'),
  'copy-invite': () => copy(roomLink, '초대 링크를 복사했어요.'),
  invite: () => share(t.title + ' 함께 정해요!\n초대 코드 ' + formatCode(code), roomLink),
  summary: () => share(asText(room.matches.top[0], true)),
  calendar,
  again: () => location.assign('/new/' + t.key + '?size=' + room.size),
  vote: (b) => act('vote', { id: b.dataset.id }),
  exclude: (b) => exclude(b.dataset.id),
  restore: async () => {
    if (page !== 'r') return preview(picks, [])
    if (
      await confirmAction(
        '제외한 후보를 복원할까요?',
        '내가 제외한 후보를 다시 넣고 모두의 동의 기록을 초기화해요.',
        '복원하기'
      )
    )
      await act('restore')
  },
  swap: (b) => swap(b.dataset.old, b.dataset.q),
  close: async () => {
    if (
      await confirmAction(
        '모임을 삭제할까요?',
        '모든 참여자의 의견과 결정 내용이 삭제돼요. 이 작업은 되돌릴 수 없어요.',
        '모임 삭제',
        true
      )
    )
      await act('close')
  },
  leave: async () => {
    if (
      await confirmAction(
        '모임에서 나갈까요?',
        '내 의견과 제외 기록을 삭제하고 모두의 동의 기록을 초기화해요.',
        '모임 나가기',
        true
      )
    )
      await act('leave')
  },
}
document.addEventListener('input', (e) => {
  if (e.target.id !== 'query') return
  picker.query = e.target.value.trim()
  latestRequest++
  clearTimeout(searchTimer)
  searchTimer = setTimeout(searchItems, 180)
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
  b.setAttribute('aria-busy', 'true')
  try {
    await actions[b.dataset.action](b)
  } catch (error) {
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
    b.removeAttribute('aria-busy')
  }
})
async function initialize() {
  badge()
  const script = $('#script')
  if (script) {
    if (location.hash === '#script') script.open = true
    const video = $('.demo-player video')
    const cover = $('.play-cover')
    if (video.paused && !video.currentTime && !video.error) {
      video.controls = false
      cover.hidden = false
      video.addEventListener(
        'error',
        () => {
          video.controls = true
          cover.hidden = true
        },
        { once: true }
      )
    }
  }
  if (!host) return
  if (page === 'join') return inputCode()
  if (page === 'mine') return mine()
  if (page === 'r') {
    room = await request(roomPath)
    t = await loadTopic(room.topic, [room.pick?.id])
    $('.credit span').textContent = t.week + ' 측정 주'
    renderRoom()
    if (room.member) {
      setInterval(poll, 3500)
      document.addEventListener('visibilitychange', () => {
        if (!document.hidden) poll()
      })
    }
    return
  }
  const initial = JSON.parse(host.dataset.picks || '[]')
  t = await loadTopic(host.dataset.topic, [params.get('id'), ...initial.map((p) => p.id)])
  if (page === 'new') {
    people = [2, 3, 4, 5, 6].includes(+params.get('size')) ? +params.get('size') : 3
    return chooseSize()
  }
  if (page === 'try') return preview(initial.length ? initial : t.samples, [], true)
}
window.addEventListener('pageshow', (e) => {
  if (e.persisted && ['mine', 'r'].includes(page)) location.reload()
})
initialize().catch(showError)
