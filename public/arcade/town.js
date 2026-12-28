import { aiServices } from '../ai.js'

// Six houses, in the same order as the evidence table. Lit windows are
// counts within a four-week sample. Their position is not a timestamp.
const roofs = ['#ff7156', '#7bc6be', '#f0ab45', '#ed8369', '#58b9ad', '#f59959']
const stone = ['#d6a39a', '#e3c2a1', '#d59381', '#efbb89', '#eda897', '#e3bfa2']
const ink = '#201f40'

function house(n, i, active) {
  const x = 5 + i * 40
  const y = [35, 30, 34, 28, 33, 31][i]
  const windows = Array.from({ length: 4 }, (_, k) => {
    const lit = active && k < n
    return `<g transform="translate(${6 + k % 2 * 14} ${3 + Math.floor(k / 2) * 11})">
      <rect width="9" height="10" fill="${ink}"/>
      <rect data-window="${lit ? 'on' : 'off'}" x="1" y="1" width="7" height="7" fill="${lit ? '#ffed94' : '#414067'}"/>
      <path d="M4 1h1v7H4zM1 4h7v1H1zM0 9h9v1H0z" fill="${lit ? '#ffaf4b' : '#303055'}"/></g>`
  }).join('')
  return `<g transform="translate(${x} ${y})">
    <path fill="${ink}" d="M0 0h31v36H0zM20-14h7v12h-7z"/>
    <path fill="${active ? stone[i] : '#64597c'}" d="M2 1h27v34H2zM22-13h3v11h-3z"/>
    <path fill="${ink}" d="M-2 2v-5h3v-3h3v-3h3v-3h3v-2h3v-2h5v2h3v2h3v3h3v3h3v3h3v5z"/>
    <path fill="${active ? roofs[i] : '#4e416c'}" d="M0 0v-2h3v-3h3v-3h3v-3h4v-2h5v2h3v3h4v3h3v3h3v2z"/>
    <path fill="#fff1be" opacity="${active ? '.85' : '.24'}" d="M3-3h3v-3h3v-3h3v-2h-3v3H6v3H3zM14-12h3v1h-3z"/>
    ${windows}
  </g>`
}

export function litWindows(counts, done) {
  return counts.reduce((sum, n, i) => sum + (done[i < 3 ? 0 : 1] ? n : 0), 0)
}

export function town(counts, done) {
  const total = litWindows(counts, done)
  const stars = [[9,9],[35,6],[56,12],[78,5],[118,7],[142,4],[180,13],[190,7],[227,8]]
  const lights = counts.map((n, i) => aiServices[i] + ' ' + n + '회')
  return `<svg xmlns="http://www.w3.org/2000/svg" class="duo-town" viewBox="0 0 240 78" width="1200" height="390"
      shape-rendering="crispEdges" role="img" aria-label="밝혀진 창문 ${total}개. 집마다 켤 수 있는 불은 왼쪽부터 ${lights.join(', ')}">
    <path fill="#232643" d="M0 0h240v78H0z"/>
    <path fill="#514574" d="M0 14h240v30H0z"/>
    <path fill="#be666d" d="M0 22h240v25H0z"/>
    <path fill="#ffa258" d="M0 29h240v14H0z"/>
    <g fill="#ffefac">${stars.map(([x,y]) => `<path d="M${x} ${y}h1v1h1v1h-1v1h-1v-1h-1v-1h1z"/>`).join('')}
      <path d="M90 3h5v2h-3v7h3v2h5v-2h2v4h-3v2h-9v-2h-3v-2h-2V7h2V5h3z"/></g>
    <path fill="#7e5469" d="M0 21h7v4h6v5h13v-4h7v-4h8v-4h5v4h7v4h20v4h24v-3h10v-6h8v-3h8v4h8v4h8v4h44v-8h10v5h19v-4h20v-4h8v31H0z"/>
    <path fill="#242542" d="M0 36h18v4h185v-8h7V18h-2v-5h3V5h1v8h3v5h-2v14h10v8h17v15H0z"/>
    ${counts.map((n, i) => house(n, i, done[i < 3 ? 0 : 1])).join('')}
    <path fill="${ink}" d="M0 59h240v19H0z"/>
    <path fill="#364464" d="M0 62h240v16H0z"/>
    <path fill="#59617c" d="M0 65h23v1H0zM49 67h33v1H49zM33 70h17v1H33zM139 68h39v1h-39zM201 65h28v1h-28zM213 74h19v1h-19zM81 74h42v1H81z"/>
    ${counts.map((n, i) => n && done[i < 3 ? 0 : 1] ? `<path fill="#ffbe77" d="M${12 + i * 40} 63h16v1h-16zm3 3h12v1h-12zm-1 2h6v1h-6zm5 3h5v1h-5z" />` : '').join('')}
  </svg>`
}
