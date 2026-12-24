import { currentWeek, getPass, passUrl, savedGames, openInvite } from './pass.js'
import { games, byGame, stampBonuses, zones } from './games.js'
import { kstDay, shortNumber } from './data.js'
import { readPartyCode } from './party.js'
import { h } from './common.js'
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
const tiles = [...document.querySelectorAll('[data-tile]')]
const filters = [...document.querySelectorAll('a[data-filter]')]
const tabs = [...document.querySelectorAll('[data-tab]')]
const notes = [
  '', '정답 없이 고르면 내 취향이 드러나요.', '스나이퍼에서 힌트를 쓰면 오답 두 장을 표시해 줘요.',
  '지뢰밭은 무료 연습부터 시작할 수 있어요.',
  'NC는 구매·환전할 수 없는 게임 포인트예요. 50 NC 미만이면 하루 한 번 300 NC를 받아요.',
  '하루 세 팩은 무료예요. 카드가 없어도 대여 덱으로 배틀할 수 있어요.',
  '각자 휴대폰으로 방 링크를 열어요. 라이어와 텔레파시는 혼자 연습할 수도 있어요.',
  '혼자서 약 1분 안에 한 판을 마칠 수 있어요.',
]
// Keep former game titles searchable for returning players.
const aliases = {
  quiz: 'CODE 24 판독기 심테 성격 진단 유형 심리테스트 밸런스게임',
  universe: '6개의 평행우주 나들이 여행',
  fingerprint: '최애 심테 친구 비교',
  bingo: '내 인생 경험 빙고 영화 추억',
  sniper: '데일리 사격 친구 도전',
  updown: '업 앤 다운 하이 로우 크다 작다 연승',
  profiler: '범인 AI 프로파일러 탐정 형사',
  chosung: '심해 초성 타임어택 초성퀴즈 한글',
  mines: '클론 지뢰밭 지뢰찾기',
  bridge: '취향의 징검다리 공통점',
  alchemy: '차집합 연금술 빼기',
  roulette: '랜덤 데이 룰렛 랜덤 돌림판 뽑기',
  toto: '역배당 토토 가짜 거짓',
  auction: '블라인드 경매 입찰',
  futures: '다음 주 예측 거래소 상승 하락',
  arbitrage: '취향 차익 스캐너 보관함 찜',
  gacha: '역전 UR 카드 뽑기 가챠 도감',
  battle: 'TCG 전투',
  poker: '통계 포커 족보',
  fandom: '덕질 팬',
  liar: '역 튜링 라이어 마피아 단톡방 투표 추리',
  telepathy: '커플 둘이서 궁합',
  pitch: '친구 영업 방어전 변호사 단톡방',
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
}
function saveFilters(push = false) {
  const url = new URL('/', location.href)
  if (isOn(quick)) url.searchParams.set('quick', '1')
  if (zone) url.searchParams.set('zone', String(zone))
  if (isOn(saved)) url.searchParams.set('saved', '1')
  // Keep search text and unfinished filters out of copied URLs.
  url.hash = 'games'
  const state = { search: search.value, unplayed: isOn(toggle) }
  history[push ? 'pushState' : 'replaceState'](state, '', url)
  filter()
}

function navState() {
  const current = library.getBoundingClientRect().top > innerHeight * 0.37 ? 'home' : zone === 6 ? 'party' : 'games'
  for (const link of tabs) {
    if (link.dataset.tab === current) link.setAttribute('aria-current', 'location')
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
    const short = game.people === '1인' && game.seconds <= 60 && !['updown', 'futures'].includes(game.slug)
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
  for (const shelf of document.querySelectorAll('[data-shelf]')) {
    shelf.hidden = !shelf.querySelector('[data-tile]:not([hidden])')
    shelf.querySelector('.shelf-title').hidden = narrowed
  }
  $('#no-games').hidden = count > 0
  undoSaved.hidden = !!count || !isOn(saved) || !undoSaved.dataset.restore || bookmarks.has(undoSaved.dataset.restore)
  $('#undo-quick').hidden = !!count || !longer || !undoSaved.hidden
  $('#empty-games').textContent = !bookmarks.size && isOn(saved)
    ? '저장한 게임이 없어요. 표지의 책갈피를 누르면 여기에 모여요.'
    : longer ? `‘1분 이내’ 필터를 끄면 게임 ${longer}개를 볼 수 있어요.`
    : isOn(toggle) && stamped.length === games.length ? '24개 게임의 도장을 모두 모았어요!' : '조건에 맞는 게임이 없어요.'
  $('#game-count').textContent = count
  $('#zone-note').textContent = notes[zone || (isOn(quick) ? 7 : 0)]
  $('#zone-note').hidden = !zone && !isOn(quick)
  $('#friend-guide').hidden = zone !== 6
  for (const link of filters) {
    if (Number(link.dataset.filter) === zone && (zone || !isOn(quick))) link.setAttribute('aria-current', 'true')
    else link.removeAttribute('aria-current')
  }
  navState()
}
function clearFilters() {
  search.value = ''
  hints.hidden = true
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
    const changed = zone !== next || (!next && isOn(quick))
    zone = next
    if (!zone) set(quick, false)
    saveFilters(changed)
  })
}
for (const link of tabs) {
  link.addEventListener('click', (event) => {
    if (event.metaKey || event.shiftKey || event.ctrlKey || event.altKey) return
    event.preventDefault()
    clearFilters()
    if (link.dataset.tab === 'home') {
      if (location.search || location.hash) history.pushState(null, '', '/')
      filter()
      window.scrollTo(0, 0)
      return
    }
    zone = link.dataset.tab === 'party' ? 6 : 0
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
new IntersectionObserver(navState, { rootMargin: '0px 0px -63% 0px' }).observe(library)
search.addEventListener('focus', () => { hints.hidden = !!search.value })
search.addEventListener('click', () => { hints.hidden = !!search.value })
search.addEventListener('input', () => {
  hints.hidden = !!search.value
  saveFilters()
})
const searchBox = search.closest('.game-search')
// WebKit can blur the field before dispatching the suggestion's click.
// Keep native touch events intact and dismiss only on interaction outside.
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
    const code = readPartyCode(form.elements.invite.value)
    if (!code) throw new Error('게임방 코드는 영문과 숫자 아홉 자리예요. 약속 코드는 아래에서 입력해 주세요.')
    await openInvite(code)
  } catch (e) {
    feedback.textContent = e.message
    feedback.hidden = false
    form.elements.invite.select()
  } finally { button.disabled = false }
})
function resume(pass) {
  const links = []
  const jump = (url, name) => links.push(`<a href="${h(url)}">${h(name)} ${icon('right', 14)}</a>`)
  const room = pass.party?.find((room) => room.expires > Date.now() && !room.practice)
  const today = kstDay()
  const daily = pass.market?.daily
  const remaining = 3 - (daily?.day === today ? daily.opened : 0)
  $('[data-today-packs]').textContent = remaining ? `오늘 ${remaining}팩 무료` : '내일 다시 3팩'
  if (pass.today?.day === today && pass.today.games.includes('sniper')) {
    $('[data-special="sniper"]').textContent = '완료 · 내 기록과 연습'
  }
  const settlement = pass.market?.settlement
  if (settlement?.unread && settlement.week === currentWeek)
    jump('/arcade/futures?history=1', '예측 정산 ' + settlement.payout.toLocaleString('ko-KR') + ' NC')
  if (room) jump(`/arcade/${room.game}/${room.code}`, byGame.get(room.game).name + ' 방으로')
  if (pass.code && links.length < 2) jump(passUrl(pass.code), '내 코드 다시 보기')
  const recent = byGame.get(pass.recent.find((slug) => slug !== 'quiz' && slug !== room?.game))
  if (recent && links.length < 2) jump(recent.href, '최근 · ' + recent.name)
  const next = stampBonuses.find(([n]) => n > pass.stamps.length)
  if (pass.stamps.length && next && links.length < 2)
    links.push(`<button type="button" data-open-pass aria-haspopup="dialog">다음 배지까지 ${next[0] - pass.stamps.length}개 ${icon('right', 14)}</button>`)
  if (links.length) $('#resume-play').innerHTML = links.join('')
  filter()
}

readFilters()
filter()
document.addEventListener('theone:pass', ({ detail }) => resume(detail))
if (getPass()) resume(getPass())
