import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { scoreHand } from '../public/arcade/market.js'

function bestSubmission(hand) {
  let best = { score: -1, indices: [] }
  for (let mask = 0; mask < 256; mask++) {
    const indices = hand.map((_, i) => i).filter((i) => mask & (1 << i))
    if (indices.length < 2 || indices.length > 5) continue
    const { score } = scoreHand(indices.map((i) => hand[i]))
    if (score > best.score) best = { score, indices }
  }
  return best
}

// Uses the supplied page and a single pass. Every mutation goes through the
// page's normal click handler, including the vote, deposit and discard steps.
export async function checkMarket({ page, site, capture }) {
  const root = page.locator('#game-play')
  const exportCard = page.locator('#game-end [data-export]')
  const pass = () => page.evaluate(() => JSON.parse(localStorage.getItem('theone:pass:1')))
  const go = async (slug, ready) => {
    await page.goto(site + '/arcade/' + slug)
    await root.locator(ready).first().waitFor()
  }
  const click = async (selector) => {
    await root.locator(selector).first().click()
    await page.locator('#game-play[aria-busy]').waitFor({ state: 'detached' })
  }
  const play = async (move, name, value) => {
    const post = page.waitForResponse((res) => {
      if (!res.url().endsWith('/api/arcade/play') || res.request().method() !== 'POST') return false
      return res.request().postDataJSON().action === name
    })
    await click(`[data-${move}="${name}"]${value === undefined ? '' : `[data-value="${value}"]`}`)
    const response = await post
    const result = await response.json()
    assert.equal(response.status(), 200, name + ' ' + (result.error || ''))
    assert.equal((await pass()).nc, result.pass.nc, 'wallet after ' + name)
    return result
  }
  const move = (name, value) => play('move', name, value)
  const tcg = (name, value) => play('tcg', name, value)
  const photo = async (name) => {
    await root.evaluate((el) => el.scrollIntoView({ block: 'start' }))
    await capture(page, name)
  }
  const verifyPng = async (slug) => {
    const pending = page.waitForEvent('download')
    await exportCard.click()
    const download = await pending
    const bytes = await readFile(await download.path())
    assert.match(download.suggestedFilename(), new RegExp(slug + '\\.png$'))
    assert.equal(bytes.subarray(0, 8).toString('hex'), '89504e470d0a1a0a')
    assert.equal(bytes.readUInt32BE(16), 1080)
    assert.equal(bytes.readUInt32BE(20), 1350)
  }

  await go('toto', '[data-move=pick]')
  assert.equal(await root.locator('[data-move=pick]').count(), 4)
  const initial = (await pass()).nc
  await click('[data-move=pick]')
  const bet = await move('bet')
  assert.equal(bet.pass.nc, initial - 10 + bet.payout + bet.award.bonus)
  assert.equal(bet.rows.filter((r) => !r.n).length, 1)
  await photo('toto-reveal')
  await click('[data-move=again]')
  assert.equal(await root.locator('[data-move=stake]').count(), 0)
  await click('[data-move=pick]')
  const practice = await move('bet')
  assert.equal(practice.practice, true)
  assert.equal(practice.pass.nc, bet.pass.nc)
  assert.match(await root.innerText(), /NC 변화 없음/)

  await go('auction', '[data-move=start]')
  let auction = await move('start')
  assert.equal(auction.pass.nc, bet.pass.nc - 30)
  auction = await move('bid', 10)
  await page.reload()
  await root.locator('[data-move=bid]').first().waitFor()
  await photo('auction-live')
  for (let i = 0; i < 5 && !auction.done; i++) auction = await move('bid', 0)
  assert.equal(auction.sales.length, 5)
  assert.ok(auction.budgets.every((v) => v >= 0))
  assert.equal(auction.pass.nc, bet.pass.nc - 30 + auction.award.nc + auction.award.bonus)

  await go('futures', '[data-move=side]')
  await click('[data-value=practice]')
  await click('[data-value=short]')
  await click('[data-move=simulate]')
  await root.locator('[data-move=newPractice]').waitFor()
  assert.equal((await pass()).nc, auction.pass.nc)
  await click('[data-value=live]')
  await click('[data-move=asset]')
  await click('[data-value=short]')
  const forecast = await move('predict')
  assert.equal(forecast.position.status, 'open')
  assert.equal(forecast.pass.nc, auction.pass.nc - 20 + forecast.award.bonus)
  await photo('prediction-ticket')

  await go('arbitrage', '[data-move=add]')
  await click('[data-value=gap]')
  for (let i = 0; i < 5; i++) {
    if (!await root.locator('[data-move=add]').count()) await click('[data-move=next]')
    await click('[data-move=add]')
  }
  const portfolio = await move('publish')
  assert.equal(new Set(portfolio.picks.map((s) => s.id)).size, 5)
  assert.equal(portfolio.pass.nc, forecast.pass.nc + portfolio.award.nc + portfolio.award.bonus)
  assert.equal(await root.locator('.mx-list-row').count(), 5)
  await photo('arbitrage-five')

  await go('gacha', '[data-tcg=open]')
  await photo('gacha-packs')
  const pack = await tcg('open', 'normal')
  assert.equal(pack.free, true)
  assert.equal(pack.pass.nc, portfolio.pass.nc + pack.award.bonus)
  assert.equal(await root.locator('.tcg-card').count(), 5)
  await click('[data-tcg=card]')
  await photo('gacha-opened')
  await verifyPng('gacha')
  await click('[data-tcg=tab][data-value=pack]')
  const booster = await tcg('open', 'red')
  assert.equal(await root.locator('.tcg-N').count(), 0)
  assert.equal(booster.pass.nc, pack.pass.nc - booster.cost)
  await go('gacha?dex=1', '.tcg-progress')
  assert.equal(await root.locator('.tcg-card').count(), booster.pass.cards.length)
  await photo('gacha-dex')

  await go('battle', '[data-tcg=start]')
  let battle = await tcg('start')
  assert.equal(battle.cards.length, 5)
  await photo('battle-turn')
  let bonus = 0
  for (let i = 0; i < 9 && !battle.done; i++) {
    battle = await tcg('duel')
    bonus += battle.award?.bonus || 0
  }
  assert.ok(battle.done)
  assert.equal(battle.pass.nc, booster.pass.nc + battle.total + bonus)
  await photo('battle-result')

  await go('poker', '[data-tcg=start]')
  let poker = await tcg('start')
  assert.equal(poker.pass.nc, battle.pass.nc - 20)
  assert.equal(poker.hand.length, 8)
  await click('[data-tcg=select]')
  poker = await tcg('discard')
  assert.equal(poker.discards, 2)
  for (let i = 0; i < 3 && !poker.done; i++) {
    const { score, indices } = bestSubmission(poker.hand)
    for (const index of indices) await click(`[data-tcg=select][data-value="${index}"]`)
    if (!i) await photo('poker-deal')
    poker = await tcg('submit')
    assert.equal(poker.records.at(-1).score, score)
  }
  assert.ok(poker.done)
  await root.locator('[data-tcg-board] h3').waitFor()
  await photo('poker-result')

  await go('fandom', '[data-tcg=issue]')
  const report = await tcg('issue')
  assert.ok(report.id)
  assert.equal(await root.locator('.tcg-ais meter').count(), 6)
  await photo('fandom-ai')
  await verifyPng('fandom')
  await click('[data-tcg=search]')
  await root.locator('input[type=search]').fill('목록밖의작품917038')
  await click('[data-tcg=unknown]')
  assert.equal((await pass()).nc, report.pass.nc)
  assert.match(await root.innerText(), /측정 목록 밖/)
}
