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
export const logo = `<svg class="logo" width="48" height="38" viewBox="0 0 52 42" fill="none" stroke-width="5.2" stroke-linecap="round" aria-hidden="true">
<path stroke="#f04a20" d="M25 23C20 11 5 6 4 21s17 11 23 1"/>
<path stroke="#ffbb08" d="M24 21C17-1 40-2 31 15L20 30Q17 35 11 35"/>
<path stroke="#2156dd" d="M27 21C34 12 46 11 48 21c2 13-13 14-22 3q-3 7 2 13"/>
<path stroke="#f04a20" d="M18 15q4 3 7 8"/></svg>`
export const underline = `<svg aria-hidden="true" class="underline" viewBox="0 0 170 20" preserveAspectRatio="none"><path d="M4 13Q75 1 164 8M49 15Q93 8 155 12" fill="none" stroke="currentColor" stroke-width="6" stroke-linecap="round"/></svg>`
export const spark = `<svg class="spark" aria-hidden="true" viewBox="0 0 49 46" fill="none" stroke="currentColor" stroke-width="4.2" stroke-linecap="round"><path d="m5 24 4-18M19 28 34 10M26 39l17-5"/></svg>`
const drawings = {
  outing: `<path d="M9 69Q40 59 86 69l-5 7H16Z" fill="#76b376"/>
 <circle cx="66" cy="25" r="13" fill="#ffc534"/><path d="m66 5 1 4M86 23h-4m-2-13-3 4M52 11l3 4"/>
 <path d="M43 54q8-29 29-15l15 26-56 3z" fill="#639d60"/>
 <path d="M9 65q16-39 33-29l23 31Z" fill="#9ecf73"/><path d="m30 68 14-23 18 22z" fill="#ff6633"/>
 <path d="m44 45 24-1 14 22-20 1z" fill="#ffc647"/><path d="m39 68 6-13 7 12z" fill="#fff6dd"/>
 <path d="m44 44-3-6m3 6 3-6M23 48l-1 18"/><path d="M20 52C-3 49 20 6 25 21s17 27 1 31Z" fill="#51a571"/><path d="m23 58 1-22m-6 5 5 5m6-6-5 5" stroke-width="2.5"/>`,
  movie: `<g transform="rotate(9 48 43)"><path d="M24 40c-12 0-15-16-4-18-5-9 6-17 13-11 4-11 19-9 19 0 10-7 19 2 16 9 11-4 15 11 8 18Z" fill="#ffcf4a"/>
 <path d="M20 35q-4-12 8-12 2-10 13-4 8-13 15-1 14-1 10 10 9-3 10 7" fill="#fff2c8"/>
 <path d="M14 35q31-4 64 0l-9 42q-21 4-45 0Z" fill="#ff623a"/>
 <path d="M26 36l6 41 7 1-3-43m11-1 1 45 9-1 2-43m9 0-7 43" fill="#fff6e6" stroke="none"/>
 <path d="M14 35q31-4 64 0l-9 42q-21 4-45 0Z" fill="none"/></g>
 <g transform="rotate(-16 68 55)"><path d="M48 44h40v10q-8 4 0 9v9H48v-9q8-4 0-9Z" fill="#82bbf7"/><path d="M77 49v4m0 6v3m0 5v1M60 55l4-1 2-4 2 4 4 1-3 4 .4 4-4-2-4 2 .4-4Z" fill="#fff5d6" stroke-width="2.5"/></g>`,
  game: `<path d="M48 36c-1-19 29-9 24-23-3-9-13-1-7 3" fill="none"/>
 <g transform="rotate(-10 46 44)">
 <path d="M24 28Q17 29 11 47C-2 83 16 84 31 63l32 1q25 30 24 1Q82 22 66 28q-21 5-42 0Z" fill="#4175ee"/>
 <path d="M24 23Q14 23 9 44C-3 79 16 76 31 57l32 1q24 30 23 2Q82 19 66 22q-21 4-42 1Z" fill="#93b9ff"/>
 <path d="M22 32h8v7h7v8h-7v7h-8v-7h-7v-8h7Z" fill="#fff7e5"/>
 <circle cx="59" cy="44" r="5" fill="#ffbf12"/><circle cx="72" cy="36" r="5" fill="#ff6033"/><path d="M43 48h5"/></g>
 <path d="m13 21-4-6m15 2-2-9M86 16l5-4" stroke="#ff5927"/>`,
  trip: `<g transform="rotate(12 61 55)"><path d="M36 48h44q5 0 5 6v20H36Z" fill="#ff845c"/><path d="M38 45q0-4 4-4h36q4 0 4 4v27H38Z" fill="#4382f9"/><path d="M44 43v27M54 65h19" stroke-width="2.3"/><circle cx="63" cy="54" r="8" fill="#fff0b9"/><path d="M56 55h14m-7-8q-6 8 0 14 6-7 0-14" fill="none" stroke-width="2"/></g>
 <path d="m6 38 11 2L37 27 14 16l10-5 30 6Q81 1 84 10q3 9-22 23L50 60l-10 4 3-24-20 10-6 11-5-1 1-12Z" fill="#fff9ef"/>
 <path d="m38 15-14-4-10 5 11 5M6 38l11 2-4 8Z" fill="#ff673f"/><path d="m73 12 5 5M9 66l-5 4m21-7L14 76" stroke="#d74622"/>`,
}
export const illustration = (key) =>
  `<svg class="illustration" aria-hidden="true" viewBox="0 0 96 86" fill="none" stroke="#20212a" stroke-width="3.15" stroke-linejoin="round" stroke-linecap="round">${drawings[key]}</svg>`

export const face = (
  i,
  empty = false
) => `<svg viewBox="0 0 46 46" class="face f${i % 6}${empty ? ' empty' : ''}" aria-hidden="true">
 <circle cy="23" cx="23" r="20" fill="currentColor" stroke="currentColor" stroke-width="2.7"/>
 ${empty ? '' : `<g transform="rotate(${[-10, 9, -5, 6, -9, 12][i % 6]} 23 23)" fill="#191a23"><ellipse cx="16" cy="20" rx="2.3" ry="4.1"/><ellipse cx="29" cy="20" rx="2.3" ry="4.1"/><path d="M16 28q6 9 14-1" fill="none" stroke="#191a23" stroke-width="2.7" stroke-linecap="round"/></g>`}</svg>`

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
