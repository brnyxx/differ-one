import { inviteMatrix } from './invite.js'
import { aiIcon, aiServices } from './ai.js'
import { printFor } from './reel-art.js'
import { programme } from './reel-programme.js'
import { defaultLine, sampleLine } from './reel-pencil.js'
import { oncePerWeek, staircase } from './reel-discovery.js'

const ink = '#192620'
const paper = '#fff9e7'
const red = '#d43b24'
const gold = '#ffcd5e'
const graphite = sampleLine(defaultLine)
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

function openingLines(c, intro) {
  const sentence = intro.match(/^.*?[.?!](?=\s|$)/)?.[0] || intro
  const lines = []
  c.save()
  c.font = '680 43px One, sans-serif'
  let line = ''
  for (const word of sentence.split(' ')) {
    const next = line ? line + ' ' + word : word
    if (line && c.measureText(next).width > 612) {
      lines.push(line)
      line = word
    } else line = next
  }
  c.restore()
  return [...lines, line]
}

// The viewer and the downloadable movie use the same clock. Source dates,
// illustrated frames, line, selection and QR are derived from a single clip.
export async function projector(canvas, issue, clip, url) {
  const { date, slug, row, kind, gap, line } = clip
  const c = canvas.getContext('2d', { alpha: false })
  const profile = sampleLine(line)
  const movie = programme[slug]
  const recent = clip.passed?.slice(-3) || []
  const keys = recent.length ? [...recent, slug] : gap ? [gap.slug, ...row.titles] : [slug]
  const prints = {}
  const brands = {}
  const qr = inviteMatrix(url)
  const weekly = oncePerWeek(issue, slug)
  const stairs = staircase(issue, gap)
  await Promise.all([
    document.fonts.ready,
    ...keys.map(async key => { prints[key] = await plate(key) }),
    ...(gap && !recent.length ? aiServices : [row.ai]).map(async ai => { brands[ai] = await image(aiIcon(ai)) }),
  ])
  const intro = recent.length ? openingLines(c, movie.intro) : []
  const rect = (x, y, w, h, color) => {
    c.fillStyle = color
    c.fillRect(x, y, w, h)
  }
  const text = (s, x, y, size, color = ink, width = 596, weight = 815, align = 'left') => {
    c.fillStyle = color
    c.font = weight + ' ' + size + 'px One, sans-serif'
    c.textAlign = align
    if ('letterSpacing' in c) c.letterSpacing = -size * .04 + 'px'
    const measured = Math.max(c.measureText(s).width, 1)
    const scale = Math.min(1, width / measured)
    c.save()
    c.translate(x, y)
    c.scale(scale, scale)
    c.fillText(s, 0, 0)
    c.restore()
    return measured * scale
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
  function trail(x, y, w, h, alpha, color = red, thickness = 12, points = profile) {
    if (!alpha) return
    c.save()
    c.beginPath()
    c.rect(x - thickness, y - thickness, (w + 2 * thickness) * alpha, h + thickness * 2)
    c.clip()
    c.beginPath()
    points.forEach((p, i) => c.lineTo(x + w * i / 15, y + (.1 + .8 * p) * h))
    c.lineCap = c.lineJoin = 'round'
    c.strokeStyle = color
    c.lineWidth = thickness
    c.stroke()
    c.restore()
  }
  function stock(t, dark, showTime = false) {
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
    text(showTime ? '금요일 약속' : 'GenRank API', 54, 1214, 32, color, 230, 775)
    text(showTime ? short(date) + ' 금요일 저녁 8시' : issue.week + ' 기준 4주', 666, 1213, 30, color, 315, 640, 'right')
  }
  // The exclusions are shown separately from the measured AI answer.
  function exchange(t) {
    const n = recent.length
    const earlier = clip.passed.length - n
    const solo = n === 1
    const duration = solo ? .85 : .51
    const w = solo ? 432 : n === 2 && recent.every(key => letters(issue, key).length < 9) ? 224 : 164
    text('금요일 초대장', 54, 189, 40, ink, 336, 740)
    if (earlier) text('앞선 ' + earlier + '편 생략', 666, 188, 34, ink, 248, 640, 'right')
    text((['', '한 편', '두 편', '세 편'][clip.passed.length] || clip.passed.length + '편') + '은 빼고', 47, 310, 100, red, 622, 890)
    recent.forEach((key, i) => {
      const cut = phase(t, .42 + i * .61, duration)
      const y = solo ? 762 : 592 + (i - (n - 1) / 2) * (n === 2 ? 232 : 168)
      c.save()
      c.globalAlpha = 1 - .5 * cut
      c.translate(solo ? 360 : 54 + w / 2, solo ? 516 : y)
      c.rotate((i % 2 ? 1 : -1) * .065 * ease(cut))
      art(key, -w / 2, -w * .375, w, w * .75)
      c.restore()
      c.save()
      c.textBaseline = 'middle'
      c.globalAlpha = 1 - .22 * cut
      const name = letters(issue, key)
      const x = solo ? 360 : 82 + w
      const limit = solo ? 584 : 655 - x
      const size = Math.min(solo ? 92 : 68, limit * 1.15 / name.length)
      const width = text(name, x, y, size, ink, limit, 840, solo ? 'center' : 'left')
      c.restore()
      trail(x - (solo ? width / 2 : 0) - 7, y - size * .34, width + 14, size * .68, cut, red, Math.max(8, size * .14))
    })
    const next = ease(phase(t, .57 + (n - 1) * .61 + duration, .48))
    // The invitation must also make sense as a still when motion is reduced.
    text('이번에 같이 볼 영화', 54, 934, 52)
    rect(54, 968, 612, 147, gold)
    rect(54, 1115, 612 * next, 8, red)
    c.save()
    c.textBaseline = 'middle'
    text(movie.title, 360, 1041, 92 + 6 * next, ink, 584, 880, 'center')
    c.restore()
  }
  function replyFeature(t) {
    rect(54, 140, 54, 54, paper)
    icon(row.ai, 60, 146, 42)
    text(row.ai + ' 답변', 122, 181, 39, gold, 287)
    text(row.week + ' 측정', 666, 180, 33, paper, 239, 680, 'right')
    text(issue.text, 54, 249, 44, paper, 612, 690)
    text(movie.title, 52, 362, 104, gold, 614, 890)
    art(slug, 54, 392, 612, 459)
    text('영화 소개', 54, 917, 36, gold, 180)
    text(movie.year + '  ·  ' + movie.director + ' 감독', 666, 917, 35, paper, 415, 680, 'right')
    const spacing = Math.min(58, 185 / intro.length)
    intro.forEach((part, i) => text(part, 54, 1047 + (i - (intro.length - 1) / 2) * spacing,
      Math.min(43, spacing * .77), paper, 612, 680))
    rect(54, 932, 137 * ease(phase(t, 3.77, .46)), 5, gold)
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
  function unique(t) {
    const n = row.titles.length
    const index = row.titles.indexOf(slug)
    const step = Math.min(164, 624 / n)
    const centre = i => 645 + (i - (n - 1) / 2) * step
    const size = Math.min(68, step * .69)
    const beat = 2.38 / (n - 1)
    const stamp = ease(phase(t, 3.48, .29))
    const open = ease(phase(t, 4.62, .68))
    if (open < 1) {
      stock(t, false)
      icon(row.ai, 54, 142, 47)
      text(row.ai, 113, 182, 40, red, 301)
      text(row.week + ' 측정', 666, 180, 33, ink, 240, 690, 'right')
      text(issue.text, 54, 247, 47, ink, 612)
      text('답변에 나온 ' + n + '편', 54, 309, 33, ink, 300, 680)
      text('다른 답변 ' + (issue.rows.length - 1) + '개 중', 666, 309, 33, ink, 300, 680, 'right')
      rect(54, 326, 612, 3, ink)
      row.titles.forEach((key, i) => {
        const y = centre(i)
        const enter = ease(phase(t, .69 * i / (n - 1) - .16, .16))
        const cut = i === index ? 0 : phase(t, 1.04 + (i > index ? i - 1 : i) * beat, Math.min(.58, beat))
        const marked = i === index && stamp > 0
        if (i < n - 1) rect(54, y + step / 2, 612, 1.5, '#d8d5c3')
        if (!enter) return
        c.save()
        c.textBaseline = 'middle'
        c.globalAlpha = enter * (1 - .42 * cut)
        const { name, count } = issue.films[key]
        const width = text(name, 74 + (1 - enter) * 32, y, size, marked ? red : ink, 461)
        // The graphite marks are evidence of repeats. Only the surviving
        // film gets the sender's own line, under its title on the print.
        c.globalAlpha = 1
        trail(67, y - size * .3, width + 16, size * .6, cut, '#676e69', Math.max(5, size * .115), graphite)
        c.globalAlpha = marked ? stamp : cut
        text((count - 1) + '개', 645, y, Math.min(45, size * .91), marked ? red : '#565e59', 92, 770, 'right')
        c.restore()
      })
      rect(54, 961, 612, 3, ink)
      text(stamp ? n + '편 중' : '다른 답변에도 나온', 54, 1041, 57)
      text(stamp ? '한 편만 남았어요.' : (n - 1) + '편을 지우면?', 52, 1120, 72, red, 613, 890)
    }

    // Open the red box at the title's actual position, revealing the
    // illustration through it at its original aspect ratio.
    const centreY = centre(index) * (1 - open) + 568.5 * open
    const height = Math.min(108, step - 1) * (1 - open) + 459 * open
    if (open) {
      c.save()
      c.globalAlpha = open
      stock(t, true)
      c.beginPath()
      c.rect(54, centreY - height / 2, 612, height)
      c.clip()
      c.globalAlpha = 1
      art(slug, 54, centreY - 229.5, 612, 459)
      c.restore()
      c.save()
      c.globalAlpha = phase(t, 4.89, .34)
      text('AI 답변 ' + issue.rows.length + '개 중', 54, 202, 49, gold)
      text('이 답변에만 나왔어요.', 52, 288, 72, paper, 615, 880)
      const width = text(movie.title, 360, 963, 126, paper, 612, 890, 'center')
      trail(360 - width / 2, 986, width, 29, phase(t, 5.19, .55), red, 11)
      text(movie.year + '  ·  ' + movie.director + ' 감독', 360, 1096, 42, gold, 604, 710, 'center')
      c.restore()
    }
    if (stamp) {
      c.save()
      c.globalAlpha = stamp
      c.translate(360, centreY)
      const zoom = 1 + .14 * (1 - stamp)
      c.scale(zoom, zoom)
      c.beginPath()
      c.rect(-306, -height / 2, 612, height)
      c.lineWidth = 6 + 7 * (1 - stamp)
      c.strokeStyle = red
      c.stroke()
      c.restore()
    }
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
    text(kind === 'u' ? '금요일에 같이 볼래요?' : '이번엔 같이 볼래요?', 51, 228, 61, red)
    art(slug, 54, 278, 612, 459)
    text(movie.title, 50, 860, 113, ink, 610, 880)
    text(movie.year + '  ·  ' + movie.director + ' 감독', 56, 927, 37, ink, 390, 660)
    text((kind === 'u' ? date : short(date)) + ' 금요일', 54, 1020, 57, red, 398, 855)
    text('저녁 8시', 56, 1090, 48, ink)
    if (qr) {
      const size = 5
      rect(461, 904, 205, 205, '#ffffff')
      qr.forEach((cells, y) => cells.forEach((on, x) => {
        if (on) rect(481 + x * size, 924 + y * size, size, size, '#101913')
      }))
      text('관람처 열기', 563, 1140, 28, ink, 215, 690, 'center')
    } else if (recent.length) {
      rect(447, 951, 4, 132, red)
      text('초대 링크에서', 666, 995, 36, ink, 194, 690, 'right')
      text('관람처 확인', 666, 1061, 41, red, 194, 800, 'right')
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
  const two = t => {
    stock(t, true)
    if (recent.length) replyFeature(t)
    else if (gap) pair(t)
    else feature(t)
  }
  const three = t => { stock(t, false); invitation(t) }
  return (t) => {
    if (!recent.length && kind === 'u' && t < 7.20) {
      unique(t)
      change(t, 6.72, three)
    } else if (t < 3.72) {
      stock(t, false, recent.length > 0)
      if (recent.length) exchange(t)
      else if (gap) grid(t)
      else list(t)
      change(t, 3.24, two)
    } else if (t < 7.20) {
      two(t)
      change(t, 6.72, three)
    } else three(t)
  }
}
