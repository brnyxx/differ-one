import { currentWeek, getPass, passUrl } from './pass.js'
import { games, byGame, stampBonuses } from './games.js'
import { kstDay, shortNumber } from './data.js'
import { h } from './common.js'
import { icon } from '../art.js'

const $ = (selector) => document.querySelector(selector)
const search = $('#find-game')
const toggle = $('#unplayed')
const tiles = [...document.querySelectorAll('[data-tile]')]
const filters = [...document.querySelectorAll('[data-filter]')]
const notes = [
  '', '정답 없이 고르면 내 취향이 드러나요.', '첫 판이라면 스나이퍼의 조준 보조를 켜 보세요.',
  '지뢰밭은 무료 연습부터 시작할 수 있어요.',
  'NC는 오락실 안에서만 쓰는 점수예요. 구매·환전할 수 없고, 50 NC 미만이면 하루 한 번 300 NC를 받아요.',
  '하루 세 팩은 무료예요. 카드가 없어도 대여 덱으로 배틀할 수 있어요.',
  '방 링크를 보내면 가입 없이 참여해요. 친구를 기다리는 동안 혼자 연습할 수도 있어요.',
]
const aliases = {
  quiz: '심테 성격 진단 유형', universe: '나들이', fingerprint: '최애', liar: '마피아',
  gacha: '가챠 도감', battle: 'TCG', mines: '지뢰찾기', sniper: '데일리 사격',
  telepathy: '커플 둘이서', escape: '친구 주말 모임 데이트 두 주',
}
const normalize = (value) => value.toLowerCase().replace(/\s+/g, '')
const text = games.map((g) =>
  normalize([g.name, shortNumber(g.id), g.tip, g.people, g.price, aliases[g.slug], g.slug].join(' ')))
const getZone = () => {
  const value = new URL(location.href).searchParams.get('zone')
  return /^[1-6]$/.test(value) ? Number(value) : 0
}
let zone = getZone()
function filter() {
  const unplayed = toggle.getAttribute('aria-pressed') === 'true'
  const query = normalize(search.value)
  const stamped = getPass()?.stamps || []
  let count = 0
  tiles.forEach((tile, i) => {
    tile.hidden = (zone !== 0 && Number(tile.dataset.zone) !== zone) ||
      (unplayed && stamped.includes(tile.dataset.tile)) || !text[i].includes(query)
    if (!tile.hidden) count++
  })
  for (const shelf of document.querySelectorAll('[data-shelf]')) {
    shelf.hidden = !shelf.querySelector('[data-tile]:not([hidden])')
    $('.shelf-title', shelf).hidden = !!zone
  }
  $('#no-games').hidden = count > 0
  $('#game-count').textContent = count
  $('#zone-note').textContent = notes[zone]
  $('#zone-note').hidden = !zone
  for (const link of filters) {
    if (Number(link.dataset.filter) === zone) link.setAttribute('aria-current', 'true')
    else link.removeAttribute('aria-current')
  }
}
function select(index) {
  if (zone !== index) history.pushState(null, '', filters[index].href)
  zone = index
  filter()
}
for (const link of filters) {
  link.addEventListener('click', (event) => {
    if (event.metaKey || event.shiftKey || event.ctrlKey || event.altKey) return
    event.preventDefault()
    select(Number(link.dataset.filter))
    if (link.getBoundingClientRect().top < 0) $('#games').scrollIntoView()
  })
}
window.addEventListener('popstate', () => {
  zone = getZone()
  filter()
})
search.addEventListener('input', filter)
toggle.addEventListener('click', () => {
  toggle.setAttribute('aria-pressed', String(toggle.getAttribute('aria-pressed') !== 'true'))
  filter()
})
$('#show-all').addEventListener('click', () => {
  search.value = ''
  toggle.setAttribute('aria-pressed', 'false')
  select(0)
  filters[0].focus()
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
    links.push(`<button type="button" data-open-pass>다음 배지까지 ${next[0] - pass.stamps.length}개 ${icon('right', 14)}</button>`)
  if (links.length) $('#resume-play').innerHTML = links.join('')
  filter()
}

filter()
document.addEventListener('theone:pass', ({ detail }) => resume(detail))
if (getPass()) resume(getPass())
