import { mascot } from './arcade/art.js'

// Lucide 1.96.0 · selected SVG components · see /vendor/licenses.txt
const paths = {
  filter: '<path d="M3 6h3m4 0h11M3 12h11m4 0h3M3 18h5m4 0h9"/><circle cx="8" cy="6" r="2"/><circle cx="16" cy="12" r="2"/><circle cx="10" cy="18" r="2"/>',
  house: '<path d="M15 21v-8a1 1 0 0 0-1-1h-4a1 1 0 0 0-1 1v8" /><path d="M3 10a2 2 0 0 1 .709-1.528l7-6a2 2 0 0 1 2.582 0l7 6A2 2 0 0 1 21 10v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" />',
  grid: '<rect width="7" height="7" x="3" y="3" rx="1" /><rect width="7" height="7" x="14" y="3" rx="1" /><rect width="7" height="7" x="14" y="14" rx="1" /><rect width="7" height="7" x="3" y="14" rx="1" />',
  profile: '<path d="M17.925 20.056a6 6 0 0 0-11.851.001" /><circle cx="12" cy="11" r="4" /><circle cx="12" cy="12" r="10" />',
  pass: '<path d="M16 2v2" /><path d="M7 21v-2a2 2 0 0 1 2-2h6a2 2 0 0 1 2 2v2" /><path d="M8 2v2" /><circle cx="12" cy="10" r="3" /><rect x="3" y="3" width="18" height="18" rx="2" />',
  compare: '<rect width="18" height="18" x="3" y="3" rx="2" /><path d="M12 3v18" />',
  clock: '<circle cx="12" cy="12" r="10" /><path d="M12 6v6l4 2" />',
  phone: '<rect x="6" y="2" width="12" height="20" rx="2" ry="2" /><path d="M12 18h.01" />',
  download: '<path d="M12 15V3" /><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" /><path d="m7 10 5 5 5-5" />',
  qr: '<rect width="5" height="5" x="3" y="3" rx="1" /><rect width="5" height="5" x="16" y="3" rx="1" /><rect width="5" height="5" x="3" y="16" rx="1" /><path d="M21 16h-3a2 2 0 0 0-2 2v3" /><path d="M21 21v.01" /><path d="M12 7v3a2 2 0 0 1-2 2H7" /><path d="M3 12h.01" /><path d="M12 3h.01" /><path d="M12 16v.01" /><path d="M16 12h1" /><path d="M21 12v.01" /><path d="M12 21v-1" />',
  play: '<path d="M9 9.003a1 1 0 0 1 1.517-.859l4.997 2.997a1 1 0 0 1 0 1.718l-4.997 2.997A1 1 0 0 1 9 14.996z" /><circle cx="12" cy="12" r="10" />',
  arrow: '<path d="M5 12h14" /><path d="m12 5 7 7-7 7" />',
  back: '<path d="m12 19-7-7 7-7" /><path d="M19 12H5" />',
  right: '<path d="m9 18 6-6-6-6" />',
  down: '<path d="m6 9 6 6 6-6" />',
  plus: '<path d="M5 12h14" /><path d="M12 5v14" />',
  minus: '<path d="M5 12h14" />',
  join: '<path d="m10 17 5-5-5-5" /><path d="M15 12H3" /><path d="M15 3h4a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-4" />',
  close: '<path d="M18 6 6 18" /><path d="m6 6 12 12" />',
  check: '<path d="M20 6 9 17l-5-5" />',
  copy: '<rect width="14" height="14" x="8" y="8" rx="2" ry="2" /><path d="M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2" />',
  search: '<path d="m21 21-4.34-4.34" /><circle cx="11" cy="11" r="8" />',
  open: '<path d="M15 3h6v6" /><path d="M10 14 21 3" /><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6" />',
  share: '<path d="M12 2v13" /><path d="m16 6-4-4-4 4" /><path d="M4 12v8a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-8" />',
  edit: '<path d="M12 3H5a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7" /><path d="M18.375 2.625a1 1 0 0 1 3 3l-9.013 9.014a2 2 0 0 1-.853.505l-2.873.84a.5.5 0 0 1-.62-.62l.84-2.873a2 2 0 0 1 .506-.852z" />',
  users: '<path d="M18 21a8 8 0 0 0-16 0" /><circle cx="10" cy="8" r="5" /><path d="M22 20c0-3.37-2-6.5-4-8a5 5 0 0 0-.45-8.3" />',
  link: '<path d="M9 17H7A5 5 0 0 1 7 7h2" /><path d="M15 7h2a5 5 0 1 1 0 10h-2" /><line x1="8" x2="16" y1="12" y2="12" />',
  info: '<circle cx="12" cy="12" r="10" /><path d="M12 16v-4" /><path d="M12 8h.01" />',
  reset: '<path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8" /><path d="M3 3v5h5" />',
  bookmark: '<path d="M17 3a2 2 0 0 1 2 2v15a1 1 0 0 1-1.496.868l-4.512-2.578a2 2 0 0 0-1.984 0l-4.512 2.578A1 1 0 0 1 5 20V5a2 2 0 0 1 2-2z" />',
  calendar: '<path d="M8 2v3" /><path d="M16 2v3" /><rect x="3" y="3" width="18" height="18" rx="2" /><path d="M3 9h18" /><path d="M8 13h.01" /><path d="M12 13h.01" /><path d="M16 13h.01" /><path d="M8 17h.01" /><path d="M12 17h.01" /><path d="M16 17h.01" />',
  ban: '<circle cx="12" cy="12" r="10" /><path d="M4.929 4.929 19.07 19.071" />',
  spark: '<path d="M11.017 2.814a1 1 0 0 1 1.966 0l1.051 5.558a2 2 0 0 0 1.594 1.594l5.558 1.051a1 1 0 0 1 0 1.966l-5.558 1.051a2 2 0 0 0-1.594 1.594l-1.051 5.558a1 1 0 0 1-1.966 0l-1.051-5.558a2 2 0 0 0-1.594-1.594l-5.558-1.051a1 1 0 0 1 0-1.966l5.558-1.051a2 2 0 0 0 1.594-1.594z" />',
}
export const icon = (name, w = 20) =>
  `<svg class="ico" width="${w}" height="${w}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${paths[name]}</svg>`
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
