import { test } from 'node:test'
import assert from 'node:assert/strict'
import { sync } from '../sync.js'
import { refreshStore } from '../server.js'
import { topics } from '../topics.js'
const baseline = '2026-12-20'
function stub(t, fn) {
  // Replace the credential and transport before making any call in this process.
  const original = process.env.GENRANK_API_KEY
  process.env.GENRANK_API_KEY = ['grk', 'offline'].join('_')
  t.after(() => {
    if (original === undefined) delete process.env.GENRANK_API_KEY
    else process.env.GENRANK_API_KEY = original
  })
  t.mock.method(console, 'warn', () => {})
  t.mock.method(console, 'log', () => {})
  return t.mock.method(globalThis, 'fetch', fn)
}
const runs = (week) => ({ runs: [{ week_start: week, scope: 'national', status: 'completed' }] })
const saved = {
  version: 2,
  week: baseline,
  questions: Object.fromEntries(
    Object.values(topics)
      .flatMap((t) => Object.keys(t.questions))
      .map((q) => [q, { cached: true }])
  ),
}
test('a cached 200 and a regressing run cannot replace the verified week', async (t) => {
  const call = stub(t, async () =>
    Response.json(runs(baseline), { headers: { 'X-GenRank-Stale': '2026-12-19T03:00:00Z' } })
  )
  await assert.rejects(sync(saved), { code: 'STALE_MEASUREMENT', retryAfter: 60 })
  call.mock.mockImplementation(async () => Response.json(runs('2026-12-13')))
  await assert.rejects(sync(saved), { retryAfter: 60 })
  call.mock.mockImplementation(async () => Response.json(runs(baseline)))
  assert.equal(await sync(saved), saved)
  assert.equal(call.mock.callCount(), 3)
})
test('throttling, service outage and outdated batches preserve data and respect the next permitted read', async (t) => {
  const call = stub(t, async () => Response.json({}, { status: 429, headers: { 'Retry-After': '3600' } }))
  const store = { snapshot: saved, replace: () => assert.fail('must never publish a partial batch') }
  const now = Date.now()
  await refreshStore(store)
  assert.equal(store.delayed, true)
  assert.ok(store.retryAt >= now + 3600000)
  call.mock.mockImplementation(async () =>
    Response.json({}, { status: 503, headers: { 'Retry-After': '128' } })
  )
  await assert.rejects(sync(saved), { retryAfter: 128 })
  call.mock.mockImplementation(async (url) =>
    url.pathname.endsWith('/runs')
      ? Response.json(runs('2026-12-27'))
      : Response.json({ results: [] }, { headers: { 'X-GenRank-Stale': 'previous', 'Retry-After': '300' } })
  )
  await assert.rejects(sync(saved), { code: 'STALE_MEASUREMENT', retryAfter: 300 })
  assert.equal(call.mock.callCount(), 4)
  await refreshStore(store, async () => ({ ...saved, week: '2026-12-06' }))
  assert.equal(store.snapshot, saved)
  assert.equal(store.delayed, true)
  await refreshStore(store, async (old) => old)
  assert.equal(store.delayed, false)
  assert.equal(store.retryAt, null)
})
