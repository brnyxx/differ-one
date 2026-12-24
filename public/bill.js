// A vote describes both stops and their order. Only slugs cross the trust boundary.
// The server reconstructs every name and measurement from the room's own week.
export const orderId = (slugs) => 'pair/' + slugs.map(encodeURIComponent).join('/')
export function matchOrder(plans, slugs) {
  if (
    !Array.isArray(slugs) ||
    slugs.length !== 2 ||
    slugs[0] === slugs[1] ||
    !slugs.every((s) => typeof s === 'string' && s.length)
  )
    return null
  for (const plan of plans) {
    const [left, right] = plan.choices || plan.dates.map((d) => [d])
    for (const [a, b] of [
      [left, right],
      [right, left],
    ]) {
      const first = a.find((d) => d.slug === slugs[0])
      const second = b.find((d) => d.slug === slugs[1])
      if (first && second) return { both: plan.both, dates: [first, second] }
    }
  }
  return null
}
export function countPairs(plans, skipped = []) {
  return plans.reduce(
    (sum, p) =>
      sum +
      (p.choices
        ? p.choices.reduce((n, group) => n * group.filter((d) => !skipped.includes(d.slug)).length, 1)
        : 0),
    0
  )
}

export function selectBill(bill, selection = {}) {
  const { plans } = bill
  const allowed = plans.flatMap((p) => p.choices?.flat().map((d) => d.slug) || [])
  const skipped = [...new Set((selection.skipped || []).filter((s) => allowed.includes(s)))]
  const pin = !bill.fixed && selection.pin
  const selected = pin ? plans.find((p) => matchOrder([p], pin)) : null
  const defaultKeep = bill.topic.questions.find((q) => plans.some((p) => p.both.includes(q.slug)))?.slug
  const keep =
    selected?.both[0] || (plans.some((p) => p.both.includes(selection.keep)) ? selection.keep : defaultKeep)
  const plan = selected || plans.find((p) => p.both.includes(keep)) || plans[0]
  const reversed = !!selection.reversed && !bill.fixed
  const dates = selected
    ? matchOrder([selected], pin).dates
    : plan.choices
      ? plan.choices.map((group) => group.find((d) => !skipped.includes(d.slug)))
      : plan.dates.slice()
  if (reversed) dates.reverse()
  return {
    bill,
    keep,
    dates: dates.every(Boolean) ? dates : [],
    reversed,
    skipped,
    ...(selected ? { pin } : {}),
    remaining: countPairs([plan], skipped),
    total: countPairs(plans, skipped),
  }
}

export function selectionFrom(params) {
  return {
    keep: params.get('keep'),
    reversed: params.get('reverse') === '1',
    skipped: params.getAll('seen'),
  }
}
export function setSelection(url, { keep, reversed, skipped }) {
  for (const key of ['keep', 'reverse', 'seen']) url.searchParams.delete(key)
  if (keep) url.searchParams.set('keep', keep)
  if (reversed) url.searchParams.set('reverse', '1')
  for (const slug of skipped) url.searchParams.append('seen', slug)
  return url
}

export function sameProgram(a, b) {
  return (
    a.key === b.key &&
    a.week === b.week &&
    a.size === b.size &&
    JSON.stringify(a.questions?.slice().sort()) === JSON.stringify(b.questions?.slice().sort()) &&
    a.dates.every((d) => b.dates.some((other) => other.slug === d.slug))
  )
}

// Highest joint mention count across two of the selected questions.
// The third question is necessarily missing in a three-way gap.
export function strongestMiss(qs, plans) {
  if (qs.length !== 3) return
  const choices = plans.flatMap((p) => p.choices?.flat() || p.dates)
  let best
  for (const row of choices) {
    if (row.evidence.length !== 2) continue
    const add = (field) => row.evidence.reduce((n, e) => n + e[field], 0)
    const n = add('n'),
      d = add('d')
    const missing = qs.find((q) => !row.evidence.some((e) => e.q === q))
    if (missing && (!best || n > best.n)) best = { name: row.name, slug: row.slug, n, d, missing }
  }
  return best
}

export function planPath(p) {
  const params = new URLSearchParams({ week: p.week, size: p.size })
  if (p.step) params.set('step', p.step)
  for (const q of p.questions) params.append('q', q)
  for (const d of p.dates) params.append('pick', d.slug)
  if (p.questions.length > p.size) params.set('group', 'resized')
  if (p.receipt) params.set('receipt', p.receipt)
  else if (p.decided) params.set('chosen', '1')
  if (p.schedule) {
    const { start, nextStart, minutes } = p.schedule
    params.set('at', [start ?? 0, nextStart, minutes].join('.'))
  }
  return '/plan/' + p.key + '?' + params
}
