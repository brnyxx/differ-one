import { once } from 'node:events'
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { createCatalog } from '../match.js'
import { topics } from '../topics.js'
import { changedOverlap, chooseDuo, duoPair, duoPath, duoSpec, duoStudy } from '../duo.js'
import { duoIndex, duoIntro, duoResultPage } from '../duo-pages.js'
import { aiServices } from '../public/ai.js'
import { invitationId, inviteMatrix } from '../public/invite.js'
import { litWindows, town } from '../public/arcade/town.js'
import { frame, pageMeta, sitemap } from '../pages.js'
import { openRooms } from '../rooms.js'
import { makeServer } from '../server.js'

const week = '2026-12-27'
const previous = '2026-12-20'
const classic = 'pc-games-all-time-ko'
const low = 'gaming-pc-best-general-5'
const friend = 'gaming-pc-best-general-2'
const a = '마인크래프트'
const b = 'stardew-valley-2'
const site = 'https://example.org'
const pairInput = { week, first: a, second: b, question: low, game: b }
const blank = () => [0, 0, 0, 0, 0, 0]
const stars = () => [4, 4, 4, 4, 4, 4]
function item(slug, counts) {
  return {
    id: 'id-' + slug, slug, name: slug === b ? 'Stardew Valley' : slug,
    n: counts.reduce((sum, n) => sum + n, 0), d: 24,
    by: counts.flatMap((n, i) => n ? [[aiServices[i], n, 4]] : []),
  }
}
function fixture(date = week) {
  const rows = {
    [classic]: [[3, 3, 3, 4, 2, 3], [0, 2, 0, 1, 0, 0]],
    [low]: [[0, 0, 0, 1, 0, 0], [4, 4, 4, 3, 4, 3]],
    [friend]: [date === previous ? [0, 1, 0, 1, 1, 0] : [0, 1, 2, 0, 0, 0], [0, 2, 0, 1, 0, 0]],
  }
  const questions = {}
  for (const t of Object.values(topics)) {
    for (const [slug, text] of Object.entries(t.questions)) {
      const row = rows[slug]
      const items = row ? [item(a, row[0]), item(b, row[1]), item('인원 미확인', stars())] :
        [item('unknown', [2, 0, 0, 0, 0, 0])]
      questions[slug] = { slug, text, category: 'content-gaming-pc', from: date, items }
    }
  }
  return { week: date, questions }
}
const topic = () => createCatalog(fixture()).game

test('a unanimous reversal requires two complete questions, a real pair, and six strict wins in each direction', () => {
  const t = topic()
  const study = duoStudy(t)
  assert.equal(duoStudy(t), study)
  assert.deepEqual([study.pairs.length, study.unanimous, study.reversed], [1, 1, 1])
  const pair = duoPair(t, a, b)
  assert.equal(pair.story.before.q.slug, classic)
  assert.equal(pair.story.after.q.slug, low)
  assert.equal(pair.story.swing, 36)
  assert.equal(chooseDuo(pair, classic).winner.slug, a)
  assert.equal(chooseDuo(pair, low).winner.slug, b)
  assert.equal(chooseDuo(pair, friend).winner, null)
  assert.equal(chooseDuo(pair, 'no-question'), null)
  assert.equal(duoSpec(t, { ...pairInput, game: a }), null)
  assert.equal(duoSpec(t, { ...pairInput, question: friend, game: 'other' }), null)
  for (const game of [a, b]) assert.equal(duoSpec(t, { ...pairInput, question: friend, game }).game, game)
  assert.deepEqual(duoSpec(t, pairInput).counts, [4, 4, 4, 3, 4, 3])
  assert.equal(duoPair(t, b, a), undefined)
  assert.equal(duoPair(t, a, a), undefined)
  const altered = fixture()
  altered.questions[low].items[1] = item(b, [4, 4, 4, 1, 4, 3])
  const mixed = duoStudy(createCatalog(altered).game)
  assert.equal(mixed.reversed, 1)
  assert.equal(mixed.unanimous, 0, 'even one service tied at 1:1 prevents unanimity')
})

test('missing, invalid and duplicate observations cannot enter a comparison or imply a zero', () => {
  for (const corrupt of [
    (s) => { s.d = 23 },
    (s) => { s.by[0][2] = 3 },
    (s) => { s.by[1][0] = 'ChatGPT-2' },
    (s) => { s.by[0][0] = 'unknown' },
    (s) => { s.n++ },
    (s) => { s.by = [] },
    (s) => { s.by[0][1] = 5; s.n++ },
  ]) {
    const data = fixture()
    delete data.questions[friend]
    corrupt(data.questions[low].items[1])
    assert.equal(duoStudy(createCatalog(data).game).pairs.length, 0)
  }
  const data = fixture()
  for (const slug of [classic, low, friend])
    data.questions[slug].items = [item('phasmophobia-2', stars()), item('파스모포비아', stars()), item(a, blank())]
  const t = createCatalog(data).game
  assert.equal(duoStudy(t).pairs.length, 0)
  assert.match(duoIntro(t), /기록이 부족/)
  assert.match(duoIndex(t, new URLSearchParams()).body, /질문이 부족/)
  assert.equal(duoResultPage(t, a, b, new URLSearchParams()), null)
})

test('unchanged totals and disappearing overlap are checked per service and only over consecutive windows', () => {
  const prior = createCatalog(fixture(previous)).game
  const result = changedOverlap(topic(), prior)
  assert.equal(result.game.slug, a)
  assert.deepEqual([result.a.n, result.b.n], [3, 1])
  assert.deepEqual(result.lost, [aiServices[3]])
  assert.equal(changedOverlap(topic(), { ...prior, week: '2026-12-13' }), null)
  assert.equal(changedOverlap(topic(), { ...prior, week: 'bad' }), null)
  assert.equal(changedOverlap(topic(), null), null)
  prior.people.get('id-' + a).signals.get(friend).n = 2
  assert.equal(changedOverlap(topic(), prior), null)
})

test('each completed role lights only its three houses, preserving zeroes and all 24 sockets', () => {
  for (const [done, expected] of [[[false, false], 0], [[true, false], 6], [[false, true], 5], [[true, true], 11]]) {
    const counts = [4, 0, 2, 1, 3, 1]
    const svg = town(counts, done)
    assert.equal(litWindows(counts, done), expected)
    assert.equal((svg.match(/data-window="on"/g) || []).length, expected)
    assert.equal((svg.match(/data-window=/g) || []).length, 24)
  }
})

test('the first HTML links the measurements, renders roles and gives ties a real choice', () => {
  const t = topic()
  const pair = duoPair(t, a, b)
  const intro = duoIntro(t)
  const page = duoResultPage(t, a, b, new URLSearchParams())
  const result = frame({ ...page, week }, site)
  for (const html of [intro, result]) {
    for (const link of ['q/' + classic, 'q/' + low, 'e/' + encodeURIComponent(a), 'e/' + b])
      assert.ok(html.includes('https://www.genrank.com/ko-kr/' + link))
    assert.ok(html.includes(week))
    assert.doesNotMatch(html, /undefined|\[object Object\]/)
  }
  assert.ok(intro.indexOf('data-duo-start') < intro.indexOf('duo-lead'))
  assert.match(result, /우리 농장에 텃밭 한 줄 만들기/)
  const other = duoResultPage(t, a, b, new URLSearchParams({ q: classic }))
  assert.match(other.body, /둘이 살 집 완성하기/)
  assert.ok(result.includes('href="' + site + duoPath(pair) + '"'))
  const index = duoIndex(t, new URLSearchParams(), createCatalog(fixture(previous)).game)
  assert.notEqual(pageMeta(page).share, pageMeta(index).share)
  assert.ok(index.body.includes(previous))
  assert.ok(index.body.includes(week))
  const tied = duoResultPage(t, a, b, new URLSearchParams({ q: friend }))
  assert.doesNotMatch(tied.body, /data-duo-form/)
  assert.match(tied.body, /추천 횟수가 같아요/)
  const explicit = duoResultPage(t, a, b, new URLSearchParams({ q: friend, pick: b }))
  assert.match(explicit.body, /data-duo-form/)
  const invalid = duoResultPage(t, a, b, new URLSearchParams({ q: 'nonexistent' }))
  assert.match(invalid.body, /다른 질문/)
})

test('HTTP pins the game, counts and week to the catalog and keeps the invitation and the older record private', async (t) => {
  const snapshot = fixture()
  const catalog = createCatalog(snapshot)
  const prior = createCatalog(fixture(previous))
  const rooms = openRooms(':memory:')
  const server = makeServer({ snapshot, catalog: () => catalog, programme: (d) => d === previous ? prior : null }, rooms, site)
  server.listen(0, '127.0.0.1')
  await once(server, 'listening')
  t.after(() => { server.close(); rooms.close() })
  const path = duoPath(duoStudy(catalog.game).pairs[0])
  const origin = 'http://127.0.0.1:' + server.address().port
  const get = (url) => fetch(origin + url)
  const post = (url, body, key) => fetch(origin + url, {
    method: 'POST', headers: { origin: site, 'Content-Type': 'application/json', ...(key ? { Authorization: 'Bearer ' + key } : {}) },
    body: JSON.stringify(body),
  })
  const input = { ...pairInput, role: 0, requestId: 'd'.repeat(32), minutes: 60, note: '<민트> 간식',
    start: (Math.floor(Date.now() / 60000) + 60) * 60000, counts: [0], roles: ['나', '너'], title: 'spoofed' }
  const stale = await post('/api/duo', { ...input, week: previous })
  assert.equal(stale.status, 409)
  assert.equal((await stale.json()).reason, 'week_changed')
  const old = duoSpec(prior.game, pairInput)
  const historical = await get(old.replay)
  const rendered = await historical.text()
  assert.ok(rendered.includes('data-duo-form data-replay="' + old.replay + '"'))
  assert.match(rendered, /noindex,nofollow/)
  const replayInput = { ...input, week: previous, replay: old.replay, requestId: 'f'.repeat(32) }
  const reject = await post('/api/duo', { ...replayInput, replay: '/play/' + previous + '/0000000000000000' })
  assert.equal(reject.status, 409)
  assert.equal((await post('/api/duo', { ...replayInput, question: classic, game: a })).status, 409)
  const created = await post('/api/duo', replayInput)
  assert.equal(created.status, 201)
  const again = await created.json()
  assert.equal(again.week, previous)
  assert.equal(again.replay, old.replay)
  assert.deepEqual(again.counts, old.counts)
  assert.equal((await post('/api/duo', { ...input, game: a })).status, 400)
  const create = await post('/api/duo', input)
  assert.equal(create.status, 201)
  const plan = await create.json()
  assert.equal(plan.game, b)
  assert.equal(plan.title, '우리 농장에 텃밭 한 줄 만들기')
  assert.deepEqual(plan.counts, [4, 4, 4, 3, 4, 3])
  assert.equal(plan.questionLabel, topics.game.questions[low])
  assert.ok(inviteMatrix(site + plan.replay))
  assert.equal(invitationId(site + plan.replay), null)
  const replay = await fetch(origin + plan.replay, { redirect: 'manual' })
  assert.equal(replay.status, 302)
  const target = new URL(replay.headers.get('location'), origin)
  assert.equal(target.pathname, path)
  assert.deepEqual(Object.fromEntries(target.searchParams), { q: low, pick: b, week })
  assert.equal((await get(plan.replay)).status, 200)
  for (const s of [plan.code, plan.key, plan.note]) assert.ok(!target.href.includes(s))
  const repeat = await post('/api/duo', { ...input, requestId: 'a'.repeat(32), note: '다른 모임' })
  assert.equal((await repeat.json()).replay, plan.replay)
  const room = '/duo/' + plan.code
  assert.equal(invitationId(site + room), plan.code)
  assert.ok(!sitemap(catalog, site).includes(room))
  assert.ok(sitemap(catalog, site).includes(path))
  for (const url of [room, path + '?week=' + previous]) {
    const response = await get(url)
    const html = await response.text()
    assert.equal(response.status, 200)
    assert.match(html, /noindex,nofollow/)
    assert.doesNotMatch(html, /data-duo-form|간식/)
    assert.ok(!html.includes(plan.key))
    assert.equal(response.headers.get('cache-control'), 'no-store')
  }
  const guest = await (await post('/api' + room, { action: 'accept', version: 1, requestId: 'e'.repeat(32) })).json()
  assert.equal(guest.member, true)
  const update = { action: 'done', version: 2, done: true }
  assert.equal((await post('/api' + room, update)).status, 403)
  const first = await (await post('/api' + room, update, guest.key)).json()
  assert.deepEqual(first.done, [false, true])
  assert.equal((await post('/api' + room, update, plan.key)).status, 409)
  const final = await (await post('/api' + room, { ...update, version: 3 }, plan.key)).json()
  assert.deepEqual(final.done, [true, true])
  assert.equal((await get('/duo/%/bad')).status, 400)
})
