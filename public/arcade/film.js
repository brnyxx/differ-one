import { icon } from '../art.js'
import { h } from './common.js'
import { kstDay } from './data.js'
import { clueRows, filmQuestion, filmSource, openReplies, recordDetail, replyPlan, replyTable, resultRows, roundTicket } from './film-view.js'
import { request } from './pass.js'
import { normalize, searchForms } from './search.js'

const $ = (query) => document.querySelector(query)
const film = JSON.parse($('#film-data')?.textContent || 'null')
const message = $('.fq-message')
const route = (id) => '/film/share/' + id
const prefix = 'theone:film:1:'
const token = () => Array.from(crypto.getRandomValues(new Uint8Array(16)),
  (byte) => byte.toString(16).padStart(2, '0')).join('')
const valid = (key) => typeof key === 'string' && /^[\w-]{32}$/.test(key)

if (location.pathname === '/arcade' && location.hash === '#light-up') location.replace('/duo/start#light-up')

function read(name) {
  for (const kind of ['localStorage', 'sessionStorage']) {
    try {
      const value = JSON.parse(window[kind].getItem(prefix + name))
      if (value) return value
    } catch {}
  }
}

function write(name, value) {
  for (const kind of ['localStorage', 'sessionStorage']) {
    try {
      if (value) {
        window[kind].setItem(prefix + name, JSON.stringify(value))
        return kind
      }
      window[kind].removeItem(prefix + name)
    } catch {}
  }
}

function mine() {
  const saved = read('mine')
  return Array.isArray(saved) ? saved.filter((r) => r?.expires > Date.now() && /^[a-z0-9]{12}$/.test(r.id) &&
    valid(read(r.id)?.key) && typeof r.name === 'string') : []
}

function recent() {
  const nav = $('.fq-recent')
  if (!nav) return
  const list = mine().filter((r) => r.id !== film?.id).slice(0, 4)
  nav.hidden = !list.length
  nav.innerHTML = `<strong>내가 낸 문제</strong>${list.map((r) =>
    `<a href="${route(r.id)}">${h(r.name)} <span>결과 보기</span> ${icon('right', 14)}</a>`).join('')}`
  for (const [i, status] of nav.querySelectorAll('a span').entries()) {
    const { id } = list[i]
    request('/api/film/' + id, null, read(id)?.key).then(({ owner, counts, inbox }) => {
      if (!owner || !counts) return
      const total = counts.reduce((sum, n) => sum + n, 0)
      const left = inbox?.filter((link) => link !== film?.id && !read(link)?.answered).length
      status.parentElement.classList.toggle('fq-unread', !!left)
      status.textContent = left ? '· 답장 ' + left + '개 풀기' : total ? '· 응답 ' + total + '개' : '· 응답 대기 중'
    }).catch((error) => {
      status.textContent = error.status === 404 ? '· 종료됨' : '· 응답 확인 실패'
    })
  }
}
recent()
addEventListener('pageshow', (event) => { if (event.persisted) recent() })

function explain(error, output = message) {
  output.textContent = error.message
  if (error.status === 404 || error.reason === 'week_changed') {
    output.insertAdjacentHTML('beforeend', ' <a href="/film">새 퀴즈 만들기</a>')
  }
}

async function pending(button, fn, output = message) {
  if (button.disabled) return
  button.disabled = true
  output.textContent = ''
  const timer = setTimeout(() => { output.textContent = '응답을 기다리고 있어요. 연결이 느리면 조금 더 걸릴 수 있어요.' }, 1500)
  try {
    await fn()
    output.textContent = ''
  } catch (error) {
    explain(error, output)
  } finally {
    button.disabled = false
    clearTimeout(timer)
  }
}

function index(maker) {
  const input = maker.querySelector('input')
  const select = maker.querySelector('select')
  const more = $('[data-more-films]')
  const empty = $('[data-no-films]')
  const rows = Array.from(maker.querySelectorAll('[data-film-title]'), (li) => ({
    li, forms: searchForms(li.querySelector('b').textContent, li.dataset.filmTitle),
    genres: JSON.parse(li.dataset.genre), href: li.querySelector('a').getAttribute('href'),
    label: li.querySelector('span').textContent,
  }))
  let limit = 12
  function filter(reset = true) {
    if (reset) limit = 12
    const query = normalize(input.value)
    let matched = 0
    for (const { li, genres, forms, href, label } of rows) {
      const relevant = (!select.value || Object.hasOwn(genres, select.value)) &&
        (!query || forms.some((name) => name.includes(query)))
      li.hidden = !relevant || ++matched > limit
      if (!li.hidden) {
        const variant = genres[select.value]
        li.querySelector('a').href = href + (variant ? '&v=' + variant : '')
        li.querySelector('span').textContent = select.value ? select.selectedOptions[0].textContent : label
        li.querySelector('a:last-child').hidden = !!variant
      }
    }
    more.hidden = limit >= matched
    empty.hidden = matched > 0
    maker.querySelector('h2').textContent = '영화 ' + matched + '편'
  }
  input.addEventListener('input', filter)
  select.addEventListener('change', filter)
  more.addEventListener('click', () => {
    const next = rows.findLastIndex(({ li }) => !li.hidden) + 1
    limit += 24
    filter(false)
    rows.slice(next).find(({ li }) => !li.hidden)?.li.querySelector('a').focus({ preventScroll: true })
  })
  empty.querySelector('button').addEventListener('click', () => {
    input.value = select.value = ''
    filter()
    input.focus()
  })
  addEventListener('pageshow', () => filter(false))
}

// Public pages are cached. Only the browser can generate a stable request
// ID for the exact answer being previewed. The invitation always has its own key.
async function createLink(face, requestId, { variant = 0, next, parentId, key = '', ordered, hostPick, deliver } = {}) {
  if (!write('mine', mine())) throw new Error('퀴즈 링크를 보관하려면 이 사이트의 브라우저 저장 공간을 허용해 주세요.')
  const quiz = await request('/api/film', {
    week: face.week, title: face.anchor.slug, variant, requestId, ordered, hostPick, deliver,
    question: face.slug, choices: face.choices.map((m) => m.slug),
    ...(next ? { parentId, reply: { target: face.choices[next.answer.correct].slug, anchor: next.anchor.slug } } : {}),
  }, key)
  if (!write(quiz.id, { key: quiz.key, expires: quiz.expires })) {
    throw new Error('결과를 저장할 공간이 부족해요. 공간을 비우고 다시 눌러 주세요.')
  }
  const name = (next?.anchor || face.anchor).name
  write('mine', [{ id: quiz.id, name, expires: quiz.expires }, ...mine().filter((r) => r.id !== quiz.id)])
  location.assign(route(quiz.id))
}

function make(button, hostPick) {
  const requestId = film.requestId || token()
  button.addEventListener('click', () => pending(button, () => createLink(film.face, requestId, {
    variant: film.variant, ...(Number.isInteger(hostPick) ? { ordered: true, hostPick } : {}),
  })))
}

function studio(container) {
  const { face, original, turns } = JSON.parse($('#film-studio-data').textContent)
  const choices = [...container.querySelectorAll('[data-right]')]
  const panels = [...container.querySelectorAll('[data-show]')]
  const button = container.querySelector('[data-invite-set]')
  const warning = container.querySelector('.fq-message')
  let selected = original
  const ids = new Map()
  choices.forEach((el, i) => el.addEventListener('click', () => {
    if (button.disabled || i === selected) return
    choices[selected].setAttribute('aria-pressed', 'false')
    panels[selected].hidden = true
    el.setAttribute('aria-pressed', 'true')
    panels[i].hidden = false
    selected = i
    warning.textContent = ''
  }))
  button.addEventListener('click', () => pending(button, () => {
    if (!ids.has(selected)) ids.set(selected, token())
    return createLink(face, ids.get(selected), selected === original ? { ordered: true } : { next: turns[selected] })
  }, warning))
}

function previewReply(view, start, key, ids) {
  const { face } = film
  const deliver = view.counts && !view.owner ? true : undefined
  const replies = openReplies(view)
  const dialog = document.createElement('dialog')
  dialog.className = 'fq-remix'
  dialog.setAttribute('aria-labelledby', 'fq-remix-title')
  dialog.innerHTML = `<section>
    <header><h2 id="fq-remix-title">${deliver ? '친구에게 보낼 답장' : '친구에게 낼 새 문제'}</h2>
      <button type="button" data-cancel-reply autofocus>닫기 ${icon('close', 18)}</button></header>
    <p>보기는 그대로예요. 이번엔 어느 영화를 정답으로 할까요?</p>
    <div class="fq-set" role="group" aria-label="새 문제의 정답">
      ${replies.map((reply, i) => !reply ? '' : `<button type="button" data-target="${i}">
        <span aria-hidden="true">${'ABC'[i]}</span>${h(face.choices[i].name)}</button>`).join('')}
    </div>
    <div data-proof aria-live="polite" aria-atomic="true"></div>
    <button class="fq-cta" data-create-reply type="button">${deliver ? '이 문제로 답장 보내기' : '정답을 가린 초대 링크 만들기'} ${icon('join', 16)}</button>
    <p>${deliver ? '문제를 낸 친구가 더원에서 바로 풀 수 있어요.' :
      (view.counts ? '원래 문제에 받은 표는 그대로 남아요. ' : '') + '새 링크로 14일 동안 답을 받아요.'}</p>
    <p class="fq-message" role="status"></p>
    <div class="fq-cite">${filmSource(face)}</div>
  </section>`
  const cancel = dialog.querySelector('[data-cancel-reply]')
  const proof = dialog.querySelector('[data-proof]')
  const button = dialog.querySelector('[data-create-reply]')
  const warning = dialog.querySelector('.fq-message')
  const targets = [...dialog.querySelectorAll('[data-target]')]
  if (targets.length === 1) dialog.querySelector('section > p').textContent = '보기는 그대로, 이번에는 이 영화가 정답이에요.'
  let current = start
  function choose(index) {
    if (button.disabled) return
    current = index
    for (const el of targets) el.setAttribute('aria-pressed', String(+el.dataset.target === current))
    proof.innerHTML = replyTable(face, view.answer, replies[current])
    warning.textContent = ''
  }
  for (const el of targets) el.addEventListener('click', () => choose(+el.dataset.target))
  choose(current)
  cancel.addEventListener('click', () => dialog.close())
  dialog.addEventListener('cancel', (event) => { if (button.disabled) event.preventDefault() })
  dialog.addEventListener('close', () => dialog.remove(), { once: true })
  button.addEventListener('click', () => pending(button, async () => {
    if (!ids.has(current)) ids.set(current, token())
    cancel.disabled = true
    try {
      await createLink(face, ids.get(current), { next: replies[current], parentId: film.id, key: film.id ? key : '', deliver })
    } finally {
      cancel.disabled = false
    }
  }, warning))
  document.body.append(dialog)
  dialog.showModal()
}

// Reuse the same focusable action when a new vote changes the suggested film.
function offerReply(button, view) {
  const waiting = view.inbox?.some((link) => !read(link)?.answered)
  const plan = waiting ? null : replyPlan(film.face, view)
  button.hidden = !plan
  if (!plan) {
    delete button.dataset.index
    button.querySelector('b').textContent = button.querySelector('small').textContent = ''
    return
  }
  button.dataset.index = plan.index
  button.querySelector('b').textContent = plan.label
  button.querySelector('small').textContent = plan.note
}

function localAnswer() {
  const { face, day } = film
  const signature = [face.week, face.slug, face.anchor.slug, ...face.choices.map((c) => c.slug)].join('/')
  const rounds = () => {
    const stored = read('rounds')
    return (Array.isArray(stored) ? stored : []).filter((r) => r?.week === face.week && Number.isInteger(r.index) && face.choices[r.index])
  }
  return {
    index: rounds().find((r) => r.key === signature && (!day || day === r.played))?.index,
    save(index) {
      write('rounds', [{ week: face.week, key: signature, index, played: kstDay() }, ...rounds().filter((r) => r.key !== signature)].slice(0, 40))
      if (!day || day !== kstDay()) return
      const prev = read('streak')
      const days = Date.parse(day) - Date.parse(prev?.day)
      if (days !== 0) write('streak', { day, count: days === 86400000 && Number.isInteger(prev?.count) ? prev.count + 1 : 1 })
    },
  }
}

function shareTools() {
  return `<section class="fq-share"><div class="fq-share-bar">
    <button class="fq-cta" type="button" data-copy-film>${icon('join', 18)} <span><span class="fq-recipient">친구에게 보낼 </span>링크 복사</span></button>
    <button type="button" data-film-ticket aria-haspopup="dialog" aria-label="정답을 가린 QR 초대장 보기">${icon('qr', 18)} QR 초대장</button>
    ${navigator.share ? '<button type="button" data-share-film>공유</button>' : ''}</div>
    <output aria-live="polite"></output>
    <p>${new Date(film.expires).toLocaleString('ko-KR', {
      timeZone: 'Asia/Seoul', month: 'long', day: 'numeric', hour: 'numeric', minute: '2-digit',
    })}까지 이 링크로 참여할 수 있어요.</p>
  </section>`
}

function sharing() {
  const url = location.origin + route(film.id)
  const link = $('.fq-share output')
  const ticket = $('[data-film-ticket]')
  ticket.addEventListener('click', () => pending(ticket, async () => {
    if (Date.now() >= film.expires) throw new Error('참여 기간이 끝났어요. 다른 문제를 만들어 주세요.')
    const { showTicket } = await import('./film-ticket.js').catch(() => {
      throw new Error('초대장을 불러오지 못했어요. 링크를 복사하거나 잠시 뒤 다시 시도해 주세요.')
    })
    showTicket(film.face, url, film.expires)
  }))
  $('[data-copy-film]').addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(url)
      link.textContent = '링크를 복사했어요. 친구와의 대화창에 붙여 넣으세요.'
    } catch {
      link.innerHTML = `<label>주소를 선택해 복사하세요.<input readonly value="${h(url)}"></label>`
      link.querySelector('input').select()
    }
  })
  $('[data-share-film]')?.addEventListener('click', async () => {
    try {
      await navigator.share({ title: 'THE ONE 영화 퀴즈', text: filmQuestion(film.face.anchor), url })
    } catch (error) {
      if (error.name !== 'AbortError') link.textContent = '공유 창을 열 수 없어요. 링크를 복사해 주세요.'
    }
  })
}

// The sender sees only an anonymous inbox link. Do not include the next
// title or suggest which choice the other person used as the new answer.
function inbox(view) {
  const nav = $('[data-inbox]')
  if (!nav) return
  const links = view.inbox || []
  nav.hidden = !links.length
  const items = links.map((id, i) => ({ id, n: links.length - i, done: !!read(id)?.answered }))
  items.sort((a, b) => Number(a.done) - Number(b.done))
  const tag = items.map((t) => t.id + Number(t.done)).join()
  if (nav.dataset.list === tag) return
  nav.dataset.list = tag
  const link = ({ id, n, done }) => `<a href="${route(id)}">
    <span>${done ? '다시 보기' : '답장 풀기'}${items.length > 1 ? ' ' + n : ''}</span> ${icon('arrow', 17)}</a>`
  nav.innerHTML = !links.length ? '' : `<strong>${items[0].done ? '주고받은 문제' : '친구가 같은 보기로 새 문제를 보냈어요.'}</strong>
    ${link(items[0])}${items.length > 1 ? `<details><summary>다른 답장 ${items.length - 1}개</summary>${items.slice(1).map(link).join('')}</details>` : ''}`
}

function voteSummary(view) {
  const total = view.counts.reduce((sum, n) => sum + n, 0)
  if (!total) return view.trail?.length ? '답장을 보냈어요. 친구가 풀면 여기에 표시돼요.' :
    '아직 답이 없어요. 친구에게 링크를 보내 보세요.'
  const right = view.counts[view.answer.correct]
  const tally = `${total}명 중 ${right}명이 맞혔어요.`
  if (!Number.isInteger(view.hostPick)) return tally
  if (!view.owner) return total === 1 ? '첫 번째로 답했어요.' : tally
  const same = view.counts[view.hostPick]
  if (total > 1) return tally + ' 나와 같은 답 ' + same + '명'
  return (right ? '친구가 맞혔어요!' : '친구가 틀렸어요.') + (same ? ' 나와 같은 답이에요.' : ' 나와 다른 답이에요.')
}

function progress(view) {
  $('[data-film-total]').textContent = voteSummary(view)
  inbox(view)
  for (const [i, n] of view.counts.entries()) $('[data-votes="' + i + '"]').textContent = n + '표'
}

function dateNotice(day) {
  const notice = $('[data-film-day]')
  let timer
  function checkDay() {
    clearTimeout(timer)
    if (document.hidden) return
    const today = kstDay()
    notice.hidden = today <= day
    notice.href = '/arcade?day=' + today
    const midnight = Date.parse(today + 'T00:00:00+09:00') + 86400000
    timer = setTimeout(checkDay, Math.max(1000, midnight - Date.now() + 100))
  }
  document.addEventListener('visibilitychange', checkDay)
  addEventListener('pagehide', () => clearTimeout(timer))
  addEventListener('pageshow', checkDay)
  checkDay()
}

function play() {
  const { face, day, id, expires } = film
  const api = '/api/film/' + id
  const initialKey = id && read(id)?.key
  let key = valid(initialKey) ? initialKey : (id && token())
  const clueButton = $('[data-film-clue]')
  const choices = [...document.querySelectorAll('[data-film-pick]')]
  const panel = $('[data-fq-play]')
  const result = $('[data-fq-result]')
  const local = !id && localAnswer()
  const invite = local && !film.archived
  const hint = clueButton.lastChild.textContent
  if (day) dateNotice(day)
  let timer, clue = film.clue, busy = false
  const replyIds = new Map()

  function render(view, focus) {
    const { owner, pick, answer, counts } = view
    const nextTitle = film.continuation && face.choices[answer.correct].name
    const streak = day && read('streak')
    const again = day && streak?.day === day && streak.count > 1 ? '연속 ' + streak.count + '일째! ' : ''
    panel.hidden = true
    $('#film-clue').hidden = true
    if ($('.fq-next')) $('.fq-next').hidden = true
    result.hidden = false
    const bill = $('.fq-bill p')
    if (!bill.dataset.default) bill.dataset.default = bill.innerHTML
    if (owner) $('.fq-bill h1').textContent = view.trail?.length ? '내가 보낸 답장' : '내가 낸 영화 퀴즈'
    bill.textContent = filmQuestion(face.anchor)
    if (id && !owner && Number.isInteger(pick)) {
      write(id, { key, expires, answered: true })
      if (view.trail) recent()
    }
    const link = film.next ? `<a data-next-film href="${h(film.next)}">${nextTitle
      ? `<small>${nextTitle.length <= 8 ? '〈' + h(nextTitle) + '〉' : '정답 영화'}</small>이어 풀기 ${icon('arrow', 14)}`
      : '한 문제 더'}</a>` : '<a href="/arcade">오늘의 문제</a>'
    result.innerHTML = `${owner ? '<nav data-inbox aria-label="친구가 보낸 답장" aria-live="polite" hidden></nav>' + shareTools() : ''}
      ${counts ? '<div class="fq-line fq-total"><b data-film-total aria-live="polite"></b><button type="button" data-refresh-film>새로고침</button></div>' : ''}
      ${resultRows(face, answer, pick, counts, view.hostPick)}
      ${invite ? `<div class="fq-compare">
        <button type="button" class="fq-cta" data-invite-film aria-describedby="share-note">친구와 답 비교하기 ${icon('join', 16)}</button>
        <p id="share-note">친구가 링크에서 답을 고르면 내 선택도 보여요.</p>
      </div>` : ''}
      ${view.sent ? `<a class="fq-sent" href="${route(view.sent)}">내가 보낸 답장 보기 ${icon('arrow', 16)}</a>` : ''}
      <button class="fq-reply" type="button" data-reply-film aria-haspopup="dialog" hidden>
        <span><small></small><b></b></span>${icon('arrow', 20)}
      </button>
      ${roundTicket(face, view)}
      <div class="fq-again">
        ${local ? '<button type="button" data-replay-film>다시 풀기</button>' : '<a href="/film">다른 영화로 문제 내기</a>'}
        ${link}
      </div>
      ${day ? `<p class="fq-return">${again}밤 12시에 새 문제가 나와요.</p>` : ''}
      ${recordDetail(face, answer)}
      ${owner ? '<button class="fq-close" type="button" data-close-film>이 퀴즈 종료하기</button>' : ''}`
    const reply = result.querySelector('[data-reply-film]')
    offerReply(reply, view)
    reply.addEventListener('click', () => previewReply(view, Number(reply.dataset.index), key, replyIds))
    if (invite) make(result.querySelector('[data-invite-film]'), pick)
    const download = result.querySelector('[data-save-rounds]')
    download?.addEventListener('click', () => pending(download, async () => {
      const { saveRoundTicket } = await import('./film-ticket.js').catch(() => {
        throw new Error('이미지를 만들 수 없어요. 연결 상태를 확인하고 다시 눌러 주세요.')
      })
      await document.fonts.ready
      saveRoundTicket(face, view)
    }))
    if (local) result.querySelector('[data-replay-film]').addEventListener('click', () => {
      result.hidden = true
      result.replaceChildren()
      message.textContent = ''
      panel.hidden = false
      bill.innerHTML = bill.dataset.default
      $('.fq-next').hidden = false
      clueButton.setAttribute('aria-expanded', 'false')
      clueButton.lastChild.textContent = hint
      choices[0].focus({ preventScroll: true })
      panel.scrollIntoView({ block: 'nearest' })
    })
    if (focus) {
      result.querySelector('h2').focus({ preventScroll: true })
      const limit = innerHeight - ($('.mobile-nav')?.offsetHeight || 0) - 14
      const top = result.getBoundingClientRect().top - 76
      const action = invite ? result.querySelector('.fq-compare') : !reply.hidden ? reply : result.querySelector('.fq-tally')
      const bottom = action.getBoundingClientRect().bottom - limit
      // Keep both the verdict and the controls above the bottom navigation.
      const header = $('.arcade-bar')?.getBoundingClientRect().bottom || 0
      if (top < 0 || bottom > 0) scrollBy({ top: Math.min(top, Math.max(header, bottom)), behavior: 'instant' })
    }
    if (counts) {
      progress(view)
      const refresh = $('[data-refresh-film]')
      refresh.addEventListener('click', () => pending(refresh, () => update()))
    }
    if (owner) {
      sharing()
      $('[data-close-film]').addEventListener('click', (e) => {
        if (!confirm('이 링크를 닫고 모두의 답을 지울까요? 닫으면 되돌릴 수 없어요.')) return
        pending(e.currentTarget, async () => {
          await request(api, { action: 'close' }, key)
          write(id, null)
          write('mine', mine())
          location.replace('/film')
        })
      })
      poll()
    }
  }

  async function update() {
    const view = await request(api, null, key)
    if (view.counts) {
      progress(view)
      offerReply($('[data-reply-film]'), view)
    }
  }

  function poll() {
    clearTimeout(timer)
    if (document.hidden || !$('.fq-share') || Date.now() >= expires) return
    timer = setTimeout(async () => {
      try {
        await update()
        message.textContent = ''
      } catch (error) {
        explain(error)
        if (error.status === 404) return
      }
      poll()
    }, 15000)
  }
  document.addEventListener('visibilitychange', poll)
  addEventListener('pagehide', () => clearTimeout(timer))
  addEventListener('pageshow', (e) => {
    if (!e.persisted || !id || !valid(key)) return
    request(api, null, key).then((view) => {
      if (view.counts) render(view, false)
    }).catch((error) => explain(error))
  })

  clueButton.addEventListener('click', () => pending(clueButton, async () => {
    const box = $('#film-clue')
    if (box.hidden) {
      if (!clue) clue = (await request(api + '?clue=1', null, key)).clue
      box.innerHTML = clueRows(face, clue)
    }
    box.hidden = !box.hidden
    clueButton.setAttribute('aria-expanded', String(!box.hidden))
    clueButton.lastChild.textContent = box.hidden ? hint : ' 단서 접기'
  }))

  async function submit(index) {
    // Another tab may have voted since this question was opened. Use its key
    // and recover the first result, including after a dropped response.
    const saved = read(id)?.key
    if (valid(saved)) {
      key = saved
      const first = await request(api, null, key)
      if (first.counts) return first
    } else if (!write(id, { key, expires })) {
      throw new Error('참여 기록을 저장할 수 없어요. 사이트 데이터 저장을 허용한 뒤 다시 골라 주세요.')
    }
    try {
      return await request(api, { action: 'pick', index }, key)
    } catch (error) {
      if (error.status !== 409) throw error
      return request(api, null, key)
    }
  }

  for (const [index, button] of choices.entries()) button.addEventListener('click', () => {
    if (busy) return
    if (!id) {
      local.save(index)
      render({ answer: film.answer, replies: film.replies, pick: index }, true)
      return
    }
    pending(button, async () => {
      busy = true
      try {
        const view = await (navigator.locks ? navigator.locks.request(prefix + id, () => submit(index)) : submit(index))
        render(view, true)
        if (!view.owner && view.pick !== index) {
          result.querySelector('.fq-verdict').insertAdjacentHTML('beforebegin',
            '<p class="fq-reason" role="status">이 브라우저에서 이미 답했어요. 처음 고른 답을 보여 드릴게요.</p>')
        }
      } finally { busy = false }
    })
  })

  if (valid(initialKey)) {
    panel.hidden = true
    message.textContent = '이 브라우저에서 푼 기록을 찾고 있어요.'
    request(api, null, key).then((view) => {
      if (view.counts) render(view, false)
      else panel.hidden = false
      message.textContent = ''
    }).catch((error) => {
      explain(error)
      message.insertAdjacentHTML('beforeend', ' <a href="">다시 열기</a>')
    })
  } else if (Number.isInteger(local.index)) render({ answer: film.answer, replies: film.replies, pick: local.index }, false)
}

if ($('#film-studio')) studio($('#film-studio'))
if ($('.fq-maker')) index($('.fq-maker'))
if ($('[data-make-film]')) make($('[data-make-film]'))
if ($('[data-fq-play]')) play()
