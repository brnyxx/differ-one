import { icon } from '../art.js'
import { escapeHtml as h, source, ext } from '../ui.js'
export { h }
export { sprite } from './art.js'

export const action = (label, attrs = '', kind = 'primary') =>
  `<button type="button" class="${kind}" ${attrs}>${h(label)}</button>`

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
