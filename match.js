import { topics } from './topics.js'

// Playing together on PC. These are verified session sizes, not game recommendations.
// Use the regular online mode, not mods or custom dedicated servers.
const multiplayer = {
  '잇-테이크-투': [2, 1426210],
  '포털-2': [2, 620],
  '리썰-컴퍼니': [4, 1966720],
  'overcooked-2': [4, 728880],
  'stardew-valley-2': [8, 413150],
  팰월드: [4, 1623730],
  'deep-rock-galactic-video-game': [4, 548430],
  'r-e-p-o': [6, 3241660],
  'peak-협동-등반-게임': [4, 3527290],
  발레이름: [10, 892970],
  파스모포비아: [4, 739630],
  'phasmophobia-2': [4, 739630],
  'terraria-2': [8, 105600, 'https://terraria.wiki.gg/wiki/Server', '기본 서버'],
  마인크래프트: [11, 0, 'https://www.minecraft.net/en-us/realms', 'Realms 기준'],
  'baldur-s-gate-3-2': [4, 1086940],
  l4d2: [4, 550],
  'split-fiction-2025-video-game': [2, 2001120],
  '어-웨이-아웃': [2, 1222700],
  'helldivers-2-2': [4, 553850],
  'vampire-survivors-2': [4, 1794680],
  plateup: [4, 1599600],
  '피코파크-2': [8, 2644470],
  'don-t-starve-together': [6, 322330],
  'path-of-exile-2': [6, 2694490],
  '파이널-판타지-14': [8, 0, 'https://na.finalfantasyxiv.com/game_manual/pp/', '일반 파티 · 임무별 제한'],
  로스트아크: [
    4,
    0,
    'https://www.playlostark.com/en-us/game/releases/the-shadows-rise',
    '레이드 그룹 신청',
  ],
  '월드-오브-워크래프트': [5, 0, 'https://worldofwarcraft.blizzard.com/ko-kr/news/24315821', '포에버 던전'],
  '리그-오브-레전드': [
    5,
    0,
    'https://www.leagueoflegends.com/ko-kr/how-to-play/',
    '소환사의 협곡 일반전 한 팀',
  ],
  'valorant-2': [5, 0, 'https://playvalorant.com/ko-kr/', '일반전 한 팀'],
  배틀그라운드: [
    4,
    578080,
    'https://support.pubg.com/hc/en-us/articles/115004198834-How-to-play-PUBG',
    '스쿼드',
  ],
}
export function gameInfo(slug) {
  if (!Object.hasOwn(multiplayer, slug)) return null
  const [max, id, source, mode] = multiplayer[slug]
  const shop = id ? 'https://store.steampowered.com/app/' + id + '/' : source
  return { max, shop, source: source || shop, mode: mode || '온라인 협동' }
}

// AI answers can mention streaming services, ticket vendors or payment cards in passing.
const unrelated = {
  movie:
    /^(넷플릭스|Netflix|TVING|티빙|Wavve|웨이브|왓챠|Watcha|디즈니\+|디즈니 플러스|Disney\+|쿠팡플레이|쿠팡 플레이|라프텔|YouTube|유튜브|CGV|메가박스|롯데시네마|키노라이츠|Apple TV\+?|IMDb|왓챠피디아|네이버 시리즈온|Rotten Tomatoes|JustWatch|Amazon Prime Video|극장판|한국 영화|한국영상자료원)$/i,
  game: /^(Steam|스팀|에픽게임즈 스토어|Epic Games Store|Xbox Game Pass|NVIDIA|Discord|디스코드|GeForce NOW|PlayStation|Roblox Studio)$/i,
  outing:
    /^(네이버 지도|카카오맵|Google Maps|구글 지도|대한민국 구석구석|인터파크|한국관광공사|네이버 예약|인터파크 티켓|티켓링크|멜론티켓|예스24|Instagram|인스타그램|네이버 블로그)$/i,
}
const regions = new Intl.DisplayNames(['ko'], { type: 'region', fallback: 'none' })
const abroad = new Set(['Ireland', 'Austria', 'United Arab Emirates', 'UAE', '타이완', '바티칸'])
for (const a of 'ABCDEFGHIJKLMNOPQRSTUVWXYZ')
  for (const b of 'ABCDEFGHIJKLMNOPQRSTUVWXYZ') {
    const label = regions.of(a + b)
    if (label && a + b !== 'KR' && a + b !== 'ZZ') abroad.add(label)
  }
function relevant(key, name) {
  if (key === 'trip') return abroad.has(name.replace(/ \((국가|장소)\)$/, ''))
  return !unrelated[key]?.test(name)
}

// The weighted Jaccard overlap uses the original four-week mention rates.
// Build it once per topic, before any person's preferences are known.
function questionOverlap(people) {
  const mass = new Map()
  const overlaps = new Map()
  for (const { signals } of people.values()) {
    for (const [from, left] of signals) {
      const rate = left.n / left.d
      mass.set(from, (mass.get(from) || 0) + rate)
      if (!overlaps.has(from)) overlaps.set(from, new Map())
      const neighbors = overlaps.get(from)
      for (const [to, right] of signals) {
        if (from === to) continue
        const link = neighbors.get(to) || { common: 0, weight: 0 }
        link.common++
        link.weight += Math.min(rate, right.n / right.d)
        neighbors.set(to, link)
      }
    }
  }
  for (const [from, neighbors] of overlaps)
    for (const [to, link] of neighbors) {
      link.similarity = link.weight / (mass.get(from) + mass.get(to) - link.weight)
    }
  return overlaps
}

// Only suggest a change one person can actually make. Every counted candidate
// has already cleared game capacity, exclusions, and all the other reasons.
function oneChange(topic, picks, requested, rows) {
  const changes = []
  for (const { q: from, id } of picks) {
    if (picks.filter((p) => p.q === from).length !== 1) continue
    const proposal = topic.people.get(id)
    const viable = rows.filter((e) => e.missing.length === 1 && e.missing[0] === from)
    if (!viable.length) continue
    const alternatives = []
    for (const [q, link] of topic.overlaps.get(from) || []) {
      if (requested.includes(q) || (proposal && !proposal.signals.has(q))) continue
      const found = viable.filter((e) => topic.people.get(e.id).signals.has(q))
      if (found.length)
        alternatives.push({
          q,
          common: link.common,
          similarity: link.similarity,
          total: found.length,
          examples: found.slice(0, 3).map((candidate) => candidate.name),
          exampleSlugs: found.slice(0, 3).map((candidate) => candidate.slug),
        })
    }
    alternatives.sort((a, b) => b.similarity - a.similarity || b.total - a.total || a.q.localeCompare(b.q))
    if (alternatives.length)
      changes.push({
        from,
        name: proposal?.name,
        slug: proposal?.slug,
        alternatives: alternatives.slice(0, 2),
      })
  }
  return changes
}

export function createCatalog(snapshot) {
  const catalog = {}
  for (const [key, t] of Object.entries(topics)) {
    const people = new Map()
    const questions = []
    for (const [slug, label] of Object.entries(t.questions)) {
      const q = snapshot.questions[slug]
      if (!q?.items.length) continue
      questions.push({ slug, label, text: q.text, from: q.from, category: q.category })
      for (const { id, name, slug: item, n, d, by } of q.items) {
        if (!relevant(key, name)) continue
        if (!people.has(id))
          people.set(id, {
            id,
            name,
            slug: item,
            signals: new Map(),
            game: key === 'game' ? gameInfo(item) : null,
            search: searchForms(name, item),
          })
        people.get(id).signals.set(slug, { n, d, by })
      }
    }
    const byQuestion = new Map(questions.map((q) => [q.slug, []]))
    for (const e of people.values()) {
      for (const slug of e.signals.keys()) byQuestion.get(slug).push(e)
    }
    const samples = t.samples
      .map((q, i) => {
        const candidate = [...people.values()].find((e) => e.name === t.examples[i] && e.signals.has(q))
        return { q, id: candidate?.id || null, name: candidate?.name }
      })
      .filter((p) => questions.some((q) => q.slug === p.q))
    catalog[key] = {
      key,
      week: snapshot.week,
      questions,
      people,
      byQuestion,
      overlaps: questionOverlap(people),
      samples,
      name: t.name,
      title: t.title,
      unit: t.unit,
    }
  }
  return catalog
}

const normalize = (s) =>
  s
    .normalize('NFKC')
    .toLowerCase()
    .replace(/[\s\p{P}\p{S}]+/gu, '')
const initial = (s) =>
  s.replace(
    /[가-힣]/g,
    (c) => 'ㄱㄲㄴㄷㄸㄹㅁㅂㅃㅅㅆㅇㅈㅉㅊㅋㅌㅍㅎ'[Math.floor((c.charCodeAt(0) - 0xac00) / 588)]
  )
function searchForms(name, slug) {
  return [name, slug, aliases[slug] || '', initial(name)].filter(Boolean).map(normalize)
}
export function listPicks(topic, search = '') {
  const needle = normalize(search)
  if (search && !needle) return []
  const rows = []
  for (const e of topic.people.values()) {
    const match = needle
      ? Math.min(
          ...e.search.map((v) => (v === needle ? 0 : v.startsWith(needle) ? 1 : v.includes(needle) ? 2 : 3))
        )
      : 0
    if (match === 3) continue
    const reasons = [...e.signals].sort((a, b) => b[1].n - a[1].n).map(([q]) => q)
    rows.push({
      id: e.id,
      name: e.name,
      slug: e.slug,
      reasons,
      strength: e.signals.get(reasons[0]).n,
      match,
    })
  }
  return rows
    .sort(
      (a, b) =>
        a.match - b.match ||
        b.strength - a.strength ||
        b.reasons.length - a.reasons.length ||
        a.name.localeCompare(b.name, 'ko')
    )
    .slice(0, search ? 14 : 8)
    .map(({ match, ...item }) => item)
}
const aliases = {
  'stardew-valley-2': '스타듀밸리',
  'terraria-2': '테라리아',
  '잇-테이크-투': 'It Takes Two',
  'overcooked-2': '오버쿡드2',
  '포털-2': 'portal2',
  '리썰-컴퍼니': 'lethalcompany',
  마인크래프트: 'minecraft',
  'path-of-exile-2': '패스 오브 엑자일 2',
  배틀그라운드: '배그 pubg',
  '파이널-판타지-14': '파판14 ff14 ffxiv',
  '월드-오브-워크래프트': '와우 wow',
  로스트아크: '로아 lostark',
  '리그-오브-레전드': '롤 lol',
  'valorant-2': '발로란트',
  'vampire-survivors-2': '뱀파이어 서바이버즈 뱀서',
  'baldur-s-gate-3-2': '발더스 게이트 3',
  'helldivers-2-2': '헬다이버즈 2',
}

export function topicView(topic, ids = []) {
  const { key, name, title, unit, week, questions, samples } = topic
  return {
    key,
    name,
    title,
    unit,
    week,
    questions,
    samples,
    picks: [...new Set(ids.slice(0, 6))]
      .map((id) => topic.people.get(id))
      .filter(Boolean)
      .map((e) => ({ id: e.id, name: e.name, slug: e.slug, reasons: [...e.signals.keys()] })),
  }
}

export function validatePick(topic, pick) {
  return !!(
    pick &&
    topic.questions.some((q) => q.slug === pick.q) &&
    (pick.id == null || topic.people.get(pick.id)?.signals.has(pick.q))
  )
}

// A shared proposal may have been found after vetoes. Check the actual pair
// against the measurement, without recreating (or disclosing) anyone's vetoes.
export function measuredPair(t, qs, size, slugs, { changed = false } = {}) {
  if (
    !Array.isArray(slugs) ||
    slugs.length !== 2 ||
    slugs[0] === slugs[1] ||
    !slugs.every((s) => typeof s === 'string' && s.length)
  )
    return null
  const dates = []
  for (const slug of slugs) {
    const row = [...t.people.values()].find((e) => e.slug === slug)
    if (!row || (t.key === 'game' && !(row.game?.max >= size))) return null
    const evidence = qs
      .filter((q) => row.signals.has(q))
      .map((q) => {
        const { n, d } = row.signals.get(q)
        return { q, n, d }
      })
    if (!evidence.length || (!changed && evidence.length === qs.length)) return null
    dates.push({ name: row.name, slug, evidence, ...(row.game ? { game: row.game } : {}) })
  }
  const has = (date, q) => date.evidence.some((s) => s.q === q)
  if (qs.some((q) => !dates.some((d) => has(d, q)))) return null
  return { both: qs.filter((q) => dates.every((d) => has(d, q))), dates }
}

// Leximin: compare the weakest question first, then the next weakest.
// Duplicate requests never outweigh a different person's missing evidence.
function compare(a, b) {
  if (a.missing.length !== b.missing.length) return a.missing.length - b.missing.length
  for (let i = 0; i < a.score.length; i++) if (a.score[i] !== b.score[i]) return b.score[i] - a.score[i]
  return b.models - a.models || a.name.localeCompare(b.name, 'ko')
}
function quality(evidence) {
  const score = evidence.map((v) => v.n / v.d).sort((a, b) => a - b)
  const models = new Set(evidence[0].by.map((m) => m[0]))
  for (const s of evidence.slice(1))
    for (const m of models) if (!s.by.some((b) => b[0] === m)) models.delete(m)
  return { score, models: models.size }
}

// When no single choice covers everyone, try two outings with the same group.
// Keep one winner per exact set of reasons. At six reasons that is at most 62
// groups, even if the underlying API returns thousands of candidates.
function twoDates(rows, requested) {
  const groups = new Map()
  for (const row of rows) {
    const mask = row.evidence.reduce((m, s) => m | (1 << requested.indexOf(s.q)), 0)
    if (!groups.has(mask)) groups.set(mask, row)
  }
  const full = (1 << requested.length) - 1
  const pairs = []
  for (const [a, left] of groups) {
    for (const [b, right] of groups) {
      if (a >= b || (a | b) !== full) continue
      const both = requested.filter((q, i) => a & b & (1 << i))
      const scores = [...left.score, ...right.score].sort((x, y) => x - y)
      pairs.push({ left, right, both, scores })
    }
  }
  pairs.sort((a, b) => {
    if (a.both.length !== b.both.length) return b.both.length - a.both.length
    for (let i = 0; i < a.scores.length; i++) {
      if (a.scores[i] !== b.scores[i]) return b.scores[i] - a.scores[i]
    }
    return compare(a.left, b.left) || compare(a.right, b.right)
  })
  const item = ({ name, slug, evidence, game }) => ({
    name,
    slug,
    evidence: evidence.map(({ q, n, d }) => ({ q, n, d })),
    ...(game ? { game } : {}),
  })
  const offered = new Set()
  const best = pairs.filter(({ both }, i) => {
    const keep = !i || both.some((q) => !offered.has(q))
    for (const q of both) offered.add(q)
    return keep
  })
  return best.map(({ left, right, both }) => {
    const dates = [left, right].sort(compare).map(item)
    // Three different questions and no triple intersection: each two-hit film
    // belongs to exactly one pair of questions. Keep each list once per side.
    if (requested.length === 3 && both.length === 1 && dates.every((d) => d.evidence.length === 2)) {
      const choices = dates.map((d) =>
        rows
          .filter(
            (row) => row.evidence.length === 2 && d.evidence.every((s, i) => s.q === row.evidence[i].q)
          )
          .map(item)
      )
      return { both, dates, choices }
    }
    return { both, dates }
  })
}

// Re-rank with the same party, vetoes and capacities. Only this one question changes.
function impact(rows, q) {
  let best,
    extra = 0,
    example
  for (const row of rows) {
    if (row.missing.length > 1 || (row.missing.length && row.missing[0] !== q)) continue
    if (row.missing.length) {
      extra++
      example ??= row.name
    }
    const rest = row.evidence.filter((e) => e.q !== q)
    if (!rest.length) continue
    const option = { ...row, missing: [], ...quality(rest) }
    if (!best || compare(option, best) < 0) best = option
  }
  const alternative =
    best && best.id !== rows[0].id
      ? {
          id: best.id,
          name: best.name,
          slug: best.slug,
          mentions: best.evidence.find((s) => s.q === q)?.n || 0,
        }
      : undefined
  return { q, extra, example, alternative }
}

export function rank(topic, picks, exclude = [], { limit = 5, include = [] } = {}) {
  const ignored = new Set(exclude)
  const requested = [...new Set(picks.map((p) => p.q))].sort()
  const named = new Set(picks.map((p) => p.id).filter(Boolean))
  const tooSmall = []
  let unknown = 0
  const rows = []
  const pool = new Set(requested.flatMap((q) => topic.byQuestion.get(q) || []))
  for (const entity of pool) {
    const { id, slug, name, signals, game } = entity
    if (ignored.has(id)) continue
    const support = requested.map((q) => [q, signals.get(q)]).filter(([, s]) => s)
    if (!support.length) continue
    if (topic.key === 'game') {
      if (!game) {
        unknown++
        continue
      }
      if (game.max < picks.length) {
        tooSmall.push({
          name,
          max: game.max,
          source: game.source,
          slug,
          weight: named.has(id) ? 100 : Math.max(...support.map(([, s]) => s.n)),
        })
        continue
      }
    }
    const missing = requested.filter((q) => !signals.has(q))
    const evidence = support.map(([q, v]) => ({ q, ...v }))
    rows.push({
      id,
      slug,
      name,
      game,
      missing,
      evidence,
      ...quality(evidence),
      proposed: named.has(id),
    })
  }
  rows.sort(compare)
  const count = rows.filter((c) => !c.missing.length).length
  const closest = count || rows.filter((c) => c.missing.length === rows[0]?.missing.length).length
  // Votes beyond the visible page must surface for every member without removing other candidates.
  const pins = new Set(include)
  const top = []
  for (let i = 0; i < closest; i++) {
    if (i < limit || pins.has(rows[i].id)) top.push({ ...rows[i], position: i + 1 })
  }
  const comparisons = [...named].map((id) => {
    const { name, slug, signals, game } = topic.people.get(id)
    const missing = requested.filter((q) => !signals.has(q))
    return {
      id,
      name,
      slug,
      missing,
      game,
      excluded: ignored.has(id),
      unknown: topic.key === 'game' && !game,
      tooSmall: !!game && game.max < picks.length,
    }
  })
  // Group the closest candidates by the reasons without evidence.
  const options = []
  if (!count && rows.length) {
    const missing = rows[0].missing.length
    for (const row of rows) {
      if (row.missing.length !== missing) break
      const known = options.find((o) => o.change.join() === row.missing.join())
      if (known) {
        known.total++
        continue
      }
      options.push({
        change: row.missing,
        total: 1,
        name: row.name,
        id: row.id,
        slug: row.slug,
      })
    }
  }
  const changedBy = requested.length > 1 ? requested.map((q) => impact(rows, q)) : []
  return {
    top,
    count,
    closest,
    visible: Math.min(limit, closest),
    changedBy,
    comparisons,
    plans: !count && requested.length > 1 ? twoDates(rows, requested) : [],
    changes: !count && rows[0]?.missing.length === 1 ? oneChange(topic, picks, requested, rows) : [],
    options: options.slice(0, 3),
    unknown,
    tooSmall: tooSmall
      .sort((a, b) => b.weight - a.weight)
      .slice(0, 3)
      .map(({ weight, ...game }) => game),
  }
}
