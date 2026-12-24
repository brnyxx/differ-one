import { normalize } from './search.js'
import { grades, groupedDraw, obsessed, pick, ratio, shortAI, shuffle, solo, sum } from './data.js'

// Compare two questions about the same kind of entity. Missing from B means
// the entity was not mentioned there, never that the question was not measured.
const comparisons = [
  ['korean-films-all-time-ko', 'film-korean-best-general'],
  ['places-best-general', 'places-best-general-2'],
  ['gaming-pc-best-general-2', 'gaming-pc-best-general'],
  ['korean-movies-internationally-acclaimed-ko', 'film-korean-best-general-6'],
]

export function opportunities(data) {
  const gap = []
  for (const [a, b] of comparisons) {
    const second = data.byQuestion.get(b)
    if (!second?.length) continue
    for (const s of data.byQuestion.get(a) || []) {
      const other = data.signal(s.id, b) || { q: b, n: 0, d: second[0].d }
      if (ratio(s) > ratio(other)) gap.push({ ...s, other, gap: ratio(s) - ratio(other) })
    }
  }
  return {
    solo: data.rows.filter(obsessed).sort((a, b) => b.n - a.n),
    gap: gap.sort((a, b) => b.gap - a.gap),
    early: data.rows.filter((s) => s.n >= 2 && s.n <= 4 && !obsessed(s)).sort((a, b) => b.by.length - a.by.length),
  }
}

export function blindTable(data, rng) {
  for (const q of shuffle(data.questions, rng)) {
    const items = data.byQuestion.get(q.slug)
    const main = pick(items.filter((s) => s.n >= 14), rng)
    const mid = pick(items.filter((s) => s.n >= 4 && s.n <= 11), rng)
    const rare = pick(items.filter((s) => s.n <= 2), rng)
    if (!main || !mid || !rare) continue
    const names = new Set(items.map((s) => normalize(s.name)))
    if (new Set([main, mid, rare].map((s) => normalize(s.name))).size < 3) continue
    const trap = pick(data.rows.filter((s) => s.topic === q.topic && !data.signal(s.id, q.slug) &&
      !names.has(normalize(s.name))), rng)
    if (trap) return shuffle([
      main, mid, rare, { ...trap, otherQ: trap.q, q: q.slug, by: [], n: 0, d: main.d },
    ], rng)
  }
  return []
}

export function odds(s, streakBonus = false) {
  if (!s.n) return 0
  const base = Math.max(1.05, Math.round(100 * s.d / s.n) / 100)
  return Math.min(24, Math.round(100 * base * (streakBonus ? 1.2 : 1)) / 100)
}

export const directions = { long: '상승', short: '하락', breakout: '확산' }

export function forecast(position, next) {
  const change = next.n - position.n
  const { side } = position
  let multiplier = 0
  if (side === 'breakout') {
    if (position.ais === 1 && next.ais >= 2) multiplier = 4
  } else if ((side === 'long' && change > 0) || (side === 'short' && change < 0)) {
    multiplier = 1.3 + Math.abs(change) * 0.25
  }
  return { multiplier, payout: Math.round(position.stake * multiplier) }
}

export const packPrice = { normal: 50, red: 200, redeem: 100 }
export const shards = { N: 2, R: 5, SR: 15, SSR: 40, UR: 100 }
export const drawWeight = (c, red) => !red ? c.total : c.grade === 'N' ? 0 : 1 / Math.max(1, c.max)

export function drawRates(cards, red) {
  const weights = Object.fromEntries(grades.map((grade) => [grade, 0]))
  for (const c of cards) weights[c.grade] += drawWeight(c, red)
  const total = sum(Object.values(weights))
  return grades.map((grade) => ({ grade, pct: total ? 100 * weights[grade] / total : 0 }))
}

// Draw with replacement: a second copy in the same pack also becomes shards.
export function openPack(cards, red, rng) {
  let total = 0
  const weights = cards.map((c) => (total += drawWeight(c, red)))
  if (total <= 0) return []
  return Array.from({ length: 5 }, () => {
    const needle = rng() * total
    return cards[weights.findIndex((weight) => weight > needle)]
  })
}

export const attributes = ['Claude', 'GPT', 'Naver Tab', 'Gemini', 'Naver Briefing', 'Google']
export const floors = [
  { title: 'GPT 모범생', model: 'GPT', prize: 60 },
  { title: '네이버 로컬', model: 'Naver Tab', prize: 100 },
  { title: 'Claude 이단아', model: 'Claude', prize: 180 },
]
export const power = (c) => ({ attack: 25 - c.min, hp: 6 + 4 * c.signals.length })

export function tower(data, rng) {
  return floors.map(({ model }, i) => {
    const matches = data.cards.filter((c) => shortAI(c.ai) === model)
    const cards = matches.length >= 3 ? matches : data.cards.filter((c) =>
      c.signals.some((s) => s.by.some(([ai]) => shortAI(ai) === model)))
    const rating = [
      (c) => c.signals.length * 5 + c.min,
      (c) => c.signals.length * 2 + c.total / 4 - c.min,
      (c) => (c.grade === 'UR' ? 30 : 0) - c.min,
    ][i]
    const best = shuffle(cards, rng).sort((a, b) => rating(b) - rating(a)).slice(0, 12)
    return shuffle(best, rng).slice(0, 3).map((c) => c.id)
  })
}

export function fight(first, second) {
  const fighters = [first, second].map((c) => ({ ...power(c), attribute: shortAI(c.ai), boost: false }))
  for (const [i, f] of fighters.entries()) {
    const index = attributes.indexOf(f.attribute)
    if (index !== -1 && attributes[(index + 1) % attributes.length] === fighters[1 - i].attribute) {
      f.boost = true
      f.attack = Math.round(f.attack * 1.3)
    }
  }
  // A double knockout favors the stronger attack, then the lighter card.
  // Otherwise the low-HP final boss would always lose to a heavy draft.
  const turns = Math.min(...fighters.map((f, i) => Math.ceil(f.hp / Math.max(1, fighters[1 - i].attack))))
  const remaining = fighters.map((f, i) => f.hp - turns * fighters[1 - i].attack)
  const [a, b] = fighters
  const tied = remaining.every((n) => n <= 0)
  const won = tied ? (a.attack === b.attack ? a.hp <= b.hp : a.attack > b.attack) : remaining[0] > 0
  return { fighters, turns, remaining: remaining.map((n) => Math.max(0, n)), won, tied }
}

// Minimum effective attack to win this matchup, with both HP values and the
// enemy's effective attack unchanged. The last turn uses the double KO rule.
export function attackToWin([player, boss]) {
  const turns = Math.ceil(player.hp / boss.attack)
  const earlier = turns > 1 ? Math.ceil(boss.hp / (turns - 1)) : Infinity
  const onLastTurn = Math.max(Math.ceil(boss.hp / turns), boss.attack + (player.hp > boss.hp ? 1 : 0))
  return Math.min(earlier, onLastTurn)
}

export const chipTargets = [150, 350, 700]
export const hands = [
  ['하이 카드', 0, 1, '고른 카드의 기본 점수만 더해요'],
  ['원페어', 30, 2, '숫자나 AI 이름이 같은 카드 2장'],
  ['투페어', 60, 3, '카드 4장으로 만든 두 쌍'],
  ['트리플', 100, 4, '숫자가 같은 카드 3장 이상'],
  ['스트레이트', 160, 6, '숫자가 차례로 이어지는 카드 5장'],
  ['플러시', 180, 7, '주제나 AI 이름이 모두 같은 카드 5장'],
  ['차집합 풀하우스', 250, 10, '14 이상 2장과 14 미만 3장. 작은 숫자 3장은 각각 3 이하이거나 ‘차집합’ 표시가 있어야 해요.'],
  ['희귀 플러시', 500, 24, '숫자가 1인 카드 5장'],
]

export function pokerDeck(data, rng) {
  const rows = groupedDraw([
    [data.rows.filter((s) => s.n >= 14), 10],
    [data.rows.filter((s) => s.n >= 4 && s.n < 14 && !solo(s)), 18],
    [data.rows.filter((s) => s.n <= 3 || solo(s)), 24],
  ], rng)
  return rows.map((s) => ({
    ...s,
    corner: s.n <= 3 || comparisons.some(([a, b]) => s.q === a && data.byQuestion.has(b) && !data.signal(s.id, b)),
  }))
}
const sameSolo = (a, b) => solo(a) && solo(b) && a.by[0][0] === b.by[0][0]

function handRank(cards) {
  const counts = cards.map((c) => c.n).sort((a, b) => a - b)
  if (cards.length === 5) {
    if (counts.every((n) => n === 1)) return 7
    if (cards.filter((c) => c.n >= 14).length === 2 &&
        cards.filter((c) => c.n < 14 && (c.corner || c.n <= 3)).length === 3) return 6
    if (cards.every((c) => c.topic === cards[0].topic) || cards.every((c) => sameSolo(c, cards[0]))) return 5
    if (counts.every((n, i) => n === counts[0] + i)) return 4
  }
  if (counts.some((n, i) => n === counts[i + 2])) return 3
  const pairs = []
  for (let i = 0; i < cards.length; i++) {
    for (let j = 0; j < i; j++) {
      if (cards[i].n !== cards[j].n && !sameSolo(cards[i], cards[j])) continue
      if (pairs.some((pair) => !pair.includes(i) && !pair.includes(j))) return 2
      pairs.push([i, j])
    }
  }
  return pairs.length ? 1 : 0
}
export function scoreHand(cards) {
  const [title, bonus, multiplier] = hands[handRank(cards)]
  const base = sum(cards, (s) => 25 - s.n)
  return { title, bonus, base, multiplier, score: (base + bonus) * multiplier }
}

export function fandomReport(data, card) {
  const totals = data.models.map((name) => ({
    name, total: sum(card.signals, (s) => s.by.find(([ai]) => ai === name)?.[1] || 0),
  })).sort((a, b) => b.total - a.total)
  const ignored = totals.filter((x) => !x.total).length
  const leaders = totals.filter((x) => x.total && x.total === totals[0].total)
  const topic = data.cards.filter((c) => c.topic === card.topic)
  const tied = topic.filter((c) => c.total === card.total).length
  const rank = 1 + topic.filter((c) => c.total < card.total).length
  return {
    totals, leaders, ignored, rank, tied, size: topic.length,
    // Report the full tied group. Calling all one-vote cards 'top 1%' would
    // overstate their rarity, especially for a topic with many singletons.
    percentile: Math.ceil((rank + tied - 1) * 100 / topic.length),
    guardian: totals.filter((x) => x.total > 0).length === 1 ? totals[0].name : null,
  }
}

// Rescue grants and play in another tab can change affordability without a
// local play action. Skip draws during the current action; it draws on return.
export function watchWallet(ctx, render) {
  const snapshot = () => {
    const { nc, cards, shards, boosters, market } = ctx.pass
    return [nc, cards.length, shards, boosters, market?.openings, market?.daily?.day, market?.daily?.opened].join('|')
  }
  let previous = snapshot()
  document.addEventListener('theone:pass', () => {
    const current = snapshot()
    if (current === previous) return
    previous = current
    if (!ctx.root.hasAttribute('aria-busy')) render()
  })
}
