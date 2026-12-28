import { createHash } from 'node:crypto'
import { aiName, aiServices } from './public/ai.js'
import { duoMission } from './public/arcade/duo-missions.js'

// A pair is unordered. We only compare titles with verified multiplayer
// support and two complete questions naming both games. Silence on an
// entire question is never counted as a vote for the other title.
const byTopic = new WeakMap()
const classic = 'pc-games-all-time-ko'
const popular = 'gaming-pc-best-general'

function modelCounts(signal) {
  if (!Array.isArray(signal?.by) || signal.d !== 24) return null
  const counts = new Map()
  let total = 0
  for (const [raw, n, trials] of signal.by) {
    const service = aiName(raw)
    if (!aiServices.includes(service) || counts.has(service) || !Number.isInteger(n) ||
        n < 1 || n > 4 || trials !== 4) return null
    counts.set(service, n)
    total += n
  }
  if (total !== signal.n || !total) return null
  return aiServices.map((name) => counts.get(name) || 0)
}

function compareQuestions(a, b) {
  // Give the more general question first when telling the story.
  const priority = (q) => q.slug === classic ? 2 : q.slug === popular ? 1 : 0
  const [before, after] = priority(a.q) >= priority(b.q) ? [a, b] : [b, a]
  const reversed = before.gap * after.gap < 0
  const turns = aiServices.filter((_, i) =>
    before.gaps[i] * after.gaps[i] < 0 && before.gaps[i] * before.gap > 0).length
  const unanimous = reversed && turns === aiServices.length
  return { before, after, reversed, turns, unanimous, swing: Math.abs(a.gap - b.gap) }
}

const strongest = (a, b) => Number(b.unanimous) - Number(a.unanimous) ||
  Number(b.reversed) - Number(a.reversed) || b.swing - a.swing || b.turns - a.turns

export function duoStudy(topic) {
  if (byTopic.has(topic)) return byTopic.get(topic)
  const candidates = []
  for (const game of topic.people.values()) {
    if (!(game.game?.max >= 2)) continue
    const records = new Map()
    for (const [q, s] of game.signals) {
      const counts = modelCounts(s)
      if (counts) records.set(q, { n: s.n, counts })
    }
    if (records.size >= 2) candidates.push({ entity: game, records })
  }
  candidates.sort((a, b) => a.entity.slug.localeCompare(b.entity.slug, 'ko'))
  const pairs = []
  for (const [i, first] of candidates.entries()) {
    for (const second of candidates.slice(i + 1)) {
      if (first.entity.game.shop === second.entity.game.shop) continue
      const rows = []
      for (const q of topic.questions) {
        const a = first.records.get(q.slug)
        const b = second.records.get(q.slug)
        if (!a || !b) continue
        const gaps = a.counts.map((n, k) => n - b.counts[k])
        rows.push({ q, a, b, gap: a.n - b.n, gaps })
      }
      if (rows.length < 2) continue
      const stories = rows.flatMap((a, j) => rows.slice(j + 1).map((b) => compareQuestions(a, b)))
      stories.sort(strongest)
      pairs.push({ first: first.entity, second: second.entity, rows, story: stories[0] })
    }
  }
  pairs.sort((a, b) => strongest(a.story, b.story))
  const study = {
    week: topic.week, pairs,
    reversed: pairs.filter((p) => p.story.reversed).length,
    unanimous: pairs.filter((p) => p.story.unanimous).length,
  }
  byTopic.set(topic, study)
  return study
}

export function duoPair(topic, first, second) {
  return duoStudy(topic).pairs.find((pair) => pair.first.slug === first && pair.second.slug === second)
}

export function duoPath({ first, second }) {
  return '/duo/' + encodeURIComponent(first.slug) + '/' + encodeURIComponent(second.slug)
}

export function chooseDuo(pair, slug) {
  const row = pair?.rows.find(({ q }) => q.slug === slug)
  if (!row) return null
  const other = row === pair.story.before ? pair.story.after : pair.story.before
  const reversed = row.gap * other.gap < 0
  const turns = row.gaps.filter((n, i) => n * other.gaps[i] < 0 && n * row.gap > 0).length
  return { row, other, reversed, turns, winner: row.gap > 0 ? pair.first : row.gap < 0 ? pair.second : null }
}

// The server always derives the winning game and both roles. A tied
// question requires an explicit choice from the two people.
export function duoSpec(topic, { first, second, question, game }) {
  const pair = duoPair(topic, first, second)
  const selected = chooseDuo(pair, question)
  if (!selected) return null
  const picked = [pair.first, pair.second].find((e) => e.slug === game)
  if (!picked || (selected.winner && selected.winner !== picked)) return null
  const counts = picked === pair.first ? selected.row.a.counts : selected.row.b.counts
  return { week: topic.week, first, second, question, game, name: picked.name, counts,
    questionLabel: selected.row.q.label, replay: replayPath(topic.week, pair, question, game), ...duoMission(game) }
}

// A postcard's QR fits the existing 78-byte encoder, even when slugs
// are in Korean. Anyone can rebuild this index from the public catalog.
// There is no lookup of a room, calendar, player, or completion state.
const replayIndexes = new WeakMap()
function replayPath(week, pair, question, game) {
  const args = JSON.stringify([pair.first.slug, pair.second.slug, question, game])
  return '/play/' + week + '/' + createHash('sha256').update(args).digest('hex').slice(0, 16)
}

export function replayTarget(topic, path) {
  if (!replayIndexes.has(topic)) {
    const links = new Map()
    for (const pair of duoStudy(topic).pairs) {
      for (const { q, gap } of pair.rows) {
        for (const game of gap ? [gap > 0 ? pair.first : pair.second] : [pair.first, pair.second]) {
          const query = new URLSearchParams({ q: q.slug, pick: game.slug, week: topic.week })
          links.set(replayPath(topic.week, pair, q.slug, game.slug), duoPath(pair) + '?' + query)
        }
      }
    }
    replayIndexes.set(topic, links)
  }
  return replayIndexes.get(topic).get(path)
}

// Two adjacent 4-week windows can have identical totals yet no longer
// share a single recommending service. Compare the service identities,
// not model version strings. Never infer that the mentions were simultaneous.
export function changedOverlap(topic, previous) {
  if (!previous || Date.parse(topic.week) - Date.parse(previous.week) !== 7 * 86400000) return null
  const prior = new Map([...previous.people.values()].map((e) => [e.slug, e]))
  const cases = []
  for (const game of topic.people.values()) {
    const old = prior.get(game.slug)
    if (!old?.game || !game.game) continue
    const stable = []
    for (const q of topic.questions) {
      const left = old.signals.get(q.slug)
      const right = game.signals.get(q.slug)
      if (!left || left.n !== right?.n) continue
      const before = modelCounts(left)
      const after = modelCounts(right)
      if (before && after) stable.push({ q, before, after, n: right.n })
    }
    for (const [i, a] of stable.entries()) {
      for (const b of stable.slice(i + 1)) {
        const same = (key) => aiServices.filter((_, index) => a[key][index] && b[key][index])
        const lost = same('before')
        if (lost.length && !same('after').length) cases.push({ game, a, b, lost })
      }
    }
  }
  return cases.sort((a, b) => b.lost.length - a.lost.length || b.a.n + b.b.n - a.a.n - a.b.n)[0] || null
}
