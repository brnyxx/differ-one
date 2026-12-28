// One browser, two isolated guest profiles, the real local server and catalog.
// No production invitations, external requests or user identifiers in screenshots.
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { join } from 'node:path'
import { duoStudy, duoPath, changedOverlap } from '../duo.js'
import { duoMission } from '../public/arcade/duo-missions.js'

export async function checkDuo({ page, site, capture, newPage, catalog, prior, dir }) {
  const t = catalog.game
  const { pairs } = duoStudy(t)
  const pair = pairs[0]
  assert.ok(pair?.story.reversed, 'Use a measured week with at least one reversal')
  const { before, after } = pair.story
  const game = after.gap > 0 ? pair.first : pair.second
  const firstChoice = before.gap > 0 ? pair.first : pair.second
  const mission = duoMission(game.slug)
  const winner = after.gap > 0 ? after.a : after.b
  const form = '[data-duo-form]'
  const active = '.duo-town [data-window="on"]'
  const button = (cmd) => '[data-do="' + cmd + '"]'
  const condition = '#duo-quote'
  const roomPattern = /\/duo\/[A-Z2-9]{9}$/
  const shots = process.env.QA_WIDTHS?.split(',').map(Number) || [320, 390, 768, 1366]
  for (const w of shots) {
    const p = w === 390 ? page : await newPage(w, w === 320 ? 640 : w === 768 ? 1024 : 850)
    await p.goto(site + '/')
    await p.locator('.duo-photo img').evaluate((img) => img.decode())
    await capture(p, 'start-' + w)
    assert.equal(await p.inputValue(condition), after.q.slug)
    const trial = p.locator('.duo-actions button')
    await trial.first().click()
    await trial.last().click()
    assert.equal(await p.locator(active).count(), winner.n)
    await capture(p, 'practice-' + w)
    await p.selectOption(condition, before.q.slug)
    assert.equal(await p.locator(active).count(), 0)
    assert.equal(await p.locator('[data-trial-task]').innerText(), duoMission(firstChoice.slug).title)
    await p.selectOption(condition, after.q.slug)
    await p.click('[data-duo-start]')
    await p.waitForSelector(form)
    assert.equal(await p.getAttribute(form, 'data-game'), game.slug)
    assert.equal(await p.locator('h1').count(), 1)
    assert.equal(await p.locator(active).count(), winner.n)
    assert.equal(await p.locator('.duo-table tbody tr').count(), 6)
    await capture(p, 'choose-' + w)
    await p.click('.duo-said a')
    await p.locator('.duo-table').scrollIntoViewIfNeeded()
    await capture(p, 'proof-' + w)
    await p.selectOption(condition, before.q.slug)
    await p.click('.duo-change button')
    await p.waitForSelector(form + '[data-game="' + firstChoice.slug + '"]')
    assert.notEqual(game.slug, firstChoice.slug)
    await p.goto(site + '/duo')
    await capture(p, 'pair-' + w)
    if (changedOverlap(t, prior?.game)) {
      await p.locator('.duo-week').scrollIntoViewIfNeeded()
      assert.ok((await p.innerText('.duo-week')).includes(prior.game.week))
      await capture(p, 'weekly-' + w)
    }
    await p.locator('.duo-options a[href*="' + encodeURIComponent(pair.first.slug) + '"]').click()
    await p.locator('.duo-options [href="' + duoPath(pair) + '"]').click()
    await p.waitForSelector(form)
    assert.equal(await p.getAttribute(form, 'data-game'), game.slug)
    if (p !== page) await p.close()
  }
  const tie = pairs.find((p) => p.rows.some((r) => !r.gap))
  if (tie) {
    const row = tie.rows.find((r) => !r.gap)
    await page.goto(site + duoPath(tie) + '?q=' + row.q.slug)
    assert.equal(await page.locator(form).count(), 0)
    await page.locator('.duo-tie a').nth(1).click()
    await page.waitForSelector(form)
    assert.equal(await page.getAttribute(form, 'data-game'), tie.second.slug)
  }
  await page.goto(site + duoPath(pair))
  await page.waitForSelector(form)
  const left = winner.counts.slice(0, 3).reduce((a, b) => a + b)
  const leftSwitch = page.locator('.duo-try button').first()
  const rightSwitch = page.locator('.duo-try button').last()
  await rightSwitch.click()
  assert.equal(await page.locator(active).count(), left)
  await leftSwitch.click()
  assert.equal(await page.locator(active).count(), 0)
  await rightSwitch.click()
  assert.equal(await page.locator(active).count(), winner.n - left)
  await leftSwitch.click()
  await capture(page, 'town')
  await page.locator('.duo-role').last().click()
  assert.equal(await page.isChecked('input[type=radio][value="1"]'), true)
  await page.click('.duo-time summary')
  await page.selectOption('[name="minutes"]', '90')
  await page.click('.duo-time summary')
  const note = '간식은 내가 챙길게!'
  await page.fill('[name="note"]', note)
  await page.click(form + ' [type="submit"]')
  await page.waitForURL(roomPattern)
  const url = page.url()
  await page.click(button('share'))
  assert.equal(await page.evaluate(() => window.lastShare.url), url)
  await page.click('.duo-send summary')
  assert.ok(await page.isVisible('.invite-qr'))
  const guest = await newPage()
  await guest.goto(url)
  await guest.waitForSelector(button('accept'))
  assert.ok((await guest.innerText('blockquote')).includes(note))
  assert.equal(await guest.locator(active).count(), 0)
  assert.equal(await guest.locator(button('close')).count(), 0)
  await capture(guest, 'invite')
  await guest.click(button('accept'))
  await guest.waitForSelector(button('done'))
  assert.equal(await guest.locator('.duo-roles small').first().textContent(), '나')
  await page.reload()
  await page.waitForSelector(button('done'))
  assert.equal(await page.locator('.duo-roles small').last().textContent(), '나')
  await capture(page, 'accepted')
  async function calendar(p, i) {
    const [file] = await Promise.all([p.waitForEvent('download'), p.click(button('calendar'))])
    const event = (await readFile(await file.path(), 'utf8')).replace(/\r\n /g, '')
    assert.ok(event.includes('내가 할 일 · ' + mission.roles[i]))
    assert.ok(event.includes('친구가 할 일 · ' + mission.roles[1 - i]))
    assert.ok(event.includes(note) && event.includes(url))
    const times = [...event.matchAll(/DT(?:START|END):(\d{8}T\d{6}Z)/g)]
    assert.equal(times.length, 2)
    const ms = (item) => Date.parse(item[1].replace(/(....)(..)(..T..)(..)(..Z)/, '$1-$2-$3:$4:$5'))
    assert.equal(ms(times[1]) - ms(times[0]), 90 * 60000)
    await file.delete()
  }
  await calendar(page, 1)
  await calendar(guest, 0)
  await guest.click(button('done'))
  await guest.waitForSelector('.duo-roles .finished')
  assert.equal(await guest.locator(active).count(), left)
  await guest.locator('.duo-town').scrollIntoViewIfNeeded()
  await capture(guest, 'half')
  // Wait for the server state to propagate without manually refreshing the host.
  await page.waitForSelector('.duo-roles .finished')
  await page.click(button('done'))
  await page.waitForSelector(button('png'))
  assert.equal(await page.locator(active).count(), winner.n)
  await page.evaluate(() => { document.querySelector('.duo-buttons').scrollIntoView({ block: 'start' }) })
  await capture(page, 'complete')
  const [png] = await Promise.all([page.waitForEvent('download'), page.click(button('png'))])
  const data = await readFile(await png.path())
  assert.ok(data.length > 12000 && !data.includes(note) && !data.includes(url))
  assert.deepEqual([data.readUInt32BE(16), data.readUInt32BE(20)], [1200,1250])
  await png.saveAs(join(dir, 'postcard.png'))
  await page.goto(site + '/')
  const remembered = page.locator('[data-duo-resume] a').first()
  assert.ok((await remembered.innerText()).includes('완성한 엽서'))
  await remembered.click()
  await page.waitForURL(url)
  await page.click(button('done'))
  await page.waitForSelector('.duo-roles li:not(.finished)')
  assert.equal(await page.locator(active).count(), left)
  page.once('dialog', (d) => d.accept())
  await page.click(button('close'))
  await page.waitForSelector('.duo-empty')
  await page.goto(site + '/')
  assert.equal(await page.locator('[data-duo-resume] a').count(), 0)
  await guest.close()
  console.log(t.week, pairs.length, 'valid pairs, two profiles, reciprocal calendars and', winner.n, 'windows')
}
