import { test } from 'node:test'
import assert from 'node:assert/strict'
import { mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { openRooms, codePattern } from '../rooms.js'

const now = Date.parse('2026-12-28T04:00:00Z')
const day = 86400000
const spec = {
  week: '2026-12-27', first: 'game-one', second: 'game-two',
  question: 'co-op', game: 'game-three', name: '함께 짓기',
  counts: [1, 2, 2, 3, 0, 3], questionLabel: '친구와 함께', replay: '/play/2026-12-27/1234567890abcdef',
  title: '우리 집 완성하기', roles: ['벽 쌓기', '지붕 올리기'],
}
const input = {
  requestId: 'a'.repeat(32), role: 1, start: now + 5 * day, minutes: 90, note: '지난번에 짓던 집 마저 짓자!',
}
const accept = { action: 'accept', version: 1, requestId: 'b'.repeat(32) }
const done = { action: 'done', version: 2, done: true }

function setup(t) {
  t.mock.method(Date, 'now', () => now)
  const rooms = openRooms(':memory:')
  t.after(() => rooms.close())
  return rooms
}

test('an invite previews the verified game and note without exposing either identity', (t) => {
  const rooms = setup(t)
  const { duo } = rooms
  const owner = duo.create({ ...spec, internal: 'hidden' }, {
    ...input, note: '  지난번에\n짓던  집 마저 짓자! ', title: 'spoofed', roles: ['mine'], counts: [99], replay: '/external',
    game: 'other', ownerKey: 'spoofed', done: [true, true], expires: now + 50 * day,
  })
  const { code, key } = owner
  assert.match(code, codePattern)
  assert.match(key, /^[\w-]{32}$/)
  const preview = {
    ...spec, code, role: 1, note: input.note, start: input.start, minutes: 90, expires: now + 21 * day,
    version: 1, owner: false, member: false, accepted: false, done: [false, false],
  }
  assert.deepEqual(duo.view(code), preview)
  assert.deepEqual(duo.view(code, 'wrong'), preview)
  assert.deepEqual(owner, { ...preview, key, owner: true, member: true })
  assert.deepEqual(duo.create(spec, input), owner)
  assert.throws(() => duo.create(spec, { ...input, role: 0 }), { status: 409 })
  assert.throws(() => duo.create({ ...spec, game: 'different' }, input), { status: 409 })
  assert.equal(rooms.invitationType(code, now), 'duo')
  const pass = rooms.arcade.issue()
  assert.deepEqual(rooms.arcade.invite(pass.key, code, rooms.invitationType), { type: 'duo' })
  assert.throws(() => rooms.arcade.invite(pass.key, code), { status: 404 })
  assert.equal(duo.view(code).accepted, false)
  const guest = duo.act(code, undefined, accept)
  assert.notEqual(guest.key, key)
  assert.match(guest.key, /^[\w-]{32}$/)
  assert.deepEqual(guest, { ...preview, member: true, version: 2, accepted: true, key: guest.key })
  assert.deepEqual(duo.act(code, undefined, accept), guest)
  assert.deepEqual(duo.act(code, guest.key, accept), guest)
  for (const bearer of [undefined, key, guest.key]) {
    const view = duo.view(code, bearer)
    assert.equal(view.owner, bearer === key)
    assert.equal(view.member, !!bearer)
    for (const secret of [key, guest.key, input.requestId, accept.requestId, 'hidden'])
      assert.ok(!JSON.stringify(view).includes(secret))
  }
})

test('the schedule, note and required identifiers are validated before creating or joining', (t) => {
  const { duo } = setup(t)
  for (const bad of [
    { requestId: undefined }, { requestId: 'abc' }, { requestId: '!'.repeat(32) },
    { role: '1' }, { role: 2 }, { role: false }, { start: now }, { start: now + 1 },
    { start: now + 14 * day + 60000 }, { start: null }, { start: String(input.start) },
    { minutes: 75 }, { minutes: '90' }, { note: ['hello'] }, { note: '가'.repeat(51) },
    { note: 'a\x01b' }, { note: '이름\u202e변경' },
  ]) assert.throws(() => duo.create(spec, { ...input, ...bad }), { status: 400 })
  assert.throws(() => duo.create(spec, null), { status: 400 })
  const edge = duo.create(spec, { ...input, note: '가'.repeat(50), start: now + 14 * day })
  assert.equal(edge.note.length, 50)
  for (const bad of [{ version: undefined }, { version: '1' }, { requestId: undefined }, { requestId: 'x' }])
    assert.throws(() => duo.act(edge.code, null, { ...accept, ...bad }), { status: 400 })
  for (const bad of [undefined, ['bad'], 'bad', 'x'.repeat(9)])
    assert.throws(() => duo.view(bad), { status: 404 })
})

test('only the two members can change their own roles and only the owner can revoke the link', (t) => {
  const { duo, invitationType } = setup(t)
  const { code, key } = duo.create(spec, input)
  const act = (bearer, action) => duo.act(code, bearer, action)
  assert.throws(() => act(key, accept), { status: 403 })
  assert.throws(() => act(null, { ...accept, requestId: input.requestId }), { status: 403 })
  assert.throws(() => act(null, { ...accept, version: 2 }), { status: 409 })
  assert.throws(() => act(key, { ...done, version: 1 }), { status: 409 })
  assert.throws(() => act(null, { ...done, version: 1 }), { status: 403 })
  const guest = act(null, accept).key
  assert.throws(() => act(null, { ...accept, requestId: 'c'.repeat(32) }), { status: 409 })
  assert.throws(() => act(key, accept), { status: 403 })
  assert.throws(() => act('x'.repeat(32), accept), { status: 403 })
  assert.throws(() => act(null, done), { status: 403 })
  assert.throws(() => act(accept.requestId, done), { status: 403 })
  assert.throws(() => act(key, { ...done, done: 'false' }), { status: 400 })
  assert.throws(() => act(guest, { action: 'close', version: 2 }), { status: 403 })
  const first = act(key, { ...done, role: 0 })
  assert.deepEqual(first.done, [false, true])
  assert.equal(first.key, undefined)
  assert.equal(first.version, 3)
  assert.throws(() => act(guest, done), { status: 409 })
  assert.deepEqual(act(key, { ...done, version: 3 }), first)
  const both = act(guest, { ...done, version: 3, role: 1 })
  assert.deepEqual(both.done, [true, true])
  assert.equal(both.key, undefined)
  assert.deepEqual(act(guest, { ...done, version: 4, done: false }).done, [false, true])
  assert.throws(() => act(key, { action: 'close', version: 4 }), { status: 409 })
  assert.deepEqual(act(key, { action: 'close', version: 5 }), { closed: true })
  assert.equal(invitationType(code, now), undefined)
  assert.throws(() => duo.view(code, guest), { status: 404 })
  assert.throws(() => act(null, accept), { status: 404 })
})

test('both roles survive a restart and expire after 21 days even before cleanup', async (t) => {
  let time = now
  t.mock.method(Date, 'now', () => time)
  const dir = await mkdtemp(join(tmpdir(), 'the-one-duo-'))
  const file = join(dir, 'rooms.sqlite')
  let rooms = openRooms(file)
  t.after(async () => {
    rooms.close()
    await rm(dir, { recursive: true, force: true })
  })
  const proposal = { ...input, role: 0, note: undefined }
  const owner = rooms.duo.create(spec, proposal)
  const guest = rooms.duo.act(owner.code, null, accept)
  rooms.close()
  rooms = openRooms(file)
  time = owner.expires - 1
  assert.equal(rooms.duo.create(spec, proposal).key, owner.key)
  assert.equal(rooms.duo.act(owner.code, null, accept).key, guest.key)
  const update = rooms.duo.act(owner.code, guest.key, done)
  assert.deepEqual(update.done, [false, true])
  assert.equal(update.note, '')
  assert.equal(update.expires, now + 21 * day)
  time++
  assert.equal(rooms.invitationType(owner.code, time), undefined)
  assert.throws(() => rooms.duo.view(owner.code, owner.key), { status: 404 })
  assert.throws(() => rooms.duo.act(owner.code, null, accept), { status: 404 })
  rooms.clean()
  time = now
  assert.throws(() => rooms.duo.view(owner.code), { status: 404 })
})
