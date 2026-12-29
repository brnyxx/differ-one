import { inviteMatrix } from './invite.js'
import { aiIcon, aiServices } from './ai.js'
import { printFor } from './reel-art.js'
import { programme } from './reel-programme.js'
import { sampleLine } from './reel-pencil.js'
import { oncePerWeek, staircase } from './reel-discovery.js'

const ink = '#192620'
const paper = '#fff9e7'
const red = '#d43b24'
const gold = '#ffcd5e'
const phase = (t, start, duration) => Math.min(1, Math.max(0, (t - start) / duration))
const ease = (t) => 1 - (1 - t) ** 3
const short = date => date.slice(5).replace('-', '.')
const letters = (issue, key) => programme[key]?.title || issue.films[key].name

function image(url) {
  return new Promise(resolve => {
    const img = new Image()
    img.onload = () => resolve(img)
    img.onerror = () => resolve(null)
    img.src = url
  })
}

function plate(key) {
  const svg = printFor(key).replace('width="160" height="120"', 'width="800" height="600"')
  return image('data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg))
}

// The viewer and the downloadable movie use the same clock. Source dates,
// illustrated frames, line, selection and QR are derived from a single clip.
export async function projector(canvas, issue, clip, url) {
  const { date, slug, row, kind, gap, line } = clip
  const c = canvas.getContext('2d', { alpha: false })
  const profile = sampleLine(line)
  const movie = programme[slug]
  const keys = gap ? [gap.slug, ...row.titles] : [slug]
  const prints = {}
  const brands = {}
  const qr = inviteMatrix(url)
  const weekly = oncePerWeek(issue, slug)
  const stairs = staircase(issue, gap)
  await Promise.all([
    document.fonts.ready,
    ...keys.map(async key => { prints[key] = await plate(key) }),
    ...(gap ? aiServices : [row.ai]).map(async ai => { brands[ai] = await image(aiIcon(ai)) }),
  ])
  const rect = (x, y, w, h, color) => {
    c.fillStyle = color
    c.fillRect(x, y, w, h)
  }
  const text = (s, x, y, size, color = ink, width = 596, weight = 815, align = 'left') => {
    c.fillStyle = color
    c.font = weight + ' ' + size + 'px One, sans-serif'
    c.textAlign = align
    if ('letterSpacing' in c) c.letterSpacing = -size * .04 + 'px'
    const scale = Math.min(1, width / Math.max(c.measureText(s).width, 1))
    c.save()
    c.translate(x, y)
    c.scale(scale, scale)
    c.fillText(s, 0, 0)
    c.restore()
  }
  function art(key, x, y, w, h) {
    if (prints[key]) c.drawImage(prints[key], x, y, w, h)
    else {
      rect(x, y, w, h, '#e2d2b3')
      text(letters(issue, key), x + w / 2, y + h * .6, w / 5, ink, w * .92, 810, 'center')
    }
  }
  function icon(ai, x, y, side) {
    const img = brands[ai]
    if (img) c.drawImage(img, x, y, side, side)
    else text(ai, x, y + side, side, ink, side)
  }
  function trail(x, y, w, h, alpha, color = red, thickness = 12) {
    if (!alpha) return
    c.save()
    c.beginPath()
    c.rect(x - thickness, y - thickness, (w + 2 * thickness) * alpha, h + thickness * 2)
    c.clip()
    c.beginPath()
    profile.forEach((p, i) => c.lineTo(x + w * i / 15, y + (.1 + .8 * p) * h))
    c.lineCap = c.lineJoin = 'round'
    c.strokeStyle = color
    c.lineWidth = thickness
    c.stroke()
    c.restore()
  }
  function stock(t, dark) {
    const color = dark ? paper : ink
    rect(0, 0, 720, 1280, dark ? ink : paper)
    const offset = Math.floor((t * 72) % 72)
    for (let i = -1; i < 18; i++) {
      for (const x of [0, 706]) rect(x, i * 72 + offset, 14, 29, color)
    }
    text('THE ONE', 54, 90, 40, dark ? gold : red, 224, 930)
    text('집에서 여는 금요 영화제', 666, 88, 31, color, 346, 715, 'right')
    rect(54, 114, 612, 4, color)
    rect(54, 1156, 612, 3, color)
    text('GenRank API', 54, 1214, 32, color, 230, 775)
    text(issue.week + ' 기준 4주', 666, 1213, 30, color, 315, 640, 'right')
  }
  function grid(t) {
    const name = letters(issue, gap.slug)
    text(issue.text, 54, 201, 38, ink, 607, 690)
    text('또 ' + name + '?', 48, 349, 126, ink, 619, 890)
    trail(64, 254, Math.min(name.length * 124 + 178, 571), 106, phase(t, .27, .42))
    text('답변 ' + issue.rows.length + '개 중 ' + gap.count + '개에 나온 영화', 56, 433, 43, red)
    aiServices.forEach((ai, i) => icon(ai, 194 + i * 81, 509, 42))
    issue.rows.forEach((item, i) => {
      const x = 178 + i % 6 * 81
      const j = Math.floor(i / 6)
      const y = 572 + j * 70
      if (i % 6 === 0) text(short(item.week), 57, y + 41, 33, ink, 111)
      if (item.id === gap.row.id) {
        const growth = 1 + ease(phase(t, 2.08, .43)) * .41
        c.save()
        c.translate(x + 36, y + 28)
        c.scale(growth, growth)
        c.rotate(-.08)
        rect(-36, -28, 72, 56, red)
        text('?', 0, 20, 52, paper, 65, 900, 'center')
        c.restore()
      } else {
        const a = phase(t, .61 + .34 * j + .045 * (i % 6), .24)
        c.globalAlpha = 1 - a * .78
        art(gap.slug, x, y, 73, 55)
        c.globalAlpha = 1
        trail(x, y + 8, 73, 39, a, red, 8)
      }
    })
    c.globalAlpha = phase(t, 1.95, .24)
    text('빠진 한 번은?', 52, 991 - 26 * ease(phase(t, 1.95, .4)), 76, ink)
    text(short(row.week) + '   ' + row.ai, 56, 1054, 55, red)
    c.globalAlpha = 1
  }
  function list(t) {
    const isSingle = kind === 's'
    text(short(row.week) + '  ' + row.ai, 120, 219, 46, red, 542)
    icon(row.ai, 55, 171, 51)
    text(issue.text, 54, 306, 45, ink, 615)
    const n = row.titles.length
    const cols = Math.ceil(n / 7)
    const height = Math.min(130, 592 / Math.min(7, n))
    const w = 609 / cols
    const y0 = 338 + (592 - Math.min(7, n) * height) / 2
    row.titles.forEach((key, i) => {
      const x = 54 + Math.floor(i / 7) * w
      const y = y0 + (i % 7) * height
      const pick = key === slug
      const a = phase(t, .6 + i / n * 1.6, .38)
      if (pick) rect(x, y + 3, w * ease(phase(t, 2.14, .42)), height - 7, gold)
      text(letters(issue, key), x + 12, y + height * .72, Math.min(71, height * .68), ink, w - 35, 830)
      if (!pick && isSingle) trail(x + 9, y + 12, w - 32, height - 32, a)
    })
    text(isSingle ? '한 줄씩 지우니' : '이 답변에서 고른', 54, 1016, 63)
    text(isSingle ? '한 편이 남았어요.' : '금요일의 영화', 54, 1096, 64, red)
  }
  function pair(t) {
    const [one, two] = row.titles
    text(short(row.week) + '  ' + row.ai, 55, 211, 42, gold)
    text('그날 나온 두 편', 52, 334, 85, paper)
    for (const [i, key] of [one, two].entries()) {
      const x = 54 + i * 314
      const y = 434 + (1 - ease(phase(t, 3.45 + .14 * i, .63))) * 82
      art(key, x, y, 298, 224)
      text(letters(issue, key), x, y + 78 + 224, 52, paper, 296)
      text(issue.films[key].count + '회', x + 1, y + 357, 39, gold)
    }
    const equal = issue.films[one].count === issue.films[two].count
    text(stairs ? '봉준호가 다시 본 영화와' : '4주간의 답변을 세어 보니', 54, 927, 47, paper)
    text(stairs ? '직접 만든 영화.' : (equal ? '두 영화가 동률이에요.' : '두 영화의 횟수가 달라요.'), 54, 990, 47, paper)
    text(equal ? '목록에 먼저 나온 작품부터' : '덜 나온 영화부터 볼까요?', 53, 1099, 49, gold)
  }
  function feature(t) {
    const name = movie.title
    text(name, 52, 302, 128, paper, 612, 880)
    art(slug, 54, 371, 612, 459)
    text(weekly ? '네 주 내내 한 곳씩만' : '4주 동안 ' + issue.rows.length + '개 답변 중', 54, 960, 58, gold)
    text(weekly ? '이 영화를 꼽았어요.' : issue.films[slug].count + '개에 나온 영화', 54, 1043, 58, paper)
    trail(56, 1079, 462, 37, phase(t, 4.55, .73), gold, 9)
  }
  function invitation(t) {
    const delta = Math.round((1 - ease(phase(t, 6.74, .48))) * 144)
    c.save()
    c.translate(0, delta)
    text('이번엔 같이 볼래요?', 51, 228, 61, red)
    art(slug, 54, 278, 612, 459)
    text(movie.title, 50, 860, 113, ink, 610, 880)
    text(movie.year + '  ·  ' + movie.director + ' 감독', 56, 927, 37, ink, 390, 660)
    text(short(date) + ' 금요일', 54, 1020, 57, red, 398, 855)
    text('저녁 8시', 56, 1090, 48, ink)
    if (qr) {
      const size = 5
      rect(461, 904, 205, 205, '#ffffff')
      qr.forEach((cells, y) => cells.forEach((on, x) => {
        if (on) rect(481 + x * size, 924 + y * size, size, size, '#101913')
      }))
      text('관람처 열기', 563, 1140, 28, ink, 215, 690, 'center')
    }
    c.restore()
  }
  function change(t, start, next) {
    const f = phase(t, start, .48)
    if (!f) return
    c.save()
    const y = 1290 - f * 1550
    c.beginPath()
    c.moveTo(0, 1560)
    profile.forEach((p, i) => c.lineTo(i * 48, y + (p * .8 + .1) * 218))
    c.lineTo(720, 1560)
    c.clip()
    next(t)
    c.restore()
    trail(0, y, 720, 218, 1, red, 53)
  }
  const two = t => { stock(t, true); gap ? pair(t) : feature(t) }
  const three = t => { stock(t, false); invitation(t) }
  return (t) => {
    if (t < 3.72) {
      stock(t, false)
      if (gap) grid(t)
      else list(t)
      change(t, 3.24, two)
    } else if (t < 7.20) {
      two(t)
      change(t, 6.72, three)
    } else three(t)
  }
}
