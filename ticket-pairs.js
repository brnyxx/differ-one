import { createHash } from 'node:crypto'
import { aiName, aiServices } from './public/ai.js'
import { cleanName } from './public/arcade/data.js'

const cached = new WeakMap()
const fourWeeks = 21 * 86400000
const minGap = 4
const label = new Map([
  ['The Matrix', '매트릭스'], ['Inception', '인셉션'],
])

// The API omits services with zero mentions. A positive cell must describe
// four trials by a distinct, recognised service and agree with the total.
function measured({ by, n, d }) {
  if (d !== 24 || !Number.isInteger(n) || n < 1 || n > d || !Array.isArray(by)) return false
  const names = new Set()
  let total = 0
  for (const row of by) {
    if (!Array.isArray(row)) return false
    const [model, count, trials] = row
    const name = aiName(model)
    if (!aiServices.includes(name) || names.has(name) || trials !== 4 ||
      !Number.isInteger(count) || count < 0 || count > trials) return false
    names.add(name)
    total += count
  }
  return total === n
}

function nameOf({ name, slug }) {
  const brief = cleanName(name) || name
  return { name: label.get(name) || brief, original: name, slug }
}

function isFilm({ name, original }) {
  // Do not merge two registrations of the same name or assign a series
  // or a provider's figures to an individual film.
  return name && name.length <= 54 && !/시리즈$|영상 시청 서비스|스트리밍 서비스|감독\)|제작사\)|서비스\)|\(\?\)|^Apple TV app$|^LG U\+$/.test(original)
}

const larger = (left, right) => right.gap - left.gap || left.q.slug.localeCompare(right.q.slug)
const order = (a, b) => b.swing - a.swing || b.min - a.min || a.id.localeCompare(b.id)

// For two titles find the largest positive and negative margins. Every
// occurrence is measured, including the two less frequent ones. No empty
// cell is interpreted as a zero. A title pair appears at most once.
function crossing(a, b, rows) {
  const first = rows.filter((r) => r.diff > 0).sort(larger)[0]
  const second = rows.filter((r) => r.diff < 0).sort(larger)[0]
  if (!first || !second) return
  const sides = [first, second].sort(larger)
  const movies = sides[0] === first ? [a, b] : [b, a]
  const id = createHash('sha256').update(JSON.stringify(
    [...[a.slug, b.slug].sort(), ...sides.map((r) => r.q.slug).sort()]
  )).digest('hex').slice(0, 16)
  return {
    id, movies: movies.map((m) => m.title), swing: first.gap + second.gap,
    min: Math.min(first.gap, second.gap),
    questions: sides.map(({ q }) => ({
      slug: q.slug, label: q.label, text: q.text, category: q.category, from: q.from,
      counts: movies.map((m) => m.counts.get(q.slug)),
    })),
  }
}

function rotateSubjects(pairs) {
  // A different subject on the next turn is more useful than another
  // near-duplicate of the opening film. Keep the strongest pair first.
  const left = pairs.slice().sort(order)
  const result = []
  while (left.length) {
    const last = result.at(-1)
    const next = left.findIndex((p) => !last || (last.questions[0].category !== p.questions[0].category &&
      !p.movies.some((m) => last.movies.some((other) => m.slug === other.slug))))
    result.push(left.splice(Math.max(0, next), 1)[0])
  }
  return result
}

// Each question must account for the same six services, four trials each.
// sync.js keeps nonzero counts in "by" and all trials in "d". An absent
// title/question never reaches this step. Do not infer individual weeks.
function serviceComparison(pair, topic) {
  const tables = []
  for (const q of pair.questions) {
    const people = topic.byQuestion.get(q.slug)
    const observed = new Set()
    for (const p of people) {
      const cell = p.signals.get(q.slug)
      if (!measured(cell)) continue
      for (const [model] of cell.by) observed.add(aiName(model))
    }
    if (!aiServices.every((name) => observed.has(name))) return
    const columns = pair.movies.map((m) => {
      const cell = people.find((p) => p.slug === m.slug).signals.get(q.slug)
      return new Map(cell.by.map(([name, n]) => [aiName(name), n]))
    })
    tables.push(aiServices.map((ai) => columns.map((counts) => counts.get(ai) ?? 0)))
  }
  const rows = aiServices.map((name, i) => {
    const [a, b] = tables.map((table) => table[i])
    return { name, cells: [a, b], reversed: (a[0] - a[1]) * (b[0] - b[1]) < 0 }
  })
  return { rows, flips: rows.filter((r) => r.reversed).length }
}

function letterOrder(selected, topic) {
  const deck = rotateSubjects(selected)
  const frequency = new Map()
  for (const pair of deck) {
    const proof = serviceComparison(pair, topic)
    if (!proof) continue
    pair.proof = proof
    frequency.set(proof.flips, (frequency.get(proof.flips) || 0) + 1)
  }
  const complete = [...frequency.values()].reduce((sum, n) => sum + n, 0)
  for (const { proof } of deck) if (proof) {
    proof.comparable = complete
    proof.similar = frequency.get(proof.flips)
  }
  // A pair with a reversal in the combined total may have no individual
  // reversal. Let readers check this beside a pair where all six did.
  const all = deck.find((p) => p.proof?.flips === aiServices.length)
  const none = deck.find((p) => p.proof?.flips === 0)
  if (!all || !none) return deck
  return [all, none, ...rotateSubjects(deck.filter((p) => p !== all && p !== none))]
}

function addTo(map, name, item) {
  if (!map.has(name)) map.set(name, [])
  map.get(name).push(item)
}

export function ticketDeck(topic) {
  if (cached.has(topic)) return cached.get(topic)
  const questions = new Map(topic.questions.filter((q) => q.category &&
    Date.parse(topic.week) - Date.parse(q.from) === fourWeeks).map((q) => [q.slug, q]))
  const byName = new Map()
  const bySlug = new Map()
  const entries = []
  for (const e of topic.people.values()) {
    const counts = new Map()
    for (const [slug, cell] of e.signals)
      if (questions.has(slug) && measured(cell)) counts.set(slug, cell.n)
    if (!counts.size) continue
    const item = { slug: e.slug, title: nameOf(e), counts }
    entries.push(item)
    addTo(byName, item.title.name, item)
    addTo(bySlug, e.slug, item)
  }
  const distinct = (item) => bySlug.get(item.slug).length === 1 && byName.get(item.title.name).length === 1
  const multiple = entries.filter((m) => m.counts.size > 1).sort((a, b) => a.slug.localeCompare(b.slug))
  let turns = 0, strong = 0
  const selected = []
  for (const [i, a] of multiple.entries()) for (const b of multiple.slice(i + 1)) {
    const rows = []
    for (const [slug, n] of a.counts) {
      if (!b.counts.has(slug)) continue
      const diff = n - b.counts.get(slug)
      if (diff) rows.push({ q: questions.get(slug), diff, gap: Math.abs(diff) })
    }
    if (rows.length < 2) continue
    const raw = crossing(a, b, rows)
    if (!raw) continue
    turns++
    if (raw.min < minGap) continue
    strong++
    if (![a, b].every((m) => distinct(m) && isFilm(m.title))) continue
    const categories = new Map()
    for (const r of rows) addTo(categories, r.q.category, r)
    const best = [...categories.values()].map((list) => crossing(a, b, list))
      .filter((pair) => pair && pair.min >= minGap).sort(order)[0]
    if (best) selected.push(best)
  }
  const pairs = letterOrder(selected, topic)
  const deck = {
    week: topic.week, pairs, byId: new Map(pairs.map((p) => [p.id, p])),
    stats: {
      questions: questions.size, names: entries.length, multiple: multiple.length, turns, strong, minGap,
      total: pairs.length, films: new Set(pairs.flatMap((p) => p.movies.map((m) => m.slug))).size,
    },
  }
  cached.set(topic, deck)
  return deck
}

export const ticketPath = (pair) => '/ticket/' + pair.id
export const envelopePath = (id) => '/ticket/to/' + id
