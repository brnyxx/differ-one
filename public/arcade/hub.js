import { currentWeek, getPass, passUrl, savedGames, openInvite } from './pass.js'
import { games, byGame, gamePicks, quickRound, stampBonuses, zones } from './games.js'
import { kstDay, shortNumber } from './data.js'
import { invitationId } from '../invite.js'
import { cover, coverImage, portrait } from './art.js'
import { examples } from './guide.js'
import { h, quizDraft } from './common.js'
import { normalize, initial } from './search.js'
import { icon } from '../art.js'

const $ = (selector) => document.querySelector(selector)
const library = $('#games')
const search = $('#find-game')
const toggle = $('#unplayed')
const saved = $('#saved-filter')
const quick = $('[data-filter="7"]')
const undoSaved = $('#undo-saved')
const hints = $('#game-hints')
const searchToggle = $('.toggle-search')
const searchBox = $('#library-search')
function showSearch(open) {
  searchToggle.setAttribute('aria-expanded', String(open))
  searchBox.classList.toggle('expanded', open)
  if (open) {
    search.focus({ preventScroll: true })
    if (library.getBoundingClientRect().top < 0) library.scrollIntoView()
  }
  else hints.hidden = true
}
searchToggle.addEventListener('click', () => {
  if (searchToggle.getAttribute('aria-expanded') === 'true') {
    search.value = ''
    saveFilters()
    showSearch(false)
  } else showSearch(true)
})
const tiles = [...document.querySelectorAll('[data-tile]')]
const filters = [...document.querySelectorAll('a[data-filter]')]
const tabs = [...document.querySelectorAll('[data-tab], [data-nav]')]
const sectionOf = (link) => link.dataset.tab || link.dataset.nav

// Native lazy loading can fetch the entire catalog before filters take
// effect. Only hydrate posters approaching the viewport, in their final size.
const posters = new IntersectionObserver((entries, observer) => {
  for (const { target, isIntersecting } of entries) {
    if (!isIntersecting) continue
    observer.unobserve(target)
    target.innerHTML = coverImage(byGame.get(target.dataset.cover), false, true)
    delete target.dataset.cover
  }
}, { rootMargin: '520px 0px' })
for (const poster of document.querySelectorAll('[data-cover]')) posters.observe(poster)

const nextScore = $('[data-next-score]')
if (nextScore) {
  const examples = [...document.querySelectorAll('[data-score-example]')]
  let index = 0
  nextScore.hidden = false
  nextScore.addEventListener('click', () => {
    examples[index].hidden = true
    index = (index + 1) % examples.length
    examples[index].hidden = false
  })
}

const measure = $('#evidence')
const compare = $('#measure-dialog')
const topics = $('.sample-choices')
if (topics && topics.childElementCount > 1) {
  topics.hidden = false
  topics.addEventListener('click', (event) => {
    const selected = event.target.closest('button')
    if (!selected) return
    for (const button of topics.children) {
      button.setAttribute('aria-pressed', String(button === selected))
      document.getElementById(button.getAttribute('aria-controls')).hidden = button !== selected
    }
  })
}
if (typeof compare.showModal === 'function') {
  for (const link of document.querySelectorAll('.measure-link')) {
    link.setAttribute('aria-haspopup', 'dialog')
    link.setAttribute('aria-controls', compare.id)
    link.addEventListener('click', (event) => {
      if (event.metaKey || event.ctrlKey || event.altKey || event.shiftKey) return
      event.preventDefault()
      const panel = compare.querySelector('.du-modal-box')
      panel.append(measure)
      compare.showModal()
      panel.querySelector('[data-close-measure]').focus({ preventScroll: true })
      panel.scrollTop = 0
    })
  }
  compare.addEventListener('click', (event) => {
    if (event.target === compare || event.target.closest('[data-close-measure], .primary')) compare.close()
  })
  compare.addEventListener('close', () => $('#measure-slot').append(measure))
  window.addEventListener('pagehide', () => compare.close())
}

const picker = $('#game-picker')
if (picker && typeof picker.showModal === 'function') {
  const modes = [...picker.querySelectorAll('[data-mode]')]
  const trigger = $('[data-picker]')
  const recommendation = $('#recommendation')
  const start = $('#picker-start')
  const seen = new Set()
  let lastGame
  let mode = 'minute'
  function draw() {
    const pass = getPass()
    const choices = gamePicks(mode, pass, kstDay())
    if (choices.every((g) => seen.has(g.slug))) seen.clear()
    const available = choices.filter((g) => !seen.has(g.slug))
    const fresh = available.filter((g) => g.slug !== lastGame)
    const batch = fresh.length ? fresh : available
    const untried = batch.filter((g) => !pass?.stamps.includes(g.slug))
    const pool = untried.length ? untried : batch
    const game = pool[Math.floor(Math.random() * pool.length)]
    const soloCards = game.slug === 'fingerprint' && mode === 'minute'
    const [question, answer] = soloCards
      ? ['좋아하는 영화, 가고 싶은 곳, 해 보고 싶은 게임이 있나요?', '이름이나 초성으로 검색해서 세 장을 고르세요. 순서는 상관없어요.']
      : examples[game.slug]
    seen.add(game.slug)
    lastGame = game.slug
    const forTwo = mode === 'duo' && game.slug === 'fingerprint'
    const tip = forTwo ? '세 장을 고른 뒤 링크를 보내세요. 친구도 같은 열두 장을 보고 골라요.' : game.tip
    const price = game.slug === 'gacha' ? '무료 팩 남음' : game.price
    const details = forTwo ? '2인 · 링크로 비교' : game.people + ' · ' + game.time
    recommendation.innerHTML = `<div class="picker-match">
      ${cover(game, true)}
      <div><p>${details} · ${price}</p><h3>${game.name}</h3></div>
      </div><p>${tip}</p>
      <div class="picker-example"><b>예를 들면</b><p>${h(question)}</p><p>${h(answer)}</p></div>`
    start.href = game.href
    start.setAttribute('aria-label', game.name + ' 시작하기')
    start.innerHTML = (game.slug === 'escape' ? '주말에 할 일 찾기' : '시작하기') + icon('arrow', 18)
    for (const option of modes) option.setAttribute('aria-pressed', String(option.dataset.mode === mode))
  }
  trigger.hidden = false
  trigger.addEventListener('click', () => {
    draw()
    picker.showModal()
    picker.querySelector('[aria-pressed="true"]').focus({ preventScroll: true })
  })
  for (const button of modes) button.addEventListener('click', () => {
    if (mode === button.dataset.mode) return
    mode = button.dataset.mode
    seen.clear()
    draw()
  })
  $('[data-redraw]').addEventListener('click', draw)
  picker.addEventListener('click', (event) => {
    if (event.target === picker || event.target.closest('[data-picker-close], #picker-start')) picker.close()
  })
  window.addEventListener('pagehide', () => picker.close())
}
const opening = $('.hero-question')
if (opening) {
  const result = $('.first-result')
  const title = $('#first-title')
  const options = [...opening.querySelectorAll('[data-first]')]
  const chart = [...result.querySelectorAll('[data-answer]')]
  const again = $('[data-change-pick]')
  const resume = $('.quiz-resume')
  const completed = $('.hero-return')
  const total = Number(resume.dataset.total)
  let restart = false
  function showDraft() {
    const picks = quizDraft(currentWeek, total)
    const code = getPass()?.code
    const showResult = !picks && !restart && result.hidden && code?.week === currentWeek
    if (!picks && !showResult && resume.hidden && completed.hidden) return
    resume.hidden = !picks
    completed.hidden = !showResult
    opening.hidden = !!picks || showResult
    result.hidden = true
    if (picks) {
      resume.querySelector('[data-progress]').textContent = picks.length + ' / ' + total
      resume.querySelector('progress').value = picks.length
      resume.querySelector('p').textContent = `${picks.length}개 골랐어요. ${total - picks.length}개만 더 고르면 끝이에요.`
    }
    if (showResult && completed.dataset.report !== passUrl(code)) {
      completed.dataset.report = passUrl(code)
      completed.innerHTML = `<div class="return-copy">
        <span class="quiz-start">이번 주 내 취향 캐릭터 <b>${shortNumber(code.number)} / 24</b></span>
        <h2>${h(code.name)}</h2>
        <p>친구와 몇 개나 똑같이 골랐을까요?</p>
        </div>${portrait(code.number, 220)}
        <div class="first-actions"><a class="du-btn du-btn-primary" href="${h(passUrl(code))}">내 결과 보기 ${icon('arrow', 17)}</a>
        <button type="button" data-replay-quiz>다시 해 보기</button></div>`
    }
  }
  function startOver() {
    restart = true
    resume.hidden = true
    completed.hidden = true
    opening.hidden = false
    options[0].focus({ preventScroll: true })
  }
  // Choosing to look at question one is reversible. Keep the draft until
  // the player actually follows a new answer into the test.
  $('[data-start-over]').addEventListener('click', startOver)
  completed.addEventListener('click', (e) => { if (e.target.closest('[data-replay-quiz]')) startOver() })
  document.addEventListener('theone:pass', () => { if (!restart) showDraft() })
  showDraft()
  window.addEventListener('pageshow', (event) => {
    if (event.persisted) {
      restart = false
      if (getPass()?.code?.week === currentWeek) result.hidden = true
      showDraft()
    }
  })
  let picked = 0
  options.forEach((link, index) => link.addEventListener('click', (event) => {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return
    event.preventDefault()
    picked = index
    const row = chart[index]
    for (const item of chart) item.classList.toggle('mine', row === item)
    const name = row.querySelector('span').textContent.split(' · ')[0]
    const meter = row.querySelector('meter')
    title.textContent = `${name}, ${meter.max}번 중 ${meter.value}번 추천!`
    $('[data-continue]').href = link.href
    opening.hidden = true
    result.hidden = false
    title.focus({ preventScroll: true })
  }))
  again.addEventListener('click', () => {
    result.querySelector('.first-models')?.removeAttribute('open')
    result.hidden = true
    opening.hidden = false
    options[picked].focus({ preventScroll: true })
  })
}

const notes = [
  '', '정답은 없어요. 마음에 드는 쪽을 고르세요.', 'AI가 추천한 답을 찾아보세요. 초성만 보고 맞히는 퀴즈도 있어요.',
  '‘지뢰 피하기’는 무료로 연습할 수 있어요.',
  'NC는 게임에서만 쓰는 포인트예요. 50 NC보다 적게 남으면 하루에 한 번 300 NC를 받을 수 있어요.',
  '하루에 세 팩까지 무료로 열 수 있어요. 모은 카드가 없어도 카드를 빌려 대결할 수 있어요.',
  '친구에게 방 링크를 보내세요. ‘친구와 같은 카드 고르기’는 혼자서도 연습할 수 있어요.',
  '혼자서 1분 안에 할 수 있는 게임이에요.',
]
// Keep former game titles searchable for returning players.
const aliases = {
  quiz: '내 취향 코드 테스트 CODE 24 판독기 심테 성격 진단 유형 심리테스트 밸런스게임',
  universe: '나와 통하는 AI 6개의 평행우주 나들이 여행',
  fingerprint: '세 장의 취향 지문 최애 심테 친구 비교',
  bingo: '내 인생 경험 빙고 영화 추억',
  sniper: '1/24 스나이퍼 데일리 사격 친구 도전',
  updown: '업 앤 다운 하이 로우 크다 작다 연승',
  profiler: '이 답을 고른 AI는? 범인 AI 프로파일러 탐정 형사',
  chosung: '심해 초성 타임어택 초성퀴즈 한글',
  mines: '아홉 칸 지뢰밭 클론 지뢰밭 지뢰찾기',
  bridge: '두 질문의 징검다리 취향의 징검다리 공통점',
  alchemy: '차집합 연금술 빼기',
  roulette: '하루 코스 룰렛 랜덤 데이 룰렛 랜덤 돌림판 뽑기',
  toto: '진짜 추천을 찾아라 역배당 토토 가짜 거짓',
  auction: '블라인드 경매 입찰',
  futures: '다음 주 예측 거래소 상승 하락',
  arbitrage: '숨은 추천 모으기 취향 차익 스캐너 보관함 찜',
  gacha: '역전 UR 카드 뽑기 가챠 도감',
  battle: '1/24 카드 배틀 TCG 전투',
  poker: '추천 숫자 포커 통계 포커 족보',
  fandom: '내 최애 성적표 덕질 팬',
  liar: 'AI 라이어 찾기 역 튜링 라이어 마피아 단톡방 투표 추리',
  telepathy: '소울메이트 텔레파시 커플 둘이서 궁합',
  pitch: '친구 설득 대결 친구 영업 방어전 변호사 단톡방',
  escape: '클론 대피 내비 친구 주말 모임 데이트 두 주',
}
const text = games.map((g) => {
  const names = [g.name, aliases[g.slug]].join(' ')
  return [names, initial(names), shortNumber(g.id), g.tip, g.people, g.price, zones[g.zone], g.slug]
    .map(normalize).join(' ')
})
const isOn = (button) => button.getAttribute('aria-pressed') === 'true'
const set = (button, on) => button.setAttribute('aria-pressed', String(on))
let zone = 0
function readFilters() {
  const params = new URL(location.href).searchParams
  const id = params.get('zone')
  zone = /^[1-6]$/.test(id) ? Number(id) : 0
  set(quick, params.get('quick') === '1')
  set(saved, params.get('saved') === '1')
  set(toggle, history.state?.unplayed === true)
  search.value = history.state?.search || ''
  const expanded = !!search.value || location.hash === '#find-game'
  searchBox.classList.toggle('expanded', expanded)
  searchToggle.setAttribute('aria-expanded', String(expanded))
}
function saveFilters(push = false) {
  const wasScrolled = library.getBoundingClientRect().top < -1
  const url = new URL('/arcade', location.href)
  if (isOn(quick)) url.searchParams.set('quick', '1')
  if (zone) url.searchParams.set('zone', String(zone))
  if (isOn(saved)) url.searchParams.set('saved', '1')
  // Keep search text and unfinished filters out of copied URLs.
  url.hash = 'games'
  const state = { search: search.value, unplayed: isOn(toggle) }
  history[push ? 'pushState' : 'replaceState'](state, '', url)
  filter()
  if (wasScrolled) library.scrollIntoView()
}

$('.search-jump').addEventListener('click', (event) => {
  if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return
  event.preventDefault()
  if (zone || isOn(quick) || isOn(toggle) || isOn(saved)) {
    clearFilters()
    saveFilters(true)
  }
  showSearch(true)
  library.scrollIntoView()
})
for (const join of document.querySelectorAll('[data-join]')) join.addEventListener('click', (event) => {
  if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return
  event.preventDefault()
  clearFilters()
  zone = 6
  saveFilters(true)
  $('#invite-code').focus({ preventScroll: true })
  library.scrollIntoView()
})

function navState() {
  const top = library.getBoundingClientRect().top
  const current = top > innerHeight * 0.37 ? 'home' : zone === 6 ? 'party' : 'games'
  for (const link of tabs) {
    if (sectionOf(link) === current) link.setAttribute('aria-current', 'location')
    else link.removeAttribute('aria-current')
  }
}
function filter() {
  const query = normalize(search.value)
  const stamped = getPass()?.stamps || []
  const bookmarks = savedGames()
  let count = 0, longer = 0
  for (const tile of tiles) {
    const game = byGame.get(tile.dataset.tile)
    const short = quickRound(game)
    const excluded = (zone && zone !== game.zone + 1) ||
      (isOn(toggle) && stamped.includes(game.slug)) || (isOn(saved) && !bookmarks.has(game.slug)) ||
      !text[game.id - 1].includes(query)
    if (!excluded && isOn(quick) && !short) longer++
    tile.hidden = excluded || (isOn(quick) && !short)
    if (!tile.hidden) count++
  }
  // A narrowed list flows as a single grid, with no gaps where games were hidden.
  const narrowed = !!(query || zone || isOn(quick) || isOn(toggle) || isOn(saved))
  $('#games-list').classList.toggle('filtered', narrowed)
  $('#games-list').classList.toggle('party-list', zone === 6 && count === 4)
  for (const shelf of document.querySelectorAll('[data-shelf]')) {
    shelf.hidden = !shelf.querySelector('[data-tile]:not([hidden])')
    shelf.querySelector('.shelf-title').hidden = narrowed
  }
  $('#no-games').hidden = count > 0
  undoSaved.hidden = !!count || !isOn(saved) || !undoSaved.dataset.restore || bookmarks.has(undoSaved.dataset.restore)
  $('#undo-quick').hidden = !!count || !longer || !undoSaved.hidden
  $('#empty-games').textContent = !bookmarks.size && isOn(saved)
    ? '아직 저장한 게임이 없어요. 게임 옆의 책갈피를 눌러 보세요.'
    : longer ? `‘1분 이내’를 해제하면 게임 ${longer}개를 볼 수 있어요.`
    : isOn(toggle) && stamped.length === games.length ? '도장 24개를 다 모았어요!' : '조건에 맞는 게임이 없어요.'
  $('#game-count').textContent = count
  $('#zone-note').textContent = notes[zone || (isOn(quick) ? 7 : 0)]
  $('#zone-note').hidden = zone === 6 || (!zone && !isOn(quick))
  $('#friend-guide').hidden = zone !== 6
  for (const link of filters) {
    link.classList.toggle('du-tab-active', Number(link.dataset.filter) === zone)
    if (Number(link.dataset.filter) === zone) link.setAttribute('aria-current', 'true')
    else link.removeAttribute('aria-current')
  }
  navState()
}
function clearFilters() {
  search.value = ''
  showSearch(false)
  set(quick, false)
  set(toggle, false)
  set(saved, false)
  zone = 0
}
for (const link of filters) {
  link.addEventListener('click', (event) => {
    if (event.metaKey || event.shiftKey || event.ctrlKey || event.altKey) return
    event.preventDefault()
    const next = Number(link.dataset.filter)
    const changed = zone !== next
    zone = next
    saveFilters(changed)
  })
}
for (const link of tabs) {
  link.addEventListener('click', (event) => {
    if (event.metaKey || event.shiftKey || event.ctrlKey || event.altKey) return
    event.preventDefault()
    clearFilters()
    if (sectionOf(link) === 'home') {
      if (location.search || location.hash) history.pushState(null, '', '/arcade')
      filter()
      window.scrollTo(0, 0)
      return
    }
    zone = sectionOf(link) === 'party' ? 6 : 0
    saveFilters(true)
    library.scrollIntoView()
    navState()
  })
}
window.addEventListener('popstate', () => { readFilters(); filter() })
document.addEventListener('theone:saved', ({ detail }) => {
  undoSaved.dataset.restore = isOn(saved) ? detail.removed : ''
  filter()
  if (undoSaved.hidden) delete undoSaved.dataset.restore
})
const head = $('.library-head')
new IntersectionObserver(navState, { rootMargin: '0px 0px -63% 0px' }).observe(library)
new IntersectionObserver(([entry]) => {
  head.classList.toggle('pinned', !entry.isIntersecting && entry.boundingClientRect.bottom <= 0)
}, { threshold: 0 }).observe($('.lobby-links'))
search.addEventListener('focus', () => { hints.hidden = !!search.value })
search.addEventListener('click', () => { hints.hidden = !!search.value })
search.addEventListener('input', () => {
  hints.hidden = !!search.value
  saveFilters()
})
// Suggestions float below the field so dismissal cannot move another
// target under the finger, even when WebKit sends no click on plain text.
function dismissSearch(event) {
  if (!hints.hidden && !searchBox.contains(event.target)) hints.hidden = true
}
document.addEventListener('pointerdown', dismissSearch, true)
document.addEventListener('focusin', dismissSearch)
searchBox.addEventListener('keydown', (event) => {
  if (event.key === 'Escape' && !hints.hidden) {
    search.focus()
    hints.hidden = true
  }
})
hints.addEventListener('click', (event) => {
  const word = event.target.closest('[data-hint]')?.dataset.hint
  if (!word) return
  search.value = word
  hints.hidden = true
  saveFilters()
  search.blur()
  const first = $('[data-tile]:not([hidden]) > a') || $('#show-all')
  first.focus({ preventScroll: true })
})
search.addEventListener('keydown', (e) => {
  if (e.key === 'Enter' && !e.isComposing && $('#game-count').textContent === '1')
    $('[data-tile]:not([hidden]) > a').click()
})
for (const control of [toggle, saved, quick]) {
  control.addEventListener('click', () => {
    set(control, !isOn(control))
    saveFilters(control === quick)
  })
}
$('#undo-quick').addEventListener('click', () => {
  set(quick, false)
  saveFilters()
  quick.focus()
})
$('#show-all').addEventListener('click', () => {
  clearFilters()
  saveFilters()
  filters[0].focus()
})
$('#join-game').addEventListener('submit', async (event) => {
  event.preventDefault()
  const form = event.currentTarget
  const button = form.querySelector('button')
  const feedback = $('#invite-error')
  if (button.disabled) return
  button.disabled = true
  feedback.hidden = true
  try {
    const code = invitationId(form.elements.invite.value)
    if (!code) throw new Error('9자리 코드를 확인하거나 초대 링크를 그대로 붙여 넣어 주세요.')
    await openInvite(code, true)
  } catch (e) {
    feedback.textContent = e.message
    feedback.hidden = false
    form.elements.invite.select()
  } finally { button.disabled = false }
})
function resume(pass) {
  const links = []
  const jump = (url, name, note, mark) => links.push(`<a href="${h(url)}">${icon(mark, 19)}
    <b>${h(name)}${note ? `<span>${h(note)}</span>` : ''}</b>${icon('right', 16)}</a>`)
  const room = pass.party?.find((room) => room.expires > Date.now() && !room.practice)
  const today = kstDay()
  const daily = pass.market?.daily
  const remaining = 3 - (daily?.day === today ? daily.opened : 0)
  $('[data-today-packs]').textContent = remaining ? `오늘 ${remaining}팩 무료` : '내일 3팩 무료'
  $('[data-special="sniper"]').textContent = pass.solo?.sniperDay === today ? '오늘 결과' : '매일 3문제'
  const settlement = pass.market?.settlement
  if (room) jump(`/arcade/${room.game}/${room.code}`, byGame.get(room.game).name, room.status, 'users')
  if (settlement?.unread && settlement.week === currentWeek)
    jump('/arcade/futures?history=1', '예측 결과 확인', settlement.payout.toLocaleString('ko-KR') + ' NC 정산', 'calendar')
  if (pass.code && pass.code.week !== currentWeek && links.length < 2)
    jump(passUrl(pass.code), '지난 취향 테스트', pass.code.name, 'pass')
  const recent = byGame.get(pass.recent.find((slug) => slug !== 'quiz' && slug !== room?.game))
  if (recent && links.length < 2) jump(recent.href, recent.name, '최근에 한 게임', 'clock')
  const next = stampBonuses.find(([n]) => n > pass.stamps.length)
  if (pass.stamps.length && next && links.length < 2)
    links.push(`<button type="button" data-open-pass aria-haspopup="dialog">${icon('pass', 19)}<b>내 도장 ${pass.stamps.length} / 24<span>다음 배지까지 ${next[0] - pass.stamps.length}개</span></b> ${icon('right', 16)}</button>`)
  const nav = $('#resume-play')
  nav.hidden = !links.length
  nav.innerHTML = links.join('')
  filter()
}

readFilters()
filter()
if (location.hash === '#find-game') {
  showSearch(true)
  library.scrollIntoView()
}
if (location.hash === '#friend-guide' && zone === 6) library.scrollIntoView()
document.addEventListener('theone:pass', ({ detail }) => resume(detail))
if (getPass()) resume(getPass())
