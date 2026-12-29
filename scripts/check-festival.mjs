import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { join } from 'node:path'
import { festival, firstFriday, ticketCode } from '../public/reel-model.js'
import { programme } from '../public/reel-programme.js'

export async function checkFestival({ page, open, click, capture, browser, out, engine, site }, issue, pair) {
  const { a, b } = pair
  const run = festival(issue, [b.slug])
  const expectRun = async (list) => assert.deepEqual(
    await page.locator('.showing:not(.lost) .feature-title strong').allInnerTexts(),
    list.map(({ slug }) => programme[slug].title))
  const see = (action) => click('[data-do="' + action + '"]')
  const count = async (n) => assert.equal(await page.locator('#saved span').innerText(), String(n))
  const seed = (key) => click('[data-demo="' + key + '"]')
  const exportFile = async (action, name) => {
    const request = page.waitForEvent('download')
    await see(action)
    const file = await request
    await file.saveAs(join(out, name))
    return readFile(join(out, name))
  }
  await open('/')
  await capture('home')
  await capture('home-full', true)
  await click('.origin>summary')
  assert.equal(await page.locator('.origin-runs li').count(), b.count)
  await click('.origin>summary')
  await seed(b.slug)
  await expectRun(run.steps)
  await count(0)
  await capture('result')
  await capture('result-full', true)
  if (run.hinge) {
    await see('omit')
    await expectRun(run.hinge.rest)
    await capture('subtracted', true)
    await see('omit')
    await expectRun(run.steps)
  }
  await click('.ledger>summary')
  assert.equal(await page.locator('.seat').count(), issue.rows.length)
  await click('.seat:not(.chosen)')
  await capture('proof', false, '.ledger')
  await click('.ledger>summary')
  await seed(a.slug)
  await expectRun(festival(issue, [a.slug]).steps)
  await capture('other', true)
  if (await page.locator('[data-extra]').count()) {
    const choice = await page.locator('[data-extra]').first().getAttribute('data-extra')
    await click('[data-extra]')
    await expectRun(festival(issue, [a.slug], choice).steps)
    await click('.programme button')
    assert.match(await page.locator('dialog').innerText(), /직접 고른 개막작/)
    await see('close')
    await count(0)
    await capture('recovery')
    if (engine === 'chromium') {
      await see('pin')
      await open('/reel/family')
      await click('#returning .pinned a')
      await page.locator('.festival-result').waitFor()
      await expectRun(festival(issue, [a.slug], choice).steps)
      await see('manage')
      await see('unpin')
    }
  }
  await see('back')
  await see('custom')
  await click('[data-draft="' + b.slug + '"]')
  await capture('draft')
  await see('build')
  await count(1)
  await expectRun(run.steps)
  await see('date')
  await page.locator('[data-day]').nth(1).click()
  const date = firstFriday(Date.now() + 7 * 86400000)
  await see('pin')
  await page.reload()
  await capture('welcome')
  await see('resume')
  await expectRun(run.steps)
  await click('.poster-actions [data-film]')
  await capture('provider')
  const record = await page.locator('.more-source').getAttribute('href')
  const movie = run.steps[0].slug
  assert.ok(decodeURIComponent(record).includes('/e/movie/' + movie))
  await click('[data-stamp]')
  await count(2)
  await page.reload()
  await capture('return-stamped')
  await see('resume')
  assert.equal(await page.locator('.showing.stamped').count(), 1)
  await capture('stamped', true)
  const rentals = page.locator('.showing button').filter({ hasText: '웨이브' })
  if (await rentals.count()) {
    await rentals.first().click()
    assert.ok((await page.locator('.subscriptions a').count()) >= 1)
    await capture('rent')
    await see('close')
  }
  if (engine === 'chromium') {
    if (run.steps.length > 1) {
      const cal = (await exportFile('calendar', 'festival.ics')).toString('utf8')
      assert.equal(cal.match(/BEGIN:VEVENT/g).length, run.steps.length - 1)
      assert.ok(!cal.includes('DTSTART:' + date.replaceAll('-', '') + 'T110000Z'))
    }
    const png = await exportFile('poster', 'ticket.png')
    assert.equal(png.toString('ascii', 1, 4), 'PNG')
    assert.ok(png.length > 40000)
    await see('share')
    await see('copy')
    const url = await page.evaluate(() => navigator.clipboard.readText())
    assert.equal(url, site + ticketCode(issue, [b.slug], date))
    const guest = await browser.newPage({ viewport: { width: 360, height: 760 } })
    try {
      await guest.goto(url)
      await guest.locator('.festival-result').waitFor({ timeout: 3000 })
      assert.equal(await guest.locator('.showing.stamped').count(), 0)
      assert.equal(await guest.locator('#saved span').innerText(), '0')
      await guest.locator('[data-do=back]').click()
      await guest.locator('.premiere').first().waitFor({ timeout: 3000 })
    } finally { await guest.close() }
    await see('close')
  }
  await click('.showing.stamped button')
  await click('[data-stamp]')
  await count(1)
  await click('#saved')
  await see('reset')
  await see('reset-all')
  await count(0)
  await see('close')
  await open(record)
  await capture('film-record')
  for (const [path, name] of [['/q/' + issue.slug, 'question'], ['/c/' + issue.category, 'category'], ['/topic/movie', 'topic']]) {
    await open(path)
    await capture('movie-' + name)
  }
  const legacy = issue.rows[issue.start].titles.join(',')
  await open('/?week=' + issue.week + '#reel=' + encodeURIComponent(legacy))
  assert.equal(await page.locator('.result').count(), 1)
  await click('[data-act=festival]')
  await page.locator('.festival-result').waitFor()
  await expectRun(festival(issue, legacy.split(',')).steps)
  await see('back')
  await page.locator('.premiere').first().waitFor()
  for (const width of [320, 360, 730, 760, 1024, 1366]) {
    await page.setViewportSize({ width, height: width >= 730 ? 850 : 760 })
    await open('/', true)
    await capture('home-' + width)
    await seed(b.slug)
    await capture('result-' + width)
    if (width === 320 || width === 1366) {
      await click('.programme button')
      await capture('provider-' + width)
      await see('close')
      await open(record)
      await capture('film-record-' + width)
    }
  }
  await page.setViewportSize({ width: 390, height: 844 })
}
