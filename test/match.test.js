import { test } from 'node:test'
import assert from 'node:assert/strict'
import { createCatalog, rank, validatePick, listPicks } from '../match.js'
import { condense } from '../sync.js'
import { topics } from '../topics.js'

const [qa, qb, qc] = topics.outing.samples
const picks = [
  { q: qa, id: 'a' },
  { q: qb, id: 'b' },
]
const entry = (id, n, slug = id, name = id) => ({ id, name, slug, n, d: 10, by: [['A', n, 10]] })
const question = (slug, items) => ({ slug, items, text: slug, category: 'places' })
function outing() {
  return createCatalog({
    week: '2026-12-20',
    questions: {
      [qa]: question(qa, [entry('a', 10), entry('b', 1), entry('c', 4)]),
      [qb]: question(qb, [entry('a', 1), entry('b', 10), entry('c', 4)]),
      [qc]: question(qc, [entry('d', 10)]),
    },
  }).outing
}

test('a balanced option nobody proposed comes first regardless of order or duplicated preferences', () => {
  const t = outing()
  for (const inputs of [picks, picks.toReversed(), [...picks, picks[0], picks[0]]]) {
    const out = rank(t, inputs)
    assert.equal(out.count, 3)
    assert.equal(out.top[0].id, 'c')
    assert.equal(out.top[0].proposed, false)
    assert.deepEqual(out.top[0].score, [0.4, 0.4])
    assert.ok(out.top[1].proposed)
  }
})

test('a missing signal stays missing, with explicit ways to find a compromise', () => {
  const t = outing()
  const out = rank(t, [...picks, { q: qc }])
  assert.equal(out.count, 0)
  assert.equal(out.options.length, 1)
  assert.equal(out.options[0].total, 3)
  assert.deepEqual(out.options[0].change, [qc])
  assert.deepEqual(out.top[0].missing, [qc])
  assert.ok(out.top.every((v) => v.evidence.every((e) => e.q !== qc)))
  assert.equal(out.changedBy.find((x) => x.q === qc).extra, 3)
  assert.deepEqual(rank(t, picks, ['a', 'b', 'c']).top, [])
})

test('IDs from unrelated questions cannot earn a signal', () => {
  const t = outing()
  assert.equal(validatePick(t, { q: qa, id: 'a' }), true)
  assert.equal(validatePick(t, { q: qa, id: 'd' }), false)
  assert.equal(validatePick(t, { q: qa, id: false }), false)
  assert.equal(validatePick(t, { q: 'unlisted' }), false)
  assert.deepEqual(listPicks(t, 'a')[0].reasons, [qa, qb])
})

test('verified game capacity is an independent constraint even for identical requests', () => {
  const q = topics.game.samples[0]
  const t = createCatalog({
    week: '2026-12-20',
    questions: {
      [q]: question(q, [
        entry('a', 10, '잇-테이크-투'),
        entry('b', 4, 'stardew-valley-2'),
        entry('c', 9, 'unknown'),
      ]),
    },
  }).game
  assert.equal(rank(t, [{ q }, { q }]).top[0].id, 'a')
  const out = rank(t, [{ q }, { q }, { q }])
  assert.equal(out.top[0].id, 'b')
  assert.equal(out.count, 1)
  assert.equal(out.tooSmall[0].max, 2)
  const proposal = rank(t, [{ q, id: 'a' }, { q }, { q }]).comparisons[0]
  assert.equal(proposal.tooSmall, true)
  assert.equal(proposal.game.max, 2)
  assert.equal(out.unknown, 1)
})

test('travel cards and streaming platforms are not destinations or movies', () => {
  const [trip] = topics.trip.samples
  const [movie] = topics.movie.samples
  const t = createCatalog({
    week: '2026-12-20',
    questions: {
      [trip]: question(trip, [entry('a', 8, 'card', '트래블월렛'), entry('b', 4, 'jp', '일본')]),
      [movie]: question(movie, [entry('a', 9, 'net', '넷플릭스'), entry('b', 4, 'movie', '영화 제목')]),
    },
  })
  assert.deepEqual([...t.trip.people.keys()], ['b'])
  assert.deepEqual([...t.movie.people.keys()], ['b'])
})

test('only models still measured in the selected week count toward the four-week denominator', () => {
  const q = condense({
    question: { slug: 'q', text: '질문', categories: ['kind'] },
    week_start: '2026-12-20',
    entities: [{ id: 'a', slug: 'entity', name: '후보' }],
    models: [
      { model_id: 1, name: 'A' },
      { model_id: 2, name: 'B' },
    ],
    cells_4w: {
      from_week: '2026-11-29',
      to_week: '2026-12-20',
      cells: [
        { entity_id: 'a', model_id: 1, trials: 4, mentions: 2 },
        { entity_id: 'a', model_id: 2, trials: 3, mentions: 0 },
        { entity_id: 'a', model_id: 3, trials: 2, mentions: 1 },
      ],
    },
  })
  assert.equal(q.items[0].n, 2)
  assert.equal(q.items[0].d, 7)
  assert.deepEqual(q.items[0].by, [['A', 2, 4]])
})

test('a one-person compromise preserves the original idea, and predicts the exact intersection', () => {
  const other = 'places-best-general'
  const t = createCatalog({
    week: '2026-12-20',
    questions: {
      [qa]: question(qa, [entry('proposal', 9), entry('another', 5)]),
      [qb]: question(qb, [entry('possible', 8), entry('excluded', 2)]),
      [qc]: question(qc, [entry('proposal', 5), entry('possible', 4), entry('excluded', 2)]),
      [other]: question(other, [entry('another', 8), entry('possible', 6)]),
    },
  }).outing
  const inputs = [{ q: qa, id: 'proposal' }, { q: qb }]
  const out = rank(t, inputs, ['excluded'])
  assert.equal(out.count, 0)
  const change = out.changes.find((c) => c.from === qa)
  assert.equal(change.name, 'proposal')
  assert.deepEqual(
    change.alternatives.map((a) => a.q),
    [qc]
  )
  assert.equal(change.alternatives[0].total, 1)
  assert.deepEqual(change.alternatives[0].examples, ['possible'])
  const changed = { ...inputs[0], q: change.alternatives[0].q }
  assert.ok(validatePick(t, changed))
  assert.equal(rank(t, [changed, inputs[1]], ['excluded']).count, change.alternatives[0].total)
  assert.ok(!rank(t, [...inputs, inputs[0]]).changes.some((c) => c.from === qa))
  // The second person can still change their reason to converge on the first proposal.
  const remaining = rank(t, inputs, ['possible', 'excluded']).changes
  assert.ok(remaining.length > 0)
  assert.ok(remaining.every((change) => change.from === qb))
  assert.equal(rank(t, inputs, ['possible', 'excluded', 'another', 'proposal']).changes.length, 0)
})

test('removing one question predicts the new first choice while keeping the original party size', () => {
  const t = outing()
  for (const x of rank(t, picks).changedBy) {
    const other = picks.find((p) => p.q !== x.q)
    const predicted = rank(t, [other, other]).top[0]
    assert.equal(x.alternative.id, predicted.id)
    assert.equal(x.alternative.mentions, 1)
  }
  const more = rank(t, [...picks, picks[0]])
  assert.equal(more.changedBy.length, 2)
})
test('search handles Korean initials, spaces, alternate names and exact matches before frequency', () => {
  const t = createCatalog({
    week: '2026-12-20',
    questions: {
      [qa]: question(qa, [
        entry('a', 1, 'museum', '국립중앙박물관'),
        entry('b', 6, 'child', '국립중앙박물관 어린이박물관'),
        entry('x', 6, 'terraria-2', 'Terraria'),
      ]),
    },
  }).outing
  assert.equal(listPicks(t, 'ㄱㄹㅈㅇㅂㅁㄱ').length, 2)
  assert.equal(listPicks(t, '국립 중앙 박물관')[0].id, 'a')
  assert.equal(listPicks(t, '테라리아')[0].id, 'x')
  assert.deepEqual(listPicks(t, '...'), [])
})

test('malformed weekly counts are rejected before replacing any saved measurement', () => {
  const row = {
    question: { slug: 'q', text: '질문' },
    week_start: '2026-12-20',
    models: [{ model_id: 'm', name: 'Model' }],
    entities: [{ id: 'a', name: '이름', slug: 'a' }],
    cells_4w: { from_week: '2026-11-29', to_week: '2026-12-20', cells: [] },
  }
  for (const [mentions, trials] of [
    [-1, 4],
    [5, 4],
    ['3', 4],
    [1.2, 4],
    [1, 0],
  ]) {
    row.cells_4w.cells = [{ entity_id: 'a', model_id: 'm', mentions, trials }]
    assert.throws(() => condense(row), /Invalid measurement counts/)
  }
  row.cells_4w.from_week = null
  assert.throws(() => condense(row), /Incomplete measurement/)
})
