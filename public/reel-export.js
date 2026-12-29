import { inviteMatrix } from './invite.js'
import { printFor } from './reel-art.js'
import { programme } from './reel-programme.js'
import { viewing } from './reel-watch.js'

export function download(blob, filename) {
  const a = document.createElement('a')
  a.href = URL.createObjectURL(blob)
  a.download = filename
  document.body.append(a)
  a.click()
  a.remove()
  setTimeout(() => URL.revokeObjectURL(a.href), 30000)
}

const stamp = ms => new Date(ms).toISOString().replace(/[-:]/g, '').replace(/\.\d{3}Z$/, 'Z')
const compact = date => date.replaceAll('-', '')
const monthDay = date => date.slice(5).replace('-', '.')
const koreanDate = date => Number(date.slice(5, 7)) + '월 ' + Number(date.slice(8)) + '일'
const title = slug => '〈' + programme[slug].title + '〉'

function programmeRows(ticket) {
  return ticket.steps.map((step, index) => {
    const film = programme[step.slug]
    const offer = viewing(step.slug)
    const watch = step.watch || offer.href
    const library = watch.startsWith('https://www.kmdb.or.kr/db/videos/')
    const label = library ? '상암 영상도서관 소장 정보' : watch === offer.href ? offer.label : film.watchLabel
    const note = watch === offer.href ? offer.note : ''
    return { ...step, watch, film, label, note, library, number: index + 1 }
  })
}

function textField(value) {
  return value.replace(/\\/g, '\\\\').replace(/\r\n?|\n/g, '\\n').replace(/[,;]/g, mark => '\\' + mark)
}

// An iCalendar line has room for 75 UTF-8 bytes, including the continuation space.
const utf8 = new TextEncoder()
function fold(line) {
  let bytes = 0
  let result = ''
  for (const ch of line) {
    const width = utf8.encode(ch).length
    if (bytes + width > 75) {
      result += '\r\n '
      bytes = 1
    }
    result += ch
    bytes += width
  }
  return result
}

function times({ date, film, library }) {
  if (library) {
    const next = new Date(date + 'T00:00:00Z')
    next.setUTCDate(next.getUTCDate() + 1)
    return [
      'DTSTART;VALUE=DATE:' + compact(date),
      'DTEND;VALUE=DATE:' + stamp(next).slice(0, 8),
      'TRANSP:TRANSPARENT',
    ]
  }
  const start = Date.parse(date + 'T20:00:00+09:00')
  return ['DTSTART:' + stamp(start), 'DTEND:' + stamp(start + film.minutes * 60000), 'LOCATION:집']
}

// A guest can keep just the date in the invitation. No encoded invitation,
// watched films or other Fridays are copied into a shared calendar.
export function invitationCalendar({ slug, date, row }, question, source) {
  return calendarText({ invitation: true, question, source,
    steps: [{ slug, date, week: row.week, ai: row.ai }] })
}

export function calendarText(ticket) {
  const remaining = programmeRows(ticket).filter(step => !step.seen)
  if (!remaining.length) return ''
  const now = stamp(Date.now())
  const events = remaining.flatMap(step => {
    const { slug, film, library, watch } = step
    const summary = '금요 영화제' + (ticket.invitation ? '' : ' ' + step.number + '주 차') + ' · ' + title(slug) +
      (library ? ' 상암 영상도서관 소장 정보 확인' : '')
    const description = [
      film.director + ' 감독 · ' + film.year + '년 · ' + film.minutes + '분',
      film.intro,
      '',
      library ? '방문 전에 자료 이용 가능 여부와 운영 시간을 확인하세요. 이 일정으로 관람이 예약되지는 않아요.' :
        '한국 시간으로 금요일 저녁 8시에 시작해요. 관람 전에 제공 여부를 확인하세요.',
      step.label + ' · ' + watch,
      ...(!library && step.note ? [step.note] : []),
      '',
      ...(ticket.invitation ? [] : [(step.manual && ticket.seeds.length ? '직접 고른 개막작 · ' : '') + opening(ticket) + ' · ' + ticket.link]),
      'GenRank.com · ' + step.week + ' 측정 주 · ' + step.ai,
      ticket.question,
      ticket.source,
    ].join('\n')
    return [
      'BEGIN:VEVENT',
      'UID:friday-' + compact(step.date) + '-' + encodeURIComponent(slug) + '@differ.brian-dev.cloud',
      'DTSTAMP:' + now,
      ...times(step),
      'SUMMARY:' + textField(summary),
      'DESCRIPTION:' + textField(description),
      'URL:' + new URL(watch).href,
      'END:VEVENT',
    ]
  })
  return [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//THE ONE//Friday Film Festival//KO',
    'CALSCALE:GREGORIAN',
    ...events,
    'END:VCALENDAR',
    '',
  ].map(fold).join('\r\n')
}

const ink = '#20241f'
const red = '#c73422'
const paper = '#f8f4e8'
const muted = '#575c53'
const face = 'One, "Apple SD Gothic Neo", "Malgun Gothic", sans-serif'

// The page only allows same-origin and data images. Each print is self-contained.
async function frame(slug, width, height) {
  const svg = printFor(slug).replace('width="160" height="120"', 'width="' + width + '" height="' + height + '"')
  const image = new Image()
  image.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg)
  await image.decode()
  return image
}

function opening({ seeds, steps }) {
  if (!seeds.length) return '처음 고른 영화 ' + title(steps[0].slug)
  const first = title(seeds[0])
  if (seeds.length === 1) return first + ' 한 편에서 시작한 상영표'
  const names = seeds.length === 2 ? first + ', ' + title(seeds[1]) : first + ' 외 ' + (seeds.length - 1) + '편'
  return names + '에서 시작한 상영표'
}

function timeAndPlace({ library, label, watch }) {
  if (library) return ['소장 확인', '상암 영상도서관']
  if (watch.startsWith('https://kmdb.or.kr/vod/')) return ['20:00', 'KMDb VOD']
  const provider = label.includes('에서') ? label.split('에서')[0] : '집에서'
  return ['20:00', provider + (label.includes('대여') ? ' 대여' : '')]
}

function runningTime(rows) {
  const total = rows.reduce((sum, step) => sum + step.film.minutes, 0)
  const hours = Math.floor(total / 60)
  const minutes = total % 60
  return [hours && hours + '시간', minutes && minutes + '분'].filter(Boolean).join(' ')
}

export async function posterBlob(ticket) {
  const rows = programmeRows(ticket)
  const n = rows.length
  if (!n) throw new RangeError('상영표에 담긴 영화가 없어요.')
  const width = 1080
  const margin = 54
  const right = width - margin
  const span = right - margin
  const top = 316
  const body = Math.max(784, n * 104)
  const row = body / n
  const bottom = top + body
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = bottom + 250
  const qr = ticket.scan && inviteMatrix(ticket.scan)
  const c = canvas.getContext('2d')
  if (!c) throw new Error('포스터를 그릴 수 없어요.')

  function block(x, y, w, h, colour) {
    c.fillStyle = colour
    c.fillRect(x, y, w, h)
  }
  function text(value, x, y, size, weight, colour, limit, align = 'left') {
    c.fillStyle = colour
    c.textAlign = align
    c.textBaseline = 'middle'
    c.font = weight + ' ' + size + 'px ' + face
    c.letterSpacing = size > 36 ? '-0.045em' : '-0.02em'
    const measured = c.measureText(value).width
    if (measured > limit) {
      size = Math.max(23, Math.floor(size * limit / measured))
      c.font = weight + ' ' + size + 'px ' + face
    }
    c.fillText(value, x, y, limit)
  }
  function seenSeal(x, y) {
    c.save()
    c.translate(x, y)
    c.rotate(-0.12)
    c.strokeStyle = red
    c.lineWidth = 4
    c.strokeRect(-68, -28, 136, 56)
    c.lineWidth = 1
    c.strokeRect(-63, -23, 126, 46)
    text('관람 완료', 0, 2, 27, 850, red, 112, 'center')
    c.restore()
  }
  function synopsis(intro, x, middle) {
    const lines = []
    let line = ''
    c.font = '550 27px ' + face
    c.letterSpacing = '-0.02em'
    for (const word of intro.split(' ')) {
      const next = line ? line + ' ' + word : word
      if (line && c.measureText(next).width > right - x) {
        lines.push(line)
        line = word
      } else line = next
    }
    lines.push(line)
    const lineHeight = Math.min(39, 218 / lines.length)
    lines.forEach((part, i) => {
      text(part, x, middle + (i - (lines.length - 1) / 2) * lineHeight,
        Math.min(27, lineHeight * 0.75), 550, ink, right - x)
    })
  }

  // A short programme fills the top of a landscape strip. Longer programmes
  // run down a vertical strip so even 24 dates retain a readable type size.
  const short = n <= 2
  const strip = Math.min(290, Math.round(row * 1.5) + 40)
  const imageWidth = short ? span / n - 10 : strip - 42
  const imageHeight = short ? 480 : Math.round(row) - 10
  const images = await Promise.all(rows.map(step => frame(step.slug, imageWidth, imageHeight)))
  await document.fonts.ready
  block(0, 0, width, canvas.height, paper)
  text('THE ONE', margin, 56, 36, 930, red, 170)
  text(ticket.question, 248, 57, 26, 640, ink, 419)
  const start = rows[0].date.replaceAll('-', '.')
  const end = rows.at(-1).date.replaceAll('-', '.')
  text(n === 1 ? start : start + ' — ' + end, right, 57, 27, 710, ink, 340, 'right')
  block(margin, 92, span, 3, ink)
  text('금요 영화제', margin - 4, 184, 132, 920, ink, 700)
  text(n + '주', right, 184, 130, 910, red, 255, 'right')
  const entry = qr && ticket.seeds.length ? ticket.seeds.map(title).join(' ') + ' 빼고 만든 상영표' : opening(ticket)
  text(entry + (rows[0].manual && ticket.seeds.length ? ' · 첫 주는 직접 선택' : ''), margin, 272, 39, 690, ink, span)

  const filmWidth = short ? span : strip
  const filmHeight = short ? imageHeight + 42 : body
  block(margin, top, filmWidth, filmHeight, ink)
  const holes = Math.floor((short ? filmWidth : filmHeight) / 26)
  for (let i = 0; i < holes; i++) {
    const pos = Math.round((i + 0.5) * (short ? filmWidth : filmHeight) / holes)
    for (const edge of [5, (short ? filmHeight : filmWidth) - 15]) {
      if (short) block(margin + pos - 7, top + edge, 14, 10, paper)
      else block(margin + edge, top + pos - 7, 10, 14, paper)
    }
  }
  rows.forEach((step, i) => {
    const { film, date, seen } = step
    const [time, how] = timeAndPlace(step)
    const credit = film.director + ' · ' + film.year +
      (n === 1 && !ticket.hinge && !seen ? '' : ' · ' + film.minutes + '분')
    if (short) {
      const x = margin + i * span / n
      const limit = span / 2 - 28
      const y = top + filmHeight
      c.drawImage(images[i], x + 5, top + 21)
      text(monthDay(date) + ' 금요일', x, y + 50, 33, 780, red, limit - 160)
      text(film.title, x, y + 121, 66, 870, ink, limit)
      text(credit, x, y + 176, 27, 550, muted, limit)
      if (seen) seenSeal(x + limit - 75, y + 47)
      else text(how + ' · ' + time, x, y + 226, 33, 710, ink, limit)
      if (n === 1) synopsis(film.intro, margin + span / 2, y + 131)
      return
    }
    const y = top + row * i
    const middle = y + row / 2
    const dateX = margin + strip + 31
    const nameX = dateX + 144
    const limit = right - nameX - 170
    const gap = Math.min(32, row * 0.19)
    c.drawImage(images[i], margin + 21, Math.round(y) + 5)
    if (i) block(dateX, Math.round(y), right - dateX, 1, '#a19e8e')
    text(monthDay(date), dateX, middle - gap, 39, 810, red, 120)
    text(i === 0 ? '개막작' : i === n - 1 ? '폐막작' : (i + 1) + '주 차', dateX, middle + gap, 26, 590, muted, 120)
    text(film.title, nameX, middle - gap, Math.min(53, row * 0.39), 820, ink, limit)
    text(credit, nameX, middle + gap, 25, 540, muted, limit)
    if (seen) seenSeal(right - 75, middle)
    else {
      text(time, right, middle - gap, 34, 750, ink, 160, 'right')
      text(how, right, middle + gap, 25, 570, muted, 162, 'right')
    }
  })

  for (let x = 0; x < width; x += 24) block(x, bottom + 32, 13, 2, muted)
  const { hinge } = ticket
  const count = rows.filter(step => step.seen).length
  const note = hinge ? koreanDate(hinge.week) + ' ' + hinge.ai + ' 답변 하나를 빼면' :
    count ? '지금까지 본 영화' : n === 1 ? '상영 시간' : n + '편을 모두 보는 데 걸리는 시간'
  const result = hinge ? n + '편 → ' + hinge.left + '편' : count ? count + ' / ' + n + '편' : runningTime(rows)
  if (ticket.discovery) {
    text(ticket.discovery.label, margin, bottom + 74, 33, 680, ink, qr ? span - 195 : span)
    text(ticket.discovery.note, margin, bottom + 123, 43, 850, red, qr ? span - 195 : span)
  } else if (qr) {
    text(note, margin, bottom + 74, 33, 680, ink, span - 195)
    text(result, margin, bottom + 123, 46, 850, red, span - 195)
  } else {
    text(note, margin, bottom + 101, 36, 730, ink, 590)
    text(result, right, bottom + 100, 69, 890, red, 370, 'right')
  }
  block(margin, bottom + 161, qr ? span - 185 : span, 3, ink)
  const answers = ticket.answers ? ' · 답변 ' + ticket.answers + '개' : ''
  text('GenRank.com · ' + ticket.week.replaceAll('-', '.') + ' 기준 4주' + answers, margin, bottom + 201, 25, 600, muted, 585)
  if (qr) {
    text('상영표 열기 →', right - 194, bottom + 201, 24, 730, ink, 170, 'right')
    const x = right - 164
    const y = bottom + 51
    block(x, y, 164, 164, '#fff')
    qr.forEach((row, j) => row.forEach((dark, i) => {
      if (dark) block(x + 16 + i * 4, y + 16 + j * 4, 4, 4, '#101310')
    }))
  } else text(new URL(ticket.link).host, right, bottom + 201, 25, 730, ink, 380, 'right')

  return new Promise((resolve, reject) => {
    canvas.toBlob(blob => blob ? resolve(blob) : reject(new Error('포스터를 저장할 수 없어요.')), 'image/png')
  })
}
