import { test } from 'node:test'
import assert from 'node:assert/strict'
import { createCatalog, rank } from '../match.js'
import { movieNight } from '../findings.js'
import { topics } from '../topics.js'
import { openRooms } from '../rooms.js'
import {
  orderId,
  countPairs,
  sameProgram,
  matchOrder,
  selectBill,
  selectionFrom,
  setSelection,
} from '../public/bill.js'
import { textFor, programUrl, remember, prepareSave, measuredWeek, savedMatch } from '../public/program.js'
import { pageFor } from '../pages.js'

const qs = Object.keys(topics.movie.questions).slice(0, 3)
const week = '2026-12-20'
const film = (slug) => ({ id: slug, name: slug, slug, n: 3, d: 4, by: [['m', 3, 4]] })
const fake = (expanded = false) =>
  createCatalog({
    week,
    questions: Object.fromEntries(
      [
        ['ab', 'ac', 'zz'],
        ['ab', 'bc', 'zz'],
        ['ac', 'bc', ...(expanded ? ['ab'] : [])],
      ].map((movies, i) => [
        qs[i],
        { text: qs[i], from: week, category: 'content-film', items: movies.map(film) },
      ])
    ),
  })
const catalog = fake()
const t = catalog.movie
const { plans } = movieNight(t)
const bill = { topic: t, size: 3, plans, step: 0 }
const site = 'https://test.invalid'
const forward = ['ab', 'ac']
const reverse = forward.slice().reverse()
function table(test, invited = false) {
  const rooms = openRooms(':memory:')
  test.after(() => rooms.close())
  const proposal = { qs, slugs: forward }
  const { code, key } = rooms.create(t, 3, invited ? null : { q: qs[0] }, invited ? { proposal } : {})
  const get = (member) => rooms.view(rooms.find(code), t, member)
  const act = (member, data) =>
    rooms.act(rooms.find(code), t, member, { version: get(member).version, ...data })
  const keys = [key]
  if (invited)
    assert.deepEqual(
      get(key).invitedPair.dates.map((d) => d.name),
      forward
    )
  for (const q of qs.slice(1))
    keys.push(act(null, { action: 'join', pick: invited ? undefined : { q } }).key)
  const vote = (member, slugs, extra = {}) => act(member, { action: 'vote', slugs, ...extra })
  return { rooms, get, act, vote, keys }
}
test('every two-week choice is counted once, including films below first place', () => {
  assert.equal(countPairs(plans), 5)
  const unique = new Set()
  for (const p of plans)
    for (const a of p.choices[0])
      for (const b of p.choices[1]) {
        const slugs = [a.slug, b.slug]
        assert.equal(new Set([a, b].flatMap((d) => d.evidence.map((s) => s.q))).size, 3)
        unique.add(slugs.slice().sort().join())
        assert.deepEqual(matchOrder(plans, slugs).dates, [a, b])
      }
  assert.equal(unique.size, 5)
  const selected = selectBill(bill, { keep: qs[0], skipped: ['ab', 'not-a-film'], reversed: true })
  assert.equal(selected.remaining, 1)
  assert.equal(selected.total, 3)
  assert.deepEqual(
    selected.dates.map((d) => d.slug),
    ['ac', 'zz']
  )
  const url = setSelection(new URL('/try/movie', site), selected)
  assert.deepEqual(selectBill(bill, selectionFrom(url.searchParams)), selected)
  assert.deepEqual(selectBill(bill, { keep: qs[0], skipped: ['ac'] }).dates, [])
  assert.equal(countPairs(plans, ['ac', 'ab', 'zz']), 0)
})
test('two people can have the same conditions as three, without merging their saved dates', () => {
  const p = remember(selectBill(bill))
  assert.equal(sameProgram(p, { ...p, questions: p.questions.slice().reverse() }), true)
  assert.equal(sameProgram(p, { ...p, size: 4 }), false)
  assert.equal(sameProgram(p, { ...p, questions: qs.slice(1) }), false)
  assert.equal(sameProgram(p, { ...p, dates: p.dates.slice().reverse() }), true)
  for (const step of [0, 1, 2]) {
    p.step = step
    const link = new URL(programUrl(p, site))
    const page = pageFor(catalog, link)
    assert.ok(page.private && !page.status)
    if (step) {
      assert.ok(!textFor(p).includes('이번에는'))
      assert.match(page.body, /완료/)
      assert.doesNotMatch(page.body, /data-bill-act="reverse"|data-action="start-order"/)
    }
    if (step === 1) assert.match(textFor(p), /남은 약속 · ac/)
    if (step === 2) assert.doesNotMatch(textFor(p), /남은 약속/)
  }
  assert.equal(pageFor(catalog, new URL(programUrl({ ...p, step: 5 }, site))).status, 400)
  const earlier = new URL(programUrl({ ...p, week: '2026-12-13' }, site))
  assert.match(pageFor(fake(true), earlier).body, /모든 질문에 언급됨/)
})
for (const invited of [false, true]) {
  test(
    (invited ? 'proposal' : 'regular') +
      ' rooms require unanimous consent to the ordered pair, not its set',
    (test) => {
      const {
        keys: [a, b, c],
        vote,
        get,
        act,
      } = table(test, invited)
      const initial = get(a)
      assert.equal(initial.vote, null)
      assert.equal(get(null).matches, undefined)
      assert.equal(get(null).pairVotes, undefined)
      assert.throws(() => vote(a, ['ab', 'ab']), { status: 409 })
      assert.throws(() => vote(a, ['does-not-exist', 'ac']), { status: 409 })
      assert.throws(() => vote(a, ['ab', 'zz']), { status: 409 })
      if (invited) {
        assert.throws(() => vote(a, ['zz', 'ac']), { status: 409 })
        assert.throws(() => act(b, { action: 'resize', size: 4 }), { status: 403 })
      }
      const concurrent = { version: initial.version, ballotVersion: initial.ballotVersion, previous: null }
      vote(a, forward)
      vote(b, reverse, concurrent)
      const split = vote(c, forward, concurrent)
      assert.ok(!split.final)
      assert.equal(split.pairVotes.length, 2)
      assert.equal(split.tally[orderId(forward)], 2)
      assert.equal(split.tally[orderId(reverse)], 1)
      assert.throws(() => vote(b, forward, concurrent), { status: 409 })
      assert.equal(vote(b, reverse).vote, null)
      const done = vote(b, forward)
      assert.ok(done.final)
      assert.deepEqual(
        done.finalPair.dates.map((x) => x.slug),
        forward
      )
      assert.throws(() => vote(c, reverse), { status: 409 })
      const start = Math.ceil(Date.now() / 60000) * 60000 + 600000
      const event = { start, minutes: 90, nextStart: start + 7 * 86400000 }
      assert.throws(() => act(b, { action: 'schedule', schedule: event }), { status: 403 })
      assert.throws(() => act(a, { action: 'schedule', schedule: { ...event, nextStart: start + 60000 } }))
      assert.throws(() => act(a, { action: 'schedule', schedule: { ...event, nextStart: undefined } }))
      const uid = act(a, { action: 'schedule', schedule: event }).schedule.uid
      assert.equal(get(c).schedule.nextStart, event.nextStart)
      assert.equal(get(null).schedule, undefined)
      assert.equal(
        act(a, { action: 'schedule', schedule: { ...event, nextStart: event.nextStart + 60000 } }).schedule
          .uid,
        uid
      )
      assert.equal(act(a, { action: 'schedule', schedule: null }).schedule, null)
    }
  )
}
test('veto, choice edits and stale clicks cannot carry a pair across different ballots', (test) => {
  const {
    keys: [a, b, c],
    vote,
    act,
    get,
  } = table(test)
  vote(a, forward)
  const prior = get(c)
  act(b, { action: 'exclude', id: 'ab' })
  assert.equal(get(a).vote, null)
  assert.throws(() => vote(a, forward), { status: 409 })
  assert.throws(
    () =>
      vote(c, ['zz', 'ac'], { version: prior.version, ballotVersion: prior.ballotVersion, previous: null }),
    { status: 409 }
  )
  vote(a, ['zz', 'ac'])
  act(b, { action: 'vote', id: 'bc' })
  assert.equal(get(c).pairVotes.length, 1)
  act(c, { action: 'pick', pick: { q: qs[1] } })
  assert.deepEqual(get(b).tally, {})
  assert.deepEqual(get(b).pairVotes, [])
})
test('preselected room checks evidence, distinct conditions, game capacity and actual party size', (test) => {
  const rooms = openRooms(':memory:')
  test.after(() => rooms.close())
  for (const proposal of [
    { qs, slugs: ['ac', 'ab', 'bc'] },
    { qs: qs.slice(0, 1), slugs: forward },
    { qs: [qs[0], qs[0]], slugs: forward },
    { qs, slugs: ['ab', 'zz'] },
    null,
  ]) {
    assert.throws(() => rooms.create(t, 3, null, { proposal }))
  }
  assert.throws(() => rooms.create(t, 2, null, { proposal: { qs, slugs: forward } }))
  assert.ok(rooms.create(t, 4, null, { proposal: { qs, slugs: reverse } }).code)
  assert.equal(
    rank(
      t,
      qs.map((q) => ({ q }))
    ).count,
    0
  )
})

test('a receipt preserves both times and the verdict after the original room would have expired', (test) => {
  const {
    rooms,
    keys: [a, b, c],
    vote,
    get,
    act,
  } = table(test, true)
  const day = 86400000,
    original = get(a).expires
  vote(a, forward)
  vote(b, forward)
  const done = vote(c, forward)
  assert.ok(done.expires > original)
  const start = Math.ceil(Date.now() / 60000) * 60000 + 3 * day
  const nextStart = start + 7 * day
  const schedule = { start, nextStart, minutes: 120 }
  const confirmed = act(a, { action: 'schedule', schedule })
  assert.equal(get(null).receipt, undefined)
  assert.match(confirmed.receipt, /^[\w-]{43}$/)
  assert.notEqual(done.receipt, confirmed.receipt)
  const p = remember(
    selectBill({
      ...bill,
      fixed: true,
      plans: confirmed.matches.plans,
      decided: true,
      receipt: confirmed.receipt,
      schedule: confirmed.schedule,
    })
  )
  const url = new URL(programUrl(p, site))
  for (const secret of [a, b, c, confirmed.schedule.uid, confirmed.code])
    assert.ok(!url.href.includes(secret))
  const open = (u) => pageFor(catalog, u, week, rooms.verifyReceipt)
  const shared = open(url)
  assert.equal(shared.status, undefined)
  assert.equal(shared.path, url.pathname + url.search)
  assert.ok(shared.title.includes('ab → ac'))
  assert.match(shared.body, /3명 모두 이 순서에 동의했어요/)
  assert.doesNotMatch(shared.body, /data-action="start-order"/)
  assert.equal(shared.body.match(/class="slot-time"/g).length, 2)
  assert.match(shared.body, /data-bill-act="card"/)
  assert.doesNotMatch(textFor(p), /정할까요/)
  assert.ok(qs.every((q) => textFor(p).includes('/q/' + q)))
  assert.match(textFor(p), /\/e\/ab/)
  for (const key of ['at', 'receipt', 'size', 'pick', 'q']) {
    const copy = new URL(url)
    if (key === 'at') copy.searchParams.set(key, [start, nextStart + 60000, 120].join('.'))
    else if (key === 'size') copy.searchParams.set(key, '4')
    else if (key === 'receipt') copy.searchParams.set(key, 'A'.repeat(43))
    else {
      const values = copy.searchParams.getAll(key)
      copy.searchParams.delete(key)
      for (const value of values.reverse()) copy.searchParams.append(key, value)
    }
    assert.equal(open(copy).status, 400)
  }
  test.mock.method(Date, 'now', () => original + day)
  assert.equal(get(c).schedule.nextStart, nextStart)
  assert.throws(() => act(a, { action: 'schedule', schedule: { ...schedule, minutes: 30 } }))
  assert.throws(() => act(a, { action: 'schedule', schedule: { ...schedule, start: start - 60000 } }))
  assert.throws(
    () => act(a, { action: 'schedule', schedule: { ...schedule, start: nextStart - day } }),
    /지난 약속의 시작/
  )
  const updated = act(a, { action: 'schedule', schedule: { ...schedule, nextStart: nextStart + 21 * day } })
  assert.notEqual(updated.receipt, confirmed.receipt)
  assert.ok(updated.expires > updated.schedule.nextStart)
  assert.equal(get(c).schedule.start, start)
  assert.equal(get(c).schedule.uid, confirmed.schedule.uid)
  assert.equal(open(url).status, undefined)
  Date.now.mock.mockImplementation(() => updated.expires + 1)
  rooms.clean()
  assert.throws(() => get(a), { status: 404 })
  assert.equal(open(url).status, undefined)
})
test('a party of two can finish a three-condition proposal when one person cannot join', (test) => {
  const r = openRooms(':memory:')
  test.after(() => r.close())
  const { code, key } = r.create(t, 3, null, { proposal: { qs, slugs: forward } })
  const get = (member) => r.view(r.find(code), t, member)
  const act = (k, action, data) => r.act(r.find(code), t, k, { action, version: get(k).version, ...data })
  const b = act(null, 'join').key
  assert.throws(() => act(b, 'resize', { size: 2 }), { status: 403 })
  act(key, 'resize', { size: 2 })
  assert.equal(get(b).size, 2)
  assert.deepEqual(get(b).qs, qs)
  act(b, 'vote', { slugs: reverse })
  const done = act(key, 'vote', { slugs: reverse })
  assert.ok(done.final)
  const saved = remember(
    selectBill({
      topic: t,
      size: 2,
      plans: done.matches.plans,
      receipt: done.receipt,
      decided: true,
      fixed: true,
    })
  )
  assert.equal(pageFor(catalog, new URL(programUrl(saved, site)), week, r.verifyReceipt).status, undefined)
})
test('vetoed alternatives can be shared or proposed without disclosing the original vetoes', (test) => {
  const r = openRooms(':memory:')
  test.after(() => r.close())
  for (const [size, n] of [
    [2, 2],
    [3, 2],
    [4, 4],
  ]) {
    const questions = Object.keys(topics.movie.questions).slice(0, n)
    const f = createCatalog({
      week,
      questions: Object.fromEntries(
        questions.map((q, i) => [
          q,
          {
            text: q,
            from: week,
            items: (i === 0 ? ['first', 'spare'] : ['second']).map(film),
          },
        ])
      ),
    })
    const input = Array.from({ length: size }, (_, i) => ({ q: questions[i % n] }))
    const options = rank(f.movie, input, ['first']).plans
    const saved = remember(selectBill({ topic: f.movie, size, plans: options }))
    const slugs = saved.dates.map((d) => d.slug)
    assert.ok(slugs.includes('spare'))
    const link = new URL(programUrl(saved, site))
    const page = pageFor(f, link)
    assert.ok(!link.href.includes('first'))
    assert.match(page.body, /data-action="start-order"/)
    const { code, key } = r.create(f.movie, size, null, { proposal: { qs: questions, slugs } })
    assert.deepEqual(
      r.view(r.find(code), f.movie, key).invitedPair.dates.map((d) => d.slug),
      slugs
    )
  }
})
test('a pinned vote selects the exact two candidates, even for an overlapping lock or a lower-ranked movie', () => {
  const groups = ['abc', 'abd', 'acd']
  const questions = Object.keys(topics.movie.questions).slice(0, 4)
  const f = createCatalog({
    week,
    questions: Object.fromEntries(
      questions.map((q, i) => [
        q,
        {
          text: q,
          from: week,
          items: groups.filter((g) => g.includes('abcd'[i])).map(film),
        },
      ])
    ),
  })
  const offers = rank(
    f.movie,
    questions.map((q) => ({ q }))
  ).plans
  assert.ok(offers.length >= 2)
  for (const plan of offers) {
    const pin = plan.dates.map((d) => d.slug).reverse()
    const selected = selectBill({ topic: f.movie, size: 4, plans: offers }, { pin })
    assert.deepEqual(
      selected.dates.map((d) => d.slug),
      pin
    )
    assert.deepEqual(selected.skipped, [])
    assert.deepEqual(selectBill(selected.bill, { pin, reversed: true }).dates, plan.dates)
  }
  const other = ['zz', 'ac']
  const selected = selectBill(bill, { pin: other })
  assert.deepEqual(
    selected.dates.map((d) => d.slug),
    other
  )
  assert.deepEqual(selected.skipped, [])
  assert.equal(selected.total, 5)
})

test('saving a familiar pair never silently drops times, confirmations or progress', () => {
  const current = remember(selectBill(bill))
  const dated = { ...current, schedule: { start: 1800000000000, nextStart: 1800604800000, minutes: 120 } }
  const same = prepareSave(remember(selectBill(bill)), dated)
  assert.deepEqual(same.entry, dated)
  assert.equal(same.reason, '')
  const complete = { ...dated, step: 2 }
  const resaved = prepareSave({ ...current, step: 1 }, complete)
  assert.equal(resaved.entry.step, 2)
  assert.deepEqual(resaved.entry.schedule, dated.schedule)
  assert.equal(resaved.reason, '')
  assert.match(prepareSave(current, complete).reason, /완료 기록/)
  assert.match(prepareSave(remember(selectBill(bill, { reversed: true })), dated).reason, /순서.*시간/)
  const confirmed = { ...dated, decided: true, receipt: 'original' }
  const other = { ...confirmed, receipt: 'revised', schedule: { ...dated.schedule, minutes: 90 } }
  assert.match(prepareSave(other, confirmed).reason, /시간.*전원 동의/)
  assert.match(prepareSave({ ...current, decided: true }, confirmed).reason, /시간.*전원 동의/)
  assert.equal(prepareSave(confirmed, confirmed).reason, '')
})

test('either order of a legacy double save targets only the chosen record', () => {
  const current = remember(selectBill(bill))
  const other = { ...remember(selectBill(bill, { reversed: true })), step: 2 }
  for (const records of [
    [current, other],
    [other, current],
  ]) {
    assert.equal(savedMatch(records, current), current)
    assert.equal(savedMatch(records, other), other)
  }
  assert.equal(savedMatch([other], current), other)
  assert.match(prepareSave(current, savedMatch([other], current)).reason, /순서.*완료/)
  assert.equal(savedMatch([], current), undefined)
})

test('a date picked for the remaining film never invents a first date', () => {
  const p = {
    ...remember(selectBill(bill)),
    step: 1,
    schedule: { start: null, nextStart: 1800604800000, minutes: 120 },
  }
  const url = new URL(programUrl(p, site))
  assert.equal(url.searchParams.get('at'), '0.1800604800000.120')
  const page = pageFor(catalog, url)
  assert.ok(!page.status && page.private)
  assert.match(page.body, /저장한 날짜가 없어요/)
  assert.match(page.body, /남은 일정 받기/)
  assert.doesNotMatch(textFor(p), /1970|NaN|undefined/)
  assert.match(textFor(p), /저장한 날짜가 없어요/)
  url.searchParams.set('receipt', 'A'.repeat(43))
  assert.equal(pageFor(catalog, url, week, () => true).status, 400)
})

test('recovered measurements carry their own week through saved and exported evidence', () => {
  const old = '2026-10-25'
  const p = remember(selectBill({ ...bill, originalWeek: old }))
  assert.equal(p.week, old)
  assert.equal(measuredWeek(p), week)
  assert.equal(new URL(programUrl(p, site)).searchParams.get('week'), old)
  assert.ok(textFor(p).includes(week + ' 기준'))
  assert.ok(!textFor(p).includes(old))
  assert.ok(p.keptReason && textFor(p).includes('‘' + p.keptReason + '’'))
  assert.equal(measuredWeek({ week: old }), old)
})
