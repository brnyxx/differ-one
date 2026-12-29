import assert from 'node:assert/strict'
import { join } from 'node:path'
import { readCut, makeCut, cutCode } from '../public/reel-cut-model.js'
import { defaultLine } from '../public/reel-pencil.js'
import { firstFriday, dateAt, openingTrio } from '../public/reel-model.js'
import { alternativeOpening, coverStory, fridayPlan, newOpening } from '../public/reel-discovery.js'
import { programme } from '../public/reel-programme.js'

export async function checkCut({ page, open, click, capture, browser, out, engine, site }, issue) {
  const gap = coverStory(issue)
  if (!gap) return
  const { steps } = gap.run
  const stroke = async (p, sel) => {
    const el = p.locator(sel).first()
    await el.scrollIntoViewIfNeeded()
    const { x, y, width, height } = await el.boundingBox()
    await p.mouse.move(x + 8, y + height * .66)
    await p.mouse.down()
    for (let i = 1; i <= 16; i++) await p.mouse.move(x + 8 + (width - 16) * i / 16, y + height * (.54 + .29 * Math.sin(i / 2)))
    await p.mouse.up()
  }
  await open('/')
  await open('/', true)
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  await capture('cut-home')
  await stroke(page, '.premiere[data-pencil]')
  assert.equal(await page.locator('.trace').count(), gap.count)
  const strokes = await page.locator('.trace path').evaluateAll(paths => paths.map(path => path.getAttribute('d')))
  assert.equal(new Set(strokes).size, 1)
  await page.locator('.cut-launch').waitFor()
  await capture('cut-result')
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await click('.cut-launch')
  await page.locator('[data-play]:enabled').waitFor()
  await capture('cut-preview')
  assert.equal(await page.locator('progress').getAttribute('value'), '0')
  let code = cutCode(issue, makeCut(issue, steps[0], firstFriday()))
  if (engine === 'chromium') {
    await click('[data-send]')
    const address = await page.evaluate(() => navigator.clipboard.readText())
    assert.ok(address.startsWith(site + '/?week=' + issue.week + '#cut='))
    const cut = readCut(issue, new URL(address).hash)
    assert.equal(cut.slug, steps[0].slug)
    assert.notEqual(cut.line, defaultLine)
    code = cutCode(issue, cut)
    assert.equal(address, site + code)
    assert.ok((await page.locator('.copy-feedback').innerText()).includes(address))
  }
  await click('[data-play]')
  await page.waitForFunction(() => document.querySelector('progress').value > 2.55)
  await click('[data-play]')
  await assertHeading(page)
  await capture('cut-drawn')
  await click('[data-sound]')
  await page.waitForFunction(() => document.querySelector('[data-sound]').textContent === '소리 끄기')
  await page.waitForFunction(() => document.querySelector('progress').value > 4.85)
  await click('[data-play]')
  await capture('cut-two')
  console.log(engine, 'ready', await page.locator('[data-save]').isVisible())
  if (process.argv.includes('--record') && await page.locator('[data-save]').isVisible()) {
    const download = page.waitForEvent('download', { timeout: 19000 })
    await click('[data-save]')
    const file = await download
    await file.saveAs(join(out, 'cut.' + file.suggestedFilename().split('.').at(-1)))
    console.log(engine, 'saved', file.suggestedFilename())
    await capture('cut-film')
  }
  await click('[data-dismiss]')
  assert.equal(await page.locator('#saved span').innerText(), '0')
  assert.equal(await page.evaluate(() => localStorage.length), 0)
  const guest = await browser.newPage({ locale: 'ko-KR', viewport: { width: 390, height: 844 }, reducedMotion: 'reduce',
    ...(engine === 'chromium' ? { permissions: ['clipboard-read', 'clipboard-write'] } : {}) })
  guest.setDefaultTimeout(5000)
  try {
    await guest.goto(site + code)
    await guest.locator('[data-play]:enabled').waitFor()
    assert.equal(await guest.evaluate(() => localStorage.length), 0)
    assert.equal(await guest.locator('.guest-cut .cut-info a.primary').count(), 1)
    assert.equal(await guest.locator('.showing').count(), 0)
    for (const width of [320, 390, 1280]) {
      await guest.setViewportSize({ width, height: 844 })
      assert.ok(await guest.evaluate(() => document.documentElement.scrollWidth <= innerWidth))
      if (engine === 'chromium') await guest.screenshot({ path: join(out, 'guest-' + width + '.png'), caret: 'initial' })
    }
    await guest.setViewportSize({ width: 375, height: 667 })
    if (engine === 'chromium') {
      await guest.locator('[data-reply]').click()
      await guest.locator('[data-reply][data-copied]').waitFor()
      assert.ok((await guest.evaluate(() => navigator.clipboard.readText())).includes('〈' + issue.films[steps[0].slug].name + '〉 같이 봐요.'))
    }
    await stroke(guest, '[data-pencil]')
    await guest.locator('.festival-result').waitFor()
    assert.match(await guest.locator('.cut-launch').innerText(), /답장/)
    const reply = guest.locator('[data-counter]:enabled')
    await reply.waitFor()
    assert.equal(await guest.locator('.showing,[data-do=pin]').count(), 0)
    assert.equal(await guest.evaluate(() => scrollY), 0)
    assert.ok(await reply.evaluate(el => el.getBoundingClientRect().bottom <= innerHeight))
    if (engine === 'chromium') {
      await reply.click()
      await guest.locator('[data-counter][data-copied]').waitFor()
      const address = await guest.evaluate(() => navigator.clipboard.readText())
      const alternate = readCut(issue, new URL(address).hash)
      assert.equal(alternate.date, firstFriday())
      assert.notEqual(alternate.slug, steps[0].slug)
      assert.equal(await guest.locator('#headline').innerText(), '〈' + issue.films[alternate.slug].name + '〉')
      await guest.screenshot({ path: join(out, 'guest-counter.png'), caret: 'initial' })
    }
    assert.equal(new URLSearchParams(new URL(guest.url()).hash.slice(1)).get('fri'), firstFriday())
    assert.equal(await guest.locator('#saved span').innerText(), '0')
    assert.ok(!await guest.locator('.feature-title strong').allTextContents().then(all => all.includes(issue.films[steps[0].slug].name)))
    await guest.goto(site + code + '_')
    await guest.locator('#stage .delayed').waitFor()
  } finally { await guest.close() }
  if (steps.length > 1) {
    await click('.poster-actions [data-film]')
    await stroke(page, '[data-stamp]')
    await page.locator('[data-play]:enabled').waitFor()
    assert.ok((await page.locator('#cut-title').innerText()).includes(issue.films[steps[1].slug].name))
    assert.equal(await page.locator('.cut-date').getAttribute('datetime'), dateAt(firstFriday(), 1))
    await capture('cut-stamped')
    if (await page.locator('[data-save]').isVisible()) await click('[data-save]')
    await click('[data-dismiss]')
    await page.locator('.cut-dialog').waitFor({ state: 'detached' })
    assert.equal(await page.locator('#saved span').innerText(), '1')
  }
  for (const width of [320, 390, 1280]) {
    await page.setViewportSize({ width, height: 844 })
    await click('.cut-launch')
    await page.locator('[data-play]:enabled').waitFor()
    await capture('cut-sized-' + width)
    await click('[data-dismiss]')
    await page.locator('.cut-dialog').waitFor({ state: 'detached' })
  }
  await page.setViewportSize({ width: 390, height: 844 })
  await open('/', true)
  await checkRepeat({ page, open, click, capture, browser, engine, site, stroke }, issue)
}

async function assertHeading(page) {
  assert.ok(await page.locator('.cut-dialog .cut-date').evaluate(date => {
    const box = date.getBoundingClientRect()
    return box.top >= 0 && date.contains(document.elementFromPoint(box.left + 5, box.top + 3))
  }), 'the invitation date stays in view while playing')
}

async function checkRepeat({ page, open, click, capture, browser, engine, site, stroke }, issue) {
  const options = openingTrio(issue).keys.flatMap(key => {
    const run = fridayPlan(issue, [key], newOpening(issue, [key]))
    const candidate = alternativeOpening(issue, [key], run.steps[0]?.slug)
    return candidate ? [{ key, candidate, old: run.steps[0].slug, companion: run.opening?.type === 'companion' }] : []
  })
  for (const option of options.filter(item => item.companion)) {
    await click('[data-pick="' + option.key + '"]')
    await click('[data-do=decide]')
    await click('.why-ticket [data-do=unique]')
    assert.equal(await page.locator('#headline').innerText(), '〈' + programme[option.candidate.slug].title + '〉')
    await click('[data-do=original]')
    assert.equal(await page.locator('#headline').innerText(), '〈' + programme[option.old].title + '〉')
    await open('/', true)
  }
  const choice = options.sort((a, b) => b.candidate.titles.length - a.candidate.titles.length)[0]
  if (!choice) return
  const { key, candidate: row, old } = choice
  const title = slug => '〈' + programme[slug].title + '〉'
  await click('[data-pick="' + key + '"]')
  await click('[data-do=decide]')
  await stroke(page, 'button[data-do=unique]')
  assert.equal(await page.locator('#headline').innerText(), title(row.slug))
  assert.equal(await page.locator('.only-here .personal').count(), 1)
  assert.equal(await page.locator('.only-here .repeated-title').count(), row.titles.length - 2)
  assert.equal(await page.locator('.repeat-list tbody tr:not(.sole-film)').count(), row.titles.length - 1)
  assert.equal(await page.locator('.sole-film td').first().textContent(), '0개')
  assert.equal(await page.locator('.top-answer .from-answer time').getAttribute('datetime'), row.week)
  assert.equal(await page.locator('.top-answer .brand').textContent(), row.ai)
  assert.equal(await page.locator('#saved span').innerText(), '1')
  for (const width of [320, 390, 1366]) {
    await page.setViewportSize({ width, height: width === 320 ? 640 : 844 })
    await capture('unique-' + width)
  }
  await page.setViewportSize({ width: 390, height: 844 })
  await click('.repeat-list summary')
  await capture('unique-sources', false, '.only-here')
  await click('.cut-launch')
  await page.locator('[data-play]:enabled').waitFor()
  const manual = makeCut(issue, row, firstFriday())
  let url = site + cutCode(issue, manual)
  if (engine === 'chromium') {
    await click('[data-send]')
    url = await page.evaluate(() => navigator.clipboard.readText())
    const clip = readCut(issue, new URL(url).hash)
    assert.equal(clip.kind, 'u')
    assert.equal(clip.slug, row.slug)
    assert.notEqual(clip.line, defaultLine)
  }
  await click('[data-play]')
  await page.waitForFunction(() => document.querySelector('progress').value > 3.8)
  await click('[data-play]')
  await assertHeading(page)
  await capture('unique-preview')
  await click('[data-dismiss]')
  await page.locator('.cut-dialog').waitFor({ state: 'detached' })
  const guest = await browser.newPage({ locale: 'ko-KR', viewport: { width: 320, height: 640 }, reducedMotion: 'reduce' })
  try {
    await guest.goto(url)
    await guest.locator('[data-play]:enabled').waitFor()
    assert.ok((await guest.locator('#cut-title').innerText()).includes(title(row.slug)))
    assert.equal(await guest.evaluate(() => localStorage.length), 0)
    assert.equal(await guest.locator('.invited-why').count(), 1)
    assert.ok(await guest.evaluate(() => document.documentElement.scrollWidth <= innerWidth))
  } finally { await guest.close() }
  await click('[data-do=original]')
  assert.equal(await page.locator('#headline').innerText(), title(old))
  await click('[data-do=unique]')
  await click('[data-do=pin]')
  await open('/')
  await click('[data-do=resume]')
  assert.equal(await page.locator('#headline').innerText(), title(row.slug))
  assert.equal(await page.locator('#saved span').innerText(), '1')
  console.log(engine, key, '->', row.slug, row.titles.length, 'titles, preview, guest and saved ticket passed')
  await open('/', true)
}
