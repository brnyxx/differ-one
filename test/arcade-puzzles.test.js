import { test } from 'node:test'
import assert from 'node:assert/strict'
import { DatabaseSync } from 'node:sqlite'
import { randomUUID } from 'node:crypto'
import { openArcade } from '../arcade-store.js'
import { check } from '../rooms.js'
import { readIndex } from '../sync.js'
import { createCatalog } from '../match.js'
import { arcadePack } from '../arcade-pack.js'
import { cleanName, initialsOf, obsessed, randomFor, solo, sum } from '../public/arcade/data.js'
import {
  alchemyDeals, alchemyPool, bingoBoard, bingoScore, bridgeDeals, bridgePool,
  cases, chosungDeal, chosungPool, connects, decodeAnswer, difference, evidence, mineDeal,
  minePool, multipliers, probability, shotPoints, sniperDeals, sniperPool, tripPool, universes,
  updownCard, updownCorrect,
} from '../public/arcade/puzzles.js'

const catalog = createCatalog(await readIndex())
const { data } = arcadePack(catalog)
const { week } = data

function setup(t, game) {
  const db = new DatabaseSync(':memory:')
  t.after(() => db.close())
  const arcade = openArcade(db, check)
  const issue = () => arcade.issue().key
  const key = issue()
  const play = (action, args = {}, user = key) =>
    arcade.play(user, { game, action, week, requestId: randomUUID(), ...args }, catalog)
  const read = () => arcade.read(key)
  const board = () => arcade.board(week, game, key)
  const stored = () => JSON.parse(db.prepare('SELECT body FROM solo_runs WHERE game=?').get(game).body)
  return { play, issue, read, board, stored, db }
}

test('each universe is built from the selected AI’s strongest isolated signals in four topics', (t) => {
  const { play } = setup(t, 'universe')
  const rows = universes(data)
  assert.equal(rows.length, data.models.length)
  for (const { model, stops, exclusive, isolation } of rows) {
    assert.equal(new Set(stops.map((s) => s.topic)).size, 4)
    assert.ok(isolation >= 0 && isolation <= 100)
    assert.equal(exclusive, sum(stops.filter(solo), (s) => s.by[0][1]))
    for (const s of stops) {
      assert.ok(s.by.some(([name]) => name === model))
      const alone = data.rows.filter((r) => r.topic === s.topic && solo(r) && r.by[0][0] === model)
      if (alone.length) {
        assert.ok(solo(s))
        assert.equal(s.n, Math.max(...alone.map((r) => r.n)))
      }
    }
  }
  assert.throws(() => play('choose', { index: rows.length }))
  assert.equal(play('choose', { index: 0, reward: 2000 }).award.nc, 50)
})

test('fingerprints count one anonymous signature per pass across orderings and weeks', (t) => {
  const { play, issue, db } = setup(t, 'fingerprint')
  const cards = data.cards.slice(0, 3)
  const ids = cards.map((c) => c.id)
  assert.throws(() => play('imprint', { ids: [...ids, ids[0]] }))
  assert.throws(() => play('imprint', { ids: [ids[1], ids[1], ids[2]] }))
  assert.throws(() => play('imprint', { ids: ['unknown', ids[1], ids[2]] }))
  const original = play('imprint', { ids })
  assert.equal(original.award.nc, 60)
  assert.equal(original.probability, probability(cards.map((c) => c.low)))
  assert.equal(original.count, 1)
  assert.match(original.hash, /^[a-f0-9]{64}$/)
  const repeated = play('imprint', { ids: ids.toReversed() })
  assert.equal(repeated.award, undefined)
  assert.equal(repeated.hash, original.hash)
  db.prepare('UPDATE fingerprints SET week=?').run('2020-01-05')
  const second = play('imprint', { ids: ids.toReversed() }, issue())
  assert.equal(second.count, 2)
  assert.equal(play('poll', { hash: original.hash }).count, 2)
  const rows = db.prepare('SELECT * FROM fingerprints').all()
  assert.equal(rows.length, 1)
  assert.ok(ids.every((id) => !JSON.stringify(rows).includes(id)))
})

test('daily fingerprint invitations disclose a selection only after a valid submission and expire at midnight KST', (t) => {
  const { play, issue, db } = setup(t, 'fingerprint')
  let now = Date.parse('2026-12-24T23:59:59+09:00')
  t.mock.method(Date, 'now', () => now)
  const { deck, day } = play('table')
  assert.equal(new Set(deck.map((id) => data.byId.get(id).raw)).size, 12)
  assert.equal(new Set(deck.map((id) => data.byId.get(id).topic)).size, 4)
  const ids = deck.slice(0, 3)
  const opts = { day, mode: 'today' }
  const host = play('imprint', { ...opts, ids })
  const { invite } = host
  assert.match(invite, /^[\w-]{16}$/)
  assert.equal(host.award.nc, 60)
  assert.equal(host.friend, undefined)
  const record = JSON.parse(db.prepare("SELECT body FROM solo_runs WHERE player=?").get('invite:' + invite).body)
  assert.deepEqual(Object.keys(record).sort(), ['board', 'day', 'picks', 'week'])
  assert.deepEqual(record.picks, [0, 1, 2])
  const guest = issue()
  const seen = play('table', { invite }, guest)
  assert.ok(seen.invited)
  assert.equal(seen.friend, undefined)
  assert.deepEqual(seen.deck, deck)
  const fake = data.cards.find((c) => !deck.includes(c.id)).id
  assert.throws(() => play('imprint', { ...opts, invite, ids: [ids[0], ids[1], fake] }, guest))
  const other = play('imprint', { ...opts, invite, ids: deck.slice(2, 5) }, guest)
  assert.deepEqual(other.friend, ids)
  assert.equal(other.award.nc, 60)
  assert.equal(play('imprint', { ...opts, invite, ids: deck.slice(3, 6) }, guest).award, undefined)
  now += 1000
  const tomorrow = play('table', { invite })
  assert.equal(tomorrow.invited, false)
  assert.notDeepEqual(tomorrow.deck, deck)
  assert.throws(() => play('imprint', { ...opts, ids, invite }, guest), { status: 409 })
})

test('weekly bingo has 25 distinct candidates, a 1/24 center and server-calculated incremental awards', (t) => {
  const { play } = setup(t, 'bingo')
  for (const topic of ['all', 'outing', 'movie', 'game']) {
    const board = bingoBoard(data, topic)
    assert.deepEqual(board, bingoBoard(data, topic))
    assert.equal(new Set(board.map((s) => s.id)).size, 25)
    assert.equal(board[12].n, 1)
    assert.equal(board.filter((s) => s.n >= 14).length, 6)
    assert.equal(board.filter((s) => s.n >= 4 && s.n <= 13).length, 9)
    assert.equal(board.filter((s) => s.n >= 2 && s.n <= 3).length, 6)
    assert.equal(board.filter((s) => s.n === 1).length, 4)
    const all = bingoScore(board, board.map((s, i) => i))
    assert.equal(all.xp, sum(board, (s) => 25 - s.n))
    assert.equal(all.lines, 12)
    assert.equal(all.reward, 200)
    assert.equal(all.suggestion, undefined)
    const close = bingoScore(board, [0, 1, 2, 3, 12])
    assert.deepEqual(close.near, [4])
    assert.equal(close.lines, 0)
    assert.equal(board[close.rarest].n, 1)
    assert.ok(![0, 1, 2, 3, 12].includes(close.suggestion))
  }
  const checks = [0, 6, 12, 18, 24]
  assert.throws(() => play('stamp', { topic: 'trip', checks }))
  for (const invalid of [[], [25], [2, 2]]) assert.throws(() => play('stamp', { topic: 'all', checks: invalid }))
  assert.equal(play('stamp', { topic: 'all', checks }).earned, 90)
  assert.equal(play('stamp', { topic: 'all', checks }).earned, 0)
  assert.equal(play('stamp', { topic: 'all', checks: [...checks, 1, 2, 3, 4] }).earned, 20)
})

test('every eligible sniper question has valid traps with a real alternative provenance', () => {
  assert.ok(sniperPool(data).length >= 3)
  for (const { q, traps, hot, rare, mid } of sniperPool(data)) {
    assert.ok(hot.every((s) => s.n >= 18))
    assert.ok(mid.length >= 2 && mid.every((s) => s.n >= 4 && s.n <= 11))
    assert.ok(rare.every((s) => s.n >= 1 && s.n <= 2))
    for (const target of rare) {
      const distinct = mid.filter((s) => s.by.length !== target.by.length ||
        data.byId.get(s.id).signals.length !== data.byId.get(target.id).signals.length)
      assert.ok(distinct.length >= 2)
    }
    assert.ok(traps.every((s) => s.topic === hot[0].topic && data.signal(s.id, s.q) && !data.signal(s.id, q)))
  }
  for (const seed of [1, 17, 72, 103, 924]) {
    const rounds = sniperDeals(data, seed)
    assert.equal(new Set(rounds.map((r) => r.q)).size, 3)
    for (const { q, options } of rounds) {
      assert.equal(new Set(options.map((s) => s.id)).size, 6)
      assert.equal(options.filter((s) => !s.n).length, 2)
      assert.equal(options.filter((s) => s.n > 0 && s.n <= 2).length, 1)
      const target = options.find((s) => s.n > 0 && s.n <= 2)
      const others = (s) => data.byId.get(s.id).signals.filter((t) => t.q !== q).length
      const matching = options.filter((s) => s.n < 18 && s.by.length === target.by.length && others(s) === others(target))
      assert.deepEqual(matching, [target])
      assert.ok(options.every((s) => s.q === q && (data.signal(s.id, q)?.n || 0) === s.n))
    }
  }
  assert.deepEqual([0, 1, 3, 12, 24].map(shotPoints), [0, 100, 84, 29, 1])
})

test('daily shots resume per player, practice is independent and the daily award cannot be replayed', (t) => {
  const { play, issue, read } = setup(t, 'sniper')
  let result = play('start')
  assert.deepEqual(result.round, play('start', {}, issue()).round)
  assert.equal(result.round.targets[0].n, undefined)
  const { ticket } = result
  for (let step = 0; step < 3; step++) {
    const { q, targets, goal, otherCount, excluded } = result.round
    const index = targets.findIndex((s) => data.signal(s.id, q)?.n <= 2)
    assert.equal(data.signal(targets[index].id, q).n, goal)
    assert.equal(targets[index].voters, result.round.aiCount)
    assert.ok(targets.every((s) => s.voters === (data.signal(s.id, q)?.by.length || 0)))
    assert.equal(data.byId.get(targets[index].id).signals.filter((s) => s.q !== q).length, otherCount)
    assert.ok(!excluded.includes(index))
    assert.equal(data.signal(targets[excluded[0]].id, q), undefined)
    assert.ok(data.signal(targets[excluded[1]].id, q).n >= 18)
    const args = { ticket, step, index }
    result = play('shoot', args)
    assert.throws(() => play('shoot', args), { status: 409 })
    play('start', { practice: true })
    assert.deepEqual(play('start').history, result.history)
  }
  assert.equal(result.award.nc, Math.round(result.score * 0.6))
  assert.equal(result.score, result.maxScore)
  assert.ok(result.award.nc <= 180)
  assert.equal(read().plays, 1)
  assert.ok(result.history.every(({ options, index }) => options[index].n <= 2))
})

test('sniper matches verified daily results without changing the challenger’s own award', (t) => {
  const { play, issue, db } = setup(t, 'sniper')
  let now = Date.parse('2026-12-24T23:59:59+09:00')
  t.mock.method(Date, 'now', () => now)
  let host = play('start')
  assert.equal(host.invite, undefined)
  const first = host.round
  for (let step = 0; step < 3; step++) {
    host = play('shoot', { step, ticket: host.ticket, index: host.round.excluded[0] })
  }
  assert.equal(host.score, 0)
  const { invite } = host
  assert.equal(play('start').invite, invite)
  const record = JSON.parse(db.prepare("SELECT body FROM solo_runs WHERE player=?").get('invite:' + invite).body)
  assert.deepEqual(Object.keys(record).sort(), ['board', 'day', 'score', 'week'])
  const guest = issue()
  let game = play('start', { invite, opponent: 99999 }, guest)
  assert.equal(game.opponent, 0)
  assert.deepEqual(game.round, first)
  for (let step = 0; step < 3; step++) {
    const { targets, q, goal } = game.round
    const index = targets.findIndex((s) => data.signal(s.id, q)?.n === goal)
    game = play('shoot', { step, ticket: game.ticket, invite, index }, guest)
  }
  assert.equal(game.opponent, 0)
  assert.equal(game.score, game.maxScore)
  assert.equal(game.award.nc, Math.round(game.score * 0.6))
  assert.equal(play('start', {}, guest).reward, game.reward)
  assert.equal(play('start', { invite: game.invite }).opponent, game.score)
  assert.equal(play('start', { invite: 'not-a-real-code' }).opponent, undefined)
  assert.equal(play('start', { invite, practice: true }).opponent, undefined)
  db.prepare("UPDATE solo_runs SET body=json_set(body, '$.week', '2026-12-13') WHERE game='sniper'").run()
  assert.equal(play('start', {}, guest).eligible, false)
  now += 1000
  const tomorrow = play('start', { invite }, guest)
  assert.ok(tomorrow.expired)
  assert.equal(tomorrow.opponent, undefined)
  assert.equal(tomorrow.score, 0)
})

test('up/down reveals the actual hidden card, narrows the gap, and records only verified streaks', (t) => {
  const { play, board, stored } = setup(t, 'updown')
  let next = play('start')
  let prior = next.left
  for (let step = 0; step <= 17; step++) {
    const { right } = stored()
    assert.equal(next.right.n, undefined)
    assert.equal(next.right.name, right.name)
    assert.deepEqual(next.left, prior)
    const gap = Math.abs(right.n - prior.n)
    const level = Math.min(3, Math.floor(step / 5))
    assert.ok(gap >= [7, 4, 2, 2][level] && gap <= [24, 12, 6, 3][level])
    const guess = (right.n > prior.n) !== (step === 17) ? 'up' : 'down'
    const args = { step, ticket: next.ticket, guess }
    next = play('guess', args)
    assert.throws(() => play('guess', args), { status: 409 })
    prior = right
  }
  assert.equal(next.done, true)
  assert.equal(next.wins, 17)
  assert.equal(next.reward, 17 * 15 + 100)
  assert.equal(board()[0].score, 17)
  const a = updownCard(data, randomFor(1))
  assert.ok(updownCorrect(a, a, 'up') && updownCorrect(a, a, 'down'))
})

test('profiler uses genuine single-AI evidence and independently replays all accusations', (t) => {
  const { play } = setup(t, 'profiler')
  const { ticket } = play('start')
  const files = cases(data, ticket)
  for (const ai of data.models)
    assert.ok(evidence(data, ai).every((s) => s.by[0][0] === ai && solo(s) && s.n >= 2))
  assert.ok(files.every(obsessed))
  const answers = files.map((s) => s.by[0][0])
  assert.equal(new Set(answers).size, 5)
  assert.throws(() => play('finish', { ticket, answers: answers.slice(1) }))
  assert.equal(play('finish', { ticket, answers }).award.nc, 175)
  assert.throws(() => play('finish', { ticket, answers }), { status: 409 })
})

test('initials are unique within a question and cannot themselves be submitted as the answer', () => {
  const pool = chosungPool(data)
  assert.equal(new Set(pool.map((s) => s.q + initialsOf(s))).size, pool.length)
  const deal = chosungDeal(data, 'play')
  for (let i = 0; i < 8; i++) {
    const row = deal(i)
    assert.equal(new Set(row.options.map(initialsOf)).size, 4)
    assert.match(initialsOf(row.answer), /^[ㄱ-ㅎ]{2,}$/)
    assert.equal(decodeAnswer(data, row, true, initialsOf(row.answer), 0).correct, false)
    const easy = decodeAnswer(data, row, false, row.options.indexOf(row.answer), 0)
    const hard = decodeAnswer(data, row, true, cleanName(row.answer.name), 4)
    assert.equal(hard.points, easy.points * 4)
  }
})

test('timed decoding charges passes, rejects replays and ignores answers after the server deadline', (t) => {
  const { play, board, stored } = setup(t, 'chosung')
  let now = Date.now()
  t.mock.method(Date, 'now', () => now)
  const opened = play('start', { hard: true })
  const { ticket } = opened
  assert.equal(opened.seed, undefined)
  const next = chosungDeal(data, stored().seed)
  const first = next(0).answer
  const one = play('answer', { ticket, step: 0, value: first.name, points: 9999 })
  assert.equal(one.points, first.n === 1 ? 300 : 200)
  const two = play('answer', { ticket, step: 1, value: null })
  assert.equal(two.remaining, 57000)
  assert.throws(() => play('answer', { ticket, step: 1, value: null }), { status: 409 })
  now += 57001
  const closed = play('answer', { ticket, step: 2, value: next(2).answer.name })
  assert.equal(closed.done, true)
  assert.equal(closed.hits, 1)
  assert.deepEqual(closed.expired, next(2).answer)
  assert.equal(board()[0].score, one.points)
  assert.throws(() => play('stop', { ticket, step: 2 }), { status: 409 })
})

test('the minefield keeps its seed private, persists paid tiles and settles a perfect run only once', (t) => {
  const { play, stored, read } = setup(t, 'mines')
  for (const { q, mines, safe } of minePool(data)) {
    assert.ok(mines.length >= 3 && safe.length >= 6)
    assert.ok([...mines, ...safe].every((s) => s.q === q))
    assert.ok(mines.every((s) => !safe.includes(s)))
  }
  const start = play('start')
  assert.equal(start.pass.nc, 480)
  assert.equal(start.seed, undefined)
  assert.equal(start.names, undefined)
  assert.ok(start.tiles.every((s) => s === null))
  assert.equal(play('start').pass.nc, 480)
  const { ticket } = start
  assert.throws(() => play('cashout', { ticket, step: 0 }))
  const { tiles } = mineDeal(data, stored().seed)
  const safe = tiles.map((s, i) => s.mine ? -1 : i).filter((i) => i !== -1)
  for (const [step, index] of safe.entries()) {
    const state = play('open', { ticket, step, index })
    if (step < 5) assert.equal(play('status').opened.length, step + 1)
    assert.equal(state.multiplier, multipliers[step + 1])
    assert.equal(state.done, step === 5)
    assert.equal(state.tiles.filter(Boolean).length, state.done ? 9 : step + 1)
    assert.throws(() => play('open', { ticket, step, index }), { status: 409 })
  }
  assert.equal(read().nc, 720)
  const practice = play('start', { practice: true })
  const training = mineDeal(data, stored().seed).tiles
  assert.deepEqual(practice.names, training.map((s) => s.name))
  assert.ok(practice.tiles.every((s) => s === null))
  const mine = training.findIndex((s) => s.mine)
  const loss = play('open', { ticket: practice.ticket, index: mine, step: 0 })
  assert.ok(loss.done && loss.hit)
  assert.equal(read().nc, 720)
})

test('all bridge pairs have disjoint ends and exactly one possible middle among the five choices', (t) => {
  const { play } = setup(t, 'bridge')
  assert.ok(bridgePool(data).length >= 5)
  for (const { start, end, common, wrong } of bridgePool(data)) {
    assert.ok(!connects(start, end))
    const works = (s) => connects(start, s) && connects(end, s)
    assert.ok(common.every((s) => works(data.byId.get(s.id))))
    assert.ok(wrong.every((s) => !works(s)))
  }
  const { ticket } = play('start')
  const answers = bridgeDeals(data, ticket).map(({ start, end, options, answer }) => {
    const valid = options.filter((c) => connects(start, c) && connects(end, c))
    assert.deepEqual(valid, [answer])
    assert.equal(options.length, 5)
    return { id: answer.id, hint: true }
  })
  assert.throws(() => play('finish', { ticket, answers: answers.map(() => ({ id: 'bad', hint: false })) }))
  const result = play('finish', { ticket, answers })
  assert.equal(result.reward, 175)
  assert.equal(result.points, 460)
})

test('every alchemy target has a working top-three recipe and a valid subtraction', (t) => {
  const { play } = setup(t, 'alchemy')
  assert.ok(alchemyPool(data).length >= 5)
  for (const { a, b, target, rank } of alchemyPool(data)) {
    const result = difference(data, a, b, target.id)
    assert.equal(result.rank, rank)
    assert.ok(result.removed && rank > 0 && rank <= 3)
    assert.ok(!data.signal(target.id, b))
  }
  const { ticket } = play('start')
  const deck = alchemyDeals(data, ticket)
  const answers = deck.map(({ a, b }) => ({ a, b }))
  assert.equal(new Set(deck.map((s) => s.target.id)).size, 5)
  assert.throws(() => play('finish', { ticket, answers: answers.map(({ a }) => ({ a, b: a })) }))
  const solved = play('finish', { ticket, answers })
  assert.equal(solved.hits, 5)
  assert.equal(solved.reward, sum(deck, (r) => r.rank === 1 ? 60 : 30))
})

test('roulette charges actual rolls, keeps the locked stop and pays only one mission per day', (t) => {
  const { play } = setup(t, 'roulette')
  const first = play('spin')
  assert.equal(first.pass.nc, 500)
  assert.equal(first.stops[0].n, 1)
  assert.ok(first.stops.every((s) => solo(s) && s.n <= 3))
  assert.throws(() => play('spin', { ticket: first.ticket, lock: 3 }))
  const second = play('spin', { ticket: first.ticket, lock: 1 })
  assert.equal(second.pass.nc, 485)
  assert.deepEqual(second.stops[1], first.stops[1])
  assert.notEqual(second.stops[0].id, first.stops[0].id)
  assert.throws(() => play('complete', { ticket: first.ticket }))
  const done = play('complete', { ticket: second.ticket })
  assert.equal(done.pass.nc, 515)
  const last = play('spin', { ticket: second.ticket })
  assert.equal(last.pass.nc, 505)
  assert.throws(() => play('complete', { ticket: last.ticket }))
})

test('roulette suggests map destinations, with one replacement per day even across rolls', (t) => {
  const { play, db } = setup(t, 'roulette')
  let now = Date.now()
  t.mock.method(Date, 'now', () => now)
  const outings = tripPool(data, 'outing')
  assert.ok(outings.length > 1)
  assert.ok(outings.every((s) => !/김정도|예약|카카오톡/.test(s.name) && solo(s) && s.topic === 'outing'))
  assert.ok(tripPool(data, 'movie').every((s) => !/서비스|시리즈/.test(s.name)))
  assert.ok(tripPool(data, 'game').every((s) => !/Steam Deck|시리즈/.test(s.name)))
  const first = play('spin')
  assert.throws(() => play('swap', { index: 3, ticket: first.ticket }))
  const next = play('swap', { index: 0, ticket: first.ticket })
  assert.ok(next.swapped)
  assert.equal(next.pass.nc, first.pass.nc)
  assert.notEqual(next.stops[0].id, first.stops[0].id)
  assert.deepEqual(next.stops.slice(1), first.stops.slice(1))
  assert.throws(() => play('complete', { ticket: first.ticket }), { status: 409 })
  const again = play('spin', { ticket: next.ticket })
  assert.throws(() => play('swap', { index: 1, ticket: again.ticket }), { status: 409 })
  play('complete', { ticket: again.ticket })
  db.prepare("DELETE FROM solo_runs WHERE game='roulette'").run()
  const replaced = play('spin')
  assert.ok(replaced.claimed && replaced.swapped)
  now += 86400000
  const tomorrow = play('spin')
  assert.equal(tomorrow.swapped, false)
  assert.equal(tomorrow.cost, 0)
  assert.equal(play('swap', { index: 2, ticket: tomorrow.ticket }).swapped, true)
})
