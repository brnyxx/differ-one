import { icon } from '../art.js'
import { aiMark, aiName } from '../ai.js'
import { escapeHtml as h, source, ext } from '../text.js'
export { h }
export { sprite } from './art.js'

export const action = (label, attrs = '', kind = 'primary') =>
  `<button type="button" class="${kind}" ${attrs}>${h(label)}</button>`

export const aiBadge = (name, size = 16, label = aiName(name)) =>
  `<span class="ai-name">${aiMark(name, size)}${h(label)}</span>`

export const modelBadges = (s) => s.by.map(([name]) => aiBadge(name)).join(' · ')

export const sourceLinks = (s) => `<span class="source-links">${s.q ? `<a href="${source('q', s.q)}" ${ext}>질문 원문</a>` : ''}
  ${s.slug ? `<a href="${source('e', s.slug)}" ${ext}>후보 원문</a>` : ''}</span>`

export function candidateActions(item) {
  const params = new URLSearchParams({ id: item.id, q: item.q })
  return `<div class="candidate-actions">
    <button type="button" data-collect="${h(item.topic + ':' + item.id)}" data-q="${h(item.q)}"
      aria-pressed="false" aria-label="${h(item.name)} 약속 후보에 저장">${icon('bookmark', 16)} <span>저장</span></button>
    <a class="propose" aria-label="${h(item.name)} 약속에 제안" href="/new/${item.topic}?${h(params)}">약속에 제안 ${icon('right', 14)}</a>
  </div>`
}

// Only a solo test can be continued from Home. Shared results and invitation
// answers stay in their own history entries and never replace a solo draft.
const draftKey = 'theone:solo:1'
export function quizDraft(week, total) {
  try {
    const draft = JSON.parse(sessionStorage.getItem(draftKey))
    const picks = draft?.picks
    if (draft?.week === week && Array.isArray(picks) && picks.length > 0 && picks.length < total &&
      picks.every((n) => n === 0 || n === 1)) return picks
  } catch { /* This browser may disallow session storage. */ }
  return null
}
export function saveQuizDraft(week, picks) {
  try {
    if (picks.length) sessionStorage.setItem(draftKey, JSON.stringify({ week, picks }))
    else sessionStorage.removeItem(draftKey)
  } catch { /* The current quiz remains playable without storage. */ }
}
