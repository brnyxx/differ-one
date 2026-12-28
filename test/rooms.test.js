import { test } from 'node:test'
import assert from 'node:assert/strict'
import { openRooms, codePattern } from '../rooms.js'
import { openStore } from '../server.js'
import { topics } from '../topics.js'
import { createCatalog } from '../match.js'
import { mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

const [a, b] = topics.outing.samples
const pick = { q: a, id: 'A' }
function mock(week = '2026-12-20') {
  return {
    week,
    questions: Object.fromEntries(
      [a, b].map((q) => [
        q,
        {
          slug: q,
          text: q,
          items: ['A', 'B', 'C'].map((id, i) => ({
            id,
            name: id,
            slug: id,
            by: [['M', 4 - i, 4]],
            n: 4 - i,
            d: 4,
          })),
        },
      ])
    ),
  }
}
const t = createCatalog(mock()).outing
function room(test) {
  const rooms = openRooms(':memory:')
  test.after(() => rooms.close())
  const { code, key } = rooms.create(t, 2, pick)
  const get = (token, version) => rooms.view(rooms.find(code), t, token, version)
  const act = (token, action, id, version = get(token).version) =>
    rooms.act(rooms.find(code), t, token, { action, id, version, pick: { q: b } })
  return { rooms, key, code, get, act }
}

test('the invite code never reveals a token, ballots or results to an observer', (test) => {
  const { rooms, key, code, get, act } = room(test)
  assert.match(code, codePattern)
  assert.equal(get().member, false)
  assert.equal(get(key).matches, undefined)
  assert.equal(get(key).owner, true)
  assert.throws(() => rooms.create(t, 1, pick))
  assert.throws(() => rooms.create(t, 7, pick))
  assert.throws(() => rooms.create(t, 2, { q: a, id: 'invalid' }))
  const guest = act(undefined, 'join').key
  assert.notEqual(key, guest)
  assert.equal(get(guest).owner, false)
  assert.deepEqual(get(guest).matches.comparisons, [])
  assert.equal(get(key).matches.comparisons[0].id, 'A')
  assert.equal(get().pick, undefined)
  assert.equal(get().matches, undefined)
  assert.equal(get().qs, undefined)
  assert.ok(!JSON.stringify(get(key)).includes(guest))
  assert.throws(() => act(undefined, 'join'), { status: 409 })
  assert.throws(() => act('invalid', 'vote', 'A'), { status: 403 })
  assert.throws(() => act(guest, 'close'), { status: 403 })
})

test('only unanimous votes finalize and stale votes cannot overwrite a change', (test) => {
  const { key, act, get } = room(test)
  const guest = act(null, 'join').key
  const first = get(key)
  assert.deepEqual(get(key, String(first.version)), { unchanged: true })
  assert.equal(act(key, 'vote', 'A').final, false)
  assert.throws(() => act(guest, 'vote', 'A', first.version), { status: 409 })
  assert.equal(act(guest, 'vote', 'B').final, false)
  assert.equal(act(guest, 'vote', 'B').vote, null)
  const decision = act(guest, 'vote', 'A')
  assert.equal(decision.final, true)
  assert.equal(decision.matches.top.length, 1)
  assert.equal(decision.matches.top[0].name, 'A')
  assert.throws(() => act(key, 'exclude', 'A'), { status: 409 })
  assert.throws(() => act(guest, 'leave'), { status: 409 })
  assert.deepEqual(act(key, 'close'), { closed: true })
  assert.throws(() => get(key), { status: 404 })
})

test('a veto applies to all until its author restores it, and preference changes clear votes', (test) => {
  const { key, act, get } = room(test)
  const other = act(null, 'join').key
  act(key, 'vote', 'A')
  act(other, 'exclude', 'A')
  assert.equal(get(key).vote, null)
  assert.equal(get(key).matches.top[0].id, 'B')
  assert.equal(act(key, 'restore').matches.top[0].id, 'B')
  assert.equal(act(other, 'restore').matches.top[0].id, 'A')
  act(other, 'vote', 'B')
  act(key, 'pick')
  assert.deepEqual(get(other).tally, {})
  assert.throws(() => act(key, 'leave'))
  act(other, 'leave')
  assert.equal(get(key).matches, undefined)
  assert.equal(get(other).member, false)
})

test('an active room keeps its week across a refresh and restart, then expires', async (test) => {
  const path = await mkdtemp(join(tmpdir(), 'differ-one-'))
  const db = join(path, 'rooms.sqlite')
  test.after(() => rm(path, { recursive: true, force: true }))
  let rooms = openRooms(db)
  const store = await openStore(path, rooms, mock())
  const { code, key } = rooms.create(t, 2, pick)
  const next = mock('2026-12-27')
  await store.replace(next)
  rooms.close()
  rooms = openRooms(db)
  test.after(() => rooms.close())
  const recovered = await openStore(path, rooms, next)
  const r = rooms.find(code)
  assert.equal(recovered.catalog().outing.week, next.week)
  assert.equal(recovered.catalog(r.week).outing.week, t.week)
  assert.equal(rooms.view(r, recovered.catalog(r.week).outing, key).member, true)
  test.mock.method(Date, 'now', () => r.expires + 1)
  assert.throws(() => rooms.find(code), { status: 404 })
  await recovered.cleanup()
  assert.equal(recovered.catalog(r.week), undefined)
  assert.equal(recovered.programme(r.week).outing.week, t.week)
  await recovered.replace(mock('2027-01-24'))
  await recovered.cleanup()
  assert.equal(recovered.programme(r.week), undefined)
})

test('each participant only sees their own possible change of reason', (test) => {
  const [qa, qb, qc] = topics.outing.samples
  const d = mock()
  d.questions[qc] = { ...d.questions[qa], slug: qc }
  d.questions[qa].items = d.questions[qa].items.slice(0, 1)
  d.questions[qb].items = d.questions[qb].items.slice(1)
  const topic = createCatalog(d).outing
  const rooms = openRooms(':memory:')
  test.after(() => rooms.close())
  const { key, code } = rooms.create(topic, 2, { q: qa, id: 'A' })
  const guest = rooms.act(rooms.find(code), topic, null, { action: 'join', pick: { q: qb, id: 'B' } })
  for (const [token, id] of [
    [key, 'A'],
    [guest.key, 'B'],
  ]) {
    const v = rooms.view(rooms.find(code), topic, token)
    assert.deepEqual(
      v.matches.changes.map((c) => c.name),
      [id]
    )
    assert.equal(v.matches.changes[0].alternatives[0].q, qc)
  }
})

test('votes submitted together can agree, but the same ballot cannot be toggled by retrying', (test) => {
  const { rooms, key, code, act, get } = room(test)
  const other = act(null, 'join').key
  const first = get(key)
  const yes = {
    action: 'vote',
    version: first.version,
    ballotVersion: first.ballotVersion,
    previous: null,
    id: 'B',
  }
  const vote = (k) => rooms.act(rooms.find(code), t, k, yes)
  assert.equal(vote(key).final, false)
  assert.throws(() => vote(key), { status: 409 })
  assert.equal(vote(other).final, true)
  assert.deepEqual(get(key).tally, { B: 2 })
})
test('only votes commute, and only if no person, opinion, or candidate list changed', (test) => {
  const { rooms, key, code, get, act } = room(test)
  const other = act(null, 'join').key
  function staleVote() {
    const v = get(key)
    return () =>
      rooms.act(rooms.find(code), t, key, {
        action: 'vote',
        version: v.version,
        ballotVersion: v.ballotVersion,
        previous: v.vote,
        id: 'C',
      })
  }
  const a = staleVote()
  act(other, 'exclude', 'A')
  assert.throws(a, { status: 409 })
  const b = staleVote()
  act(other, 'restore')
  assert.throws(b, { status: 409 })
  const c = staleVote()
  act(other, 'vote', 'B')
  act(key, 'vote', 'C')
  act(key, 'vote', 'C')
  assert.throws(c, { status: 409 })
  const d = staleVote()
  act(other, 'leave')
  act(null, 'join')
  assert.throws(d, { status: 409 })
})
test('organizer can fit the room to the guests who arrived, never eject a guest or change a decision', (test) => {
  const { rooms, key, code, get, act } = room(test)
  const other = act(null, 'join').key
  const resize = (k, size) =>
    rooms.act(rooms.find(code), t, k, { action: 'resize', size, version: get(k).version })
  assert.throws(() => resize(other, 4), { status: 403 })
  for (const size of [1, 2.5, 7, '3', null]) assert.throws(() => resize(key, size), { status: 400 })
  act(other, 'vote', 'B')
  assert.equal(resize(key, 4).matches, undefined)
  const third = act(null, 'join').key
  assert.throws(() => resize(key, 2), { status: 400 })
  const view = resize(key, 3)
  assert.equal(view.joined, 3)
  assert.equal(view.matches.top[0].name, 'A')
  assert.deepEqual(view.tally, {})
  for (const k of [key, other, third]) act(k, 'vote', 'B')
  assert.throws(() => resize(key, 5), { status: 409 })
  assert.equal(get(key).final, true)
})
test('a scheduled time is private to members, follows a decision and can be corrected by the owner', (test) => {
  const { rooms, key, code, get, act } = room(test)
  const other = act(null, 'join').key
  const schedule = (k, s) =>
    rooms.act(rooms.find(code), t, k, { action: 'schedule', schedule: s, version: get(k).version })
  const at = Math.ceil(Date.now() / 60000) * 60000 + 3600000
  const event = { start: at, minutes: 90 }
  assert.throws(() => schedule(key, event), { status: 409 })
  act(key, 'vote', 'C')
  act(other, 'vote', 'C')
  assert.throws(() => schedule(other, event), { status: 403 })
  for (const invalid of [
    undefined,
    {},
    { start: 0, minutes: 90 },
    { start: at, minutes: 0 },
    { start: at + 1, minutes: 90 },
  ])
    assert.throws(() => schedule(key, invalid), { status: 400 })
  const next = schedule(key, event)
  const uid = next.schedule.uid
  assert.match(uid, /^[\w-]{32}$/)
  assert.deepEqual(get(other).schedule, { ...event, version: next.version, uid })
  assert.equal(get().schedule, undefined)
  const revised = schedule(key, { ...event, minutes: 60 }).schedule
  assert.equal(revised.minutes, 60)
  assert.equal(revised.uid, uid)
  assert.equal(schedule(key, null).schedule, null)
  assert.equal(get(other).matches.top[0].id, 'C')
})
test('retrying a lost response recovers the same membership and does not leak the retry secret', (test) => {
  const { rooms } = room(test)
  const requestId = 'x'.repeat(32)
  const create = () => rooms.create(t, 3, pick, { requestId, title: '  영화   친구들  ' })
  const saved = create()
  assert.deepEqual(create(), saved)
  assert.throws(() => rooms.create(t, 2, pick, { requestId: 'hi' }))
  assert.throws(() => rooms.create(t, 2, pick, { title: 'z'.repeat(31) }))
  const { code, key } = saved
  const id = 'y'.repeat(32)
  const join = () =>
    rooms.act(rooms.find(code), t, undefined, { action: 'join', pick: { q: b }, requestId: id })
  const guest = join()
  assert.deepEqual(join(), guest)
  const read = (k) => rooms.view(rooms.find(code), t, k)
  assert.equal(read(key).joined, 2)
  assert.equal(read().title, '영화 친구들')
  for (const v of [read(), read(key), read(guest.key)]) {
    for (const privateValue of [key, guest.key, id, requestId])
      assert.ok(!JSON.stringify(v).includes(privateValue))
  }
})
test('a rare proposal stays reachable on its owner’s first page without identifying it to the guest', (test) => {
  const raw = mock()
  for (const q of Object.values(raw.questions))
    for (const id of 'DEFGH') q.items.push({ ...q.items[2], id, name: id, slug: id })
  const topic = createCatalog(raw).outing
  const { rooms } = room(test)
  const { code, key } = rooms.create(topic, 2, { q: a, id: 'H' })
  const read = (k, limit) => rooms.view(rooms.find(code), topic, k, undefined, limit)
  const guest = rooms.act(rooms.find(code), topic, null, { action: 'join', pick: { q: a }, version: read().version })
  const mine = read(key).matches.top
  assert.deepEqual(mine.map((r) => r.id), ['A', 'B', 'C', 'D', 'E', 'H'])
  assert.equal(mine.at(-1).position, 8)
  assert.equal(mine.at(-1).proposed, true)
  assert.deepEqual(read(guest.key).matches.top.map((r) => r.id), ['A', 'B', 'C', 'D', 'E'])
  assert.equal(read(guest.key, 10).matches.top.at(-1).proposed, false)
  assert.deepEqual(read(guest.key).tally, {})
  assert.equal(read(key, 10).matches.top.length, 8)
})

test('a vote for an option beyond the default page appears for another voter and survives unrelated vetoes', (test) => {
  const raw = mock()
  for (const q of Object.values(raw.questions))
    for (const id of 'DEFGH') q.items.push({ ...q.items[2], id, name: id, slug: id })
  const topic = createCatalog(raw).outing
  const { rooms } = room(test)
  const { code, key } = rooms.create(topic, 2, pick)
  const get = (k, limit) => rooms.view(rooms.find(code), topic, k, undefined, limit)
  const act = (k, action, id) =>
    rooms.act(rooms.find(code), topic, k, { action, id, pick: { q: b }, version: get(k).version })
  const other = act(null, 'join').key
  assert.equal(get(key).matches.top.length, 5)
  assert.equal(get(key, 10).matches.top.length, 8)
  act(key, 'vote', 'H')
  assert.equal(get(other).matches.top.at(-1).position, 8)
  act(other, 'exclude', 'A')
  act(other, 'exclude', 'B')
  assert.equal(get(key).vote, 'H')
  assert.equal(get(key).removedItems.length, 0)
  assert.throws(() => act(other, 'restore', 'H'), { status: 400 })
  assert.equal(act(other, 'restore', 'A').removedItems[0].id, 'B')
  assert.equal(get(key).vote, null)
})

test('someone else’s game name does not leak through examples of games with too few places', (test) => {
  const q = topics.game.samples[0]
  const games = [
    '잇-테이크-투',
    '포털-2',
    '어-웨이-아웃',
    'split-fiction-2025-video-game',
    'stardew-valley-2',
  ]
  const items = games.map((slug, i) => ({
    id: slug,
    name: slug,
    slug,
    n: 6 - i,
    d: 6,
    by: [['M', 6 - i, 6]],
  }))
  const t = createCatalog({ week: '2026-12-20', questions: { [q]: { slug: q, text: q, items } } }).game
  const rooms = openRooms(':memory:')
  test.after(() => rooms.close())
  const { code, key } = rooms.create(t, 3, { q, id: games[3] })
  const member = rooms.act(rooms.find(code), t, undefined, { action: 'join', pick: { q } })
  rooms.act(rooms.find(code), t, undefined, { action: 'join', pick: { q } })
  const own = rooms.view(rooms.find(code), t, key)
  const other = rooms.view(rooms.find(code), t, member.key)
  assert.equal(own.matches.tooSmall[0].slug, games[3])
  assert.deepEqual(
    other.matches.tooSmall.map((g) => g.slug),
    games.slice(0, 3)
  )
  assert.ok(!JSON.stringify(other).includes(games[3]))
  assert.ok(!JSON.stringify(other).includes('"weight"'))
  assert.equal(own.matches.top[0].id, other.matches.top[0].id)
})

test('the public catalog behind the film QR survives cleanup and restart, without retaining private rooms', async (t) => {
  const dir = await mkdtemp(join(tmpdir(), 'the-one-film-'))
  const db = join(dir, 'rooms.sqlite')
  t.after(() => rm(dir, { recursive: true, force: true }))
  const recorded = mock('2026-12-27')
  const current = mock('2027-02-07')
  const rooms = openRooms(db)
  const store = await openStore(dir, rooms, recorded)
  await store.replace(mock('2027-01-03'))
  await store.replace(current)
  await store.cleanup()
  rooms.close()
  const restarted = openRooms(db)
  t.after(() => restarted.close())
  const next = await openStore(dir, restarted, current)
  assert.equal(next.catalog().game.week, current.week)
  assert.equal(next.catalog(recorded.week), undefined)
  assert.equal(next.programme('2027-01-03'), undefined)
  assert.equal(next.programme(recorded.week).game.week, recorded.week)
})
