import { escapeHtml as h, source, ext } from '../ui.js'
export { h }
export { sprite } from './art.js'

export const action = (label, attrs = '', kind = 'primary') =>
  `<button type="button" class="${kind}" ${attrs}>${h(label)}</button>`

export const sourceLinks = (s) => `<span class="source-links">${s.q ? `<a href="${source('q', s.q)}" ${ext}>질문 원문</a>` : ''}
  ${s.slug ? `<a href="${source('e', s.slug)}" ${ext}>후보 원문</a>` : ''}</span>`
