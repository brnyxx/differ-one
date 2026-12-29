import test from 'node:test'
import assert from 'node:assert/strict'
import { aiServices } from '../public/ai.js'
import { advance, coverStory, exception, fridayPlan, oncePerWeek, staircase } from '../public/reel-discovery.js'
import { festivalEntry, runningView, makeTicket } from '../public/reel-festival.js'
import { printedTicket, readTicket, screenings } from '../public/reel-model.js'
import { programme } from '../public/reel-programme.js'
import { makeCut, cutCode, readCut, penPath } from '../public/reel-cut-model.js'
import { inviteMatrix } from '../public/invite.js'
import { defaultLine } from '../public/reel-pencil.js'
import { source } from '../public/text.js'

const dates = ['2026-12-06', '2026-12-13', '2026-12-20', '2026-12-27']
const start = '2027-01-01'
const origin = 'https://differ.brian-dev.cloud'
const frequent = '극한직업'
const shared = [frequent, '명량', '올드보이']
const guest = '버닝'

// The only exception and the weekly film belong to different services and
// titles from those in the live edition. Both are recomputed for each case.
function issueFor(change = () => {}) {
  const lists = Array.from({ length: 24 }, () => [...shared, '하녀', '살인의-추억'])
  lists[3] = ['명량', '하녀']
  for (const i of [4, 8, 12, 23]) lists[i] = [...shared, guest]
  lists[18] = [...shared]
  change(lists)
  const rows = lists.map((titles, id) => ({ week: dates[Math.floor(id / 6)], ai: aiServices[id % 6], id, titles }))
  return {
    path: '/', slug: 'korean-films-all-time-ko', start: 18, text: '좋아하는 영화는?', from: dates[0], week: dates[3],
    rows, films: Object.fromEntries([...new Set(lists.flat())].map((key) => [key, {
      name: programme[key]?.title || key, count: lists.filter((list) => list.includes(key)).length,
      eligible: !!programme[key],
    }])),
  }
}
const state = (seeds) => ({ start, seeds, done: [], preview: true, shared: false })

test('the unusual answer is derived from all 24 measurements, never inferred from a total or a date', () => {
  const issue = issueFor()
  const original = structuredClone(issue)
  const gap = coverStory(issue)
  assert.equal(gap.slug, frequent)
  assert.equal(gap.row.id, 3)
  assert.equal(gap.count, 23)
  assert.equal(staircase(issue, gap), false)
  const html = festivalEntry(issue)
  assert.equal((html.match(/class="repeated"/g) || []).length, 23)
  assert.ok(html.includes(source('q', issue.slug)))
  assert.match(html, /24번 중 23번 나온/)
  assert.doesNotMatch(html, /기자회견|봉준호가 다시/)
  const run = fridayPlan(issue, [frequent])
  assert.equal(run.opening.recordId, 3)
  assert.equal(run.opening.type, 'absent')
  assert.deepEqual(run.opening.left, ['명량', '하녀'])
  assert.equal(run.opening.slug, '하녀')
  assert.equal(run.steps[1].slug, '명량')
  assert.equal(new Set(run.steps.map((row) => row.id)).size, run.steps.length)
  assert.deepEqual(issue, original)
  for (const change of [
    (lists) => { lists[3].push(frequent) },
    (lists) => { lists[3] = [] },
    (lists) => { lists[3] = ['명량', '판본-미확인'] },
    (lists) => { lists[17] = ['명량'] },
    (lists) => { lists.pop() },
  ]) assert.equal(exception(issueFor(change), frequent), undefined)
  const second = issueFor((lists) => { lists[0] = ['명량', '하녀'] })
  second.films[frequent].count = 23
  assert.equal(exception(second, frequent), undefined)
})

test('the staircase commentary only appears for the verified title, service, pair and week', () => {
  const issue = issueFor()
  const gap = { slug: '기생충', row: { week: dates[2], ai: 'ChatGPT', titles: ['하녀', '살인의-추억'] } }
  assert.equal(staircase(issue, gap), true)
  for (const diff of [{ week: dates[0] }, { ai: 'Gemini' }, { titles: ['하녀', '시'] }])
    assert.equal(staircase(issue, { ...gap, row: { ...gap.row, ...diff } }), false)
  assert.equal(staircase({ ...issue, slug: 'unrelated' }, gap), false)
})

test('four mentions are not four distinct weeks and the shortcut must really change the first film', () => {
  const issue = issueFor()
  const note = oncePerWeek(issue, guest)
  assert.deepEqual(note.common, shared)
  const plan = fridayPlan(issue, shared)
  assert.equal(plan.steps[0].slug, guest)
  assert.equal(plan.opening, undefined)
  const earlier = fridayPlan(issue, [frequent])
  assert.deepEqual(advance(issue, [frequent], earlier.steps)?.add, shared.slice(1))
  assert.equal(advance(issue, shared, plan.steps), undefined)
  const moved = issueFor((lists) => { [lists[5], lists[8]] = [lists[8], lists[5]] })
  assert.equal(oncePerWeek(moved, guest), undefined)
  assert.equal(moved.films[guest].count, 4)
  assert.match(runningView(issue, state(shared), plan), /딱 한 곳씩/)
})

test('every selection receives an available movie when possible and no screening can silently invent a sole remainder', () => {
  const issue = issueFor((lists) => { lists[0].push('작품정보-미확인', '쉬리') })
  const keys = Object.keys(issue.films).filter((key) => issue.films[key].eligible)
  for (let mask = 1; mask < 1 << keys.length; mask++) {
    const seeds = keys.filter((_, i) => mask & 1 << i)
    const original = screenings(issue, seeds)
    const { steps, opening } = fridayPlan(issue, seeds)
    if (original.length) assert.deepEqual(steps, original)
    assert.equal(steps.length > 0, seeds.length < keys.length)
    const seen = new Set(seeds)
    for (const step of steps) {
      const record = issue.rows[step.recordId ?? step.id]
      assert.ok(issue.films[step.slug].eligible)
      assert.equal(seen.has(step.slug), false)
      assert.ok(record.titles.includes(step.slug))
      assert.deepEqual(step.titles, record.titles)
      if (step !== opening) assert.deepEqual(record.titles.filter((key) => !seen.has(key)), [step.slug])
      seen.add(step.slug)
    }
  }
})

test('a printed QR opens exactly the films named on the paper, without stamps or implicit selections', () => {
  const issue = issueFor()
  for (const seeds of [[frequent], shared.slice(1), shared]) {
    const run = fridayPlan(issue, seeds)
    const ticket = makeTicket(issue, { ...state(seeds), done: [run.steps[0].slug] }, run, origin)
    const address = new URL(ticket.scan)
    assert.ok(ticket.scan.length <= 78)
    assert.deepEqual(readTicket(issue, address.hash), { start, seeds, first: undefined })
    assert.equal(address.searchParams.get('week'), issue.week)
    assert.equal(address.searchParams.has('k'), false)
    assert.ok(!ticket.scan.includes('done'))
  }
  assert.equal(printedTicket(issue, [...shared, guest], start), undefined)
  assert.equal(printedTicket(issue, shared, start, guest), undefined)
  for (const code of ['-1', 'zz', '1.1', '2.', '2.3.4.5', '0&open=시', '1&titles=시', 'a/b', ''])
    assert.equal(readTicket(issue, '#fri=' + start + '&k=' + code), undefined)
})

test('the pencil invitation replays one verified selection and never serialises the personal programme', () => {
  const issue = issueFor()
  const gap = coverStory(issue)
  const line = 'aB_xY1-3'
  const codes = new Set()
  for (const row of gap.run.steps) {
    const clip = makeCut(issue, { ...row, done: [guest], seeds: [frequent] }, start, line)
    const address = cutCode(issue, clip)
    const { hash, search } = new URL(address, origin)
    assert.equal(search, '?week=' + issue.week)
    assert.match(hash, /^#cut=[a-z0-9]{6}[ems]aB_xY1-3$/)
    assert.ok(inviteMatrix(origin + address))
    assert.ok(!codes.has(address))
    codes.add(address)
    assert.deepEqual(readCut(issue, hash), clip)
    assert.equal(clip.slug, row.slug)
    assert.equal(clip.kind, row.id === -2 ? 'e' : 's')
    assert.equal(clip.row.ai, row.ai)
    assert.equal(clip.row.week, row.week)
    assert.equal(clip.line, line)
    assert.ok(!['hit', 'left', 'done', 'seeds'].some(field => field in clip.row))
  }
  assert.notEqual(penPath(defaultLine), penPath(line))
  assert.equal(penPath(line).split('L').length, 16)
})

test('unavailable titles, unsupported dates, non-existent answers and spliced special editions are rejected', () => {
  const issue = issueFor()
  const { opening, steps } = coverStory(issue).run
  const hash = (step) => new URL(cutCode(issue, makeCut(issue, step, start)), origin).hash
  const first = hash(opening)
  for (const code of [first + 'A', first.slice(0,-1), first.slice(0,-1) + '!', '#cut=000' + first.slice(8),
    first.slice(0,8) + 'z' + first.slice(9), first.slice(0,9) + 'zz' + first.slice(11),
    hash(steps[1]).replace(/s(.{8})$/, 'e$1')]) assert.equal(readCut(issue, code), undefined)
  for (const date of ['2027-01-02', '2027-02-30', '2019-01-04', '2100-01-01', '2027-01-01foo']) {
    assert.equal(makeCut(issue, opening, date), undefined)
  }
  issue.films[opening.slug].eligible = false
  assert.equal(readCut(issue, first), undefined)
  assert.equal(makeCut(issue, opening, start), undefined)
})
