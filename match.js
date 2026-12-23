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
        })
    }
    alternatives.sort((a, b) => b.similarity - a.similarity || b.total - a.total || a.q.localeCompare(b.q))
    if (alternatives.length)
      changes.push({ from, name: proposal?.name, alternatives: alternatives.slice(0, 2) })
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
          })
        people.get(id).signals.set(slug, { n, d, by })
      }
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
      overlaps: questionOverlap(people),
      samples,
      name: t.name,
      title: t.title,
      unit: t.unit,
    }
  }
  return catalog
}

export function listPicks(topic, search = '') {
  const norm = (s) =>
    s
      .normalize('NFKC')
      .toLowerCase()
      .replace(/[\s._\-!()]+/g, '')
  const needle = norm(search)
  const rows = []
  for (const e of topic.people.values()) {
    if (needle && !norm(e.name + e.slug + (aliases[e.slug] || '')).includes(needle)) continue
    const reasons = [...e.signals].sort((a, b) => b[1].n - a[1].n).map(([q]) => q)
    rows.push({ id: e.id, name: e.name, slug: e.slug, reasons, strength: e.signals.get(reasons[0]).n })
  }
  return rows
    .sort((a, b) => b.strength - a.strength || b.reasons.length - a.reasons.length)
    .slice(0, search ? 14 : 8)
}
const aliases = {
  'stardew-valley-2': '스타듀밸리',
  'terraria-2': '테라리아',
  '잇-테이크-투': 'It Takes Two',
  'overcooked-2': '오버쿡드2',
  '포털-2': 'portal2',
  '리썰-컴퍼니': 'lethalcompany',
  마인크래프트: 'minecraft',
}

export function validatePick(topic, pick) {
  return !!(
    pick &&
    topic.questions.some((q) => q.slug === pick.q) &&
    (pick.id == null || topic.people.get(pick.id)?.signals.has(pick.q))
  )
}

// Leximin: compare the weakest question first, then the next weakest.
// Duplicate requests never outweigh a different person's missing evidence.
export function rank(topic, picks, exclude = []) {
  const ignored = new Set(exclude)
  const requested = [...new Set(picks.map((p) => p.q))].sort()
  const named = new Set(picks.map((p) => p.id).filter(Boolean))
  const tooSmall = []
  let unknown = 0
  const rows = []
  for (const entity of topic.people.values()) {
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
    const score = support.map(([, v]) => v.n / v.d).sort((a, b) => a - b)
    const evidence = support.map(([q, v]) => ({ q, ...v }))
    const supportingModels = new Set(evidence[0].by.map((m) => m[0]))
    for (const s of evidence)
      for (const m of supportingModels) if (!s.by.some((b) => b[0] === m)) supportingModels.delete(m)
    rows.push({
      id,
      slug,
      name,
      game,
      score,
      missing,
      evidence,
      models: supportingModels.size,
      proposed: named.has(id),
    })
  }
  rows.sort((a, b) => {
    if (a.missing.length !== b.missing.length) return a.missing.length - b.missing.length
    for (let i = 0; i < a.score.length; i++) if (a.score[i] !== b.score[i]) return b.score[i] - a.score[i]
    return b.models - a.models || a.name.localeCompare(b.name, 'ko')
  })
  const count = rows.filter((c) => !c.missing.length).length
  const closest = count || rows.filter((c) => c.missing.length === rows[0]?.missing.length).length
  const top = rows.slice(0, Math.min(5, closest))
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
  const changedBy = requested.map((q) => {
    const without = rows.filter((c) => c.missing.length === 1 && c.missing[0] === q)
    return { q, extra: without.length, example: without[0]?.name }
  })
  return {
    top,
    count,
    closest,
    changedBy,
    comparisons,
    changes: !count && rows[0]?.missing.length === 1 ? oneChange(topic, picks, requested, rows) : [],
    options: options.slice(0, 3),
    unknown,
    tooSmall: tooSmall.sort((a, b) => b.weight - a.weight).slice(0, 3),
  }
}
