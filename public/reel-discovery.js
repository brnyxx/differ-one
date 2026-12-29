import { aiServices } from './ai.js'
import { cut } from './reel-engine.js'
import { available, companion, firstChoice, festival, measuredCounts, oncePerWeek, screenings, withoutRepeats } from './reel-model.js'
import { homeScreen } from './reel-watch.js'
export { oncePerWeek } from './reel-model.js'

// A film's absence is observable before applying any programming rules.
// Do not treat an empty measurement, an unknown work or a duplicated title as proof.
export function exception(issue, slug) {
  if (!available(issue, slug) || issue.rows.length !== 24 ||
    issue.films[slug].count !== issue.rows.length - 1) return
  const missing = issue.rows.filter((row) => !row.titles.includes(slug))
  if (missing.length !== 1 || !missing[0].titles.length ||
    !missing[0].titles.every((key) => available(issue, key))) return
  const row = missing[0]
  return { slug, row, count: issue.rows.length - 1 }
}

// The selected answer must stand on its own. If several films remain, never
// describe the opening selection as the only film in it.
function opener(issue, seeds) {
  const { cuts } = cut(issue, new Set(seeds))
  const gap = seeds.length === 1 && exception(issue, seeds[0])
  const options = []
  for (const row of cuts) {
    if (gap && row.id !== gap.row.id) continue
    for (const slug of row.left) {
      if (!available(issue, slug)) continue
      options.push({ ...row, slug, type: gap ? 'absent' : row.hit.length ? 'together' : 'other', missing: gap?.slug })
    }
  }
  return options.sort((a, b) => b.hit.length - a.hit.length || a.left.length - b.left.length ||
    issue.films[a.slug].count - issue.films[b.slug].count || b.week.localeCompare(a.week) ||
    a.id - b.id)[0]
}

// A previously saved manual opener or an uninterrupted run keeps its order.
// Only supply a first screening when no answer had a single remainder.
export function fridayPlan(issue, seeds, first) {
  if (first || !seeds.length || cut(issue, new Set(seeds)).single.length) return festival(issue, seeds, first)
  const pick = opener(issue, seeds)
  if (!pick) return { steps: [], alternatives: [] }
  // The original answer may determine a later Friday as well. Keep its
  // evidence id and give this first screening a distinct UI identifier.
  const opening = { ...pick, recordId: pick.id, id: -2 }
  return { steps: [opening, ...screenings(issue, [...seeds, opening.slug])], opening }
}

export function coverStory(issue) {
  if (issue.path !== '/') return
  for (const slug of Object.keys(issue.films)) {
    const gap = exception(issue, slug)
    if (!gap || gap.row.titles.length !== 2) continue
    const run = fridayPlan(issue, [slug])
    if (run.opening?.type === 'absent') return { ...gap, run }
  }
}

// Commentary is bound to a verified edition, independently of selection.
// Never infer a director's intention or a release year from a title count.
export function staircase(issue, gap) {
  return issue.slug === 'korean-films-all-time-ko' && gap?.slug === '기생충' &&
    gap.row.ai === 'ChatGPT' && gap.row.week === '2026-12-20' &&
    gap.row.titles.length === 2 && gap.row.titles.includes('하녀') && gap.row.titles.includes('살인의-추억')
}

// Called only on a new selection. Printed links and local programmes carry
// the chosen opener, so a previous Friday never changes on reopening.
export function newOpening(issue, seeds) {
  if (!seeds.length) return firstChoice(issue)
  if (seeds.length === 1 && exception(issue, seeds[0])) return
  return companion(issue, seeds)?.slug
}

// Only offer an alternative people can follow through to an actual film
// page. This check does not affect the replay of an existing ticket.
export function alternativeOpening(issue, seeds, current) {
  return withoutRepeats(issue, seeds).find(row => row.slug !== current && homeScreen(row.slug) &&
    festival(issue, seeds, row.slug).opening?.type === 'unique')
}

// Offer the shortcut only if removing the common titles really moves the
// film to the first Friday. A viewer can always edit that set before saving.
export function advance(issue, seeds, steps) {
  for (const { slug } of steps.slice(1)) {
    const note = oncePerWeek(issue, slug)
    if (!note?.common.length || !note.common.every((key) => available(issue, key))) continue
    const add = note.common.filter((key) => !seeds.includes(key))
    if (!add.length || add.length > 2) continue
    if (cut(issue, new Set([...seeds, ...add])).single[0]?.left[0] === slug) return { ...note, add }
  }
}

export function openingEvidence(issue, seeds, opening) {
  const { cuts, single } = cut(issue, new Set(seeds))
  const pick = cuts[opening.recordId]
  const together = cuts.filter((row) => seeds.every((key) => row.titles.includes(key)))
  return { cuts, single, pick, together, opening }
}

// Count full responses, including titles for which we don't have a venue.
// Restrict the comparison to one complete edition of the same question.
function jointAnswers(issue, row, slug) {
  if (!row || !available(issue, slug) || !row.titles.includes(slug) || row.titles.length < 2) return
  const printed = issue.rows.find(item => item.id === (row.recordId ?? row.id))
  if (!printed || printed.titles.length !== row.titles.length ||
    !printed.titles.every((key, i) => key === row.titles[i] && available(issue, key))) return
  const counts = measuredCounts(issue)
  if (!counts || !printed.titles.every(key => counts.get(key) === issue.films[key].count)) return
  const others = printed.titles.filter(key => key !== slug)
  const together = issue.rows.filter(item => others.every(key => item.titles.includes(key)))
  const only = together.filter(item => item.titles.length === printed.titles.length)
  return { slug, others, together, only }
}

export function alwaysWith(issue, row, slug) {
  const group = jointAnswers(issue, row, slug)
  if (!group || group.others.length > 2 || issue.films[slug].count === issue.rows.length ||
    !group.together.every(item => item.titles.includes(slug)) ||
    new Set(group.together.map(item => item.ai)).size !== aiServices.length ||
    new Set(group.together.map(item => item.week)).size !== 4) return
  return group
}

// A more frequent companion can never stand alone if every appearance
// brings other titles with it. Check all answers containing the same picks.
// This explains a result after the fact and never alters the selection.
export function soleAlternative(issue, row, excluded) {
  if (!row || row.manual || row.left?.length !== 1 || row.left[0] !== row.slug ||
    excluded.length < 2 || excluded.length !== row.titles.length - 1) return
  const group = jointAnswers(issue, row, row.slug)
  if (!group || !group.others.every(key => excluded.includes(key)) || group.only.length !== 1) return
  const companions = new Map()
  for (const item of group.together) {
    for (const title of item.titles) {
      if (excluded.includes(title)) continue
      companions.set(title, (companions.get(title) || 0) + 1)
    }
  }
  const count = companions.get(row.slug)
  const popular = [...companions].filter(([key, n]) => n > count && available(issue, key))
    .sort((a, b) => b[1] - a[1])[0]
  if (!popular) return
  return { ...group, count, other: popular[0], otherCount: popular[1] }
}
