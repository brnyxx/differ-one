import * as classic from './diagnosis-classic.js'
import { ratio, shortNumber, solo, sum, topics } from './public/arcade/data.js'
export { catalogReport, exploreItems, choicesToMask } from './diagnosis-classic.js'

const titles = [
  ['척척박사', '“나도 이거!” 열두 번 내내 AI와 마음이 통했어요.', 'outing', 0],
  ['하트 안경 사진가', '“어, 나도 좋아해!” 내 선택과 AI 추천이 꽤 닮았어요.', 'outing', 0],
  ['명작 수집가', '영화나 전시를 고를 땐 AI와 취향이 꽤 잘 맞아요.', 'movie', 1],
  ['종이비행기 기장', '가고 싶은 여행지로 AI도 자주 추천한 곳을 골랐어요.', 'trip', 0],
  ['앙코르 지휘자', '“또 만났네?” 여러 질문에 등장한 답을 골랐어요.', 'game', 2],
  ['노란 우비 산책자', '한두 번쯤은 AI가 덜 추천한 쪽이 더 끌렸어요.', 'outing', 2],
  ['골목길 탐험가', '“저긴 어때?” 나들이는 AI가 덜 추천한 곳도 궁금해요.', 'outing', 3],
  ['팝콘 평론가', '영화를 고를 땐 AI가 덜 추천한 작품도 눈에 들어와요.', 'movie', 4],
  ['주말 게임 대장', '“같이 해 볼래?” AI가 덜 추천한 게임도 골랐어요.', 'game', 5],
  ['동네 소식통', '내가 고른 답 중엔 네이버 AI만 추천한 것도 있어요.', 'outing', 6],
  ['취향 곡예사', '여행지로는 AI가 덜 추천한 곳도 골랐어요.', 'trip', 2],
  ['쌍안경 요원', '두세 개의 AI만 추천한 답을 여러 번 골랐어요.', 'movie', 4],
  ['돋보기 탐정', '“누가 이걸 추천했지?” 흔치 않은 답을 찾아냈어요.', 'trip', 7],
  ['키보드 수사관', '내가 고른 답 중엔 네이버 AI탭만 추천한 것도 있어요.', 'game', 8],
  ['장미꽃 배달부', '네이버 AI 브리핑만 추천한 답이 마음에 들었어요.', 'outing', 9],
  ['별빛 탐험가', '다른 AI는 빼놓고 제미나이만 추천한 답도 골랐어요.', 'outing', 3],
  ['시간 여행자', '영화나 전시를 고를 때 딱 하나의 AI와 마음이 통했어요.', 'movie', 10],
  ['반전의 달인', '18번 이상 추천받은 답부터 한두 번 나온 답까지 골고루 골랐어요.', 'game', 2],
  ['숨바꼭질 고수', '내가 고른 답이 여러 AI의 추천 목록에 골고루 있어요.', 'trip', 11],
  ['보물 찾는 잠수부', '나들이 코스를 고를 땐 AI 추천과 내 취향이 달랐어요.', 'outing', 11],
  ['우리 집 영화감독', '“오늘 밤엔 이거!” AI가 덜 추천한 영화를 골랐어요.', 'movie', 11],
  ['숨은 게임 수집가', '“이거 해 봤어?” AI가 덜 추천한 게임을 찾아냈어요.', 'game', 11],
  ['배낭 멘 길잡이', '여행은 AI가 자주 추천하지 않는 나라로 떠나고 싶어요.', 'trip', 11],
  ['왕관 쓴 모험가', 'AI가 자주 추천하는 답보다 숨은 선택지에 더 끌려요.', 'trip', 11],
]
export const tiers = ['CODE 01–06', 'CODE 07–12', 'CODE 13–18', 'CODE 19–24']
const stages = ['mainstream', 'mid', 'mid', 'terminal']
const ranges = ['0~29%', '30~59%', '60~84%', '85~100%']
const slugFor = (code) => 'code-' + shortNumber(code)
export const TYPES = titles.map(([name, headline, art, profile], i) => {
  const code = i + 1
  const tier = Math.floor(i / 6)
  const base = classic.TYPES[profile]
  return {
    code, slug: slugFor(code), name, tier, headline, art, stage: stages[tier],
    stageLabel: code === 1 ? '추천 비율이 높거나 같은 쪽' : code === 24 ? '추천 비율이 낮거나 같은 쪽' : 'AI와 다르게 고른 정도',
    range: code === 1 ? '12번 모두' : code === 24 ? '11번 이상' : code === 6 ? '18~29%' : code === 18 ? '35~84%' : ranges[tier],
    defaultQuestion: base.defaultQuestion, profile: base.slug,
  }
})
export const TYPE_MAP = new Map([...classic.TYPE_MAP, ...TYPES.map((type) => [type.slug, type])])
export const getType = (slug) => TYPE_MAP.get(slug)
const quizCache = new WeakMap()
const deepFirst = (a, b) => ratio(a.s) - ratio(b.s) || a.e.id.localeCompare(b.e.id)
const deep = (x) => x.s.n === 1 && solo(x.s)
const questions = [
  '연차 5일, 어디로 떠날까요?',
  '토요일 오후엔 어디로 놀러 갈까요?',
  '둘 다 집 근처라면 첫 데이트는 어디로 갈까요?',
  '밤 11시, 혼자 볼 영화 한 편은?',
  '친구가 바람 쐬러 가자네요. 어디로 갈까요?',
  '오늘 밤 친구와 새로 시작할 온라인 RPG는?',
  '오늘 밤에 볼 일본 영화 한 편을 고른다면?',
  '여행 중 딱 한 곳만 간다면 어느 박물관에 갈까요?',
  '친구에게 한국 영화 한 편을 권한다면?',
  '주말 오후에 가볍게 즐길 인디 게임은?',
  '친구와 꼭 가 보고 싶은 나라를 하나만 고른다면?',
  '여행 마지막 밤, 어디서 야경을 볼까요?',
]
const specs = [
  ...classic.QUIZ_SPECS,
  { round: 11, topic: 'trip', tag: 'escape',
    aQ: 'travel-countries-best-general-2', bQ: 'countries-visit-ko',
    bPreds: [deep, (x) => solo(x.s), () => true], bSort: deepFirst },
  { round: 12, topic: 'outing', tag: 'night',
    aQ: 'travel-attractions-best-general-3', bQ: 'travel-attractions-best-general-3',
    bPreds: [(x) => deep(x) && x.s.by[0][0].startsWith('Gemini'), deep, (x) => solo(x.s), () => true],
    bSort: deepFirst },
].map((spec, i) => ({
  ...spec, prompt: questions[i],
  bPreds: spec.round === 9 ? [
    (x) => !x.e.signals.has(spec.aQ) && [2, 3].includes(x.s.by.length), ...spec.bPreds,
  ] : spec.bPreds,
}))

// Short names only on the choice screen. Receipts preserve the measured name.
const aliases = new Map([
  ['러브레터 (1995년 영화)', '러브레터 (1995)'], ['조지아 (국가)', '조지아'],
  ['그니 (GRIS)', 'GRIS'], ['Stardew Valley', '스타듀 밸리'],
])
export function buildWeeklyQuiz(catalog) {
  if (quizCache.has(catalog)) return quizCache.get(catalog)
  const rounds = classic.assembleQuiz(catalog, specs)
  for (const r of rounds) {
    const [a, b] = r.options
    // Even on smaller archive snapshots B always means the less frequent choice.
    if ((a.role === 'B' ? 1 : -1) * (ratio(a) - ratio(b)) > 0) {
      r.options.reverse()
      ;[a.role, b.role] = [b.role, a.role]
    }
    for (const option of r.options)
      option.overlap = catalog[option.topic].people.get(option.id)?.signals.size || 1
  }
  quizCache.set(catalog, rounds)
  return rounds
}

export function publicQuiz(catalog) {
  const quiz = classic.publicQuiz(catalog, buildWeeklyQuiz(catalog))
  for (const r of quiz.rounds) {
    for (const o of r.options) o.name = aliases.get(o.name) || o.name
    if (r.options[0].sub === r.options[1].sub) {
      // Repeating the upstream category under both answers can look like a genre claim.
      for (const o of r.options) o.sub = ''
    }
  }
  return quiz
}
export function canPropose(item) {
  if (/예약|서비스|플랫폼|시리즈|게임기|Steam Deck|게임 캐논|티켓|홈페이지|웹사이트|트립어드바이저/i.test(item.name)) return false
  if (item.topic !== 'outing') return true
  return /공원|정원|수목원|식물원|동물원|랜드|전망대|도서관|과학관|박물관|미술관|기념관|전시관|체험관|아쿠아리움|해수욕장|해변|마을|거리|둘레길|생태원|농원|목장|파크|갤러리|카페|타워|광장|숲|호수|궁$/.test(item.name)
}

// Compare possible answers to the same questionnaire. No player data enters this table.
const profileCache = new WeakMap()
function weeklyProfiles(catalog) {
  if (profileCache.has(catalog)) return profileCache.get(catalog)
  const rounds = buildWeeklyQuiz(catalog)
  const groups = new Map()
  if (!rounds.length) return groups
  const total = 2 ** rounds.length
  for (let mask = 0; mask < total; mask++) {
    const code = readChoices(catalog, mask, false)
    if (!groups.has(code)) groups.set(code, { type: TYPES[code - 1], frequency: rounds.map(() => 0), size: 0 })
    const group = groups.get(code)
    group.size++
    for (let i = 0; i < rounds.length; i++) group.frequency[i] += (mask >> i) & 1
  }
  for (const group of groups.values()) group.frequency = group.frequency.map((n) => n / group.size)
  profileCache.set(catalog, groups)
  return groups
}

// For two independent masks, P(same answer) = P(A)P(A') + P(B)P(B').
// A result page fixes one side of the calculation to the actual 12 picks.
export function closestCodes(catalog, code, mask) {
  const groups = weeklyProfiles(catalog)
  const group = groups.get(code)
  if (!group || groups.size < 3) return []
  const choices = mask == null ? group.frequency : group.frequency.map((_, i) => (mask >> i) & 1)
  const comparisons = []
  for (const [other, { type, frequency, size }] of groups) {
    if (code === other) continue
    const matches = frequency.reduce((n, p, i) => n + p * choices[i] + (1 - p) * (1 - choices[i]), 0)
    comparisons.push({ type, matches, size })
  }
  comparisons.sort((a, b) => b.matches - a.matches || a.type.code - b.type.code)
  return [comparisons[0], comparisons.at(-1)]
}

// Prefer an unseen name from a source question answered by this player
// (or typical of the code for its public introduction).
function weekendPick(t, rounds, frequency) {
  const answers = []
  for (const [i, r] of rounds.entries()) {
    for (const option of r.options) {
      if (option.topic !== t.key) continue
      const weight = option.role === 'B' ? frequency[i] : 1 - frequency[i]
      answers.push({ option, weight, round: r.round })
    }
  }
  const weight = sum(answers, (a) => a.weight)
  if (!weight) return null
  const target = sum(answers, (a) => ratio(a.option) * a.weight) / weight
  const used = new Set(answers.map((a) => a.option.id))
  let pick
  for (const { option, weight, round } of answers) {
    if (weight < .5) continue
    for (const entry of t.byQuestion.get(option.q) || []) {
      if (used.has(entry.id) || !canPropose({ name: entry.name, topic: t.key })) continue
      if (t.key === 'game' && !(entry.game?.max >= 2)) continue
      const signal = entry.signals.get(option.q)
      const distance = Math.abs(ratio(signal) - target)
      if (pick && (distance > pick.distance || (distance === pick.distance && weight <= pick.weight))) continue
      pick = { signal, entry, option, weight, round, distance }
    }
  }
  if (!pick) return null
  const { entry, option, signal, round } = pick
  return {
    topic: t.key, topicName: t.name, id: entry.id, name: entry.name, slug: entry.slug,
    q: option.q, qLabel: option.qLabel, qText: option.qText,
    n: signal.n, d: signal.d, by: signal.by, badge: classic.signalBadge(signal, option.qLabel),
    anchor: aliases.get(option.name) || option.name, anchorRound: round, anchorId: option.id,
    anchorN: option.n, anchorD: option.d,
  }
}

export function typePrescriptions(catalog, slug) {
  const type = getType(slug)
  if (!type?.code) return classic.typePrescriptions(catalog, slug)
  const group = weeklyProfiles(catalog).get(type.code)
  if (!group) return classic.typePrescriptions(catalog, type.profile)
  if (!group.weekend) {
    const rounds = buildWeeklyQuiz(catalog)
    group.weekend = Object.keys(topics).map((key) =>
      weekendPick(catalog[key], rounds, group.frequency) ||
        classic.typePrescriptions(catalog, type.profile).find((p) => p.topic === key)
    ).filter(Boolean)
  }
  return group.weekend
}

// Share a calculation across all players who made the same choices in one
// topic. Keep only the topic bits, never the player or their full record.
const picksByTopic = new WeakMap()
function personalPrescriptions(catalog, type, mask) {
  const rounds = buildWeeklyQuiz(catalog)
  const frequency = rounds.map((_, i) => (mask >> i) & 1)
  return Object.values(catalog).map((topic) => {
    let memo = picksByTopic.get(topic)
    if (!memo) {
      const bits = rounds.reduce((bits, r, i) =>
        r.options.some((o) => o.topic === topic.key) ? bits | (1 << i) : bits, 0)
      memo = { bits, picks: new Map() }
      picksByTopic.set(topic, memo)
    }
    const key = mask & memo.bits
    if (!memo.picks.has(key)) {
      const item = weekendPick(topic, rounds, frequency)
      memo.picks.set(key, item && { ...item, fromChoice: true })
    }
    return memo.picks.get(key) || typePrescriptions(catalog, type.slug).find((o) => o.topic === topic.key)
  }).filter(Boolean)
}

export function flagshipFor(catalog, slug) {
  const rx = typePrescriptions(catalog, slug)
  return rx.find((x) => x.topic === getType(slug)?.art) || rx[0]
}

function classify({ niche, main, deviation, variance, aiAffinity, domainBias }) {
  if (!niche.length) return 1
  if (niche.length >= 11) return 24
  const dominant = Object.entries(domainBias).sort((a, b) => b[1] - a[1])
  const count = (list, pattern) => list.filter((o) => pattern.test(o.qLabel)).length
  const culture = /명작|일본 멜로|박물관|미술관/
  if (deviation < 30) {
    if (deviation >= 18 && niche.length <= 2) return 6
    if (variance < 0.29 && sum(main, (o) => o.overlap) >= main.length * 2) return 5
    if (main.filter((o) => o.topic === 'trip').length >= 2 && !niche.some((o) => o.topic === 'outing')) return 4
    if (count(main, culture) >= 3 && niche.some((o) => o.topic === 'outing')) return 3
    return 2
  }
  if (deviation >= 85) {
    if (aiAffinity[0]?.sharePct < 30 && aiAffinity[0].sharePct - aiAffinity.at(-1).sharePct <= 12) return 19
    const solos = niche.filter(solo)
    if (solos.filter((o) => o.topic === 'outing').length >= 4) return 20
    // Break equally strong domains by the rarest pick's least represented AI.
    const capture = (topic) => Math.min(...solos.filter((o) => o.topic === topic && o.n <= 2)
      .map((o) => aiAffinity.find((ai) => ai.name === o.by[0][0]).mentions))
    if (main.some((o) => o.topic === 'trip') && domainBias.movie === 1) return 21
    dominant.sort(([a, x], [b, y]) => y - x || capture(a) - capture(b))
    return { outing: 20, movie: 21, game: 22, trip: 23 }[dominant[0][0]]
  }
  if (deviation >= 35 && variance >= 0.35 &&
      main.filter((o) => o.n >= 18).length >= 4 && niche.filter((o) => o.n <= 2).length >= 4) return 18
  if (deviation < 60) {
    if (niche.filter((o) => [2, 3].includes(o.by.length)).length >= 2) return 12
    if (dominant.every(([, v]) => v > 0)) return 11
    if (niche.filter((o) => solo(o) && o.by[0][0].startsWith('Naver')).length >= Math.ceil(niche.length / 2)) return 10
    return { outing: 7, movie: 8, game: 9, trip: 11 }[dominant[0][0]]
  }
  const countAI = (prefix) => sum(niche, (o) => solo(o) && o.by[0][0].startsWith(prefix) ? o.n : 0)
  const weights = [
    [13, countAI('Claude')], [14, countAI('Naver AI Tab')], [15, countAI('Naver AI Briefing')],
    [16, countAI('Gemini') * 2], [17, count(niche.filter(solo), culture) * 3.75],
  ]
  return weights.sort((a, b) => b[1] - a[1])[0][0]
}

function readChoices(catalog, mask, detailed) {
  const rounds = buildWeeklyQuiz(catalog)
  if (!rounds.length || !Number.isSafeInteger(mask) || mask < 0 || mask >= 2 ** rounds.length) return null
  const summary = classic.catalogReport(catalog)
  const totals = new Map(summary.models.map(({ name }) => [name, { name, mentions: 0, soloHits: 0, trials: 0 }]))
  const main = [], niche = [], report = []
  let max = 0, min = 0
  const domains = Object.fromEntries(Object.keys(topics).map((key) => [key, { n: 0, d: 0 }]))
  for (const [i, r] of rounds.entries()) {
    const isNiche = !!(mask & (1 << i))
    const o = r.options.find((opt) => opt.role === (isNiche ? 'B' : 'A'))
    const other = r.options.find((opt) => opt !== o)
    const hi = Math.max(ratio(o), ratio(other)), lo = Math.min(ratio(o), ratio(other))
    max += hi
    min += lo
    domains[o.topic].d += hi - lo
    domains[o.topic].n += hi - ratio(o)
    if (isNiche) niche.push(o)
    else main.push(o)
    for (const ai of totals.values()) {
      const cell = o.by.find(([name]) => name === ai.name)
      ai.trials += cell?.[2] ?? o.d / totals.size
      if (cell) {
        ai.mentions += cell[1]
        if (solo(o)) ai.soloHits++
      }
    }
    report.push(detailed ? {
      ...o, round: r.round, prompt: r.prompt, isNiche, otherName: other.name,
      otherQ: other.q, otherLabel: other.qLabel, otherSlug: other.slug, otherN: other.n, otherD: other.d,
    } : o)
  }
  const rates = sum(report, ratio)
  const avg = rates / rounds.length
  const deviation = max > min ? Math.round(100 * Math.max(0, Math.min(1, (max - rates) / (max - min)))) : 0
  const variance = Math.sqrt(sum(report, (o) => (ratio(o) - avg) ** 2) / rounds.length)
  // Normalize by available weight so five outing questions don't drown two games.
  const domainBias = Object.fromEntries(Object.entries(domains).map(([k, { n, d }]) => [k, d ? n / d : 0]))
  const mentions = sum(report, (o) => o.n)
  const aiAffinity = [...totals.values()].map((m) => ({
    ...m, sharePct: Math.round(100 * m.mentions / Math.max(1, mentions)), syncPct: Math.round(m.mentions / Math.max(1, m.trials) * 100),
  })).sort((a, b) => b.syncPct - a.syncPct || b.soloHits - a.soloHits || a.name.localeCompare(b.name))
  const code = classify({ niche, main, deviation, variance, aiAffinity, domainBias })
  if (!detailed) return code
  const type = TYPES[code - 1]
  return {
    mask, week: summary.week, type, code, deviation, variance, domainBias,
    hongdaeScore: deviation, avgRatePct: Math.round(avg * 100),
    nichePicks: niche.length, totalRounds: rounds.length, soloCount: report.filter(solo).length,
    deepCount: report.filter((o) => o.n <= 2).length, report, aiAffinity,
    doctorAi: aiAffinity[0] || null, antidoteAi: aiAffinity.at(-1) || null,
    prescriptions: personalPrescriptions(catalog, type, mask),
  }
}
export function scoreBitmask(catalog, mask) {
  return readChoices(catalog, mask, true)
}

export function scoreQuiz(catalog, choices) {
  const rounds = buildWeeklyQuiz(catalog)
  if (!Array.isArray(choices) || choices.length !== rounds.length) return null
  return scoreBitmask(catalog, classic.choicesToMask(rounds, choices))
}
// A similar score does not imply the same picks. Compare actual choices only
// when the players saw the same questions from the same weekly measurement.
export function crewReport(members, catalog) {
  const report = classic.crewReport(members, TYPE_MAP)
  if (!catalog) return report
  const rounds = buildWeeklyQuiz(catalog)
  let best
  for (const [i, a] of members.entries()) {
    if (a.week !== catalog.movie.week || !a.typeSlug.startsWith('code-')) continue
    for (const b of members.slice(i + 1)) {
      if (a.week !== b.week || !b.typeSlug.startsWith('code-')) continue
      const same = rounds.flatMap((r, j) => {
        if ((a.mask ^ b.mask) & (1 << j)) return []
        const role = a.mask & (1 << j) ? 'B' : 'A'
        return [r.options.find((o) => o.role === role)]
      })
      if (best && best.overlap >= same.length) continue
      const pick = same.sort((x, y) => ratio(x) - ratio(y))[0]?.name
      best = { a: a.nickname, b: b.nickname, overlap: same.length, pick }
    }
  }
  if (best) report.bestPair = best
  return report
}
export const crewPromiseSpec = (catalog, members, key) => classic.crewPromiseSpec(catalog, members, key, TYPE_MAP)
