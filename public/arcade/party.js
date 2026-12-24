import { groupedDraw, randomFor, ratio, shuffle, sum } from './data.js'

export const partyCode = /^[23456789ABCDEFGHJKMNPQRSTUVWXYZ]{9}$/

export function readPartyCode(raw) {
  const text = raw.trim()
  const path = text.match(/(?:^|\/)arcade\/(?:liar|telepathy|pitch)\/([A-Z0-9]{9})(?=$|[/?#\s])/i)
  const id = (path?.[1] || text.replace(/[\s-]/g, '')).toUpperCase()
  return partyCode.test(id) ? id : ''
}

export function telepathyRounds(data, code, size = 2) {
  const rng = randomFor(code + ':' + data.week)
  const topics = shuffle([...new Set(data.questions.map((q) => q.topic))], rng)
  const rounds = []
  for (const topic of topics) {
    // A matched card should be playable by everyone in the room. Skip a
    // topic entirely if it can't supply twelve distinct eligible choices.
    const cards = data.rows.filter((row) => row.topic === topic &&
      (topic !== 'game' || data.byId.get(row.id).maxPlayers >= size))
    const deck = groupedDraw([
      [cards.filter((s) => s.n >= 14), 3],
      [cards.filter((s) => s.n >= 4 && s.n < 14), 4],
      [cards.filter((s) => s.n <= 3), 5],
    ], rng)
    if (deck.length === 12) rounds.push({ topic, cards: deck.map(({ id, q }) => ({ id, q })) })
    if (rounds.length === 3) break
  }
  return rounds
}

export const linkPoints = (s) => s.n === 1 && s.d === 24 ? 100 : 100 - Math.round(ratio(s) * 95)

export function pairScores(members, rounds, data) {
  const pairs = []
  for (const [i, left] of members.entries()) {
    for (const right of members.slice(i + 1)) {
      const hits = rounds.map(({ cards }, round) => {
        const pos = left.answers[round]
        if (!Number.isInteger(pos) || pos !== right.answers[round]) return 0
        const s = cards[pos]
        return linkPoints(data.signal(s.id, s.q))
      })
      pairs.push({ left: left.name, right: right.name, hits, score: sum(hits) })
    }
  }
  return pairs.sort((a, b) => b.score - a.score)
}

export function pairTitle(score) {
  if (score >= 150) return '영혼의 단짝'
  if (score > 60) return '말 안 해도 통하네요!'
  return score ? '우리, 좀 통하네요!' : '세 판 모두 다른 카드를 골랐어요'
}

// Equal weight for the two conditions, even when their measured denominators differ.
export function pitchCards(data, first, second) {
  if (first === second) return []
  const rows = []
  for (const a of data.byQuestion.get(first) || []) {
    const b = data.signal(a.id, second)
    if (!b) continue
    const mean = (ratio(a) + ratio(b)) / 2
    rows.push({ id: a.id, name: a.name, a, b, mean, score: Math.round(100 - mean * 90) })
  }
  return rows.sort((u, v) => u.mean - v.mean || u.id.localeCompare(v.id))
}

export function alternatives(data, first, second) {
  return data.questions
    .filter((q) => q.topic === data.bySlug.get(first)?.topic && q.slug !== first && q.slug !== second)
    .map((q) => ({ q, count: pitchCards(data, first, q.slug).length }))
    .filter(({ count }) => count)
    .sort((a, b) => b.count - a.count)
    .slice(0, 3)
}
