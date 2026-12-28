import { h } from './common.js'
import { cover, portrait, tokenIcon } from './art.js'
import { icon } from '../art.js'
import { games, byGame, stampBonuses, zones } from './games.js'
import { kstDay, shortNumber } from './data.js'

const storage = 'theone:pass:1'
const $ = (selector) => document.querySelector(selector)
export const currentWeek = document.body.dataset.liveWeek || document.body.dataset.week
const display = (n) => n.toLocaleString('ko-KR')
const dialog = $('#player-pass')
const holder = $('#pass-body')
let player = null, key = '', pending, toastTimer

export function notify(text) {
  const toast = dialog?.open ? $('#pass-status') : $('#toast')
  if (!toast) return
  clearTimeout(toastTimer)
  toast.textContent = text
  toast.classList.add('show')
  toastTimer = setTimeout(() => {
    toast.classList.remove('show')
    if (toast.id === 'pass-status') toast.textContent = ''
  }, 3200)
}

function readCache() {
  for (const name of ['localStorage', 'sessionStorage']) {
    try {
      const cached = JSON.parse(window[name].getItem(storage))
      if (cached && /^[\w-]{32}$/.test(cached.key)) return cached
    } catch {}
  }
  return null
}
function saveCache() {
  for (const name of ['localStorage', 'sessionStorage']) {
    try {
      window[name].setItem(storage, JSON.stringify({ key, ...player }))
      return
    } catch {}
  }
  // Keep a persistent notice above the game. A toast can cover the action
  // and vanishes before someone finishes reading how to keep their progress.
  const notice = $('#storage-notice')
  if (notice) notice.hidden = false
}

export const getPass = () => player
export const canResumePass = () => !!key && readCache()?.key === key
export function passUrl(code) {
  const params = new URLSearchParams({ r: String(code.mask), w: code.week })
  return '/type/' + code.slug + '?' + params
}
const eligible = (p) => p.nc < 50 && p.rescueDay !== kstDay()
const rescueButton = '<button type="button" class="primary" data-rescue>오늘의 300 NC 받기</button>'

function syncUI() {
  if (!player) return
  const { code, nc, cards, stamps } = player
  const identity = code ? 'CODE ' + shortNumber(code.number) + ' ' + code.name : '테스트 전'
  $('.pass-summary')?.setAttribute('aria-label',
    `내 기록과 보상 보기 · ${identity} · 도장 ${stamps.length}/24 · ${display(nc)} NC · 도감 ${display(cards.length)}장`)
  for (const tag of document.querySelectorAll('[data-balance]')) tag.textContent = display(nc)
  for (const tag of document.querySelectorAll('[data-cleared]')) {
    tag.classList.toggle('cleared', stamps.includes(tag.dataset.cleared))
  }
  const myResult = $('#my-result')
  if (myResult && code) {
    myResult.href = passUrl(code)
    myResult.innerHTML = '내 캐릭터 다시 보기 ' + icon('right', 17)
  }
  for (const tile of document.querySelectorAll('.code-tile')) {
    const active = tile.getAttribute('href') === '/type/' + code?.slug
    tile.classList.toggle('active-code', active)
    if (active && !tile.querySelector('[data-my-code]')) {
      const mark = document.createElement('b')
      mark.dataset.myCode = ''
      mark.textContent = ' · 내 고양이'
      tile.querySelector('span').append(mark)
    } else if (!active) tile.querySelector('[data-my-code]')?.remove()
  }
  const relief = $('#player-rescue')
  if (relief) {
    relief.hidden = nc >= 50
    relief.innerHTML = eligible(player)
      ? '남은 포인트가 50 NC보다 적어요. ' + rescueButton
      : '오늘은 이미 300 NC를 받았어요. <a href="/quiz">취향 테스트로 NC 받기</a>'
  }
  document.body.classList.toggle('master', stamps.length === 24)
  document.dispatchEvent(new CustomEvent('theone:pass', { detail: player }))
}

function install(pass) {
  if (!pass || (player && player.version > pass.version)) return
  player = pass
  saveCache()
  syncUI()
}

export async function request(path, body, bearer = key) {
  const headers = {}
  if (bearer) headers.Authorization = 'Bearer ' + bearer
  if (body) headers['Content-Type'] = 'application/json'
  const options = { method: body ? 'POST' : 'GET', body: body && JSON.stringify(body), headers }
  let response
  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      response = await fetch(path, { ...options, signal: AbortSignal.timeout(12000) })
      break
    } catch {
      if (!body?.requestId || attempt) throw new Error('연결이 끊겼어요. 인터넷 연결을 확인한 뒤 다시 시도해 주세요.')
    }
  }
  const data = await response.json().catch(() => null)
  if (!response.ok || !data) throw Object.assign(
    new Error(data?.error || '결과를 불러오지 못했어요. 페이지를 다시 열어 주세요.'), { status: response.status, reason: data?.reason })
  return data
}

export async function openInvite(code, any = false) {
  await ready()
  const { game, type } = await request('/api/arcade/invite', { code, any })
  const path = type === 'duo' ? '/duo/' : type === 'appointment' ? '/r/' : type === 'crew' ? '/crew/' : '/arcade/' + game + '/'
  location.assign(path + code)
}

// Bookmarks are device preferences and have no effect on the point balance.
const savedKey = 'theone:games:1'
export function savedGames() {
  try {
    const values = JSON.parse(localStorage.getItem(savedKey))
    return new Set(Array.isArray(values) ? values.filter((k) => byGame.has(k)) : [])
  } catch { return new Set() }
}
function paintSaved(removed = '') {
  const list = savedGames()
  for (const button of document.querySelectorAll('[data-save-game]')) {
    const on = list.has(button.dataset.saveGame)
    button.setAttribute('aria-pressed', String(on))
    const label = button.querySelector('span')
    if (label) label.textContent = on ? '저장됨' : '저장'
  }
  for (const count of document.querySelectorAll('[data-saved-total]')) count.textContent = list.size
  document.dispatchEvent(new CustomEvent('theone:saved', { detail: { removed } }))
}
if ($('[data-save-game]')) {
  paintSaved()
  document.addEventListener('click', (event) => {
    const button = event.target.closest('[data-save-game], #undo-saved')
    if (!button) return
    const list = savedGames()
    const slug = button.dataset.saveGame || button.dataset.restore
    if (!byGame.has(slug)) return
    if (button.dataset.restore || !list.delete(slug)) list.add(slug)
    try { localStorage.setItem(savedKey, JSON.stringify([...list])) }
    catch { return notify('브라우저 저장 공간을 확인해 주세요.') }
    paintSaved(list.has(slug) ? '' : slug)
    if ($('#undo-saved')?.hidden === false) {
      $('#undo-saved').focus()
      return
    }
    notify(list.has(slug) ? '내 기록에 게임을 저장했어요.' : '저장 목록에서 뺐어요.')
    if (button.closest('[hidden]')) $('#saved-filter')?.focus()
  })
  window.addEventListener('storage', (e) => { if (e.key === savedKey || e.key === null) paintSaved() })
  window.addEventListener('pageshow', (e) => { if (e.persisted) paintSaved() })
}

async function connect() {
  const cached = readCache()
  if (cached) {
    key = cached.key
    try {
      const response = await request('/api/arcade/pass')
      install(response.pass)
      return player
    } catch (error) {
      if (error.status !== 401) throw error
      player = null
      key = ''
      notify('이전 기록을 찾지 못해 새로 시작해요.')
    }
  }
  const issued = await request('/api/arcade/pass', {}, '')
  key = issued.key
  install(issued.pass)
  return player
}
export function ready() {
  if (player) return Promise.resolve(player)
  if (!pending) {
    const task = navigator.locks ? navigator.locks.request(storage, connect) : connect()
    pending = task.finally(() => { pending = null })
  }
  return pending
}
function requestId() {
  return Array.from(crypto.getRandomValues(new Uint8Array(20)), (n) => n.toString(16).padStart(2, '0')).join('')
}
export function rewardText(award) {
  if (!award) return ''
  const parts = []
  if (award.first) parts.push(`새 도장 ${player?.stamps.length ?? 1}/24`)
  if (award.badge) parts.push(award.badge)
  if (award.badge === stampBonuses[1][1]) parts.push('희귀 팩 교환권 1개')
  if (award.bonus && award.nc) {
    parts.push(`게임 +${display(award.nc)} · 도장 +${display(award.bonus)} · 총 ${display(award.nc + award.bonus)} NC`)
  } else if (award.bonus) parts.push(`보너스 +${display(award.bonus)} NC`)
  return parts.join(' · ')
}
export async function act(game, action, payload = {}) {
  await ready()
  const body = { ...payload, game, action, week: currentWeek, requestId: requestId() }
  const result = await request(game === 'quiz' ? '/api/quiz/score' : '/api/arcade/play', body)
  if (result.pass) install(result.pass)
  if (result.award && game === 'escape' && !result.replayed) {
    const { bonus, nc } = result.award
    notify('첫 약속을 만들었어요 · ' + rewardText(result.award) + (bonus ? '' : ` · +${display(nc)} NC`))
  }
  return result
}

function stampBoard(stamps) {
  return `<div class="stamp-board">${zones.map((zone, i) => {
    const group = games.filter((g) => g.zone === i)
    const earned = group.filter((g) => stamps.includes(g.slug)).length
    return `<details>
      <summary><b>${zone}</b>
        <span class="stamp-set" aria-hidden="true">${group.map((g) =>
          stamps.includes(g.slug) ? tokenIcon('stamp', 20) : '<i></i>').join('')}</span>
        <span class="mono">${earned} / ${group.length}</span>${icon('down', 16)}
      </summary>
      ${group.map((g) => {
        const done = stamps.includes(g.slug)
        return `<a href="${g.href}">
          ${cover(g)}
          <span>${g.name}<small>${g.people} · ${g.time} · ${g.price}</small></span>
          ${done ? `<strong>${icon('check', 15)} 완료</strong>` : `<b>시작 ${icon('right', 13)}</b>`}
        </a>`
      }).join('')}
    </details>`
  }).join('')}</div>`
}

function renderPass() {
  const { name, code, stamps, cards, nc, boosters, shards, party } = player
  const badges = stampBonuses.filter(([n]) => stamps.length >= n).map(([, label]) => label)
  const suggested = [games[0], games[4], games[16], ...games].find((g) => !stamps.includes(g.slug))
  const settle = player.market?.settlement
  const active = (party || []).filter((r) => r.expires > Date.now()).slice(0, 3)
  const next = stampBonuses.find(([n]) => stamps.length < n)
  const remaining = next ? `${next[0] - stamps.length}개 더 모으면 ‘${next[1]}’ 배지와 ${next[2] ? display(next[2]) + ' NC' : '희귀 팩 교환권 1개'}를 받아요.` : '24개 게임을 다 마쳤어요! 내 기록에 금색 테두리가 생겼어요.'
  holder.innerHTML = `<div class="passport">
      <div class="between">
        <div class="row">${portrait(code?.number, 60)}
          <div><strong>${h(name)}</strong><br><a class="bright" href="${code ? passUrl(code) : '/quiz'}">${code ? 'CODE ' + shortNumber(code.number) + ' · ' + h(code.name) : '취향 테스트 하기'} ${icon('right', 14)}</a></div>
        </div>
        <button type="button" class="ghost" id="rename" aria-expanded="false" aria-controls="player-name">${icon('edit', 15)} 이름</button>
      </div>
      <form id="player-name" class="row" hidden>
        <label>순위표와 게임방에 보일 이름<input name="name" required maxlength="12" value="${h(name)}"></label>
        <button class="secondary">저장</button>
      </form>
      <div class="pass-cash between">
        <strong>${tokenIcon('coin')} ${display(nc)} NC</strong>
        <a href="/arcade/gacha?dex=1">${tokenIcon('deck')} 내 카드 ${display(cards.length)}장</a>
      </div>
      <p class="tiny muted">카드 조각 ${shards}개 · 희귀 팩 교환권 ${boosters}개</p>
      ${eligible(player) ? rescueButton : ''}
    </div>
    <div class="pass-shortcuts">
      <a href="/?saved=1#games">${icon('bookmark', 16)} 저장한 게임 <b data-saved-total>${savedGames().size}</b> ${icon('right', 14)}</a>
      <a href="/?zone=6#games">${icon('join', 17)} 게임방 찾기</a>
    </div>
    ${player.shortlist?.length ? `<a class="pass-picks" href="/explore#shortlist">${icon('calendar', 17)} 저장한 장소와 작품 ${player.shortlist.length}개 ${icon('right', 15)}</a>` : ''}
    ${active.length ? `<section class="pass-rooms"><h3>참여한 게임방</h3>${active.map((r) =>
      `<a href="/arcade/${r.game}/${r.code}"><span>${byGame.get(r.game).name}
        <small>${r.practice ? '연습' : r.code}</small></span><b>${h(r.status || '방 열기')}</b> ${icon('right', 15)}</a>`).join('')}</section>` : ''}
    <section><div class="between"><h3>도장 ${stamps.length} / 24</h3><a href="/types">캐릭터 도감 ${icon('right', 15)}</a></div>
      <progress max="24" value="${stamps.length}" aria-label="모은 도장"></progress>
      <p class="tiny muted">${remaining}</p>
      ${suggested ? `<a class="stamp-suggest" href="${suggested.href}">
        ${cover(suggested, true)}<span><small>다음 도장은 여기서 받아 보세요</small>${suggested.name}</span>${icon('right', 16)}</a>` : ''}
      ${stampBoard(stamps)}
      ${badges.length ? `<p class="pass-badges">${badges.map((b) => tokenIcon('star', 14) + ' ' + h(b)).join('　')}</p>` : ''}
    </section>
    ${settle?.week === currentWeek ? `<a class="secondary" href="/arcade/futures?history=1">예측 ${settle.count}건 결과 보기 · ${display(settle.payout)} NC 받음 ${icon('right', 15)}</a>` : ''}
    <div class="grid2"><a class="secondary" href="/mine">내 약속</a><a class="secondary" href="/arcade/gacha">카드 뽑기</a></div>
    <p class="tiny muted">이 브라우저에서만 내 기록을 열 수 있어요. 사이트 데이터를 지우면 기록을 다시 찾을 수 없어요. NC는 게임에서만 쓰는 포인트예요.</p>`
  $('#rename').onclick = (event) => {
    const form = $('#player-name')
    form.hidden = !form.hidden
    event.currentTarget.setAttribute('aria-expanded', String(!form.hidden))
    if (!form.hidden) {
      form.elements.name.focus()
      form.elements.name.select()
    }
  }
  $('#player-name').onsubmit = async (event) => {
    event.preventDefault()
    try {
      await act('pass', 'name', { name: event.target.elements.name.value })
      renderPass()
      $('#rename').focus({ preventScroll: true })
      notify('이름을 저장했어요.')
    } catch (e) { notify(e.message) }
  }
}

if (dialog) {
  let opener
  dialog.addEventListener('close', () => {
    if (dialog.open) return
    const trigger = opener?.isConnected ? opener : $('.pass-summary')
    trigger?.focus({ preventScroll: true })
    opener = null
  })
  document.addEventListener('click', async (event) => {
    if (dialog.open && event.target.closest('#pass-body a')) dialog.close()
    const button = event.target.closest('[data-open-pass], [data-rescue], [data-close-pass]')
    if (!button) return
    if (button.hasAttribute('data-close-pass')) return dialog.close()
    // Keep the trigger focusable while the pass is loading. Disabling it
    // would send keyboard users back to the start of the document on close.
    if (button.hasAttribute('aria-busy')) return
    button.setAttribute('aria-busy', 'true')
    try {
      if (button.hasAttribute('data-rescue')) {
        await act('pass', 'rescue')
        if (dialog.open) {
          renderPass()
          $('[data-close-pass]').focus()
        } else $('.pass-summary')?.focus({ preventScroll: true })
        notify('오늘의 보상 +300 NC')
      } else {
        await ready()
        if (dialog.open) return
        opener = button
        renderPass()
        dialog.showModal()
        $('[data-close-pass]').focus({ preventScroll: true })
        dialog.querySelector('.du-modal-box').scrollTop = 0
      }
    } catch (e) { notify(e.message) }
    finally { button.removeAttribute('aria-busy') }
  })
  dialog.addEventListener('click', (event) => { if (event.target === dialog) dialog.close() })
  window.addEventListener('storage', (event) => {
    if (event.key !== storage) return
    const cache = readCache()
    if (cache?.key !== key || cache.version <= player?.version) return
    // Revalidate instead of trusting a balance written by another tab.
    request('/api/arcade/pass').then(({ pass }) => install(pass)).catch(() => {})
  })
  window.addEventListener('pageshow', (event) => {
    if (event.persisted && key) request('/api/arcade/pass').then(({ pass }) => install(pass)).catch(() => {})
  })
  ready().then(async (p) => {
    const id = location.pathname.match(/^\/r\/([23456789A-Z]{9})$/)?.[1]
    if (id && !p.stamps.includes('escape')) {
      try {
        const owner = JSON.parse(localStorage.getItem('igyeon:rooms:1') || '{}')[id]?.key
        if (owner) {
          const view = await request('/api/rooms/' + id, undefined, owner)
          if (view.owner) await act('escape', 'create', { room: id, owner })
        }
      } catch { /* A closed or joined room has no creation reward. */ }
    }
  }).catch((e) => notify(e.message))
}
