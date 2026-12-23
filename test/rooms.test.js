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
