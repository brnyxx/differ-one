import { topicFrame } from './art.js'
import { letters } from './arcade/art.js'
import { label } from './ui.js'
import { timeLabel, slotTime } from './appointment.js'

// Draw only the decision. Never include the invitation, private title or individual ballot.
export async function decisionCard(topic, room) {
  const page = document.createElement('canvas')
  page.width = 1080
  page.height = 1350
  const c = page.getContext('2d')
  const row = room.matches?.top[0]
  const art = new Image()
  const icon = new Image()
  const movie = topic.key === 'movie'
  art.src = movie ? '/arcade/movie-night.webp' : '/arcade/topics.webp'
  icon.src = '/icon.svg'
  await Promise.all([art.decode(), icon.decode(), document.fonts.ready])
  function drawTopic(x, y, w, height) {
    if (movie) return c.drawImage(art, x, y, w, height)
    const source = topicFrame(topic.key)
    c.drawImage(art, source.x, source.y, 627, 627, x + (w - height) / 2, y, height, height)
  }
  const ink = '#211d37',
    muted = '#55516c',
    paper = '#faf9ff'
  const colors = ['#ff6540', '#ffbb16', '#426ef6', '#4ea87d', '#ff80a7', '#9a7ce2']
  const font = (size, weight) => {
    c.font = `${weight} ${size}px 'Differ UI', 'Apple SD Gothic Neo', 'Malgun Gothic', sans-serif`
  }
  function text(s, x, y, size, weight = 700, color = ink, align = 'left', width = 922) {
    font(size, weight)
    while (c.measureText(s).width > width && size > 24) font(--size, weight)
    c.fillStyle = color
    c.textBaseline = 'middle'
    c.textAlign = align
    c.fillText(s, x, y, width)
  }
  function line(x0, y0, x1, y1, dash = []) {
    c.beginPath()
    c.setLineDash(dash)
    c.moveTo(x0, y0)
    c.lineTo(x1, y1)
    c.stroke()
    c.setLineDash([])
  }
  const title = (name) => {
    for (let size = 106; size >= 38; size -= 2) {
      font(size, 900)
      const lines = ['']
      for (const word of name.split(/\s+/)) {
        if (c.measureText(word).width > 932) {
          lines.push('', '')
          break
        }
        const phrase = (lines.at(-1) + ' ' + word).trim()
        if (c.measureText(phrase).width <= 932) lines[lines.length - 1] = phrase
        else lines.push(word)
      }
      if (lines.length > 2) continue
      lines.forEach((s, i) =>
        text(s, 540, 314 + (i - (lines.length - 1) / 2) * size * 1.12, size, 900, ink, 'center')
      )
      return
    }
    const chars = Array.from(name)
    const half = Math.ceil(chars.length / 2)
    text(chars.slice(0, half).join(''), 540, 285, 44, 850, ink, 'center')
    text(chars.slice(half).join(''), 540, 340, 44, 850, ink, 'center')
  }
  c.fillStyle = paper
  c.fillRect(0, 0, page.width, page.height)
  c.lineCap = 'round'
  c.fillStyle = '#17162b'
  c.fillRect(0, 0, page.width, 156)
  c.drawImage(icon, 70, 43, 80, 68)
  c.save()
  c.translate(172, 58)
  c.scale(5.5, 5.5)
  c.fillStyle = '#8dffd0'
  c.fill(new Path2D(letters.path))
  c.restore()
  text(
    topic.name + '  ·  ' + room.size + (room.local ? '명 함께 선택' : '명 전원 동의'),
    1010,
    80,
    34,
    710,
    paper,
    'right',
    540
  )
  c.lineWidth = 2
  c.strokeStyle = '#d1cce5'
  line(70, 156, 1010, 156, [6, 10])
  if (room.program) {
    const p = room.program
    const m = p.discovery
    for (const [i, d] of p.dates.entries()) {
      const top = 205 + i * 332
      c.fillStyle = i ? '#dfeaff' : '#ffe59a'
      c.beginPath()
      c.roundRect(65, top, 950, 303, 35)
      c.fill()
      text(
        i < p.step ? '완료' : i ? '다음 약속' : '첫 약속',
        109,
        top + 54,
        33,
        820,
        i ? '#2348a1' : '#7c4503'
      )
      if (p.schedule) {
        text(slotTime(p.schedule, i), 965, top + 54, 28, 640, ink, 'right', 642)
      }
      text(d.name, 107, top + 145, 75, 895, ink, 'left', 865)
      text(
        d.reasons
          .map((r, j) => {
            const e = d.evidence?.[j]
            return r + (e ? '  ' + e.n + '/' + e.d : '')
          })
          .join('   ·   '),
        110,
        top + 243,
        33,
        680,
        ink,
        'left',
        860
      )
    }
    drawTopic(57, 917, 378, 252)
    text(m ? m.name : '다음에도 같이!', 448, 985, 47, 880, ink, 'left', 556)
    text(
      m ? '두 질문에 ' + m.n + '/' + m.d + '회' : '한 번에 안 맞던 취향도',
      450,
      1053,
      33,
      740,
      muted,
      'left',
      546
    )
    text(
      m ? m.label + ' 질문엔 0회' : '두 번이면 함께할 수 있어요.',
      450,
      1106,
      33,
      740,
      muted,
      'left',
      546
    )
  } else {
    title(row.name)
    drawTopic(205, 426, 670, 447)
    if (room.schedule) {
      text(timeLabel(room.schedule), 540, 917, 44, 800, ink, 'center')
    } else text('의견은 달라도, 결정은 같이.', 540, 917, 46, 850, ink, 'center')
    c.lineWidth = 2
    line(70, 984, 1010, 984, [6, 10])
    const many = room.qs.length > 3
    const dy = many ? 65 : 68
    const lines = many ? Math.ceil(room.qs.length / 2) : room.qs.length
    for (const [i, q] of room.qs.entries()) {
      const x = many && i % 2 ? 560 : 72
      const w = many ? 445 : 920
      const y = 1112 + ((many ? Math.floor(i / 2) : i) - (lines - 1) / 2) * dy
      const e = row.evidence.find((v) => v.q === q)
      c.beginPath()
      c.arc(x + 10, y, 10, 0, 2 * Math.PI)
      c.fillStyle = colors[i]
      c.fill()
      text(label(topic, q), x + 40, y, many ? 30 : 36, 740, ink, 'left', w - (many ? 168 : 214))
      text(
        e ? e.n + ' / ' + e.d + '회' : '언급 없음',
        x + w,
        y,
        many ? 27 : 33,
        720,
        muted,
        'right',
        many ? 120 : 174
      )
    }
  }
  line(70, 1242, 1010, 1242)
  text(
    '최근 4주 언급 수 · ' + topic.week + ' 측정 주 · 출처: GenRank.com',
    70,
    1293,
    25,
    540,
    muted,
    'left',
    650
  )
  text(
    ['localhost', '127.0.0.1'].includes(location.hostname) ? 'differ.brian-dev.cloud' : location.host,
    1010,
    1293,
    25,
    740,
    ink,
    'right',
    292
  )
  return new Promise((resolve, reject) =>
    page.toBlob(
      (file) =>
        file
          ? resolve(file)
          : reject(new Error('카드를 저장할 수 없어요. 결정 공유하기로 다시 시도해 주세요.')),
      'image/png'
    )
  )
}
