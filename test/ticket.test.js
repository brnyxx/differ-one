import { test } from 'node:test'
import assert from 'node:assert/strict'
import { once } from 'node:events'
import { mkdtemp, rm } from 'node:fs/promises'
import { join } from 'node:path'
import { tmpdir } from 'node:os'
import { aiServices } from '../public/ai.js'
import { letterBody, record } from '../public/arcade/ticket-view.js'
import { createCatalog } from '../match.js'
import { ticketDeck, envelopePath, ticketPath } from '../ticket-pairs.js'
import { makeServer } from '../server.js'
import { openRooms } from '../rooms.js'

const sender = 'S'.repeat(32)
const guest = 'R'.repeat(32)
const other = 'V'.repeat(32)
const first = 'film-japanese-best-general'
const second = 'film-japanese-best-general-2'
const week = '2026-12-27'
const note = '바쁘게 지내느라 잊었던 우리 동네가 생각나서.'
const reply = '우리 다음 주에 거기 갈까?'
const origin = 'https://example.org'

function fixture({ a = 19, b = 1, c = 5, d = 21 } = {}) {
  const item = (name, n) => ({
    name, id: name, slug: name, n, d: 24,
    by: aiServices.map((ai, i) => [ai, Math.max(0, Math.min(n - i * 4, 4)), 4]).filter(([, n]) => n),
  })
  const question = (slug, text, x, y) => ({
    week, from: '2026-12-06', category: 'content-film-japanese', text, slug,
    items: [item('솔밭', x), item('뒷골목', y)],
  })
  return { week, questions: {
    [first]: question(first, '잔잔한 일본 영화 추천해 줘', a, b),
    [second]: question(second, '일본 멜로 추천해 줘', c, d),
  } }
}

const deckOf = (snapshot) => ticketDeck(createCatalog(snapshot).movie)
const mail = (deck) => ({ week, pair: deck.pairs[0].id, choice: 1, question: deck.pairs[0].questions[1].slug, movie: deck.pairs[0].movies[1].slug, note })

test('two real positive observations in both questions and a four-answer gap on each side are required', () => {
  const deck = deckOf(fixture())
  assert.deepEqual(deck.stats, { questions: 2, names: 2, multiple: 2, turns: 1, strong: 1, minGap: 4, total: 1, films: 2 })
  const pair = deck.pairs[0]
  assert.deepEqual(pair.questions.map((q) => q.counts), [[19, 1], [5, 21]])
  assert.equal(pair.swing, 34)
  assert.equal(pair.min, 16)
  assert.equal(deckOf(fixture({ a: 5 })).pairs.length, 1)
  assert.equal(deckOf(fixture({ a: 4 })).pairs.length, 0)
  assert.equal(deckOf(fixture({ a: 22, b: 2, c: 12, d: 3 })).stats.turns, 0)
  const switched = deckOf(fixture({ a: 5, b: 1 }))
  assert.equal(switched.pairs[0].id, pair.id)
  assert.deepEqual(switched.pairs[0].movies.map((m) => m.name), ['뒷골목', '솔밭'])
  for (const update of [
    (q) => q.items.pop(), (q) => { q.items[0].n++ }, (q) => { q.items[0].d = 23 },
    (q) => { q.items[0].by[0][2] = 5 }, (q) => { q.items[0].by[0][0] = 'unknown' },
    (q) => { q.items[0].by[0][0] = q.items[0].by[1][0] },
    (q) => { q.from = '2026-12-13' },
    (q) => { q.category = 'another-kind' },
    (q) => q.items.push({ ...q.items[0], name: '솔밭 (2012년 영화)', slug: '솔밭2', id: '솔밭2' }),
  ]) {
    const snapshot = fixture()
    update(snapshot.questions[first])
    assert.equal(deckOf(snapshot).pairs.length, 0, update.toString())
  }
})

test('three possible questions still produce one pair using its strongest measured opposition', () => {
  const data = fixture()
  const extra = 'japanese-films-all-time-ko'
  data.questions[extra] = { ...fixture({ a: 1, b: 24 }).questions[first], slug: extra }
  const deck = deckOf(data)
  assert.equal(deck.pairs.length, 1)
  assert.deepEqual(deck.pairs[0].questions.map((q) => q.slug), [extra, first])
  assert.deepEqual(deck.pairs[0].questions.map((q) => q.counts), [[24, 1], [1, 19]])
})

test('an immutable, expiring invitation survives a restart and only the two original browsers see the reply', async (t) => {
  const dir = await mkdtemp(join(tmpdir(), 'movie-mail-'))
  const path = join(dir, 'mail.sqlite')
  let rooms = openRooms(path)
  t.after(async () => { rooms.close(); await rm(dir, { recursive: true }) })
  const movie = createCatalog(fixture()).movie
  const body = mail(ticketDeck(movie))
  const reversed = createCatalog(fixture({ a: 5, b: 1 })).movie
  assert.throws(() => rooms.tickets.create(reversed, sender, body), { status: 409 })
  const saved = rooms.tickets.create(movie, sender, body)
  assert.equal(saved.role, 'sender')
  assert.equal(saved.note, note)
  assert.equal(saved.choice, 1)
  assert.equal(saved.answered, false)
  rooms.close()
  rooms = openRooms(path)
  assert.deepEqual(rooms.tickets.view(saved.id, sender), saved)
  const newMovie = { ...movie, week: '2027-01-03' }
  assert.deepEqual(rooms.tickets.create(newMovie, sender, body), saved)
  assert.throws(() => rooms.tickets.create(newMovie, other, body), { status: 409 })
  assert.throws(() => rooms.tickets.create(movie, sender, { ...body, choice: 0 }), { status: 409 })
  const respond = (key, text = reply) => rooms.tickets.change(saved.id, key, { action: 'reply', reply: text })
  assert.throws(() => respond(sender), { status: 403 })
  const received = respond(guest)
  assert.equal(received.role, 'recipient')
  assert.deepEqual(respond(guest), received)
  assert.throws(() => respond(other), { status: 409 })
  assert.throws(() => respond(guest, '바꿔요.'), { status: 409 })
  assert.throws(() => rooms.tickets.change(saved.id, other, { action: 'retract' }), { status: 403 })
  assert.equal(rooms.tickets.view(saved.id, sender).reply, reply)
  assert.equal(rooms.tickets.view(saved.id, other).answered, true)
  assert.equal(rooms.tickets.view(saved.id, other).reply, undefined)
  assert.equal(rooms.tickets.view(saved.id).reply, undefined)
  assert.equal(rooms.tickets.change(saved.id, guest, { action: 'retract' }).answered, false)
  assert.equal(rooms.tickets.view(saved.id, sender).reply, undefined)
  assert.equal(respond(other).reply, reply)
  assert.equal(rooms.tickets.view(saved.id, guest).reply, undefined)
  rooms.tickets.clean(saved.expires)
  assert.equal(rooms.tickets.exists(saved.id), false)
  assert.throws(() => rooms.tickets.view(saved.id, guest), { status: 404 })
})

async function start(t, snapshot = fixture()) {
  const catalog = createCatalog(snapshot)
  const rooms = openRooms(':memory:')
  const server = makeServer({ snapshot, catalog: () => catalog }, rooms, origin)
  server.listen(0, '127.0.0.1')
  await once(server, 'listening')
  t.after(() => { server.close(); rooms.close() })
  const request = async (path, status, payload, key) => {
    const response = await fetch('http://127.0.0.1:' + server.address().port + path, {
      method: payload ? 'POST' : 'GET', body: payload && JSON.stringify(payload),
      headers: { origin, 'content-type': 'application/json', ...(key ? { authorization: 'Bearer ' + key } : {}) },
    })
    assert.equal(response.status, status, path)
    return path.startsWith('/api/') ? response.json() : response.text()
  }
  return { request, deck: ticketDeck(catalog.movie) }
}

test('the mail API derives all four counts and the two titles on the server and checks each mutation', async (t) => {
  const { request, deck } = await start(t)
  const form = mail(deck)
  for (const fields of [{ choice: '0' }, { choice: 2 }, { note: ' ' }, { note: '어'.repeat(73) },
    { note: '눈\u202e꽃' }, { note: '!!!' }, { note: null }])
    await request('/api/ticket', 400, { ...form, ...fields }, sender)
  await request('/api/ticket', 400, form)
  await request('/api/ticket', 409, { ...form, pair: 'unknown' }, sender)
  await request('/api/ticket', 409, { ...form, question: first }, sender)
  await request('/api/ticket', 409, { ...form, movie: deck.pairs[0].movies[0].slug }, sender)
  const data = { ...form, counts: [0, 24], names: ['내 영화'], expires: 99999 }
  const created = await request('/api/ticket', 201, data, sender)
  assert.deepEqual(created.pair, deck.pairs[0])
  assert.equal(JSON.stringify(created).includes(sender), false)
  const path = '/api/ticket/' + created.id
  const sealed = await request(path, 200)
  assert.equal(sealed.role, 'guest')
  assert.equal(sealed.prompts.length, 2)
  for (const key of ['pair','note','reply','reaction','choice']) assert.equal(sealed[key], undefined)
  const open = await request(path + '?open=1', 200)
  assert.equal(open.note, note)
  assert.equal(open.answered, false)
  assert.equal((await request(path, 200, undefined, sender)).answered, false)
  await request(path, 400, { action: 'reply', reply, question: 'unavailable' }, guest)
  await request(path, 403, { action: 'close' }, guest)
  const answer = await request(path, 200, { action: 'reply', reply, question: first }, guest)
  assert.equal(answer.reaction, 0)
  assert.equal((await request(path + '?open=1', 200)).reply, undefined)
  assert.equal((await request(path + '?open=1', 200, undefined, other)).reaction, undefined)
  const sent = await request(path, 200, undefined, sender)
  assert.equal(sent.reply, reply)
  assert.equal(sent.reaction, 0)
  await request(path, 409, { action: 'reply', reply, question: second }, guest)
  await request(path, 200, { action: 'retract' }, guest)
  assert.equal((await request(path, 200, undefined, sender)).reaction, undefined)
  const anonymous = await request(path, 200, { action: 'reply', reply }, other)
  assert.equal(anonymous.reaction, null)
  await request(path, 200, { action: 'close' }, sender)
  await request(path, 404)
})

test('completed letters keep both notes before the four counts and show only a shared choice', () => {
  const pair = deckOf(fixture()).pairs[0]
  const draft = { pair, week, choice: 1, note }
  assert.match(letterBody(draft), /class="mt-opener"/)
  const complete = letterBody({ ...draft, reply, reaction: 0 })
  const alone = letterBody({ ...draft, reply, reaction: null })
  for (const html of [complete, alone]) {
    assert.ok(html.includes(note) && html.includes(reply))
    assert.ok(html.indexOf(note) < html.indexOf(reply) && html.indexOf(reply) < html.indexOf('<table>'))
    assert.doesNotMatch(html, /mt-opener/)
    assert.deepEqual([...html.matchAll(/<td>(\d+)번/g)].map((m) => Number(m[1])), [21, 5, 1, 19])
    assert.ok(html.includes('GenRank API · ' + week))
  }
  assert.match(complete, /class="mt-reaction"/)
  assert.doesNotMatch(alone, /class="mt-reaction"/)
})

test('each public film pair is searchable and no personal content enters HTML or search indexes', async (t) => {
  const { request, deck } = await start(t)
  const pair = deck.pairs[0]
  const page = await request('/ticket', 200)
  assert.ok(page.includes('요즘 그 친구에게'))
  assert.ok(page.includes('src="/arcade/ticket-start.js"'))
  await request('/arcade/ticket-start.js', 200)
  assert.ok(page.includes('AI 6곳') && page.includes(week))
  assert.ok((page.match(/class="on"/g) || []).length === 20)
  assert.ok(!page.includes('game-picker') && !page.includes('player-pass') && !page.includes('noindex'))
  const path = ticketPath(pair)
  const single = await request(path, 200)
  assert.ok(single.includes('href="' + origin + path + '"'))
  for (const m of pair.movies) assert.ok(single.includes('/ko-kr/e/' + encodeURIComponent(m.slug)))
  for (const q of pair.questions) assert.ok(single.includes('/ko-kr/q/' + q.slug))
  assert.notEqual(single.match(/<title>([^<]+)</)[1], page.match(/<title>([^<]+)</)[1])
  const { id } = await request('/api/ticket', 201, { ...mail(deck), note: '</script>이 문장은 비공개' }, sender)
  await request('/api/ticket/' + id, 200, { action: 'reply', reply }, guest)
  const envelope = await request(envelopePath(id), 200)
  for (const hidden of ['이 문장은 비공개', reply, sender, guest, '솔밭', '뒷골목']) assert.ok(!envelope.includes(hidden))
  assert.ok(envelope.includes('noindex,nofollow'))
  assert.ok(envelope.includes('/share/movie-letter.png'))
  assert.ok(page.includes('/share/movie-ticket.png'))
  assert.ok((await request('/ticket/mail', 200)).includes('noindex,nofollow'))
  const map = await request('/sitemap.xml', 200)
  assert.ok(map.includes(origin + path))
  assert.ok(!map.includes(id) && !map.includes('/ticket/mail'))
  await request('/api/ticket/' + id, 200, { action: 'close' }, sender)
  assert.ok((await request(envelopePath(id), 404)).includes('14일'))
})

test('a quiet week without a reversal still explains what is missing and links to saved mail', async (t) => {
  const { request } = await start(t, fixture({ a: 3, b: 1 }))
  const page = await request('/ticket', 200)
  assert.ok(page.includes('지금은 짝을 이룬 영화가 없어요.') && page.includes('/ticket/mail'))
  assert.ok((await request('/ticket/aaabbbcccdddeeff', 404)).includes('지금 고를 수 없어요.'))
})


test('an aggregate flip can have six, zero or an intermediate number of individual flips', () => {
  function crossing(rows) {
    const data = fixture()
    for (const [i, q] of Object.values(data.questions).entries()) {
      for (const [j, item] of q.items.entries()) {
        item.by = aiServices.map((ai, k) => [ai, rows[k][2 * i + j], 4]).filter(([, n]) => n > 0)
        item.n = item.by.reduce((sum, [, n]) => sum + n, 0)
      }
      // Other titles establish all six service identities even at a double tie.
      q.items.push({ name: q.slug, slug: q.slug, id: q.slug, n: 6, d: 24, by: aiServices.map((ai) => [ai, 1, 4]) })
    }
    return deckOf(data).pairs[0]
  }
  const tie = crossing([[0,0,0,4],[2,0,2,1],[0,0,0,4],[0,0,1,2],[4,0,3,2],[4,1,2,0]])
  assert.equal(tie.proof.flips, 0)
  assert.deepEqual(tie.questions.map((q) => q.counts), [[10,1],[8,13]])
  const proof = record(tie, week)
  assert.match(proof, /표에서 이 세 곳 빼고 보기/)
  assert.equal(proof.match(/class="mt-zero"/g).length, 3)
  const sums = proof.split('class="mt-sums"')[1].split('</tbody>')[0]
  assert.deepEqual([...sums.matchAll(/<td>(.*?)<\/td>/g)].map((m) => m[1].replace(/<\/?b>/g, '')),
    ['10 / 1', '8 / 13', '10 / 1', '7 / 3'])
  // A positive tie is different from never naming either film.
  const equal = crossing([[1,1,0,4],[2,0,2,1],[1,1,0,4],[1,1,1,2],[4,0,3,2],[4,1,2,0]])
  assert.equal(equal.proof.flips, 0)
  assert.doesNotMatch(record(equal, week), /mt-subtotal/)
  // Withholding the only double-zero row does not account for this reversal.
  const partial = crossing([[0,0,0,4],[2,0,2,1],[1,1,0,4],[1,1,1,2],[4,0,3,2],[4,1,2,0]])
  assert.equal(partial.proof.flips, 0)
  assert.doesNotMatch(record(partial, week), /mt-subtotal/)
  const unanimous = [[4,0,0,4],[4,1,1,4],[4,0,0,3],[4,0,0,4],[4,1,2,4],[4,0,0,2]]
  assert.equal(crossing(unanimous).proof.flips, 6)
  assert.deepEqual(crossing(unanimous).questions.map((q) => q.counts), [[24,2],[3,21]])
  unanimous[1] = [0,1,4,1]
  assert.equal(crossing(unanimous).proof.flips, 6, 'a reversal in either direction counts')
  unanimous[1] = [0,1,0,1]
  assert.equal(crossing(unanimous).proof.flips, 5)
})
