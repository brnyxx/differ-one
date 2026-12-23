// Optional, offline export. No network, API key or browser on the production server.
import { createRequire } from 'node:module'
import { readFile, mkdir, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { createCatalog } from '../match.js'
import { dataDir, readIndex } from '../sync.js'
import { logo, illustration } from '../public/art.js'
import { pageFor, pageMeta, sitemap } from '../pages.js'

const snapshot = await readIndex()
if (!snapshot) throw new Error('Run npm run sync before exporting public cards.')
const catalog = createCatalog(snapshot)
const destination = join(dataDir, 'cards')
await mkdir(destination, { recursive: true })
const site = 'https://differ.brian-dev.cloud'
const routes = [...sitemap(catalog, site).matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => new URL(m[1]))
const seen = new Set()
const cards = []
for (const url of routes) {
  const page = pageFor(catalog, url)
  if (page.private || page.status || page.video) continue
  const { hash, art } = pageMeta(page)
  if (seen.has(hash)) throw new Error('Duplicate public image for ' + url.pathname)
  seen.add(hash)
  const parts = url.pathname.split('/')
  const topic = catalog[art]
  const name =
    parts[1] === 'e'
      ? [...topic.people.values()].find((item) => item.slug === decodeURIComponent(parts[3]))?.name
      : null
  const title = name || page.title || '의견은 달라도, 결정은 같이'
  const subtitle = page.home
    ? '한 번에 안 겹치면, 두 번에 나눠요.'
    : parts[1] === 'e'
      ? '이 이름이 나온 질문에서 취향을 골라요.'
      : parts[1] === 'q'
        ? '이 질문의 답을 친구의 조건과 합쳐 보세요.'
        : parts[1] === 'discover'
          ? '최근 4주간의 답변을 직접 비교해 보세요.'
          : '각자의 이유를 모아 함께 정해요.'
  cards.push({ title, subtitle, hash, art, topic: topic?.name || '함께 결정하기' })
}

const require = createRequire(import.meta.url)
const { chromium } = require(process.env.PW || 'playwright-core')
const browser = await chromium.launch({
  headless: true,
  executablePath: process.env.CHROME || undefined,
  args: ['--disable-background-networking', '--disable-gpu'],
})
try {
  const tab = await browser.newPage({ viewport: { width: 1200, height: 630 }, offline: true })
  const embedded = async (name, type) =>
    'data:' +
    type +
    ';base64,' +
    (await readFile(new URL('../public/' + name, import.meta.url))).toString('base64')
  const svg = (image, w, h) =>
    'data:image/svg+xml;base64,' +
    Buffer.from(
      image
        .replace('<svg ', `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" `)
        .replace(/ width="48" height="38"/, '')
    ).toString('base64')
  const pictures = { logo: svg(logo, 90, 74), home: await embedded('friends.webp', 'image/webp') }
  for (const key of Object.keys(catalog)) pictures[key] = svg(illustration(key), 480, 430)
  await tab.setContent('<canvas width="1200" height="630"></canvas>')
  await tab.evaluate(
    async ({ pictures, font }) => {
      const face = new FontFace('Differ', 'url(' + font + ')', { weight: '45 930' })
      document.fonts.add(await face.load())
      const images = {}
      for (const [key, data] of Object.entries(pictures)) {
        const image = new Image()
        image.src = data
        await image.decode()
        images[key] = image
      }
      const canvas = document.querySelector('canvas')
      const ctx = canvas.getContext('2d')
      const ink = '#202127'
      const setFont = (size, weight = 820) => {
        ctx.font = weight + ' ' + size + 'px Differ, sans-serif'
        ctx.letterSpacing = -size * 0.03 + 'px'
      }
      const lines = (text, size) => {
        setFont(size, 870)
        const out = ['']
        for (const word of text.split(/(\s+)/)) {
          if (ctx.measureText(out.at(-1) + word).width <= 667) out[out.length - 1] += word
          else if (ctx.measureText(word).width <= 667) out.push(word.trimStart())
          else {
            for (const c of word) {
              if (ctx.measureText(out.at(-1) + c).width > 667) out.push(c)
              else out[out.length - 1] += c
            }
          }
        }
        return out.map((v) => v.trim()).filter(Boolean)
      }
      window.drawCard = ({ title, art, subtitle, topic }) => {
        ctx.fillStyle =
          { movie: '#ffeedf', trip: '#fff2c6', game: '#e9f0ff', outing: '#edf5df' }[art] || '#fffbf3'
        ctx.fillRect(0, 0, 1200, 630)
        ctx.drawImage(images.logo, 65, 56, 72, 59)
        setFont(45, 920)
        ctx.fillStyle = ink
        ctx.fillText('이견일치', 148, 101)
        ctx.fillStyle = '#645a52'
        setFont(29, 640)
        ctx.fillText(topic, 335, 98)
        ctx.fillStyle = ink
        let size = 82,
          rows = lines(title, size)
        while (size > 42 && rows.length * size > 224) {
          size -= 2
          rows = lines(title, size)
        }
        if (rows.length > 5) {
          rows = rows.slice(0, 5)
          rows[4] = rows[4].slice(0, -1) + '…'
        }
        const top = 310 - (rows.length - 1) * size * 0.57 + size * 0.26
        rows.forEach((row, i) => ctx.fillText(row, 68, top + i * size * 1.14))
        if (art === 'home') ctx.drawImage(images[art], 742, 167, 433, 289)
        else ctx.drawImage(images[art], 760, 145, 375, 336)
        ctx.fillStyle = '#4d473f'
        setFont(32, 620)
        ctx.fillText(subtitle, 70, 486)
        setFont(24, 530)
        ctx.fillText('differ.brian-dev.cloud     ·     출처: GenRank.com', 70, 574)
        return canvas.toDataURL().split(',')[1]
      }
    },
    { pictures, font: await embedded('pretendard.woff2', 'font/woff2') }
  )
  for (const card of cards) {
    const bytes = await tab.evaluate((spec) => window.drawCard(spec), card)
    await writeFile(join(destination, card.hash + '.png'), Buffer.from(bytes, 'base64'))
  }
  console.log('Public cards', seen.size, snapshot.week, '→', destination)
} finally {
  await browser.close()
}
