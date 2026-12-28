import { readFile, rename, rm, writeFile } from 'node:fs/promises'
import { aiName, aiServices } from './public/ai.js'

// A four-week total cannot say whether two titles occurred in the same response.
const filmQuestions = new Set([
  'korean-films-all-time-ko',
  'film-korean-best-general-6',
  'film-korean-best-general',
  'film-korean-best-general-2',
  'film-animated-best-general',
  'film-hollywood-best-general',
  'film-korean-best-general-3',
  'korean-movies-internationally-acclaimed-ko',
  'animated-movies-all-ages-ko',
  'film-hollywood-best-general-2',
  'film-hollywood-best-general-3',
  'greatest-films-all-time-ko',
])
const validSlug = (slug) => typeof slug === 'string' && /^[\p{L}\p{M}\p{N}._-]+$/u.test(slug)

export function filmAnswer(row, slug, week) {
  if (!filmQuestions.has(slug) || row?.question?.slug !== slug || row.week_start !== week ||
    !Array.isArray(row.models) || !Array.isArray(row.responses)) return null
  const models = new Map()
  for (const model of row.models) {
    if (model?.model_id == null || typeof model.name !== 'string') continue
    models.set(model.model_id, aiServices.indexOf(aiName(model.name)))
  }
  const services = aiServices.map(() => null)
  for (const response of row.responses) {
    const index = models.get(response?.model_id)
    if (index === undefined || index < 0) continue
    if (services[index] || response.status !== 'ok' || response.week_start !== week ||
      !Array.isArray(response.entities)) return null
    const titles = response.entities
      .filter((entity) => entity?.role === 'answer' && validSlug(entity.slug))
      .map((entity) => entity.slug)
    services[index] = [...new Set(titles)]
  }
  return services.includes(null) ? null : { slug, week, services }
}

function windowFor({ week, questions }) {
  const slots = new Map()
  const start = Date.parse(week)
  if (!Number.isFinite(start)) return slots
  const dates = [3, 2, 1, 0].map((offset) =>
    new Date(start - offset * 7 * 86400000).toISOString().slice(0, 10))
  for (const slug of filmQuestions) {
    const q = questions?.[slug]
    if (q?.week !== week || !q.items?.length) continue
    for (const date of dates) {
      if (date >= q.from) slots.set(slug + ':' + date, { slug, week: date })
    }
  }
  return slots
}

// Rebuild even cached records from the three allowed fields before archiving.
function include(slots, rows) {
  if (!Array.isArray(rows)) return
  for (const row of rows) {
    const slot = slots.get(row?.slug + ':' + row?.week)
    if (!slot || !Array.isArray(row.services) || row.services.length !== aiServices.length ||
      !row.services.every((list) => Array.isArray(list) && list.every(validSlug))) continue
    slot.services = row.services.map((list) => [...new Set(list)])
  }
}

const collected = (slots) => [...slots.values()].filter((slot) => slot.services)

export async function readAnswerWeeks(file, snapshot) {
  try {
    const cache = JSON.parse(await readFile(file, 'utf8'))
    if (cache?.week !== snapshot.week) return []
    const slots = windowFor(snapshot)
    include(slots, cache.rows)
    return collected(slots)
  } catch (error) {
    if (error.code !== 'ENOENT') console.warn('Movie cache unavailable', error.code || error.name)
    return []
  }
}

let retryAt = 0
export async function addAnswerWeeks(file, snapshot, saved, bulk, request) {
  const slots = windowFor(snapshot)
  if (!slots.size) return snapshot
  include(slots, saved)
  include(slots, bulk)
  // One shared time budget for optional backfill. The next regular refresh
  // resumes with missing dates, without repeating successful calls.
  const missing = [...slots.values()].filter((slot) => !slot.services)
  if (missing.length && Date.now() >= retryAt) {
    const signal = AbortSignal.timeout(1500)
    for (const { slug, week } of missing.slice(0, 12)) {
      if (signal.aborted) break
      try {
        const row = await request('questions/' + slug + '/results?week=' + week, signal)
        const answer = filmAnswer(row, slug, week)
        if (answer) include(slots, [answer])
      } catch (error) {
        if (error.retryAfter) retryAt = Date.now() + error.retryAfter * 1000
        console.warn('Movie history postponed', error.code || error.name)
        break
      }
    }
  }
  const rows = collected(slots)
  if (!rows.length || JSON.stringify(rows) === JSON.stringify(snapshot.answerWeeks)) return snapshot
  const tmp = file + '.' + process.pid + '.tmp'
  try {
    await writeFile(tmp, JSON.stringify({ week: snapshot.week, rows }), { mode: 0o600 })
    await rename(tmp, file)
  } catch (error) {
    await rm(tmp, { force: true }).catch(() => {})
    console.warn('Movie cache not saved', error.code || error.name)
  }
  return { ...snapshot, answerWeeks: rows }
}
