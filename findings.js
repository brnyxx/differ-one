import { rank } from './match.js'

// This defines the situation, never the answer. A new snapshot has its own cache.
const family = [
  'film-korean-best-general-6',
  'korean-films-all-time-ko',
  'korean-movies-internationally-acclaimed-ko',
]
const cinema = new WeakMap()
const pairs = new WeakMap()

export function movieStudy(t) {
  if (cinema.has(t)) return cinema.get(t)
  const keys = t.questions.map((q) => q.slug)
  const movies = keys.map((q) => new Set(t.byQuestion.get(q)))
  const triples = []
  let total = 0
  let pairwise = 0
  for (let i = 0; i < keys.length; i++) {
    for (let j = i + 1; j < keys.length; j++) {
      const ab = [...movies[i]].filter((v) => movies[j].has(v))
      for (let k = j + 1; k < keys.length; k++) {
        total++
        if (
          !ab.length ||
          ![...movies[k]].some((v) => movies[i].has(v)) ||
          ![...movies[k]].some((v) => movies[j].has(v))
        )
          continue
        pairwise++
        if (!ab.some((v) => movies[k].has(v))) triples.push([keys[i], keys[j], keys[k]])
      }
    }
  }
  const pos = triples.findIndex((qs) => family.every((q) => qs.includes(q)))
  if (pos !== -1) {
    triples.splice(pos, 1)
    triples.unshift(family)
  }
  const result = { total, pairwise, triples }
  cinema.set(t, result)
  return result
}

export function movieNight(t, index = 0) {
  const { triples } = movieStudy(t)
  const qs = triples[index]
  if (!qs) return null
  const { plans } = rank(
    t,
    qs.map((q) => ({ q }))
  )
  // Pair sets are disjoint because the three-way intersection was empty.
  const groups = [
    [0, 1],
    [0, 2],
    [1, 2],
  ].map(([a, b]) => {
    const reasons = [qs[a], qs[b]]
    const result = rank(
      t,
      reasons.map((q) => ({ q })),
      [],
      { limit: t.people.size }
    )
    return { reasons, rows: result.top }
  })
  return { groups, qs, family: qs === family, plans, total: groups.reduce((n, g) => n + g.rows.length, 0) }
}

// Each unordered pair counts once, regardless of how many changes would work.
// No proposed names, no exclusions. Verify each positive case via the same ranker.
export function pairStudy(catalog) {
  if (pairs.has(catalog)) return pairs.get(catalog)
  const subjects = []
  for (const t of Object.values(catalog)) {
    const keys = t.questions.map((q) => q.slug)
    let total = 0
    const gaps = []
    for (let i = 0; i < keys.length; i++) {
      for (let j = i + 1; j < keys.length; j++) {
        total++
        const qs = [keys[i], keys[j]]
        const before = rank(
          t,
          qs.map((q) => ({ q }))
        )
        if (before.count) continue
        const change = before.changes[0]
        const next = change?.alternatives[0]?.q
        const changed = next && qs.map((q) => (q === change.from ? next : q))
        const after =
          changed &&
          rank(
            t,
            changed.map((q) => ({ q }))
          )
        gaps.push({
          qs,
          changed,
          count: after?.count || 0,
          first: after?.top[0]?.name,
          slug: after?.top[0]?.slug,
        })
      }
    }
    subjects.push({ t, total, gaps, solved: gaps.filter((g) => g.count).length })
  }
  const result = {
    subjects,
    total: subjects.reduce((n, s) => n + s.total, 0),
    gaps: subjects.reduce((n, s) => n + s.gaps.length, 0),
    solved: subjects.reduce((n, s) => n + s.solved, 0),
  }
  pairs.set(catalog, result)
  return result
}

// Compare the same card across questions, never across topics. Only a
// complete 24-answer question can award the one-in-24 bonus in this game.
const scoreStudies = new WeakMap()

export function scoreComparison(t, e) {
  if (t.key === 'game' && !(e.game?.max >= 2)) return null
  const answers = []
  for (const [slug, s] of e.signals) {
    if (s.d === 24 && Number.isInteger(s.n) && s.n > 0 && s.n <= s.d)
      answers.push({ q: t.questions.find((q) => q.slug === slug), ...s })
  }
  if (answers.length < 2) return null
  answers.sort((a, b) => b.n - a.n)
  const high = answers[0]
  const low = answers.at(-1)
  return { t, e, high, low, contrast: high.n >= high.d / 2 && low.n === 1 }
}

export function scoreStudy(catalog) {
  if (scoreStudies.has(catalog)) return scoreStudies.get(catalog)
  const groups = []
  let total = 0
  let count = 0
  for (const t of Object.values(catalog)) {
    const cards = []
    for (const e of t.people.values()) {
      const row = scoreComparison(t, e)
      if (!row) continue
      total++
      if (row.contrast) cards.push(row)
    }
    if (!cards.length) continue
    count += cards.length
    cards.sort((a, b) => b.high.n - a.high.n || a.e.name.localeCompare(b.e.name, 'ko'))
    groups.push({ t, cards })
  }
  const report = { total, count, groups }
  scoreStudies.set(catalog, report)
  return report
}
