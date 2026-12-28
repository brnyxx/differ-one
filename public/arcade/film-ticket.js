import { icon } from '../art.js'
import { source } from '../text.js'
import { inviteMatrix } from '../invite.js'
import { filmSource, filmQuestion, quoted, joiner } from './film-view.js'

// Draw from the question only. A guest needs the invitation URL, never the
// owner's key, vote counts, selected option or the answer justification.
function codeImage(url) {
  const grid = inviteMatrix(url)
  if (!grid) throw new Error('QR 코드에 담기에는 주소가 길어요. 링크를 복사해서 보내 주세요.')
  const code = document.createElement('canvas')
  const step = 18
  code.width = code.height = (grid.length + 8) * step
  const ctx = code.getContext('2d')
  ctx.fillStyle = 'white'
  ctx.fillRect(0, 0, code.width, code.height)
  ctx.fillStyle = '#201a24'
  grid.forEach((row, y) => row.forEach((dark, x) => {
    if (dark) ctx.fillRect((x + 4) * step, (y + 4) * step, step, step)
  }))
  return code
}

function ticketCanvas() {
  const canvas = document.createElement('canvas')
  canvas.width = 1080
  canvas.height = 1440
  const ctx = canvas.getContext('2d')
  const ink = '#211b2a', red = '#952036', gold = '#ffdc7d'
  function line(text, x, y, size, weight = 760, color = ink, width = 942) {
    ctx.fillStyle = color
    ctx.font = weight + ' ' + size + 'px One, "Apple SD Gothic Neo", sans-serif'
    ctx.fillText(text, x, y, width)
  }
  function box(x, y, w, height, r, color) {
    ctx.fillStyle = color
    ctx.beginPath()
    ctx.roundRect(x, y, w, height, r)
    ctx.fill()
  }
  ctx.fillStyle = '#fff7e6'
  ctx.fillRect(0, 0, 1080, 1440)
  ctx.fillStyle = red
  ctx.fillRect(0, 0, 1080, 264)
  for (let x = 0; x < 1080; x += 72) {
    ctx.fillStyle = '#821c32'
    ctx.fillRect(x, 0, 32, 264)
    ctx.fillStyle = '#691932'
    ctx.fillRect(x, 0, 8, 264)
  }
  const art = document.querySelector('.fq-poster .fq-art')
  if (art?.complete && art.naturalWidth) {
    ctx.save()
    ctx.beginPath()
    ctx.rect(0, 0, 1080, 264)
    ctx.clip()
    ctx.imageSmoothingEnabled = false
    ctx.drawImage(art, 572, -18, 486, 324)
    ctx.restore()
  }
  ctx.fillStyle = '#471629'
  ctx.fillRect(0, 0, 1080, 34)
  for (let x = 27; x < 1080; x += 54) box(x - 7, 10, 14, 14, 7, gold)
  line('THE ONE', 65, 111, 46, 900, '#fff5df')
  line('영화 퀴즈', 61, 228, 109, 915, '#4b1322')
  line('영화 퀴즈', 61, 219, 109, 915, gold)
  return { canvas, ctx, line, box, ink, red }
}

export function drawFilmTicket(face, url, note) {
  const code = codeImage(url)
  const { canvas, ctx, line, box, ink, red } = ticketCanvas()
  line(face.label + '   /   AI 답변 24개', 68, 352, 41, 740, red)
  line(quoted(face.anchor) + joiner(face.anchor), 61, 457, 83, 880)
  line('딱 한 번만 함께 추천된 영화는?', 66, 542, 69, 860)
  face.choices.forEach(({ name }, i) => {
    const y = 598 + i * 128
    box(63, y, 954, 113, 24, '#dfc9ae')
    box(65, y + 2, 950, 102, 22, '#fff')
    box(84, y + 16, 74, 74, 17, '#faeade')
    line('ABC'[i], 104, y + 70, 47, 850, red)
    line(name, 188, y + 73, 53, 770, ink, 798)
  })
  for (let x = 45; x < 1080; x += 30) box(x, 1002, 17, 4, 2, '#c3a889')
  for (const x of [-32, 1048]) box(x, 972, 64, 64, 32, red)
  line('휴대폰 카메라로', 64, 1132, 59, 850)
  line('QR을 찍어 보세요', 64, 1206, 59, 850, red)
  line(note, 68, 1291, 39, 670, ink, 530)
  line('GenRank.com  ·  ' + face.week + ' 기준', 68, 1370, 33, 600, '#6c5546', 534)
  ctx.drawImage(code, 648, 1035, 369, 369)
  return { code, imageUrl: canvas.toDataURL('image/png') }
}

export function showTicket(face, url, expires) {
  const until = new Date(expires).toLocaleString('ko-KR', {
    timeZone: 'Asia/Seoul', month: 'long', day: 'numeric', hour: 'numeric', minute: '2-digit',
  }) + '까지'
  const dialog = document.createElement('dialog')
  dialog.className = 'fq-screen'
  dialog.setAttribute('aria-labelledby', 'fq-screen-title')
  dialog.innerHTML = `<div class="fq-invitation">
    <div class="fq-toolbar"><h2 id="fq-screen-title">친구에게 보여 주세요</h2>
      <button type="button" data-exit autofocus>닫기 ${icon('close', 18)}</button></div>
    <img class="fq-image" width="1080" height="1440">
    <div class="fq-zoom" hidden><p>카메라로 QR을 찍으면<br>영화 퀴즈가 열려요.</p></div>
    <div class="fq-toolbar">
      <button type="button" data-zoom aria-pressed="false">${icon('qr', 18)} <span>QR 크게 보기</span></button>
      <a data-save-ticket download="THE-ONE-영화퀴즈.png">${icon('download', 18)} 초대장 저장</a>
    </div>
    <p>QR을 받은 사람은 누구나 이 문제를 풀 수 있어요.</p>
    <div class="fq-cite">${filmSource(face)}</div>
  </div>`
  const image = dialog.querySelector('.fq-image')
  image.alt = [filmQuestion(face.anchor), ...face.choices.map((m, i) => 'ABC'[i] + '. ' + m.name), until].join(' ')
  const { code, imageUrl } = drawFilmTicket(face, url, until)
  image.src = imageUrl
  dialog.querySelector('[data-save-ticket]').href = imageUrl
  const zoom = dialog.querySelector('.fq-zoom')
  code.setAttribute('role', 'img')
  code.setAttribute('aria-label', '영화 퀴즈 참여용 QR 코드')
  zoom.prepend(code)
  dialog.querySelector('[data-zoom]').addEventListener('click', ({ currentTarget }) => {
    zoom.hidden = !zoom.hidden
    image.hidden = !zoom.hidden
    currentTarget.setAttribute('aria-pressed', String(!zoom.hidden))
    currentTarget.querySelector('span').textContent = zoom.hidden ? 'QR 크게 보기' : '문제도 보기'
  })
  const opener = document.querySelector('[data-film-ticket]')
  dialog.querySelector('[data-exit]').addEventListener('click', () => dialog.close())
  document.body.append(dialog)
  const timer = setTimeout(() => dialog.close(), Math.max(0, expires - Date.now()))
  dialog.addEventListener('close', () => {
    clearTimeout(timer)
    dialog.remove()
    opener?.focus({ preventScroll: true })
  }, { once: true })
  dialog.showModal()
}

// A completed game can travel outside the original room. The QR opens the
// public GenRank question, never an invitation or any player's personal pick.
export function saveRoundTicket(face, view) {
  const rounds = [...view.trail, { anchor: face.anchor, answer: view.answer }]
  if (rounds.length !== 3 || new Set(rounds.map((r) => r.answer.correct)).size !== 3) return
  const { canvas, ctx, line, box, ink, red } = ticketCanvas()
  line(face.label + '   /   4주간 AI 답변 24개', 65, 341, 38, 740, red)
  line('세 편이 한 번씩 정답!', 60, 438, 82, 900)
  line('한 답변에 딱 한 번만 함께 나온 영화들이에요.', 65, 511, 41, 615, '#654b40')
  rounds.forEach(({ anchor, answer }, i) => {
    const { ai, week } = answer.hits[answer.correct][0]
    const y = 555 + i * 174
    box(64, y, 952, 154, 22, '#fffefd')
    box(83, y + 18, 65, 63, 15, '#faeade')
    line(i + 1, 101, y + 66, 46, 880, red)
    line(anchor.name, 170, y + 68, 51, 810, ink, 325)
    line('→', 504, y + 68, 46, 770, '#86541a')
    line(face.choices[answer.correct].name, 577, y + 68, 51, 820, '#13543a', 413)
    line(week.slice(5).replace('-', '.') + '  ' + ai + ' 답변', 170, y + 124, 33, 630, '#69584c', 806)
  })
  for (let x = 45; x < 1080; x += 30) box(x, 1100, 17, 4, 2, '#c3a889')
  line('GenRank.com', 67, 1216, 51, 870, red)
  line(face.week + ' 기준 4주간 측정', 69, 1281, 38, 680, ink, 622)
  line('QR로 질문 원문 보기', 67, 1365, 44, 760, ink, 622)
  ctx.drawImage(codeImage(source('q', face.slug)), 722, 1129, 288, 288)
  const file = document.createElement('a')
  file.href = canvas.toDataURL('image/png')
  file.download = 'THE-ONE-우리의-세-문제.png'
  file.click()
}
