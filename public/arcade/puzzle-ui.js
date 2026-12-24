import { h, sourceLinks } from './common.js'
import { shortAI } from './data.js'
import { byGame } from './games.js'

export function onPlay(ctx, handler) {
  ctx.root.addEventListener('click', (event) => {
    const button = event.target.closest('[data-play]')
    if (!button || button.disabled || !ctx.root.contains(button)) return
    const { play, i } = button.dataset
    ctx.busy(async () => {
      await handler(play, Number(i), button)
      // Replacing a round removes the keyboard user's focused button.
      if (event.detail !== 0 || button.isConnected || document.activeElement !== document.body) return
      const next = ctx.root.querySelector('[role="status"], h2, .pz-lead, [data-play]:not(:disabled)')
      if (next) {
        if (!next.matches('button')) next.tabIndex = -1
        next.focus({ preventScroll: true })
      }
    })
  })
}

export const count = (s) => s.n + '/' + s.d
export const gameName = ({ game }) => byGame.get(game).name
export const models = (s) => s.by.map(([name]) => shortAI(name)).join(' · ')
export const label = (data, s) => data.bySlug.get(s.q)?.label || ''
export const lead = (left, right) => `<div class="pz-lead"><span>${h(left)}</span><strong>${h(right)}</strong></div>`

export function roundLead(index, total, score) {
  return `<div class="pz-lead"><span class="pz-round">${index + 1} / ${total}
    <span aria-hidden="true">${Array.from({ length: total }, (_, i) =>
      `<i class="${i <= index ? 'filled' : ''}"></i>`).join('')}</span></span>
    <strong>${h(score)}</strong></div>`
}

export function evidenceRow(data, s, prefix = '') {
  return `<li class="pz-proof"><div><strong>${h(prefix)}${h(s.name)}</strong>
    <small>${h(label(data, s))} · AI 답변 ${h(s.d)}번 중 ${h(s.n)}번${s.n ? ' · ' + h(models(s)) : ''}</small></div>
    <div>${sourceLinks(s)}</div></li>`
}

export function proof(data, rows, title = 'AI 추천 기록과 출처', open = false) {
  if (!rows.length) return ''
  return `<details class="pz-archive" ${open ? 'open' : ''}>
    <summary>${h(title)} <span>${rows.length}</span></summary>
    <ul>${rows.map((s) => evidenceRow(data, s)).join('')}</ul></details>`
}

export function receipt(label, title, subtitle, body = '') {
  return `<article class="pz-receipt">
    <small>${h(label)}</small>
    <h2>${h(title)}</h2><p>${h(subtitle)}</p>${body}</article>`
}

export async function leaderboard(ctx, unit) {
  const target = ctx.root.querySelector('[data-pz-board]')
  if (!target) return
  try {
    const rows = await ctx.board()
    target.innerHTML = `<details class="pz-archive">
      <summary>이번 주 최고 기록 <span>${rows.length ? '1위 ' + h(rows[0].score) + h(unit) : '아직 기록이 없어요'}</span></summary>
      <ol>${rows.map((s, i) => `<li class="pz-proof${s.me ? ' bright' : ''}"><b>${i + 1}　${h(s.name)}${s.me ? ' · 나' : ''}</b>
          <strong>${h(s.score)}${h(unit)}</strong></li>`).join('')}</ol>
      ${rows.length ? '' : '<p class="muted tiny">첫 점수를 기록하면 이곳에 이름이 올라가요.</p>'}
    </details>`
  } catch {
    target.textContent = '이번 주 기록을 불러오지 못했어요.'
  }
}

export function scrollToBoard(root) {
  const top = root.getBoundingClientRect().top
  if (top < 0 || top > window.innerHeight * 0.6) root.scrollIntoView({ block: 'start' })
}

export const waitMotion = (ms) =>
  new Promise((resolve) => setTimeout(resolve, matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : ms))
