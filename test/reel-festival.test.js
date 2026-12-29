import { test } from 'node:test'
import assert from 'node:assert/strict'
import { mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { once } from 'node:events'
import { join } from 'node:path'
import { openRooms } from '../rooms.js'
import { openStore, makeServer } from '../server.js'
import { aiServices } from '../public/ai.js'
import { festival, screenings, openingPair, firstFriday, dateAt, readTicket, ticketCode } from '../public/reel-model.js'
import { festivalEntry, runningView, screeningDetails, makeTicket } from '../public/reel-festival.js'
import { programme } from '../public/reel-programme.js'
import { viewing, watchLinks } from '../public/reel-watch.js'
import { source } from '../public/text.js'

const question = 'korean-films-all-time-ko'
const week = '2027-01-03'
const start = '2027-01-08'
const site = 'https://example.org'

// Simulated answers deliberately reverse the two openings in the December programme.
const seed = '기생충'
const other = '살인의-추억'
const rows = [
  [seed, '시'],
  [seed, '시', other],
  [other, seed, '명량'],
  ['명량', '하녀'],
  [seed, '하녀', '올드보이'],
]
const issueFor = (data = rows) => ({
  path: '/', slug: question, text: '좋아하는 한국 영화는?', from: '2026-12-13', week, start: 0,
  rows: data.map((titles, id) => ({ titles, id, ai: aiServices[id % 6], week })),
  films: Object.fromEntries([...new Set(data.flat())].map((key) =>
    [key, { eligible: !!programme[key], name: programme[key]?.title || key, count: data.filter((row) => row.includes(key)).length }])),
})
const state = (seeds) => ({ seeds, start, done: [], preview: true, omit: false })

test('a different answer set reverses the opening order, and one omission removes every Friday', () => {
  const issue = issueFor()
  const copy = structuredClone(issue)
  const pair = openingPair(issue)
  assert.deepEqual([pair.a.slug, pair.b.slug, pair.gap], [other, seed, 5])
  assert.equal(openingPair({ ...issue, path: '/reel/world' }), undefined)
  const run = festival(issue, [seed])
  assert.deepEqual(run.steps.map((s) => s.slug), ['시', other, '명량', '하녀', '올드보이'])
  assert.equal(run.hinge.id, 0)
  assert.equal(run.hinge.rest.length, 0)
  assert.equal(run.hinge.tied, 1)
  assert.deepEqual(issue, copy)
  const html = festivalEntry(issue)
  assert.ok(html.includes('5주') && html.includes('data-demo="기생충"'))
  assert.ok(html.includes(source('q', question)))
  assert.equal((html.match(/class="seat /g) || []).length, rows.length)
  const body = runningView(issue, state([seed]))
  assert.equal((body.match(/class="bill-record"/g) || []).length, 5)
  assert.ok(body.includes(source('e', '시')))
  const alt = runningView(issue, { ...state([seed]), omit: true })
  assert.equal((alt.match(/class="showing lost"/g) || []).length, 5)
  assert.ok(!alt.includes('data-do="calendar"'))
})

test('a substituted row can recover a film, so losing the first supporting row need not stop the run', () => {
  const issue = issueFor(rows.concat([rows[0], rows[1], rows[2], rows[3], rows[4]]))
  const run = festival(issue, [seed])
  assert.equal(run.hinge, null)
  assert.deepEqual(screenings(issue, [seed], run.steps[0].id).map((s) => s.slug), run.steps.map((s) => s.slug))
  const tied = festival(issueFor([[seed, '하녀'], [seed, '시']]), [seed])
  assert.equal(tied.hinge.tied, 2)
  assert.equal(tied.hinge.rest.length, 1)
  assert.deepEqual(festival(issueFor([[seed, '확인-전', '시']]), [seed]).steps, [])
})

test('each step adds a unique film, from exactly one measured list, under every subset and every omission', () => {
  const issue = issueFor()
  const keys = Object.keys(issue.films)
  for (let mask = 1; mask < 1 << keys.length; mask++) {
    const seeds = keys.filter((key, i) => mask & 1 << i)
    const run = festival(issue, seeds)
    const trials = issue.rows.map(({ id }) => screenings(issue, seeds, id))
    const minimum = Math.min(...trials.map((list) => list.length))
    assert.equal(run.hinge?.rest.length ?? run.steps.length, minimum)
    for (const [index, list] of [...trials, run.steps].entries()) {
      const assumed = new Set(seeds)
      for (const row of list) {
        assert.notEqual(index, row.id)
        assert.ok(row.hit.length > 0)
        assert.deepEqual(issue.rows[row.id].titles.filter((key) => !assumed.has(key)), [row.slug])
        assumed.add(row.slug)
      }
    }
  }
})

test('choosing an opening film is explicit, reproducible and not a watch stamp', () => {
  const issue = issueFor()
  const empty = festival(issue, [other])
  assert.equal(empty.steps.length, 0)
  assert.ok(empty.alternatives.length > 0)
  const { slug } = empty.alternatives[0]
  const plan = festival(issue, [other], slug)
  assert.equal(plan.first, slug)
  assert.equal(plan.steps[0].manual, true)
  assert.ok(plan.steps[0].titles.includes(other))
  assert.ok(plan.steps[0].titles.includes(slug))
  assert.deepEqual(plan.steps.slice(1), screenings(issue, [other, slug]))
  const poster = makeTicket(issue, state([other]), plan, site)
  assert.deepEqual(poster.steps.map((row) => row.seen), plan.steps.map(() => false))
  assert.equal(poster.steps[0].manual, true)
  const link = new URL(poster.link)
  assert.deepEqual(readTicket(issue, link.hash), { start, seeds: [other], first: slug })
  assert.match(screeningDetails(issue, state([other]), plan.steps, 0), /직접 고른 개막작/)
  assert.equal(festival(issue, [other], '없는-영화').steps.length, 0)
  assert.equal(festival(issue, [seed], '하녀').first, undefined)
  assert.deepEqual(festival(issue, Object.keys(issue.films)).alternatives, [])
})

test('Friday starts at 20:00 Seoul time, skips watched entries and validates shared inputs', () => {
  assert.equal(firstFriday(Date.parse('2027-01-01T10:59:59Z')), '2027-01-01')
  assert.equal(firstFriday(Date.parse('2027-01-01T11:00:00Z')), start)
  assert.equal(firstFriday(Date.parse('2027-01-02T02:00:00Z')), start)
  assert.equal(dateAt('2026-12-25', 1), '2027-01-01')
  const issue = issueFor()
  const hash = (keys, date) => new URL(ticketCode(issue, keys, date), site).hash
  assert.deepEqual(readTicket(issue, hash([seed], start)).seeds, [seed])
  for (const bad of [hash([seed], '2027-01-09'), hash([seed], '2027-02-30'), hash([seed], '2027-99-99'),
    hash(['__proto__'], start), hash([], start), hash([seed, seed], start), hash([seed], start) + '&open=시', '#fri=' + 'x'.repeat(5500)]) {
    assert.equal(readTicket(issue, bad), undefined)
  }
  const ticket = makeTicket(issue, { ...state([seed]), done: ['시'] }, festival(issue, [seed]), site)
  assert.equal(ticket.steps[0].seen, true)
  assert.equal(ticket.steps[1].seen, false)
  assert.equal(ticket.steps[1].date, '2027-01-15')
  assert.ok(!decodeURIComponent(ticket.link).includes('시'))
})

test('film and screening details keep the viewing page separate from the measured answer', () => {
  const issue = issueFor()
  issue.text = '<script>bad</script>'
  issue.films['시'].name = '<input>'
  const run = festival(issue, [seed])
  const result = screeningDetails(issue, state([seed]), run.steps, 0)
  assert.match(result, /웨이브 · 대여/)
  assert.equal(viewing('시', Date.parse('2026-12-31')).caption, '웨이브 · 대여 1,540원')
  assert.equal(viewing('시', Date.parse('2027-02-01')).caption, '웨이브 · 대여 확인')
  assert.ok(result.includes(viewing('시').href) && result.includes(source('q', question)))
  assert.ok(!result.includes('<input>'))
  assert.match(result, /&lt;input&gt;/)
  assert.doesNotMatch(festivalEntry(issue), /<script>|<input>/)
  assert.match(viewing('하녀').href, /kmdb\.or\.kr\/vod/)
  for (const key of Object.keys(programme)) {
    assert.equal(new URL(viewing(key).href).protocol, 'https:')
    assert.ok(watchLinks(key).includes('target="_blank"'))
  }
})

test('a later cinema visit can replay weekly measurements after a restart without reviving expired rooms', async (t) => {
  const dir = await mkdtemp(join(tmpdir(), 'reel-archive-'))
  const rooms = openRooms(':memory:')
  t.after(async () => { rooms.close(); await rm(dir, { recursive: true, force: true }) })
  const first = await openStore(dir, rooms, { week, questions: {} })
  const current = { week: '2027-03-07', questions: {} }
  await first.replace(current)
  await first.cleanup()
  const reopened = await openStore(dir, rooms, current)
  assert.equal(reopened.programme(week), undefined)
  assert.equal((await reopened.cinema(week)).movie.week, week)
  assert.equal(await reopened.cinema('../2027-01-03'), undefined)
  const server = makeServer(reopened, rooms, site)
  server.listen(0, '127.0.0.1')
  await once(server, 'listening')
  t.after(() => server.close())
  const get = async path => (await fetch('http://127.0.0.1:' + server.address().port + path + '?week=' + week)).text()
  assert.match(await get('/'), /2027-01-03 기준으로 저장한 결과/)
  assert.match(await get('/topic/movie'), /2027-01-03 기준으로 저장한 결과/)
  assert.doesNotMatch(await get('/topic/game'), /2027-01-03 기준으로 저장한 결과/)
  await reopened.replace({ week: '2027-09-05', questions: {} })
  await reopened.cleanup()
  assert.equal(await reopened.cinema(week), undefined)
})
