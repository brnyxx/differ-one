import { createHash } from 'node:crypto'
import { aiName, aiServices } from './public/ai.js'
import { cleanName, kstDay } from './public/arcade/data.js'

const books = new WeakMap()
const day = 86400000
const seed = (s) => createHash('sha256').update(s).digest().readUInt32BE()
const short = ({ name }) => cleanName(name) || name
const byName = (a, b) => a.name.localeCompare(b.name, 'ko') || a.slug.localeCompare(b.slug)
const same = (a, b) => a.length === b.length && a.every((x, i) => b[i] === x)
const overlap = (a, b) => a.hits.filter((n) => b.hits.includes(n))

// A hit identifies one question, one measurement week and one AI service.
// Equal four-week totals cannot tell us whether two titles appeared together.
function questionRecords(topic, q) {
  const end = Date.parse(topic.week)
  if (!Number.isFinite(end)) return
  const records = []
  for (let ago = 3; ago >= 0; ago--) {
    const week = new Date(end - ago * day * 7).toISOString().slice(0, 10)
    if (ago === 3 && q.from !== week) return
    const rows = topic.answerWeeks.filter((row) => row?.slug === q.slug && row.week === week)
    const services = rows[0]?.services
    if (rows.length !== 1 || !Array.isArray(services) || services.length !== aiServices.length) return
    for (const [i, slugs] of services.entries()) {
      if (!Array.isArray(slugs) || slugs.some((s) => typeof s !== 'string' || !s)) return
      records.push({ week, ai: aiServices[i], titles: new Set(slugs) })
    }
  }

  const titles = []
  for (const e of topic.byQuestion.get(q.slug)) {
    const s = e.signals.get(q.slug)
    if (s.d !== 24 || !Array.isArray(s.by)) continue
    const hits = []
    const counts = Array(aiServices.length).fill(0)
    for (const [i, r] of records.entries()) if (r.titles.has(e.slug)) {
      hits.push(i)
      counts[i % aiServices.length]++
    }
    const measured = new Map(s.by.map(([name, n]) => [aiName(name), n]))
    if (!hits.length || hits.length !== s.n || measured.size !== s.by.length ||
      !s.by.every(([name, n, d]) => aiServices.includes(aiName(name)) && Number.isInteger(n) && d === 4) ||
      !same(counts, aiServices.map((name) => measured.get(name) || 0))) continue
    titles.push({ slug: e.slug, name: short(e), original: e.name, n: s.n, hits })
  }
  const unique = titles.filter((t) => !titles.some((other) => other !== t &&
    (other.name === t.name || other.slug === t.slug)))
  if (unique.length < 4) return
  return { q, titles: unique.sort((a, b) => b.n - a.n || byName(a, b)), records }
}

// Prefer three equally common titles with a different answer pattern. A hint
// can eliminate one distractor. A correct option must have exactly one hit.
function makeVariants(sheet, anchor) {
  const rows = sheet.titles.filter((b) => b !== anchor).map((b) => ({ ...b, joint: overlap(anchor, b) }))
  const correct = rows.filter((b) => b.joint.length === 1)
  const wrong = rows.filter((b) => b.joint.length !== 1)
  if (!correct.length || wrong.length < 2) return []
  const variants = []
  for (const right of correct) {
    const sorted = [...wrong].sort((a, b) =>
      Number(b.n === right.n) - Number(a.n === right.n) ||
      Math.abs(a.n - right.n) - Math.abs(b.n - right.n) || b.n - a.n)
    const peers = sorted.filter((b) => b.n === right.n)
    const zero = peers.find((b) => !b.joint.length)
    const many = peers.find((b) => b.joint.length > 1)
    const pair = zero && many ? [zero, many] : sorted.slice(0, 2)
    const choices = [right, ...pair].sort((a, b) => byName(a, b))
    const uniform = choices.every((x) => x.n === right.n)
    const spread = new Set(choices.map((x) => x.joint.length)).size
    const quality = (uniform ? 150 : 0) + (zero && many ? 15 : 0) + 20 * spread + Math.min(right.n, 12) * 3 +
      Math.min(anchor.n, 12) - choices.reduce((n, x) => n + Math.max(0, x.name.length - 9), 0)
    variants.push({ sheet, anchor, choices, quality, uniform })
  }
  return variants
}

export function filmBook(topic) {
  if (books.has(topic)) return books.get(topic)
  const sheets = new Map()
  const pool = new Map()
  let example
  if (Array.isArray(topic?.answerWeeks)) for (const q of topic.questions) {
    const sheet = questionRecords(topic, q)
    if (!sheet) continue
    sheets.set(q.slug, sheet)
    for (const a of sheet.titles) {
      const variants = makeVariants(sheet, a)
      if (!variants.length) continue
      if (!pool.has(a.slug)) pool.set(a.slug, [])
      pool.get(a.slug).push(...variants)
      // The same count can mean "always with the anchor" or "only once".
      for (const v of variants) {
        const single = v.choices.find((e) => e.joint.length === 1)
        const all = v.choices.find((e) => e.n === single.n && e.joint.length === e.n)
        if (!all || all.n < 3) continue
        const score = all.n * 3 + a.n - Math.max(0, a.name.length + single.name.length + all.name.length - 19)
        if (!example || score > example.score) example = { sheet, anchor: a, all, single, score }
      }
    }
  }
  for (const list of pool.values()) list.sort((a, b) => b.quality - a.quality || a.sheet.q.slug.localeCompare(b.sheet.q.slug))
  const list = [...pool.values()].map((v) => v[0]).sort((a, b) => b.quality - a.quality || byName(a.anchor, b.anchor))
  const book = { sheets, pool, list, example }
  books.set(topic, book)
  return book
}

export const filmPath = (slug) => '/film/' + encodeURIComponent(slug)
export const filmChallenge = (id) => '/film/share/' + id

export function dailyFilm(topic, today = kstDay()) {
  const { list } = filmBook(topic)
  if (!list.length) return
  // Rotate the best question from each genre, then the runners-up.
  const perGenre = new Map()
  for (const quiz of list) {
    const key = quiz.sheet.q.slug
    if (!perGenre.has(key)) perGenre.set(key, [])
    perGenre.get(key).push(quiz)
  }
  const round = Math.floor(Math.max(0, Math.floor((Date.parse(today) - Date.parse(topic.week)) / day) - 1) / perGenre.size)
  // Start the week with a short, easy-to-read family movie when available.
  const family = 'film-korean-best-general-6'
  const daily = [...perGenre.entries()].sort(([a], [b]) => Number(b === family) - Number(a === family))
    .map(([, quizzes]) => quizzes[round % quizzes.length])
  const offset = (Math.floor((Date.parse(today) - Date.parse(topic.week)) / day) - 1)
  const slot = ((offset % daily.length) + daily.length) % daily.length
  return daily[slot]
}

const item = ({ slug, name, n }) => ({ slug, name, n })
export function filmFace(topic, puzzle) {
  const { anchor, choices, sheet: { q } } = puzzle
  return {
    week: topic.week, slug: q.slug, label: q.label, question: q.text, anchor: item(anchor),
    choices: choices.map(item),
  }
}

// The clue is a chronological extract, not an inference from aggregate counts.
export function filmClue({ anchor, choices, sheet }) {
  return anchor.hits.map((i) => {
    const { week, ai } = sheet.records[i]
    return { week, ai, also: choices.flatMap((e, n) => e.joint.includes(i) ? [n] : []) }
  })
}

export function filmAnswer(puzzle) {
  const { sheet, choices } = puzzle
  return {
    correct: choices.findIndex((e) => e.joint.length === 1),
    hits: choices.map((choice) => choice.joint.map((i) => {
      const { week, ai } = sheet.records[i]
      return { week, ai }
    })),
  }
}

export function filmSpec(topic, puzzle) {
  return { week: topic.week, slug: puzzle.sheet.q.slug, anchor: puzzle.anchor.slug,
    choices: puzzle.choices.map((c) => c.slug), correct: filmAnswer(puzzle).correct }
}

export function resolveFilm(topic, spec) {
  if (!topic || topic.week !== spec?.week || !Array.isArray(spec.choices) ||
    spec.choices.length !== 3 || new Set(spec.choices).size !== 3) return
  const sheet = filmBook(topic).sheets.get(spec.slug)
  const anchor = sheet?.titles.find((x) => x.slug === spec.anchor)
  if (!anchor || spec.choices.includes(anchor.slug)) return
  const choices = spec.choices.map((slug) => sheet.titles.find((e) => e.slug === slug))
  if (choices.some((e) => !e)) return
  const solved = choices.map((e) => ({ ...e, joint: overlap(anchor, e) }))
  if (solved.filter((e) => e.joint.length === 1).length !== 1) return
  if (solved[spec.correct]?.joint.length !== 1) return
  return { sheet, anchor, choices: solved }
}

export function authoredFilm(topic, title, variant, requestId) {
  if (typeof requestId !== 'string' || !/^[\w-]{32}$/.test(requestId)) return
  const quiz = filmBook(topic).pool.get(title)?.[variant]
  if (!Number.isSafeInteger(variant) || !quiz || !Array.isArray(quiz.choices)) return
  const choices = [...quiz.choices].sort((a, b) => seed(requestId + a.slug) - seed(requestId + b.slug))
  return filmSpec(topic, { ...quiz, choices })
}
