import { test } from 'node:test'
import assert from 'node:assert/strict'
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { addAnswerWeeks, filmAnswer, readAnswerWeeks } from '../answer-weeks.js'
import { aiServices } from '../public/ai.js'
import { topics } from '../topics.js'

const slug = 'korean-films-all-time-ko'
const week = '2026-12-27'
const previous = '2026-12-20'
const from = '2026-12-06'
const models = ['GPT-6 Luna', 'Claude Haiku 5.5', 'Gemini 3.5 Flash-Lite',
  'Google AI Overviews', 'Naver AI Briefing', 'Naver AI Tab'].map((name, model_id) => ({ model_id, name }))

function result(slug, date) {
  return {
    question: { slug, text: '질문' }, week_start: date, models,
    entities: [{ id: 'a', name: '영화', slug: '영화' }],
    cells_4w: { from_week: from, to_week: date, cells: [
      { entity_id: 'a', model_id: 0, trials: 4, mentions: 1 },
    ] },
    responses: models.map(({ model_id }) => ({
      status: 'ok', week_start: date, model_id, text: 'private-text',
      entities: [
        { slug: '출처', role: 'source' },
        { slug: '영화-' + model_id, role: 'answer', extra: 'private-field' },
        { slug: '영화-' + model_id, role: 'answer' },
      ],
    })).reverse(),
  }
}

const answer = (slug, week) => ({ slug, week, services: aiServices.map((_, i) => ['영화-' + i]) })
async function scratch(t) {
  const dir = await mkdtemp(join(tmpdir(), 'answer-weeks-'))
  t.after(() => rm(dir, { force: true, recursive: true }))
  return join(dir, 'answer-weeks.json')
}

test('only answer slugs survive in service order and an empty successful list stays empty', () => {
  const row = result(slug, week)
  assert.deepEqual(filmAnswer(row, slug, week), answer(slug, week))
  row.responses[0].entities = []
  assert.deepEqual(filmAnswer(row, slug, week).services.at(-1), [])
  assert.equal(filmAnswer(row, slug, previous), null)
  assert.equal(filmAnswer(row, 'film-korean-best-general-6', week), null)
  const other = 'film-japanese-best-general'
  assert.equal(filmAnswer(result(other, week), other, week), null)
})

test('an absent, duplicated, failed or mismatched service invalidates the entire question-week', () => {
  for (const change of [
    (r) => r.pop(),
    (r) => r.push(r[0]),
    (r) => { r[2].week_start = previous },
    (r) => { r[3].status = 'error' },
    (r) => { r[4].model_id = 44 },
    (r) => { r[5].entities = null },
  ]) {
    const row = result(slug, week)
    change(row.responses)
    assert.equal(filmAnswer(row, slug, week), null)
  }
})

test('bad or mismatched caches are optional and only in-window rows can be archived', async (t) => {
  const file = await scratch(t)
  const snapshot = { week, questions: { [slug]: { week, from, items: [{}] } } }
  t.mock.method(console, 'warn', () => {})
  for (const contents of ['{', JSON.stringify({ week: previous, rows: [answer(slug, previous)] })]) {
    await writeFile(file, contents)
    assert.deepEqual(await readAnswerWeeks(file, snapshot), [])
  }
  await writeFile(file, JSON.stringify({ week, rows: [
    answer(slug, '2026-11-29'), answer(slug, '2027-01-03'), answer('other', week),
    { ...answer(slug, from), services: [[]] },
    { ...answer(slug, week), text: 'private-text' },
  ] }))
  assert.deepEqual(await readAnswerWeeks(file, snapshot), [answer(slug, week)])
})

test('weekly refresh uses bulk responses and three overlapping weeks, then requests only the single hole', async (t) => {
  const file = await scratch(t)
  const env = { DATA_DIR: process.env.DATA_DIR, GENRANK_API_KEY: process.env.GENRANK_API_KEY }
  t.after(() => {
    for (const [k, value] of Object.entries(env)) {
      if (value === undefined) delete process.env[k]
      else process.env[k] = value
    }
  })
  process.env.DATA_DIR = dirname(file)
  process.env.GENRANK_API_KEY = ['grk', 'offline'].join('_')
  const requests = []
  t.mock.method(globalThis, 'fetch', async (url) => {
    requests.push(url)
    if (url.pathname.endsWith('/runs'))
      return Response.json({ runs: [{ scope: 'national', status: 'completed', week_start: week }] })
    if (url.pathname.endsWith('/questions/results'))
      return Response.json({ results: url.searchParams.get('slugs').split(',').map((s) => result(s, week)) })
    return Response.json(result(slug, from))
  })
  const { sync, readIndex } = await import('../sync.js?answer-weeks')
  const saved = Object.keys(topics.movie.questions).flatMap((s) =>
    ['2026-11-29', from, '2026-12-13', previous].map((d) => answer(s, d)))
  const latest = await sync({ week: previous, answerWeeks: saved.filter((r) => r.slug !== slug || r.week !== from) })
  assert.equal(latest.answerWeeks.length, 48)
  assert.equal(requests.length, 6)
  assert.ok(requests.every((url) => url.searchParams.get('language') === 'ko'))
  assert.equal(requests.at(-1).pathname, '/api/v2/questions/' + slug + '/results')
  assert.equal(requests.at(-1).searchParams.get('week'), from)
  const cache = await readFile(file, 'utf8')
  const index = await readFile(join(process.env.DATA_DIR, 'index.json'), 'utf8')
  assert.doesNotMatch(index + cache, /private-text|private-field|offline/)
  assert.equal(JSON.parse(index).answerWeeks, undefined)
  assert.deepEqual(JSON.parse(cache), { week, rows: latest.answerWeeks })
  const reopened = await readIndex()
  assert.deepEqual(reopened.answerWeeks, latest.answerWeeks)
  assert.equal(await sync(reopened), reopened)
  assert.equal(requests.length, 7)
  assert.ok(requests.at(-1).pathname.endsWith('/runs'))
})

test('a cold cache fills in bounded batches without downloading a complete date twice', async (t) => {
  const file = await scratch(t)
  const questions = Object.fromEntries(Object.keys(topics.movie.questions)
    .map((s) => [s, { week, from, items: [{}] }]))
  const seen = new Set()
  const request = t.mock.fn(async (endpoint) => {
    seen.add(endpoint)
    const url = new URL(endpoint, 'https://example.org/')
    return result(url.pathname.split('/')[2], url.searchParams.get('week'))
  })
  let snapshot = { week, questions }
  for (let count = 12; count <= 48; count += 12) {
    snapshot = await addAnswerWeeks(file, snapshot, snapshot.answerWeeks, [], request)
    assert.equal(request.mock.callCount(), count)
    assert.equal(seen.size, count)
    assert.equal(snapshot.answerWeeks.length, count)
  }
})

test('a throttled history request keeps current data and defers subsequent optional calls', async (t) => {
  const file = await scratch(t)
  const snapshot = { week, questions: { [slug]: { week, from, items: [{}] } } }
  t.mock.method(console, 'warn', () => {})
  const request = t.mock.fn(async () => { throw Object.assign(new Error('throttled'), { retryAfter: 80 }) })
  const partial = await addAnswerWeeks(file, snapshot, [], [answer(slug, week)], request)
  assert.equal(partial.questions, snapshot.questions)
  assert.deepEqual(await readAnswerWeeks(file, snapshot), [answer(slug, week)])
  assert.equal(await addAnswerWeeks(file, partial, partial.answerWeeks, [], request), partial)
  assert.equal(request.mock.callCount(), 1)
})
