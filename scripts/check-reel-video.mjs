import { once } from 'node:events'
import { createRequire } from 'node:module'
import { mkdir } from 'node:fs/promises'
import assert from 'node:assert/strict'
import { readIndex } from '../sync.js'
import { openRooms } from '../rooms.js'
import { makeServer } from '../server.js'
import { createCatalog } from '../match.js'

const engine = process.argv.includes('--webkit') ? 'webkit' : 'chromium'
const live = process.argv.includes('--live')
const location = 'output/reel/video-' + (live ? 'live-' : '') + engine
await mkdir(location, { recursive: true })
let server, rooms
let site = 'https://differ.brian-dev.cloud'
if (!live) {
  const snapshot = await readIndex()
  const catalog = createCatalog(snapshot)
  rooms = openRooms(':memory:')
  site = 'http://127.0.0.1:39612'
  server = makeServer({ snapshot, catalog: () => catalog, programme: week => week === snapshot.week ? catalog : undefined }, rooms, site)
  server.listen(39612, '127.0.0.1')
  await once(server, 'listening')
}
const pw = createRequire(import.meta.url)(process.env.PW || 'playwright-core')
const browser = await pw[engine].launch(engine === 'chromium'
  ? { args: ['--disable-gpu', '--mute-audio', '--disable-background-networking'] } : {})
const errors = []
try {
  const page = await browser.newPage({ locale: 'ko-KR', reducedMotion: 'reduce', viewport: { width: 390, height: 844 } })
  page.setDefaultTimeout(12500)
  const sel = s => page.locator(s).first()
  const click = s => sel(s).click()
  const get = async path => {
    const response = await page.goto(site + path, { waitUntil: 'domcontentloaded' })
    if (response) assert.equal(response.status(), 200)
    else assert.equal(page.url(), site + path)
    await page.evaluate(() => document.fonts.ready)
  }
  const capture = async (name, fullPage = false) => {
    const overflow = await page.evaluate(() => [...document.querySelectorAll('html,header,nav,section,.demo-player,.screen-options,details,summary,.filmed-answers li')]
      .filter(el => el.clientWidth > 1 && el.scrollWidth - el.clientWidth > 2)
      .map(el => [el.tagName, el.className, el.scrollWidth - el.clientWidth]))
    assert.deepEqual(overflow, [], name)
    if (engine === 'chromium') await page.screenshot({ path: location + '/' + name + '.png', fullPage, caret: 'initial' })
  }
  page.on('pageerror', e => errors.push(e.message))
  page.on('response', r => { if (r.status() >= 400) errors.push(new URL(r.url()).pathname + ' ' + r.status()) })
  await get('/?week=2026-12-27')
  await page.locator('#saved').waitFor()
  assert.equal(await sel('.mast-links a').getAttribute('href'), '/demo/reel')
  const special = await sel('.contact').count() > 0
  if (special) {
    await click('.premiere')
    await capture('film-result')
    assert.equal(await sel('.recording-link').getAttribute('href'), '/demo/reel#record-12')
  }
  await click('.mast-links a')
  await page.waitForURL(site + '/demo/reel')
  await page.evaluate(() => document.fonts.ready)
  await sel('#film-captions').waitFor()
  assert.equal(await page.locator('[data-action=play-chapter]').count(), 7)
  for (const w of [320, 390, 730, 841, 1366]) {
    await page.setViewportSize({ width: w, height: w > 750 ? 920 : 844 })
    await capture('home-' + w, w === 390)
  }
  if (special) {
    assert.equal(await page.locator('.filmed-answers li').count(), 24)
    assert.equal(await sel('.programme-chapters a.primary').getAttribute('href'), '/?week=2026-12-27#cut=1z1602stkkbjbbS~050m')
    for (const [id, title] of [[6, '살인의 추억'], [16, '명량']]) {
      await click('.demo-finding a[href="#record-' + id + '"]')
      await sel('#recording[open]').waitFor()
      assert.ok((await sel('#record-' + id).innerText()).includes(title))
    }
    await get('/demo/reel#record-12')
    await page.locator('#record-12').waitFor()
    assert.match(await sel('#record-12').innerText(), /ChatGPT.*2026-12-20/s)
    assert.match(await sel('#record-12').innerText(), /하녀.*살인의 추억/s)
    assert.doesNotMatch(await sel('#record-12').innerText(), /기생충/)
    await capture('record')
    await page.setViewportSize({ width: 320, height: 744 })
    await page.evaluate(() => document.querySelector(':target').scrollIntoView())
    await capture('record-mobile')
  }
  await page.setViewportSize({ width: 1366, height: 910 })
  await get('/demo/reel?t=4')
  await sel('.play-cover').waitFor()
  assert.equal(await sel('.play-cover').getAttribute('data-start'), '4.38')
  await click('#film-captions')
  await click('.play-cover')
  await page.waitForFunction(() => {
    const v = document.querySelector('video')
    return v.currentTime > 4.68 && !v.seeking && !v.paused && v.videoWidth > 0 && v.textTracks[0].activeCues?.length
  })
  const media = await page.evaluate(() => {
    const v = document.querySelector('video')
    v.pause()
    return [v.videoWidth, v.videoHeight, v.duration, v.textTracks[0].cues.length, v.textTracks[0].mode, v.currentSrc]
  })
  console.log(engine, media)
  assert.equal(media[0], 1920)
  assert.equal(media[1], 1080)
  assert.ok(Math.abs(media[2] - 45) < .2)
  assert.equal(media[3], 19)
  assert.equal(media[4], 'showing')
  await capture('captions')
  await click('[data-action=play-chapter][data-start="25.04"]')
  await page.waitForFunction(() => document.querySelector('video').currentTime > 25.5)
  await page.evaluate(() => document.querySelector('video').pause())
  await click('.screen-options a[href="#script"]')
  await sel('#script[open]').waitFor()
  await click('[data-action=play-scene][data-start="40.55"]')
  await page.waitForFunction(() => document.querySelector('video').currentTime > 41.5)
  await page.evaluate(() => document.querySelector('video').pause())
  await capture('end')
  await click('.programme-chapters a.primary')
  if (special) {
    await sel('#cut-title').waitFor()
    assert.match(await sel('#cut-title').innerText(), /살인의 추억/)
    await click('.pass-on')
    await sel('[data-counter]:enabled').waitFor()
    assert.match(await sel('#headline').innerText(), /명량/)
    await get('/?week=2026-12-27')
  }
  await page.waitForURL(site + '/?week=2026-12-27')
  for (const w of [320, 390, 1366]) {
    await page.setViewportSize({ width: w, height: w > 750 ? 920 : 844 })
    await sel('#saved').waitFor()
    await capture('festival-' + w)
  }
  // The new viewer shares these controls with previously published films.
  await get('/demo/ticket?t=0')
  await sel('.play-cover').waitFor()
  await click('.play-cover')
  await page.waitForFunction(() => document.querySelector('video').currentTime > .25)
  assert.deepEqual(errors, [])
  console.log('Film, mobile, controls, chapters, subtitles, stored records, original film passed', engine, live)
} catch (e) {
  console.log(errors)
  throw e
} finally {
  await browser.close()
  if (server) await new Promise(r => server.close(r))
  rooms?.close()
}
