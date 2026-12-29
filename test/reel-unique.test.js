import test from 'node:test'
import assert from 'node:assert/strict'
import { aiServices } from '../public/ai.js'
import { programme } from '../public/reel-programme.js'
import { alternativeOpening, fridayPlan } from '../public/reel-discovery.js'
import { onlyHere, printedTicket, readTicket, screenings, withoutRepeats } from '../public/reel-model.js'
import { runningView, makeTicket } from '../public/reel-festival.js'
import { makeCut, cutCode, readCut } from '../public/reel-cut-model.js'
import { inviteMatrix } from '../public/invite.js'

const dates = ['2026-12-06', '2026-12-13', '2026-12-20', '2026-12-27']
const start = '2027-01-01'
const origin = 'https://differ.brian-dev.cloud'
const seeds = ['기생충', '살인의-추억', '올드보이']

// In this edition two different answers have just one title apiece that
// never occurs in another answer. Both contain the same familiar trio.
function sample() {
  const lists = Array.from({ length: 24 }, () => [...seeds, '시', '명량', '하녀'])
  lists[0] = [...seeds, '시']
  lists[5] = ['기생충', '올드보이', '살인의-추억', '괴물', '하녀']
  lists[12] = ['살인의-추억', '기생충', '시', '올드보이', '명량', '서울의-봄']
  const rows = lists.map((titles, id) => ({ titles, id, week: dates[Math.floor(id / 6)], ai: aiServices[id % 6] }))
  const films = Object.fromEntries([...new Set(lists.flat())].map(key => [key, {
    name: programme[key].title, eligible: true, count: lists.filter(list => list.includes(key)).length,
  }]))
  return { path: '/', slug: 'korean-films-all-time-ko', week: dates[3], from: dates[0],
    start: 0, text: '역대 최고의 한국 영화는?', rows, films }
}

test('repeat filtering matches the actual selections and keeps all other films eligible for later weeks', () => {
  const issue = sample()
  const before = structuredClone(issue)
  assert.equal(withoutRepeats(issue, [seeds[0]])[0].slug, '괴물')
  assert.equal(withoutRepeats(issue, [seeds[1]])[0].slug, '서울의-봄')
  assert.deepEqual(withoutRepeats(issue, []), [])
  assert.deepEqual(withoutRepeats(issue, ['괴물']), [])
  assert.equal(alternativeOpening(issue, seeds, '시').slug, '괴물')
  const run = fridayPlan(issue, seeds, '괴물')
  assert.equal(run.opening.type, 'unique')
  assert.deepEqual(run.steps.slice(1), screenings(issue, [...seeds, '괴물']))
  assert.ok(run.steps.slice(1).some(row => row.slug === '시'))
  assert.equal(fridayPlan(issue, seeds).steps[0].slug, '시')
  assert.deepEqual(issue, before)
})

test('a duplicate, an incomplete measurement, a second unique title or a disagreeing aggregate blocks the claim', () => {
  const clean = sample()
  assert.equal(onlyHere(clean, clean.rows[5]), '괴물')
  for (const change of [
    issue => issue.rows.pop(),
    issue => { issue.rows[13].titles = [] },
    issue => { issue.rows[13].ai = issue.rows[12].ai },
    issue => issue.rows[11].titles.push('괴물'),
    issue => issue.rows[5].titles.push('괴물'),
    issue => { issue.films['괴물'].count++ },
    issue => { issue.films['기생충'].eligible = false },
    issue => { issue.rows[5].titles.push('아가씨'); issue.films['아가씨'] = { count: 1, eligible: true } },
  ]) {
    const bad = sample()
    change(bad)
    assert.equal(onlyHere(bad, bad.rows[5]), undefined)
    assert.equal(readCut(bad, new URL(origin + cutCode(clean, makeCut(clean, fridayPlan(clean, seeds, '괴물').opening, start))).hash), undefined)
  }
})

test('the public invitation reveals the measured list without encoding the sender’s watch history', () => {
  const issue = sample()
  const fromAll = fridayPlan(issue, seeds, '서울의-봄')
  const fromTwo = fridayPlan(issue, seeds.slice(0, 2), '서울의-봄')
  const clip = makeCut(issue, fromAll.opening, start)
  assert.equal(clip.kind, 'u')
  assert.equal(cutCode(issue, clip), cutCode(issue, makeCut(issue, fromTwo.opening, start)))
  const url = new URL(origin + cutCode(issue, clip))
  assert.deepEqual(readCut(issue, url.hash), clip)
  assert.equal(makeCut(issue, { ...fromAll.opening, slug: '명량' }, start), undefined)
  const html = runningView(issue, { seeds, start, done: [] }, fromAll)
  assert.equal(html.match(/class="personal"/g).length, 6)
  assert.equal(html.match(/class="repeated-title"/g).length, 4)
  assert.match(html, /<td>22개<\/td>/)
  assert.equal(html.match(/class="sole-film"/g).length, 1)
  assert.match(html, /<td>0개<\/td><td>여기에만<\/td>/)
  assert.match(html, /\/demo\/reel#record-12/)
  assert.match(html, /\/demo\/reel#record-23/)
})

test('a three-title alternative survives the full link and the smallest printed ticket, with no forged flags', () => {
  const issue = sample()
  const first = '서울의-봄'
  const plan = fridayPlan(issue, seeds, first)
  const state = { start, seeds, done: [] }
  for (const path of ['/', '/reel/family', '/reel/world']) {
    const data = { ...issue, path }
    const ticket = makeTicket(data, state, plan, origin)
    assert.ok(ticket.scan.length <= 78)
    assert.ok(inviteMatrix(ticket.scan))
    for (const url of [ticket.scan, ticket.link]) {
      const saved = readTicket(data, new URL(url).hash)
      assert.deepEqual(saved, { start, seeds, first })
      assert.deepEqual(fridayPlan(data, saved.seeds, saved.first), plan)
    }
    const hash = new URL(ticket.scan).hash
    for (const suffix of ['&k=1', '&f=2', '&u=0001', '&titles=', '&pen=12345678', 'z']) {
      assert.equal(readTicket(data, hash + suffix), undefined)
    }
    assert.equal(printedTicket(data, seeds, start, '명량'), undefined)
  }
})
