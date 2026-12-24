import { exactName, initial, normalize, searchForms } from './search.js'

export const topics = { outing: '나들이', movie: '영화', game: '게임', trip: '여행' }
export const grades = ['N', 'R', 'SR', 'SSR', 'UR']
export const solo = (s) => s.by.length === 1
export const obsessed = (s) => solo(s) && s.by[0][1] >= 3
export const ratio = (s) => s.n / s.d
export const cleanName = (name) => name.replace(/\s*[(（][^()（）]+[)）]/g, '').trim()
export const shortAI = (name) => name?.replace(/ Haiku.*|[- ]\d.*| AI Overviews/, '').replace(' AI ', ' ') || '기타'
export const shortNumber = (n) => String(n).padStart(2, '0')
export const kstDay = (now = Date.now()) => new Date(now + 9 * 3600000).toISOString().slice(0, 10)
// Keep the hourly HTTP cache separate from the older pack without player limits.
export const packUrl = (week) => '/api/arcade/pack?week=' + encodeURIComponent(week) + '&v=2'
export const sum = (rows, value = (x) => x) => rows.reduce((t, row) => t + value(row), 0)
export const unique = (rows, key = (s) => s.id) => {
  const seen = new Set()
  return rows.filter((s) => {
    const id = key(s)
    if (seen.has(id)) return false
    seen.add(id)
    return true
  })
}
export function rarity(signals) {
  if (signals.some(obsessed)) return 'SSR'
  const max = Math.max(...signals.map((s) => s.n))
  return max === 1 ? 'UR' : max <= 3 ? 'SR' : max <= 11 ? 'R' : 'N'
}

export function indexPack({ week, models, questions, entities }) {
  const byQuestion = new Map(questions.map((q) => [q.slug, []]))
  const bySlug = new Map(questions.map((q) => [q.slug, q]))
  const rows = []
  const cards = entities.map(([raw, name, slug, initials, values, maxPlayers]) => {
    // An entity can be recommended in two topics. Keep both cards across seasons.
    const topic = questions[values[0][0]].topic
    const id = topic + ':' + raw
    slug ??= name.replaceAll(' ', '-')
    const signals = values.map(([qi, n, d, ...counts]) => {
      const q = questions[qi].slug
      const by = []
      for (let i = 0; i < counts.length; i += 3)
        by.push([models[counts[i]], counts[i + 1], counts[i + 2]])
      const s = { id, topic, name, slug, q, n, d, by }
      byQuestion.get(q).push(s)
      rows.push(s)
      return s
    }).sort((a, b) => ratio(b) - ratio(a))
    const first = signals[0]
    const totals = new Map()
    for (const s of signals)
      for (const [ai, n] of s.by) totals.set(ai, (totals.get(ai) || 0) + n)
    const ai = [...totals].sort((a, b) => b[1] - a[1])[0]?.[0]
    return {
      ...first, raw, initials, ai, signals, maxPlayers, grade: rarity(signals),
      search: searchForms(name, slug), low: signals.at(-1), total: sum(signals, (s) => s.n),
      max: Math.max(...signals.map((s) => s.n)), min: Math.min(...signals.map((s) => s.n)),
    }
  })
  for (const pool of byQuestion.values()) pool.sort((a, b) => b.n - a.n || a.id.localeCompare(b.id))
  const byId = new Map(cards.map((c) => [c.id, c]))
  const signal = (id, q) => byId.get(id)?.signals.find((s) => s.q === q)
  return { week, models, questions, byQuestion, bySlug, byId, signal, rows, cards }
}

export function searchCards(cards, query, limit = 12) {
  const key = normalize(query)
  if (!key) return cards.slice(0, limit)
  const groups = [[], [], []]
  for (const card of cards) {
    const rank = Math.min(...card.search.map((s) => s === key ? 0 : s.startsWith(key) ? 1 : s.includes(key) ? 2 : 3))
    if (rank < 3) groups[rank].push(card)
  }
  return groups.flat().slice(0, limit)
}

export const initialsOf = (s) => initial(cleanName(s.name)).replaceAll(' ', '')
export function matchesAnswer(data, s, answer) {
  const key = normalize(answer)
  return !!key && !!data.byId.get(s.id) && key !== normalize(initialsOf(s)) &&
    (normalize(cleanName(s.name)) === key || exactName(s.name, s.slug, key))
}

// A reproducible deal for daily challenges and for server-side move replays.
export function randomFor(seed) {
  let x = 2166136261
  for (const c of String(seed)) x = Math.imul(x ^ c.charCodeAt(0), 16777619)
  return () => {
    x = (x + 0x6d2b79f5) | 0
    let n = Math.imul(x ^ (x >>> 15), x | 1)
    n ^= n + Math.imul(n ^ (n >>> 7), n | 61)
    return ((n ^ (n >>> 14)) >>> 0) / 4294967296
  }
}
export const pick = (pool, rng) => pool[Math.floor(rng() * pool.length)]
export function shuffle(pool, rng) {
  const out = pool.slice()
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1))
    ;[out[i], out[j]] = [out[j], out[i]]
  }
  return out
}

export function groupedDraw(pools, rng) {
  const selected = []
  const ids = new Set()
  for (const [pool, count] of pools) {
    let added = 0
    for (const item of shuffle(pool, rng)) {
      if (ids.has(item.id)) continue
      ids.add(item.id)
      selected.push(item)
      if (++added === count) break
    }
    if (added !== count) return []
  }
  return shuffle(selected, rng)
}
