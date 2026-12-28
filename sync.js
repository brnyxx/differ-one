import { readFile, writeFile, mkdir, rename } from 'node:fs/promises'
import { join } from 'node:path'
import { addAnswerWeeks, filmAnswer, readAnswerWeeks } from './answer-weeks.js'
import { topics } from './topics.js'
export const dataDir = process.env.DATA_DIR || 'data'
const base = 'https://www.genrank.com/api/v2/'
const file = join(dataDir, 'index.json')
const historyFile = join(dataDir, 'answer-weeks.json')
export async function readIndex() {
  try {
    const snapshot = JSON.parse(await readFile(file, 'utf8'))
    const rows = await readAnswerWeeks(historyFile, snapshot)
    if (rows.length) snapshot.answerWeeks = rows
    return snapshot
  } catch (e) {
    if (e.code === 'ENOENT') return null
    throw e
  }
}

async function get(endpoint, token, signal = AbortSignal.timeout(30000)) {
  const url = new URL(endpoint, base)
  url.searchParams.set('language', 'ko')
  const res = await fetch(url, {
    headers: { Authorization: 'Bearer ' + token },
    signal,
    redirect: 'error',
  })
  // A successful response may still be an older copy of this request.
  const stale = res.headers.has('X-GenRank-Stale')
  if (!res.ok || stale) {
    const error = new Error('GenRank HTTP ' + res.status + ' (' + url.pathname + ')')
    const seconds = Number(res.headers.get('Retry-After'))
    if (stale || [429, 503].includes(res.status))
      error.retryAfter = Number.isSafeInteger(seconds) && seconds > 0 ? seconds : 60
    if (stale) error.code = 'STALE_MEASUREMENT'
    await res.body?.cancel()
    throw error
  }
  return res.json()
}

// Keep only the measurements used by the app. Neither answer text nor a raw API dump is served.
export function condense(row) {
  const { question: q, week_start: week, cells_4w: window } = row
  const entries = new Map(
    row.entities.map((e) => [e.id, { id: e.id, name: e.name, slug: e.slug, n: 0, d: 0, by: [] }])
  )
  const models = new Map(row.models.map((m) => [m.model_id, m.name]))
  if (!q.text || !models.size || !window.from_week || window.to_week !== week)
    throw new Error('Incomplete measurement')
  for (const v of window.cells) {
    const e = entries.get(v.entity_id)
    if (!e || !models.has(v.model_id)) continue
    if (
      !Number.isSafeInteger(v.mentions) ||
      !Number.isSafeInteger(v.trials) ||
      v.mentions < 0 ||
      v.trials < v.mentions
    )
      throw new Error('Invalid measurement counts')
    if (!v.trials) continue
    e.n += v.mentions
    e.d += v.trials
    if (v.mentions) e.by.push([models.get(v.model_id) || v.model_id, v.mentions, v.trials])
  }
  const items = [...entries.values()]
    .filter(
      (e) => [e.slug, e.name, e.id].every((v) => typeof v === 'string' && v.trim()) && e.n > 0 && e.d >= e.n
    )
    .sort((a, b) => b.n - a.n || a.name.localeCompare(b.name, 'ko'))
  return { slug: q.slug, text: q.text, week, from: window.from_week, category: q.categories?.[0], items }
}
export async function sync(old, force = false) {
  const key = (
    process.env.GENRANK_API_KEY ||
    (await readFile(process.env.KEY_FILE || join(dataDir, 'genrank.key'), 'utf8'))
  ).trim()
  if (!/^grk_/.test(key)) throw new Error('Invalid API key format')
  const { runs } = await get('runs', key)
  const week = runs
    .filter(
      (r) => r.scope === 'national' && r.status === 'completed' && /^\d{4}-\d{2}-\d{2}$/.test(r.week_start)
    )
    .map((r) => r.week_start)
    .sort()
    .at(-1)
  if (!week) throw new Error('No completed measurement')
  if (old?.week && week < old.week)
    throw Object.assign(new Error('Earlier measurement'), { retryAfter: 60 })
  const slugs = [...new Set(Object.values(topics).flatMap((t) => Object.keys(t.questions)))]
  const bulk = []
  const withFilms = (snapshot) => addAnswerWeeks(historyFile, snapshot, old?.answerWeeks, bulk,
    (endpoint, signal) => get(endpoint, key, signal))
  if (!force && old?.version === 2 && old.week === week && slugs.every((s) => old.questions[s]))
    return withFilms(old)
  const questions = {}
  for (let i = 0; i < slugs.length; i += 12) {
    const part = slugs.slice(i, i + 12)
    const data = await get('questions/results?slugs=' + part.join(','), key)
    for (const row of data.results) {
      if (row.week_start !== week || row.cells_4w.to_week !== week) continue
      const q = condense(row)
      if (q.items.length && part.includes(q.slug)) {
        questions[q.slug] = q
        const answer = filmAnswer(row, q.slug, week)
        if (answer) bulk.push(answer)
      }
    }
    const missing = part.filter((s) => !questions[s])
    if (missing.length) throw new Error('Missing measurement: ' + missing.join(','))
  }
  const next = { version: 2, week, questions, updated: new Date().toISOString() }
  await mkdir(dataDir, { recursive: true, mode: 0o700 })
  const tmp = file + '.' + process.pid + '.tmp'
  await writeFile(tmp, JSON.stringify(next), { mode: 0o600 })
  await rename(tmp, file)
  return withFilms(next)
}
if (import.meta.main || process.argv[1]?.endsWith('/sync.js')) {
  try {
    const data = await sync(await readIndex(), process.argv.includes('--force'))
    console.log('측정 주', data.week, '질문', Object.keys(data.questions).length)
  } catch (e) {
    console.error(e.message)
    process.exitCode = 1
  }
}
