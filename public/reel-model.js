import { cut } from './reel-engine.js'
import { programme } from './reel-programme.js'

const day = 86400000

// At 8 pm on Friday in Korea the next programme starts the following week.
// Calculate in UTC over a shifted wall clock so the browser's zone is immaterial.
export function firstFriday(now = Date.now()) {
  const date = new Date(now + 9 * 3600000)
  const delta = (5 - date.getUTCDay() + 7) % 7
  date.setUTCDate(date.getUTCDate() + (delta || (date.getUTCHours() >= 20 ? 7 : 0)))
  return date.toISOString().slice(0, 10)
}

export function dateAt(start, index) {
  return new Date(Date.parse(start) + index * 7 * day).toISOString().slice(0, 10)
}

export function available(issue, slug) {
  return typeof slug === 'string' && Object.hasOwn(issue.films, slug) && issue.films[slug].eligible
}

// 'assumed' is discarded after each simulation. No preview is a watch event.
// Each Friday must consume at least one new film. Removing an answer must not
// change the original counts, dates or order used to break ties.
export function screenings(issue, seeds, omit = null) {
  const assumed = new Set(seeds)
  const list = []
  for (let i = 0; i < issue.rows.length; i++) {
    const pick = cut(issue, assumed).single.find((row) => row.id !== omit)
    if (!pick) break
    const slug = pick.left[0]
    list.push({ slug, ...pick })
    assumed.add(slug)
  }
  return list
}

export function festival(issue, seeds, first) {
  const steps = screenings(issue, seeds)
  if (!steps.length) {
    const alternatives = starts(issue, seeds)
    const selection = first && alternatives.find((option) => option.slug === first)
    if (!selection) return { steps, alternatives }
    // A viewer may make the opening selection. Keep it in the calendar and
    // out of the observed history. It has no claim to being a sole remainder.
    const chosen = { ...selection.row, id: -1, slug: first, manual: true }
    const rest = calculate(issue, [...seeds, first], selection.rest)
    const hinge = rest.hinge && { ...rest.hinge, rest: [chosen, ...rest.hinge.rest] }
    return { steps: [chosen, ...rest.steps], hinge, first }
  }
  return calculate(issue, seeds, steps)
}

function calculate(issue, seeds, steps) {
  if (!steps.length) return { steps, hinge: null }
  // Recompute from the beginning for each omission, not just from the first
  // changed Friday. A different answer can bring the very same film back.
  const trials = issue.rows.map((row) => ({ row, rest: screenings(issue, seeds, row.id) }))
  const least = Math.min(...trials.map((trial) => trial.rest.length))
  if (least === steps.length) return { steps, hinge: null }
  const critical = trials.filter((trial) => trial.rest.length === least)
  const { row, rest } = critical[0]
  return { steps, hinge: { ...row, rest, tied: critical.length } }
}

// Only offer a film that was actually mentioned alongside a chosen film.
// Give priority to an answer that would itself narrow down to one title.
// With larger lists, prefer a longer run and the closest measured answer.
function starts(issue, seeds) {
  const options = new Map()
  const { cuts } = cut(issue, new Set(seeds))
  const related = cuts.filter((row) => row.hit.length && row.left.length > 1)
    .sort((a, b) => a.left.length - b.left.length || b.hit.length - a.hit.length ||
      b.week.localeCompare(a.week) || a.id - b.id)
  for (const row of related) {
    for (const slug of row.left) {
      if (options.has(slug) || !available(issue, slug)) continue
      const rest = screenings(issue, [...seeds, slug])
      const pair = row.eligible && row.left.length === 2
      options.set(slug, { slug, row, rest, pair })
    }
  }
  return [...options.values()].sort((a, b) => Number(b.pair) - Number(a.pair) ||
    b.rest.length - a.rest.length || a.row.left.length - b.row.left.length ||
    issue.films[b.slug].count - issue.films[a.slug].count).slice(0, 2)
}

// Highlight a genuine contrast within one director's work. Including a title
// that shares only a name would create an invalid comparison, so use reviewed
// film editions and compute each run anew when the measurement window changes.
export function openingPair(issue) {
  if (issue.path !== '/') return
  const options = Object.keys(issue.films).filter((slug) => available(issue, slug))
    .map((slug) => ({ slug, director: programme[slug].director,
      count: screenings(issue, [slug]).length, mentions: issue.films[slug].count }))
  const pairs = options.flatMap((a) => options
    .filter((b) => a.director === b.director && b.count > a.count && !a.director.includes(','))
    .map((b) => ({ a, b, gap: b.count - a.count })))
  return pairs.sort((x, y) => y.gap - x.gap || y.a.mentions + y.b.mentions - x.a.mentions - x.b.mentions)[0]
}

export function ticketCode(issue, keys, start, first) {
  const params = new URLSearchParams({ fri: start, titles: keys.join(',') })
  if (first) params.set('open', first)
  return issue.path + '?week=' + issue.week + '#' + params
}

// QR codes are printed on the ticket itself. Encode only the titles printed
// by name, using the complete, sorted keys in the archived measurement.
// The normal share URL remains human-readable.
export function printedTicket(issue, seeds, start, first) {
  if (first || !seeds.length || seeds.length > 3) return
  const keys = Object.keys(issue.films).sort()
  const codes = seeds.map((key) => keys.indexOf(key).toString(36))
  if (!codes.every((code) => /^[a-z0-9]{1,2}$/.test(code))) return
  return issue.path + '?week=' + issue.week + '#fri=' + start + '&k=' + codes.join('.')
}

function printedTitles(issue, params) {
  const codes = params.get('k')
  if (!/^[a-z0-9]{1,2}(?:\.[a-z0-9]{1,2}){0,2}$/.test(codes) || params.has('titles') || params.has('open')) return
  const keys = Object.keys(issue.films).sort()
  return codes.split('.').map((code) => keys[Number.parseInt(code, 36)])
}

export function readTicket(issue, hash) {
  if (!hash.startsWith('#fri=') || hash.length > 5200) return
  const params = new URLSearchParams(hash.slice(1))
  const start = params.get('fri')
  const seeds = params.has('k') ? printedTitles(issue, params) : params.get('titles')?.split(',')
  if (!start || !/^20\d\d-\d\d-\d\d$/.test(start) ||
    new Date(start).getUTCDay() !== 5 || dateAt(start, 0) !== start ||
    !seeds?.length || seeds.length > Object.keys(issue.films).length ||
    new Set(seeds).size !== seeds.length || !seeds.every((key) => available(issue, key))) return
  const first = params.get('open') || undefined
  if (first && (!available(issue, first) || !festival(issue, seeds, first).first)) return
  return { seeds, start, first }
}
