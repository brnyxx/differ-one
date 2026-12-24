import { test } from 'node:test'
import assert from 'node:assert/strict'
import { DatabaseSync } from 'node:sqlite'
import { randomUUID } from 'node:crypto'
import { check, openRooms } from '../rooms.js'
import { createCatalog } from '../match.js'
import { topics } from '../topics.js'
import { arcadePack } from '../arcade-pack.js'
import { openArcade } from '../arcade-store.js'
import { handleParty, partyHistory, setupParty } from '../arcade-party.js'
import { linkPoints, pairTitle, pitchCards, telepathyRounds } from '../public/arcade/party.js'

const week = '2026-12-20'
const [a, b, c] = Object.keys(topics.movie.questions)
const questions = {}
for (const topic of ['outing', 'movie', 'game']) {
  for (const [i, slug] of Object.keys(topics[topic].questions).slice(0, 3).entries()) {
    const items = [24, 20, 18, 12, 11, 8, 4, 3, 2, 1, 1, 1].map((n, j) => {
      const id = topic + (i === 2 || (i === 1 && j < 2) ? '-extra-' : '-') + j
      const by = Array.from({ length: Math.ceil(n / 4) }, (_, k) => ['model' + k, Math.min(4, n - k * 4), 4])
      const slug = topic === 'game' ? (i === 2 ? '포털-2' : '팰월드') : id
      return { id, name: id, slug, n, d: 24, by }
    })
    questions[slug] = { slug, text: slug, from: week, items }
  }
}
const catalog = createCatalog({ week, questions })
const data = arcadePack(catalog).data
const [top, clone, guestPick, outsider] = data.byQuestion.get(a)
const alice = 'alice-private-hash', bob = 'bob-private-hash', charlie = 'charlie-private-hash'

function setup(t, game) {
  const db = new DatabaseSync(':memory:')
  const rooms = openRooms(':memory:')
  setupParty(db)
  t.after(() => {
    db.close()
    rooms.close()
  })
  const passes = new Map()
  const granted = []
  let now = Date.now()
  let code, version
  function run(player, action, input = {}, overrides = {}) {
    const pass = structuredClone(passes.get(player) || { name: player.slice(0, 3) })
    const response = handleParty({
      db, rooms, game, player, action, data, catalog, week, check, pass, now, input: { code, version, ...input },
      archive: (w) => w === week ? catalog : undefined,
      award: (nc) => granted.push([player, nc]), ...overrides,
    })
    passes.set(player, pass)
    if (response.room) {
      code = response.room.code
      version = response.room.version
      assert.ok(!JSON.stringify(response).includes('private-hash'))
    }
    return response
  }
  const history = partyHistory(db)
  const list = (player) => history(player, passes.get(player), now).party
  return { run, granted, rooms, passes, list, advance: (ms) => { now += ms } }
}

test('the pass puts open turns above waiting and finished games without exposing a choice', (t) => {
  const { run, list, passes, advance } = setup(t, 'telepathy')
  const first = run(alice, 'create', { size: 2 }).room
  assert.equal(list(alice)[0].turn, 'wait')
  run(bob, 'join')
  assert.equal(list(alice)[0].status, '1/3판 · 내 차례')
  run(alice, 'choose', { round: 0, pos: 4 })
  assert.match(list(alice)[0].status, /친구 선택/)
  assert.deepEqual(Object.keys(list(bob)[0]).sort(), ['code', 'expires', 'game', 'practice', 'status', 'turn'])
  assert.equal(list(bob)[0].turn, 'play')
  run(bob, 'choose', { round: 0, pos: 3 })
  assert.equal(list(alice)[0].status, '2/3판 · 내 차례')
  const second = run(alice, 'create', { size: 2 }).room
  run(bob, 'join')
  for (let round = 0; round < 3; round++) {
    run(alice, 'choose', { round, pos: 0 })
    run(bob, 'choose', { round, pos: 1 })
  }
  const third = run(alice, 'create', { size: 2 }).room
  run(alice, 'create', { practice: true })
  assert.deepEqual(list(alice).slice(0, 3).map((r) => [r.code, r.turn]),
    [[first.code, 'play'], [third.code, 'wait'], [second.code, 'result']])
  assert.ok(list(alice).at(-1).practice)
  assert.equal(passes.get(alice).party[0].status, undefined)
  passes.set(charlie, structuredClone(passes.get(alice)))
  assert.deepEqual(list(charlie), [])
  advance(7 * 86400000)
  assert.deepEqual(list(alice), [])
})

test('the score nickname does not imply a measured recommendation rate', () => {
  assert.equal(pairTitle(2 * linkPoints({ n: 3, d: 24 })), '영혼의 단짝')
})

test('reading or replaying an action shows the latest party turn without saving room state in a pass', (t) => {
  const db = new DatabaseSync(':memory:')
  t.after(() => db.close())
  const store = openArcade(db, check)
  const host = store.issue().key, friend = store.issue().key
  const start = { game: 'pitch', action: 'create', requestId: randomUUID(), a, b }
  const { room, pass } = store.play(host, start, catalog)
  assert.equal(pass.party[0].turn, 'wait')
  const join = store.play(friend, { game: 'pitch', action: 'join', code: room.code, name: '친구', requestId: randomUUID() }, catalog)
  assert.equal(join.pass.party[0].turn, 'play')
  const offer = { game: 'pitch', action: 'offer', id: pitchCards(data, a, b)[0].id, code: room.code, text: '재밌게 보자',
    requestId: randomUUID(), version: join.room.version }
  store.play(friend, offer, catalog)
  const current = store.read(host)
  assert.equal(current.version, pass.version)
  assert.equal(current.party[0].turn, 'play')
  assert.deepEqual(store.play(host, start, catalog).pass.party, current.party)
  assert.ok(!JSON.stringify(current.party).includes(offer.text))
  for (const { body } of db.prepare('SELECT body FROM arcade_players').all())
    assert.equal(JSON.parse(body).party[0].turn, undefined)
})

test('liar hides picks and votes, skips a submitted #1 and sends only real people into a unanimous ballot', (t) => {
  const { run, granted, rooms } = setup(t, 'liar')
  const created = run(alice, 'create', { size: 2, q: a }).room
  assert.equal(created.owner, true)
  run(alice, 'submit', { id: top.id })
  const observer = run(charlie, 'poll', { version: 0 }).room
  assert.equal(observer.members, undefined)
  assert.equal(observer.pick, undefined)
  assert.throws(() => run(charlie, 'vote', { id: top.id }), { status: 403 })
  assert.throws(() => run(bob, 'join', { name: 'ali' }))
  const joined = run(bob, 'join').room
  assert.equal(joined.phase, 'submit')
  assert.ok(!JSON.stringify(joined).includes(top.id))
  assert.throws(() => run(bob, 'submit', { id: data.byQuestion.get(c)[0].id }))
  const vote = run(bob, 'submit', { id: guestPick.id }).room
  assert.deepEqual(new Set(vote.ballot), new Set([top.id, guestPick.id, clone.id]))
  assert.ok(!('result' in vote || 'clone' in vote))
  assert.throws(() => run(alice, 'vote', { id: top.id }))
  assert.throws(() => run(bob, 'vote', { id: clone.id, version: joined.version }), { status: 409 })
  run(alice, 'vote', { id: clone.id })
  assert.throws(() => run(alice, 'vote', { id: guestPick.id }), { status: 409 })
  assert.equal(run(bob, 'poll', { version: vote.version }).room.vote, undefined)
  const done = run(bob, 'vote', { id: top.id, version: vote.version }).room
  assert.equal(done.phase, 'done')
  assert.equal(done.result.find((r) => r.clone).id, clone.id)
  assert.deepEqual(done.result.find((r) => r.id === top.id).owners, ['ali'])
  assert.equal(run(alice, 'poll', { version: done.version }).room.reward, 100)
  assert.deepEqual(run(alice, 'poll'), { unchanged: true })
  assert.deepEqual(granted, [[bob, 0], [alice, 100]])
  const visitor = run(charlie, 'poll', { version: 0 }).room
  assert.equal(visitor.result, undefined)
  assert.throws(() => run(charlie, 'promise'), { status: 403 })
  const hostRoom = run(alice, 'promise').appointment
  const guestRoom = run(bob, 'promise', { version: done.version }).appointment
  assert.equal(hostRoom.code, guestRoom.code)
  assert.notEqual(hostRoom.key, guestRoom.key)
  assert.equal(guestRoom.keys, undefined)
  assert.ok(!JSON.stringify(run(bob, 'promise')).includes(hostRoom.key))
  assert.deepEqual(granted, [[bob, 0], [alice, 100]])

  const read = () => rooms.find(hostRoom.code)
  const shared = rooms.view(read(), catalog.movie, hostRoom.key)
  assert.ok(shared.survivors && shared.owner && !shared.final)
  const ids = shared.matches.top.map((v) => v.id)
  assert.deepEqual(ids, [data.byId.get(top.id).raw, data.byId.get(guestPick.id).raw])
  const act = (key, action, input) =>
    rooms.act(read(), catalog.movie, key, { action, version: read().version, ...input })
  assert.throws(() => act(hostRoom.key, 'resize', { size: 3 }))
  assert.throws(() => act(guestRoom.key, 'pick', { pick: { q: b } }))
  for (const other of [clone, outsider]) {
    assert.throws(() => act(hostRoom.key, 'vote', { id: data.byId.get(other.id).raw }), { status: 409 })
  }
  assert.equal(act(hostRoom.key, 'vote', { id: ids[0] }).final, false)
  assert.equal(act(guestRoom.key, 'vote', { id: ids[0] }).final, true)
  const start = (Math.ceil(Date.now() / 60000) + 60) * 60000
  assert.equal(act(hostRoom.key, 'schedule', { schedule: { start, minutes: 60 } }).schedule.start, start)
})

test('liar accepts simultaneous sealed choices, allows early close, expires and protects practice rooms', (t) => {
  const { run, advance, granted } = setup(t, 'liar')
  run(alice, 'create', { size: 4, q: a })
  run(charlie, 'join')
  const { version } = run(bob, 'join').room
  run(bob, 'submit', { id: top.id })
  run(alice, 'submit', { id: guestPick.id, version })
  assert.throws(() => run(bob, 'open'), { status: 403 })
  assert.throws(() => run(alice, 'open', { version }), { status: 409 })
  const open = run(alice, 'open').room
  assert.equal(open.size, 2)
  assert.throws(() => run(charlie, 'vote', { id: clone.id }), { status: 403 })
  run(alice, 'vote', { id: clone.id })
  assert.equal(run(alice, 'reveal').room.phase, 'done')
  advance(7 * 86400000 + 1)
  assert.throws(() => run(bob, 'poll'), { status: 404 })
  run(alice, 'create', { practice: true, q: a })
  assert.throws(() => run(bob, 'poll'), { status: 403 })
  const alone = run(alice, 'submit', { id: top.id }).room
  const done = run(alice, 'vote', { id: alone.ballot.find((id) => id !== top.id) }).room
  assert.equal(done.reward, 0)
  assert.throws(() => run(alice, 'promise'), { status: 409 })
  assert.deepEqual(granted, [[alice, 100]])
})

test('telepathy seeds a 3/4/5 board and scores every pair independently on simultaneous reveal', (t) => {
  const { run, granted } = setup(t, 'telepathy')
  const created = run(alice, 'create', { size: 3 }).room
  assert.equal(created.phase, 'waiting')
  assert.throws(() => run(alice, 'start'), { status: 409 })
  run(bob, 'join')
  const started = run(charlie, 'join').room
  const rounds = telepathyRounds(data, created.code, 3)
  const games = rounds.find((r) => r.topic === 'game').cards
  assert.ok(games.every(({ id }) => data.byId.get(id).maxPlayers >= 3))
  assert.equal(started.phase, 'choose')
  assert.deepEqual(started.board, rounds[0])
  assert.equal(linkPoints({ n: 24, d: 24 }), 5)
  assert.equal(linkPoints({ n: 1, d: 24 }), 100)
  assert.equal(pairTitle(0), '세 판 모두 다른 카드를 골랐어요')
  let next = started
  for (const [round, { cards }] of rounds.entries()) {
    assert.deepEqual(next.board.cards, cards)
    const signals = cards.map((row) => data.signal(row.id, row.q))
    assert.equal(new Set(signals.map((s) => s.id)).size, 12)
    assert.equal(signals.filter((s) => s.n >= 14).length, 3)
    assert.equal(signals.filter((s) => s.n >= 4 && s.n < 14).length, 4)
    assert.equal(signals.filter((s) => s.n < 4).length, 5)
    const pos = signals.findIndex((s) => s.n === 1)
    const { version } = next
    run(alice, 'choose', { round, pos })
    assert.throws(() => run(alice, 'choose', { round, pos }), { status: 409 })
    const bobView = run(bob, 'poll', { version }).room
    assert.equal(bobView.pos, undefined)
    assert.equal(bobView.results.length, round)
    run(bob, 'choose', { round, pos, version })
    const other = (pos + 1) % cards.length
    next = run(charlie, 'choose', { round, pos: other, version }).room
    assert.equal(next.results.length, round + 1)
    assert.equal(next.pairs.length, 3)
    assert.equal(next.pairs[0].score, 100 * (round + 1))
    assert.throws(() => run(charlie, 'choose', { round: round + 1, pos, version }), { status: 409 })
  }
  assert.equal(next.phase, 'done')
  assert.equal(next.pairs[0].score, 300)
  assert.equal(next.pairs[1].score, 0)
  assert.deepEqual(granted, [[charlie, 50]])
  run(alice, 'poll')
  run(bob, 'poll')
  run(bob, 'poll')
  assert.deepEqual(granted, [[charlie, 50], [alice, 300], [bob, 300]])
})

test('offer must satisfy two different questions, stay blind until judgement and use the original week', (t) => {
  const { run, granted } = setup(t, 'pitch')
  assert.throws(() => run(alice, 'create', { a, b: a }))
  assert.throws(() => run(alice, 'create', { a, b: c }), /겹치|없어요/)
  run(alice, 'create', { a, b })
  run(bob, 'join')
  const options = pitchCards(data, a, b)
  const target = options[0]
  assert.throws(() => run(alice, 'offer', { id: target.id, text: '같이 보자' }), { status: 403 })
  assert.throws(() => run(bob, 'offer', { id: top.id, text: '같이 보자' }), { status: 400, message: /조건에 맞지 않는 카드/ })
  assert.throws(() => run(bob, 'offer', { id: target.id, text: ' ' }))
  const rollover = { week: '2026-12-27', catalog: {}, data: {} }
  const sent = run(bob, 'offer', { id: target.id, text: '볼 만해요!' }, rollover).room
  assert.deepEqual(sent.offer, { id: target.id, text: '볼 만해요!' })
  assert.equal(sent.score, undefined)
  assert.equal(run(charlie, 'poll', { version: 0 }).room.offer, undefined)
  assert.throws(() => run(bob, 'judge', { accept: true }), { status: 403 })
  assert.throws(() => run(alice, 'judge', { accept: 1 }))
  const judged = run(alice, 'judge', { accept: true }, rollover).room
  assert.equal(judged.score, target.score)
  assert.equal(run(bob, 'poll').room.reward, 70)
  assert.throws(() => run(alice, 'judge', { accept: false }), { status: 409 })
  assert.deepEqual(granted, [[alice, 0], [bob, 70]])
})

test('the 30-second hearing uses server time and cannot award the same case twice', (t) => {
  const { run, granted, advance } = setup(t, 'pitch')
  const { hearing } = run(alice, 'defend')
  assert.equal(data.signal(hearing.id, hearing.q).by.length, 1)
  const input = { code: hearing.code, accept: true }
  assert.throws(() => run(alice, 'verdict', input), { status: 409 })
  advance(30001)
  assert.throws(() => run(bob, 'verdict', input), { status: 409 })
  assert.equal(run(alice, 'verdict', input).reward, 70)
  assert.throws(() => run(alice, 'verdict', input), { status: 409 })
  assert.deepEqual(granted, [[alice, 70]])
})
