import { inviteCode, inviteMatrix } from '../invite.js'
import { calendarFile, download, localValue, timeLabel } from '../appointment.js'
import { icon } from '../art.js'
import { aiServices } from '../ai.js'
import { ext, source } from '../text.js'
import { h } from './common.js'
import { notify, request } from './pass.js'
import { town, litWindows } from './town.js'

const $ = (selector) => document.querySelector(selector)
const codePattern = /^[23456789ABCDEFGHJKMNPQRSTUVWXYZ]{9}$/
const requestId = () => Array.from(crypto.getRandomValues(new Uint8Array(16)), (b) => b.toString(16).padStart(2, '0')).join('')
const route = (code) => '/duo/' + code
const display = (name) => name === 'Stardew Valley' ? '스타듀 밸리' : name
const storage = 'theone:duo:1'
const day = 86400000
const total = (room) => room.counts.reduce((n, count) => n + count, 0)
function readPlans() {
  try {
    const data = JSON.parse(localStorage.getItem(storage) || '[]')
    return data.filter((d) => codePattern.test(d?.code) && /^[\w-]{32}$/.test(d.key) && d.expires > Date.now())
  } catch { return [] }
}
function canSave() {
  try {
    localStorage.setItem(storage, JSON.stringify(readPlans()))
    return true
  } catch { return false }
}
function remember(code, room = null) {
  const list = readPlans()
  const old = list.find((r) => r.code === code)
  const next = list.filter((r) => r.code !== code)
  if (room?.member) {
    const { name, title, expires, start, week, accepted, done } = room
    next.unshift({ code, key: room.key || old?.key, name, title, expires, start, week, accepted, done })
  }
  try { localStorage.setItem(storage, JSON.stringify(next)) }
  catch { notify('약속을 저장할 수 없어요. 브라우저 저장 공간을 확인해 주세요.') }
}

const resume = $('[data-duo-resume]')
function recent() {
  if (!resume) return
  const plans = readPlans()
  resume.hidden = !plans.length
  const entry = (r) => {
    const state = r.done?.every(Boolean) ? '완성한 엽서 보기' : r.accepted ? '내 미션 이어 하기' : '초대 확인하기'
    return `<a href="${route(r.code)}">${icon('calendar', 19)}
      <strong>${h(display(r.name))}</strong> <span>${state} ${icon('right', 16)}</span></a>`
  }
  if (plans.length) resume.innerHTML = entry(plans[0]) + (plans.length > 1 ?
    `<details><summary>다른 약속 ${plans.length - 1}개</summary>${plans.slice(1).map(entry).join('')}</details>` : '')
}
if (resume) {
  recent()
  addEventListener('pageshow', recent)
  addEventListener('storage', (event) => { if (event.key === storage) recent() })
}

const practice = $('[data-duo-practice]')
if (practice) {
  const quote = $('#duo-quote')
  const choices = JSON.parse(practice.dataset.duoPractice)
  const actions = practice.querySelector('.duo-actions')
  const tasks = [...actions.querySelectorAll('button')]
  const game = practice.querySelector('[data-trial-game]')
  const task = practice.querySelector('[data-trial-task]')
  const question = practice.querySelector('[data-trial-question]')
  const help = practice.querySelector('[data-trial-help]')
  const output = practice.querySelector('output')
  const figure = practice.querySelector('figure')
  const tip = help.textContent
  let choice
  function paint() {
    const done = tasks.map((b) => b.getAttribute('aria-pressed') === 'true')
    const n = litWindows(choice.counts, done)
    figure.querySelector('.duo-town').outerHTML = town(choice.counts, done)
    output.textContent = done.every(Boolean) ?
      `완성! ${choice.name} 추천 ${choice.n}번, 불이 켜진 창문도 ${n}칸이에요.` :
      done.some(Boolean) ? `${n}칸을 밝혔어요. 남은 역할도 눌러 보세요.` :
        `${choice.n}칸을 밝혀 보세요.`
  }
  function pick() {
    choice = choices.find((o) => o.q === quote.value)
    if (!choice) return
    actions.hidden = figure.hidden = game.hidden = choice.tie
    if (choice.tie) {
      task.textContent = '두 게임이 같은 횟수로 나왔어요'
      help.textContent = '위에서 ‘둘이 할 게임과 미션 보기’를 눌러 원하는 게임을 골라 보세요.'
      return
    }
    game.textContent = choice.name
    game.href = source('e', choice.slug)
    question.textContent = choice.questionLabel
    question.href = source('q', choice.q)
    task.textContent = choice.title
    help.textContent = tip
    tasks.forEach((button, i) => {
      button.setAttribute('aria-pressed', 'false')
      button.querySelector('span').textContent = choice.roles[i]
    })
    paint()
  }
  tasks.forEach((button) => button.addEventListener('click', () => {
    button.setAttribute('aria-pressed', String(button.getAttribute('aria-pressed') !== 'true'))
    paint()
  }))
  quote.addEventListener('change', pick)
  addEventListener('pageshow', (e) => { if (e.persisted && choice?.q !== quote.value) pick() })
  pick()
}

const sample = $('[data-duo-sample]')
if (sample) {
  const counts = sample.dataset.lights.split(',').map(Number)
  const controls = sample.querySelector('.duo-try')
  const buttons = [...controls.querySelectorAll('button')]
  controls.hidden = false
  buttons.forEach((button) => button.addEventListener('click', () => {
    button.setAttribute('aria-pressed', String(button.getAttribute('aria-pressed') !== 'true'))
    const done = buttons.map((b) => b.getAttribute('aria-pressed') === 'true')
    sample.querySelector('.duo-town').outerHTML = town(counts, done)
    controls.querySelector('output').textContent = litWindows(counts, done) + ' / 24칸'
  }))
}

function saturday() {
  const now = new Date()
  const next = new Date(now)
  next.setDate(now.getDate() + (6 - now.getDay()))
  next.setHours(19, 0, 0, 0)
  if (next.getTime() <= now.getTime() + 60000) next.setDate(next.getDate() + 7)
  return localValue(next.getTime())
}

const status = $('.duo-status')
function waiting(message) {
  status.textContent = ''
  const timer = setTimeout(() => { status.textContent = message }, 1700)
  return () => clearTimeout(timer)
}
const storageError = '이 브라우저에 참여 기록을 저장할 수 없어요. 사이트 데이터 저장을 허용한 다음 다시 시도해 주세요.'
const form = $('[data-duo-form]')
if (form) {
  const { when, minutes, role, note } = form.elements
  const schedule = () => ({ start: new Date(when.value).getTime(), minutes: Number(minutes.value) })
  const message = $('[data-duo-time]')
  const button = form.querySelector('button[type="submit"]')
  const clock = $('.duo-time')
  const { firstGame: first, secondGame: second, question, game, week } = form.dataset
  let pending
  const showTime = () => {
    const event = schedule()
    message.textContent = Number.isFinite(event.start) ? timeLabel(event) : '시작 시간을 골라 주세요'
  }
  when.min = localValue(Date.now() + 60000)
  when.max = localValue(Date.now() + 14 * day)
  when.value = saturday()
  form.hidden = false
  showTime()
  clock.addEventListener('input', showTime)
  when.addEventListener('invalid', () => { clock.open = true })
  form.addEventListener('submit', async (e) => {
    e.preventDefault()
    if (button.disabled) return
    if (!canSave()) { status.textContent = storageError; return }
    const input = { first, second, question, game, week, role: Number(role.value), ...schedule(), note: note.value }
    if (form.dataset.replay) input.replay = form.dataset.replay
    if (input.start <= Date.now()) {
      status.textContent = '약속 시간이 지났어요. 앞으로 14일 안에 만날 시간을 골라 주세요.'
      clock.open = true
      when.focus()
      return
    }
    const signature = JSON.stringify(input)
    if (pending?.signature !== signature) pending = { signature, id: requestId() }
    button.disabled = true
    form.setAttribute('aria-busy', 'true')
    const stop = waiting('초대장을 만들고 있어요. 연결이 느려도 잠깐만 기다려 주세요.')
    try {
      const room = await request('/api/duo', { ...input, requestId: pending.id }, '')
      stop()
      remember(room.code, room)
      if (!readPlans().some((r) => r.code === room.code)) throw new Error(storageError)
      location.assign(route(room.code))
    } catch (error) {
      stop()
      status.textContent = error.message
      if (error.reason === 'week_changed') {
        const link = document.createElement('a')
        link.href = '/duo'
        link.textContent = '이번 주 다시 고르기'
        status.append(' ', link)
      }
      if (error.status === 400) clock.open = true
      button.disabled = false
      form.removeAttribute('aria-busy')
    }
  })
  addEventListener('pageshow', (e) => {
    if (e.persisted) {
      button.disabled = false
      form.removeAttribute('aria-busy')
      pending = null
      showTime()
    }
  })
}

const join = $('[data-duo-room]')
const myRole = (r) => r.owner ? r.role : 1 - r.role
const linkFor = (r) => location.origin + route(r.code)
const evidence = (r) => '/duo/' + [r.first, r.second].map(encodeURIComponent).join('/') +
  '?' + new URLSearchParams({ q: r.question, pick: r.game, week: r.week }) + '#why'

function calendar(r) {
  const text = calendarFile({
    start: r.start, minutes: r.minutes, uid: 'duo-' + r.code,
    title: display(r.name) + ' · ' + r.title,
    description: ['내가 할 일 · ' + r.roles[myRole(r)], '친구가 할 일 · ' + r.roles[1 - myRole(r)],
      r.note, linkFor(r)].filter(Boolean).join('\n'),
  })
  download(new Blob([text], { type: 'text/calendar;charset=utf-8' }), 'THE-ONE-' + r.start + '.ics')
}

function invitation(r) {
  const url = linkFor(r)
  return `<div class="duo-send">
    <button type="button" data-do="share" class="duo-cta">${icon('share', 19)} 친구에게 초대장 보내기</button>
    <div><button type="button" data-do="copy">${icon('copy', 16)} 링크 복사</button>
      <details><summary>${icon('qr', 16)} QR 코드</summary>${inviteCode(url)}</details>
      <b>${h(r.code)}</b></div>
    <label hidden data-copy-fallback>아래 주소를 길게 눌러 복사해 주세요<input readonly value="${h(url)}"></label>
  </div>`
}

function showRoom(r) {
  const complete = r.done.every(Boolean)
  const last = document.activeElement?.dataset.do
  const state = complete ? '둘이서 미션을 완성했어요!' :
    r.accepted ? (r.member ? '둘이 함께할 약속이 잡혔어요' : '이미 두 사람이 모였어요') :
      r.owner ? '초대장이 준비됐어요' : '친구가 함께하자고 해요'
  const mine = myRole(r)
  const action = !r.accepted ? (r.owner ? invitation(r) :
    `<button type="button" class="duo-cta" data-do="accept">이 역할로 함께하기 ${icon('check', 19)}</button>`) :
    !r.member ? '<a href="/duo" class="duo-cta">내 미션 만들기</a>' :
    `<div class="duo-buttons">
      ${complete ? `<button type="button" data-do="png" class="duo-cta">${icon('download', 19)} 완성한 엽서 저장하기</button>` : ''}
      <button type="button" data-do="done" class="${r.done[mine] ? 'secondary' : 'duo-cta'}">
        ${icon(r.done[mine] ? 'reset' : 'check', 18)} ${r.done[mine] ? '내 완료 표시 되돌리기' : '내가 맡은 일 완료'}</button>
      <button type="button" data-do="calendar" class="secondary">${icon('calendar', 18)} 달력에 저장</button>
    </div>`
  const who = (i) => r.member ? (mine === i ? '나' : '친구') :
    i === r.role ? '보낸 사람' : r.accepted ? '받은 사람' : '내가 할 일'
  join.innerHTML = `<div class="duo-ticket">
    <p class="duo-said" role="status">${state}</p>
    <h1>${h(display(r.name))}</h1>
    <p class="duo-datetime">${icon('calendar', 17)} ${h(timeLabel(r))}</p>
    ${r.note ? `<blockquote>“${h(r.note)}”</blockquote>` : ''}
    <h2>${h(r.title)}</h2>
    <ul class="duo-roles">${r.roles.map((text, i) => `<li class="${r.done[i] ? 'finished' : ''}">
      <img src="/arcade/${i ? 'b' : 'a'}Game.webp" width="44" height="44" alt="">
      <span><small>${who(i)}</small>${h(text)}</span>${r.done[i] ? '<b>완료</b>' : ''}</li>`).join('')}</ul>
    ${action}
    <div class="duo-status-slot"></div>
    <p class="duo-fine">${r.accepted ? '링크를 가진 사람은 약속과 메모를 볼 수 있어요.' : '친구가 수락하면 두 사람 모두 달력에 저장할 수 있어요.'}
      ${h(new Date(r.expires).toLocaleDateString('ko-KR'))}까지 보관해요.</p>
    ${r.owner ? '<button type="button" class="duo-delete" data-do="close">초대와 기록 삭제</button>' : ''}
  </div>
  <section class="duo-night"><h2>${complete ? '둘이 밝힌 마을' : '함께 마을을 밝혀요'}</h2>
    <p>${complete ? '둘 다 미션을 마쳤어요. 엽서의 QR을 찍으면 같은 게임과 조건으로 새로 시작할 수 있어요. 약속 시간과 메모, 초대 코드는 담기지 않아요.' :
      '각자 맡은 일을 끝내고 완료를 눌러 보세요. 한 명이 세 집씩 불을 켤 수 있어요.'}</p>
    ${town(r.counts, r.done)}
    <p><b>창문 ${litWindows(r.counts, r.done)}칸</b> · ${r.done.filter(Boolean).length}명 완료</p>
    <p><a href="${source('q', r.question)}" ${ext}>${h(r.questionLabel)}</a> 질문에 대한 답변 24개 중 ${total(r)}개에
      <a href="${source('e', r.game)}" ${ext}>${h(display(r.name))}</a> 이름이 나왔어요. 그래서 밝힐 수 있는 창문도 ${total(r)}칸이에요.</p>
    <p class="duo-fine">${r.week} 기준 · <a href="${h(evidence(r))}">GenRank API 추천 근거</a></p>
    <a href="/duo" class="duo-more">다음 미션 고르기 ${icon('right', 16)}</a>
  </section>`
  join.querySelector('.duo-status-slot').append(status)
  if (last) join.querySelector('[data-do="' + last + '"]')?.focus({ preventScroll: true })
}

// Export only the public game, two mission lines and trusted counts.
// The invite URL, code, time of day and personal note stay off the postcard.
async function saveCard(r) {
  const canvas = document.createElement('canvas')
  canvas.width = 1200
  canvas.height = 1250
  const ctx = canvas.getContext('2d')
  const city = new Image()
  city.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(town(r.counts, r.done))
  await Promise.all([city.decode(), document.fonts.ready])
  function line(text, x, y, size, weight, color = '#fff3d4', width = 1090) {
    ctx.fillStyle = color
    ctx.font = weight + ' ' + size + 'px One, "Apple SD Gothic Neo", sans-serif'
    ctx.fillText(text, x, y, width)
  }
  ctx.fillStyle = '#232643'
  ctx.fillRect(0, 0, 1200, 1250)
  line('THE ONE    /    둘이 밝힌 마을', 56, 82, 37, 800, '#ffcc74')
  line(display(r.name), 51, 197, 86, 850)
  line(r.title, 55, 272, 52, 750, '#fff')
  ctx.drawImage(city, 0, 310, 1200, 390)
  ctx.textAlign = 'center'
  aiServices.forEach((name, i) => {
    line(name, 100 + 200 * i, 750, 27, 650, '#e6e1e6', 184)
    line(r.counts[i] + '칸', 100 + 200 * i, 798, 32, 740, '#ffcd70')
  })
  ctx.textAlign = 'left'
  r.roles.forEach((role, i) => line('✓  ' + role, 56, 892 + i * 65, 43, 750, i ? '#faa6bd' : '#a1e3cc'))
  line(r.questionLabel + '   /   답변 24개 중 ' + total(r) + '개에서 추천', 56, 1046, 38, 710, '#ffcc74', 818)
  line('GenRank.com · ' + r.week + ' 기준', 56, 1102, 31, 620)
  line('differ.brian-dev.cloud', 56, 1190, 32, 640, '#cacfe6')
  const qr = inviteMatrix(location.origin + r.replay)
  if (qr) {
    const x = 898, y = 965, unit = 6
    ctx.fillStyle = '#fff'
    ctx.fillRect(x, y, 41 * unit, 41 * unit)
    ctx.fillStyle = '#161727'
    qr.forEach((row, j) => row.forEach((dark, i) => {
      if (dark) ctx.fillRect(x + (i + 4) * unit, y + (j + 4) * unit, unit, unit)
    }))
    line('같은 조건으로 해 보기  →', 559, 1190, 30, 750, '#ffcc74', 310)
  }
  const blob = await new Promise((resolve) => canvas.toBlob(resolve, 'image/png'))
  if (!blob) throw new Error('엽서를 저장하지 못했어요. 다시 시도해 주세요.')
  download(blob, 'THE-ONE-' + r.week + '.png')
}

if (join) {
  const code = join.dataset.duoRoom
  const endpoint = '/api' + route(code)
  const myKey = () => readPlans().find((r) => r.code === code)?.key || ''
  const acceptance = requestId()
  let room, busy = false, fetching = false, closed = false, timer
  const close = (message) => {
    closed = true
    clearTimeout(timer)
    remember(code)
    join.setAttribute('aria-busy', 'false')
    join.innerHTML = `<div class="duo-empty"><h1>${h(message)}</h1>
      <a class="primary" href="/duo">다른 미션 고르기 ${icon('arrow', 17)}</a></div>`
  }
  function draw(next) {
    if (next.version < (room?.version || 0)) return
    join.setAttribute('aria-busy', 'false')
    if (room?.version === next.version && room?.member === next.member) return
    room = next
    if (room.member) remember(code, room)
    showRoom(room)
  }
  function watch() {
    clearTimeout(timer)
    if (closed || document.hidden || (room && !room.member && room.accepted)) return
    timer = setTimeout(poll, room?.done.every(Boolean) ? 30000 : 5000)
  }
  async function poll() {
    if (closed || fetching || busy) return
    fetching = true
    const stop = !room ? waiting('연결이 느려요. 초대장을 다시 확인하고 있어요.') : () => {}
    try {
      const next = await request(endpoint, null, myKey())
      if (closed || busy) return
      if (status.dataset.network || !room) {
        status.textContent = ''
        delete status.dataset.network
      }
      draw(next)
    } catch (e) {
      if (e.status === 404) return close(e.message)
      if (!room) {
        join.setAttribute('aria-busy', 'false')
        join.innerHTML = '<h1>초대장을 열지 못했어요.</h1><button type="button" class="secondary" data-do="retry">다시 열기</button>'
      }
      status.dataset.network = '1'
      status.textContent = e.message + ' 잠시 뒤에 자동으로 다시 확인해요.'
    } finally {
      stop()
      fetching = false
      watch()
    }
  }
  async function copy(url) {
    try { await navigator.clipboard.writeText(url); notify('초대 링크를 복사했어요.') }
    catch {
      const label = join.querySelector('[data-copy-fallback]')
      label.hidden = false
      label.querySelector('input').select()
    }
  }
  join.addEventListener('click', async (e) => {
    const button = e.target.closest('[data-do]')
    if (!button || busy || closed) return
    const command = button.dataset.do
    if (command === 'retry') return poll()
    if (command === 'calendar') return calendar(room)
    if (command === 'png') {
      try { await saveCard(room) }
      catch { status.textContent = '저장하지 못했어요. 잠시 뒤 다시 시도해 주세요.' }
      return
    }
    if (command === 'copy') return copy(linkFor(room))
    if (command === 'share') {
      if (navigator.share) {
        try {
          await navigator.share({ title: '우리 둘의 미션 · ' + display(room.name),
            text: room.title + ' · ' + timeLabel(room), url: linkFor(room) })
          return
        } catch (err) { if (err.name === 'AbortError') return }
      }
      return copy(linkFor(room))
    }
    if (command === 'close' && !confirm('친구와 나눈 약속과 완료 기록이 모두 사라져요. 삭제할까요?')) return
    if (command === 'accept' && !canSave()) { status.textContent = storageError; return }
    const action = { action: command, version: room.version }
    if (command === 'accept') action.requestId = acceptance
    if (command === 'done') action.done = !room.done[myRole(room)]
    clearTimeout(timer)
    busy = true
    button.disabled = true
    const stop = waiting('저장하고 있어요. 잠깐만 기다려 주세요.')
    try {
      const next = await request(endpoint, action, myKey())
      if (next.closed) return close('초대와 기록을 삭제했어요.')
      status.textContent = ''
      draw(next)
      if (command === 'accept') notify('함께하기로 했어요. 약속을 달력에 담아 보세요.')
      if (command === 'done' && next.done.every(Boolean))
        join.querySelector('.duo-night').scrollIntoView({ block: 'nearest' })
    } catch (err) {
      if (err.status === 404) return close(err.message)
      status.textContent = err.message
      if (err.status === 409) {
        try { draw(await request(endpoint, null, myKey())) } catch { /* Resume on the next poll. */ }
      }
    } finally {
      stop()
      button.disabled = false
      busy = false
      watch()
    }
  })
  document.addEventListener('visibilitychange', () => { if (!document.hidden) void poll(); else clearTimeout(timer) })
  addEventListener('pageshow', (e) => { if (e.persisted) void poll() })
  addEventListener('pagehide', () => clearTimeout(timer))
  void poll()
}
