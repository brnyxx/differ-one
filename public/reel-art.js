import { koreanPrints } from './reel-korea-art.js'
import { familyPrints } from './reel-family-art.js'
import { worldPrints } from './reel-world-art.js'

// Original 160 × 120 screen prints. Keep the subject inside the centre crop.
// Inline copies can share a page without fragment references or external assets.
const dots = (x, y, width, rows, colour, size = 1) => {
  const marks = Array.from({ length: rows }, (_, i) => `M${x + i % 2 * 2} ${y + i * 3}h${width}`)
  return `<path d="${marks.join('')}" stroke="${colour}" stroke-width="${size}" stroke-linecap="round" stroke-dasharray=".1 3.9" opacity=".48"/>`
}

const flower = (x, y, size) => {
  const petals = [0, 72, 144, 216, 288].map(angle =>
    `<ellipse cy="-8" rx="6" ry="9" transform="rotate(${angle})"/>`)
  return `<g transform="translate(${x} ${y}) scale(${size})" fill="#fff6dc">${petals.join('')}<circle r="4.2" fill="#d4532c"/></g>`
}

const sheet = (colour, artwork) => `<rect width="160" height="120" fill="${colour}"/>${artwork.trim()}`

const plates = {
  ...koreanPrints(sheet, dots),
  ...familyPrints(sheet, dots),
  ...worldPrints(sheet, dots),
  '기생충': sheet('#9ac5af', `
    <circle cx="117" cy="28" r="21" fill="#f9e8b9"/>
    ${dots(2, 2, 156, 5, '#417668')}
    <path fill="#588e70" d="M0 41L21 21 34 30 52 12 75 23 98 16 133 42 160 21V85H0Z"/>
    <path fill="#2b5d48" d="M0 57V18l13 10L21 0l8 32 13-18 4 30 14-13 9 26H0M121 60l13-29 3 10 12-35 4 26 7-11v56Z"/>
    <path stroke="#9bc792" stroke-width="1.7" d="M19 21l4 30m4-24 2 18m115-12-4 22m11-35-4 28"/>
    <path d="M12 29l6 6-4-18 9 27m112 5 9-20-1 15 12-22" stroke="#b7cf85" fill="none"/>
    <path fill="#0f302d" d="M2 41L96 31l53 17v34H2Z"/>
    <path fill="#dcd6a6" d="M2 37l93-11 55 17v7L95 34 2 45Z"/>
    <path fill="#fff1c5" d="M2 37l93-11v8L2 45Z"/>
    <path fill="#d6e1ba" d="M15 48l77-7v31l-77 2Z"/>
    <path fill="#91b891" d="M15 62l30-14 19 8 27-12v28l-76 2Z"/>
    <path fill="#548570" d="M15 67l19-9 18 6 22-6 17 1v13l-76 2Z"/>
    <path d="M17 61l17-14h9L17 69Zm40-1 22-18h8L57 65Z" fill="#faffcb" opacity=".5"/>
    <path d="M60 71v-5h-7v-3H41v9Z" fill="#294c42"/>
    <path d="M72 62h15l4 10H68Z" fill="#ffe09b" opacity=".43"/>
    <path fill="#f6bc57" d="M75 56h9l4 6H71Z"/>
    <path stroke="#ffe4a6" stroke-width="1.4" d="M79 62v11"/>
    <path stroke="#102e28" stroke-width="3" d="M36 45v30m19-32v33m12-33v33"/>
    <path fill="#7c9977" d="M99 42l45 13v18l-45-2Z"/>
    <path fill="#213b36" d="M102 47l30 9v14l-30-1Z"/>
    <path stroke="#749679" stroke-width="2" d="M112 49v20m9-17v17"/>
    <path d="M125 42l7 2v5l-7-2Z" fill="#ffecb1"/>
    <path fill="#edda9e" d="M10 76l85-3 53 3-1 3-54-2-83 3Z"/>
    <path fill="#72a15e" d="M0 81l160-4v43H0Z"/>
    ${dots(0, 83, 157, 5, '#2e664d', 1.4)}
    <path fill="#32614a" d="M0 119V98l77-12-18 9 70-13 31 2v36Z"/>
    <path fill="#e3d9a8" d="M29 120l51-40h12l-22 40Z"/>
    <path stroke="#192e2a" stroke-width="2.2" d="M42 111h36M52 103h31m-22-7h25m-19-6h22m-16-5h19"/>
    <path fill="#244939" d="M84 87l21-2 17 4-12 1 19 3-37-1Z"/>
    <path d="M105 67v18m-9-7h18m-15 0v8m12-8v8" stroke="#372e21" stroke-width="1.7"/>
    <path d="M90 69l15-8 15 8Z" fill="#f5d79d"/>
    <path d="M93 69l12-8-5 8Zm17 0-5-8 14 8Z" fill="#db662e"/>
    <path d="M96 77h18" stroke="#ffd393" stroke-width="2"/>
    <path fill="#103431" d="M0 68l18 23-7-21 16 27 12-3-18 14 14 12H0ZM107 120l14-15 16 2 4-39 7 22 12-34v64Z"/>
    <path stroke="#69955f" stroke-width="2" d="M14 102L2 85m12 20 18-5m118-8-10 22m-2-7-13 4"/>`),

  '살인의-추억': sheet('#f5c26f', `
    ${dots(0, 1, 157, 6, '#bf662e', 1.3)}
    <circle cx="104" cy="28" r="22" fill="#fff4bd"/>
    <path stroke="#fff0b6" stroke-width="1.6" d="M0 25h32m8-5h34m-18 5h38m26-12h40M98 33h58"/>
    <path fill="#cd7330" d="M0 47l26-8 13 2 22-9 31 11 29-4 39-17v45H0Z"/>
    <path fill="#86502b" d="M0 45l19 3 17-7 36 13 26-11 24 10 38-9v22H0Z"/>
    <path fill="#60372c" d="M73 61l22-24 65-7v36H73Z"/>
    <path fill="#b67445" d="M85 64l11-29 42-4-1 33Z"/>
    <path d="M89 61V51a21 21 0 0 1 42 0v11" fill="#915030" stroke="#edac54" stroke-width="2"/>
    <path d="M87 48l10 2m-5-12 7 5m1-12 5 10m10-11-2 8m11-3-4 6m11-1-9 7m6 7h7" stroke="#e69a4d" stroke-width="1.8"/>
    <path fill="#362425" d="M94 63V51a16 16 0 0 1 32 0v12Z"/>
    <path fill="#211923" d="M99 64V53a13 13 0 0 1 26 0v11Z"/>
    <path fill="#de8834" d="M0 58l160 3v59H0Z"/>
    <path fill="#f8be54" d="M0 63l103-2L0 87Zm160 4-42-4 42 34Zm-44-2 19 55H96Z"/>
    <path stroke="#a45426" stroke-width="3" d="M-5 91L95 64m-102 40L99 65m-27 56 39-55m-5 56 8-55m32 55-29-56m44 39-41-40"/>
    <path fill="#fff1b3" d="M104 60h8l-16 12-27 19-17 29H7l47-38 34-12Z"/>
    <path fill="#df8d4b" d="M0 107l52-24 37-12-27 15-48 34H0Z"/>
    ${dots(2, 86, 43, 6, '#a25621', 1.5)}
    <path fill="none" stroke="#4c3022" stroke-width="2.5" d="M31 80L35 7M19 14l29 2m-25 4 23 1m20 45 1-33m-10 5h22"/>
    <path fill="none" stroke="#482a1d" stroke-width="1.3" d="M-6 2q12 11 41 13 14 20 32 23 54-10 101-32M-3 9q8 9 37 11 17 20 33 18 49-5 103-22"/>
    <path d="M48 19l5-3 5 3 7-2-7 6Zm17-6 5-2 4 2 6-2-6 5Z" fill="#764123"/>
    <path d="M54 114l8-10m9-10 4-4m6-5 5-4m-56 20 2-3m72-18-15 34m9-48-25 7" stroke="#ffdf7b" stroke-width="1.6"/>
    <path fill="#573121" d="M0 120V91l12 17-2-21 10 17 10-13-7 22 11 7ZM115 120l7-21 6 10 6-34 3 29 13-19-5 23 15-24v36Z"/>
    <path stroke="#f3bb49" stroke-width="2.5" d="M134 86l-4-6m4 2 4-9m1 20 7-10M15 91l-5-7m5 4 2-9"/>`),

  '올드보이': sheet('#522143', `
    <path fill="#311730" d="M0 0l81 54 79-54v120L82 73 0 120Z"/>
    <path fill="#763052" d="M0 0l81 51L160 0H0Z"/>
    <path fill="#d87664" d="M39 0h86L83 51Z"/>
    <path fill="#c44743" d="M0 120l81-56 79 56H0Z"/>
    <path fill="#681f3c" d="M16 120l63-51h8l58 51H16Z"/>
    <path fill="#8c3c58" d="M0 9l62 32v34L0 113Zm160 0-59 32v34l59 38Z"/>
    <path fill="#622744" d="M3 20l16 33L3 83-8 53Zm32 18 9 19-9 24-10-24Zm16 8 7 12-7 18-7-18Zm105-26-16 33 16 30 12-30Zm-31 18-10 19 10 24 10-24Zm-16 8-6 12 6 18 6-18Z"/>
    ${dots(5, 46, 150, 9, '#fba861', 1.3)}
    <path fill="#251526" d="M13 27l17 9v57l-17 11Zm30 14 8 4v37l-8 5Zm104-14-17 9v57l17 11Zm-30 14-8 4v37l8 5Z"/>
    <path stroke="#dc795e" stroke-width="2" d="M11 26l19 10m11 4 10 5m98-19-19 10m-11 4-10 5"/>
    <path stroke="#d79564" stroke-width="1.4" d="M0 106l62-35m98 35-59-35M0 17l62 29m98-29-59 29"/>
    <path fill="#d26d4b" d="M21 42l5 1v6l-5-1Zm118 0-5 1v6l5-1ZM26 65h4v2h-4Zm108 0h-4v2h4Z"/>
    <path d="M35 47l4 6-3 9-5-8Zm90 0-4 6 3 9 5-8Z" fill="#ffc778"/>
    <path d="M36 60v7m88-7v7" stroke="#df8056" stroke-width="1.5"/>
    <path fill="#532141" d="M59 31h45v51H59Z"/>
    <path fill="#38182f" d="M63 36h37v45H63Z"/>
    <path fill="#ffd989" d="M67 39h29v42H67Z"/>
    <path fill="#20152b" d="M67 39l19 6v34l-19 5Z"/>
    <path d="M70 47l12 2v9l-12-1Zm0 17 8-1v12l-8 2Z" fill="#3e1c35"/>
    <circle cx="82" cy="63" r="2" fill="#fcc574"/>
    <path fill="#ffa250" d="M85 80h11l46 40H51Z"/>
    <path fill="#ffcf75" d="M86 80h10l15 40H73Z"/>
    ${dots(19, 93, 124, 10, '#591638', 1.3)}
    <path stroke="#e98047" stroke-width="1.5" d="M32 116l39-30m65 31-36-32M73 95h4m-9 5h5m-13 6h7"/>
    <path fill="#24132d" d="M79 0h3v11h-3ZM61 15q20-15 39 0v4H61Z"/>
    <ellipse cx="80.5" cy="19" rx="19.5" ry="4.2" fill="#ffe19d"/>
    <path stroke="#110f1f" stroke-width="1.5" d="M80 25v3m-7 1h15"/>
    <ellipse cx="80" cy="30" rx="8" ry="1.5" fill="#f6cb85"/>`),

  '시': sheet('#eadfbe', `
    <circle cx="116" cy="32" r="22" fill="#d44a33"/>
    ${dots(84, 14, 75, 5, '#faf1d2')}
    <path d="M0 66Q41 44 65 52T104 54T160 45V90H0" fill="#6d8c7a"/>
    <path d="M0 59Q47 69 93 56T160 63V120H0" fill="#316c65"/>
    <path d="M0 81q57-25 160-12v51H0" fill="#739e92"/>
    <path d="M0 85l121-13-53 10 58-2-135 31m96-15 80-12-3 3m-104 23 106-12M0 69h53m55 4h28M76 95h33" fill="none" stroke="#d8dfc7" stroke-width="2"/>
    <path d="M-12 127Q24 46 78 16M7 92Q30 73 83 65M26 62Q45 40 37-1M27 88q26-5 36-35" fill="none" stroke="#133931" stroke-width="3"/>
    <path d="M13 79Q-3 66 5 45q17 15 8 34M47 42Q46 16 31 12q-1 19 16 30M38 75Q54 50 79 54 65 71 38 75M65 25Q65 5 91 5 88 20 65 25M18 92Q30 72 67 94 37 107 18 92" fill="#225444"/>
    ${flower(24, 32, 1.08)}${flower(70, 27, .82)}${flower(77, 67, .71)}${flower(17, 74, .44)}${flower(107, 111, .35)}`),

  '라디오-스타-영화': sheet('#eda84f', `
    ${dots(0, 0, 155, 8, '#a8312d', 1.3)}
    <path fill="none" stroke="#a43f2f" stroke-width="2.2" d="M32 9q-19 3-20 22M34 16Q21 18 20 31m112-12q11 1 14 15m-16-21q18 1 23 20"/>
    <circle cx="112" cy="42" r="33" fill="#ffe2a1"/>
    <path d="M0 67l56-27 59 33 45-29v76H0" fill="#c95132"/>
    <path d="M0 60l59 24 46-18 55 23v31H0" fill="#12505d"/>
    <path d="M54 30L140 1" stroke="#183743" stroke-width="3"/>
    <path d="M44 28v-4h18v4m42 1v-5h17v5" fill="#183743"/>
    <rect x="21" y="27" width="118" height="71" rx="8" fill="#183743"/>
    <rect x="28" y="34" width="104" height="56" rx="5" fill="#e8ddaf"/>
    <circle cx="57" cy="62" r="22" fill="#315861"/>
    <path d="M38 53h38m-38 6h38m-38 6h38m-38 6h38" stroke="#edcd88" stroke-width="2"/>
    <path d="M85 47h42" stroke="#163846" stroke-width="9"/>
    <path d="M114 40v14" stroke="#e54027" stroke-width="3"/>
    <circle cx="95" cy="72" r="12" fill="#24434a"/>
    <circle cx="95" cy="72" r="7" fill="#c32f26"/>
    <circle cx="119" cy="72" r="5" fill="#183743"/>
    <path d="M27 99h13m79 0h13" stroke="#132536" stroke-width="5"/>
    <path d="M84 52h42" stroke="#b76f4d" stroke-dasharray="1 3" stroke-width="3"/>
    <path d="M95 72l-3-7" stroke="#fff5c9" stroke-width="1.7"/>
    ${dots(22, 104, 123, 5, '#ffe1a7', 1.3)}`),

  '완득이': sheet('#de9b64', `
    ${dots(0, 1, 154, 10, '#923c31', 1.4)}
    <path fill="#c75d42" d="M-6 73l39-42 26 24 37-16 12 13 52-32v84H0Z"/>
    <circle cx="112" cy="41" r="27" fill="#fbe6aa"/>
    <path d="M0 78h20V50h26V29h22v50h24V45h27v26h41v49H0" fill="#85472c"/>
    <path d="M0 63h54v20h53V56h53v64H0" fill="#25283b"/>
    <path d="M28 65V20m-15 9h29m83 28V27m-9 3h18M0 18q66 42 125 13l37 2" fill="none" stroke="#25283b" stroke-width="3"/>
    <path d="M14 75h29v20H14zm104-9h19v12h-19z" fill="#ecdca2"/>
    <path d="M30 75v19m-17-8h32" stroke="#343245" stroke-width="2"/>
    <path stroke="#ffc582" stroke-width="4" stroke-dasharray="6 5" d="M63 52h26m-25 7h17m-12 12h18m-73 40h22m61-9h39"/>
    <path stroke="#241b2f" fill="none" stroke-width="2" d="M66 79V18m-13 8h31m-18 0L30 63M109 3V57m0-24 21-2M0 24q94 57 160-5"/>
    <path d="M56 36l8 2-1 9-10-3zm21 4 9-1v10h-8z" fill="#ece0ba"/>
    <path d="M93 39h7l2 10h-9z" fill="#b73526"/>`),

  '7번방의-선물': sheet('#234358', `
    ${dots(1, 4, 157, 20, '#c2d5b9', 1.2)}
    <path d="M22 16h113v49H22Z" fill="#162e40"/>
    <path d="M23 64l107-4-40 60H0Z" fill="#40717c"/>
    <path d="M24 19h110v45H24z" fill="#95c6c5"/>
    <circle cx="90" cy="41" r="19" fill="#f3d786"/>
    <path d="M24 55L71 35l63 24v5H24" fill="#6e9187"/>
    <path d="M39 16v51m26-51v51m26-51v51m26-51v51" stroke="#243c4a" stroke-width="5"/>
    <path stroke="#182e40" stroke-width="4" d="M15 66h130"/>
    <path fill="#c3d7c7" d="M16 68h100l-21 9H7Z" opacity=".2"/>
    <path d="M65 110Q102 77 98 18" stroke="#f7e8b9" stroke-width="1.5" fill="none"/>
    <path d="M77 80L61 60l7 26-33-5 32 12 16-2 17-18" fill="#fff7db"/>
    <path d="M51 86l15 9 17-4-16 2" fill="#c48146"/>
    <path d="M77 80l-4 9 27-16-16 14" fill="#eda857"/>
    <path stroke="#d5d5b6" stroke-width="1.3" d="M103 86l20-8m-7 9 14-2m-22-4 8-6"/>`),

  '국제시장': sheet('#cfb18a', `
    ${dots(3, 3, 156, 11, '#94724e', 1.6)}
    <path d="M2 39h30m82-21h46M89 33h38" stroke="#f9edbb" stroke-width="1.7"/>
    <circle cx="67" cy="42" r="24" fill="#f6e3ad"/>
    <path d="M0 66l56-18 43 6 62-24v90H0" fill="#3c675c"/>
    <path d="M0 69h160v51H0" fill="#2d626e"/>
    <path d="M13 74l107-3 30-12-15 24H36z" fill="#1c3442"/>
    <path d="M44 70V56h58v15m-51-15V40h31v16" fill="#f9e3aa"/>
    <path d="M52 63h47m-42-17h20" stroke="#192f3e" stroke-dasharray="4 4" stroke-width="4"/>
    <path d="M17 19v53m9-38h-17m8 0L97 66M89 58V20l31 44" fill="none" stroke="#1c3442" stroke-width="2"/>
    <path d="M54 98h105m-135 9h82m-99-16h62" stroke="#d7dbb8" stroke-width="3"/>
    <path fill="#a94532" d="M89 19h15l-4 6 4 3H89Zm-68 53h118l-7 5H27Z"/>
    <path stroke="#cfbd87" stroke-width="1.7" d="M13 86h39m63 3h37m-80 4H39"/>
    ${dots(22, 111, 127, 3, '#f9e3b9', 1.4)}`),

  '아이-캔-스피크-2017년-영화': sheet('#e6b17c', `
    ${dots(1, 1, 159, 6, '#985944', 1.2)}
    <path fill="none" stroke="#36715d" stroke-width="3" d="M3 16H155M0 97H158"/>
    <path d="M0 19h160v79H0" fill="#326953"/>
    <path d="M35 38l9-9 5 7 10-9M65 29h17M65 34h12" fill="none" stroke="#e3d9ac" stroke-width="2"/>
    <path d="M17 90l49-15 78 13-65 22z" fill="#c88952"/>
    <path d="M23 46l55 15 55-15v38l-55 18-55-19z" fill="#f7eacc"/>
    <path d="M78 61v41" stroke="#ba8a5c" stroke-width="3"/>
    <path d="M36 57l30 8M36 64l30 8M36 71l30 8m22-15 30-9M88 71l30-8M88 78l30-8" stroke="#615e4c" stroke-width="2"/>
    <path d="M104 83l27-61 8 5-28 60-9 8" fill="#e45332"/>
    <path d="M4 90h18m13-52 20 6 59-9" stroke="#f0dcaf" stroke-width="1.3" fill="none"/>
    <path fill="#f7ddb3" d="M131 22l7 4-3 7-7-4Zm-29 71 2-12 7 5Z"/>
    <path d="M103 89l3 1-5 6Z" fill="#243833"/>
    <path d="M122 93h21" stroke="#7b5135" stroke-width="3"/>
    ${dots(1, 108, 156, 4, '#985944', 1.35)}`),

  '극한직업': sheet('#edbd74', `
    ${dots(3, 1, 153, 11, '#b75134', 1.4)}
    <path d="M16 10h127v14H16Z" fill="#933c24"/>
    <path d="M20 38h120v82H20z" fill="#d04b29"/>
    <path d="M28 52h57v62H28zm67 0h37v62H95z" fill="#214c49"/>
    <path d="M46 52v64M68 52v64M28 77h58M97 76h38" stroke="#efcd86" stroke-width="3"/>
    <path d="M25 15h110l17 30H7z" fill="#f6dfa7"/>
    <path d="M30 15L20 46m32-31-8 32m31-32-3 31m26-31 3 31m19-31 10 30" stroke="#c33a25" stroke-width="13"/>
    <path d="M39 104h40" stroke="#eda94f" stroke-width="4"/>
    <circle cx="102" cy="86" r="3" fill="#efd693"/>
    <circle cx="55" cy="72" r="19" fill="#fadb91" stroke="#cc492c" stroke-width="3"/>
    <path d="M61 68l6-6m-4-1 3 3 2 2" stroke="#fefff5" stroke-width="4" stroke-linecap="round"/>
    <path fill="#a93f20" d="M64 69C54 73 56 91 43 81S47 65 60 65Z"/>
    <path d="M46 71l6-2m-7 6h2" stroke="#ed8f39" stroke-width="2" stroke-linecap="round"/>
    <path d="M84 83l-8 5M40 55l-6 3m73 24 20-11" stroke="#5b9c89" stroke-width="2"/>
    <path d="M3 116h154" stroke="#6e321f" stroke-width="5"/>`),

  '하녀': sheet('#d7c4a7', `
    ${dots(1, 3, 155, 10, '#855e46', 1.45)}
    <circle cx="52" cy="48" r="37" fill="#bf4b36"/>
    <path d="M160 17H138v13h-22v15H94v15H72v15H50v15H28v15H6v15h154" fill="#202521"/>
    <path d="M158-16L0 89m20 13V76m23 11V61m22 11V46m22 11V31m22 11V16m21 11V2" stroke="#202521" stroke-width="4"/>
    <path d="M90 74h58v44H90z" fill="#d3c6ac"/>
    <path d="M95 74v22m14-22v22m14-22v22m14-22v22" stroke="#29281e" stroke-width="7"/>
    <path d="M98 75v41m13-41v41m14-41v41m14-41v41" stroke="#323029" stroke-width="1"/>
    <path d="M20 17v32l13 8 13-8V17Zm-3 2h32" fill="#242825"/>
    <path fill="#fddaa1" d="M24 21h18v26l-9 6-9-6Z"/>
    <path d="M33-1v17m-12 19h24" stroke="#242825" stroke-width="2"/>
    <path d="M5 114h27m-4-15h27m-4-15h27m-4-15h27" fill="none" stroke="#b85738" stroke-width="1.5"/>`),

  '명량': sheet('#7198a1', `
    ${dots(0, 1, 158, 5, '#2e5962', 1.5)}
    <circle cx="102" cy="41" r="31" fill="#f1c792"/>
    <path d="M0 77L40 47 76 72l39-12 45-18v78H0" fill="#305562"/>
    <path d="M0 66l83 16 77-29v67H0" fill="#203847"/>
    <path d="M26 64h106l-17 25H47Z" fill="#321f1b"/>
    <path d="M35 53v12h88V53Z" fill="#a0462e"/>
    <path d="M32 53h95m-92 10h89" stroke="#30231c" stroke-width="3"/>
    <path d="M41 58h79" stroke="#eead57" stroke-width="5" stroke-dasharray="6 5"/>
    <path d="M51 53V16m47 37V8" stroke="#3c2720" stroke-width="3"/>
    <path fill="#f4e1ba" d="M42 25h27l-5 25H34Zm42-6h32l-5 31H77Z"/>
    <path d="M37 44h27m-26-6h28m-25-7h27m10 13h33m-32-6h33m-31-6h32m-31-6h32" stroke="#9b7c53" stroke-width="1.4"/>
    <path d="M52 21l-7 31m54-36-5 36" stroke="#52301f" stroke-width="2.2"/>
    <path fill="#642a1d" d="M59 53V43h28v10Z"/>
    <path fill="#341e1a" d="M53 42l17-5h6l17 5v3H53Z"/>
    <path d="M43 72h79" stroke="#c05b34" stroke-width="2.8"/>
    <path d="M47 70L32 89m30-19L47 92m30-22L62 96m30-26L77 100m30-30L92 98m30-28-15 23" stroke="#d1985c" stroke-width="2.4"/>
    <path d="M0 93q27-18 66 0t64-2 41-5M0 108q27-18 66 0t64-2 41-5" fill="none" stroke="#94c1b7" stroke-width="6"/>
    <path fill="#b53928" d="M98 8h31l-6 5 6 5H98ZM51 15h21l-4 4 4 3H51Z"/>
    <path d="M16 88l16-4m100-1 19-4M41 100l21-3m13 11 12 3" stroke="#f0e4cd" stroke-width="2"/>
    ${dots(15, 111, 132, 4, '#a7c4c2', 1.5)}`),

  '헤어질-결심': sheet('#7db2b2', `
    ${dots(3, 1, 151, 12, '#345868', 1.2)}
    <circle cx="37" cy="29" r="19" fill="#f4dfb2"/>
    <path d="M0 63l33-28 15 11L88 9l15 22 13-11 44 26v49H0" fill="#31636b"/>
    <path d="M0 48l62 21 63-42 35 19v74H0" fill="#183a4b"/>
    <path d="M0 74l121-9-81 15 114 5-37 11-56-3L0 102z" fill="#b9d6cd"/>
    <path d="M0 118l76-16 87 3" stroke="#628e9b" stroke-width="9" fill="none"/>
    <path d="M58 62l30-53-10 24 4-2-18 28Zm32-8 40-27-26 25 3-7Z" fill="#729c9e"/>
    <path d="M15 86l45-5-15 5 36 4H28Zm11 20 35-9-2 5 25-5-14 12Z" fill="#629899"/>
    <path stroke="#e6e8c2" stroke-width="1.4" d="M137 90l-12-2M28 78l14-3m40 6 8-2"/>
    <path d="M94 72l17-4-3 5Z" fill="#d95736"/>`),

  '오발탄': sheet('#c4c1b2', `
    ${dots(2, 1, 156, 8, '#5a594f', 1.3)}
    <path d="M-4 60l40-46L65 44l33-33 68 60v52H0" fill="#76796d"/>
    <path d="M0 59L24 43l23 10L74 30l31 20 17-8 45 12v66H0" fill="#343d38"/>
    <path d="M101 48L75 64l25 7L65 91l30 29H18l61-44L57 66z" fill="#d4c9ae"/>
    <path d="M24 18v72m-15-61h28M0 25l25 4 95 10 40-17" stroke="#142425" stroke-width="3" fill="none"/>
    <path d="M122 56h19v9h-19z" fill="#c34b36"/>
    <path stroke="#bcb496" stroke-width="3" stroke-dasharray="5 4" d="M14 64h32m66 16h23m-23 7h41"/>
    <path d="M43 122l26-30 3 6 17-21-15 35" fill="#a89778"/>
    <path d="M94 14h11v29H94Zm-57 4h7v19h-7Z" fill="#454539"/>
    <path d="M0 43q57 1 122 5t38 20" stroke="#3e4036" stroke-width="1.8" fill="none"/>
    <path d="M61 74l5 2 4 12-4 2Z" fill="#973926"/>`),

  '수상한-그녀': sheet('#e8906b', `
    <circle cx="56" cy="48" r="41" fill="#ffe1a0"/>
    ${dots(3, 5, 153, 13, '#ae343b', 1.3)}
    <path d="M0 79l18-14 30 12 19-10 24 11 39-23 30 11v54H0Z" fill="#af4c47"/>
    <path d="M0 91l70 5 90-19v43H0Z" fill="#66575b"/>
    <path d="M37 40V27h19v13m6 0 7-16h27l10 16" fill="#153f40"/>
    <rect x="29" y="35" width="106" height="61" rx="7" fill="#133d3b"/>
    <path fill="#e0cea6" d="M30 41q0-5 7-5h90q7 0 7 5v11H30Zm0 44h104v4q0 5-6 5H35q-5 0-5-5Z"/>
    <path stroke="#205555" stroke-width="5" d="M39 45h13m61 0h13"/>
    <circle cx="80" cy="65" r="27" fill="#1c3838"/>
    <circle cx="80" cy="65" r="22" fill="#5b9c87" stroke="#fae7b3" stroke-width="3"/>
    <circle cx="80" cy="65" r="15" fill="#194547"/>
    <circle cx="73" cy="56" r="6" fill="#e1e8cb"/>
    <circle cx="90" cy="72" r="2" fill="#ecc889"/>
    <circle cx="42" cy="64" r="4" fill="#db512e"/>
    ${flower(123, 30, .84)}${flower(134, 50, .48)}${flower(24, 83, .76)}`),

  '리틀-포레스트': sheet('#c0d2b1', `
    <circle cx="109" cy="26" r="18" fill="#fae5aa"/>
    <path fill="#718e72" d="M0 45l31-29 28 21L89 7l46 39 25-11v31H0Z"/>
    <path fill="#3f6f53" d="M0 32l42 16 12-5 18 17 55-30 33 10v22H0Z"/>
    <path fill="#d7ce73" d="M0 58l160-5v67H0Z"/>
    <path fill="#a5b761" d="M0 71l88-11 72 10v50H0Z"/>
    ${dots(2, 68, 156, 12, '#41694a', 1.6)}
    <path d="M0 100l46-23 64-9 50 11v41H0Z" fill="#629051"/>
    <path d="M43 60H112V44L88 29H57L43 45Z" fill="#f2e0a9"/>
    <path fill="#934532" d="M36 45l20-18h33L69 45Z"/>
    <path stroke="#442d1e" stroke-width="3.5" fill="none" d="M37 45h32l20-18 30 18M48 39V20"/>
    <path fill="#255448" d="M49 49h13v11H49Zm27-6h13v17H76Zm20 3h11v9H96Z"/>
    <path d="M79 60h10l-15 13 31 9-14 8H74l13-7-28-8Z" fill="#f4d881"/>
    <path fill="#29593e" d="M0 80l17 19Q9 71 31 61q5 18-4 28 16-15 30-9L44 99l46 5q15-36 53-31l-14 21 31-26v52H0Z"/>
    <circle cx="48" cy="92" r="14" fill="#c74430"/>
    <circle cx="25" cy="107" r="16" fill="#e56536"/>
    <path fill="#8eb24a" d="M25 95L12 87l12 2 8-10-1 12 9 3ZM48 84L35 78l11-2 4-8 3 9 9-1Z"/>
    <path stroke="#b9ca70" stroke-width="2" fill="none" d="M84 120q30-30 41-36m-32 26v-14m8 7 20-1"/>`),

  '공동경비구역-jsa': sheet('#90bcba', `
    <circle cx="79" cy="26" r="16" fill="#f8d28f"/>
    <path d="M0 47l32-34 47 36 38-27 43 17v41H0Z" fill="#4b796f"/>
    ${dots(2, 43, 156, 8, '#123c49', 1.4)}
    <path d="M0 45l51 12 31-9 26 8 52-26v53H0Z" fill="#254956"/>
    <path d="M0 67h160v53H0Z" fill="#c6bc9d"/>
    <path d="M0 74h160v6H0ZM0 112h160v8H0Z" fill="#808473"/>
    <path d="M80 67v53" stroke="#b04e39" stroke-width="3"/>
    <path d="M0 43l22-17h23l20 18v49H0ZM95 43l25-18h19l21 17v52H95Z" fill="#568e9f"/>
    <path d="M0 43h65V93H0Zm95 0h65v50H95Z" fill="#2e708e"/>
    <path d="M0 43h67M93 43h67" stroke="#182c39" stroke-width="5"/>
    <path d="M5 56h22v16H5Zm32 0h18v30H37Zm68 0h18v30h-18Zm28 0h22v16h-22Z" fill="#233d50"/>
    <path d="M9 60h14v8H9Zm128 0h14v8h-14Z" fill="#f2c383"/>
    <path d="M11 43l21-17h13l-21 17Zm108 0 12-16h8l9 16Z" fill="#8cb1b5"/>
    <path d="M3 46h61m33 0h62" stroke="#375563" stroke-width="4"/>
    <path d="M43 61h6m63 0h6M50 75h3m55 0h3" stroke="#d7ddbf" stroke-width="2.4"/>
    <path d="M64 83l-18 2 10 8 9-1Zm32 0 18 2-10 8-9-1Z" fill="#1b526d"/>
    <path d="M21 99h44m31 0h49" stroke="#3e595b" stroke-width="4"/>
    <path d="M60 63h40" stroke="#293a3d" stroke-width="2"/>
    <path d="M71 57v11m18-11v11" stroke="#1c393d" stroke-width="2"/>`),

  '시민-케인': sheet('#d5623f', `
    <circle cx="50" cy="39" r="29" fill="#f4ba6f"/>
    ${dots(0, 1, 158, 11, '#9a2b26', 1.4)}
    <path fill="#8d362a" d="M0 74V46h21V25h19v12h14V16h16v25h21V28h26v31h20V21h23v84Z"/>
    <path d="M0 98V29h17v17h7V35h14v12h63V24h6v-7h9V4h3v13h9v7h6v41h14V38h12v82H0Z" fill="#1f2829"/>
    <path stroke="#f7bc72" stroke-dasharray="5 5" stroke-width="4" d="M3 39h12m-12 8h12m-12 8h12m96-27h19m-13 8h11m23 14h14"/>
    <path d="M21 51l75-24 45 56-98 32Z" fill="#63392f"/>
    <g transform="rotate(-13 81 69)">
      <path d="M30 29h91l11 68-6 7H33Z" fill="#cba877"/>
      <path d="M25 26h95l5 74H31Z" fill="#f9e9bb"/>
      <path d="M33 32h79m-78 15h80m-78 5h79m-75 40h76" stroke="#292725" stroke-width="1.5"/>
      <path d="M34 39h79" stroke="#2a2928" stroke-dasharray="7 2 5 2 12 3" stroke-width="8"/>
      <path d="M37 57h42v29H40Z" fill="#9e4932"/>
      <circle cx="66" cy="68" r="8" fill="#e8b260"/>
      <path fill="#252f2c" d="M39 73l10-5 9 6 13-3 8 8v7H40Z"/>
      <path stroke="#302c28" stroke-width="2" d="M85 57h29m-29 5h30m-28 5h23m-23 5h28m-27 5h28m-28 5h17m-17 5h28"/>
    </g>`),

  '잔느-딜망': sheet('#99b7ad', `
    <path stroke="#638788" stroke-width="1.2" d="M14 0v90M31 0v89M48 0v88M65 0v87M82 0v86M99 0v85M116 0v84M133 0v83M150 0v82M0 11h160M0 28h160M0 45h160M0 62h160"/>
    <path d="M102 0h58v71h-58Z" fill="#2b5457"/>
    <path d="M107 0h53v65h-53Z" fill="#f8d8a0"/>
    <path fill="#cb7c56" d="M108 45l18-18 18 9v-9l16-14v52h-52Z"/>
    <path stroke="#2b5457" stroke-width="4" d="M129 0v68m-22-42h53"/>
    <path fill="#1f434b" d="M0 76h160v44H0Z"/>
    <path fill="#ede0b2" d="M0 79h160v19H0Z"/>
    <path d="M29 88h94" stroke="#1b363f" stroke-width="5"/>
    <path d="M42 44v32q0 12 13 12h40q13 0 13-12V44Z" fill="#a53427"/>
    <path d="M50 49h52v26q0 8-9 8H57q-7 0-7-8Z" fill="#e06132"/>
    ${dots(58, 67, 42, 5, '#963827', 1.45)}
    <path d="M39 45q36-27 73 0Z" fill="#c9472f"/>
    <path d="M37 45h77M41 56H29v6h15m62-6h15v6h-14M69 31h13M73 33h6" stroke="#27393a" stroke-width="4" fill="none"/>
    <path d="M58 54v18m0-45q-10-7-3-14 3-4 0-12m32 25q-7-6-3-12" stroke="#fff2c7" stroke-width="3" fill="none"/>
    <path d="M0 104h160v16H0Z" fill="#54817a"/>
    <path d="M52 105v15m57-15v15M15 112h21m34 0h21m33 0h21" stroke="#1f434b" stroke-width="4"/>`),

  '현기증': sheet('#e56442', `
    ${dots(1, 2, 156, 40, '#862e37', 1.5)}
    <g transform="rotate(-17 80 60)">
      <path d="M-12 0h184v124H-12Z" fill="#722d35"/>
      <path d="M1 6h158v108H1Z" fill="#211c2a"/>
      <path d="M1 6h158l-28 20H29Z" fill="#ffdfa2"/>
      <path d="M1 6l28 20v68L1 114Z" fill="#598d80"/>
      <path d="M159 6l-28 20v68l28 20Z" fill="#8ab59c"/>
      <path d="M1 114l28-20h102l28 20Z" fill="#d39863"/>
      <path stroke="#362038" stroke-width="2.5" d="M15 6l23 20M34 6l16 20M55 6l9 20M80 6v20M105 6l-9 20M126 6l-16 20M145 6l-23 20M15 114l23-20M34 114l16-20M55 114l9-20M80 114V94M105 114l-9-20M126 114l-16-20M145 114l-23-20M1 21l28 14M1 39l28 8M1 60h28M1 81l28-8M1 99l28-14M159 21l-28 14M159 39l-28 8M159 60h-28M159 81l-28-8M159 99l-28-14"/>
      <path d="M29 26h102v68H29Z" fill="none" stroke="#ec573e" stroke-width="4"/>
      <path d="M41 34h78l-15 10H57Z" fill="#ffdfa2"/>
      <path d="M41 34l16 10v32L41 86Z" fill="#598d80"/>
      <path d="M119 34l-15 10v32l15 10Z" fill="#8ab59c"/>
      <path d="M41 86l16-10h47l15 10Z" fill="#d39863"/>
      <path stroke="#362038" stroke-width="1.6" d="M49 34l12 10m-1-10 8 10m5-10 3 10m10-10-3 10m16-10-6 10m18-10-12 10M49 86l12-10m-1 10 8-10m5 10 3-10m10 10-3-10m16 10-6-10m18 10-12-10M41 42l16 7M41 53l16 3M41 67l16-3M41 78l16-7M119 42l-15 7M119 53l-15 3M119 67l-15-3M119 78l-15-7"/>
      <path d="M57 44h47v32H57Z" fill="none" stroke="#ec573e" stroke-width="2.5"/>
      <path d="M64 49h32v22H64Z" stroke="#701c2e" stroke-width="2" fill="#618c7d"/>
      <path d="M65 50h30l-6 5H71Z" fill="#ffe39c"/>
      <path d="M71 55h18v10H71Z" stroke="#e45f3b" stroke-width="2" fill="#22192a"/>
    </g>`),

  '2001-스페이스-오디세이-2': sheet('#162033', `
    <circle cx="131" cy="32" r="48" fill="#cd593c"/>
    <path fill="#ec995d" d="M91 5q28 26 85 27v14q-54-5-91-28Zm-7 39q34 17 76 14l-8 10q-39 3-63-11Z"/>
    ${dots(95, 7, 63, 17, '#ffcd87', 1.15)}
    <ellipse cx="134" cy="46" rx="13" ry="5" transform="rotate(13 134 46)" fill="#9e3a33"/>
    <path d="M9 51h8m-4-4v8m18-45h4m-2-2v4m14 23h2m10-11h3m13-13h2m-71 9h3m105 60h4m-2-2v4m31 8h2m-38 2h2m-58-20h3" stroke="#faf0cb" stroke-width="1.6"/>
    <path d="M0 78q65-10 127 42H0Z" fill="#78bab6"/>
    <path d="M0 85q59-10 111 35H0Z" fill="#28516b"/>
    <path d="M0 97l25 3 15-9 21 10-7 4 26 7-7 8H0Z" fill="#18314a"/>
    <g transform="rotate(-26 80 62)">
      <ellipse cx="80" cy="62" rx="57" ry="17" stroke="#293140" stroke-width="11" fill="none"/>
      <path d="M80 47v33m-55-19h109" stroke="#dfcdad" stroke-width="3"/>
      <ellipse cx="80" cy="60" rx="57" ry="17" stroke="#faf1cf" stroke-width="7" fill="none"/>
      <ellipse cx="80" cy="60" rx="57" ry="17" stroke="#716561" stroke-width="7" stroke-dasharray="1 11" fill="none"/>
      <rect x="73" y="43" width="14" height="31" rx="5" fill="#8b887b"/>
      <path d="M73 49q6-8 14 0v7H73Z" fill="#f4eed3"/>
      <path d="M74 61h12" stroke="#c0482d" stroke-width="3"/>
    </g>`),

  '대부': sheet('#242629', `
    <path fill="#6b3a2e" d="M0 94L160 74v46H0Z"/>
    <path d="M88 0h62v74l-62 8Z" fill="#bc7137"/>
    <path d="M93 54l18-20 13 11 8-19 18 8v40l-57 7Z" fill="#774227"/>
    <path d="M122 0v76M90 29h63" stroke="#37271d" stroke-width="5"/>
    ${dots(1, 93, 157, 9, '#f1a54f', 1.3)}
    <ellipse cx="85" cy="96" rx="59" ry="9" fill="#372323"/>
    <circle cx="104" cy="69" r="26" fill="#b14520"/>
    <circle cx="108" cy="66" r="22" fill="#dc711e"/>
    <circle cx="64" cy="70" r="32" fill="#c3511e"/>
    <circle cx="71" cy="64" r="25" fill="#ed9026"/>
    ${dots(46, 62, 44, 10, '#a53619', 1.5)}
    <path fill="#ffbf55" d="M75 43q20 3 18 21L82 49Z"/>
    <path d="M66 44Q55 18 17 22q22 26 49 22m-1 0q8-29 41-34-11 32-41 34M102 48Q104 29 84 33l18 15" fill="#68824b"/>
    <path fill="none" stroke="#a6ae5c" stroke-width="1.5" d="M33 28l31 16 28-23m-27 24-1-17"/>
    <path d="M73 106l52-33q12 37-52 33" fill="#ffd18b"/>
    <path d="M80 104l41-26q7 26-41 26" fill="#f18429"/>
    <path d="M101 91l-1 11m1-11 12 7m-12-7 19-2" stroke="#ffd98b" stroke-width="2"/>`),

  '쇼생크-탈출': sheet('#152d39', `
    <path stroke="#40606a" stroke-width="1.5" d="M0 11h160M0 24h160M0 37h160M0 50h160M0 63h160M0 76h160M0 89h160M0 102h160M0 115h160M17 11v13m0 13v13m0 13v13m0 13v13m122-91v13m0 13v13m0 13v13m0 13v13"/>
    <path fill="#4e777d" d="M22 103V58a58 58 0 0 1 116 0v45Z"/>
    <path fill="#1f4351" d="M32 103V58a48 48 0 0 1 96 0v45Z"/>
    <path fill="#96c4b7" d="M42 96V58a38 38 0 0 1 76 0v38Z"/>
    <circle cx="78" cy="68" r="24" fill="#f6e8b0"/>
    <path fill="#617a66" d="M42 72l15-8 12 11 24-8 12 4 13-10v33H42Z"/>
    <path fill="#c6d6b0" d="M42 78h76v17l33 25H7l35-25Z"/>
    <path fill="#437481" d="M42 83h56l-38 5 38 3-33 4-44 25H6l36-24Zm70 11h5l33 26H60l48-7-32-5 48-3Z"/>
    ${dots(46, 92, 67, 4, '#f3e6a2', 1.5)}
    <path fill="#183341" d="M58 39q11-6 22 3 4-9 20-9-13 6-18 17-9-8-24-11M85 57q7-6 13-1 4-7 11-4-6 1-9 8Z"/>
    <path stroke="#8fbebb" stroke-width="1.7" d="M20 4L10 24M38 9l-6 12M16 41L2 68m34-12-11 22m126-34-12 22M126 3l-5 10m20 8-7 13m-4 46-6 12M24 84L8 116m143-40-8 16"/>`),

  '대부-2': sheet('#efac61', `
    <circle cx="95" cy="36" r="26" fill="#ffdfa1"/>
    ${dots(1, 1, 157, 7, '#b05938', 1.3)}
    <path fill="#bf5e32" d="M0 61l32-33 25 17 13-8 25 19 65-35v59H0Z"/>
    <path fill="#794539" d="M0 37l54 18 28-9 28 16 50-19v32H0Z"/>
    <path fill="#324949" d="M0 52l42 3 12 5 46-2 60-13v27H0Z"/>
    <path fill="#cf6933" d="M0 68h160v52H0Z"/>
    <path fill="#f4b461" d="M69 68h59l-43 8 48 2-28 5 20 4-44 10 56 4-80 19H23l44-16-22-6 40-14-18-7 21-5Z"/>
    ${dots(18, 88, 134, 9, '#9d4024', 1.5)}
    <path stroke="#ffe09b" stroke-width="2" d="M55 72h40m20 2h21M63 91h62m-53 6h16m-48 6h29"/>
    <path fill="#342a2e" d="M38 69q31 11 86-2l-15 18H53Z"/>
    <path d="M44 75q33 11 74-2" fill="none" stroke="#ad4b29" stroke-width="2"/>
    <path fill="#2b3531" d="M48 91l29 1-16 3Zm29-4h40l-7 4H94Z"/>
    <path stroke="#202d31" stroke-width="2.5" d="M68 68l56 26M95 67L57 84"/>
    <path fill="#3f3024" d="M102 86l26 6-3 6Z"/>
    <path d="M0 21l8 6L17 0l10 31-6-2 16 28-10-4 12 20H20l9 11H14l10 24 47 12H0ZM160 29l-18 31 6-2-15 19 9-2-12 21 16-4-31 28h45Z" fill="#192d2e"/>
    <path d="M18 105V33h4l1 70Zm124-27 15-41-13 47Z" fill="#192d2e"/>
    <path d="M21 99l13 4m-18-7 9 9m126-30-7 13M9 40l8 20" stroke="#42635a" stroke-width="1.7"/>`),
}

export const artSlugs = Object.freeze(Object.keys(plates))

const extras = [
  // Film projector
  sheet('#df9958', `
    <circle cx="113" cy="36" r="32" fill="#f6d496"/>
    ${dots(1, 2, 158, 9, '#9c4f34', 1.3)}
    <path fill="#8b402b" d="M0 88l36-15 67 16 57-24v55H0Z"/>
    <path fill="#fdf1bd" d="M108 65l52-32v64L108 77Z"/>
    <path d="M17 98h105v10H17Z" fill="#182e33"/>
    <path d="M49 85v13m33-13v13m10-27h28" stroke="#1f373e" stroke-width="13"/>
    <path fill="#355958" d="M111 62l12-4v26l-12-4Z"/>
    <rect x="34" y="50" width="66" height="41" rx="6" fill="#224245"/>
    <path d="M44 62h44M44 69h19m-19 7h19" stroke="#8eb9a8" stroke-width="3"/>
    <circle cx="82" cy="76" r="6" fill="#e96231"/>
    <path d="M43 34l15 28m31-31L74 62" stroke="#152a32" stroke-width="9"/>
    <g fill="#d99b65" stroke="#172d32" stroke-width="5">
      <circle cx="43" cy="34" r="20"/>
      <circle cx="89" cy="31" r="22"/>
    </g>
    <path d="M43 17v34M27 34h32M89 11v40M70 31h38m-2 15-33-31m1 32 31-32M31 22l24 24m0-24L31 46" stroke="#172d32" stroke-width="3"/>
    <circle cx="43" cy="34" r="7" fill="#172d32"/>
    <circle cx="89" cy="31" r="7" fill="#172d32"/>
    <circle cx="43" cy="34" r="3" fill="#e7d9aa"/>
    <circle cx="89" cy="31" r="3" fill="#e7d9aa"/>`),

  // Cinema
  sheet('#5a2231', `
    <path fill="#2c1c2c" d="M12 4h136v90H12Z"/>
    <path fill="#fae1b7" d="M23 18h114v59H23Z"/>
    <circle cx="92" cy="44" r="16" fill="#f2ac5e"/>
    <path fill="#6b9384" d="M23 54l35-23 29 26 38-17 12 9v28H23Z"/>
    <path fill="#335463" d="M23 55l54 14 60-18v25H23Z"/>
    ${dots(25, 64, 110, 4, '#d7e1b6', 1.4)}
    <path fill="#bf412c" d="M0 0h52Q43 45 14 57L32 95H0Zm160 0h-52q9 45 38 57l-18 38h32Z"/>
    <path fill="none" stroke="#822438" stroke-width="4" d="M22 0Q20 34 9 57l4 34M39 0Q34 34 11 57l13 34M138 0q2 34 13 57l-4 34M121 0q5 34 28 57l-13 34"/>
    <path stroke="#f1b661" stroke-width="4" d="M1 57h15m128 0h15"/>
    <path fill="#a13332" stroke="#371828" stroke-width="3" d="M0 104V94a15 12 0 0 1 30 0v10m5 0V94a15 12 0 0 1 30 0v10m5 0V94a15 12 0 0 1 30 0v10m5 0V94a15 12 0 0 1 30 0v10m5 0V94a15 12 0 0 1 30 0v10"/>
    <path fill="#31192a" d="M-14 120v-10a19 14 0 0 1 38 0v10m3 0v-10a19 14 0 0 1 38 0v10m3 0v-10a19 14 0 0 1 38 0v10m3 0v-10a19 14 0 0 1 38 0v10m3 0v-10a19 14 0 0 1 38 0v10"/>`),

  // Clapperboard
  sheet('#97b5a0', `
    <circle cx="64" cy="57" r="44" fill="#f2dfaa"/>
    ${dots(4, 1, 150, 11, '#4c7e72', 1.4)}
    <path fill="#578973" d="M0 58l43 21 70-14 47-32v87H0Z"/>
    <path fill="#26525a" d="M0 83l96 7 64-22v52H0Z"/>
    <path d="M54 105l98-17 8 32H81Z" fill="#203741"/>
    <g transform="rotate(-8 80 75)">
      <path d="M29 44h102v57H29Z" fill="#162d37"/>
      <path fill="#fff1c5" d="M29 44h15l12 14H41Zm30 0h15l12 14H71Zm30 0h15l12 14h-15Zm30 0h12v14h-1Z"/>
      <path stroke="#e7dbb8" stroke-width="2" d="M38 70h84M38 83h84M67 70v23m27-23v23"/>
      <g transform="rotate(-12 29 44)">
        <path d="M29 30h102v14H29Z" fill="#192c36"/>
        <path fill="#fff1c5" d="M39 30h15L42 44H29Zm30 0h15L72 44H57Zm30 0h15l-12 14H87Zm30 0h2v14h-14Z"/>
      </g>
      <circle cx="35" cy="44" r="6" fill="#d85535"/>
    </g>`),
]

function extraFor(slug) {
  let hash = 0
  for (const char of slug) hash = (Math.imul(31, hash) + char.codePointAt(0)) >>> 0
  return extras[hash % extras.length]
}

export function printFor(slug) {
  const key = typeof slug === 'string' ? slug : ''
  const artwork = Object.hasOwn(plates, key) ? plates[key] : extraFor(key)
  return `<svg class="print" viewBox="0 0 160 120" width="160" height="120" xmlns="http://www.w3.org/2000/svg" preserveAspectRatio="xMidYMid slice" aria-hidden="true">${artwork}</svg>`
}

// Define the miniature once, even when it occurs in every measured answer.
export function contactPlate(slug) {
  return Object.hasOwn(plates, slug) ? `<svg width="0" height="0" aria-hidden="true" class="plate">
    <symbol id="weekly-print" viewBox="0 0 160 120">${plates[slug]}</symbol></svg>` : ''
}
