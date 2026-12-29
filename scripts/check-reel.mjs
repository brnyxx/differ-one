import assert from 'node:assert/strict'
import { mkdir } from 'node:fs/promises'
import { once } from 'node:events'
import { createRequire } from 'node:module'
import { join } from 'node:path'
import { readIndex } from '../sync.js'
import { createCatalog } from '../match.js'
import { openRooms } from '../rooms.js'
import { makeServer } from '../server.js'
import { programmeFor } from '../reel.js'
import { checkCut } from './check-reel-cut.mjs'
import { checkFestival } from './check-festival.mjs'
import { coverStory } from '../public/reel-discovery.js'
import { fridayPlan, newOpening } from '../public/reel-discovery.js'
import { openingPair, firstChoice, firstFriday, printedTicket, openingTrio } from '../public/reel-model.js'
import { cut } from '../public/reel-engine.js'

const engine = process.argv.includes('--webkit') ? 'webkit' : 'chromium'
const out = process.env.QA_OUTPUT || 'output/reel/' + engine
const snapshot = await readIndex()
assert(snapshot, 'Run npm run sync first')
const catalog = createCatalog(snapshot)
const issues = programmeFor(catalog.movie)
const root = issues.get('/')
const pair = root && openingPair(root)
const home = issues.get('/reel/korean')
assert(root, 'No verified opening answer for the current measurement')
const missing = createCatalog({ ...snapshot, answerWeeks: [] })
const store = { snapshot, catalog: () => catalog, programme: (week) => week === snapshot.week ? catalog : undefined }
const rooms = openRooms(':memory:')
const site = 'http://127.0.0.1:' + Number(process.env.QA_PORT || 39415)
const server = makeServer(store, rooms, site)
const pw = createRequire(import.meta.url)(process.env.PW || 'playwright-core')
const faults = []
const browser = await pw[engine].launch({ headless: true, ...(engine === 'chromium'
  ? { executablePath: process.env.CHROME, args: ['--disable-background-networking', '--mute-audio', '--disable-gpu'] }
  : {}) })
await mkdir(out, { recursive: true })
server.listen(Number(new URL(site).port), '127.0.0.1')
await once(server, 'listening')
const context = await browser.newContext({ locale: 'ko-KR', reducedMotion: 'reduce', viewport: { width: 390, height: 844 },
  ...(engine === 'chromium' ? { permissions: ['clipboard-read', 'clipboard-write'] } : {}) })
const page = await context.newPage()
page.setDefaultTimeout(5000)
page.on('pageerror', (e) => faults.push(e.message))
page.on('console', (msg) => { if (msg.type() === 'error' && !/503|Service Unavailable/.test(msg.text())) faults.push(msg.text().slice(0, 160)) })
const click = (s) => page.locator(s).first().click()
async function open(path = '/', reset = false) {
  if (reset) await page.evaluate(() => localStorage.clear())
  const res = await page.goto(site + path)
  if (res.status() === 200) await page.evaluate(() => document.fonts.ready)
  return res
}
async function capture(name, fullPage = false, locator) {
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)
  assert.ok(overflow <= 1, name + ' overflow ' + overflow)
  // WebKit's screenshot helper injects a style element under the page CSP.
  // Exercise the real layout in both engines and record images in Chromium.
  const issues = await page.evaluate(() => [...document.querySelectorAll('main h1, .playbill, .premiere, .showing, .record-summary, .feature-title, .choice, .primary, .seat-row, .more-issues, .paper, .ask, dialog[open]')]
    .filter((element) => element.clientWidth > 0 && element.scrollWidth > element.clientWidth + 2)
    .map((element) => [element.className || element.tagName, element.scrollWidth - element.clientWidth]))
  assert.deepEqual(issues, [], name + ' element overflow ' + JSON.stringify(issues))
  if (engine !== 'chromium') return
  const target = locator ? page.locator(locator) : page
  await target.screenshot({ path: join(out, name + '.png'), caret: 'initial', ...(locator ? {} : { fullPage }) })
}
async function expectChoice(issue, keys) {
  const row = cut(issue, new Set(keys)).single[0]
  if (row) {
    assert.equal(await page.locator('#headline').getAttribute('data-title'), issue.films[row.left[0]].name)
    assert.match(await page.locator('.story a.primary').getAttribute('href'), /^https:\/\//)
  } else {
    assert.equal(await page.locator('.result').count(), 0)
  }
  return row
}
async function testEditions() {
  if (pair) await checkFestival({ page, open, click, capture, browser, out, engine, site }, root, pair)
  await checkBoxOffice()
  if (home) await checkClassic()
  await checkFailure()
}

async function checkBoxOffice() {
  for (const issue of issues.values()) {
    if (issue === home) continue
    const { keys } = openingTrio(issue)
    await open(issue.path, true)
    assert.equal(await page.locator('[aria-current=page]').getAttribute('href'), issue.path)
    assert.deepEqual(await page.locator('[data-pick]').evaluateAll(items => items.map(el => el.dataset.pick)), keys)
    assert.equal(await page.locator('#saved span').isVisible(), false)
    await capture(issue.cover, true)
    await click('[data-do=decide]')
    const first = firstChoice(issue)
    assert.equal(await page.locator('#headline').innerText(), '〈' + issue.films[first].name + '〉')
    assert.equal(await page.locator('.starting').count(), 0)
    assert.equal(await page.evaluate(() => localStorage.length), 0)
    await capture(issue.cover + '-starter')
    await click('[data-do=pin]')
    await page.reload()
    assert.ok(await page.locator('.resume-bill').isVisible())
    assert.ok(!await page.locator('.box-office').isVisible())
    await click('[data-do=fresh]')
    assert.ok(await page.locator('.box-office').isVisible())
    await click('[data-do=resume]')
    assert.equal(await page.locator('#headline').innerText(), '〈' + issue.films[first].name + '〉')
    await open(printedTicket(issue, [], firstFriday(), first), true)
    assert.equal(await page.locator('#headline').innerText(), '〈' + issue.films[first].name + '〉')
    assert.equal(await page.evaluate(() => localStorage.length), 0)
    await open(issue.path)
    const hint = await page.locator('[data-fact]').innerText()
    assert.match(hint, /한 편만 골라도|본 영화가 없으면/)
    for (const key of keys) {
      await click('[data-pick="' + key + '"]')
      assert.notEqual(await page.locator('[data-fact]').innerText(), hint)
    }
    assert.equal(await page.locator('[data-pick][aria-pressed=true]').count(), keys.length)
    assert.equal(await page.evaluate(() => localStorage.length), 0)
    assert.ok((await page.locator('[data-selection]').innerText()).includes('본 영화 ' + keys.length + '편 선택'))
    await capture(issue.cover + '-checked')
    await click('[data-do=custom]')
    assert.equal(await page.locator('[data-draft][aria-pressed=true]').count(), keys.length)
    const selection = await page.locator('.chosen-films').innerText()
    assert.ok(selection.includes('본 영화 ' + keys.length + '편 선택'))
    assert.ok(selection.includes(issue.films[keys.at(-1)].name))
    await click('[data-do=close]')
    await click('[data-do=decide]')
    const result = fridayPlan(issue, keys, newOpening(issue, keys)).steps[0]
    if (result) {
      assert.equal(await page.locator('#headline').innerText(), '〈' + issue.films[result.slug].name + '〉')
      assert.ok(await page.locator('.why-ticket').isVisible())
      assert.equal(await page.locator('.why-ticket .answer-strip a').count(), result.titles.length)
      assert.equal(await page.locator('#saved span').innerText(), String(keys.length))
    }
    await capture(issue.cover + '-answer', true)
    const legacy = issue.rows[issue.start].titles
    await open(issue.path + '?week=' + issue.week + '#reel=' + encodeURIComponent(legacy.join(',')), true)
    await expectChoice(issue, legacy)
  }
}

async function checkClassic() {
  await open(home.path, true)
  const all = home.rows[home.start].titles
  await capture('list')
  await capture('list-full', true)
  await click('#reveal')
  const first = await expectChoice(home, all)
  await capture('answer')
  await capture('answer-full', true)
  if (await page.locator('.alternate').count()) {
    await click('.alternate summary')
    await capture('switch', true)
    await click('.alternate summary')
  }
  await click('.ledger>summary')
  assert.equal(await page.locator('.seat').count(), home.rows.length)
  await capture('record', false, '.ledger')
  await click('.seat:not(.chosen)')
  assert.equal(await page.locator('.seat:not(.chosen)[aria-pressed="true"]').count(), 1)
  assert.doesNotMatch(await page.locator('.inspect').innerText(), /고른 답변/)
  await click('.all>summary')
  assert.equal(await page.locator('.all li').count(), home.rows.length)
  await click('.ledger>summary')
  if (engine === 'chromium') {
    await click('[data-act=share]')
    await click('[data-act=copy]')
    const url = await page.evaluate(() => navigator.clipboard.readText())
    assert.ok(url.startsWith(site + home.path + '?week=' + snapshot.week + '#reel='))
    const guest = await browser.newPage({ viewport: { width: 375, height: 740 } })
    await guest.goto(url)
    await guest.locator('.shared').waitFor({ timeout: 3000 })
    assert.equal(await guest.locator('#saved span').innerText(), '0')
    assert.equal(await guest.locator('#headline').getAttribute('data-title'), home.films[first.left[0]].name)
    await guest.close()
    await click('[data-act=close]')
  }
  await click('[data-act=seen]')
  await expectChoice(home, [...all, first.left[0]])
  await capture('already')
  await click('[data-act=back]')
  await expectChoice(home, all)
  await page.reload()
  await capture('return')
  await click('#saved')
  assert.equal(await page.locator('dialog li').count(), all.length)
  await click('[data-act=reset]')
  await click('[data-act=confirm]')
  assert.equal(await page.locator('#saved span').innerText(), '0')
  await click('.minor')
  assert.equal(await page.locator('.shortlist section').count(), all.length)
  await capture('none')
  await click('[data-act=back]')
  for (const key of all.slice(0, -1)) await click('[data-key="' + key + '"]')
  await capture('partial')
  await click('#reveal')
  await expectChoice(home, all.slice(0, -1))
  await capture('partial-result')

  for (const issue of issues.values()) {
    if (issue !== home) continue
    const path = issue.path
    await open(path, true)
    await capture(issue.cover, true)
    await click('#reveal')
    await expectChoice(issue, issue.rows[issue.start].titles)
    await capture(issue.cover + '-answer', true)
  }
  for (const width of [320, 360, 730, 760, 1024, 1366]) {
    await page.setViewportSize({ width, height: width >= 730 ? 850 : 760 })
    await open(home.path, true)
    await capture('list-' + width)
    await click('#reveal')
    await capture('answer-' + width)
    await click('.ledger>summary')
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1))
  }
  await page.setViewportSize({ width: 390, height: 844 })
}

async function checkFailure() {
  // Each failure fixture must pass the browser's normal 60-second document cache.
  store.refreshStartedAt = Date.now() - 4000
  await open('/?week=' + snapshot.week, true)
  assert.match(await page.locator('.delayed').innerText(), /확인하고 있어요/)
  await capture('slow')
  store.refreshStartedAt = null
  store.delayed = true
  store.retryAt = Date.now() + 15 * 60000
  await open('/?week=' + snapshot.week)
  assert.match(await page.locator('.delayed').innerText(), /오류[\s\S]*저장된 자료/)
  await capture('saved')
  if (pair) {
    await click('.premiere')
    assert.equal(await page.locator('.showing').count(), coverStory(root)?.run.steps.length || pair.b.count)
  } else {
    await click('[data-do=decide]')
    assert.equal(await page.locator('#headline').innerText(), '〈' + root.films[firstChoice(root)].name + '〉')
  }
  store.delayed = false
  store.catalog = () => missing
  await open('/?qa=missing')
  assert.match(await page.locator('.empty').innerText(), /아직 한 편/)
  await capture('empty')
  store.catalog = () => null
  store.snapshot = null
  const firstFailure = await open('/?week=' + snapshot.week)
  assert.equal(firstFailure.status(), 503)
  await capture('error')
  store.catalog = () => catalog
  store.snapshot = snapshot
  store.retryAt = null
  await click('a[href=""]')
  await page.locator('[data-pick]').first().waitFor()
  assert.deepEqual([...new Set(faults)], [])
  console.log(engine, snapshot.week, issues.size, 'editions passed. Input, replay, history, sources, 7 widths, missing/slow/saved/503/recovery checked.')
}

try {
  if (coverStory(root)) {
    await checkCut({ page, open, click, capture, browser, out, engine, site }, root)
    assert.deepEqual([...new Set(faults)], [])
    console.log(engine, 'trailer, sources, stroke, private preview, invitation, guest and stamp passed.')
  }
  if (!process.argv.includes('--cut-only')) await testEditions()
} catch (error) {
  console.error(page.url(), [...new Set(faults)], (await page.locator('body').innerText().catch(() => '')).slice(0, 290))
  await page.screenshot({ path: join(out, 'failed.png') }).catch(() => {})
  throw error
} finally {
  await browser.close()
  await new Promise((resolve) => server.close(resolve))
  rooms.close()
}
