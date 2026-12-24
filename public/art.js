import { mascot } from './arcade/art.js'

// All interface symbols use the same round ink stroke.
const paths = {
  house: 'M2 10.6 12 2l10 8.6M4 9.3V21h5v-7h6v7h5V9.3',
  grid: 'M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z',
  pass: 'M2 4h20v16H2zM5 15c0-3 6-3 6 0M8 7a2 2 0 1 1 0 4 2 2 0 0 1 0-4zM14 9h5m-5 4h4',
  compare: 'M3 6h7v13H3zM14 4h7v15h-7z',
  clock: 'M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0ZM12 6v6l4 2',
  phone: 'M5 5q0-3 3-3h8q3 0 3 3v14q0 3-3 3H8q-3 0-3-3ZM11 18h2',
  download: 'M12 3v12m-5-5 5 5 5-5M4 15v5h16v-5',
  qr: 'M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h3v3h4M14 21h2m5-1v1',
  play: 'M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0ZM10 8l6 4-6 4Z',
  arrow: 'M4 12h16M13 5l7 7-7 7',
  back: 'M20 12H4m7-7-7 7 7 7',
  right: 'm9 5 7 7-7 7',
  down: 'm5 9 7 7 7-7',
  plus: 'M12 4v16M4 12h16',
  minus: 'M4 12h16',
  join: 'M11 4H5v16h6M9 12h12m-5-5 5 5-5 5',
  close: 'M5 5l14 14M5 19 19 5',
  check: 'M3 12l6 6L21 6',
  copy: 'M9 9h11v12H9zM15 6V3H4v12h2',
  search: 'M17 10a7 7 0 1 1-14 0 7 7 0 0 1 14 0zm-2 5 6 6',
  open: 'M13 4h7v7m0-7L9 15M9 5H4v15h15v-5',
  share: 'M12 15V3M7 8l5-5 5 5M5 11H3v10h18V11h-2',
  edit: 'M4 16 16 4q1.5-1.5 3 0l1 1q1.5 1.5 0 3L8 20l-5 1 1-5Zm10-10 4 4M4 16l4 4',
  users: 'M12 8a4 4 0 1 1-8 0 4 4 0 0 1 8 0ZM1.5 20c0-7.2 13-7.2 13 0M16 4a4 4 0 0 1 0 8m1 3q5 0 5 5',
  link: 'm10 14 4-4m-6 1-3 3a4.2 4.2 0 1 0 6 6l3-3M16 13l3-3a4.2 4.2 0 1 0-6-6l-3 3',
  info: 'M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0ZM12 11v6M12 7v.3',
  reset: 'M4 4v6h6M4 10a8.5 8.5 0 1 1 0 6',
  bookmark: 'M5 3h14v18l-7-4-7 4z',
  calendar: 'M4 5h16v16H4zM8 3v4m8-4v4M4 10h16M8 15h3',
  ban: 'M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0ZM5 5l14 14',
  spark: 'M12 2q0 10 10 10-10 0-10 10 0-10-10-10 10 0 10-10Z',
}
export const icon = (name, w = 20) =>
  `<svg class="ico" width="${w}" height="${w}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${paths[name]}"/></svg>`
export const logo = mascot(1, 48, 'logo')
export const underline = `<svg aria-hidden="true" class="underline" viewBox="0 0 170 20" preserveAspectRatio="none"><path d="M4 13Q75 1 164 8M49 15Q93 8 155 12" fill="none" stroke="currentColor" stroke-width="6" stroke-linecap="round"/></svg>`
export const spark = `<svg class="spark" aria-hidden="true" viewBox="0 0 49 46" fill="none" stroke="currentColor" stroke-width="4.2" stroke-linecap="round"><path d="m5 24 4-18M19 28 34 10M26 39l17-5"/></svg>`
export function topicFrame(key) {
  const i = Math.max(0, ['outing', 'movie', 'game', 'trip'].indexOf(key))
  return { x: (i % 2) * 627, y: Math.floor(i / 2) * 627 }
}
export function illustration(key) {
  const { x, y } = topicFrame(key)
  return `<svg class="illustration" aria-hidden="true" viewBox="${x} ${y} 627 627">
    <image href="/arcade/topics.webp" width="1254" height="1254"/></svg>`
}

export const face = (i, empty = false) => empty
  ? `<svg viewBox="0 0 46 46" class="face empty" aria-hidden="true"><circle cy="23" cx="23" r="20" stroke-width="2.7"/></svg>`
  : mascot([1, 20, 9, 16, 23, 12][i % 6], 46, `face f${i % 6}`)

const stamps = {
  'seongsu-syndrome': `<circle cx="44" cy="48" r="26" fill="#ffcf4a"/>
    <path d="M24 31h40l-4-11H28Z" fill="#fff6e6"/><rect x="33" y="13" width="22" height="7" rx="3" fill="#ff623a"/>
    <circle cx="35" cy="47" r="2.8" fill="#20212a"/><circle cx="53" cy="47" r="2.8" fill="#20212a"/>
    <path d="M36 56q8 7 16 0" fill="none"/><path d="M63 26l6-5m-2 10h8" stroke="#fa5529"/>`,
  'classic-stamp': `<rect x="16" y="20" width="56" height="52" rx="12" fill="#ffe59a"/>
    <path d="M16 33h56" stroke="#20212a"/><path d="M26 20l6 13m12-13 6 13m12-13 6 13" stroke="#fa5529"/>
    <path d="M33 48l11-8 11 8-4 13H37Z" fill="#ff623a"/>
    <circle cx="44" cy="52" r="3" fill="#fff6e6"/>`,
  'peace-treasurer': `<circle cx="44" cy="46" r="26" fill="#76b376"/>
    <path d="M18 46h52" stroke="#fff6e6"/><path d="M44 20v52" stroke="#fff6e6"/>
    <circle cx="35" cy="40" r="2.6" fill="#20212a"/><circle cx="53" cy="40" r="2.6" fill="#20212a"/>
    <path d="M34 55q10 7 20 0" fill="none"/><circle cx="67" cy="24" r="9" fill="#ffcf4a"/>
    <path d="M64 24l2.5 2.5 4.5-5" fill="none" stroke-width="2.6"/>`,
  'anti-hotplace': `<circle cx="44" cy="47" r="26" fill="#9ecf73"/>
    <path d="M22 41q22-14 44 0" fill="#fff6e6"/>
    <path d="M31 48h8m10 0h8" stroke="#20212a"/>
    <path d="M36 58q8-4 16 0" fill="none"/>
    <path d="M62 18l10 10m0-10L62 28" stroke="#fa5529" stroke-width="3.6"/>`,
  'non-10m-cinephile': `<circle cx="44" cy="47" r="25" fill="#82bbf7"/>
    <circle cx="34" cy="44" r="8" fill="#fff6e6"/><circle cx="54" cy="44" r="8" fill="#fff6e6"/>
    <line x1="42" y1="44" x2="46" y2="44"/><circle cx="34" cy="44" r="2.6" fill="#20212a"/>
    <circle cx="54" cy="44" r="2.6" fill="#20212a"/><path d="M38 59l12-2" stroke="#20212a"/>
    <path d="M20 28l12-10h24l12 10" fill="#20212a"/>`,
  'steam-corner': `<rect x="14" y="28" width="60" height="36" rx="16" fill="#4175ee"/>
    <path d="M26 46h12m-6-6v12" stroke="#fff6e6" stroke-width="3.6"/>
    <circle cx="56" cy="42" r="4" fill="#ffcf4a"/><circle cx="64" cy="50" r="4" fill="#ff623a"/>
    <path d="M34 28q10-16 20-8" fill="none" stroke="#ff623a"/>`,
  'local-alley': `<path d="M16 70V38l28-18 28 18v32Z" fill="#ffd9a0"/>
    <path d="M12 40l32-22 32 22" fill="none" stroke="#ff623a" stroke-width="4"/>
    <rect x="36" y="48" width="16" height="22" rx="4" fill="#fff6e6"/>
    <circle cx="44" cy="34" r="4" fill="#20212a"/>`,
  'global-hongdae': `<circle cx="44" cy="48" r="25" fill="#fa5529"/>
    <path d="M16 32l12-14 16 10 16-10 12 14" fill="#ffcf4a"/>
    <rect x="26" y="40" width="15" height="9" rx="3" fill="#20212a"/>
    <rect x="47" y="40" width="15" height="9" rx="3" fill="#20212a"/>
    <line x1="41" y1="44" x2="47" y2="44"/>
    <path d="M37 60q7-3 14 2" fill="none"/>`,
  'nostalgia-rebel': `<rect x="18" y="24" width="52" height="44" rx="10" fill="#ff845c"/>
    <rect x="25" y="31" width="38" height="20" rx="4" fill="#fff6e6"/>
    <circle cx="35" cy="41" r="2.8" fill="#20212a"/><circle cx="53" cy="41" r="2.8" fill="#20212a"/>
    <path d="M30 60h12m8 0h8" stroke="#20212a"/>
    <path d="M44 24l-10-12m10 12l10-12" stroke="#20212a"/>`,
  'quirky-date-artisan': `<circle cx="44" cy="48" r="25" fill="#ffbd14"/>
    <path d="M44 13l5 10 11 1.5-8 8 2 11-10-5.5-10 5.5 2-11-8-8 11-1.5Z" transform="translate(21 0) scale(.55)" fill="#fa5529"/>
    <circle cx="35" cy="45" r="3" fill="#20212a"/><path d="M49 45l8-3" stroke="#20212a"/>
    <path d="M34 57q10 9 20-3" fill="none"/>`,
  'monochrome-monk': `<circle cx="44" cy="48" r="25" fill="#e6e2da"/>
    <circle cx="44" cy="18" r="9" fill="none" stroke="#20212a" stroke-width="2.6"/>
    <path d="M30 46q5-4 10 0m8 0q5-4 10 0" fill="none"/>
    <line x1="38" y1="59" x2="50" y2="59"/>
    <circle cx="28" cy="64" r="4" fill="#20212a"/><circle cx="60" cy="64" r="4" fill="#20212a"/>`,
  'deep-diver': `<circle cx="44" cy="48" r="25" fill="#2459db"/>
    <rect x="26" y="38" width="36" height="17" rx="8" fill="#ffe59a"/>
    <circle cx="36" cy="46.5" r="3" fill="#20212a"/><circle cx="52" cy="46.5" r="3" fill="#20212a"/>
    <path d="M62 24q8-12-4-16" fill="none" stroke="#ff623a"/>
    <circle cx="22" cy="20" r="3.5" fill="#fff6e6"/><circle cx="15" cy="30" r="2.3" fill="#fff6e6"/>`,
}

export const typeStamp = (slug) =>
  `<svg class="type-stamp" aria-hidden="true" viewBox="0 0 88 88" fill="none" stroke="#20212a" stroke-width="3" stroke-linejoin="round" stroke-linecap="round">${stamps[slug] || stamps['seongsu-syndrome']}</svg>`
