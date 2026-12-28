import { inviteMatrix } from '../invite.js'
import { ask, seal, shortDate, writtenOn, opening, responseLine } from './ticket-view.js'

// Render in this browser. The original line, the reply and the invitation
// are never sent to a thumbnail or QR service. Completed letters omit the URL.
export async function mailImage(mail, invite) {
  const { note, reply, pair, choice, week } = mail
  const title = pair.movies[choice].name
  await Promise.allSettled([document.fonts.load('700 54px Cinema', title), document.fonts.load('660 32px One')])
  const width = 1080
  const canvas = document.createElement('canvas')
  const c = canvas.getContext('2d')
  const wine = '#751f31', ink = '#31201d', red = '#892637', paper = '#fffaee', sand = '#d2bba8'
  const family = 'One, "Apple SD Gothic Neo", sans-serif'
  const serif = 'Cinema, Batang, serif'
  const type = (size, weight, font) => { c.font = weight + ' ' + size + 'px ' + font }
  const wrap = (text, size, max, font = serif) => {
    type(size, 700, font)
    const rows = []
    let row = ''
    const chars = typeof Intl.Segmenter === 'function'
      ? [...new Intl.Segmenter('ko', { granularity: 'grapheme' }).segment(text)].map((s) => s.segment)
      : Array.from(text)
    for (const char of chars) {
      if (row && c.measureText(row + char).width > max) {
        const space = row.lastIndexOf(' ')
        if (space > row.length * .58 && char !== ' ') {
          rows.push(row.slice(0, space))
          row = row.slice(space + 1)
        } else {
          rows.push(row)
          row = ''
        }
      }
      row = (row + char).trimStart()
    }
    if (row) rows.push(row)
    return rows
  }
  // Keep a short second sentence together when it fits on the next line.
  const messageLines = (text, size, font = serif) => {
    const lines = wrap(text, size, 870, font)
    if (lines.length !== 2) return lines
    let best = Infinity
    for (const { index } of text.matchAll(/ /g)) {
      const left = text.slice(0, index)
      const right = text.slice(index + 1)
      const a = c.measureText(left).width
      const b = c.measureText(right).width
      if (!a || !b || a > 870 || b > 870) continue
      const cost = Math.abs(a - b) - (/[?!。.！？]$/.test(left) ? size * 4 : 0)
      if (cost < best) {
        best = cost
        lines[0] = left
        lines[1] = right
      }
    }
    return lines
  }
  const titleSize = title.length > 15 ? 66 : 80
  const heading = wrap(title, titleSize, 690)
  const context = reply ? [] : wrap(opening(pair, choice), 34, 870, family)
  const noteSize = 47
  const body = messageLines(note, noteSize)
  const answer = reply ? messageLines(reply, noteSize) : []
  const response = reply && Number.isInteger(mail.reaction) ? messageLines(responseLine(mail), 32, family) : []
  const responseHeight = response.length ? response.length * 47 + 14 : 0
  const lead = 291 + heading.length * (titleSize + 16)
  const top = lead + context.length * 54 + 32
  const middle = top + body.length * 72 + 114
  const height = Math.max(1440, middle + responseHeight + (reply ? 138 + answer.length * 72 : 0) + 487)
  canvas.width = width
  canvas.height = height
  function rect(x, y, w, height, fill) {
    c.fillStyle = fill
    c.fillRect(x, y, w, height)
  }
  function typeLine(text, x, y, size, color, weight = 660, font = family, align = 'left', max = 880) {
    type(size, weight, font)
    c.textAlign = align
    c.fillStyle = color
    c.fillText(text, x, y, max)
  }
  function rule(y, dashed = false) {
    c.setLineDash(dashed ? [12, 12] : [])
    c.beginPath()
    c.strokeStyle = sand
    c.lineWidth = 2
    c.moveTo(98, y)
    c.lineTo(982, y)
    c.stroke()
    c.setLineDash([])
  }

  rect(0, 0, width, height, red)
  rect(28, 28, width - 56, height - 56, paper)
  rect(45, 45, width - 90, 112, red)
  typeLine('영 화  편 지', 94, 116, 46, paper, 700, serif)
  typeLine('THE ONE', 986, 118, 40, paper, 900, family, 'right')
  typeLine(reply ? ask(pair.questions[choice]) : '권하고 싶은 영화', 96, 246, 34, wine, 660, family, 'left', 640)
  const stamp = seal(writtenOn(mail.expires).slice(2)).replace('<svg ', ' <svg xmlns="http://www.w3.org/2000/svg" color="' + red + '" width="512" height="376" ')
  const img = new Image()
  img.src = 'data:image/svg+xml;charset=UTF-8,' + encodeURIComponent(stamp.trim())
  await img.decode()
  c.drawImage(img, 759, 190, 228, 168)
  heading.forEach((text, i) => typeLine(text, 90, 270 + titleSize + i * (titleSize + 16), titleSize, wine, 700, serif))
  context.forEach((text, i) => typeLine(text, 96, lead + 32 + i * 54, 34, '#614841', 630))
  rule(top)
  typeLine('보낸 한 줄', 96, top + 66, 32, red)
  body.forEach((text, i) => typeLine(text, 96, top + 143 + i * 72, noteSize, ink, 700, serif))
  if (reply) {
    typeLine('답장', 96, middle + 44, 32, red)
    answer.forEach((text, i) => typeLine(text, 96, middle + 124 + i * 72, noteSize, wine, 700, serif))
    const afterReply = middle + 128 + answer.length * 72
    response.forEach((text, i) => typeLine(text, 96, afterReply + i * 47, 32, '#614841'))
  }

  const cut = height - 434
  rule(cut, true)
  for (const x of [24, width - 24]) {
    c.beginPath()
    c.arc(x, cut, 42, 0, 2 * Math.PI)
    c.fillStyle = red
    c.fill()
  }
  const withCode = invite && !reply
  const cell = withCode ? 152 : 251
  const textEnd = withCode ? 366 : 430
  const indices = [choice, 1 - choice]
  typeLine('AI에 물은 말', 96, cut + 87, 30, ink)
  for (const [i, index] of indices.entries()) {
    const q = pair.questions[index]
    const y = cut + 166 + i * 92
    const name = pair.movies[index].name
    const lines = wrap(name, 27, cell - 8)
    const x = textEnd + cell * (i + .5)
    if (lines.length === 2) {
      lines.forEach((line, j) => typeLine(line, x, cut + 56 + j * 32, 27, i ? ink : wine, 700, serif, 'center', cell - 9))
    } else {
      typeLine(name, x, cut + 79, 30, i ? ink : wine, 700, serif, 'center', cell - 9)
    }
    const labels = wrap(ask(q), 29, textEnd - 100, family)
    labels.forEach((line, j) => typeLine(line, 96, y + j * 34 - (labels.length > 1 ? 9 : 0), 29, ink, 660, family, 'left', textEnd - 99))
    for (const [col, film] of indices.entries()) {
      const center = textEnd + cell * (col + .5)
      const n = q.counts[film]
      const tint = col ? '#715250' : wine
      typeLine(n + '번', center, y, 38, tint, 725, family, 'center')
      const step = Math.floor((cell - 16) / 24)
      for (let j = 0; j < 24; j++) rect(center + (j - 12) * step, y + 14, step - 1, 13, j < n ? tint : '#e8d7c9')
    }
  }
  typeLine('GenRank API · ' + shortDate(week) + ' 기준 4주 · 질문당 답변 24개', 96, cut + 350, 25, ink, 540, family, 'left', withCode ? 606 : 860)
  if (withCode) {
    const matrix = inviteMatrix(invite)
    if (!matrix) throw new Error('이 주소는 QR 코드에 담기 어려워요. 링크를 복사해 주세요.')
    const step = 6, size = (matrix.length + 8) * step
    rect(742, cut + 66, size, size, 'white')
    matrix.forEach((row, i) => row.forEach((dark, j) => {
      if (dark) rect(742 + (4 + j) * step, cut + 66 + (4 + i) * step, step, step, ink)
    }))
    typeLine('답장 쓰기', 742 + size / 2, cut + 350, 28, wine, 680, family, 'center')
  }
  return canvas.toDataURL('image/png')
}
