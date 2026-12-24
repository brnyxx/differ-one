import { aiIcon } from '../ai.js'
import { inviteMatrix } from '../invite.js'
import { byGame } from './games.js'
import { notify, currentWeek } from './pass.js'
import { portraitFrame, sceneFrame } from './art.js'

export async function share(text, url = location.href) {
  const link = new URL(url, location.origin).href
  if (navigator.share) {
    try {
      await navigator.share({ title: 'THE ONE · AI 통계 오락실', text, url: link })
      return
    } catch (error) {
      if (error.name === 'AbortError') return
    }
  }
  try {
    await navigator.clipboard.writeText(text + '\n' + link)
    notify('공유 문구와 링크를 복사했어요.')
  } catch {
    window.prompt('아래 문구와 주소를 복사해 주세요.', text + ' ' + link)
  }
}
export async function loadImage(src) {
  const img = new Image()
  img.src = src
  await img.decode()
  return img
}
const font = (weight, size) => `${weight} ${size}px "One", "Apple SD Gothic Neo", sans-serif`
function fit(c, text, size, weight, x, y, width) {
  c.font = font(weight, size)
  while (c.measureText(text).width > width && size > 30) c.font = font(weight, --size)
  c.fillText(text, x, y, width)
}
function barcode(ctx, url, game) {
  const original = inviteMatrix(url)
  const cells = original || inviteMatrix(new URL(byGame.get(game)?.href || '/', location.origin).href)
  if (!cells) return
  ctx.fillStyle = '#fff'
  fit(ctx, original ? '링크 열기' : '게임 열기', 24, 670, 904, 1174, 130)
  ctx.fillRect(889, 1190, 123, 123)
  ctx.fillStyle = '#16132a'
  cells.forEach((row, y) => row.forEach((v, x) => {
    if (v) ctx.fillRect(901 + x * 3, 1202 + y * 3, 3, 3)
  }))
}

// The QR on a saved ticket leads only to the public code. Sharing all
// twelve choices requires the separate, explicitly labelled link action.
function ticket(c, character, face, cert, mark) {
  const color = ['#91ffd4', '#96d5ff', '#efb3ff', '#ffe18c'][Math.floor((cert.number - 1) / 6)]
  const text = (str, x, y, size, weight, width, ink = '#ffffff') => {
    c.fillStyle = ink
    fit(c, str, size, weight, x, y, width)
  }
  function panel(x, y, width, height, fill, radius = 24) {
    c.beginPath()
    c.roundRect(x, y, width, height, radius)
    c.fillStyle = fill
    c.fill()
  }
  // A large square portrait and a short name are legible in a chat thumbnail.
  panel(0, 0, 1080, 1190, '#151329', 0)
  const sky = c.createRadialGradient(270, 220, 20, 300, 300, 760)
  sky.addColorStop(0, '#403484')
  sky.addColorStop(1, '#151329')
  panel(0, 0, 1080, 1190, sky, 0)
  text('THE ONE', 65, 98, 58, 930, 450, color)
  text('내 취향 고양이', 679, 95, 38, 760, 346, color)
  c.save()
  panel(66, 154, 342, 342, color, 38)
  panel(71, 159, 332, 332, '#151329', 33)
  c.clip()
  c.drawImage(character, face.x, face.y, 362, 362, 71, 159, 332, 332)
  c.restore()
  text('CODE ' + String(cert.number).padStart(2, '0'), 456, 223, 49, 890, 520, color)
  text(cert.name, 455, 310, 63, 900, 560)
  text('AI와 다르게 고른 정도', 457, 414, 36, 730, 320, '#d9d5ed')
  c.textAlign = 'right'
  text(cert.score + '%', 1008, 416, 59, 880, 180, color)
  c.textAlign = 'left'
  panel(457, 445, 550, 20, '#514970', 12)
  if (cert.score > 0) panel(457, 445, cert.score * 5.5, 20, color, 12)
  text(cert.headline, 68, 584, 42, 745, 944)
  text(cert.niche ? `열두 번 중 ${cert.niche}번, AI가 덜 추천한 쪽을 골랐어요.` : '내가 고른 답을 최근 4주간의 AI 추천과 비교했어요.', 68, 645, 34, 640, 940, '#c5c1df')
  for (let x = 70; x < 1000; x += 28) panel(x, 696, 15, 4, '#74699a', 0)
  text('내가 고른 답', 70, 776, 34, 700, 213, color)
  text(cert.highlight || '이번 주의 새로운 선택', 323, 776, 39, 765, 680)
  text('내 취향과 닮은 AI', 70, 846, 34, 700, 220, color)
  if (mark) {
    panel(323, 806, 51, 51, '#fff', 11)
    c.drawImage(mark, 330, 813, 37, 37)
  }
  text(cert.topAi || '집계 중', mark ? 390 : 323, 846, 39, 765, mark ? 613 : 680)
  text('이런 주말은 어때요?', 70, 943, 44, 820, 850)
  cert.suggestions.slice(0, 4).forEach(({ name, topic }, i) => {
    const x = 68 + i % 2 * 481, y = 971 + Math.floor(i / 2) * 98
    panel(x, y, 461, 80, '#292644', 18)
    text(topic, x + 22, y + 53, 30, 700, 92, color)
    text(name, x + 128, y + 54, 34, 765, 310)
  })
}

export async function png({ title, subtitle, lines = [], draw, filename, game = 'quiz', url, week, code, cert }) {
  const sheet = document.createElement('canvas')
  sheet.width = 1080
  sheet.height = 1350
  const c = sheet.getContext('2d')
  const cover = game !== 'quiz' && byGame.has(game) ? sceneFrame(game) : null
  const face = code && portraitFrame(code)
  const markUrl = face && aiIcon(cert?.topAi)
  const [scene, character, mark] = await Promise.all([
    face && cert ? null : loadImage(cover ? '/arcade/' + cover.file + '.webp' : '/arcade/moon.webp'),
    face && loadImage('/arcade/codes-' + face.sheet + '.webp'),
    markUrl && loadImage(markUrl).catch(() => null),
    document.fonts.load(font(850, 64), '나의 취향'),
  ])
  const ink = '#13112a', accent = '#86ffcd'
  c.fillStyle = ink
  c.fillRect(0, 0, 1080, 1350)
  if (face && cert) ticket(c, character, face, cert, mark)
  else {
    if (cover) c.drawImage(scene, cover.x, cover.y, cover.width, cover.height, 130, -24, 950, 632)
    else c.drawImage(scene, 0, 0, 1080, 608)
    const veil = c.createLinearGradient(95, 0, 900, 0)
    veil.addColorStop(0, ink)
    veil.addColorStop(1, 'rgba(19,17,42,0)')
    c.fillStyle = veil
    c.fillRect(0, 0, 1080, 608)
    const shade = c.createLinearGradient(0, 0, 0, 460)
    shade.addColorStop(0, 'rgba(19,17,42,.25)')
    shade.addColorStop(1, ink)
    c.fillStyle = shade
    c.fillRect(0, 0, 1080, 608)
    c.fillStyle = '#fff'
    fit(c, 'THE ONE', 55, 930, 70, 107, 470)
    c.fillStyle = accent
    fit(c, byGame.get(game)?.name || 'AI 통계 오락실', 35, 720, 70, 162, 550)
    c.fillStyle = '#fff'
    fit(c, title, 86, 900, 70, 307, 940)
    c.fillStyle = accent
    fit(c, subtitle || '', 46, 720, 70, 393, 940)
    for (let x = 70; x < 1000; x += 28) c.fillRect(x, 437, 15, 4)
    if (draw) {
      c.save()
      await draw(c)
      c.restore()
    } else {
      const rows = lines.slice(0, 8)
      const step = Math.min(122, 650 / Math.max(rows.length, 1))
      rows.forEach((line, i) => {
        const y = 509 + (640 - rows.length * step) / 2 + i * step
        c.fillStyle = '#292647'
        c.beginPath()
        c.roundRect(68, y - 24, 944, step - 14, 18)
        c.fill()
        c.fillStyle = i % 2 ? '#f9d383' : '#aa9cff'
        c.fillRect(96, y + step / 2 - 40, 17, 17)
        c.fillStyle = '#faf8ff'
        fit(c, String(line), rows.length < 6 ? 43 : 36, 720, 142, y + step / 2 - 17, 839)
      })
    }
  }
  c.fillStyle = '#b5aecf'
  fit(c, (week || currentWeek) + ' 기준  ·  출처: GenRank.com', 30, 620, 70, 1242, 785)
  c.fillStyle = '#fcfaf6'
  fit(c, location.host, 32, 780, 70, 1294, 785)
  barcode(c, new URL(url || byGame.get(game)?.href || '/', location.origin).href, game)
  const file = await new Promise((resolve) => sheet.toBlob(resolve, 'image/png'))
  if (!file) throw new Error('이미지를 만들지 못했어요. 다시 시도해 주세요.')
  const anchor = document.createElement('a')
  anchor.href = URL.createObjectURL(file)
  anchor.download = (filename || 'the-one-' + game).replace(/\.png$/i, '') + '.png'
  document.body.append(anchor)
  anchor.click()
  anchor.remove()
  setTimeout(() => URL.revokeObjectURL(anchor.href), 30000)
  notify('결과 카드 저장을 시작했어요.')
}
