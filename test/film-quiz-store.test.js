import { test } from 'node:test'
import assert from 'node:assert/strict'
import { DatabaseSync } from 'node:sqlite'
import { mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { openRooms } from '../rooms.js'

const now = Date.parse('2026-12-28T04:00:00Z')
const day = 86400000
const spec = {
  week: '2026-12-27', slug: 'film-question', anchor: 'favorite-film',
  choices: ['first', 'second', 'third'], correct: 2,
}
const request = 'r'.repeat(32)
const a = 'a'.repeat(32)
const b = 'b'.repeat(32)

function setup(t) {
  t.mock.method(Date, 'now', () => now)
  const rooms = openRooms(':memory:')
  t.after(() => rooms.close())
  return rooms.filmQuiz
}

test('a film quiz retries creation without sharing credentials or opening the tally', (t) => {
  const quiz = setup(t)
  const created = quiz.create({ ...spec, nickname: 'not retained' }, request)
  const { id, key, expires } = created
  assert.match(id, /^[a-z0-9]{12}$/)
  assert.match(key, /^[\w-]{32}$/)
  assert.equal(expires, now + 14 * day)
  assert.deepEqual(created, { id, key, expires })
  assert.deepEqual(quiz.create(spec, request), created)
  assert.throws(() => quiz.create({ ...spec, correct: 1 }, request), { status: 409 })
  const preview = { id, expires, spec, owner: false, counts: null, pick: null }
  assert.deepEqual(quiz.view(id), preview)
  assert.deepEqual(quiz.view(id, request), preview)
  assert.deepEqual(quiz.view(id, a), preview)
  assert.deepEqual(quiz.view(id, key), { ...preview, owner: true, counts: [0, 0, 0] })
})

test('each voter can retry one pick, see the totals and see only their own choice', (t) => {
  const quiz = setup(t)
  const { id, key } = quiz.create(spec, request)
  assert.throws(() => quiz.answer(id, key, 2), { status: 403 })
  const first = quiz.answer(id, a, 0)
  assert.equal(first.pick, 0)
  assert.deepEqual(first.counts, [1, 0, 0])
  assert.deepEqual(quiz.answer(id, a, 0), first)
  assert.deepEqual(quiz.view(id, a), first)
  assert.throws(() => quiz.answer(id, a, 1), { status: 409 })
  assert.equal(quiz.view(id, b).counts, null)
  const second = quiz.answer(id, b, 2)
  assert.equal(second.pick, 2)
  assert.deepEqual(second.counts, [1, 0, 1])
  assert.deepEqual(quiz.answer(id, a, 0), { ...first, counts: second.counts })
  assert.deepEqual(quiz.view(id, key).counts, second.counts)
  assert.equal(quiz.view(id, key).pick, null)
  assert.equal(quiz.view(id).counts, null)
  for (const bearer of [undefined, key, a, b]) {
    const data = JSON.stringify(quiz.view(id, bearer))
    for (const secret of [request, key, a, b]) assert.ok(!data.includes(secret))
  }
  assert.throws(() => quiz.close(id, a), { status: 403 })
  assert.throws(() => quiz.close(id), { status: 403 })
  assert.deepEqual(quiz.close(id, key), { closed: true })
  assert.throws(() => quiz.view(id, key), { status: 404 })
  assert.throws(() => quiz.answer(id, b, 2), { status: 404 })
})

test('only a valid quiz, voter and choice are stored, including two-choice quizzes', (t) => {
  const quiz = setup(t)
  for (const bad of [undefined, null, 'short', '*'.repeat(32)])
    assert.throws(() => quiz.create(spec, bad), { status: 400 })
  for (const bad of [
    { week: 'now' }, { slug: '' }, { anchor: null }, { choices: ['a'], correct: 0 },
    { choices: ['a', 'b', 'a'] }, { choices: ['a', 'b', 'c', 'd'] }, { choices: ['a', 2, 'b'] },
    { correct: '2' }, { correct: -1 }, { correct: 3 },
  ]) assert.throws(() => quiz.create({ ...spec, ...bad }, request), { status: 400 })
  const { id, key } = quiz.create({ ...spec, choices: ['a', 'b'], correct: 0 }, request)
  for (const bad of [undefined, ['bad'], 'wrong', 'X'.repeat(12)])
    assert.throws(() => quiz.view(bad), { status: 404 })
  for (const bad of [undefined, null, [], 'short', '*'.repeat(32)])
    assert.throws(() => quiz.answer(id, bad, 0), { status: 403 })
  for (const bad of [undefined, null, '1', -1, 0.5, 2, false])
    assert.throws(() => quiz.answer(id, a, bad), { status: 400 })
  assert.deepEqual(quiz.view(id, key).counts, [0, 0])
  assert.deepEqual(quiz.answer(id, a, 1).counts, [0, 1])
})

test('restart preserves votes, while close and expiry remove only the matching quiz and its answers', async (t) => {
  let time = now
  t.mock.method(Date, 'now', () => time)
  const dir = await mkdtemp(join(tmpdir(), 'the-one-film-quiz-'))
  const file = join(dir, 'rooms.sqlite')
  let rooms = openRooms(file)
  t.after(async () => {
    rooms.close()
    await rm(dir, { recursive: true, force: true })
  })
  const one = rooms.filmQuiz.create(spec, request)
  rooms.filmQuiz.answer(one.id, a, 0)
  rooms.close()
  rooms = openRooms(file)
  time += day
  const quiz = rooms.filmQuiz
  assert.deepEqual(quiz.create(spec, request), one)
  assert.equal(quiz.view(one.id, a).pick, 0)
  const two = quiz.create(spec, 's'.repeat(32))
  const three = quiz.create(spec, 't'.repeat(32))
  quiz.answer(two.id, a, 1)
  quiz.answer(three.id, a, 2)
  assert.deepEqual(rooms.activeWeeks(), [])
  assert.deepEqual(quiz.activeWeeks(), [spec.week])
  const archived = quiz.create({ ...spec, week: '2026-12-06' }, 'u'.repeat(32))
  assert.deepEqual(quiz.activeWeeks(), ['2026-12-06', spec.week])
  quiz.close(archived.id, archived.key)
  assert.deepEqual(quiz.activeWeeks(), [spec.week])
  const db = new DatabaseSync(file, { readOnly: true })
  try {
    const voters = db.prepare('SELECT voter FROM film_answers')
    const count = db.prepare('SELECT COUNT(*) AS n FROM film_quizzes')
    const stored = new Set(voters.all().map((entry) => entry.voter))
    assert.equal(stored.size, 3)
    assert.ok(!stored.has(a))
    quiz.close(two.id, two.key)
    assert.equal(count.get().n, 2)
    assert.equal(voters.all().length, 2)
    time = one.expires
    assert.throws(() => quiz.view(one.id, one.key), { status: 404 })
    assert.throws(() => quiz.answer(one.id, a, 0), { status: 404 })
    rooms.clean()
    assert.equal(count.get().n, 1)
    assert.equal(voters.all().length, 1)
    assert.deepEqual(quiz.view(three.id, three.key).counts, [0, 0, 1])
    time = three.expires
    assert.deepEqual(quiz.activeWeeks(), [])
    quiz.clean()
    assert.equal(count.get().n, 0)
    assert.equal(voters.all().length, 0)
  } finally {
    db.close()
  }
})
