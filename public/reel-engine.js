// Subtract a viewer's choices from each measured response separately.
// Keep a whole response or skip it. Never combine films from different weeks.
export function cut(issue, seen) {
  const { rows, films } = issue
  const cuts = rows.map((row) => {
    const left = row.titles.filter((slug) => !seen.has(slug))
    const hit = row.titles.filter((slug) => seen.has(slug))
    const eligible = hit.length > 0 && left.length > 0 && left.every((slug) => films[slug].eligible)
    return { ...row, hit, left, eligible }
  })
  const usable = cuts.filter((row) => row.eligible)
  const single = usable.filter((row) => row.left.length === 1)
  const recent = (a, b) => b.week.localeCompare(a.week) || a.id - b.id
  const overlap = (a, b) => b.hit.length - a.hit.length
  single.sort((a, b) => overlap(a, b) || films[a.left[0]].count - films[b.left[0]].count || recent(a, b))
  const first = cuts[issue.start]
  const fewest = usable.sort((a, b) => a.left.length - b.left.length || overlap(a, b) || recent(a, b))[0]
  const pick = single[0] || (first.left.length ? first : fewest)
  return { cuts, single, pick }
}

export function evidence(issue, seen) {
  const result = cut(issue, seen)
  const { pick, cuts } = result
  if (!pick) return result
  const together = cuts.filter((row) => pick.hit.every((slug) => row.titles.includes(slug)))
  const oneMore = together.filter((row) => row.titles.length === pick.hit.length + 1)
  const previous = cuts.find((row) => row.ai === pick.ai && row.left.length === 0 &&
    row.titles.length === pick.hit.length && pick.hit.every((slug) => row.titles.includes(slug)))
  const common = Object.keys(issue.films)
    .filter((slug) => issue.films[slug].eligible && !seen.has(slug))
    .sort((a, b) => issue.films[b].count - issue.films[a].count)[0]
  return { ...result, together, oneMore, previous, common }
}

// Only offer a counterfactual if one reversible edit really changes the film.
// It is a preview, never a change to the viewer's saved history.
export function switchCut(issue, seen) {
  const current = cut(issue, seen).single[0]
  if (!current) return
  const start = issue.rows[issue.start]
  for (const slug of start.titles.slice().reverse()) {
    const alternate = new Set(seen)
    if (seen.has(slug)) alternate.delete(slug)
    else alternate.add(slug)
    const next = cut(issue, alternate).single[0]
    if (!next || next.left[0] === current.left[0] || next.left[0] === slug) continue
    return { slug, alternate, next, removing: seen.has(slug) }
  }
}
