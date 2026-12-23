import { test } from 'node:test'
import assert from 'node:assert/strict'
import { once } from 'node:events'
import { makeServer } from '../server.js'
import { topics } from '../topics.js'
import { createCatalog } from '../match.js'
import { openRooms } from '../rooms.js'

const week = '2026-12-20'
const site = 'https://example.org'
const questions = {}
for (const topic of Object.values(topics)) {
  for (const [slug, label] of Object.entries(topic.questions)) {
    const name = topic.name === '해외여행' ? '일본' : '<test> & "영화"'
    questions[slug] = {
      slug,
      text: label + '?',
      from: week,
      items: [
        { id: 'one', slug: 'stardew-valley-2', name, n: 3, d: 4, by: [['Model', 3, 4]] },
        { id: 'two', slug: '제안', name: '후보', n: 1, d: 4, by: [['Model', 1, 4]] },
      ],
    }
  }
}
async function setup(test) {
  const snapshot = { week, questions }
  const catalog = createCatalog(snapshot)
  const rooms = openRooms(':memory:')
  const server = makeServer({ catalog: () => catalog, snapshot }, rooms, site)
  server.listen(0, '127.0.0.1')
  await once(server, 'listening')
  test.after(() => {
    server.close()
    rooms.close()
  })
  const base = 'http://127.0.0.1:' + server.address().port
  const get = (path, options) => fetch(base + path, options)
  const post = (path, body, headers = {}) =>
    get(path, {
      method: 'POST',
      headers: { origin: site, 'Content-Type': 'application/json', ...headers },
      body: JSON.stringify(body),
    })
  return { get, post }
}
test('home and create routes use real topic keys and public content is present in the first HTML', async (test) => {
  const { get } = await setup(test)
  for (const path of ['/', '/new', '/topics']) {
    const response = await get(path)
    const html = await response.text()
    assert.equal(response.status, 200)
    assert.ok(!html.includes('undefined'))
    for (const key of Object.keys(topics))
      assert.ok(
        html.includes('href="' + { '/': '/try/', '/new': '/new/', '/topics': '/topic/' }[path] + key + '"')
      )
    assert.ok(html.includes('출처: GenRank.com'))
    assert.ok(html.includes('og:image'))
  }
  for (const path of ['/try/outing', '/q/' + topics.outing.samples[0], '/e/outing/stardew-valley-2']) {
    const response = await get(path)
    const html = await response.text()
    assert.equal(response.status, 200)
    assert.ok(html.includes(week))
    assert.ok(html.includes('&lt;test&gt;'))
    assert.ok(!html.includes('<test>'))
    assert.ok(!html.includes('noindex'))
    assert.ok(html.includes(site + path))
  }
  const map = await (await get('/sitemap.xml')).text()
  assert.ok(map.includes('/e/outing/'))
  assert.ok(!map.includes('/r/'))
  const room = await (await get('/r/ABCDEFGH2')).text()
  assert.ok(room.includes('noindex'))
  assert.ok(!room.includes('Model'))
})
test('only whitelisted assets and bounded same-origin mutations are served', async (test) => {
  const { get, post } = await setup(test)
  for (const path of [
    '/data/index.json',
    '/data/genrank.key',
    '/.env',
    '/server.js',
    '/api/topic/constructor',
    '/api/rooms/not-valid',
  ]) {
    assert.equal((await get(path)).status, 404)
  }
  assert.equal((await post('/api/rooms', {}, { origin: 'https://elsewhere.example' })).status, 403)
  assert.equal((await post('/api/rooms', {}, { 'Content-Type': 'text/plain' })).status, 415)
  assert.equal((await post('/api/rooms', { body: 'a'.repeat(18000) })).status, 413)
  assert.equal((await post('/api/preview', { topic: 'movie', picks: [{}, {}] })).status, 400)
  const response = await get('/api/topic/movie')
  assert.equal(response.headers.get('cache-control'), 'no-store')
  const data = await response.json()
  assert.equal(data.people, undefined)
  assert.equal(data.questions[0].items, undefined)
})
test('two HTTP participants, race on version, final decision and immediate deletion', async (test) => {
  const { get, post } = await setup(test)
  const [a, b] = topics.movie.samples
  const creator = await (await post('/api/rooms', { size: 2, topic: 'movie', pick: { q: a } })).json()
  const path = '/api/rooms/' + creator.code
  const other = await (await post(path, { action: 'join', pick: { q: b } })).json()
  const auth = (v) => ({ Authorization: 'Bearer ' + v.key })
  assert.ok(!(await (await get(path)).json()).matches)
  const view = await (await get(path, { headers: auth(creator) })).json()
  assert.equal(view.matches.count, 2)
  const vote = { action: 'vote', id: view.matches.top[0].id, version: view.version }
  const votes = await Promise.all([creator, other].map((v) => post(path, vote, auth(v))))
  assert.deepEqual(votes.map((v) => v.status).sort(), [200, 409])
  const failed = votes[0].status === 409 ? creator : other
  const decision = await (await post(path, { ...vote, version: view.version + 1 }, auth(failed))).json()
  assert.equal(decision.final, true)
  assert.equal(
    (await post(path, { action: 'close', version: decision.version }, auth(creator))).status,
    200
  )
  assert.equal((await get(path)).status, 404)
})

test('the demo is public and supports seeking on mobile browsers', async (test) => {
  const { get } = await setup(test)
  const page = await get('/demo')
  assert.equal(page.status, 200)
  assert.ok((await page.text()).includes('src="/demo.mp4"'))
  for (const file of ['demo.mp4', 'demo.webm']) {
    const response = await get('/' + file, { method: 'HEAD' })
    assert.equal(response.headers.get('accept-ranges'), 'bytes')
    const bytes = Number(response.headers.get('content-length'))
    assert.ok(bytes > 1000)
    const clip = await get('/' + file, { headers: { Range: 'bytes=1-32' } })
    assert.equal(clip.status, 206)
    assert.equal(clip.headers.get('content-range'), 'bytes 1-32/' + bytes)
    assert.equal((await clip.arrayBuffer()).byteLength, 32)
    assert.equal((await get('/' + file, { headers: { Range: 'bytes=' + bytes + '-' } })).status, 416)
    const suffix = await get('/' + file, { headers: { Range: 'bytes=-7' } })
    assert.equal((await suffix.arrayBuffer()).byteLength, 7)
  }
})
