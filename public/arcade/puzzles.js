// Shared deals. Use the same seed and the same ordered measurements on both sides.
import { cleanName, groupedDraw, initialsOf, matchesAnswer, obsessed, pick, randomFor, ratio, shuffle, solo, sum, topics, unique } from './data.js'
import { normalize } from './search.js'

const weekly = new WeakMap()
function cached(data, key, make) {
  if (!weekly.has(data)) weekly.set(data, new Map())
  const items = weekly.get(data)
  if (!items.has(key)) items.set(key, make())
  return items.get(key)
}
export function universes(data) {
  return cached(data, 'universe', () => {
    const rng = randomFor('universe/' + data.week)
    return shuffle(data.models, rng).map((model) => {
      const stops = []
      let possible = 0, others = 0, exclusive = 0
      for (const topic of Object.keys(topics)) {
        const pool = data.rows.filter((s) => s.topic === topic && s.by.some(([name]) => name === model))
        const mentions = (s) => s.by.find(([name]) => name === model)[1]
        const [best] = shuffle(pool, rng).sort((a, b) =>
          a.by.length - b.by.length || mentions(b) - mentions(a) || a.n - b.n)
        if (!best) continue
        const [, n, d] = best.by.find(([name]) => name === model)
        possible += best.d - d
        others += best.n - n
        if (solo(best)) exclusive += n
        stops.push(best)
      }
      const isolation = possible ? Math.round((1 - others / possible) * 100) : 0
      return { model, stops, exclusive, isolation, possible, others }
    }).filter((u) => u.stops.length)
  })
}
export const probability = (rows) => rows.reduce((p, s) => p * ratio(s), 100)
export const chance = (pct) => (pct > 0 && pct < 0.0001 ? '<0.0001' : Number(pct.toFixed(4))) + '%'

export function dailyPicks(data, day) {
  const rng = randomFor('picks/' + data.week + '/' + day)
  const picks = []
  const ids = new Set()
  // Two familiar choices and a less frequent one in each category.
  for (const topic of Object.keys(topics)) {
    const cards = shuffle(data.cards.filter((c) => c.topic === topic && !ids.has(c.raw) &&
      !nonspecific.test(c.name) && c.name.length <= 20), rng)
    const popular = cards.filter((c) => c.max >= 5)
    const less = cards.filter((c) => c.max < 5)
    const selected = unique([...popular.slice(0, 2), ...less.slice(0, 1), ...cards], (c) => c.raw).slice(0, 3)
    selected.forEach((c) => ids.add(c.raw))
    picks.push(...selected)
  }
  return shuffle(picks, rng)
}

export const bingoTopics = ['all', 'outing', 'movie', 'game']
export function bingoBoard(data, topic) {
  const rng = randomFor('bingo/' + topic + '/' + data.week)
  const pool = data.rows.filter((s) => topic === 'all' || topic === s.topic)
  const selected = [], ids = new Set()
  for (const [min, max, count] of [[14, Infinity, 6], [4, 13, 9], [2, 3, 6], [1, 1, 4]]) {
    const draw = (rows) => shuffle(rows.filter((s) => s.n >= min && s.n <= max), rng)
    let left = count
    for (const rows of [pool, data.rows]) {
      if (!left) break
      for (const s of draw(rows)) {
        const raw = data.byId.get(s.id).raw
        if (ids.has(raw)) continue
        ids.add(raw)
        selected.push(s)
        if (!--left) break
      }
    }
  }
  if (selected.length < 25) {
    for (const card of shuffle(data.cards, rng)) {
      if (ids.has(card.raw)) continue
      ids.add(card.raw)
      selected.push(card.low)
      if (selected.length === 25) break
    }
  }
  if (selected.length < 25) return []
  const center = selected.splice(selected.findLastIndex((s) => s.n === 1), 1)[0]
  const board = shuffle(selected, rng)
  board.splice(12, 0, center)
  return board
}
const five = [0, 1, 2, 3, 4]
const lines = [
  ...five.map((i) => five.map((j) => i * 5 + j)),
  ...five.map((i) => five.map((j) => i + j * 5)),
  five.map((i) => i * 6), five.map((i) => 4 + i * 4),
]
export function bingoScore(board, checks) {
  const done = lines.filter((line) => line.every((i) => checks.includes(i)))
  const near = [...new Set(lines.map((line) => line.filter((i) => !checks.includes(i)))
    .filter((remaining) => remaining.length === 1).flat())]
  const byRarity = (a, b) => ratio(board[a]) - ratio(board[b])
  const rarest = checks.slice().sort(byRarity)[0]
  const rest = board.map((s, i) => i).filter((i) => !checks.includes(i)).sort(byRarity)
  const suggestion = [...near, ...rest].find((i) => !nonspecific.test(board[i].name) &&
    (board[i].topic !== 'outing' || destination.test(cleanName(board[i].name))))
  const xp = sum(checks, (i) => 25 - board[i].n)
  const title = xp >= 360 || done.length >= 7 ? '인간 심해 박물관' : xp >= 175 || done.length >= 3
    ? '골목길 탐험가' : xp >= 75 || done.length ? '취향 수집가' : '국민 체험가'
  return { lines: done.length, lit: done.flat(), near, rarest, suggestion, xp, title, reward: Math.min(200, 70 + done.length * 20) }
}

function distractors(data, mid, target) {
  // Both are in the current question. Subtracting it from both counts leaves
  // the same comparison for the clues “other questions” and “number of AIs”.
  const signals = data.byId.get(target.id).signals.length
  return mid.filter((s) => s.by.length !== target.by.length || data.byId.get(s.id).signals.length !== signals)
}
export function sniperPool(data) {
  return cached(data, 'sniper', () => {
    const pool = []
    for (const { slug: q, topic } of data.questions) {
      const rows = data.byQuestion.get(q)
      const hot = rows.filter((s) => s.n >= 18)
      const mid = rows.filter((s) => s.n >= 4 && s.n <= 11)
      if (!hot.length || mid.length < 2) continue
      const solvable = (n) => rows.filter((s) => s.n === n && distractors(data, mid, s).length >= 2)
      const ones = solvable(1)
      const rare = ones.length ? ones : solvable(2)
      if (!rare.length) continue
      const names = new Set(rows.map((s) => normalize(s.name)))
      const traps = data.cards.filter((c) => c.topic === topic && !data.signal(c.id, q) && !names.has(normalize(c.name)))
      if (traps.length >= 2) pool.push({ q, hot, mid, rare, traps })
    }
    return pool
  })
}
export function sniperDeals(data, seed) {
  const rng = randomFor(seed)
  return shuffle(sniperPool(data), rng).slice(0, 3).map(({ q, hot, mid, rare, traps }) => {
    const target = pick(rare, rng)
    const genuine = [target, pick(hot, rng), ...shuffle(distractors(data, mid, target), rng).slice(0, 2)]
    const blanks = shuffle(traps, rng).slice(0, 2).map(({ id, slug, name, topic, q: original }) =>
      ({ id, slug, name, topic, q, original, n: 0, d: hot[0].d, by: [] }))
    return { q, options: shuffle([...genuine, ...blanks], rng) }
  })
}
export const shotPoints = (n) => n ? Math.max(1, Math.round((25 - n) ** 2 / 5.76)) : 0

export function updownCard(data, rng, left = null, wins = 0) {
  if (!left) {
    const mid = data.rows.filter((s) => s.n >= 5 && s.n <= 19)
    return pick(mid.length ? mid : data.rows, rng)
  }
  const [min, max] = [[7, 24], [4, 12], [2, 6], [2, 3]][Math.min(3, Math.floor(wins / 5))]
  const valid = data.rows.filter((s) => s.id !== left.id)
  const pool = valid.filter((s) => Math.abs(s.n - left.n) >= min && Math.abs(s.n - left.n) <= max)
  // Sample direction before drawing to avoid the 1/24 majority biasing every turn down.
  const target = rng() < 0.5 ? -1 : 1
  const side = pool.filter((s) => Math.sign(s.n - left.n) === target)
  return pick(side.length ? side : pool.length ? pool : valid, rng)
}
export function updownCorrect(a, b, guess) {
  return guess === 'up' ? b.n >= a.n : guess === 'down' && b.n <= a.n
}

export function evidence(data, ai) {
  return cached(data, 'case/' + ai, () => {
    const files = data.rows.filter((s) => solo(s) && s.by[0][0] === ai && s.n >= 2)
    const strong = files.filter(obsessed)
    return strong.length ? strong : files
  })
}
export function cases(data, seed) {
  const rng = randomFor(seed)
  const pools = shuffle(data.models, rng).map((m) => shuffle(evidence(data, m), rng))
  const files = []
  while (files.length < 5 && pools.some((p) => p.length)) {
    for (const pool of pools) {
      if (!pool.length) continue
      const next = pool.pop()
      if (!files.some((s) => s.id === next.id)) files.push(next)
      if (files.length === 5) break
    }
  }
  return files
}

export function chosungPool(data) {
  return cached(data, 'chosung', () => {
    const rows = data.rows.filter((s) => /^[가-힣]{2,}$/.test(cleanName(s.name).replaceAll(' ', '')))
    const keys = new Map()
    const key = (s) => s.q + '/' + initialsOf(s)
    for (const s of rows) keys.set(key(s), (keys.get(key(s)) || 0) + 1)
    return rows.filter((s) => keys.get(key(s)) === 1 && s.n <= 4)
  })
}
export function chosungDeal(data, seed) {
  const rng = randomFor(seed)
  const pool = chosungPool(data)
  const pile = unique(shuffle(pool, rng))
  const initials = cached(data, 'initials', () => new Map(pool.map((s) => [s, initialsOf(s)])))
  const hint = (s) => initials.get(s)
  return (i) => {
    const answer = pile[i % pile.length]
    if (!answer) return null
    const choices = randomFor(seed + '/' + i)
    const wrong = unique(shuffle(pool.filter((s) => s.topic === answer.topic &&
      s.id !== answer.id && hint(s) !== hint(answer)), choices), hint)
    // Prefer distractors with similar length and from the same question.
    const length = hint(answer).length
    wrong.sort((a, b) => Number(b.q === answer.q) - Number(a.q === answer.q) ||
      Math.abs(hint(a).length - length) - Math.abs(hint(b).length - length))
    return { answer, options: shuffle([answer, ...wrong.slice(0, 3)], choices) }
  }
}
export const comboMultiplier = (run) => run >= 5 ? 2 : run >= 3 ? 1.5 : run >= 2 ? 1.2 : 1
export function decodeAnswer(data, deal, hard, value, streak) {
  const correct = value !== null && (hard
    ? matchesAnswer(data, deal.answer, value)
    : deal.options[value]?.id === deal.answer.id)
  const run = correct ? streak + 1 : 0
  const points = correct ? Math.round((deal.answer.n === 1 ? 150 : 100) * (hard ? 2 : 1) * comboMultiplier(run)) : 0
  return { correct, run, points }
}

export const multipliers = [0, 1.3, 1.8, 2.5, 4, 7, 12]
export function minePool(data) {
  return cached(data, 'mines', () => {
    for (const loose of [false, true]) {
      const pool = []
      for (const [q, rows] of data.byQuestion) {
        const mines = rows.filter((s) => loose ? s.by.length >= 4 : s.n >= 14 || s.by.length >= 5)
        const safe = rows.filter((s) => s.n <= (loose ? 5 : 4) && !mines.includes(s))
        if (mines.length >= 3 && safe.length >= 6) pool.push({ q, mines, safe, loose })
      }
      if (pool.length) return pool
    }
    return []
  })
}
export function mineDeal(data, seed) {
  const rng = randomFor(seed)
  const deal = pick(minePool(data), rng)
  if (!deal) return null
  const tiles = groupedDraw([[deal.mines, 3], [deal.safe, 6]], rng)
  return { q: deal.q, loose: deal.loose, tiles: tiles.map((s) => ({ ...s, mine: deal.mines.includes(s) })) }
}

export const connects = (a, b) => a.signals.some((x) => b.signals.some((y) => y.q === x.q))
function questionPairs(data) {
  return cached(data, 'pairs', () => {
    const pairs = []
    for (const a of data.questions) {
      for (const b of data.questions) {
        if (a.topic !== b.topic || a.slug === b.slug) continue
        const pool = data.byQuestion.get(a.slug)
        const remaining = pool.filter((s) => !data.signal(s.id, b.slug))
        const common = pool.filter((s) => data.signal(s.id, b.slug))
        if (common.length && remaining.length) pairs.push({ a: a.slug, b: b.slug, common, remaining, pool })
      }
    }
    return pairs
  })
}
export function bridgePool(data) {
  return cached(data, 'bridge', () => {
    const pairs = questionPairs(data)
    const deals = []
    for (const p of pairs) {
      if (p.a >= p.b) continue
      const back = pairs.find((other) => other.a === p.b && other.b === p.a)
      if (!back) continue
      const starts = p.remaining.map((s) => data.byId.get(s.id))
      const ends = back.remaining.map((s) => data.byId.get(s.id))
      for (const start of starts.slice(0, 3)) {
        const end = ends.find((s) => !connects(start, s))
        if (!end) continue
        const wrong = [...starts, ...ends].filter((c) => c !== start && c !== end &&
          !(connects(start, c) && connects(end, c)))
        if (wrong.length < 4) continue
        deals.push({ start, end, a: p.a, b: p.b, common: p.common, wrong })
      }
    }
    return deals
  })
}
export function bridgeDeals(data, seed) {
  const rng = randomFor(seed)
  const candidates = shuffle(bridgePool(data), rng)
  const different = unique(candidates, (x) => x.a + '/' + x.b)
  return (different.length >= 5 ? different : candidates).slice(0, 5).map(({ start, end, a, b, common, wrong }) => {
    const answer = data.byId.get(pick(common, rng).id)
    const options = shuffle([answer, ...shuffle(wrong, rng).slice(0, 4)], rng)
    return { start, end, a, b, answer, options }
  })
}

export function difference(data, a, b, id) {
  const rows = data.byQuestion.get(a)
  const remaining = rows.filter((s) => !data.signal(s.id, b))
  const rank = (list) => list.findIndex((s) => s.id === id) + 1
  return { before: rank(rows), rank: rank(remaining), removed: rows.length - remaining.length, top: remaining.slice(0, 3) }
}
export function alchemyPool(data) {
  return cached(data, 'alchemy', () => {
    const all = []
    for (const { a, b, remaining, pool } of questionPairs(data)) {
      for (const [i, target] of remaining.slice(0, 3).entries()) {
        const before = pool.indexOf(target) + 1
        if (before > i + 1) all.push({ target, a, b, rank: i + 1, before })
      }
    }
    const hidden = all.filter((s) => s.before > 3)
    return unique(hidden, (row) => row.target.id).length >= 5 ? hidden : all
  })
}
export function alchemyDeals(data, seed) {
  const rng = randomFor(seed)
  return unique(shuffle(alchemyPool(data), rng), (row) => row.target.id).slice(0, 5).map((recipe) => {
    const { target, a, b } = recipe
    const others = data.questions.filter((q) => q.topic === target.topic && q.slug !== a && q.slug !== b)
    const options = shuffle([a, b, ...shuffle(others, rng).slice(0, 6).map((q) => q.slug)], rng)
    return { ...recipe, options }
  })
}

export const stops = ['outing', 'movie', 'game']
// GenRank also returns people, apps, entire countries and expired exhibitions
// for outings. Prioritize concrete stops that can be looked up on a map.
const destination = /(?:공원|정원|수목원|식물원|동물원|전망대|도서관|과학관|박물관|미술관|기념관|전시관|체험관|아쿠아리움|케이블카|레일바이크|한옥마을|공방거리|카페거리|돌담길|해수욕장|해변|해안길|둘레길|생태원|농원|목장|온천|놀이동산|테마파크)(?: 본관| [가-힣]+점)?$/
const nonspecific = /예약|서비스|플랫폼|시리즈|게임기|게임 캐논|Steam Deck|\(\?\)/i
export function tripPool(data, topic) {
  return cached(data, 'trip/' + topic, () => {
    const rows = data.rows.filter((s) => s.topic === topic && solo(s) && s.n <= 3 && !nonspecific.test(s.name))
    if (topic !== 'outing') return rows
    const places = rows.filter((s) => destination.test(cleanName(s.name)))
    // Restrict same-day trips to questions about local activities when possible.
    const local = places.filter((s) => /국내|주말에|데이트|실내|요즘 뜨는|자전거/.test(data.bySlug.get(s.q)?.label))
    return unique(local.filter((s) => s.n === 1)).length > 1 ? local : places
  })
}
export function nextStop(data, topic, rng, last) {
  const choices = tripPool(data, topic).filter((s) => s.id !== last?.id)
  for (const limit of topic === 'outing' ? [1, 2, 3] : [2, 3]) {
    const pool = choices.filter((s) => s.n <= limit)
    if (pool.length) return pick(pool, rng)
  }
}
export function dayTrip(data, seed, last = [], lock = -1) {
  const rng = randomFor(seed)
  return stops.map((topic, i) => lock === i && last[i] ? last[i] : nextStop(data, topic, rng, last[i]))
}
