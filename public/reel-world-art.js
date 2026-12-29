export function worldPrints(sheet, dots) {
  return {
    '아바타': sheet('#1f4573', `
      <path fill="#237d99" d="M42 0h71L91 47l23 68H31l36-68Z"/>
      ${dots(51, 3, 56, 11, '#6bdacf')}
      <path d="M0 0h47L31 16l17 35-6 17 14 24H0ZM160 0h-36l-15 9 9 28-21 38 20-13-17 29h60Z" fill="#142550"/>
      <path fill="none" stroke="#37a4b8" stroke-width="2" d="M14 15Q71-13 51 61M0 44Q36 9 42 74M134 0q-6 24-23 57m37-57q-19 40-12 59"/>
      <path fill="#ee829e" d="M21 63q6-33 40-22l-16 8Zm81-15q14-28 42-11l-21 3Z"/>
      <path fill="#6bdacf" d="M4 82Q27 48 63 78Q29 65 4 82m91-8q15-30 48-27-37 12-48 27"/>
      <path fill="none" stroke="#d9ffce" stroke-width="2" d="M77 111Q99 85 80 60M38 45l-5 17m13-20-1 7m77-13 1 16m6-18 4 5"/>
      <path fill="#6bdacf" d="M81 66Q48 53 58 27q14 8 23 39Q73 27 94 15q5 31-13 51m0 0q8-20 30-23-6 19-30 23"/>
      <path fill="#d9ffce" d="M81 66Q61 37 77 27l5 23 11-7Zm1 2q7-8 8 1-4 10-8-1"/>
      <path fill="#142550" d="M0 66q24 10 42 26L24 72q27 4 53 28l-8-18 25 10q12-23 44-22l-17 14 39-18v54H0Z"/>
      ${dots(8, 99, 143, 7, '#37a4b8', 1.6)}
      <path fill="none" stroke="#d9ffce" stroke-width="3" stroke-linecap="round" stroke-dasharray=".1 10" d="M16 84q24-21 57 3m29-4 48-27M51 25l3-24"/>`),

    '동경-이야기': sheet('#f4cd94', `
      <circle cx="99" cy="34" r="21" fill="#ffefbe"/>
      <path fill="#99766a" d="M0 52l20-9 21 3 22-16 22 18 9-3 22 8 21-10 23 4v18H0Z"/>
      <path fill="#547e7d" d="M0 56h160v26H0Z"/>
      <path fill="none" stroke="#f4cd94" stroke-width="2" d="M73 61h29m-8 5h33m-85 3h29m33 5h18M23 64h21"/>
      <path fill="#263f42" d="M40 57V23h5v34h8V33h4v24h4l-8 5H32l-8-6ZM106 51h15l-5 3h-6Z"/>
      <path fill="#ffefbe" d="M42 22q-3-17 46-10L62 15q-14 1-20 7"/>
      <path fill="#263f42" d="M0 0h160v7H0ZM0 66l32 10 34 6 58-7 36-16v61H0Z"/>
      <path fill="#99766a" d="M0 0h18v84H0Zm140 0h20v85h-20Z"/>
      <path fill="none" stroke="#263f42" stroke-width="4" d="M17 0v79M140 0v75M2 22h16M142 22h18M0 45h19M141 45h19M0 70h160"/>
      <path fill="#bd7045" d="M-7 91l174-12v41H0Z"/>
      ${dots(2, 99, 156, 7, '#99766a', 1.4)}
      <path fill="#263f42" d="M32 95l12-3 36 3-26 7Zm55-4 16-4 26 5-22 6Z"/>
      <path fill="#ffefbe" d="M43 74h26l-4 20H48Zm48-7h25l-2 22H95Z"/>
      <path fill="none" stroke="#547e7d" stroke-width="3" d="M44 80h24M46 86h21M92 73h24M93 79h22"/>`),

    '블레이드-러너': sheet('#122138', `
      <path fill="#306078" d="M0 35h16V12h9v40h8V24h25v37h12V12h14v34h6V30h16v11h6V16h9V4h17v39h22v77H0Z"/>
      ${dots(36, 27, 19, 10, '#80d0c0', 1.6)}
      ${dots(122, 6, 14, 12, '#ff9a61', 1.6)}
      <path fill="#122138" d="M0 26h20v17h17v25h28v33h24V50h30V29h10v27h11V10h20v110H0Z"/>
      <path fill="none" stroke="#e95843" stroke-width="4" d="M0 39h15v35M98 61h23v25h24V39M52 78h17"/>
      <path fill="none" stroke="#80d0c0" stroke-width="2" d="M22 50v51M28 50v51M34 50v51M128 67h22m-22 5h22M103 31v19M106 32v18"/>
      <path fill="#e95843" d="M0 104l78-18 82 14v2L71 94 0 110Zm114 9 46-7v14H92Z"/>
      <circle cx="78" cy="61" r="35" fill="#122138" stroke="#ff9a61" stroke-width="4"/>
      <circle cx="78" cy="61" r="26" fill="#306078" stroke="#e95843" stroke-width="3"/>
      <path fill="#80d0c0" d="M53 55q7-24 32-18L63 61Zm30 28 18-32q9 24-18 32Z"/>
      <circle cx="77" cy="61" r="14" fill="#122138"/>
      <path fill="#ff9a61" d="M65 60l17-10 7 12-17 10Z"/>
      <path fill="none" stroke="#b7e8cd" d="M10 2L3 18m45-9-7 16m36-24-14 32m39-19-9 20m28-26-17 39m48-33-9 19M11 81l-9 20m56-30-10 22m67-23-14 29m42-24-7 16M92 89l-9 21"/>`),

    '다크-나이트': sheet('#2d435b', `
      <path fill="#597b92" d="M0 7l80 65-16 7Zm160-6L80 72l18 9Z"/>
      <path fill="#c7ded9" d="M13 0h38l36 67-18 2ZM126 0h34L91 76l-18-3Z"/>
      ${dots(54, 5, 70, 10, '#91acb5', 1.3)}
      <path fill="#172b43" d="M0 25l24 3 6 24 25 3 5 26 14 2 4 37H0Zm160 16-30-7-3 16-13 4-9 30-21 9-6 27h82Z"/>
      <path fill="#070f22" d="M0 2l17 7 18 93 23 18H0Zm160 6-14 7-15 84-34 21h63Z"/>
      <path fill="none" stroke="#91acb5" stroke-width="2" d="M28 59l7 30m-1-29 6 28m1-24 6 28m73-31-6 25m13-33-7 32m13-18-5 21"/>
      <path fill="none" stroke="#e9aa64" stroke-width="3" d="M8 47l1 6m6 9 1 7m136-24-1 6m-7 25-1 5M53 76l1 5"/>
      <path fill="#070f22" d="M35 104h93v16H35Zm32 0 8-26 12 2 12 24ZM60 66l39-15 5 24-30 14Z"/>
      <path fill="#597b92" d="M58 63l40-16 5 14-38 18Zm13 20 33-13 1 4-33 13Z"/>
      <ellipse cx="79" cy="55" rx="22" ry="8" transform="rotate(-21 79 55)" fill="#c7ded9" stroke="#172b43" stroke-width="3"/>
      <path fill="none" stroke="#91acb5" stroke-width="3" d="M57 70l10 23h31l9-21m-26 22v10"/>`),

    '멀홀랜드-드라이브': sheet('#201a3b', `
      <path fill="#96385f" d="M0 52l22-11 41 2 62-14 35 4v87H0Z"/>
      <path fill="#52264e" d="M0 35l43 23 65-11 52 10v63H0Z"/>
      ${dots(8, 58, 137, 10, '#e68a79', 1.8)}
      <path fill="none" stroke="#ffd195" stroke-width="2" stroke-dasharray="5 7 2 9" d="M10 53l102 16 43-7M11 77l141-22M48 86l117-7"/>
      <path fill="#201a3b" d="M0 81l47-14 64 21 49-18v50H0Z"/>
      <path fill="#96385f" d="M11 120Q-2 90 66 87T97 73q39 9-19 19t30 28Z"/>
      <path fill="none" stroke="#ffd195" stroke-width="2" stroke-dasharray="10 4" d="M51 120Q10 98 70 90t29-16"/>
      <path fill="none" stroke="#14142d" stroke-width="8" d="M80 0v20"/>
      <path fill="#51799a" stroke="#14142d" stroke-width="6" d="M25 20Q80 12 135 20l-8 35H34Z"/>
      <circle cx="95" cy="34" r="12" fill="#ffd195"/>
      <path fill="#201a3b" d="M35 53l16-12 36 4 25-9 14 5-2 12Z"/>
      <path fill="#e68a79" d="M54 53l38-8-19 8Zm31-3 12-3 14 4Z"/>
      <path fill="none" stroke="#ffd195" stroke-width="3" d="M81 47h4m15 1h4"/>
      <path fill="none" stroke="#e68a79" stroke-width="2" d="M30 26l24-3m57 2h17M9 115l12-9m88-10 20-6"/>`),

    '데어-윌-비-블러드': sheet('#e8a142', `
      <circle cx="104" cy="50" r="35" fill="#ffe69e"/>
      ${dots(0, 2, 158, 8, '#bd572b', 1.5)}
      <path fill="#bd572b" d="M0 80l31-33 22 15 9-6 24 14 36-11 38-22v83H0Z"/>
      <path fill="#753934" d="M0 63l34 12 33 3 27 10 66-25v57H0Z"/>
      <path fill="#e8a142" d="M0 92l83-8 77 1v35H0Z"/>
      <path fill="none" stroke="#bd572b" stroke-width="3" d="M0 103l63-6m48-4 49-4m-67 24 52-7"/>
      <path fill="none" stroke="#261e25" stroke-width="4" d="M52 95l19-67h9l16 67M59 73h31M64 56h21M69 40h13"/>
      <path fill="none" stroke="#261e25" stroke-width="2" d="M53 92l37-19-26-17 18-16H69l16 16-26 17 36 19M61 50h27"/>
      <path fill="#261e25" d="M50 98h56l-7-5h30l22 7-45 3-30 9 33 2 21 6H26l40-17Zm60-27h28l7 20h-35ZM69 31Q67 8 27 8q23-8 44 10L56 0h12l8 16L84 0h14L80 19q14-13 32-8-29 4-32 20Z"/>
      <path fill="#ffe69e" d="M116 77h8v9h-8Zm-64 38 26-4-11 4Z"/>
      <path fill="none" stroke="#261e25" stroke-width="3" stroke-linecap="round" stroke-dasharray=".1 7" d="M35 16Q65 7 73 27m13-3q16-14 42-2"/>`),

    '쉰들러-리스트': sheet('#95998f', `
      ${dots(0, 2, 159, 14, '#474a46', 1.5)}
      <path fill="#474a46" d="M0 97L118 51l42 12v57H0Z"/>
      <path fill="#25292a" d="M13 40h134v25H13Z"/>
      <path fill="#f4eedc" d="M39 9l82-6v54H39Z"/>
      <path fill="#cfccbb" d="M39 9l82-6-13 5-65 6v34l-4 6Z"/>
      <path fill="none" stroke="#95998f" stroke-width="1.5" d="M48 16v33m62-37v34"/>
      <path fill="#25292a" d="M5 47h150v10H5ZM28 60h103l13 50H16Z"/>
      <path fill="#474a46" d="M20 76l15-22h90l14 22Zm9 6h102l4 19H24Z"/>
      <path fill="#cfccbb" d="M44 57h72L90 73H70Z"/>
      <path fill="none" stroke="#474a46" d="M55 58l16 12m-8-12 12 12m-3-12 6 12m2-12v12m9-12-5 12m13-12-9 12m16-12L91 70"/>
      <path fill="none" stroke="#923833" stroke-width="5" d="M37 65l43-11 43 11"/>
      <path fill="none" stroke="#25292a" stroke-width="11" stroke-linecap="round" d="M34 64h9m74 0h9"/>
      <path fill="none" stroke="#f4eedc" stroke-width="5" stroke-linecap="round" stroke-dasharray=".2 9" d="M36 86h91M32 93h96M61 100h46"/>
      <path fill="none" stroke="#cfccbb" stroke-width="3" d="M54 106h52M9 45V28h18M65 47h30"/>`),

    '반지의-제왕-왕의-귀환': sheet('#709397', `
      <path fill="#d8d5b1" d="M0 62l17-33 17 9 22-27 21 29 18-14 12 12 15-21 38 34v69H0Z"/>
      <path fill="#385667" d="M0 52l22-26-5 21 13-7 10 9 15-35-3 26 9-9 7 20 23-16-5 14 23 2 11-31 7 27 18-11 15 18v66H0Z"/>
      ${dots(2, 52, 155, 9, '#709397', 1.5)}
      <path fill="#23313e" d="M0 57l55 19 55-6 50-17v67H0Z"/>
      <path fill="#8b3830" d="M17 120l16-40 71-12 39 29-24 23Z"/>
      <path fill="#23313e" d="M50 120l26-19-47-6 62 1 37 24h-18l-26-15 6 15Z"/>
      <path fill="#b6783e" d="M42 81L27 39l27 19 5-25 19 22 20-24 6 27 26-22-17 48Z"/>
      <path fill="#f6cc65" d="M44 88L29 44l27 21 2-18 11 13 11-35 12 35 12-17-1 21 24-19-14 44q-36 12-69-1Z"/>
      <path fill="#b6783e" d="M45 69l9 6-7 3Zm35-29 9 26-9 16-9-16Zm34 28-2 9-9-2ZM44 81q35 11 71 0l-2 6q-37 11-68 0Z"/>
      <path fill="#8b3830" d="M80 57l5 9-5 8-5-8Z"/>
      <path fill="#d8d5b1" d="M80 14l2 11 8 2-8 1-2 10-2-10-7-1 7-2Z"/>`),

    '화양연화': sheet('#791e29', `
      <path fill="#263b36" d="M0 0h62v120H0ZM119 0h41v96h-41Z"/>
      <path fill="#a24c39" d="M14 0h26v86H14ZM118 0h5v91h-5Zm19 0h23v88h-23Z"/>
      ${dots(66, 0, 49, 16, '#ec9355', 1.5)}
      <path fill="#ec9355" d="M4 0h42v30L29 58H19L4 30Z"/>
      <path fill="#f5d79b" d="M17 0h17l-5 52H20Z"/>
      <path fill="none" stroke="#791e29" stroke-width="2" d="M5 12h40M4 23h42M10 35h32M15 47h17M25 56v15"/>
      <path fill="#476058" d="M0 84l160-14v50H0Z"/>
      <path fill="#263b36" d="M0 95l113-16 47 10v29H0Z"/>
      <ellipse cx="81" cy="98" rx="52" ry="9" fill="#791e29"/>
      <path fill="#f5d79b" d="M37 65h85Q109 94 94 95v5H63v-5Q45 90 37 65Z"/>
      <path fill="none" stroke="#a24c39" stroke-width="3" d="M40 72q31 12 78 0M49 83q30 9 61 0"/>
      <ellipse cx="79" cy="66" rx="41" ry="7" fill="#ec9355" stroke="#f5d79b" stroke-width="3"/>
      <path fill="none" stroke="#f5d79b" stroke-width="2" d="M56 67q5-7 16 0t17 0M63 57q9-5 0-11t1-16m18 24q-11-10 0-17t0-17"/>
      <path fill="none" stroke="#1f2322" stroke-width="3" d="M84 68l52-44M91 68l49-37"/>`),

    'man-with-a-movie-camera-2': sheet('#e8d7ab', `
      <path fill="#c8462b" d="M0 0h113L0 82Zm160 39v81H47Z"/>
      <path fill="#2e6a71" d="M0 59l32 18V52l17 7v61H0ZM143 33l17-8v50l-16 8Z"/>
      ${dots(3, 72, 42, 14, '#172b37', 1.5)}
      <path fill="#172b37" d="M32 43h73v39H32ZM46 82h40v6H46Zm7 5h7l-23 33H24Zm14 0h7l4 33H67Zm11 0h8l22 33H96ZM106 56h11V48l21-9v43l-21-9v-5h-11Z"/>
      <circle cx="49" cy="33" r="21" fill="#172b37"/>
      <circle cx="90" cy="28" r="22" fill="#172b37"/>
      <path fill="none" stroke="#e8d7ab" stroke-linecap="round" stroke-width="9" d="M49 21v.1m11 12v.1M49 45v.1M38 33v.1M90 15v.1M77 28v.1M90 41v.1M103 28v.1"/>
      <path fill="#c8462b" d="M53 32l-4 6-4-6 4-4Zm41-4-4 5-4-5 4-5ZM40 56h50v19H40Z"/>
      <path fill="none" stroke="#e8d7ab" stroke-width="3" d="M42 62h23l11 8h11m35-15 12-6M18 49h10v19H17"/>
      <circle cx="63" cy="63" r="6" fill="#172b37"/>
      <path fill="none" stroke="#172b37" stroke-width="4" d="M63 63L15 49v9"/>`),

    '엑소시스트': sheet('#10262d', `
      <path fill="#244744" d="M0 120V69L95 0h48L91 34v86Z"/>
      <path fill="#476957" d="M18 71l79-58 31 30v77H18Z"/>
      <path fill="#10262d" d="M38 72l57-44 20 15v77H38Z"/>
      <path fill="#70937a" d="M62 53h27v27H62Z"/>
      <path fill="none" stroke="#244744" stroke-width="3" d="M75 52v28M62 66h27"/>
      <path fill="#244744" d="M0 120l60-40h39l46 40Z"/>
      <path fill="none" stroke="#10262d" stroke-width="2" d="M56 84h48M51 88h58M42 94h75m-85 7h93m-105 9h116"/>
      <path fill="#70937a" d="M0 102h35V92h13v-9h12v-6h39v5H64v6H51v10H37v11H0Z"/>
      <path fill="#10262d" d="M0 107h31l29-22-25 35H0ZM160 8l-46 30-7 44 27 38h26Z"/>
      ${dots(46, 98, 69, 8, '#70937a', 1.4)}
      <path fill="#bed2a0" d="M96 33l23 17 10 60-20-24-13-20Z"/>
      <path fill="none" stroke="#10262d" stroke-width="4" d="M120 0l-18 44"/>
      <path fill="#10262d" d="M88 34l22 9-1 8-21-8Z"/>
      <path fill="#fff0ad" d="M93 45l12 5-1 6c3 16-19 14-16 0l4-5Z"/>
      <path fill="#bed2a0" d="M86 68l-7 7 4-8Zm14 4 6 7-7-4Z"/>`),

    '카사블랑카': sheet('#1a3945', `
      <path fill="#d77543" d="M29 106V65Q5 33 61 21L80 7l19 14q56 12 32 44v41Z"/>
      <circle cx="85" cy="48" r="24" fill="#ffde99"/>
      ${dots(53, 51, 59, 8, '#d77543', 1.4)}
      <path fill="#673f42" d="M28 75V60h30v8h8q5-18 18-3h12V36h4l3-9 3 9h4v19h21v35H28Z"/>
      <path fill="#1a3945" d="M28 84V64h25L42 42q-11 3-17 11 0-14 16-16-10-8-18-3 8-13 22 0 2-18 18-12L49 35q21-6 21 10-10-8-21-6 16 1 12 14l-12-9 13 28h56v-8h14v27Z"/>
      <path fill="none" stroke="#ffde99" stroke-width="3" d="M99 40v5m8 4v4M76 63v4m42-8v4"/>
      <path fill="#c18d54" d="M0 86l160-16v50H0Z"/>
      <path fill="#f3ddb8" d="M0 106l160-28v20L66 120H0Z"/>
      <path fill="none" stroke="#1a3945" stroke-width="2" d="M14 103l23 17m4-21 23 21m3-24 19 19m5-26 19 21m7-23 18 18m4-23 16 18"/>
      <path fill="none" stroke="#1a3945" stroke-width="6" d="M22 102l14 10m14-15 12 11m39-20 9 10m15-13 8 9"/>
      <path fill="#ffde99" d="M73 59h29L89 73v10l10 3H75l11-3V73Z"/>
      <path fill="#b2432c" d="M80 64h16l-9 7Z"/>`),

    '5시부터-7시까지의-클레오': sheet('#f6c34f', `
      <path fill="#f5e5bd" d="M0 0h122L29 120H0Z"/>
      ${dots(2, 13, 59, 24, '#ba7a45', 1.4)}
      <path fill="#313739" d="M0 120V98l98-36 62 12v46Z"/>
      <path fill="#ba7a45" d="M0 77l77-10-63 53H0Zm92 43 68-24v24Z"/>
      <path fill="none" stroke="#313739" stroke-width="5" stroke-dasharray="3 3" d="M99 27Q115 7 130 16t30-5"/>
      <circle cx="97" cy="24" r="9" fill="none" stroke="#313739" stroke-width="4"/>
      <circle cx="75" cy="65" r="41" fill="#f6c34f" stroke="#313739" stroke-width="4"/>
      <circle cx="75" cy="65" r="34" fill="#f5e5bd" stroke="#ba7a45" stroke-width="2"/>
      <circle cx="75" cy="65" r="29" stroke="#313739" stroke-width="5" stroke-dasharray="2 13.18" fill="none"/>
      <path fill="none" stroke="#313739" stroke-width="4" d="M75 38v27l10 16"/>
      <path fill="none" stroke="#be4335" stroke-width="2" d="M53 82l31-24"/>
      <circle cx="75" cy="65" r="4" fill="#be4335"/>
      <path fill="#be4335" d="M108 105q13-28 47-10-21 2-27 18ZM96 6q-13 18-32-2Zm-63 58Q9 53 12 31l19 6Z"/>
      <path fill="none" stroke="#f5e5bd" stroke-width="2" d="M119 94l12 9M15 36l11 16M131 72l24-8"/>`),

    '8과-1-2': sheet('#43455b', `
      <path fill="#87899b" d="M0 0h35l117 120H58ZM116 0h21L13 120H0Z"/>
      ${dots(0, 4, 154, 17, '#262b3d', 1.3)}
      <path fill="#ded9ca" d="M91 0h15l15 107H14Z"/>
      <ellipse cx="73" cy="105" rx="72" ry="15" fill="#f5eac1"/>
      <path fill="#87899b" d="M0 118l55-20 43 2-24 12 68 2-49 6Z"/>
      <path fill="none" stroke="#262b3d" stroke-width="5" d="M52 26l8 50 39 23M115 21l-8 45-48 37m-20-49 6 22 43 31m10-57-6 18-50 37"/>
      <path fill="#c95243" d="M54 31l60-6-3 21-54 7ZM46 75l59-8 2 6-61 9Z"/>
      <path fill="#262b3d" d="M33 51l29 2v5l-28-1Zm46-3 34-3v6l-34 2Zm-6 2 6-3 11 25-5 2Z"/>
      <path fill="none" stroke="#f5eac1" stroke-width="2" d="M60 35l47-4M62 47l43-5"/>
      <path fill="none" stroke="#262b3d" stroke-width="2" d="M0 4Q80 31 160 2"/>
      <path fill="none" stroke="#f5eac1" stroke-width="6" stroke-linecap="round" stroke-dasharray=".1 15" d="M3 11Q79 37 157 9"/>`),

    '게임의-규칙': sheet('#f2dbab', `
      ${dots(1, 0, 156, 9, '#ba7957', 1.2)}
      <path fill="#7b8c62" d="M0 82V26q20-41 32 11 23-10 26 16L85 60l14-24q18-24 26-9 22-22 35-6v61Z"/>
      <path fill="#ba7957" d="M29 49h98v32H29Z"/>
      <path fill="#f2dbab" d="M36 46h23v31H36ZM65 43h30v35H65Zm37 3h21v30h-21Z"/>
      <path fill="#314e46" d="M24 50l13-22h15l12 21ZM59 45l21-26 21 26Zm36 5 11-21h15l13 21ZM76 80V66q4-8 8 0v14Z"/>
      <path fill="none" stroke="#314e46" stroke-width="4" d="M42 54v8m9-8v8m19-13v8m10-8v8m10-8v8m17-3v8m9-8v8"/>
      <path fill="#7b8c62" d="M0 77h160v43H0Z"/>
      <path fill="#f2dbab" d="M75 76h10l39 44H28Z"/>
      <path fill="#314e46" d="M0 66q45-18 68 7l-12 17H0Zm91 10q30-33 69-20v36h-54Z"/>
      <path fill="none" stroke="#182e2f" stroke-width="4" d="M8 120V4m14 116V12m13 108V30m13 90V45m13 75V54M0 9q55 17 61 55L0 41m0 55 61 12M152 0v120m-14-106v106m-13-87v87m-13-77v77m-13-67v67M160 9Q105 26 99 64l61-23m0 55-61 12"/>
      <path fill="#d38a37" d="M61 42l6 10-6 8-6-8Zm38 0 6 10-6 8-6-8Z"/>`),

    '사랑은-비를-타고': sheet('#36618a', `
      <path fill="#163852" d="M0 24h36v48h13V52h52V24h30v12h29v84H0Z"/>
      <path fill="#fac550" d="M8 34h16v29H8Zm111 10h32v9h-32Z"/>
      <path fill="#6caaa9" d="M0 95l109-25 51 10v40H0Z"/>
      <path fill="#36618a" d="M0 100l111-14-35 11 84-4v21l-53 3 13-7-85 10H0Z"/>
      <path fill="none" stroke="#fac550" stroke-width="3" d="M5 96h39m-20 8h35m37-18h50m-42 7h22M26 112h18"/>
      ${dots(12, 101, 138, 6, '#163852', 1.4)}
      <path fill="none" stroke="#d9e8c2" stroke-width="1.5" d="M12 4L3 21M28 0L13 30M61 6L47 34M71 0l-5 11m51-11L99 32m41-26-11 23m28-10-9 19M44 60L30 87M12 69L6 80m143-23-9 20m-19-3-9 17"/>
      <g transform="rotate(-14 80 57)">
        <path fill="none" stroke="#fac550" stroke-width="5" d="M80 12v78q0 18 14 10 6-4 3-10"/>
        <path fill="#e4553b" d="M23 61q7-42 57-44 49 2 56 44-20-12-29 1-24-13-54 0-9-13-30-1Z"/>
        <path fill="#f8e0b5" d="M53 62q5-36 27-45 23 10 27 45-24-13-54 0Z"/>
        <path fill="#e4553b" d="M75 56l5-39 6 39Z"/>
      </g>`),

    '샤이닝': sheet('#adcfce', `
      <path fill="#f6eacb" d="M0 56l26-37 16 10L76 0l14 25 16-11 22 26 15-21 17 20v47H0Z"/>
      <path fill="#366275" d="M0 54l23-18 10 8 9-10 13 1 18-21-6 23 16-7 10 13 11-19 14 26 22-14 20 10v21H0Z"/>
      <path fill="#adcfce" d="M0 46l40 11 27-13 38 19 55-15v31H0Z"/>
      ${dots(1, 1, 157, 24, '#f6eacb', 2.2)}
      <path fill="#362e36" d="M0 0h11v120H0ZM29 0h7v73h-7Zm94 0h7v73h-7Zm29 0h8v120h-8ZM0 62h160v12H0Z"/>
      <path fill="#912d27" d="M0 71h160v49H0Z"/>
      <path fill="#362e36" d="M31 94q21-14 64-6l55 32H76Zm5-12h88v16H36Z"/>
      <ellipse cx="80" cy="83" rx="44" ry="10" fill="#be7941"/>
      <path fill="#e2ad57" d="M43 83q2-36 34-39V34h6v10q32 3 34 39-35 10-74 0Z"/>
      <path fill="#be7941" d="M87 46q27 10 27 36l-32 4q23-6 5-40Z"/>
      <path fill="#f6eacb" d="M51 73q1-18 21-24L61 74Zm18-40h22v6H69Z"/>
      <path fill="none" stroke="#e2ad57" stroke-width="2" d="M47 26l11 12m-20 3 9 4m64-24-10 15m20-1-8 7"/>`),

    '서편제': sheet('#e7c060', `
      <circle cx="48" cy="24" r="17" fill="#fbebbf"/>
      <path fill="#8c985e" d="M0 57l9-10 21 1 19-12 32 15 17-13 13 3 22-18 27 6v48H0Z"/>
      <path fill="#456b55" d="M0 45q28 4 55 20l40-9 10 4 55-25v51H0Z"/>
      <path fill="#e7c060" d="M0 58l84 7 76-9v64H0Z"/>
      <path fill="#fbebbf" d="M0 117Q15 80 63 77t-8-12q88 4 12 17-40 6-39 38H0Z"/>
      ${dots(69, 76, 89, 15, '#a56c32', 1.6)}
      <path fill="#442f29" d="M0 25l53-5-19 5L0 32ZM8 25L35 0h5L17 26Zm44 78 34-16 61 11-17 10-74 2Z"/>
      <path fill="none" stroke="#be4c29" stroke-width="7" stroke-linecap="round" stroke-dasharray=".1 11" d="M24 21l34-7M12 17L29 2M6 36l24-5"/>
      <path fill="#be4c29" stroke="#442f29" stroke-width="3" d="M83 50l35 1q26 22 3 52l-35 1Z"/>
      <path fill="none" stroke="#e7c060" stroke-width="3" d="M102 55l17 21-11 26 22-18-11-31"/>
      <ellipse cx="83" cy="77" rx="26" ry="28" fill="#fbebbf" stroke="#442f29" stroke-width="4"/>
      <ellipse cx="83" cy="77" rx="22" ry="24" fill="none" stroke="#a56c32" stroke-width="2" stroke-dasharray="2 4"/>
      <path fill="none" stroke="#442f29" stroke-width="4" stroke-linecap="round" d="M48 111l41-32M90 80l53-14"/>`),

    '싸이코': sheet('#222738', `
      <path fill="#495671" d="M0 0h160v34L58 59 0 52Z"/>
      ${dots(1, 4, 156, 11, '#83979a', 1.3)}
      <path fill="#222738" d="M0 39L160 8v14L0 49ZM12 26h26v29H12Zm114-16h9v38h-9Z"/>
      <path fill="none" stroke="#d7d6b8" stroke-width="3" d="M50 37l23-5m19-4 22-4M13 34l21-4"/>
      <path fill="none" stroke="#83979a" stroke-width="1.6" d="M24 0L8 31M48 0L29 39M60 4L46 33M83 0L60 47m48-47L90 36m37-32-14 30m41-34-21 45"/>
      <path fill="#83979a" d="M0 81l74-42 86 26v55H0Z"/>
      <path fill="#d7d6b8" d="M17 81l56-35 72 24-55 44Z"/>
      <path fill="none" stroke="#495671" stroke-width="2" d="M47 66l71 26M22 85l53-31M31 91l53-32M39 95l51-30"/>
      <g transform="rotate(20 91 73)">
        <path fill="#993433" d="M103 42h25l14 20-14 20h-25L87 62Z"/>
        <circle cx="102" cy="62" r="5" fill="#222738"/>
        <circle cx="90" cy="64" r="13" fill="none" stroke="#222738" stroke-width="4"/>
        <path fill="#222738" d="M29 68h44a13 13 0 1 1 1 10H46v7h-6v-7h-5v6h-6Z"/>
        <circle cx="85" cy="72" r="5" fill="#d7d6b8"/>
        <path fill="none" stroke="#d7d6b8" stroke-width="2" d="M32 72h39"/>
      </g>`),

    '아름다운-직업': sheet('#dec491', `
      <circle cx="121" cy="36" r="23" fill="#fff0bc"/>
      <path fill="#b46440" d="M0 64l39-17 15 8 43-15 34 7 18-2 11 6v27H0Z"/>
      <path fill="#33808a" d="M0 62h160v58H0Z"/>
      <path fill="none" stroke="#fff0bc" stroke-width="2" d="M112 65h23m-31 6h44m-42 6h20M0 76h30m17-8h29"/>
      ${dots(8, 81, 147, 9, '#174d5c', 1.4)}
      <path fill="#b46440" d="M0 88l37 1 26 14 97 4v13H0ZM109 96l20-11 31-4v20Z"/>
      <path fill="#174d5c" d="M0 96l29 9 10 15H0Zm43 24 30-12 25 12Zm88 0 29-17v17Z"/>
      <path fill="none" stroke="#34453b" stroke-width="2" d="M0 6q74 37 160 0"/>
      <path fill="#718051" d="M27 17l16 4 10 2 13 1 10 21-9 5 2 24-24-3-16-4 5-26-15-5ZM96 24l13-2 10 1 16-7 9 17-12 8-2 23-33 10-7-26-9 4-3-17Z"/>
      <path fill="#34453b" d="M37 22l12 5 9-2-8 20ZM37 46l11 1-2 10-10-3ZM96 44h11v11H98Zm6-20 9 3 9-3-7 15Z"/>
      <path fill="none" stroke="#dec491" stroke-width="2" d="M50 45l-2 22m65-26 4 22M30 15l-3 14m38-11-1 12m33-13-1 14m35-20 2 15"/>`),

    '자전거-도둑': sheet('#daa864', `
      <path fill="#f3dba3" d="M17 8h39l-4 14 4 5-3 22-17 6-19-1Zm46-2h44v23l-4 7-9 3-7 20-24-4Zm51 5h42v38l-23-11-19 9Z"/>
      <path fill="#6e8981" d="M0 87l47-28 55 6 58-25v80H0Z"/>
      ${dots(2, 87, 156, 11, '#364845', 1.4)}
      <path fill="#b04b2d" d="M0 0h13v76H0Zm77 0h10v20L77 38Zm46 2h37v6h-37Z"/>
      <path fill="none" stroke="#f3dba3" stroke-width="1.3" d="M23 61l31 31M23 92l30-31M38 55v43M16 76h44m38-15 31 31M98 92l31-31m-16-6v43M91 76h45"/>
      <path fill="none" stroke="#233332" stroke-width="5" d="M38 54a22 22 0 1 0 .1 0ZM113 54a22 22 0 1 0 .1 0Z"/>
      <path fill="none" stroke="#b04b2d" stroke-width="4" stroke-linejoin="round" d="M38 76l27-33h34L77 76H38Zm39 0L61 33m52 43L94 35"/>
      <path fill="none" stroke="#233332" stroke-width="4" stroke-linecap="round" d="M51 32h20M96 40l-5-15h15q13 0 6 10h-7M75 75l6 10h6"/>
      <circle cx="76" cy="75" r="6" fill="none" stroke="#233332" stroke-width="3"/>
      <path fill="none" stroke="#364845" stroke-width="3" d="M25 102h46m23-2h58m-91 11h67"/>`),
  }
}
