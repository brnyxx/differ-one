import { test } from 'node:test'
import assert from 'node:assert/strict'
import { once } from 'node:events'
import { mkdtemp, rm } from 'node:fs/promises'
import { join } from 'node:path'
import { tmpdir } from 'node:os'
import { aiServices } from '../public/ai.js'
import { createCatalog } from '../match.js'
import { filmBook, filmSpec } from '../film-quiz.js'
import { makeServer, openStore } from '../server.js'
import { openRooms } from '../rooms.js'

const site = 'https://example.org'
const week = '2026-11-29'
const slug = 'film-korean-best-general-6'
const guest = 'v'.repeat(32)
const requestId = 'a'.repeat(32)
const reply = { target: '바다', anchor: '섬' }
const form = { week, title: '강', variant: 0, requestId, question: slug }

function fixture(more = {}) {
  // With 강 the three choices occur 3, 1 and 0 times. With 섬 they
  // occur 2, 0 and 1 times. No other anchor can make 들 the answer.
  const hits = {
    강: [0, 1, 2, 3, 4, 5, 10, 11],
    들: [0, 1, 2],
    산: [3, 8, 9],
    바다: [6, 7, 12],
    섬: [0, 1, 6, 10, 11, 13, 14],
    ...more,
  }
  const dates = ['2026-11-08', '2026-11-15', '2026-11-22', week]
  const items = Object.entries(hits).map(([name, list]) => ({
    name, id: name, slug: name, n: list.length, d: 24,
    by: aiServices.map((ai, i) => [ai, list.filter((hit) => hit % 6 === i).length, 4]),
  }))
  return {
    week, questions: { [slug]: { slug, week, from: dates[0], text: '가족 영화 추천', items } },
    answerWeeks: dates.map((date, n) => ({
      slug, week: date,
      services: aiServices.map((_, i) => Object.keys(hits).filter((name) => hits[name].includes(n * 6 + i))),
    })),
  }
}

async function start(t, store, rooms) {
  const server = makeServer(store, rooms, site)
  server.listen(0, '127.0.0.1')
  await once(server, 'listening')
  t.after(() => server.close())
  return async (path, status, body, key) => {
    const res = await fetch('http://127.0.0.1:' + server.address().port + path, {
      method: body ? 'POST' : 'GET',
      headers: { origin: site, 'Content-Type': 'application/json',
        ...(key ? { Authorization: 'Bearer ' + key } : {}) },
      body: body && JSON.stringify(body),
    })
    assert.equal(res.status, status, path)
    return path.startsWith('/api/') ? res.json() : res.text()
  }
}

async function current(t, more) {
  const snapshot = fixture(more)
  const catalog = createCatalog(snapshot)
  const rooms = openRooms(':memory:')
  t.after(() => rooms.close())
  const request = await start(t, { snapshot, catalog: () => catalog }, rooms)
  const source = filmSpec(catalog.movie, filmBook(catalog.movie).pool.get(form.title)[0])
  return { rooms, request, source }
}

test('a public reply keeps exact question and order, with a new unique answer and idempotent creation', async (t) => {
  const { rooms, request, source } = await current(t)
  const { choices } = source
  const body = { ...form, choices, reply }
  const created = await request('/api/film', 201, body)
  assert.deepEqual(await request('/api/film', 201, body), created)
  assert.deepEqual(rooms.filmQuiz.view(created.id).spec, {
    week, slug, anchor: reply.anchor, choices, correct: choices.indexOf(reply.target),
  })
  const result = await request('/api/film/' + created.id, 200, undefined, created.key)
  assert.equal(result.answer.correct, choices.indexOf('바다'))
  assert.deepEqual(result.answer.hits[result.answer.correct], [{ week: '2026-11-15', ai: aiServices[0] }])
  assert.equal(result.replies[result.answer.correct], null)
  assert.equal(result.replies[choices.indexOf('산')].anchor.slug, '강')
  assert.equal(result.replies[choices.indexOf('산')].answer.correct, choices.indexOf('산'))
  // The request ID cannot be replayed with a different payload.
  await request('/api/film', 409, form)
})

test('reject missing or altered source fields, duplicate choices, original answer and impossible target', async (t) => {
  const { request, source } = await current(t)
  const { choices } = source
  const original = { ...form, choices, reply }
  for (const change of [
    { variant: 1 }, { variant: '0' }, { choices: null }, { choices: [...choices, '강'] },
    { choices: [choices[0], choices[0], choices[2]] }, { question: undefined }, { title: [] },
    { reply: null }, { reply: {} }, { requestId: 'x' }, { reply: { ...reply, target: '누락' } },
    { reply: { ...reply, target: '산' } }, { reply: { ...reply, target: '들' } },
    { parentId: 'a'.repeat(12), reply: undefined },
  ]) await request('/api/film', 400, { ...original, ...change })
  for (const change of [
    { choices: [...choices].reverse() }, { title: '다른-영화' }, { question: 'other' },
    { reply: { ...reply, anchor: '다른-영화' } }, { week: '2026-10-04' },
  ]) {
    const error = await request('/api/film', 409, { ...original, ...change })
    assert.equal(error.reason, 'week_changed')
  }
  await request('/api/film', 404, { ...original, parentId: 'a'.repeat(12) }, guest)
})

test('private replies require a vote or ownership and do not reveal or inherit a vote, key or link', async (t) => {
  const { rooms, request, source } = await current(t)
  const parent = await request('/api/film', 201, { ...form, choices: [...source.choices].reverse() })
  const api = '/api/film/' + parent.id
  const { spec } = rooms.filmQuiz.view(parent.id)
  const body = { ...form, choices: spec.choices, requestId: 'b'.repeat(32), parentId: parent.id, reply }
  const html = await request('/film/share/' + parent.id, 200)
  assert.doesNotMatch(html, /"(answer|correct|replies|hits|counts)":/)
  assert.ok(!html.includes(parent.key))
  for (const key of [undefined, guest]) {
    const preview = await request(api, 200, undefined, key)
    assert.deepEqual(Object.keys(preview).sort(), ['counts', 'expires', 'owner', 'pick'])
    assert.equal(preview.counts, null)
    await request('/api/film', 403, body, key)
  }
  const owner = await request(api, 200, undefined, parent.key)
  assert.equal(owner.answer.correct, spec.correct)
  assert.equal(owner.replies[spec.correct], null)
  for (const key of [guest, parent.key]) {
    const hint = await request(api + '?clue=1', 200, undefined, key)
    assert.deepEqual(Object.keys(hint), ['clue'])
  }
  const pick = { action: 'pick', index: 0 }
  await request(api + '?clue=1', 405, pick, guest)
  await request('/api/film', 403, body, guest)
  const vote = await request(api, 200, pick, guest)
  assert.deepEqual(vote.replies, owner.replies)
  assert.deepEqual(vote, await request(api, 200, undefined, guest))
  assert.deepEqual(vote.counts, [1, 0, 0])
  await request('/api/film', 409, { ...body, choices: [...body.choices].reverse() }, guest)
  await request('/api/film', 409, { ...body, week: '2026-11-22' }, guest)
  const child = await request('/api/film', 201, body, guest)
  assert.deepEqual(await request('/api/film', 201, body, guest), child)
  const byOwner = await request('/api/film', 201, { ...body, requestId: 'c'.repeat(32) }, parent.key)
  assert.equal(new Set([parent.id, child.id, byOwner.id]).size, 3)
  assert.equal(new Set([parent.key, child.key, byOwner.key, guest]).size, 4)
  const childApi = '/api/film/' + child.id
  for (const key of [parent.key, guest]) {
    const view = await request(childApi, 200, undefined, key)
    assert.deepEqual([view.owner, view.pick, view.counts, view.answer, view.replies],
      [false, null, null, undefined, undefined])
  }
  const childView = rooms.filmQuiz.view(child.id, child.key)
  assert.deepEqual(childView.counts, [0, 0, 0])
  assert.deepEqual(childView.spec, { ...spec, anchor: reply.anchor, correct: spec.choices.indexOf(reply.target) })
  assert.deepEqual(rooms.filmQuiz.view(parent.id).spec, spec)
  assert.deepEqual(await request(api, 200, undefined, guest), vote)
  await request(api, 200, { action: 'close' }, parent.key)
  await request('/api/film', 404, body, guest)
  assert.equal((await request(childApi, 200, undefined, child.key)).owner, true)
})

test('an archived reply keeps the original week through cleanup and restart until the new invitation expires', async (t) => {
  const dir = await mkdtemp(join(tmpdir(), 'film-reply-'))
  const file = join(dir, 'rooms.sqlite')
  let rooms = openRooms(file)
  t.after(async () => { rooms.close(); await rm(dir, { recursive: true, force: true }) })
  const store = await openStore(dir, rooms, fixture())
  const { movie } = store.catalog()
  const { choices } = filmSpec(movie, filmBook(movie).pool.get(form.title)[0])
  const request = await start(t, store, rooms)
  await store.replace({ week: '2026-12-27', questions: {} })
  await store.cleanup()
  assert.equal(store.catalog(week), undefined)
  assert.equal(store.programme(week).movie, movie)
  await request('/api/film', 409, { ...form, choices })
  const invited = await request('/api/film', 201, { ...form, choices, reply })
  const later = { week: '2027-01-03', questions: {} }
  await store.replace(later)
  await store.cleanup()
  assert.equal(store.programme(week).movie, movie)
  const view = await request('/api/film/' + invited.id, 200, undefined, invited.key)
  assert.equal(view.answer.correct, choices.indexOf('바다'))
  const back = { ...form, title: '섬', choices, requestId: 'z'.repeat(32),
    parentId: invited.id, reply: { target: '산', anchor: '강' } }
  await request('/api/film', 409, { ...back, week: later.week }, invited.key)
  const returned = await request('/api/film', 201, back, invited.key)
  assert.equal(rooms.filmQuiz.view(returned.id).spec.week, week)
  rooms.close()
  rooms = openRooms(file)
  const reopened = await openStore(dir, rooms, later)
  const again = await start(t, reopened, rooms)
  assert.equal((await again('/api/film/' + returned.id, 200, undefined, returned.key)).answer.correct,
    choices.indexOf('산'))
  t.mock.method(Date, 'now', () => returned.expires + 1)
  await reopened.cleanup()
  assert.equal(reopened.programme(week), undefined)
  await again('/api/film', 409, { ...form, choices, reply })
})

test('the comparison discloses the host pick only after voting and does not count it as a vote', async (t) => {
  const { rooms, request, source } = await current(t)
  const body = { ...form, choices: source.choices, hostPick: 0, ordered: true }
  for (const change of [{ hostPick: -1 }, { hostPick: 3 }, { hostPick: '1' },
    { ordered: false }, { ordered: undefined }, { variant: 1 }, { reply }, { deliver: true }])
    await request('/api/film', 400, { ...body, ...change })
  await request('/api/film', 409, { ...body, choices: body.choices.toReversed() })
  const invite = await request('/api/film', 201, body)
  assert.deepEqual(await request('/api/film', 201, body), invite)
  await request('/api/film', 409, { ...body, hostPick: 1 })
  assert.deepEqual(rooms.filmQuiz.view(invite.id).spec, { ...source, hostPick: 0 })
  const api = '/api/film/' + invite.id
  const html = await request('/film/share/' + invite.id, 200)
  assert.doesNotMatch(html, /"(hostPick|answer|replies|counts|correct|trail)":/)
  assert.equal((await request(api, 200, undefined, invite.key)).hostPick, 0)
  for (const path of [api, api + '?clue=1']) assert.ok(!('hostPick' in await request(path, 200, undefined, guest)))
  const voted = await request(api, 200, { action: 'pick', index: 2 }, guest)
  assert.deepEqual([voted.hostPick, voted.pick, voted.counts], [0, 2, [0, 0, 1]])
  assert.ok(!('hostPick' in await request(api, 200, undefined, 'z'.repeat(32))))
})

test('a reply reaches only the author, supports three distinct answers and never forwards a previous vote', async (t) => {
  const { request, source } = await current(t, { 숲: [0, 6, 7, 13, 15] })
  const { choices } = source
  const posted = await request('/api/film', 201, { ...form, choices, hostPick: 0, ordered: true })
  const api = '/api/film/' + posted.id
  const first = { ...form, choices, parentId: posted.id, deliver: true, reply, requestId: 'b'.repeat(32) }
  for (const key of [guest, posted.key, undefined]) await request('/api/film', 403, first, key)
  await request(api, 200, { action: 'pick', index: 1 }, guest)
  const letter = await request('/api/film', 201, first, guest)
  assert.deepEqual(await request('/api/film', 201, first, guest), letter)
  await request('/api/film', 409, { ...first, requestId: 'c'.repeat(32) }, guest)
  const received = await request(api, 200, undefined, posted.key)
  assert.deepEqual(received.inbox, [letter.id])
  assert.ok(!JSON.stringify(received).includes(letter.key))
  const copy = await request(api, 200, undefined, guest)
  assert.equal(copy.sent, letter.id)
  assert.ok(!copy.inbox)
  const other = await request(api, 200, { action: 'pick', index: 1 }, 'x'.repeat(32))
  assert.ok(!other.sent && !other.inbox)
  assert.ok(!JSON.stringify(other).includes(letter.id))
  const next = '/api/film/' + letter.id
  assert.ok(!JSON.stringify(await request(next, 200, undefined, guest)).includes('trail'))
  const back = 'w'.repeat(32)
  const answer = await request(next, 200, { action: 'pick', index: 0 }, back)
  assert.ok(!JSON.stringify(answer).includes(posted.id))
  assert.ok(!('hostPick' in answer))
  assert.deepEqual(answer.trail.map((r) => r.anchor.slug), ['강'])
  const second = { ...first, requestId: 'd'.repeat(32), parentId: letter.id, title: '섬' }
  await request('/api/film', 409, { ...second, reply: { target: '산', anchor: '강' } }, back)
  const last = await request('/api/film', 201, { ...second, reply: { target: '들', anchor: '숲' } }, back)
  const finish = await request('/api/film/' + last.id, 200, { action: 'pick', index: 2 }, 'y'.repeat(32))
  assert.deepEqual(finish.trail.map((r) => r.anchor.slug), ['강', '섬'])
  assert.equal(new Set([...finish.trail.map((r) => r.answer.correct), finish.answer.correct]).size, 3)
  assert.deepEqual((await request(next, 200, undefined, letter.key)).inbox, [last.id])
  await request(next, 200, { action: 'close' }, letter.key)
  assert.ok(!('inbox' in await request(api, 200, undefined, posted.key)))
  assert.ok(!('sent' in await request(api, 200, undefined, guest)))
  assert.ok(!('trail' in await request('/api/film/' + last.id, 200, undefined, last.key)))
})
