// Exercise public controls in one local browser. No credentials or external requests.
import { createRequire } from 'node:module'
import { once } from 'node:events'
import { mkdir, readFile } from 'node:fs/promises'
import { join } from 'node:path'
import assert from 'node:assert/strict'
import { openRooms } from '../rooms.js'
import { dataDir, readIndex } from '../sync.js'
import { makeServer } from '../server.js'
import { createCatalog } from '../match.js'
import { games, gamePicks } from '../public/arcade/games.js'
import { kstDay } from '../public/arcade/data.js'
import { scoreBitmask } from '../diagnosis.js'
import { scoreBitmask as scoreClassic } from '../diagnosis-classic.js'
import { checkPuzzles } from './check-puzzles.mjs'
import { checkMarket } from './check-market.mjs'
import { checkParty } from './check-party.mjs'
import { checkFilm, checkFilmTabs, checkFilmReplies, checkFilmLetters, checkFilmEvidence } from './check-film.mjs'
import { checkDuo } from './check-duo.mjs'
import { checkTicket, checkMail } from './check-ticket.mjs'

const require = createRequire(import.meta.url)
const pw = require(process.env.PW || 'playwright-core')
const engine = process.argv.includes('--webkit') ? 'webkit' : 'chromium'
const dir = process.env.QA_OUTPUT || 'output/arcade-qa/' + engine
const groups = process.env.QA_PART?.split(',')
const port = Number(process.env.QA_PORT || 39124)
const site = 'http://127.0.0.1:' + port
const snapshot = await readIndex()
if (!snapshot) throw new Error('Run npm run sync first.')
const catalog = createCatalog(snapshot)
const older = createCatalog({ ...snapshot, week: '2020-01-05' })
const priorDate = new Date(Date.parse(snapshot.week) - 7 * 86400000).toISOString().slice(0, 10)
const prior = await readFile(join(dataDir, 'week-' + priorDate + '.json'), 'utf8')
  .then((data) => createCatalog(JSON.parse(data)))
  .catch((error) => { if (error.code !== 'ENOENT') throw error })
const store = { catalog: () => catalog, snapshot,
  programme: (week) => week === older.movie.week ? older : week === snapshot.week ? catalog : week === priorDate ? prior : undefined,
}
const errors = []
const checkedViews = []
let browser
await mkdir(dir, { recursive: true })

async function newPage(width = 390, height = 844) {
  const p = await browser.newPage({
    viewport: { width, height }, isMobile: width < 600, hasTouch: width < 600,
    reducedMotion: 'reduce', locale: 'ko-KR', timezoneId: 'Asia/Seoul',
    acceptDownloads: true,
    ...(engine === 'chromium' ? { permissions: ['clipboard-read', 'clipboard-write'] } : {}),
  })
  p.setDefaultTimeout(10500)
  p.on('pageerror', (e) => errors.push([p.url(), e.stack || String(e)]))
  p.on('response', (r) => {
    if (r.status() >= 400) errors.push([r.request().method(), r.url(), r.status()])
  })
  p.on('console', (msg) => {
    if (msg.type() === 'error' || msg.text().includes('Content Security Policy'))
      errors.push([p.url(), msg.text()])
  })
  // WebKit draws native media controls from blobs owned by this page.
  await p.route('**/*', (route) =>
    new URL(route.request().url()).origin === site ? route.continue() : route.abort())
  await p.addInitScript(() => {
    Object.defineProperty(navigator, 'share', {
      configurable: true, value: async (data) => { window.lastShare = data },
    })
  })
  return p
}

async function capture(page, name, fullPage = false) {
  const issues = await page.evaluate(async () => {
    await document.fonts.ready
    await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)))
    const inspected = 'header,main,main h1,main h2,main h3,dialog[open],button,.tile,.hero-game,.grid2,.grid3, .zone-tabs,.panel,.choice,footer'
    const widths = [...document.querySelectorAll(inspected), document.documentElement]
      .filter((el) => el.clientWidth > 0 && el.scrollWidth - el.clientWidth > 2)
      .map((el) => [el.className || el.tagName, el.scrollWidth - el.clientWidth, el.innerText?.slice(0, 55)])
    if (/undefined|NaN|\[object Object\]/.test(document.body.innerText)) widths.push('missing text')
    if (document.querySelector('script:not([src],[type="application/json"]),[style]')) widths.push([...document.querySelectorAll('[style],script:not([src],[type="application/json"])')].slice(0,3).map((e) => [e.tagName, e.getAttribute('style')]))
    return widths
  })
  if (issues.length) {
    errors.push([name, issues])
    console.warn('Layout', name, JSON.stringify(issues).slice(0, 700))
  }
  // Playwright's WebKit screenshotter injects an inline stylesheet to sync
  // animations. Check the live layout and CSP unchanged, save PNGs in Chromium.
  if (engine === 'chromium') await page.screenshot({ path: join(dir, name + '.png'), caret: 'initial', fullPage })
  checkedViews.push(name)
}

async function covers({ page }) {
  for (const [width, height] of [[390,844],[320,640],[768,1024],[1366,850]]) {
    const p = width === 390 ? page : await newPage(width, height)
    await p.goto(site + '/arcade')
    await p.waitForFunction(() => localStorage.getItem('theone:pass:1'))
    await p.locator('.fq-ticket .fq-art').evaluateAll((images) => Promise.all(images.map((img) => img.decode())))
    const start = p.locator('[data-film-pick]')
    if (await start.count()) {
      assert.equal(await start.count(), 3)
      for (const control of await start.all()) {
        const box = await control.boundingBox()
        assert.ok(box && box.y >= 0 && box.y + box.height <= height && box.height >= 44, 'film choices in view')
        assert.ok(await control.evaluate((el) => {
          const { x, bottom, width } = el.getBoundingClientRect()
          return el.contains(document.elementFromPoint(x + width / 2, bottom - 2))
        }), 'bottom bar leaves the action visible')
      }
    }
    assert.equal(await p.locator('[data-first]').count(), 2)
    for (const button of await p.locator('[data-first]').all()) {
      const box = await button.boundingBox()
      assert.ok(box && box.height >= 44, 'arcade choices retain full touch targets')
    }
    await capture(p, 'lobby-' + width)
    const loaded = await p.locator('[data-tile] .tile-cover img').count()
    if (width === 390 || width > 1100) assert.ok(loaded < games.length, 'offscreen posters are deferred')
    // WebKit doesn't fetch a below-the-fold lazy image solely for decode().
    // Verify the lobby first, then scroll to the image like an actual visitor.
    for (const poster of await p.locator('.featured img').all()) {
      if (await poster.isVisible()) {
        await poster.scrollIntoViewIfNeeded()
        // srcset may select a different size on first intersection. Decode
        // the chosen resource only after WebKit finishes the source change.
        await p.waitForFunction((img) => img.complete && img.naturalWidth > 0, await poster.elementHandle())
        await poster.evaluate((img) => img.decode())
      } else {
        // Assets inside the reveal panel are intentionally hidden until a
        // choice is made. Validate the file without exposing the result.
        await poster.evaluate(async (img) => {
          const copy = new Image()
          copy.src = img.currentSrc || img.src
          await copy.decode()
        })
      }
    }
    if (width === 390 || width > 1100) {
      for (const shelf of await p.locator('.shelf').all()) {
        await shelf.scrollIntoViewIfNeeded()
        await shelf.locator('.tile-cover[data-cover]').last().waitFor({ state: 'detached' })
      }
      assert.equal(await p.locator('[data-tile] .tile-cover img').count(), games.length)
      await p.locator('[data-tile] .tile-cover img').evaluateAll((images) => Promise.all(images.map((img) => img.decode())))
      await p.evaluate(() => scrollTo(0, 0))
      await capture(p, 'library-' + width, true)
    }
    await p.evaluate(() => scrollTo(0, 0))
    const pass = p.locator('.pass-summary')
    assert.match(await pass.getAttribute('aria-label'), /도장 0\/24 · 500 NC/)
    if (width > 1100) {
      await pass.focus()
      await p.keyboard.press('Enter')
    } else await pass.click()
    await p.locator('#player-pass[open]').waitFor()
    await capture(p, 'pass-' + width)
    const groups = p.locator('#player-pass .stamp-board details')
    assert.equal(await groups.count(), 6)
    assert.equal(await groups.locator('a').count(), games.length)
    if (width <= 390) {
      const first = groups.first()
      await first.locator('summary').click()
      const gamesHere = first.locator('a:visible')
      assert.equal(await gamesHere.count(), 4)
      await gamesHere.nth(2).scrollIntoViewIfNeeded()
      await expectVisibleInDialog(p)
      await capture(p, 'pass-stamps-' + width)
    }
    if (width > 1100) await p.keyboard.press('Escape')
    else await p.locator('[data-close-pass]').click()
    await p.locator('.pass-summary:focus').waitFor()
    if (width === 320) {
      await pass.click()
      await p.locator('#player-pass[open]').waitFor()
      assert.equal(await groups.locator('a:visible').count(), 0)
      assert.equal(await p.locator('#player-pass .du-modal-box').evaluate((el) => el.scrollTop), 0)
      await p.locator('[data-close-pass]').click()
    }
    if (p !== page) await p.context().close()
  }
}

async function expectVisibleInDialog(p) {
  const visible = await p.locator('[data-close-pass]').evaluate((el) => {
    const rect = el.getBoundingClientRect()
    return el.contains(document.elementFromPoint(rect.x + rect.width / 2, rect.y + rect.height / 2))
  })
  assert.ok(visible, 'the close button stays within reach as the stamp board scrolls')
}

async function scoreCards({ page }) {
  for (const [width, height] of [[320,640], [390,844], [768,1024], [1366,874]]) {
    await page.setViewportSize({ width, height })
    await page.goto(site + '/arcade')
    await page.evaluate(() => document.fonts.ready)
    const shown = page.locator('[data-score-example]:visible')
    const total = await page.locator('[data-score-example]').count()
    if (!total) continue
    // The card arcade follows the two-player mission and its hands-on preview.
    // Check links where the reader sees the card after reaching this section.
    await shown.evaluate((el) => el.scrollIntoView({ block: 'center' }))
    await capture(page, 'home-scores-' + width)
    const initial = await shown.locator('h2 a').getAttribute('href')
    const seen = new Set()
    for (let i = 0; i < total; i++) {
      const name = await shown.locator('h2 a').getAttribute('href')
      seen.add(name)
      const links = shown.locator('.score-row a')
      assert.equal(await links.count(), 2)
      for (const link of await links.all()) assert.match(await link.getAttribute('href'), /^https:\/\/www\.genrank\.com\/ko-kr\/q\//)
      assert.equal(await shown.locator('time').getAttribute('datetime'), snapshot.week)
      const unobstructed = await shown.evaluate((el) => [...el.querySelectorAll('a')].every((a) => {
        const r = a.getBoundingClientRect()
        return a.contains(document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2))
      }))
      assert.ok(unobstructed, width + 'px: arcade card links are reachable, including the source and explanation')
      if (total > 1) await page.locator('[data-next-score]').click()
    }
    assert.equal(seen.size, total)
    assert.equal(await shown.locator('h2 a').getAttribute('href'), initial)
    if (width === 768 && total > 1) await page.locator('[data-next-score]').click()
    const target = await shown.locator('h2 a').getAttribute('href')
    const points = await shown.locator('strong').allTextContents()
    await shown.locator('.score-more').click()
    await page.locator('#game-play [data-party="create"]').waitFor()
    await page.locator('#score-guide h2').waitFor()
    await page.waitForFunction(() => document.querySelector('#score-guide').getBoundingClientRect().top < 80)
    assert.equal(await page.locator('.score-focus h3 a').getAttribute('href'), target)
    assert.deepEqual(await page.locator('.score-focus strong').allTextContents(), points)
    await capture(page, 'score-guide-' + width)
    const topics = page.locator('.score-topic')
    assert.equal(await topics.count(), total)
    for (const topic of await topics.all()) {
      await topic.locator('summary').click()
      assert.equal(await topic.locator('li').count(), parseInt(await topic.locator('summary span').textContent(), 10))
      await topic.locator('li').first().waitFor()
      await topic.locator('summary').click()
    }
    await page.locator('.score-method summary').click()
    await page.locator('.score-method[open] p').waitFor()
    await page.locator('.score-links a[href="#game-play"]').click()
    const box = await page.locator('[data-party="create"]').boundingBox()
    assert.ok(box && box.y > 0 && box.y < height)
    await page.locator('.score-focus h3 a').click()
    await page.locator('.list article').first().waitFor()
    assert.equal(new URL(page.url()).pathname, target)
    const results = await page.locator('.list article small').allTextContents()
    assert.ok(points.every((score, i) => results[i].endsWith(score)))
    await capture(page, 'score-record-' + width)
  }
}

async function scoreArchive({ page }) {
  await page.goto(site + '/demo/arcade')
  const filmLink = page.locator('.demo-finding a[href*="scoreWeek="]')
  await capture(page, 'score-film')
  await filmLink.click()
  await page.locator('[data-party="create"]').waitFor()
  assert.ok(new URL(page.url()).searchParams.get('scoreWeek'))
  await page.goto(site + '/arcade/telepathy?scoreWeek=' + older.movie.week + '#score-guide')
  await page.locator('[data-party="create"]').waitFor()
  const detail = page.locator('#score-guide')
  assert.equal(await page.locator('body').getAttribute('data-week'), snapshot.week)
  assert.equal(await detail.locator('.score-focus time').getAttribute('datetime'), older.movie.week)
  assert.ok((await detail.locator('.score-archive').innerText()).includes(snapshot.week))
  assert.ok((await detail.locator('.score-focus h3 a').getAttribute('href')).endsWith('?week=' + older.movie.week))
  await capture(page, 'score-archive')
  await detail.locator('.score-archive a').click()
  await page.locator('[data-party="create"]').waitFor()
  assert.equal(await detail.locator('.score-archive').count(), 0)
  assert.equal(await detail.locator('.score-focus time').getAttribute('datetime'), snapshot.week)
  await page.goto(site + '/arcade/telepathy?scoreWeek=2010-01-03#score-guide')
  await page.locator('[data-party="create"]').waitFor()
  assert.match(await detail.locator('.score-archive').innerText(), /보관 기간이 지났어요/)
  assert.equal(await detail.locator('.score-focus time').getAttribute('datetime'), snapshot.week)
  await capture(page, 'score-expired')
}

async function measurements({ page }) {
  for (const [width, height] of [[390,844], [320,568], [1366,850]]) {
    await page.setViewportSize({ width, height })
    await page.goto(site + '/arcade')
    const link = page.locator('.measure-link:visible')
    const modal = page.locator('#measure-dialog')
    await link.focus()
    const top = await page.evaluate(() => scrollY)
    await page.keyboard.press('Enter')
    await modal.locator('[data-close-measure]:focus').waitFor()
    const buttons = modal.locator('.sample-choices button')
    assert.equal(await buttons.count(), 4)
    for (const button of await buttons.all()) {
      await button.click()
      assert.equal(await button.getAttribute('aria-pressed'), 'true')
      const sample = modal.locator('article:visible')
      const topic = catalog[(await sample.getAttribute('id')).slice(7)]
      const label = (url) => decodeURIComponent(url.split('/').pop())
      const question = label(await sample.locator('h3 a').getAttribute('href'))
      const rows = sample.locator('.proof-example')
      assert.equal(await rows.count(), 2)
      for (const [i, row] of (await rows.all()).entries()) {
        const item = label(await row.locator('a').getAttribute('href'))
        const { n, d } = topic.byQuestion.get(question).find((c) => c.slug === item).signals.get(question)
        assert.ok(i ? n === 1 : n > 1)
        assert.equal(await row.locator('.bits i').count(), d)
        assert.equal(await row.locator('.lit').count(), n)
      }
    }
    await capture(page, 'genrank-' + width)
    await page.keyboard.press('Escape')
    await page.locator('#measure-slot #evidence').waitFor()
    await page.locator('.measure-link:focus').waitFor()
    assert.equal(await page.evaluate(() => scrollY), top)
    await link.click()
    await modal.locator('.primary').click()
    await page.waitForURL(site + '/arcade/sniper')
    await page.goBack()
    await page.locator('#measure-slot #evidence').waitFor()
  }
}

async function layouts({ page }) {
  const paths = [...games.map((g) => g.href), '/types', '/type/code-01', '/type/code-24?r=4095&w=' + snapshot.week,
    '/weekend', '/new', '/about', '/mine']
  for (const path of paths) {
    if (process.env.QA_PATH && !path.match(process.env.QA_PATH)) continue
    const response = await page.goto(site + path)
    assert.equal(response.status(), 200, path)
    const name = path.split('?')[0].split('/').at(-1)
    if (path.startsWith('/arcade/')) {
      await page.locator('#game-play .boot').waitFor({ state: 'hidden' })
      const root = page.locator('#game-play')
      assert.ok(await root.locator('button').count(), path + '\n' + (await root.innerText()).slice(0, 300))
    }
    if (path === '/quiz') await page.locator('[data-pick="0"]').waitFor()
    if (path === '/about') {
      const guide = page.locator('#film-guide .help-phones img')
      assert.equal(await guide.count(), 3)
      await guide.evaluateAll((list) => Promise.all(list.map((img) => img.decode())))
      await page.locator('#film-guide').evaluate((el) => el.scrollIntoView())
    }
    const game = games.find((g) => g.href === path)
    if (game) {
      await page.locator(`[data-guide="${game.slug}"]`).click()
      await page.locator('#game-guide[open]').waitFor()
      assert.equal(await page.locator('#guide-title').textContent(), game.name)
      assert.equal(await page.locator('#game-guide a').count(), 0)
      if (game.slug === 'quiz') {
        await page.keyboard.press('b')
        assert.equal(await page.locator('.question-panel progress').getAttribute('value'), '1')
      }
      await page.locator('#game-guide .primary').click()
      await page.locator('#game-guide').waitFor({ state: 'hidden' })
    }
    for (const [width, height] of [[390,844],[320,625],[1366,850]]) {
      await page.setViewportSize({ width, height })
      await capture(page, name + '-' + width)
    }
    console.log('Layout OK', path)
    await page.setViewportSize({ width: 390, height: 844 })
  }
}

async function guides({ page }) {
  await page.setViewportSize({ width: 320, height: 625 })
  await page.goto(site + '/arcade#games')
  await page.waitForFunction(() => localStorage.getItem('theone:pass:1'))
  const pass = () => page.evaluate(() => localStorage.getItem('theone:pass:1'))
  const before = await pass()
  const dialog = page.locator('#game-guide')
  const examples = new Set()
  for (const game of games) {
    const trigger = page.locator(`[data-guide="${game.slug}"]`)
    await trigger.focus()
    await page.keyboard.press('Enter')
    await dialog.locator('.guide-close:focus').waitFor()
    assert.equal(await dialog.locator('h2').textContent(), game.name)
    assert.equal(await dialog.locator('a').getAttribute('href'), game.href)
    assert.ok((await dialog.locator('.guide-meta').textContent()).includes(game.price))
    examples.add(await dialog.locator('.guide-example p').first().textContent())
    assert.equal(await dialog.evaluate((el) => el.scrollWidth <= el.clientWidth), true, game.slug)
    if (['alchemy', 'mines', 'telepathy'].includes(game.slug)) await capture(page, 'guide-' + game.slug)
    await page.keyboard.press('Escape')
    await page.locator(`[data-guide="${game.slug}"]:focus`).waitFor()
  }
  assert.equal(examples.size, games.length)
  assert.equal(await pass(), before)
  await page.locator('.toggle-search').click()
  for (const [query, slug] of [['차집합 연금술', 'alchemy'], ['ㅌㄹㅍㅅ', 'telepathy'], ['1/24 스나이퍼', 'sniper']]) {
    await page.locator('#find-game').fill(query)
    assert.equal(await page.locator('.tile:visible').getAttribute('data-tile'), slug)
  }
  await page.locator('[data-guide="sniper"]').tap()
  await dialog.locator('a').tap()
  await page.waitForURL(site + '/arcade/sniper')
  await page.goBack()
  await page.locator('#game-guide').waitFor({ state: 'hidden' })
  await page.locator('[data-tile="sniper"] > a').tap()
  await page.waitForURL(site + '/arcade/sniper')
}

async function library({ page }) {
  await page.goto(site + '/arcade')
  await page.locator('[data-tab=games]').click()
  await page.waitForURL(site + '/arcade#games')
  await page.waitForFunction(() => [...document.querySelectorAll('[data-shelf="1"] img')].every((i) => i.naturalWidth))
  await capture(page, 'choose-game')
  await page.locator('[data-filter="7"]').click()
  const quick = await page.locator('.tile:visible').evaluateAll((nodes) => nodes.map((el) => el.dataset.tile))
  assert.ok(quick.includes('quiz') && quick.includes('sniper'))
  assert.ok(['liar', 'updown', 'futures', 'bridge', 'telepathy'].every((k) => !quick.includes(k)))
  assert.equal(await page.locator('.shelf-title:visible').count(), 0)
  await page.locator('[data-filter="5"]').click()
  assert.equal(new URL(page.url()).searchParams.get('quick'), '1')
  assert.equal(new URL(page.url()).searchParams.get('zone'), '5')
  await page.reload()
  await page.locator('[data-filter="7"][aria-pressed=true]').waitFor()
  assert.deepEqual(await page.locator('.tile:visible').evaluateAll((els) => els.map((el) => el.dataset.tile)),
    ['gacha', 'battle', 'fandom'])
  await capture(page, 'quick-cards')
  await page.locator('[data-filter="6"]').click()
  assert.equal(await page.locator('#empty-games').innerText(), '‘1분 이내’를 해제하면 게임 4개를 볼 수 있어요.')
  await page.locator('#undo-quick').click()
  assert.equal(await page.locator('.tile:visible').count(), 4)
  await page.locator('[data-filter="0"]').click()
  await page.locator('.toggle-search').click()
  await page.locator('#find-game:focus').waitFor()
  await page.locator('#game-hints').waitFor()
  await capture(page, 'search-hints')
  await page.locator('[data-hint="마피아"]').tap()
  await page.locator('#game-hints').waitFor({ state: 'hidden' })
  assert.equal(await page.locator('.tile:visible').getAttribute('data-tile'), 'liar')
  assert.equal(await page.locator('#find-game').inputValue(), '마피아')
  assert.ok(!decodeURIComponent(page.url()).includes('마피아'))
  await page.locator('#find-game').fill('')
  await page.locator('[data-hint="심테"]').press('Enter')
  await page.locator('#game-hints').waitFor({ state: 'hidden' })
  assert.deepEqual(await page.locator('.tile:visible').evaluateAll((els) => els.map((e) => e.dataset.tile)),
    ['quiz', 'fingerprint'])
  await page.locator('#find-game').fill('')
  await page.locator('#game-count').tap()
  await page.locator('#game-hints').waitFor({ state: 'hidden' })
  assert.equal(new URL(page.url()).pathname, '/arcade', 'dismissing search must not open the game below')
  await page.locator('#find-game').tap()
  await page.locator('#game-hints').waitFor()
  await page.locator('#find-game').fill('')
  await page.locator('#find-game').press('Escape')
  await page.locator('#game-hints').waitFor({ state: 'hidden' })
  await page.locator('[data-filter="7"]').click()
  await page.locator('[data-save-game=quiz]').click()
  await page.locator('[data-save-game=sniper]').click()
  await page.locator('#saved-filter').click()
  assert.equal(await page.locator('.tile:visible').count(), 2)
  await page.reload()
  await page.locator('#saved-filter[aria-pressed=true]').waitFor()
  await page.locator('[data-tile=sniper] a').click()
  await page.locator('[data-save-game=sniper][aria-pressed=true]').click()
  await page.locator('.pass-summary').click()
  await page.locator('.pass-shortcuts a').first().click()
  await page.locator('#saved-filter[aria-pressed=true]').waitFor()
  assert.equal(await page.locator('.tile:visible').count(), 1)
  await page.locator('[data-filter="1"]').click()
  await page.locator('.toggle-search').click()
  await page.locator('#find-game').fill('심테')
  await page.locator('[data-save-game=quiz]').click()
  await page.locator('#no-games').waitFor()
  await capture(page, 'saved-empty')
  await page.locator('#undo-saved').click()
  assert.equal(await page.locator('#find-game').inputValue(), '심테')
  assert.equal(await page.locator('.tile:visible').getAttribute('data-tile'), 'quiz')
  await page.locator('[data-filter="1"][aria-current]').waitFor()
  await page.locator('[data-save-game=quiz][aria-pressed=true]').waitFor()
  await page.locator('[data-tab=party]').click()
  await page.locator('#invite-code').fill('x')
  await page.locator('#join-game button').click()
  await page.locator('#invite-error').waitFor()
  await page.locator('#invite-code').fill('')
  await page.locator('#invite-code').blur()
  await capture(page, 'party-find')
  await page.locator('[data-tab=home]').click()
  assert.equal(page.url(), site + '/arcade')
  assert.equal(await page.locator('.tile:visible').count(), 24)
  await page.locator('.search-jump').click()
  await page.locator('#find-game').fill('한글')
  await page.locator('#find-game').press('Enter')
  await page.waitForURL(/arcade\/chosung/)
  await page.goBack()
  await page.locator('[data-tile=chosung]').waitFor()
  assert.equal(await page.locator('.tile:visible').count(), 1)
}

async function compare({ page }) {
  const link = (mask) => {
    const { type } = scoreBitmask(catalog, mask)
    return site + '/type/' + type.slug + '?r=' + mask + '&w=' + snapshot.week + '#compare'
  }
  const requests = []
  page.on('request', (req) => requests.push([req.method(), req.url()]))
  await page.goto(link(0))
  await page.locator('.shared-code a').click()
  await page.locator('.question-panel').waitFor()
  assert.equal(page.url(), site + '/quiz')
  for (let n = 1; n <= 12; n++) {
    await page.locator(`.question-panel progress[value="${n}"]`).waitFor()
    if (n === 4) {
      await page.reload()
      await page.locator(`.question-panel progress[value="${n}"]`).waitFor()
      assert.match(await page.locator('.quiz-top').innerText(), /친구와 비교 중/)
    }
    await page.waitForTimeout(210)
    const left = (n + 1) % 2
    await page.locator(`[data-pick="${n <= 2 ? 1 - left : left}"]`).click()
  }
  const count = page.locator('[data-common]')
  await count.waitFor()
  assert.equal(await count.textContent(), '10/12')
  assert.equal(await page.locator('.answer-strip .equal').count(), 10)
  assert.equal(page.url(), link(3).split('#')[0])
  await page.locator('.friend-answers summary').click()
  assert.equal(await page.locator('.friend-row').count(), 12)
  await capture(page, 'answer-list')
  await page.locator('.friend-answers summary').click()
  await capture(page, 'answer-match')
  await page.locator('[data-cert-share]').click()
  assert.equal(await page.evaluate(() => window.lastShare.url), link(3))
  assert.ok(!requests.some(([method,url]) => url.includes('against=') || (method === 'POST' && url.includes('/api/crews'))))
  await page.locator('[data-pair-proposal]').click()
  await page.waitForURL(/\/new\//)
  assert.equal(new URL(page.url()).searchParams.get('size'), '2')
  assert.ok(await page.locator('#flow .preset-choice strong').textContent())
  for (const [mask,expected] of [[3,'12/12'],[4092,'0/12'],[0,'10/12']]) {
    await page.setViewportSize({width:320,height:640})
    await page.goto(link(mask))
    await page.locator('[data-compare]').click()
    assert.equal(await page.locator('[data-ticket-owner]').textContent(), '링크 속 결과')
    assert.equal(await page.locator('[data-cert-share]').count(), 0)
    assert.equal(await page.locator('.report-actions a.primary').first().getAttribute('href'), link(3).split('#')[0].slice(site.length))
    assert.equal(await count.textContent(), expected)
    await capture(page, 'compare-' + mask)
    if (mask === 4092) assert.ok(await page.locator('.friend-answers a[href="/arcade/telepathy"]').isVisible())
    if (mask === 3) {
      await page.locator('.report-actions a.primary').first().click()
      await page.locator('[data-cert-share]:enabled').waitFor()
      assert.equal(await page.locator('[data-ticket-owner]').textContent(), 'THE ONE')
    }
  }
  await page.goto(site + '/quiz#against=7&w=2020-01-01')
  await page.locator('.question-panel').waitFor()
  assert.equal(page.url(), site + '/quiz')
  assert.doesNotMatch(await page.locator('.quiz-top').innerText(), /친구와 비교 중/)
  await page.goto(link(0).replace(snapshot.week, older.movie.week))
  await page.locator('#crew-invite-slot a[href="/quiz"]').waitFor()
  assert.equal(await page.locator('[data-compare],[data-collect]:visible,[data-crew-toggle]:visible').count(), 0)
  assert.ok(await page.locator('[data-react-btn]').first().isDisabled())
  assert.ok((await page.locator('[data-weekend-source]').innerText()).includes('이번 주 목록'))
  await capture(page, 'archived-report')
}

async function discovery({ page, newPage }) {
  await page.goto(site + '/arcade')
  await page.waitForFunction(() => localStorage.getItem('theone:pass:1'))
  const read = () => page.evaluate(() => JSON.parse(localStorage.getItem('theone:pass:1')))
  const before = await read()
  const start = page.locator('#picker-start')
  const open = page.locator('[data-picker]')
  await open.tap()
  for (const mode of ['short', 'minute', 'duo', 'group']) {
    const button = page.locator('[data-mode="' + mode + '"]')
    await button.tap()
    assert.equal(await button.getAttribute('aria-pressed'), 'true')
    const games = gamePicks(mode, before, kstDay())
    const seen = new Set()
    for (const [i] of games.entries()) {
      if (i) await page.locator('[data-redraw]').tap()
      const href = await start.getAttribute('href')
      assert.ok(games.some((g) => g.href === href), mode + ' ' + href)
      assert.ok(!seen.has(href), 'rotates before repeating ' + href)
      seen.add(href)
      const example = page.locator('.picker-example')
      assert.equal(await example.locator('p').count(), 2)
      if (!i) await capture(page, 'suggest-' + mode)
    }
  }
  assert.deepEqual(await read(), before)
  await page.keyboard.press('Escape')
  await page.locator('[data-picker]:focus').waitFor()
  await open.click()
  await page.locator('[data-mode=short]').click()
  const href = await start.getAttribute('href')
  await start.click()
  await page.waitForURL(site + href)
  await page.goBack()
  await page.locator('#game-picker').waitFor({ state: 'hidden' })
  await page.goto(site + '/quiz')
  for (let i = 0; i < 10; i++) {
    await page.locator('progress[value="' + (i + 1) + '"]').waitFor()
    await page.waitForTimeout(210)
    await page.locator('[data-pick="0"]').tap()
  }
  await page.goto(site + '/arcade')
  await page.locator('.quiz-resume progress[value="10"]').waitFor()
  await page.locator('[data-tile=quiz] > a').click()
  await page.locator('[data-continue-draft]').waitFor()
  await capture(page, 'draft-choice')
  await page.reload()
  await page.locator('[data-continue-draft]').click()
  await page.locator('progress[value="11"]').waitFor()
  await page.locator('[data-back]').click()
  await page.locator('[data-previous][data-pick="0"]').waitFor()
  await page.locator('.back-lobby').click()
  await page.locator('.quiz-resume progress[value="9"]').waitFor()
  await page.locator('[data-tile=quiz] > a').click()
  await page.locator('[data-start-over]').click()
  await page.locator('progress[value="1"]').waitFor()
  assert.equal(await page.evaluate(() => sessionStorage.getItem('theone:solo:1')), null)
  await page.goto(site + '/explore')
  assert.ok(await page.locator('#candidate-filters').evaluate((d) => !d.open))
  const firstAction = await page.locator('#candidate-list [data-collect]').first().boundingBox()
  assert.ok(firstAction.y + firstAction.height <= 780)
  const visible = page.locator('#browse-candidates article:visible')
  assert.equal(await visible.count(), 6)
  await page.locator('[data-more-browse]').click()
  assert.equal(await visible.count(), 12)
  await page.locator('#browse-candidates article:nth-child(7) h3 a:focus').waitFor()
  await page.reload()
  assert.equal(await visible.count(), 12)
  await page.locator('.outing-topics a').filter({ hasText: '영화' }).click()
  await page.waitForURL(/topic=movie/)
  await page.locator('#find-candidate').fill('ㄱ')
  const results = page.locator('#found-candidates article')
  await page.locator('[data-more-candidates]').waitFor()
  assert.equal(await results.count(), 6)
  await page.locator('[data-more-candidates]').click()
  assert.equal(await results.count(), 12)
  const desktop = await newPage(1366, 850)
  await desktop.goto(site + '/arcade')
  await desktop.locator('[data-nav=party]').click()
  await desktop.locator('[data-nav=party][aria-current]').waitFor()
  await desktop.locator('[data-nav=games]').click()
  await desktop.locator('[data-nav=games][aria-current]').waitFor()
  assert.equal(await desktop.locator('.tile:visible').count(), 24)
  await desktop.locator('[data-nav=home]').click()
  await desktop.locator('[data-nav=home][aria-current]').waitFor()
  assert.equal(desktop.url(), site + '/arcade')
  await desktop.context().close()
}

async function onboarding({ page }) {
  const pass = (p) => p.evaluate(() => JSON.parse(localStorage.getItem('theone:pass:1')))
  const pickAll = async (p, start, parity) => {
    for (let n = start; n <= 12; n++) {
      await p.locator(`.question-panel progress[value="${n}"]`).waitFor()
      await p.waitForTimeout(205)
      await p.locator(`[data-pick="${(n + parity) % 2}"]`).click()
    }
    await p.waitForURL(/\/type\/code-\d{2}\?r=/)
    await p.locator('.identity-ticket').waitFor()
  }
  await page.goto(site + '/arcade')
  await page.locator('[data-filter="6"]').click()
  assert.equal(await page.locator('.tile:visible').count(), 4)
  await page.locator('.toggle-search').click()
  await page.locator('#find-game').fill('텔레파시')
  assert.equal(await page.locator('.tile:visible').count(), 1)
  await page.locator('#find-game').fill('결과 없음')
  await page.locator('#show-all').click()
  assert.equal(await page.locator('.tile:visible').count(), 24)
  await page.locator('[data-first="1"]').click()
  await page.locator('.first-result').waitFor()
  const source = page.locator('.first-source')
  assert.ok((await source.innerText()).includes('출처: GenRank.com'))
  assert.ok((await source.innerText()).includes(await page.locator('body').getAttribute('data-week')))
  assert.match(await source.locator('a').first().getAttribute('href'), /^https:\/\/www\.genrank\.com\/ko-kr\/q\/.+/)
  assert.equal(new URL(page.url()).pathname, '/arcade')
  assert.equal(await page.locator('.first-chart .mine').getAttribute('data-answer'), '1')
  const detail = page.locator('.first-models')
  await detail.locator('summary').click()
  const rows = await detail.locator('tbody tr').evaluateAll((rows) => rows.map((row) =>
    [...row.querySelectorAll('td')].map((cell) => parseInt(cell.textContent, 10))))
  assert.equal(rows.length, 6)
  assert.deepEqual(rows.reduce(([a, b], [x, y]) => [a + x, b + y], [0, 0]),
    await page.locator('.first-chart meter').evaluateAll((meters) => meters.map((m) => m.value)))
  assert.equal(await detail.locator('summary .ai-mark').count(), rows.length)
  await detail.evaluate((el) => Promise.all([...el.querySelectorAll('img')].map((img) => img.decode())))
  await capture(page, 'first-models')
  await page.locator('[data-change-pick]').click()
  assert.equal(await detail.getAttribute('open'), null)
  await page.locator('[data-first="0"]').click()
  assert.equal(await page.locator('.first-chart .mine').getAttribute('data-answer'), '0')
  await capture(page, 'first-comparison')
  await page.locator('[data-continue]').click()
  await page.locator('.question-panel progress[value="2"]').waitFor()
  assert.equal(new URL(page.url()).search, '')
  await page.locator('[data-pick="1"]').click()
  await page.locator('.question-panel progress[value="3"]').waitFor()
  await page.reload()
  await page.locator('.question-panel progress[value="3"]').waitFor()
  assert.equal(await page.locator('.quiz-cat').getAttribute('viewBox'), '724 0 362 362')
  await capture(page, 'quiz-resumed')
  await page.goto(site + '/arcade')
  await page.locator('.quiz-resume').waitFor()
  assert.equal(await page.locator('.quiz-resume p').innerText(), '2개 골랐어요. 10개만 더 고르면 끝이에요.')
  await capture(page, 'resume-home')
  await page.locator('.quiz-resume a').click()
  await page.locator('.question-panel progress[value="3"]').waitFor()
  assert.equal(new URL(page.url()).hash, '')
  await page.locator('[data-back]').click()
  await page.locator('.question-panel progress[value="2"]').waitFor()
  await page.locator('[data-back]').click()
  await pickAll(page, 1, 1)
  const player = await pass(page)
  assert.equal(player.nc, 700)
  assert.equal(player.code.mask, 0)
  assert.equal(await page.evaluate(() => sessionStorage.getItem('theone:solo:1')), null)
  await capture(page, 'quiz-identity')
  assert.equal(await page.locator('.rx-grid .rx-anchor').count(), 4)
  assert.equal(await page.locator('.duo .mono').count(), 2)
  await page.locator('.rx-grid').evaluate((el) => el.scrollIntoView({ block: 'start' }))
  await capture(page, 'code-picks')
  await page.locator('.duo').first().evaluate((el) => el.closest('section').scrollIntoView())
  await capture(page, 'code-overlap')
  await page.locator('[data-cert-share]').click()
  assert.equal((await page.evaluate(() => window.lastShare.url)), page.url() + '#compare')
  const pending = page.waitForEvent('download')
  await page.locator('[data-cert-save]').click()
  const image = await readFile(await (await pending).path())
  assert.equal(image.readUInt32BE(16), 1080)
  assert.equal(image.readUInt32BE(20), 1350)
  await (await pending).saveAs(join(dir, 'code-card.png'))
  await page.locator('[data-react-btn]').first().click()
  await page.locator('[data-react-btn][aria-pressed=true]').waitFor()
  const reportUrl = page.url()
  await page.goto(site + '/arcade')
  await page.locator('.hero-return a').waitFor()
  assert.equal(new URL(await page.locator('.hero-return a').getAttribute('href'), site).href, reportUrl)
  await capture(page, 'home-identity')
  await page.locator('.hero-return a').click()
  await page.waitForURL(reportUrl)
  await page.locator('[data-crew-toggle]').click()
  await page.locator('#crew-create-form [name=nickname]').fill('하늘')
  await page.locator('#crew-create-form button').click()
  await page.waitForURL(/\/crew\//)
  const room = page.url()
  await page.locator('[data-crew-share]').click()
  const guest = await newPage()
  const received = await page.evaluate(() => window.lastShare.url)
  assert.equal(received, room)
  await guest.goto(site + '/join')
  await guest.locator('#room-code').fill(received)
  await guest.locator('#join-form button').click()
  await guest.waitForURL(room)
  await guest.locator('a[href*="/quiz?crew="]').first().click()
  await pickAll(guest, 1, 0)
  assert.equal((await pass(guest)).code.mask, 4095)
  await guest.locator('#crew-add-self input').fill('바다')
  await guest.locator('#crew-add-self button').click()
  await guest.waitForURL(room)
  await page.locator('[data-refresh]').click()
  await page.locator('.crew-member').nth(1).waitFor()
  assert.match(await page.locator('.pair-results').innerText(), /12개 중 0개/)
  await capture(page, 'crew-summary')
  await page.locator('[data-promise-topic=movie]').click()
  await page.waitForURL(/\/r\//)
  await page.waitForFunction(() => JSON.parse(localStorage.getItem('theone:pass:1')).stamps.includes('escape'))
  assert.equal((await pass(page)).nc, 750)
  const appointment = page.url()
  await guest.goto(site + '/arcade')
  await guest.locator('.head-invite').tap()
  await guest.locator('#invite-code:focus').waitFor()
  await guest.locator('#invite-code').fill(new URL(appointment).pathname.split('/').at(-1).toLowerCase())
  await guest.locator('#join-game button').click()
  await guest.waitForURL(appointment)
  await guest.locator('#flow').getByText(/초대받았어요/).waitFor()
  assert.ok(!await guest.evaluate((id) => JSON.parse(localStorage.getItem('igyeon:rooms:1') || '{}')[id], appointment.split('/').at(-1)))
  await page.goto(site + '/explore')
  const finder = page.locator('#find-candidate')
  const found = page.locator('#found-candidates')
  await finder.fill('ㄱㅅㅊ')
  await found.locator('h3 a').filter({ hasText: '기생충' }).waitFor()
  assert.equal(new URL(page.url()).search, '')
  await finder.fill('기생충')
  await found.locator('h3 a').first().waitFor()
  const title = found.locator('article').filter({ hasText: '기생충' }).first()
  const pick = title.locator('[data-collect]')
  await pick.click()
  await title.locator('[data-collect][aria-pressed=true]').waitFor()
  assert.equal((await pass(page)).shortlist[0].q, await pick.getAttribute('data-q'))
  assert.equal(await pick.getAttribute('data-q'),
    new URL(await title.locator('.propose').getAttribute('href'), site).searchParams.get('q'))
  await capture(page, 'find-candidate')
  await pick.click()
  await page.locator('#shortlist [data-pick-count]').filter({ hasText: '0' }).waitFor()
  await finder.fill('검색 결과 없음 999')
  await page.locator('#found-count').filter({ hasText: '맞는 이름이 없어요' }).waitFor()
  await page.locator('[data-clear]').click()
  assert.equal(await finder.inputValue(), '')
  assert.ok(await page.locator('#candidate-list').isVisible())
  await page.locator('#candidate-filters summary').click()
  await page.locator('select[name="topic"]').selectOption('movie')
  await page.locator('.filter-form button').click()
  await page.waitForURL(/topic=movie/)
  await page.locator('[data-list-share]').click()
  assert.match(await page.evaluate(() => window.lastShare.url), /topic=movie/)
  const alternative = page.locator('.other-route').first()
  const name = (await alternative.locator('.between a').innerText()).trim()
  const collect = alternative.locator('[data-collect]')
  const q = await collect.getAttribute('data-q')
  await collect.click()
  await page.locator('#shortlist [data-pick-count]').filter({ hasText: '1' }).waitFor()
  await page.locator('.pass-summary').click()
  await page.locator('.pass-picks').click()
  await page.waitForURL(site + '/explore#shortlist')
  await page.locator('#shortlist[open] .saved-candidate').first().waitFor()
  assert.equal(await page.locator('.saved-candidate b').first().textContent(), name)
  await capture(page, 'shortlist')
  await page.locator('.saved-candidate .propose').first().click()
  await page.waitForURL(/\/new\/movie/)
  assert.equal(await page.locator('.preset-choice strong').textContent(), name)
  await capture(page, 'propose')
  await page.locator('#flow [data-action=next]').click()
  assert.equal(await page.locator('#pick-list .selected-item strong').textContent(), name)
  assert.equal(await page.locator('#pick-list [aria-pressed=true]').getAttribute('data-q'), q)
  await page.goto(site + '/explore#shortlist')
  await page.locator('.saved-candidate [data-remove]').first().click()
  await page.waitForFunction(() => document.querySelector('[data-pick-count]').textContent === '0')
  await page.goto(site + '/arcade')
  await page.locator('.pass-summary').click()
  await page.locator('#rename').click()
  await page.locator('#player-name input:focus').waitFor()
  await page.locator('#player-name input').fill('취향탐험대')
  await page.locator('#player-name button').click()
  await page.getByText('취향탐험대', { exact: true }).waitFor()
  await page.locator('#rename:focus').waitFor()
  await capture(page, 'pass-after')
  await page.locator('[data-close-pass]').click()
  await page.locator('#unplayed').click()
  assert.equal(await page.locator('.tile:visible').count(), 22)
  await guest.context().close()
}

async function legacy({ page }) {
  const score = scoreClassic(catalog, 1023)
  await page.setViewportSize({ width: 320, height: 700 })
  await page.goto(site + '/type/' + score.type.slug + '?r=1023&w=' + snapshot.week)
  await page.locator('.old-result a[href="/quiz"]').waitFor()
  assert.equal(await page.locator('.scorecard-item').count(), 10)
  assert.equal(await page.locator('.ai-row').count(), score.aiAffinity.length)
  await page.locator('.ai-board').scrollIntoViewIfNeeded()
  const measures = await page.locator('.ai-row meter').evaluateAll((bars) =>
    bars.map((bar) => [bar.value, bar.max]))
  assert.deepEqual(measures, score.aiAffinity.map((ai) => [ai.mentions, Math.max(score.doctorAi.mentions, 1)]))
  await capture(page, 'classic-frequencies')
  await page.locator('[data-crew-toggle]').click()
  await page.locator('#crew-create-form input[name=nickname]').fill('다람')
  await page.locator('#crew-create-form button').click()
  await page.waitForURL(/\/crew\//)
  await page.locator('.crew-member').waitFor()
  assert.match(await page.locator('.crew-member').innerText(), /이전 테스트 · 10문항/)
  assert.equal(await page.locator('.pair-match').count(), 0)
  await capture(page, 'classic-crew')
}

try {
  browser = await pw[engine].launch({
    headless: true, ...(engine === 'chromium' ? {
      executablePath: process.env.CHROME, args: ['--disable-background-networking','--disable-gpu','--mute-audio'],
    } : {}),
  })
  const checks = { covers, ticket: checkTicket, mail: checkMail, film: checkFilm, filmReplies: checkFilmReplies, filmLetters: checkFilmLetters, filmTabs: checkFilmTabs, filmEvidence: checkFilmEvidence, duo: checkDuo, scoreCards, scoreArchive, measurements, guides, library, discovery, onboarding, compare, legacy, puzzles: checkPuzzles, market: checkMarket, party: checkParty, layouts }
  for (const [name, check] of Object.entries(checks)) {
    if (groups && !groups.includes(name)) continue
    // Every group spawns multiple independent visitors on the same
    // loopback address. Keep each full production rate limiter intact.
    const rooms = openRooms(':memory:')
    const server = makeServer(store, rooms, site)
    server.listen(port, '127.0.0.1')
    await once(server, 'listening')
    const page = await newPage()
    try {
      console.log('Checking', name)
      await check({ page, site, capture, newPage, catalog, prior, dir })
      console.log('Passed', name)
    } catch (error) {
      await capture(page, 'failed-' + name).catch(() => {})
      console.error(name, page.url(), (await page.locator('body').innerText().catch(() => '')).slice(0, 420))
      console.error(error)
      errors.push([name, error.message])
    } finally {
      for (const context of browser.contexts()) await context.close()
      await new Promise((resolve) => server.close(resolve))
      rooms.close()
    }
  }
  console.log(engine, checkedViews.length, 'views checked.')
  assert.ok(!errors.length, JSON.stringify(errors, null, 2))
} finally {
  await browser?.close()
}
