// Offline sensitivity check. No generated row is written to the game cache.
// Change which films appear together, fixing each film's 4-week total and
// the number of eligible films in each of the 24 individual answers.
import assert from 'node:assert/strict'
import { readIndex } from '../sync.js'
import { createCatalog } from '../match.js'
import { filmBook } from '../film-quiz.js'
import { aiServices } from '../public/ai.js'

const samples = Number(process.argv[2] || 1000)
assert(Number.isInteger(samples) && samples >= 1 && samples <= 10000)
const withinService = process.argv.includes('--within-service')
const seed = 20261227
let state = seed
function roll(n) {
  // A fixed seed makes the random comparison reproducible.
  state = (Math.imul(1664525, state) + 1013904223) >>> 0
  return Math.floor(state * n / 4294967296)
}

const snapshot = await readIndex()
if (!snapshot?.answerWeeks?.length) throw new Error('Four weeks of saved film answers are required.')
const topic = createCatalog(snapshot).movie
const observed = filmBook(topic)
assert(observed.total && observed.sheets.size)
const sources = [...observed.sheets.values()].map(({ q, candidates, records }) => ({
  q, candidates, records,
  masks: candidates.map((m) => m.hits.reduce((mask, hit) => mask | (1 << hit), 0)),
  sizes: records.map((r) => candidates.filter((m) => r.titles.has(m.slug)).length),
}))

// Trade only the titles occurring in one of two rows. Uniformly permute the
// exclusive titles and give each row its original number. A title present
// in both rows stays in both, so duplicate occurrences cannot be introduced.
function trade(masks) {
  const diff = []
  for (let step = 0; step < 24 * 32; step++) {
    const row = roll(24)
    const alt = withinService ? (row + 6 * (1 + roll(3))) % 24 : (row + 1 + roll(23)) % 24
    const left = 1 << row, right = 1 << alt, bits = left | right
    let count = 0
    diff.length = 0
    for (let i = 0; i < masks.length; i++) {
      const part = masks[i] & bits
      if (part === left || part === right) {
        diff.push(i)
        if (part === left) count++
      }
    }
    if (count === 0 || count === diff.length) continue
    for (let i = 0; i < diff.length; i++) {
      if (i < count) {
        const j = i + roll(diff.length - i)
        const temp = diff[i]
        diff[i] = diff[j]
        diff[j] = temp
      }
      const id = diff[i]
      masks[id] = (masks[id] & ~bits) | (i < count ? left : right)
    }
  }
}

function reshape(shuffle) {
  const answerWeeks = []
  const byQuestion = new Map()
  for (const source of sources) {
    const { q, candidates, records, sizes } = source
    const masks = source.masks.slice()
    if (shuffle) trade(masks)
    const rows = records.map(() => [])
    const entries = candidates.map(({ slug, n, original, hits }, i) => {
      const by = aiServices.map((name) => [name, 0, 4])
      let total = 0
      for (let j = 0; j < rows.length; j++) if (masks[i] & (1 << j)) {
        rows[j].push(slug)
        by[j % 6][1]++
        total++
      }
      assert.equal(total, n)
      if (withinService) for (const j of aiServices.keys())
        assert.equal(by[j][1], hits.filter((index) => index % 6 === j).length)
      const signals = new Map([[q.slug, { by, n, d: 24 }]])
      return { slug, name: original, signals }
    })
    assert.deepEqual(rows.map((row) => row.length), sizes)
    byQuestion.set(q.slug, entries)
    for (let i = 0; i < rows.length; i += 6)
      answerWeeks.push({ slug: q.slug, week: records[i].week, services: rows.slice(i, i + 6) })
  }
  return filmBook({ week: topic.week, questions: sources.map((s) => s.q), answerWeeks, byQuestion })
}

function measure(book) {
  let exactPairs = 0, largestGroup = 0, disjointPairs = 0, groupsOfThree = 0
  for (const sheet of book.sheets.values()) {
    // A repeated appearance is required. Always-present films are a trivial tie.
    const titles = sheet.candidates.filter((m) => m.n >= 2 && m.n < 24)
    const groups = new Map()
    for (const [i, m] of titles.entries()) {
      const key = m.hits.join(',')
      groups.set(key, (groups.get(key) || 0) + 1)
      for (let j = 0; j < i; j++) {
        const other = titles[j]
        if (other.n === m.n && !m.hits.some((h) => other.hits.includes(h))) disjointPairs++
      }
    }
    for (const n of groups.values()) {
      if (n >= 3) groupsOfThree++
      largestGroup = Math.max(largestGroup, n)
      exactPairs += n * (n - 1) / 2
    }
  }
  return {
    quizzes: book.total, contrast: book.contrasts, replies: book.replyCount,
    both: book.bothCount, replyRatio: book.replyCount / (2 * book.total), contrastRatio: book.contrasts / book.total,
    exactPairs, largestGroup, groupsOfThree, disjointPairs,
  }
}
const actual = measure(observed)
assert.deepEqual(measure(reshape(false)), actual)
const trials = []
for (let i = 0; i < samples; i++) {
  trials.push(measure(reshape(true)))
  if ((i + 1) % 100 === 0) console.error(i + 1, '/', samples)
}
const report = { week: topic.week, seed, samples, withinService, questions: sources.length, comparisons: {} }
for (const [key, value] of Object.entries(actual)) {
  const ys = trials.map((r) => r[key]).sort((a, b) => a - b)
  const at = (p) => ys[Math.max(0, Math.ceil(ys.length * p) - 1)]
  report.comparisons[key] = {
    observed: value, p025: at(0.025), median: at(0.5), p975: at(0.975),
    min: ys[0], max: ys.at(-1), atLeastObserved: ys.filter((n) => n >= value).length,
    atMostObserved: ys.filter((n) => n <= value).length,
  }
}
console.log(JSON.stringify(report, null, 2))
