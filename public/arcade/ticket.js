import { icon } from '../art.js'
import { escapeHtml as h } from '../text.js'
import { request } from './request.js'
import { filmStrip, letter, letterBody, pen, record, writtenOn, ask } from './ticket-view.js'

const $ = (selector) => document.querySelector(selector)
const box = $('#mt-work')
const message = $('#mt-message')
const dialog = $('#mt-dialog')
const state = JSON.parse($('#mt-data')?.textContent || 'null')
const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches
const route = (id) => '/ticket/to/' + id
const endpoint = (id) => '/api/ticket/' + id
const issueKey = () => Array.from(crypto.getRandomValues(new Uint8Array(16)),
  (n) => n.toString(16).padStart(2, '0')).join('')
const prefix = 'theone:mail:1:'
const memory = new Map()
const valid = (entry) => /^[\w-]{22}$/.test(entry?.id) && /^[\w-]{32}$/.test(entry.key) && entry.expires > Date.now()
let current, draft, responseDraft
let turn = 0
let changing = false
let alertTimer, automatic, poll, draftKey
const front = state?.pair && box.innerHTML

function getEntries() {
  for (const name of ['sessionStorage', 'localStorage']) {
    try {
      const storage = window[name]
      for (const key of Object.keys(storage)) {
        if (!key.startsWith(prefix)) continue
        let cached
        try { cached = JSON.parse(storage[key]) } catch {}
        if (valid(cached) && key === prefix + cached.id) memory.set(cached.id, cached)
        else storage.removeItem(key)
      }
    } catch {}
  }
  return [...memory.values()].filter(valid).sort((a, b) => b.expires - a.expires)
}

function remember(mail, key) {
  const entry = {
    id: mail.id, key, expires: mail.expires, role: mail.role,
    title: mail.pair.movies[mail.choice].name, seen: mail.answered,
  }
  memory.set(entry.id, entry)
  for (const name of ['localStorage', 'sessionStorage']) {
    try {
      window[name].setItem(prefix + entry.id, JSON.stringify(entry))
      return name
    } catch {}
  }
}

function forget(id) {
  memory.delete(id)
  for (const name of ['localStorage', 'sessionStorage']) {
    try { window[name].removeItem(prefix + id) } catch {}
  }
}

function notify(text = '', keep = false) {
  clearTimeout(alertTimer)
  message.hidden = !text
  message.textContent = text
  if (!keep) alertTimer = setTimeout(() => { message.hidden = true }, 3400)
}

function replace(html, focus = true) {
  clearTimeout(automatic)
  box.innerHTML = html
  if (focus) {
    window.scrollTo(0, 0)
    const target = box.querySelector('h1')
    if (target) {
      target.tabIndex = -1
      target.focus({ preventScroll: true })
    }
    if (!reduced()) $('.mt-rack')?.animate([
      { opacity: .3, transform: 'perspective(900px) rotateY(-24deg) translateY(9px)' },
      { opacity: 1, transform: 'none' },
    ], { duration: 340, easing: 'ease-out' })
  }
}

function failure(error) {
  const output = $('[data-error]')
  if (!output) return notify(error.message)
  output.hidden = false
  output.textContent = error.message
  if (error.reason === 'week_changed') {
    const link = document.createElement('a')
    link.href = '/ticket'
    link.textContent = '이번 주 영화 보기'
    output.append(' ', link)
  }
}

async function busy(button, fn) {
  if (changing) return
  changing = true
  notify('')
  const slow = setTimeout(() => notify('연결이 늦어지고 있어요. 잠시만 기다려 주세요.', true), 1800)
  const buttons = [...box.querySelectorAll('button:not([disabled]),textarea,input')].filter((el) => !el.disabled)
  button?.setAttribute('aria-busy', 'true')
  buttons.forEach((el) => { el.disabled = true })
  try {
    await fn()
    if (message.textContent.startsWith('연결이 늦어')) notify('')
  } catch (error) {
    notify('')
    failure(error)
  } finally {
    clearTimeout(slow)
    buttons.forEach((el) => { el.disabled = false })
    button?.removeAttribute('aria-busy')
    changing = false
  }
}

function question(index, animate = true) {
  clearTimeout(automatic)
  const tally = $('.mt-tally')
  if (!tally || !state?.pair) return
  turn = index
  for (const tab of box.querySelectorAll('[data-question]'))
    tab.setAttribute('aria-pressed', String(Number(tab.dataset.question) === turn))
  $('[data-asked]').textContent = state.pair.questions[index].text
  tally.innerHTML = filmStrip(state.pair, index)
  if (animate && !reduced()) {
    tally.getAnimations().forEach((a) => a.cancel())
    tally.animate([
      { transform: 'perspective(800px) rotateX(-73deg)', opacity: .2 },
      { transform: 'perspective(800px) rotateX(5deg)', opacity: 1, offset: .75 },
      { transform: 'none', opacity: 1 },
    ], { duration: 440, easing: 'cubic-bezier(.25,.65,.32,1)' })
  }
}

function hint(text) {
  return `<p class="mt-hint">${text}</p><p data-error role="alert" hidden></p>`
}

function field(caption, placeholder) {
  return `<label class="mt-label" for="mt-note">${caption}</label>
    <textarea name="note" id="mt-note" maxlength="72" rows="3" required aria-describedby="mt-count" placeholder="${h(placeholder)}"></textarea>
    <div class="mt-count" id="mt-count"><span>이름이나 연락처는 적지 마세요.</span><span><b>0</b> / 72</span></div>`
}

function compose() {
  const { pair, week } = state
  draftKey ||= issueKey()
  replace(`<form id="mt-compose" class="mt-stage" data-state="compose">
    <div class="mt-lead">
      <button class="mt-return" data-mail="back" type="button">${icon('back', 17)} 두 편 다시 보기</button>
      <h1>왜 지금 이 영화를 <br>권하고 싶나요?</h1>
      <p>요즘 그 친구를 보며 든 생각을 적어 보세요.</p>
    </div>
    <div class="mt-rack">
      <div class="mt-card mt-editor">
        <div class="mt-cap"><b>영화 편지</b><span>THE ONE &nbsp; / &nbsp; ${writtenOn()}</span></div>
        <div class="mt-form">
          <fieldset><legend>친구에게 권할 한 편</legend>
            ${pair.movies.map((m, i) => `<label class="mt-pick"><input type="radio" name="film" value="${i}" ${i === turn ? 'checked' : ''}><span><small>${h(ask(pair.questions[i]))} · 24번 중 ${pair.questions[i].counts[i]}번</small>${h(m.name)}</span>${icon('check')}</label>`).join('')}
          </fieldset>
          ${field('친구에게 한마디', '요즘 잠을 잘 못 잔다고 했잖아. 이거 보는 동안은 좀 쉬었으면 해서.')}
        </div>
        <div class="mt-foot"><span>한 사람에게 보내는 편지</span>${letter}</div>
      </div>
    </div>
    <div class="mt-actions">
      <button class="mt-main" type="submit">${letter} 편지 링크 만들기</button>
      ${hint('링크를 아는 사람은 14일 동안 읽을 수 있어요. 링크를 만든 뒤 직접 친구에게 보내세요.')}
    </div></form>${record(pair, week, state.stats)}`)
  if (draft) {
    $('#mt-compose').elements.film.value = draft.choice
    restoreLine(draft.note)
  }
}

function restoreLine(text) {
  $('#mt-note').value = text
  $('#mt-count b').textContent = text.length
}

function normalized(form) {
  const area = form.elements.note
  const line = area.value.normalize('NFC').trim().replace(/\s+/gu, ' ')
  if (!/[\p{L}\p{N}]/u.test(line)) {
    failure(new Error('친구에게 하고 싶은 말을 한 줄 적어 주세요.'))
    area.focus()
    return
  }
  return line
}

function expiry(ms) {
  return new Intl.DateTimeFormat('ko-KR', {
    timeZone: 'Asia/Seoul', month: 'long', day: 'numeric', hour: 'numeric', minute: '2-digit',
  }).format(new Date(ms))
}

function menu(actions) {
  return `<nav class="mt-menu">${actions.map(([action, title, symbol]) =>
    `<button type="button" data-mail="${action}">${icon(symbol, 17)} ${title}</button>`).join('')}</nav>`
}

function reading(mail, storage, focus = true) {
  clearTimeout(poll)
  current = mail
  const owner = mail.role === 'sender'
  const recipient = mail.role === 'recipient'
  const waiting = owner && !mail.answered
  const canReply = !owner && !mail.answered
  const heading = owner ? waiting ? '편지가 다 됐어요.' : '친구가 답장을 <br>보냈어요.' :
    recipient ? '답장을 보냈어요.' : '영화 편지가 <br>도착했어요.'
  const guidance = waiting ? '친구 한 명에게 보내세요. 답장이 오면 편지함에서 볼 수 있어요.' :
    canReply ? '친구가 고른 한 편에 답장을 남겨 보세요.' :
    mail.reply ? '주고받은 두 문장을 사진으로 간직해 보세요.' : '이 편지엔 이미 답장이 왔어요. 두 사람만 답장을 볼 수 있어요.'
  const share = typeof navigator.share === 'function'
  const tools = waiting ? [
    ['save', '사진 저장', 'download'],
  ] : []
  const action = waiting ? `<button type="button" class="mt-main" data-mail="${share ? 'share' : 'copy'}">
      ${icon(share ? 'share' : 'copy', 20)} ${share ? '친구에게 보내기' : '보낼 링크 복사'}</button>${menu(tools)}` :
    canReply ? `<button class="mt-main" type="button" data-mail="answer">${pen} 답장 쓰기</button>` :
    mail.reply ? `<button class="mt-main" type="button" data-mail="save">${icon('download')} 두 사람의 편지 저장</button>` : ''
  const access = !storage && (owner || recipient) ? '브라우저 저장이 꺼져 있어요. 이 화면을 나가면 편지함에서 다시 열 수 없어요.' :
    storage === 'sessionStorage' ? '이 탭을 닫기 전까지만 편지함에서 확인할 수 있어요.' : ''
  replace(`<div class="mt-stage" data-state="letter">
    <div class="mt-lead"><h1>${heading}</h1><p>${guidance}</p></div>
    <div class="mt-rack">${letterBody(mail)}</div>
    <div class="mt-actions">
      ${action}
      ${!waiting ? `<a href="/ticket" class="mt-text">나도 영화 편지 쓰기 ${icon('arrow', 17)}</a>` : ''}
      ${access ? `<p class="mt-warning">${access}</p>` : ''}
      ${hint(`${expiry(mail.expires)}까지 열 수 있어요.${waiting ? ' 이 링크에 답장할 수 있는 사람은 한 명이에요.' : ''}`)}
      ${owner || recipient ? `<details class="mt-manage"><summary>${owner ? '링크와 편지 관리' : '답장 관리'}</summary>
        ${waiting ? menu([...(share ? [['copy', '링크 복사', 'copy']] : []), ['check', '답장 확인', 'reset']]) : ''}
        <button type="button" class="mt-remove" data-mail="${owner ? 'close' : 'retract'}">${owner ? '편지 삭제' : '답장 취소'}</button>
      </details>` : ''}
    </div>
  </div>${record(mail.pair, mail.week)}`, focus)
  if (waiting) poll = setTimeout(() => update(false), 15000)
}

function answer() {
  draftKey ||= issueKey()
  replace(`<form id="mt-answer" class="mt-stage" data-state="reply">
    <div class="mt-lead">
      <button type="button" data-mail="reread" class="mt-return">${icon('back', 17)} 편지로 돌아가기</button>
      <h1>친구에게 답장을 <br>남겨 주세요.</h1>
    </div>
    <div class="mt-rack"><div class="mt-card mt-editor">
      <div class="mt-cap"><b>답장</b><span>THE ONE &nbsp; / &nbsp; ${writtenOn(current.expires)}</span></div>
      <div class="mt-form">
        <h2>${h(current.pair.movies[current.choice].name)}</h2>
        <blockquote>${h(current.note)}</blockquote>
        ${field('내 답장', '그 말 들으니까 보고 싶어졌어. 우리 같이 볼까?')}
      </div>
      <div class="mt-foot"><span>영화 편지</span>${letter}</div>
    </div></div>
    <div class="mt-actions"><button class="mt-main" type="submit">${letter} 답장 보내기</button>
      ${hint('답장은 한 명만 보낼 수 있어요. 보낸 친구와 나만 각자 쓰던 브라우저에서 읽을 수 있어요.')}</div>
  </form>`)
  if (responseDraft) restoreLine(responseDraft)
  $('#mt-note').focus()
}

function gone(id) {
  clearTimeout(poll)
  forget(id)
  replace(`<div class="mt-empty">${letter}<h1>편지를 열 수 없어요.</h1><p>14일이 지났거나 보낸 사람이 지웠어요.</p>
    <a class="mt-main" href="/ticket">새 영화 편지 쓰기 ${icon('arrow', 17)}</a></div>`)
}

async function update(manual) {
  clearTimeout(poll)
  if (!current || current.role !== 'sender' || current.answered) return
  if (!manual && (dialog.open || changing || document.hidden || $('.mt-manage')?.open)) {
    poll = setTimeout(() => update(false), 15000)
    return
  }
  const id = current.id
  const key = memory.get(id)?.key
  try {
    const mail = await request(endpoint(id), null, key)
    if (mail.answered && !current.answered) {
      reading(mail, remember(mail, key), false)
      notify('답장이 도착했어요.')
      return
    }
    if (manual) notify('아직 답장이 오지 않았어요.')
  } catch (error) {
    if (error.status === 404) return gone(id)
    if (manual) failure(error)
  }
  poll = setTimeout(() => update(false), 15000)
}

function saveResult(mail, key) {
  const saved = remember(mail, key)
  // Never include a browser capability, the text, or a film choice in a URL.
  if (mail.role === 'sender') history.pushState(null, '', route(mail.id))
  reading(mail, saved)
  draftKey = draft = responseDraft = null
}

async function inbox() {
  const entries = getEntries()
  const rows = []
  for (const entry of entries) {
    try {
      const result = await request(endpoint(entry.id), null, entry.key)
      if (entry.role !== result.role) {
        forget(entry.id)
        continue
      }
      const status = result.role === 'recipient' ? '답장 보냄' : result.answered ? entry.seen ? '답장 도착' : '새 답장' : '답장 기다리는 중'
      rows.push({ ...entry, status, fresh: status === '새 답장' })
    } catch (error) {
      if (error.status === 404) forget(entry.id)
      else rows.push({ ...entry, status: '연결 오류 · 다시 열기' })
    }
  }
  replace(`<div class="mt-list">
    <h1>내 영화 편지함</h1>
    <p>이 브라우저에서 쓰거나 답장한 편지예요.<br>편지를 만든 날부터 14일 동안 열 수 있어요.</p>
    ${rows.length ? `<ul>${rows.map((r) => `<li>
      <a href="${route(r.id)}"><span><small>${r.role === 'sender' ? '보낸 편지' : '받은 편지'}</small><b>${h(r.title)}</b></span>
        <strong class="${r.fresh ? 'mt-new' : ''}">${r.status}</strong>${icon('right', 18)}</a></li>`).join('')}</ul>` :
      `<div class="mt-empty-list">${letter}<h2>아직 주고받은 편지가 없어요.</h2><p>친구에게 권하고 싶은 영화가 있나요?</p></div>`}
    <a class="mt-main" href="/ticket">${pen} 새 영화 편지 쓰기</a>
  </div>`, false)
}

async function pendingCount() {
  let count = 0
  for (const { id, key } of getEntries().filter((e) => e.role === 'sender' && !e.seen)) {
    try {
      if ((await request(endpoint(id), null, key)).answered) count++
    } catch (error) {
      if (error.status === 404) forget(id)
    }
  }
  const output = $('[data-unread]')
  output.textContent = String(count)
  output.setAttribute('aria-label', '새 답장 ' + count + '개')
  output.hidden = count === 0
}

function popup(title, body) {
  dialog.innerHTML = `<div><button class="mt-x" type="button" aria-label="닫기" data-mail="dismiss">${icon('close')}</button>
    <h2 id="mt-dialog-title">${title}</h2>${body}</div>`
  dialog.showModal()
}

const mailUrl = () => location.origin + route(current.id)
async function copy() {
  const url = mailUrl()
  try {
    await navigator.clipboard.writeText(url)
    notify('링크를 복사했어요. 친구에게 붙여 넣어 보내세요.')
  } catch {
    popup('편지 링크', `<p>주소를 길게 누르거나 선택해서 복사하세요.</p><input aria-label="편지 링크" value="${h(url)}" readonly>`)
    dialog.querySelector('input').select()
  }
}

async function click(trigger) {
  const action = trigger.dataset.mail
  if (action === 'hide-source') {
    const source = $('#sources')
    source.open = false
    source.querySelector('summary').focus()
  }
  if (action === 'dismiss') dialog.close()
  if (action === 'write') compose()
  if (action === 'back') {
    draft = { choice: $('#mt-compose').elements.film.value, note: $('#mt-note').value }
    replace(front)
    question(turn, false)
  }
  if (action === 'answer') answer()
  if (action === 'reread') {
    responseDraft = $('#mt-note').value
    reading(current)
  }
  if (action === 'check') await busy(trigger, () => update(true))
  if (action === 'share') {
    try {
      await navigator.share({ title: 'THE ONE 영화 편지', text: '너한테 권하고 싶은 영화가 있어서, 한 줄 적었어.', url: mailUrl() })
    } catch (error) {
      if (error.name !== 'AbortError') await copy()
    }
  }
  if (action === 'copy') await copy()
  if (action === 'save') await busy(trigger, async () => {
    const { mailImage } = await import('./ticket-image.js')
    const image = await mailImage(current, current.answered ? '' : mailUrl())
    popup('편지 사진 저장', `<img src="${image}" alt="영화 편지 사진">
      <p>${current.answered ? '답장까지 담긴 사진이에요. 두 사람만 간직해 주세요.' : 'QR 코드를 찍으면 편지를 열 수 있어요. 친구 한 명에게만 보내세요.'}</p>
      <a class="mt-main" download="THE-ONE-영화편지.png" href="${image}">${icon('download')} 사진 내려받기</a>`)
  })
  if (action === 'close' || action === 'retract') {
    const remove = action === 'close'
    popup(remove ? '편지를 지울까요?' : '답장을 취소할까요?', `<p>${remove ? '답장도 함께 지워지고 링크가 닫혀요. 다시 열 수 없어요.' : '친구에게 보낸 답장이 지워져요. 링크를 가진 사람이 다시 답장할 수 있어요.'}</p>
      <button class="mt-main" type="button" data-mail="confirm" data-action="${action}">${remove ? '편지 삭제' : '답장 취소'}</button>
      <button class="mt-text" type="button" data-mail="dismiss">그대로 두기</button>`)
  }
  if (action === 'confirm') {
    dialog.close()
    await busy(trigger, async () => {
      const { id } = current
      const result = await request(endpoint(id), { action: trigger.dataset.action }, memory.get(id)?.key)
      forget(id)
      if (result.closed) location.replace('/ticket/mail')
      else {
        reading(result)
        notify('답장을 취소했어요.')
      }
    })
  }
  if (action === 'retry') location.reload()
}

function submit(event) {
  event.preventDefault()
  const form = event.target
  const text = normalized(form)
  if (!text) return
  const choice = Number(form.elements.film?.value)
  busy(event.submitter, async () => {
    try {
      const result = form.id === 'mt-compose'
        ? await request('/api/ticket', {
          week: state.week, pair: state.pair.id, movie: state.pair.movies[choice].slug, choice, note: text,
        }, draftKey)
        : await request(endpoint(current.id), { action: 'reply', reply: text }, draftKey)
      saveResult(result, draftKey)
    } catch (error) {
      if (error.reason === 'answered') {
        reading(await request(endpoint(current.id)))
        notify('이미 답장이 도착한 편지예요.')
      } else if (error.status === 404 && current) gone(current.id)
      else throw error
    }
  })
}

async function start() {
  if (state?.pair) {
    if (!reduced() && location.pathname === '/ticket' && !location.hash) {
      const stop = () => clearTimeout(automatic)
      automatic = setTimeout(() => {
        if (!document.hidden && document.activeElement === document.body) question(1)
      }, 2800)
      for (const event of ['pointerdown', 'focusin', 'keydown', 'scroll'])
        window.addEventListener(event, stop, { once: true, passive: true })
    }
    pendingCount()
    return
  }
  if (!state) return
  const delayed = setTimeout(() => notify('연결이 늦어지고 있어요. 잠시만 기다려 주세요.', true), 1800)
  try {
    if (state.id) {
      getEntries()
      const key = memory.get(state.id)?.key
      const mail = await request(endpoint(state.id), null, key)
      const saved = mail.role !== 'guest' ? remember(mail, key) : null
      reading(mail, saved, false)
    } else await inbox()
  } catch (error) {
    if (error.status === 404 && state.id) return gone(state.id)
    replace(`<div class="mt-empty"><h1>편지를 불러오지 못했어요.</h1><p>${h(error.message)}</p>
      <button class="mt-main" type="button" data-mail="retry">다시 열기</button></div>`)
  } finally {
    clearTimeout(delayed)
    notify('')
  }
}

document.addEventListener('click', (event) => {
  const tab = event.target.closest('[data-question]')
  if (tab) question(Number(tab.dataset.question))
  const trigger = event.target.closest('[data-mail]')
  if (trigger) click(trigger).catch(failure)
})
dialog.addEventListener('click', (event) => { if (event.target === dialog) dialog.close() })
box.addEventListener('input', (event) => {
  if (event.target.id === 'mt-note') {
    $('#mt-count b').textContent = event.target.value.length
    $('[data-error]').hidden = true
  }
})
box.addEventListener('submit', submit)
window.addEventListener('popstate', () => {
  if (location.pathname !== (current ? route(current.id) : entryPath)) location.reload()
})
const entryPath = location.pathname
window.addEventListener('pageshow', (event) => {
  if (event.persisted && (current || location.pathname === '/ticket/mail')) location.reload()
  else if (event.persisted) pendingCount()
})
window.addEventListener('storage', (event) => {
  if (event.key?.startsWith(prefix) && !event.newValue) {
    const id = event.key.slice(prefix.length)
    if (id !== current?.id) memory.delete(id)
    if (state?.pair) pendingCount()
  }
})
document.addEventListener('visibilitychange', () => {
  if (!document.hidden && current?.role === 'sender' && !current.answered) update(false)
})
start()
