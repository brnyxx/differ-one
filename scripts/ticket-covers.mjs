// Optional offline export like share-cards.mjs. Only public measurements
// enter the 1200 × 630 cover. A private link has one generic envelope.
import { createRequire } from 'node:module'
import { writeFile, readFile, mkdir } from 'node:fs/promises'
import { join } from 'node:path'
import { dataDir, readIndex } from '../sync.js'
import { createCatalog } from '../match.js'
import { ticketDeck } from '../ticket-pairs.js'
import { ticketPage } from '../ticket-pages.js'
import { pageMeta } from '../pages.js'
import { ask } from '../public/arcade/ticket-view.js'

const { chromium } = createRequire(import.meta.url)(process.env.PW || 'playwright-core')
const movie = createCatalog(await readIndex()).movie
const deck = ticketDeck(movie)
const output = join(dataDir, 'cards')
await mkdir(output, { recursive: true })
const browser = await chromium.launch({ headless: true, args: ['--disable-background-networking', '--disable-gpu'] })
try {
  const tab = await browser.newPage({ viewport: { width: 1200, height: 630 }, offline: true })
  const font = async (name) => (await readFile(new URL('../public/' + name, import.meta.url))).toString('base64')
  await tab.setContent(`<!doctype html><meta charset="UTF-8"><style>
    @font-face{font-family:S;src:url(data:font/woff2;base64,${await font('arcade/cinema.woff2')});font-weight:700}
    @font-face{font-family:P;src:url(data:font/woff2;base64,${await font('pretendard.woff2')});font-weight:100 950}
    body{margin:0}</style><canvas width="1200" height="630"></canvas>`)
  const files = ['movie-letter', 'movie-ticket', ...deck.pairs]
  for (const item of files) {
    const pair = typeof item !== 'string' ? item : null
    const file = pair ? join(output, pageMeta(ticketPage(movie, pair.id)).hash + '.png') :
      new URL('../public/share/' + item + '.png', import.meta.url)
    const bytes = await tab.evaluate(async ({ letter, pair, date }) => {
      await Promise.all([document.fonts.load('700 60px S', '영화 편지'), document.fonts.load('800 48px P', '한 편')])
      const canvas = document.querySelector('canvas')
      const ctx = canvas.getContext('2d')
      const red = '#872636', ink = '#581522', paper = '#fff9ec', pink = '#e7c8b7'
      function box(x, y, w, height, color) {
        ctx.fillStyle = color
        ctx.fillRect(x, y, w, height)
      }
      function type(t, x, y, size, max, color = paper, style = '700 S', align = 'left') {
        const [weight, font] = style.split(' ')
        ctx.font = weight + ' ' + size + 'px ' + font
        ctx.textAlign = align
        ctx.fillStyle = color
        ctx.fillText(t, x, y, max)
      }
      function line(points, color, width = 3) {
        ctx.beginPath()
        points.forEach(([x, y], i) => { if (!i) ctx.moveTo(x, y); else ctx.lineTo(x, y) })
        ctx.strokeStyle = color
        ctx.lineWidth = width
        ctx.stroke()
      }
      box(0, 0, 1200, 630, red)
      type('THE ONE', 68, 104, 38, 210, paper, '920 P')
      type('영화 편지', 260, 103, 31, 160, paper, '700 P')
      const lines = letter ? ['영화 한 편과', '편지가 왔어요.'] : pair ? ['둘 중 한 편을', '권한다면?'] : ['영화 한 편에', '마음 한 줄.']
      lines.forEach((t, i) => type(t, 62, 281 + i * 108, 86, 500))
      type(letter ? '친구가 건넨 한 줄을 읽고 답장해 보세요.' : pair ? 'GenRank API  ·  ' + date + ' 기준 4주' : '친구에게 짧은 편지를 보내세요.',
        70, 531, 31, 495, paper, '570 P')
      ctx.save()
      ctx.translate(853, 312)
      ctx.rotate(-.075)
      ctx.shadowColor = '#36101b55'
      ctx.shadowBlur = 35
      ctx.shadowOffsetY = 19
      box(-237,-212,474,424,paper)
      ctx.shadowColor = 'transparent'
      if (pair) {
        type('오늘 권하고 싶은 두 편', -192, -138, 30, 396, ink, '690 P')
        for (let i = 0; i < 2; i++) {
          const y = -59 + i * 139
          type(pair.words[i], -192, y, 25, 378, red, '630 P')
          type(pair.movies[i].name, -192, y + 59, 44, 382, ink)
        }
        line([[-194, 33], [194, 33]], pink, 2)
      } else {
        box(-215,-191,430,112,red)
        type('영 화 편 지', 0, -115, 64, 393, paper, '700 S', 'center')
        for (let i = 0; i < 3; i++) {
          const y = -33 + i * 36
          box(-164, y, [320,270,207][i], 6, pink)
        }
        for (const side of [-1,1]) {
          line([[side * 237, -50],[0, 92],[side * -237,-50]],red,4)
          line([[side * 237,212],[side * 60,63]],red,4)
        }
        ctx.beginPath()
        ctx.arc(0,87,44,0,Math.PI*2)
        ctx.fillStyle = red
        ctx.fill()
        type('1',0,104,52,72,paper,'700 S','center')
      }
      ctx.restore()
      return canvas.toDataURL().split(',')[1]
    }, { letter: item === 'movie-letter', pair: pair && { movies: pair.movies, words: pair.questions.map(ask) }, date: movie.week })
    await writeFile(file, Buffer.from(bytes, 'base64'))
  }
  console.log(files.length, 'public and private covers saved')
} finally {
  await browser.close()
}
