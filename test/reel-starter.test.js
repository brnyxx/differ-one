import { test } from 'node:test'
import assert from 'node:assert/strict'
import { firstChoice, festival, screenings, ticketCode, printedTicket, readTicket } from '../public/reel-model.js'
import { fridayPlan } from '../public/reel-discovery.js'
import { makeTicket } from '../public/reel-festival.js'
import { calendarText, posterBlob } from '../public/reel-export.js'
import { pinKey, readPin, savedProgrammes, forgetEverywhere } from '../public/reel-library.js'
import { programme } from '../public/reel-programme.js'

const first = '라디오-스타-영화'
const week = '2027-01-03'
const start = '2027-01-08'
const origin = 'https://differ.brian-dev.cloud'

function issueFor(answers = [
  [first, '완득이'], ['완득이', '극한직업'],
  [first, '리틀-포레스트', '국제시장'], [first, '수상한-그녀', '7번방의-선물'],
]) {
  const rows = answers.map((titles, id) => ({
    titles, id, ai: id % 2 ? 'Claude' : 'ChatGPT', week: id < 2 ? '2026-12-27' : week,
  }))
  const films = Object.fromEntries([...new Set(answers.flat())].map(slug => [slug, {
    eligible: Object.hasOwn(programme, slug), count: rows.filter(row => row.titles.includes(slug)).length,
  }]))
  return { rows, films, week, start: 0, path: '/reel/family', slug: 'film-korean-best-general-6', text: '가족과 함께 볼 한국 영화는?' }
}

test('a first-time visitor must choose the opening explicitly before the normal sequence begins', () => {
  const issue = issueFor()
  const copy = structuredClone(issue)
  assert.equal(firstChoice(issue), first)
  for (const invalid of [undefined, '', '완득이', '없는-작품', '__proto__']) {
    assert.deepEqual(fridayPlan(issue, [], invalid), { steps: [], alternatives: [] })
  }
  const run = fridayPlan(issue, [], first)
  assert.equal(run.first, first)
  assert.deepEqual(run.steps[0], {
    ...issue.rows[2], id: -1, recordId: 2, slug: first, manual: true, starter: true,
    hit: [], left: issue.rows[2].titles,
  })
  assert.deepEqual(run.steps.map(step => step.slug), [first, '완득이', '극한직업'])
  assert.deepEqual(run.steps.slice(1), screenings(issue, [first]))
  assert.equal(run.hinge.rest[0].slug, first)
  assert.deepEqual(issue, copy)
})

test('count actual answers once and break ties by recency, answer order and title order', () => {
  const issue = issueFor([
    ['미확인', '기생충', '시'], ['미확인', '기생충'],
    ['미확인', '시', '완득이', '완득이'], ['미확인', '완득이'],
  ])
  issue.films['올드보이'] = { eligible: true, count: 99 }
  assert.equal(firstChoice(issue), '시')
  issue.rows.reverse()
  assert.equal(firstChoice(issue), '시')
  issue.films['시'].eligible = false
  assert.equal(firstChoice(issue), '완득이')
  const none = issueFor([['미확인']])
  assert.equal(firstChoice(none), undefined)
  assert.equal(festival(none, [], '미확인').steps.length, 0)
  const single = festival(issueFor([[first]]), [], first)
  assert.equal(single.steps.length, 1)
  assert.equal(single.hinge, null)
})

test('an explicit first film survives both links while forged and ambiguous openings fail', () => {
  const issue = issueFor()
  const hash = path => new URL(path, origin).hash
  const link = hash(ticketCode(issue, [], start, first))
  const qr = hash(printedTicket(issue, [], start, first))
  for (const value of [link, qr]) {
    assert.deepEqual(readTicket(issue, value), { seeds: [], start, first })
  }
  assert.equal(printedTicket(issue, [], start, '완득이'), undefined)
  assert.equal(printedTicket(issue, [], start), undefined)
  for (const bad of [
    hash(ticketCode(issue, [], start)), hash(ticketCode(issue, [], start, '완득이')),
    hash(ticketCode(issue, [], start, '미확인')), hash(ticketCode(issue, [], '2027-01-09', first)),
    link + '&titles=완득이', link + '&open=완득이', link + '&k=0',
    qr + '&open=완득이', qr + '&k=0', qr + '&titles=', qr + '&o=0',
    '#fri=' + start + '&o=zz', '#fri=' + start + '&o=-1', '#fri=' + start + '&open=' + first,
  ]) assert.equal(readTicket(issue, bad), undefined)
  issue.films[first].eligible = false
  assert.equal(readTicket(issue, link), undefined)
  assert.equal(readTicket(issue, qr), undefined)
})

// Keep browser stand-ins local to each test, including Node's optional localStorage.
function substitute(t, key, value) {
  const original = Object.getOwnPropertyDescriptor(globalThis, key)
  t.after(() => {
    if (original) Object.defineProperty(globalThis, key, original)
    else delete globalThis[key]
  })
  Object.defineProperty(globalThis, key, { configurable: true, value })
}

test('a saved first film is visible from other lists and survives clearing a watch stamp', t => {
  const issue = issueFor()
  const saved = { seeds: [], first, week, start, done: [first] }
  const store = new Map([[pinKey(issue), JSON.stringify(saved)]])
  substitute(t, 'localStorage', {
    getItem: key => store.get(key) ?? null,
    setItem: (key, value) => store.set(key, value),
  })
  assert.deepEqual(readPin(issue), saved)
  assert.equal(savedProgrammes(issue.path), '')
  assert.match(savedProgrammes('/'), /처음 고른 영화 〈라디오 스타〉/)
  forgetEverywhere(first)
  assert.deepEqual(readPin(issue), { ...saved, done: [] })
  for (const bad of [undefined, '', '미확인', '완득이', '__proto__']) {
    store.set(pinKey(issue), JSON.stringify({ ...saved, first: bad }))
    assert.equal(readPin(issue), undefined)
  }
})

test('a first film appears in the calendar and poster without any implied viewing history', async t => {
  const issue = issueFor()
  const run = fridayPlan(issue, [], first)
  const ticket = makeTicket(issue, { seeds: [], start, done: [] }, run, origin)
  assert.ok(ticket.steps.every(step => !step.seen))
  assert.ok(ticket.scan.length <= 78)
  assert.deepEqual(readTicket(issue, new URL(ticket.scan).hash), { seeds: [], start, first })
  const calendar = calendarText(ticket).replaceAll('\r\n ', '')
  assert.match(calendar, /처음 고른 영화 〈라디오 스타〉/)
  assert.match(calendar, /DTSTART:20270108T110000Z/)
  assert.ok(calendar.includes(ticket.link))
  const words = []
  const context = {
    fillRect() {}, drawImage() {}, measureText: () => ({ width: 100 }),
    fillText: text => words.push(text),
  }
  const canvas = { getContext: () => context, toBlob: (end, type) => end(new Blob([], { type })) }
  substitute(t, 'document', { createElement: () => canvas, fonts: { ready: Promise.resolve() } })
  substitute(t, 'Image', class { async decode() {} })
  await posterBlob(ticket)
  assert.ok(words.includes('처음 고른 영화 〈라디오 스타〉'))
  assert.ok(words.includes('상영표 열기 →'))
  assert.ok(!words.some(text => /빼고 만든|관람 완료|undefined/.test(text)))
})

test('a saved proposal keeps its ordered exclusions, but cannot add films outside its own ticket', t => {
  const issue = issueFor()
  const seeds = ['완득이', '극한직업', '리틀-포레스트']
  const saved = { seeds, first: undefined, week, start, done: [] }
  let passed = ['극한직업', '완득이']
  substitute(t, 'localStorage', {
    getItem: () => JSON.stringify({ ...saved, passed }),
  })
  assert.deepEqual(readPin(issue), { ...saved, passed })
  for (const invalid of [['완득이', '완득이'], [first], [null], [], '완득이']) {
    passed = invalid
    assert.deepEqual(readPin(issue), saved)
  }
})
