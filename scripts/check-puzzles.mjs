import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { indexPack, initialsOf } from '../public/arcade/data.js'
import { alchemyDeals, bridgeDeals, cases } from '../public/arcade/puzzles.js'

// Reuse the journey's one browser and fresh pass. Read public deals to pick
// reproducible answers, then play exclusively through the visible controls.
export async function checkPuzzles({ page, site, capture }) {
  const wire = await page.request.get(site + '/api/arcade/pack')
  assert.ok(wire.ok())
  const data = indexPack(await wire.json())
  const root = page.locator('#game-play')
  const ready = () => page.locator('#game-play[aria-busy]').waitFor({ state: 'detached' })
  const pass = () => page.evaluate(() => JSON.parse(localStorage.getItem('theone:pass:1')))
  const button = (name, i) => root.locator(`[data-play="${name}"]${i === undefined ? '' : `[data-i="${i}"]`}`).first()
  const click = async (name, i) => {
    await button(name, i).click()
    await ready()
  }
  const response = (action) => page.waitForResponse((res) => {
    if (!res.url().endsWith('/api/arcade/play') || res.request().method() !== 'POST') return false
    return res.request().postDataJSON().action === action
  })
  const read = async (pending) => {
    const res = await pending
    const body = await res.json()
    assert.equal(res.status(), 200, body.error)
    assert.equal((await pass()).nc, body.pass.nc)
    return body
  }
  const go = async (slug, name, waitForStart = false) => {
    const pending = waitForStart && response('start')
    await page.goto(site + '/arcade/' + slug)
    await button(name).waitFor()
    return pending && read(pending)
  }
  const move = async (name, action = name, i) => {
    const pending = response(action)
    await click(name, i)
    return read(pending)
  }
  const photo = async (name) => {
    await root.evaluate((el) => el.scrollIntoView({ block: 'start' }))
    await capture(page, name)
  }
  const done = async (slug, png = false) => {
    const save = page.locator('#game-end [data-export]')
    await save.waitFor()
    assert.ok((await pass()).stamps.includes(slug), slug)
    assert.ok(await root.locator('a[href*="genrank.com/ko-kr/q/"]').count(), slug)
    assert.ok(await root.locator('a[href*="genrank.com/ko-kr/e/"]').count(), slug)
    if (!png) return
    const pending = page.waitForEvent('download')
    await save.click()
    const download = await pending
    const bytes = await readFile(await download.path())
    assert.match(download.suggestedFilename(), new RegExp(slug + '\\.png$'))
    assert.equal(bytes.subarray(0, 8).toString('hex'), '89504e470d0a1a0a')
    assert.equal(bytes.readUInt32BE(16), 1080)
    assert.equal(bytes.readUInt32BE(20), 1350)
    await ready()
  }

  await go('universe', 'depart')
  assert.equal(await root.locator('[data-play=depart]').count(), data.models.length)
  assert.equal((await move('depart', 'choose', 0)).award.nc, 50)
  assert.match(await root.innerText(), /이 AI만 해당 답을 고른 횟수/)
  await done('universe')

  await go('fingerprint', 'add')
  await root.locator('input[type=search]').fill(initialsOf(data.cards.find((c) => /^[가-힣]{3}$/.test(c.name))))
  for (let i = 0; i < 3; i++) await click('add')
  const print = await move('imprint')
  assert.ok(print.count > 0)
  assert.match(await root.innerText(), /같은 조합 .+개 패스/)
  await photo('fingerprint')
  await done('fingerprint', true)

  await go('bingo', 'mark')
  assert.equal(await root.locator('[data-play=mark]').count(), 25)
  await click('topic', 2)
  for (const i of [0, 1, 2, 3, 4, 7, 12]) await click('mark', i)
  await photo('bingo')
  assert.equal((await move('stamp')).lines, 1)
  await done('bingo', true)

  let shot = await go('sniper', 'shoot', true)
  await photo('sniper')
  for (let i = 0; i < 3; i++) {
    const { q, targets, goal } = shot.round
    assert.equal(targets.length, 6)
    const correct = targets.findIndex((s) => data.signal(s.id, q)?.n === goal)
    assert.ok(correct >= 0)
    await click('scan')
    assert.equal(await root.locator('.pz-detected').count(), 2)
    if ((await button('scan').innerText()).includes('AI 수')) {
      await click('scan')
      assert.match(await button('shoot', correct).innerText(), /AI [12]곳/)
    }
    shot = await move('shoot', 'shoot', correct)
    assert.ok(shot.history[i].points >= 90)
    if (!i) await photo('sniper-hit')
    await click('next')
  }
  assert.equal(shot.award.nc, Math.round(shot.score * 0.6))
  await photo('sniper-record')
  await done('sniper', true)
  assert.equal((await move('practice', 'start')).daily, false)

  let duel = await go('updown', 'up', true)
  for (let i = 0; i < 2; i++) {
    const right = data.byQuestion.get(duel.right.q).find((s) => s.name === duel.right.name)
    const direction = (duel.left.n < right.n) !== Boolean(i) ? 'up' : 'down'
    duel = await move(direction, 'guess')
  }
  assert.equal(duel.wins, 1)
  assert.equal(duel.done, true)
  await done('updown')

  const files = cases(data, (await go('profiler', 'accuse', true)).ticket)
  await click('investigate')
  assert.ok(await button('accuse', data.models.indexOf(files[0].by[0][0])).isEnabled())
  for (const row of files) {
    await click('accuse', data.models.indexOf(row.by[0][0]))
    await click('next')
  }
  assert.match(await root.innerText(), /5\/5건 검거/)
  await done('profiler')

  await go('chosung', 'easy')
  const first = await move('easy', 'start')
  const index = first.options.findIndex((name) => initialsOf({ name }) === first.hint)
  assert.ok(index >= 0)
  const decoded = await move('answer', 'answer', index)
  assert.ok(decoded.points >= 100)
  const skipped = await move('skip', 'answer')
  assert.ok(skipped.remaining <= decoded.remaining - 3000)
  assert.equal((await move('stop')).hits, 1)
  await done('chosung')

  await go('mines', 'paid')
  const balance = (await pass()).nc
  const bought = await move('paid', 'start')
  assert.equal(bought.pass.nc, balance - 20)
  await page.reload()
  const firstTile = await move('open', 'open', 0)
  if (!firstTile.done) await move('cashout')
  await done('mines')

  const bridges = bridgeDeals(data, (await go('bridge', 'connect', true)).ticket)
  for (const [i, bridge] of bridges.entries()) {
    if (!i) await click('hint')
    await click('connect', bridge.options.findIndex((s) => s.id === bridge.answer.id))
    if (!i) await photo('bridge')
    await click('next')
  }
  assert.match(await root.innerText(), /5개 연결 · 490점/)
  await done('bridge')

  const recipes = alchemyDeals(data, (await go('alchemy', 'place', true)).ticket)
  for (const [i, recipe] of recipes.entries()) {
    await click('place', recipe.options.indexOf(recipe.a))
    await click('place', recipe.options.indexOf(recipe.b))
    if (!i) await photo('alchemy')
    await click('seal')
    await click('next')
  }
  assert.match(await root.innerText(), /5\/5회 연성 성공/)
  await done('alchemy')

  await go('roulette', 'spin')
  const day = await move('spin')
  assert.equal(day.cost, 0)
  const swapped = await move('swap', 'swap', 0)
  assert.equal(swapped.cost, 0)
  assert.notEqual(swapped.stops[0].id, day.stops[0].id)
  assert.deepEqual(swapped.stops.slice(1), day.stops.slice(1))
  await click('lock', 1)
  const again = await move('spin')
  assert.equal(again.cost, 15)
  assert.equal(again.stops[1].id, day.stops[1].id)
  assert.equal((await move('complete')).award.nc, 30)
  await photo('roulette')
  await done('roulette')
}
