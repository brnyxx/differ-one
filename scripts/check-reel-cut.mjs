import assert from 'node:assert/strict'
import { join } from 'node:path'
import { readFile } from 'node:fs/promises'
import { readCut, makeCut, invitationCut, excluded, cutCode, replyCode, readReply } from '../public/reel-cut-model.js'
import { defaultLine } from '../public/reel-pencil.js'
import { firstFriday, dateAt, openingTrio, readTicket } from '../public/reel-model.js'
import { alternativeOpening, coverStory, fridayPlan, newOpening } from '../public/reel-discovery.js'
import { programme } from '../public/reel-programme.js'

export async function checkCut({ page, open, click, capture, browser, out, engine, site }, issue) {
  const companion = checkAllReplies(issue, site)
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
    assert.ok((await page.locator('.copy-feedback').innerText()).includes(programme[cut.slug].title))
    assert.ok(!((await page.locator('.copy-feedback').innerText()).includes('week=')))
    const [schedule] = await Promise.all([page.waitForEvent('download'), click('.copy-feedback .one-night')])
    const event = (await readFile(await schedule.path(), 'utf8')).replaceAll('\r\n ', '')
    assert.ok(event.includes('〈' + programme[cut.slug].title + '〉'))
    assert.equal(event.match(/BEGIN:VEVENT/g).length, 1)
    assert.doesNotMatch(event, /#cut=|#fri=/)
    await click('.copy-feedback summary')
    assert.ok((await page.locator('.copy-feedback').innerText()).includes(address))
    await click('.copy-feedback summary')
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
    await click('[data-record]')
    await page.locator('.attended [data-do=undo-stamp]').waitFor()
    assert.equal(await page.locator('[data-record]').count(), 0, 'a new stamp should not prompt for a second stamp immediately')
    assert.equal(await page.locator('dialog[open]').count(), 0)
    assert.equal(await page.locator('#headline').innerText(), '〈' + programme[steps[1].slug].title + '〉')
    await click('[data-do=undo-stamp]')
    assert.equal(await page.locator('#headline').innerText(), '〈' + programme[steps[0].slug].title + '〉')
    assert.equal(await page.locator('#saved span').innerText(), '0')
    await stroke(page, '[data-record]')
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
  if (openingTrio(issue).keys.includes(gap.slug)) {
    await checkFriday({ page, click, capture, stroke, site, engine }, issue, gap)
    await open('/', true)
  }
  if (companion) {
    await click('[data-pick="' + companion + '"]')
    await click('[data-do=decide]')
    await click('.cut-launch')
    await page.locator('[data-play]:enabled').waitFor()
    assert.ok((await page.locator('.privacy').innerText()).includes(programme[companion].title))
    if (engine === 'chromium') {
      await click('[data-send]')
      const url = new URL(await page.evaluate(() => navigator.clipboard.readText()))
      const clip = readCut(issue, url.hash)
      assert.deepEqual(excluded(clip), [companion])
      await open(url.pathname + url.search + url.hash, true)
      await click('.pass-on')
      await page.locator('[data-counter]:enabled').waitFor()
      assert.ok(!(await page.locator('#headline').innerText()).includes('〈' + programme[companion].title + '〉'))
    }
    await open('/', true)
  }
  await checkRepeat({ page, open, click, capture, browser, engine, site, stroke }, issue)
}

// Walk the real edition, including its last possible counter-offer. Once the
// starter set or any later proposal is refused, it must stay off the table.
export function checkAllReplies(issue, site) {
  const front = openingTrio(issue).keys
  const hash = path => new URL(path, site).hash
  const date = firstFriday()
  let companion
  for (let mask = 1; mask < 2 ** front.length; mask++) {
    const chosen = front.filter((key, i) => mask & (1 << i))
    const used = new Set(chosen)
    const step = fridayPlan(issue, chosen, newOpening(issue, chosen)).steps[0]
    if (!step) continue
    let sent = invitationCut(issue, step, date, defaultLine, [], chosen)
    assert.ok(sent)
    while (sent) {
      const clip = readCut(issue, hash(cutCode(issue, sent)))
      assert.ok(clip.row.titles.includes(clip.slug))
      assert.deepEqual(new Set(excluded(clip)), used)
      assert.ok(!used.has(clip.slug))
      used.add(clip.slug)
      const answer = hash(replyCode(issue, clip, defaultLine, date))
      const ticket = readTicket(issue, answer)
      assert.deepEqual(new Set(ticket.seeds), used)
      assert.equal(ticket.start, date)
      assert.equal(readReply(issue, answer, ticket).moved, false)
      const next = fridayPlan(issue, ticket.seeds).steps[0]
      if (!next) break
      if (step.type === 'companion' && chosen.length === 1) companion = chosen[0]
      sent = makeCut(issue, next, date, defaultLine, ticket.seeds)
      assert.ok(sent)
    }
  }
  return companion
}

async function checkFriday({ page, click, capture, stroke, site, engine }, issue, gap) {
  const element = selector => page.locator(selector).first()
  const date = dateAt(firstFriday(), 2)
  const original = gap.run.steps[0]
  const headline = key => '〈' + programme[key].title + '〉'
  const next = (titles) => fridayPlan(issue, titles).steps[0]
  const first = [gap.slug, original.slug]
  const second = next(first)
  if (!second) return
  const more = [...first, second.slug]
  const third = next(more)
  await click('[data-pick="' + gap.slug + '"]')
  await click('[data-do=decide]')
  await click('[data-do=date]')
  await click('[data-day="' + date + '"]')
  const saved = () => page.evaluate(() => JSON.stringify(localStorage))
  const before = await saved()
  // A vertical gesture over the result is a scroll, never a change of movie.
  const box = await element('#headline').boundingBox()
  await page.mouse.move(box.x + 20, box.y + 6)
  await page.mouse.down()
  await page.mouse.move(box.x + 23, box.y + 85, { steps: 8 })
  await page.mouse.up()
  assert.equal(await element('#headline').innerText(), headline(original.slug))
  await stroke(page, '.proposal')
  assert.equal(await element('#headline').innerText(), headline(second.slug))
  assert.equal(await element('.date-line time').getAttribute('datetime'), date)
  assert.equal(await saved(), before)
  await capture('same-friday')
  await click('[data-do=custom]')
  assert.deepEqual(await page.locator('[data-draft][aria-pressed=true]').evaluateAll(all => all.map(b => b.dataset.draft)), [gap.slug])
  await click('[data-do=close]')
  assert.equal(await saved(), before)
  if (third) {
    await click('[data-do=pass]')
    assert.equal(await element('#headline').innerText(), headline(third.slug))
    await capture('same-friday-third')
    await click('[data-do=undo-pass][data-hops="2"]')
    assert.equal(await element('#headline').innerText(), headline(original.slug))
    assert.equal(await element('.date-line time').getAttribute('datetime'), date)
    assert.equal(await saved(), before)
    await click('[data-do=pass]')
  }
  await click('[data-do=undo-pass]')
  assert.equal(await element('#headline').innerText(), headline(original.slug))
  assert.equal(await element('.date-line time').getAttribute('datetime'), date)
  await element('[data-do=pass]').press('Enter')
  assert.equal(await element('#headline').innerText(), headline(second.slug))
  assert.equal(await saved(), before)
  if (!third) return
  await click('.cut-launch')
  await element('[data-play]:enabled').waitFor()
  let code = site + cutCode(issue, makeCut(issue, second, date, defaultLine, first))
  if (engine === 'chromium') {
    await click('[data-send]')
    assert.equal(await page.evaluate(() => navigator.clipboard.readText()), code)
    await click('[data-play]')
    for (const time of [1.55, 2.98, 5.1, 8.4]) {
      await page.waitForFunction(t => document.querySelector('progress').value >= t, time)
      await capture('same-friday-' + time)
    }
  }
  await click('[data-dismiss]')
  await element('.cut-dialog').waitFor({ state: 'detached' })
  for (let i = 0; i < 3; i++) {
    const sent = readCut(issue, new URL(code).hash)
    const excluded = [...sent.passed, sent.slug]
    const current = next(excluded)
    if (!current) break
    await page.goto(code)
    await element('[data-play]:enabled').waitFor()
    assert.equal(await element('.cut-date').getAttribute('datetime'), date)
    assert.ok((await element('#cut-title').innerText()).includes(headline(sent.slug)))
    await click('.pass-on')
    await element('[data-counter]:enabled').waitFor()
    assert.equal(await element('#headline').innerText(), headline(current.slug))
    assert.ok(!excluded.includes(current.slug))
    assert.equal(await element('.date-line time').getAttribute('datetime'), date)
    await page.setViewportSize({ width: [320, 390, 1366][i], height: 844 })
    await capture('another-' + (i + 1))
    if (i === 0) {
      await click('.proposal-line>a')
      await element('[data-play]:enabled').waitFor()
      assert.equal(page.url(), code)
      await click('.pass-on')
      await element('[data-counter]:enabled').waitFor()
    }
    const expected = site + cutCode(issue, makeCut(issue, current, date, defaultLine, excluded))
    if (engine === 'chromium') {
      await click('[data-counter]')
      await element('[data-counter][data-copied]').waitFor()
      assert.equal(await page.evaluate(() => navigator.clipboard.readText()), expected)
    }
    assert.equal(await saved(), before)
    code = expected
  }
  await page.setViewportSize({ width: 390, height: 844 })
  console.log(engine, 'Passed films never reappear. Date, history, undo, copied links and replies checked.')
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
