import { byGame } from './games.js'

const alphabet = {
  T: ['1111111','1111111','0011100','0011100','0011100','0011100','0011100'],
  H: ['110011','110011','110011','111111','110011','110011','110011'],
  E: ['111111','111111','110000','111110','110000','111111','111111'],
  O: ['011110','111111','110011','110011','110011','111111','011110'],
  N: ['1100011','1110011','1111011','1101111','1100111','1100011','1100011'],
}
export const letters = (() => {
  let x = 0, path = ''
  for (const ch of 'THE ONE') {
    if (ch === ' ') x += 2
    else {
      alphabet[ch].forEach((line, y) => {
        for (const run of line.matchAll(/1+/g))
          path += `M${x + run.index} ${y}h${run[0].length}v1h-${run[0].length}Z`
      })
      x += alphabet[ch][0].length + 1
    }
  }
  return { width: x - 1, path }
})()
export const wordmark = `<svg aria-hidden="true" viewBox="0 0 ${letters.width} 7" width="142" height="23" fill="currentColor"><path d="${letters.path}"/></svg>`

const palettes = ['#8dffd0', '#84c6ff', '#e5abff', '#ffd77c']
const ears = [
  'M3 7V2h2v1h2v2H6V4H4v3zM17 7V2h-2v1h-2v2h1V4h2v3z',
  'M3 7V4h2V2h2v4h6V2h2v2h2v3z',
  'M4 6V3H2V1h3v2h2v3h6V3h2V1h3v2h-2v3z',
  'M4 7V4H1V2h5v2h2v2h4V4h2V2h5v2h-3v3z',
  'M2 8V4h2v1h2V3h2v2h4V3h2v2h2V4h2v4z',
  'M4 6V2h2v1h2V1h4v2h2V2h2v4z',
]
export function mascot(code = 1, size = 36, className = 'mascot') {
  const tone = palettes[Math.floor((code - 1) / 6)] || palettes[0]
  const face = (code - 1) % 6
  return `<svg xmlns="http://www.w3.org/2000/svg" class="${className}" aria-hidden="true" viewBox="0 0 20 17" width="${size}" height="${Math.round(size * 0.85)}" shape-rendering="crispEdges">
    <path fill="${tone}" d="M4 5h12v1h2v2h1v6h-2v1h-3v1H6v-1H3v-1H1V8h1V6h2z${ears[face]}"/>
    <path fill="#262456" opacity=".32" d="M1 11h1v2h3v1h10v-1h3v-2h1v3h-2v1h-3v1H6v-1H3v-1H1z"/>
    <path fill="#12112d" d="${face === 2 ? 'M4 10V9h1V8h2v1h1v1H6V9H5v1zM12 10V9h1V8h2v1h1v1h-2V9h-1v1z' :
      face === 4 ? 'M3 8h14v2h-1v1h-4v-1h-1V9H9v1H8v1H4v-1H3z' : 'M4 8h3v4H4zM13 8h3v4h-3z'}M8 11h1v1h2v-1h1v2H8z"/>
    <path fill="#fff" d="M4 8h1v1H4zM13 8h1v1h-1z"/>
    <path fill="#ff906c" d="M3 12h2v1H3zM15 12h2v1h-2z"/>
    ${face === 0 ? '<path d="M10 5h1V3h1V2h1V1h-2v2h-1z" fill="#80ffcd"/><path fill="#ffe16b" d="M11 0h2v2h-2z"/>' : ''}
    </svg>`
}

// The same square is used for player IDs, the directory and exported cards.
export function portraitFrame(code) {
  const index = code - 1
  const sheet = Math.floor(index / 12) + 1
  return { sheet, x: (index % 4) * 362, y: Math.floor((index % 12) / 4) * 362 }
}
export function portrait(code, size = 60) {
  if (!Number.isInteger(code) || code < 1 || code > 24) return mascot(1, size)
  const { sheet, x, y } = portraitFrame(code)
  return `<svg aria-hidden="true" class="portrait" width="${size}" height="${size}" viewBox="${x} ${y} 362 362">
    <image href="/arcade/codes-${sheet}.webp" width="1448" height="1086"/></svg>`
}

export function coverImage(game, eager, large) {
  const file = '/arcade/covers/' + game.slug
  const responsive = large
    ? `srcset="${file}-sm.webp 240w, ${file}.webp 564w" sizes="${eager ? '' : 'auto, '}(max-width: 980px) 46vw, (max-width: 1280px) 23vw, 281px"` : ''
  return `<img src="${file}-sm.webp" ${responsive} alt="" loading="${eager ? 'eager' : 'lazy'}" decoding="async" width="240" height="160">`
}

export function cover(game, eager = false, large = false) {
  const image = coverImage(game, eager, large)
  return large && game.id > 4
    ? `<div class="tile-cover" data-cover="${game.slug}"><noscript>${image}</noscript></div>`
    : `<div class="tile-cover">${image}</div>`
}

export function sceneFrame(slug) {
  const index = (byGame.get(slug)?.id || 1) - 1
  if (index < 4) return {
    file: 'interests', x: (index % 2) * 768 + 3, y: Math.floor(index / 2) * 512 + 3, width: 762, height: 506,
  }
  const sheet = Math.floor(index / 6) + 1
  return { sheet, file: 'scenes-' + sheet, x: (index % 2) * 627 + 3, y: Math.floor((index % 6) / 2) * 418 + 3,
    width: 621, height: 412 }
}

// Stable 6 × 4 atlas. Leave enough margin for each pixel highlight.
export function spriteFrame(slug) {
  const index = (byGame.get(slug)?.id || 1) - 1
  const x = [143, 396, 640, 895, 1148, 1398][index % 6]
  const y = [144, 394, 642, 881][Math.floor(index / 6)]
  return { x: x - 115, y: y - 115 }
}
export function sprite(slug, size = 56) {
  const { x, y } = spriteFrame(slug)
  return `<svg aria-hidden="true" class="cartridge-art" width="${size}" height="${size}" viewBox="${x} ${y} 230 230">
    <image href="/arcade/cartridges.webp" width="1536" height="1024"/></svg>`
}

export function tokenIcon(which, size = 20) {
  const body = {
    coin: '<path fill="#ff9d37" d="M4 1h8v2h2v2h1v6h-1v2h-2v2H4v-2H2v-2H1V5h1V3h2z"/><path fill="#ffdf65" d="M4 1h7v2h2v8h-2v2H4v-2H2V5h2z"/><path fill="#c9631d" d="M7 4h3v6H7z"/><path fill="#ffffbe" d="M4 3h3v2H4z"/>',
    stamp: '<path fill="#ff8ab0" d="M2 7h3V4H4V1h8v3h-1v3h3v5H2zm-1 6h14v2H1z"/><path fill="#ffe7e8" d="M3 8h9v1H3zM5 2h3v1H5z"/>',
    deck: '<path fill="#9167f9" d="M1 4h10v11H1z"/><path fill="#cebaff" d="M4 1h10v11H4z"/><path fill="#8c6bff" d="M5 2h8v9H5z"/><path fill="#fff7a1" d="M8 4h2v2h2v1h-2v2H8V7H6V6h2z"/>',
    star: '<path fill="currentColor" d="M7 0h2v4h2v2h4v3h-4v2H9v4H7v-4H5V9H1V6h4V4h2z"/>',
  }[which]
  return `<svg aria-hidden="true" width="${size}" height="${size}" viewBox="0 0 16 16" shape-rendering="crispEdges">${body}</svg>`
}
