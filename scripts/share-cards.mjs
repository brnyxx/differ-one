// Optional, offline export. No network, API key or browser on the production server.
import { createRequire } from 'node:module'
import { readFile, mkdir, writeFile, readdir } from 'node:fs/promises'
import { join } from 'node:path'
import { createCatalog } from '../match.js'
import { TYPES } from '../diagnosis.js'
import { dataDir, readIndex } from '../sync.js'
import { topicFrame } from '../public/art.js'
import { portraitFrame, sceneFrame, wordmark, spriteFrame } from '../public/arcade/art.js'
import { pageFor, pageMeta, sitemap } from '../pages.js'

const snapshot = await readIndex()
if (!snapshot) throw new Error('Run npm run sync before exporting public cards.')
const catalog = createCatalog(snapshot)
const destination = join(dataDir, 'cards')
await mkdir(destination, { recursive: true })
const site = 'https://differ.brian-dev.cloud'
const routes = [...sitemap(catalog, site).matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => new URL(m[1]))
const seen = new Set()
const existing = new Set(process.argv.includes('--missing') ? await readdir(destination) : [])
const duoOnly = process.argv.includes('--duo')
const cards = []
for (const url of routes) {
  const page = pageFor(catalog, url)
  // Movie letters and the main film pages have their own card renderers.
  if (page.private || page.status || page.video || page.ticket || page.reel || page.coverFile === 'reel-guide') continue
  if (duoOnly && !page.coverFile) continue
  const { hash, art } = pageMeta(page)
  const key = page.coverFile || hash
  if (seen.has(key)) throw new Error('Duplicate public image for ' + url.pathname)
  seen.add(key)
  const parts = url.pathname.split('/')
  const topic = catalog[art]
  const name =
    parts[1] === 'e'
      ? [...topic.people.values()].find((item) => item.slug === decodeURIComponent(parts[3]))?.name
      : null
  const game = page.gameCover
  const character = parts[1] === 'type' && TYPES.find((t) => t.slug === parts[2])
  const film = parts[1] === 'film'
  const couple = parts[1] === 'duo' && parts.length === 4
  const heading = film ? (parts[2] ? page.title.split(' · ' + snapshot.week)[0] : '친구에게 낼 영화 퀴즈 만들기') :
    couple ? page.title.replace(' 중 둘이 할 게임과 미션', '') : character ? character.name :
    parts[1] === 'type' ? page.title.split(' · ')[0] :
    page.path === '/weekend' ? '취향은 셋,\n영화는 두 편' :
    page.path === '/arcade' ? '친구에게 내는\n영화 퀴즈' :
    page.path === '/duo/start' ? '토요일 밤, 둘이\n무슨 게임 할까?' :
    page.path === '/duo' ? '너는 벽을 쌓아.\n난 지붕을 올릴게.' :
    game ? game.title : name || page.title.replace(' · ' + snapshot.week + ' 기준', '')
  const subtitle = film ? 'GenRank API · ' + snapshot.week + ' 기준 4주' :
    couple ? '둘이 함께 할 게임을 고르고 미션을 나눠요.' : character ? '12번 고르면 나를 닮은 고양이가 나와요' :
    page.path === '/weekend' ? '이번 주와 다음 주, 어떤 영화부터 볼까요?' :
    page.path === '/arcade' ? '어떤 영화가 딱 한 번 함께 나왔을까?' :
    page.path === '/duo/start' ? '친구의 한마디로 정하는 PC 게임과 2인 미션' :
    page.path === '/duo' ? '게임 두 개를 고르고 미션을 나눠 보세요' :
    game ? game.subtitle : ({
      e: ({ movie: '어떤 질문에 이 영화가 나왔을까요?', game: '어떤 상황에서 이 게임을 권했을까요?',
        outing: '어떤 질문에 이 장소가 나왔을까요?', trip: '이 여행지를 추천한 질문을 살펴보세요.' })[art],
      quiz: '열두 번 고르면 내 취향을 닮은 고양이가 나와요.',
      explore: '하고 싶은 일을 골라 친구에게 제안하세요.',
      q: '어떤 답을 AI가 가장 많이 추천했을까요?',
      type: '이전 취향 테스트 10문항 결과예요',
      types: '고양이 24마리 중에 나를 닮은 고양이는?',
      discover: '최근 4주간의 답변을 직접 비교해 보세요.',
    }[parts[1]] || '친구와 함께 다음 약속을 정해요.')
  const tag = film ? '영화 퀴즈' : couple ? '둘이 할 PC 게임' : character ? '취향 고양이  ' + String(character.code).padStart(2, '0') + ' / 24' :
    page.path === '/weekend' ? '주말 상영표' :
    page.path === '/arcade' ? '오늘의 한 문제' : page.coverFile ? '둘이 할 PC 게임' : game ? game.topic : topic?.name || 'AI 통계 오락실'
  cards.push({ title: heading, subtitle, hash, art, topic: tag, coverFile: page.coverFile,
    pet: character && { ...portraitFrame(character.code), tier: character.tier },
    scene: game && sceneFrame(game.slug), path: url.pathname })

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
  const asSvg = (str) => 'data:image/svg+xml;base64,' + Buffer.from(str).toString('base64')
  const pictures = {
    logo: asSvg(wordmark.replace('<svg ', '<svg xmlns="http://www.w3.org/2000/svg" ').replace('currentColor', '#8dffd0')),
    blueLogo: asSvg(wordmark.replace('<svg ', '<svg xmlns="http://www.w3.org/2000/svg" ').replace('currentColor', '#14203d')),
    duo: await embedded('arcade/duo.webp', 'image/webp'),
    interests: await embedded('arcade/interests.webp', 'image/webp'),
    home: await embedded('arcade/moon.webp', 'image/webp'),
    topics: await embedded('arcade/topics.webp', 'image/webp'),
    cinema: await embedded('arcade/movie-night.webp', 'image/webp'),
    sprites: await embedded('arcade/cartridges.webp', 'image/webp'),
  }
  for (const kind of ['codes', 'scenes']) {
    for (let i = 1; i <= (kind === 'codes' ? 2 : 4); i++)
      pictures[kind + (kind === 'scenes' ? '-' : '') + i] = await embedded(`arcade/${kind}-${i}.webp`, 'image/webp')
  }
  const frames = Object.fromEntries(Object.keys(catalog).map((key) => [key, topicFrame(key)]))
  await tab.setContent('<canvas width="1200" height="630"></canvas>')
  await tab.evaluate(
    async ({ pictures, font, frames }) => {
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
      const ink = '#faf9ff'
      const setFont = (size, weight = 820) => {
        ctx.font = weight + ' ' + size + 'px Differ, sans-serif'
        ctx.letterSpacing = -size * 0.03 + 'px'
      }
      const lines = (text, size) => {
        if (text.includes('\n')) return text.split('\n').flatMap((row) => lines(row, size))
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
      window.drawCard = ({ title, art, subtitle, topic, pet, scene, frame, path }) => {
        ctx.fillStyle = { movie: '#322039', trip: '#332445', game: '#1a2740', outing: '#16333b' }[art] || '#181431'
        ctx.fillRect(0, 0, 1200, 630)
        ctx.imageSmoothingEnabled = false
        const light = !!scene || !!pet || path === '/weekend'
        if (path === '/arcade') {
          ctx.fillStyle = '#871e33'
          ctx.fillRect(0, 0, 1200, 630)
          ctx.fillStyle = '#77172c'
          for (let x = 0; x < 1200; x += 76) ctx.fillRect(x, 0, 19, 630)
          ctx.fillStyle = '#ffda70'
          for (let x = 20; x < 1200; x += 40) {
            ctx.beginPath()
            ctx.arc(x, 22, 5, 0, 2 * Math.PI)
            ctx.fill()
          }
          ctx.drawImage(images.logo, 54, 78, 232, 38)
          setFont(86, 900)
          title.split('\n').forEach((line, i) => ctx.fillText(line, 50, 282 + i * 104, 539))
          ctx.fillStyle = '#fff4de'
          setFont(31, 640)
          ctx.fillText(subtitle, 54, 469, 505)
          setFont(24, 620)
          ctx.fillText('differ.brian-dev.cloud    ·    GenRank API', 54, 567, 515)
          ctx.drawImage(images.cinema, 504, 162, 702, 468)
          return canvas.toDataURL().split(',')[1]
        } else if (path === '/film' || path?.startsWith('/film/')) {
          ctx.fillStyle = '#871e33'
          ctx.fillRect(0, 0, 1200, 630)
          ctx.fillStyle = '#ffda70'
          for (let x = 22; x < 1200; x += 41) {
            ctx.beginPath()
            ctx.arc(x, 23, 5, 0, 2 * Math.PI)
            ctx.fill()
          }
          ctx.drawImage(images.logo, 58, 78, 232, 38)
          ctx.fillStyle = '#ffedc5'
          setFont(30, 720)
          ctx.fillText(topic, 320, 109)
          ctx.drawImage(images.cinema, 675, 250, 530, 353)
          let size = 74
          while (size > 34 && lines(title, size).length * size > 237) size -= 2
          const rows = lines(title, size)
          ctx.fillStyle = '#fffbef'
          rows.forEach((row, i) => ctx.fillText(row, 54, 326 + (i - (rows.length - 1) / 2) * size * 1.2, 667))
          setFont(30, 620)
          ctx.fillStyle = '#ffdf8a'
          ctx.fillText(subtitle, 58, 525)
          setFont(23, 590)
          ctx.fillStyle = '#fffbef'
          ctx.fillText('differ.brian-dev.cloud    ·    출처: GenRank.com', 58, 579)
          return canvas.toDataURL().split(',')[1]
        } else if (path === '/duo/start' || path === '/duo') {
          const dark = path === '/duo'
          ctx.fillStyle = dark ? '#232643' : '#fff3d9'
          ctx.fillRect(0, 0, 1200, 630)
          ctx.save()
          ctx.beginPath()
          ctx.roundRect(592, 43, 569, 544, 27)
          ctx.clip()
          ctx.imageSmoothingEnabled = true
          ctx.drawImage(images.duo, 468, 43, 816, 544)
          ctx.restore()
          ctx.drawImage(dark ? images.logo : images.blueLogo, 46, 59, 238, 39)
          ctx.fillStyle = dark ? '#ffdf90' : '#a43723'
          setFont(27, 740)
          ctx.fillText(topic, 312, 90, 237)
          ctx.fillStyle = dark ? '#fff1cf' : '#22213e'
          setFont(77, 885)
          title.split('\n').forEach((line, i) => ctx.fillText(line, 43, 262 + i * 96, 518))
          ctx.fillStyle = dark ? '#ffeabd' : '#53423a'
          setFont(32, 650)
          ctx.fillText(subtitle, 46, 449, 505)
          setFont(24, 590)
          ctx.fillText('differ.brian-dev.cloud    ·    GenRank API', 46, 565, 522)
          return canvas.toDataURL().split(',')[1]
        } else if (frame) {
          ctx.save()
          ctx.globalCompositeOperation = 'screen'
          ctx.filter = 'contrast(1.43)'
          ctx.drawImage(images.sprites, frame.x, frame.y, 230, 230, 763, 111, 370, 370)
          ctx.restore()
        } else if (pet) {
          ctx.fillStyle = ['#eaf2ff', '#d8f8ef', '#fff0d7', '#eee8ff'][pet.tier]
          ctx.fillRect(0, 0, 1200, 630)
          ctx.save()
          ctx.translate(945, 315)
          ctx.rotate(.07)
          ctx.fillStyle = '#16234a18'
          ctx.beginPath()
          ctx.roundRect(-210, -192, 420, 420, 50)
          ctx.fill()
          ctx.fillStyle = 'white'
          ctx.beginPath()
          ctx.roundRect(-210, -210, 420, 420, 50)
          ctx.fill()
          ctx.beginPath()
          ctx.roundRect(-195, -195, 390, 390, 38)
          ctx.clip()
          ctx.drawImage(images['codes' + pet.sheet], pet.x, pet.y, 362, 362, -195, -195, 390, 390)
          ctx.restore()
        } else if (scene) {
          ctx.fillStyle = '#f5f8ff'
          ctx.fillRect(0, 0, 1200, 630)
          ctx.save()
          ctx.beginPath()
          ctx.roundRect(721, 91, 448, 448, 42)
          ctx.clip()
          const left = scene.x + (scene.width - scene.height) / 2
          ctx.imageSmoothingEnabled = true
          ctx.drawImage(images[scene.file], left, scene.y, scene.height, scene.height, 721, 91, 448, 448)
          ctx.restore()
        } else if (path === '/weekend') {
          ctx.fillStyle = '#ffedb3'
          ctx.fillRect(0, 0, 1200, 630)
          ctx.drawImage(images.cinema, 715, 138, 464, 309)
        } else if (art === 'home') {
          ctx.drawImage(images.home, 248, 0, 1120, 630)
          const mask = ctx.createLinearGradient(250, 0, 862, 0)
          mask.addColorStop(0, '#181431')
          mask.addColorStop(.58, '#181431ee')
          mask.addColorStop(1, '#18143100')
          ctx.fillStyle = mask
          ctx.fillRect(245, 0, 620, 630)
        } else {
          const { x, y } = frames[art]
          ctx.drawImage(images.topics, x, y, 627, 627, 736, 87, 435, 435)
        }
        ctx.drawImage(light ? images.blueLogo : images.logo, 70, 66, 265, 43)
        ctx.fillStyle = light ? '#334468' : '#ddd7f6'
        setFont(30, 640)
        ctx.fillText(topic, 370, 99, 320)
        ctx.fillStyle = light ? '#14203d' : ink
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
        ctx.fillStyle = light ? '#204ab9' : '#8dffd0'
        setFont(33, 675)
        ctx.fillText(subtitle, 70, 490, light ? 620 : 690)
        ctx.fillStyle = light ? '#344765' : '#d4ceec'
        setFont(25, 550)
        ctx.fillText('differ.brian-dev.cloud     ·     출처: GenRank.com', 70, 574)
        return canvas.toDataURL().split(',')[1]
      }
    },
    { pictures, frames, font: await embedded('pretendard.woff2', 'font/woff2') }
  )
  if (process.argv.includes('--fallbacks')) {
    for (const key of ['home', 'room', ...Object.keys(catalog)]) {
      const spec = key === 'home' ? cards.find((card) => card.path === '/arcade') :
        key === 'room' ? {
          title: '같이 주말 약속을 정해요', subtitle: '링크를 열고 한 가지씩 골라 주세요.',
          art: 'home', topic: '우리 모임 초대장', frame: spriteFrame('escape'),
        } : {
          title: catalog[key].name, subtitle: '우리의 취향과 AI의 추천을 비교해 봐요.',
          art: key, topic: '주말 약속',
        }
      const bytes = await tab.evaluate((card) => window.drawCard(card), spec)
      await writeFile(new URL('../public/share/' + key + '.png', import.meta.url), Buffer.from(bytes, 'base64'))
    }
  }
  if (process.argv.includes('--lettering')) {
    const folder = join(destination, 'lettering')
    await mkdir(folder, { recursive: true })
    await tab.evaluate(() => {
      window.compress = async (data) => {
        const stream = new Blob([data]).stream().pipeThrough(new CompressionStream('deflate'))
        const bytes = new Uint8Array(await new Response(stream).arrayBuffer())
        let raw = ''
        for (let i = 0; i < bytes.length; i += 16384)
          raw += String.fromCharCode(...bytes.subarray(i, i + 16384))
        return btoa(raw)
      }
    })
    for (const art of ['home', ...Object.keys(catalog)]) {
      const bytes = await tab.evaluate(
        async (spec) => {
          window.drawCard(spec)
          return window.compress(
            document.querySelector('canvas').getContext('2d').getImageData(0, 0, 1200, 630).data
          )
        },
        {
          title: '',
          art,
          subtitle: art === 'home' ? 'AI 답변으로 즐기는 미니게임 24개' : '두 주에 걸쳐 모두가 원하는 걸 해 봐요.',
          topic: catalog[art]?.name || 'AI 통계 오락실',
        }
      )
      await writeFile(join(folder, art + '.rgba.z'), Buffer.from(bytes, 'base64'))
    }
    // Cover the Korean alphabet and every other script in this release,
    // including punctuation and original titles in other languages.
    const blocks = new Set([0, 0x20, 0x30, ...Array.from({ length: 44 }, (_, i) => 0xac + i)])
    for (const { title } of cards)
      for (const letter of title.normalize('NFC')) blocks.add(Math.floor(letter.codePointAt(0) / 256))
    for (const block of blocks) {
      const packed = await tab.evaluate(async (block) => {
        const n = 72
        const canvas = document.createElement('canvas')
        canvas.width = canvas.height = n * 16
        const ctx = canvas.getContext('2d')
        ctx.font = '850 62px Differ, sans-serif'
        const masks = new Uint8Array(256 + n * n * 256)
        for (let i = 0; i < 256; i++) {
          const ch = String.fromCodePoint(block * 256 + i)
          ctx.fillText(ch, (i % 16) * n + 3, Math.floor(i / 16) * n + 56)
          masks[i] = Math.max(5, Math.min(n, Math.round(ctx.measureText(ch).width - 1)))
        }
        const rgba = ctx.getImageData(0, 0, canvas.width, canvas.height).data
        for (let y = 0; y < canvas.height; y++)
          for (let x = 0; x < canvas.width; x++) {
            const glyph = Math.floor(y / n) * 16 + Math.floor(x / n)
            masks[256 + glyph * n * n + (y % n) * n + (x % n)] = rgba[4 * (y * canvas.width + x) + 3]
          }
        return window.compress(masks)
      }, block)
      await writeFile(join(folder, block + '.alpha.z'), Buffer.from(packed, 'base64'))
    }
    await writeFile(
      join(folder, 'LICENSE.txt'),
      await readFile(new URL('../public/pretendard-license.txt', import.meta.url))
    )
    console.log('Offline lettering and topic backgrounds exported.')
  }
  const start = Number(process.env.CARD_START || 0)
  const end = Number(process.env.CARD_END || cards.length)
  for (const card of cards.slice(start, end)) {
    if (card.coverFile && !(duoOnly || process.argv.includes('--fallbacks'))) continue
    if (card.hash && existing.has(card.hash + '.png')) continue
    const bytes = await tab.evaluate((spec) => window.drawCard(spec), card)
    const file = card.coverFile ? new URL('../public/share/' + card.coverFile + '.png', import.meta.url) :
      join(destination, card.hash + '.png')
    await writeFile(file, Buffer.from(bytes, 'base64'))
  }
  console.log(
    'Public cards',
    start,
    Math.min(end, cards.length),
    '/',
    seen.size,
    snapshot.week,
    '→',
    destination
  )
} finally {
  await browser.close()
}
