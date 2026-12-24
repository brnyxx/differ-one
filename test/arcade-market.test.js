import { test } from 'node:test'
import assert from 'node:assert/strict'
import { randomUUID } from 'node:crypto'
import { DatabaseSync } from 'node:sqlite'
import { arcadePack } from '../arcade-pack.js'
import { openArcade } from '../arcade-store.js'
import { check } from '../rooms.js'
import { createCatalog } from '../match.js'
import { topics } from '../topics.js'
import { grades, randomFor, rarity, sum } from '../public/arcade/data.js'
import {
  attackToWin, blindTable, drawRates, fandomReport, fight, forecast, odds, openPack, opportunities, pokerDeck,
  power, scoreHand, shards,
} from '../public/arcade/market.js'

const week = '2026-12-20'
const next = '2026-12-27'
const models = ['Claude Haiku 5.5', 'GPT-6 Luna', 'Naver AI Tab', 'Gemini 3.5 Flash-Lite', 'Naver AI Briefing', 'Google AI Overviews']
const values = [24, 18, 14, 13, 7, 6, 4, 3, 2, 1, 1, 1, 1]

function fixture(date = week) {
  const questions = {}
  for (const key of ['movie', 'game', 'outing']) {
    for (const [i, slug] of Object.keys(topics[key].questions).slice(0, 6).entries()) {
      const items = values.map((n, j) => {
        const id = key + '-' + (j === 0 ? 'top' : i + '-' + j)
        const by = Array.from({ length: Math.ceil(n / 4) }, (_, k) => [
          models[(i + k + j) % 6], Math.min(4, n - k * 4), 4,
        ])
        return { id, slug: id, name: '후보 ' + id, n, d: 24, by }
      })
      questions[slug] = { slug, text: slug, from: date, items }
    }
  }
  return { questions, week: date }
}
const catalog = createCatalog(fixture())
const data = arcadePack(catalog).data

function setup(t, game) {
  const db = new DatabaseSync(':memory:')
  const arcade = openArcade(db, check)
  const { key } = arcade.issue()
  t.after(() => db.close())
  const act = (action, input = {}, current = catalog, archive) =>
    arcade.play(key, { game, action, requestId: randomUUID(), ...input }, current, archive)
  const stage = (attrs) => db.prepare('UPDATE arcade_players SET body=?')
    .run(JSON.stringify({ ...arcade.read(key), ...attrs }))
  return { act, stage, arcade, read: () => arcade.read(key), key }
}

test('betting picks contain exactly one verified trap, no hidden counts, and a one-use ticket', (t) => {
  const { act } = setup(t, 'toto')
  for (let i = 0; i < 40; i++) {
    const rows = blindTable(data, randomFor(i))
    assert.equal(rows.length, 4)
    assert.equal(new Set(rows.map((s) => s.id)).size, 4)
    const trap = rows.find((s) => !s.n)
    assert.equal(data.signal(trap.id, trap.q), undefined)
    assert.ok(data.signal(trap.id, trap.otherQ))
    assert.equal(rows.filter((s) => s.n >= 14).length, 1)
    assert.equal(rows.filter((s) => s.n <= 2 && s.n > 0).length, 1)
  }
  assert.equal(odds({ n: 1, d: 24 }, true), 24)
  assert.equal(odds({ n: 24, d: 24 }), 1.05)
  const { ticket, rows } = act('inspect')
  assert.ok(rows.every((row) => row.n === undefined && row.by === undefined))
  assert.equal(act('inspect').ticket, ticket)
  const index = rows.findIndex((row) => !data.signal(row.id, row.q))
  assert.throws(() => act('bet', { index, ticket, stake: 201 }))
  const result = act('bet', { index, ticket, stake: 100, n: 1, payout: 2400 })
  assert.equal(result.payout, 0)
  assert.equal(result.pass.nc, 400)
  assert.throws(() => act('bet', { index, ticket, stake: 10 }), { status: 409 })
  assert.ok(act('start').practice, 'a miss still consumes the daily wager')
})

test('only the first reveal per KST day pays NC and practice cannot change a streak', (t) => {
  let now = Date.parse('2026-12-24T23:59:59+09:00')
  t.mock.method(Date, 'now', () => now)
  const { act, read } = setup(t, 'toto')
  const rare = (deal) => deal.rows.findIndex((r) => data.signal(r.id, r.q)?.n <= 2)
  const deal = act('inspect')
  assert.equal(deal.practice, false)
  const input = { requestId: randomUUID(), index: rare(deal), ticket: deal.ticket, stake: 100 }
  const paid = act('bet', input)
  assert.ok(paid.payout >= 1200)
  assert.equal(paid.pass.nc, 400 + paid.payout)
  assert.equal(act('bet', input).replayed, true)
  for (let i = 0; i < 3; i++) {
    const free = act(i ? 'start' : 'inspect')
    assert.ok(free.practice)
    const index = i ? rare(free) : free.rows.findIndex((r) => !data.signal(r.id, r.q))
    const practice = act('bet', { ticket: free.ticket, index, stake: i ? 200 : 0, practice: false })
    assert.ok(practice.practice)
    assert.equal(practice.stake, 0)
    assert.equal(practice.payout, 0)
    assert.equal(practice.award, undefined)
    assert.equal(practice.pass.nc, paid.pass.nc)
    assert.equal(practice.pass.plays, 1)
    assert.deepEqual(practice.pass.market.toto, { day: '2026-12-24', streak: 1 })
  }
  const stale = act('start')
  now += 1000
  assert.throws(() => act('bet', { ticket: stale.ticket, index: 0, stake: 200 }), { status: 409 })
  const tomorrow = act('start')
  assert.equal(tomorrow.practice, false)
  assert.equal(tomorrow.streak, 1)
  const second = act('bet', { ticket: tomorrow.ticket, index: rare(tomorrow), stake: 10 })
  assert.equal(second.bonus, tomorrow.special === second.index)
  assert.equal(read().nc, paid.pass.nc - 10 + second.payout)
  assert.equal(read().market.toto.streak, 2)
  now += 2 * 86400000
  assert.equal(act('start').streak, 0)
})

test('auction bids use separate budgets and cannot repeat a revealed sale', (t) => {
  const { act, read } = setup(t, 'auction')
  assert.equal(act('inspect').ticket, undefined)
  let state = act('start')
  const first = state.ticket
  assert.equal(act('start').ticket, first)
  assert.equal(read().nc, 470)
  assert.equal(state.current.n, undefined)
  assert.throws(() => act('bid', { ticket: first, raise: -10 }))
  state = act('bid', { ticket: first, raise: 30 })
  assert.throws(() => act('bid', { ticket: first, raise: 30 }), { status: 409 })
  while (!state.done) state = act('bid', { ticket: state.ticket, raise: 0 })
  assert.equal(state.sales.length, 5)
  assert.ok(state.sales.some(({ lot }) => lot.n === 0))
  assert.ok(state.sales.some(({ lot }) => lot.n > 0 && lot.n <= 3))
  for (const [i, remaining] of state.budgets.entries()) {
    const sales = state.sales.filter((s) => s.buyer === i)
    assert.equal(remaining, 300 - sum(sales, (s) => s.price))
    assert.ok(remaining >= 0)
    assert.equal(state.scores[i], sum(sales, (s) => s.lot.n ? 25 - s.lot.n : 0))
  }
  assert.equal(read().nc, 470 + (state.won ? 120 : 0))
})

test('hold credits for only the next measured question and settle each position once', (t) => {
  const { act, arcade, read } = setup(t, 'futures')
  const s = data.rows.find((s) => s.n === 2)
  const input = { id: s.id, q: s.q, side: 'breakout', stake: 100 }
  assert.throws(() => act('predict', { ...input, stake: 0 }))
  assert.throws(() => act('predict', { ...input, side: '__proto__' }))
  assert.equal(act('predict', input).position.due, next)
  assert.throws(() => act('predict', input), { status: 409 })
  assert.equal(read().nc, 400)
  arcade.settle(catalog)
  assert.equal(read().nc, 400)
  const changed = fixture(next)
  const item = changed.questions[s.q].items.find((e) => e.slug === s.slug)
  item.n++
  item.by.push([models[0], 1, 4])
  const after = createCatalog(changed)
  arcade.settle(after)
  arcade.settle(after)
  assert.equal(read().nc, 800)
  assert.deepEqual(read().market.settlement,
    { week: next, count: 1, won: 1, voided: 0, stake: 100, payout: 400, unread: true })
  const { positions, history, fresh } = act('inspect', {}, after, (date) => date === week ? catalog : null)
  assert.ok(fresh)
  assert.equal(read().market.settlement.unread, false)
  assert.equal(act('inspect', {}, after).fresh, false)
  assert.equal(positions[0].status, 'won')
  assert.equal(history.week, week)
  assert.equal(history.due, next)
  assert.equal(forecast({ n: 2, side: 'long', stake: 100 }, { n: 4 }).payout, 180)
  assert.equal(forecast({ n: 2, side: 'short', stake: 100 }, { n: 0 }).payout, 180)
  assert.equal(forecast({ n: 2, side: 'long', stake: 100 }, { n: 2 }).payout, 0)
})

test('missing questions void a trade, absent candidates count as zero and unfinished fees return', (t) => {
  const { act, arcade, read, key } = setup(t, 'futures')
  const a = data.rows.find((s) => s.n === 1)
  const b = data.rows.find((s) => s.n === 1 && s.q !== a.q)
  for (const { id, q } of [a, b]) act('predict', { id, q, side: 'short', stake: 100 })
  arcade.play(key, { game: 'poker', action: 'start', requestId: randomUUID() }, catalog)
  assert.equal(read().nc, 280)
  const snapshot = fixture(next)
  delete snapshot.questions[a.q]
  const question = snapshot.questions[b.q]
  question.items = question.items.filter((e) => e.slug !== b.slug)
  const after = createCatalog(snapshot)
  arcade.settle(after)
  const { positions } = act('inspect', {}, after)
  assert.equal(positions[0].next.n, 0)
  assert.equal(positions[1].status, 'void')
  assert.equal(read().nc, 280 + 155 + 100 + 20)
  assert.deepEqual(read().market.settlement,
    { week: next, count: 2, won: 1, voided: 1, stake: 200, payout: 255, unread: false })
})

test('equal mentions lose directional predictions and an unmeasured week refunds the deposit', (t) => {
  const { act, arcade, read } = setup(t, 'futures')
  const { q, id } = data.rows.find((s) => s.n === 2)
  const input = { id, q, side: 'long', stake: 20 }
  act('predict', input)
  const after = createCatalog(fixture(next))
  arcade.settle(after)
  assert.equal(read().nc, 480)
  assert.equal(read().market.settlement.unread, true)
  const tied = act('inspect', {}, after).positions[0]
  assert.equal(tied.n, tied.next.n)
  assert.equal(tied.status, 'lost')
  assert.throws(() => act('predict', { ...input, week }, after), { status: 409 })
  act('predict', input, after)
  assert.equal(read().nc, 460)
  const later = createCatalog(fixture('2027-01-10'))
  arcade.settle(later)
  assert.equal(act('inspect', {}, later).positions[0].status, 'void')
  assert.equal(read().nc, 480)
})

test('late settlement reads the due archive and voids a changed response count', (t) => {
  const { act, arcade, read } = setup(t, 'futures')
  const a = data.rows.find((s) => s.n === 2)
  const b = data.rows.find((s) => s.n === 2 && s.q !== a.q)
  for (const { id, q } of [a, b]) act('predict', { id, q, side: 'short', stake: 100 })
  const due = fixture(next)
  due.questions[a.q].items = due.questions[a.q].items.filter((item) => item.slug !== a.slug)
  due.questions[b.q].items.find((item) => item.slug === b.slug).d = 23
  const snapshot = createCatalog(due)
  const later = createCatalog(fixture('2027-01-03'))
  const archive = (date) => date === next ? snapshot : null
  arcade.settle(later, archive)
  const { positions } = act('inspect', {}, later, archive)
  assert.equal(positions[1].next.n, 0)
  assert.equal(positions[0].status, 'void')
  assert.equal(read().nc, 300 + 180 + 100)
})

test('portfolio verifies five different measured opportunities and rewards publication once', (t) => {
  const { act } = setup(t, 'arbitrage')
  const { gap, solo } = opportunities(data)
  assert.ok(gap.length && gap.every((s) => s.gap > 0 && s.gap <= 1))
  const picks = solo.slice(0, 5).map(({ q, id }) => ({ q, id, kind: 'solo' }))
  assert.throws(() => act('publish', { picks: [picks[0], ...picks.slice(0, 4)] }))
  assert.throws(() => act('publish', { picks: [null, ...picks.slice(1)] }))
  assert.equal(act('publish', { picks }).pass.nc, 540)
  assert.equal(act('publish', { picks }).pass.nc, 540)
})

test('weighted pack simulation follows the actual card pool, excluding N from boosters', () => {
  const single = data.rows.find((s) => s.n === 1)
  assert.equal(rarity([single, { ...single, q: 'other' }]), 'UR')
  assert.equal(rarity([single, data.rows.find((s) => s.n === 2)]), 'SR')
  for (const red of [false, true]) {
    const rng = randomFor('simulation-' + red)
    const draw = Array.from({ length: 1200 }, () => openPack(data.cards, red, rng)).flat()
    const rates = drawRates(data.cards, red)
    assert.equal(draw.length, 6000)
    assert.ok(Math.abs(sum(rates, (entry) => entry.pct) - 100) < 0.0001)
    for (const { grade, pct } of rates) {
      const actual = draw.filter((c) => c.grade === grade).length / draw.length * 100
      assert.ok(Math.abs(pct - actual) < 2.5, grade + ' frequency')
    }
    if (red) assert.ok(draw.every((c) => c.grade !== 'N'))
  }
  assert.equal(drawRates(data.cards, false).length, grades.length)
})

test('daily packs, paid packs, free boosters, duplicate shards and a guaranteed new UR are atomic', (t) => {
  const { act, stage, read } = setup(t, 'gacha')
  const requestId = randomUUID()
  const first = act('open', { kind: 'normal', requestId })
  const repeated = act('open', { kind: 'normal', requestId })
  assert.equal(repeated.replayed, true)
  assert.deepEqual(first.pulls, repeated.pulls)
  assert.equal(read().market.daily.opened, 1)
  assert.equal(act('open', { kind: 'normal' }).cost, 0)
  assert.equal(act('open', { kind: 'normal' }).cost, 0)
  assert.throws(() => act('open', { kind: 'normal', expectedCost: 0 }), { status: 409 })
  assert.equal(read().nc, 500)
  assert.equal(act('open', { kind: 'normal', expectedCost: 50 }).cost, 50)
  assert.equal(read().market.openings, 4)
  assert.throws(() => act('open', { kind: 'normal', expectedCost: 50, openings: 3 }), { status: 409 })
  stage({ boosters: 1 })
  assert.equal(act('open', { kind: 'red' }).cost, 0)
  assert.equal(act('open', { kind: 'red' }).cost, 200)
  assert.equal(read().nc, 250)
  const all = data.cards.map((c) => c.id)
  stage({ cards: all, shards: 0 })
  const dust = act('open', { kind: 'normal' })
  assert.equal(dust.pass.shards, sum(dust.pulls, (p) => shards[data.byId.get(p.id).grade]))
  assert.equal(dust.pass.cards.length, all.length)
  const target = data.cards.find((c) => c.grade === 'UR')
  stage({ shards: 100, cards: all.filter((id) => id !== target.id) })
  const redeemed = act('open', { kind: 'redeem', topic: target.topic })
  assert.equal(redeemed.pulls[0].id, target.id)
  assert.equal(redeemed.pass.shards, 0)
  assert.throws(() => act('open', { kind: 'redeem', topic: target.topic }))
})

test('battle uses the weakest signal, AI advantage and a fresh hand only on the next floor', (t) => {
  const { act, read } = setup(t, 'battle')
  assert.deepEqual(power({ min: 1, signals: [{}, {}] }), { attack: 24, hp: 14 })
  const duel = fight({ min: 1, signals: [{}], ai: models[0] }, { min: 1, signals: [{}], ai: models[1] })
  assert.equal(duel.fighters[0].attack, 31)
  assert.equal(duel.won, true)
  const heavy = { min: 1, signals: [{}, {}, {}], ai: models[0] }
  const light = { min: 1, signals: [{}], ai: models[0] }
  assert.equal(fight(heavy, light).tied, true)
  assert.equal(fight(heavy, light).won, false)
  assert.equal(fight(light, heavy).won, true)
  assert.equal(fight(heavy, heavy).won, true)
  for (const first of data.cards.slice(0, 24)) {
    for (const second of data.cards.slice(-24)) {
      const { won, fighters } = fight(first, second)
      assert.equal(fighters[0].attack >= attackToWin(fighters), won)
    }
  }
  let run = act('inspect')
  const { rentals, ticket } = run
  assert.equal(new Set(rentals).size, 5)
  assert.throws(() => act('start', { ticket, cards: Array(5).fill(rentals[0]) }))
  assert.throws(() => act('start', { ticket, cards: [...rentals.slice(0, 4), 'unknown'] }))
  run = act('start', { ticket, cards: rentals })
  run = act('duel', { ticket: run.ticket, id: rentals[0] })
  assert.throws(() => act('duel', { ticket: run.ticket, id: rentals[0] }))
  while (!run.done) {
    const id = rentals.find((id) => !run.fights.some((f) => f.floor === run.floor && f.id === id))
    run = act('duel', { ticket: run.ticket, id })
  }
  assert.ok(run.fights.length >= 2 && run.fights.length <= 9)
  assert.equal(read().nc, 500 + run.total)
})

test('52-card deal and eight statistics hands have a deterministic best rank', () => {
  const deck = pokerDeck(data, randomFor('deal'))
  assert.equal(new Set(deck.map((c) => c.id)).size, 52)
  assert.equal(deck.filter((s) => s.n >= 14).length, 10)
  const score = (...ns) => scoreHand(ns.map((n, i) => ({ n, by: [['AI' + i]], topic: 't' + i })))
  assert.equal(score(10, 11).multiplier, 1)
  assert.equal(score(1, 1).score, 156)
  assert.equal(score(1, 1, 2, 2).multiplier, 3)
  assert.equal(score(2, 2, 2).multiplier, 4)
  assert.equal(score(1, 2, 3, 4, 5).multiplier, 6)
  assert.equal(scoreHand(deck.slice(0, 5).map((s) => ({ ...s, topic: 'movie', n: 6 }))).multiplier, 7)
  assert.equal(score(14, 15, 1, 2, 3).multiplier, 10)
  assert.equal(score(1, 1, 1, 1, 1).score, 14880)
})

test('poker blocks fourth discard and forged scores while recording real weekly chips', (t) => {
  const { act, read, arcade, key } = setup(t, 'poker')
  let run = act('start')
  assert.equal(run.hand.length, 8)
  assert.equal(run.deck, undefined)
  assert.equal(read().nc, 480)
  assert.throws(() => act('submit', { ticket: run.ticket, indices: [2, 2] }))
  for (let i = 0; i < 3; i++) run = act('discard', { ticket: run.ticket, indices: [2] })
  assert.throws(() => act('discard', { ticket: run.ticket, indices: [2] }))
  while (!run.done) {
    const score = scoreHand(run.hand.slice(0, 5)).score
    const prior = run.total
    run = act('submit', { ticket: run.ticket, indices: [0, 1, 2, 3, 4], score: 999999 })
    assert.equal(run.total, prior + score)
  }
  assert.equal(arcade.board(week, 'poker', key)[0].score, run.total)
  assert.equal(arcade.board(next, 'poker', key).length, 0)
})

test('fandom totals include all questions and unknown names are never treated as a measured zero', (t) => {
  const { act } = setup(t, 'fandom')
  const popular = data.cards.find((c) => c.signals.length === 6)
  const report = fandomReport(data, popular)
  assert.equal(report.ignored, 0)
  assert.deepEqual(report.leaders.map((ai) => ai.name), models)
  assert.equal(sum(report.totals, (ai) => ai.total), popular.total)
  const obscure = data.cards.find((c) => c.max === 1)
  const rare = fandomReport(data, obscure)
  assert.equal(rare.guardian, obscure.ai)
  assert.equal(rare.leaders.length, 1)
  assert.equal(rare.rank, 1)
  assert.equal(rare.percentile, Math.ceil(100 * rare.tied / rare.size))
  assert.ok(rare.percentile > 1)
  assert.throws(() => act('issue', { id: 'wrong' }))
  assert.equal(act('issue', { id: popular.id }).pass.nc, 540)
  assert.equal(act('issue', { query: '아무도 못 찾은 작품' }).pass.nc, 540)
})
