import { savedProgrammes, forgetEverywhere } from './reel-library.js'
import { playFestival } from './reel-player.js'
import { firstFriday, ticketCode } from './reel-model.js'
import { escapeHtml as h, source, ext } from './text.js'
import { programme } from './reel-programme.js'
import { cut } from './reel-engine.js'
import { entryView, promptFor, resultView, inspect } from './reel-view.js'

const known = (key) => typeof key === 'string' && Object.hasOwn(programme, key)
const storage = 'the-one.reel.1'
const data = document.getElementById('reel-data')
const lobby = ['#games', '#find-game', '#friend-guide', '#evidence', '#arcade', '#film-quiz']
if (location.pathname === '/' && lobby.includes(location.hash)) {
  location.replace('/arcade' + location.search + location.hash)
} else if (location.pathname === '/' && location.hash === '#light-up') {
  location.replace('/duo/start#light-up')
} else if (data) {
  const issue = JSON.parse(data.textContent)
  if (/^#(fri|cut)=/.test(location.hash)) history.scrollRestoration = 'manual'
  // Switching between a shared single film and a festival can be a fragment-only navigation.
  window.addEventListener('hashchange', (event) => {
    if ([event.oldURL, event.newURL].some((url) => /^#(fri|reel|cut)=/.test(new URL(url).hash))) location.reload()
  })
  if (location.hash.startsWith('#cut=')) {
    import('./reel-trailer.js').then(({ receive }) => receive(issue)).catch(() => {
      document.getElementById('stage').innerHTML = '<p class="delayed">예고편을 불러오지 못했어요. <a href="">다시 시도</a> · <a href="/">직접 만들기</a></p>'
    })
  } else if (location.hash.startsWith('#fri=') ||
    (document.querySelector('[data-festival]') && !location.hash.startsWith('#reel='))) {
    playFestival(issue, getBook(), storage)
  } else mount(issue)
}

function getBook() {
  try {
    const { seen, last } = JSON.parse(localStorage.getItem(storage)) || {}
    if (Array.isArray(seen)) return { seen: new Set(seen.filter(known)), last: last || {} }
  } catch { /* Reading still works in private mode. */ }
  return { seen: new Set(), last: {} }
}

function mount(issue) {
  const stage = document.getElementById('stage')
  const live = document.getElementById('live')
  const saved = document.getElementById('saved')
  const drawer = document.getElementById('drawer')
  const start = issue.rows[issue.start].titles
  const book = getBook()
  const applicable = (key) => known(key) && Object.hasOwn(issue.films, key) && issue.films[key].eligible
  const active = () => new Set([...book.seen].filter(applicable))
  const previous = book.last[issue.path]
  let current = active()
  let undo = []
  let shared = false
  let reading = false
  let writable = true
  let copiedUrl = ''
  const refreshCount = () => {
    saved.hidden = false
    saved.setAttribute('aria-label', book.seen.size ? '내 기록, 본 영화 ' + book.seen.size + '편' : '내 기록, 본 영화와 저장한 상영표')
    const count = saved.querySelector('span')
    count.textContent = String(book.seen.size)
    count.hidden = !book.seen.size
  }
  const store = () => {
    refreshCount()
    try {
      localStorage.setItem(storage, JSON.stringify({ seen: [...book.seen], last: book.last }))
    } catch {
      writable = false
      live.textContent = '저장 공간을 쓸 수 없어 이 탭에서만 기억해요.'
    }
  }
  const saveCurrent = () => {
    for (const key of start) book.seen.delete(key)
    for (const key of current) book.seen.add(key)
    const film = cut(issue, current).single[0]?.left[0]
    book.last[issue.path] = { week: issue.week, film }
    store()
  }
  const announce = () => {
    document.getElementById('headline').focus({ preventScroll: true })
    window.scrollTo(0, 0)
  }

  function prompt() {
    const { caption, hint, reset, n } = promptFor(issue, current)
    for (const b of stage.querySelectorAll('[data-key]')) b.setAttribute('aria-pressed', current.has(b.dataset.key))
    stage.querySelector('#reveal span').textContent = caption
    stage.querySelector('.minor').textContent = reset
    stage.querySelector('#hint').textContent = hint
    live.textContent = n + '편 선택. ' + caption
  }

  function welcome() {
    const message = stage.querySelector('#returning')
    if (!message) return
    if (!current.size) {
      message.innerHTML = savedProgrammes()
      return
    }
    const pick = cut(issue, current).single[0]
    const last = previous && known(previous.film) && previous.week < issue.week ? previous : null
    if (last && pick) {
      message.innerHTML = `<strong>${h(issue.week)} 새 기록</strong> ${last.film === pick.left[0]
        ? '이번에도 〈' + h(programme[last.film].title) + '〉가 남았어요.'
        : '지난번 〈' + h(programme[last.film].title) + '〉에 이어 다른 한 편이 남았어요.'}
        <button data-act="resume">이번 주 결과 보기</button>`
    } else {
      message.innerHTML = `이 기기에서 본 영화 ${current.size}편을 기억하고 있어요.
        ${pick ? '<button data-act="resume">이어서 고르기</button>' : '<button data-act="drawer">기록 수정</button>'}`
    }
    message.insertAdjacentHTML('beforeend', savedProgrammes())
  }

  function enter() {
    undo = []
    shared = reading = false
    if (stage.hasAttribute('data-festival')) {
      location.replace(issue.path)
      return
    }
    stage.innerHTML = entryView(issue, current)
    welcome()
    announce()
  }

  function result() {
    if (!shared) saveCurrent()
    stage.innerHTML = resultView(issue, current, { undo: !!undo.length, shared })
    reading = true
    announce()
  }

  function showBook() {
    drawer.innerHTML = `<div class="dialog-head"><h2 id="drawer-title">본 영화 ${book.seen.size}편</h2>
      <button data-act="close">닫기</button></div>
      <p>${writable
        ? '결과를 볼 때 본 영화만 이 기기에 저장해요. 다음 주에 오면 새 답변에서도 이 영화들을 지워 드려요.'
        : '저장 공간을 쓸 수 없어 지금 연 탭에서만 기억해요.'}</p>
      ${savedProgrammes()}
      ${book.seen.size || savedProgrammes() ? `<ul>${[...book.seen].reverse().map((key) =>
        `<li><a href="${source('e', key)}" ${ext}>${h(programme[key].title)}</a>
        <button data-forget="${h(key)}" aria-label="${h(programme[key].title)} 기록 삭제">삭제</button></li>`).join('')}</ul>
        <button class="clear-book" data-act="reset">모든 관람 기록과 상영표 지우기</button>` :
        '<button class="primary" data-act="close">영화 고르기</button>'}`
    if (!drawer.open) drawer.showModal()
  }

  function share() {
    const selected = [...current].filter(applicable)
    // Fragments stay on the recipient's device. Exclude saved films from other questions.
    const url = new URL(issue.path, location.origin)
    url.searchParams.set('week', issue.week)
    url.hash = 'reel=' + encodeURIComponent(selected.join(','))
    copiedUrl = url.href
    drawer.innerHTML = `<div class="dialog-head"><h2 id="drawer-title">이 결과 공유하기</h2>
      <button data-act="close">닫기</button></div>
      <p>링크를 열면 아래 영화를 지운 결과와 그날의 답변이 보여요.</p>
      <p>${selected.map((key) => '〈' + h(programme[key].title) + '〉').join(' ')}</p>
      <button class="primary" data-act="copy">${navigator.share ? '공유하기' : '링크 복사'}</button>
      <p role="status" id="copy-state"></p>`
    drawer.showModal()
  }

  async function copy() {
    const status = drawer.querySelector('#copy-state')
    try {
      if (navigator.share) {
        await navigator.share({ title: '남은 한 편 · THE ONE', text: '이 영화들을 지우면 딱 한 편이 남아.', url: copiedUrl })
        drawer.close()
      } else {
        await navigator.clipboard.writeText(copiedUrl)
        status.textContent = '링크를 복사했어요.'
      }
    } catch (error) {
      if (error.name === 'AbortError') return
      status.innerHTML = '<label>주소를 직접 복사해 주세요.<input readonly></label>'
      status.querySelector('input').value = copiedUrl
      status.querySelector('input').select()
    }
  }

  function step(key) {
    if (!applicable(key) || current.has(key)) return
    undo.push(new Set(current))
    current.add(key)
    result()
  }

  function back() {
    if (shared) {
      history.replaceState(null, '', location.pathname + location.search)
      current = active()
    } else if (undo.length) {
      const prior = undo.pop()
      for (const key of current) if (!prior.has(key)) book.seen.delete(key)
      current = prior
      return result()
    }
    enter()
  }

  stage.addEventListener('click', (event) => {
    const b = event.target.closest('button, [data-act]')
    if (!b) return
    const { key, act, seat, seen } = b.dataset
    if (seat != null) {
      const container = b.closest('.ledger')
      const { cuts, pick } = cut(issue, reading ? current : new Set(start))
      for (const btn of container.querySelectorAll('[data-seat]')) btn.setAttribute('aria-pressed', btn === b)
      container.querySelector('.inspect').innerHTML = inspect(issue, cuts[Number(seat)], pick.id)
    } else if (key && start.includes(key)) {
      if (current.has(key)) current.delete(key)
      else current.add(key)
      stage.querySelector('#returning').replaceChildren()
      prompt()
    } else if (act === 'reveal') {
      event.preventDefault()
      if (!start.some((slug) => current.has(slug))) for (const key of start) current.add(key)
      result()
    } else if (act === 'none') {
      if (start.some((slug) => current.has(slug))) {
        for (const key of start) current.delete(key)
        stage.querySelector('#returning').replaceChildren()
        prompt()
      } else {
        current.clear()
        result()
      }
    } else if (act === 'resume') result()
    else if (act === 'drawer') showBook()
    else if (act === 'back') back()
    else if (act === 'festival') location.assign(ticketCode(issue, [...current], firstFriday()))
    else if (act === 'share') share()
    else if (act === 'seen') step(cut(issue, current).single[0]?.left[0])
    else if (seen) step(seen)
  })

  saved.addEventListener('click', showBook)
  drawer.addEventListener('click', (event) => {
    const b = event.target.closest('button')
    if (!b) return
    const { act, forget } = b.dataset
    if (act === 'close') drawer.close()
    if (act === 'copy') copy()
    if (act === 'reset') {
      b.textContent = '정말 모두 지울까요?'
      b.dataset.act = 'confirm'
      return
    }
    if (act === 'confirm' || forget) {
      if (forget) book.seen.delete(forget)
      else book.seen.clear()
      try { forgetEverywhere(forget) } catch { writable = false }
      book.last = {}
      store()
      if (!shared) {
        current = active()
        enter()
      }
      if (book.seen.size) showBook()
      else drawer.close()
    }
  })

  refreshCount()
  if (location.hash.startsWith('#reel=')) {
    const request = new URLSearchParams(location.hash.slice(1)).get('reel')
    const keys = new Set(request?.split(','))
    if (new URLSearchParams(location.search).get('week') === issue.week &&
      keys.size && [...keys].every(applicable) && cut(issue, keys).single.length) {
      current = keys
      shared = true
      result()
      return
    }
    const status = document.createElement('aside')
    status.className = 'delayed'
    status.setAttribute('role', 'status')
    status.textContent = '이 링크의 결과를 찾지 못했어요. 아래 목록에서 다시 골라 보세요.'
    stage.before(status)
    if (stage.hasAttribute('data-festival')) return location.replace(issue.path)
  }
  if (current.size) prompt()
  welcome()
}
