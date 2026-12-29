import { aiServices } from './ai.js'
import { cut, evidence } from './reel-engine.js'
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

// Distinguish "four mentions" from a film that appeared exactly once *each*
// week. Intersect whole answers, never just the films we have illustrated.
export function oncePerWeek(issue, slug) {
  if (!available(issue, slug) || issue.films[slug].count !== 4 || issue.rows.length !== 24) return
  const rows = issue.rows.filter((row) => row.titles.includes(slug))
  if (rows.length !== 4 || new Set(rows.map((row) => row.week)).size !== 4) return
  const common = rows[0].titles.filter((key) => key !== slug && rows.every((row) => row.titles.includes(key)))
  return { slug, rows, common }
}

// An opening trio is the front of a real four-title answer. Check the
// game's actual tie-breaks before suggesting that a fourth film is hidden.
export function openingTrio(issue) {
  const counts = key => issue.films[key].count
  const popular = (a, b) => counts(b) - counts(a)
  const eligible = Object.keys(issue.films).filter(key => available(issue, key)).sort(popular)
  const options = []
  for (const row of issue.rows) {
    if (row.titles.length !== 4 || !row.titles.every(key => available(issue, key))) continue
    const ordered = row.titles.slice().sort(popular)
    const fourth = ordered.pop()
    if (counts(fourth) >= counts(ordered[2])) continue
    const data = evidence(issue, new Set(ordered))
    if (data.single[0]?.id !== row.id) continue
    const note = oncePerWeek(issue, fourth)
    options.push({ keys: ordered, row, fourth, weekly: !!note && ordered.every(key => note.common.includes(key)),
      joint: data.together.length, exact: data.oneMore.length, weight: ordered.reduce((n, k) => n + counts(k), 0) })
  }
  options.sort((a, b) => Number(b.weekly) - Number(a.weekly) || b.joint - a.joint || b.weight - a.weight)
  return { total: eligible.length, ...(options[0] || { keys: eligible.slice(0, 3) }) }
}

// For a partial trio, leave the other choices untouched. A valid companion
// appears with the whole trio in each of four independent weekly lists.
// Never replace a natural single remainder or alter an existing seed-only URL.
export function companion(issue, seeds) {
  if (!seeds.length || seeds.length > 2 || cut(issue, new Set(seeds)).single.length) return
  const front = openingTrio(issue)
  if (!front.weekly || front.exact !== 1 || front.joint < 2 || !seeds.every(key => front.keys.includes(key))) return
  const record = front.row
  return { ...record, recordId: record.id, id: -2, type: 'companion', slug: front.fourth,
    hit: record.titles.filter(key => seeds.includes(key)), left: record.titles.filter(key => !seeds.includes(key)) }
}

// Four weeks of complete, distinct answers are required for a claim about
// absence or repetition. A missing answer never counts as a negative.
export function measuredCounts(issue) {
  if (issue.rows.length !== 24 || new Set(issue.rows.map(row => row.id)).size !== 24) return
  const weeks = new Map()
  const counts = new Map()
  for (const item of issue.rows) {
    const sources = weeks.get(item.week) || new Set()
    if (!item.titles.length || new Set(item.titles).size !== item.titles.length ||
      !aiServices.includes(item.ai) || sources.has(item.ai)) return
    weeks.set(item.week, sources.add(item.ai))
    for (const key of item.titles) counts.set(key, (counts.get(key) || 0) + 1)
  }
  if (weeks.size === 4 && [...weeks.values()].every(group => group.size === aiServices.length)) return counts
}

// One mention per answer. For ties keep the newest appearance, then answer
// order and finally title order within that answer. Keep that row as evidence.
function mostMentioned(issue) {
  const films = new Map()
  const recent = issue.rows.slice().sort((a, b) => b.week.localeCompare(a.week) || a.id - b.id)
  for (const row of recent) {
    for (const slug of new Set(row.titles)) {
      if (!available(issue, slug) || !Object.hasOwn(programme, slug) || !programme[slug].watch) continue
      const film = films.get(slug)
      if (film) film.count++
      else films.set(slug, { slug, row, count: 1 })
    }
  }
  return [...films.values()].sort((a, b) => b.count - a.count)[0]
}

export function firstChoice(issue) {
  return mostMentioned(issue)?.slug
}

// A title is exclusive to this answer only if it occurs in none of the
// other 23 answers, including the ones that cannot be screened at home.
// Validate the actual rows as well as the per-title totals before saying so.
export function onlyHere(issue, row) {
  if (!row || row.titles.length < 3 || row.titles.length > 12 ||
    !row.titles.every(key => available(issue, key))) return
  const counts = measuredCounts(issue)
  if (!counts || !row.titles.every(key => counts.get(key) === issue.films[key].count)) return
  const single = row.titles.filter(key => counts.get(key) === 1)
  if (single.length === 1) return single[0]
}

// Grey lines are repeated mentions. They are never added to a viewer's
// history or to the titles subtracted from subsequent Friday screenings.
export function withoutRepeats(issue, seeds) {
  if (!seeds.length) return []
  const choices = []
  for (const row of issue.rows) {
    const hit = row.titles.filter(key => seeds.includes(key))
    if (!hit.length) continue
    const slug = onlyHere(issue, row)
    if (!slug || seeds.includes(slug)) continue
    choices.push({ ...row, id: -2, recordId: row.id, slug, type: 'unique', hit,
      left: row.titles.filter(key => !hit.includes(key)) })
  }
  // On a tie, choose the list where the viewer reaches all the familiar
  // titles first. Mention order is not a preference score.
  const through = row => row.titles.indexOf(row.hit.at(-1))
  return choices.sort((a, b) => b.hit.length - a.hit.length || through(a) - through(b) ||
    b.titles.length - a.titles.length || b.week.localeCompare(a.week) || a.recordId - b.recordId)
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
  const steps = seeds.length ? screenings(issue, seeds) : []
  const unique = first && withoutRepeats(issue, seeds).find(row => row.slug === first)
  if (steps.length && !unique) return calculate(issue, seeds, steps)
  const opening = first && companion(issue, seeds)
  if (opening && first === opening.slug) {
    return { steps: [opening, ...screenings(issue, [...seeds, first])], first, opening }
  }
  const alternatives = seeds.length && !steps.length ? starts(issue, seeds) : []
  const selection = first && (seeds.length ? alternatives.find(option => option.slug === first) : mostMentioned(issue))
  // Keep the original evidence for previously issued manual tickets.
  if (unique && !selection) {
    return { steps: [unique, ...screenings(issue, [...seeds, first])], first, opening: unique }
  }
  if (!selection || selection.slug !== first) return { steps, alternatives }

  // A manual opener belongs on the calendar, never in the watched titles.
  // A first-time visitor has removed nothing from the original answer.
  const chosen = { ...selection.row, id: -1, slug: first, manual: true }
  if (!seeds.length) {
    chosen.starter = true
    chosen.recordId = selection.row.id
    chosen.hit = []
    chosen.left = [...selection.row.titles]
  }
  const assumed = [...seeds, first]
  const rest = calculate(issue, assumed, selection.rest ?? screenings(issue, assumed))
  const hinge = rest.hinge && { ...rest.hinge, rest: [chosen, ...rest.hinge.rest] }
  return { steps: [chosen, ...rest.steps], hinge, first }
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
  const starter = !seeds.length
  if (starter ? !first || first !== firstChoice(issue) : seeds.length > 3) return
  const keys = Object.keys(issue.films).sort()
  const codes = (starter ? [first] : seeds).map((key) => keys.indexOf(key).toString(36))
  if (!codes.every((code) => /^[a-z0-9]{1,2}$/.test(code))) return
  const opening = !starter && first ? '&f=' + keys.indexOf(first).toString(36) : ''
  // The longer category routes would overflow the 78-byte code with three
  // titles. Count Fridays from 2000-01-07, keeping old ISO tickets readable.
  const weeks = (Date.parse(start) - Date.UTC(2000, 0, 7)) / (7 * day)
  const date = issue.path !== '/' && Number.isInteger(weeks) && weeks >= 0 && weeks < 36 ** 3
    ? 'w' + weeks.toString(36).padStart(3, '0') : start
  const link = issue.path + '?week=' + issue.week + '#fri=' + date
  if (!starter && first && first !== companion(issue, seeds)?.slug) {
    if (festival(issue, seeds, first).opening?.type !== 'unique') return
    // Two characters per title leave space for three seeds and the first
    // film even on /reel/family. Older tickets keep their original syntax.
    const ids = [keys.indexOf(first).toString(36), ...codes]
    if (ids[0].length > 2) return
    return link + '&u=' + ids.map(id => id.padStart(2, '0')).join('')
  }
  return link + (starter ? '&o=' : '&k=') + codes.join('.') + opening
}

function printedTitles(issue, params) {
  const codes = params.get('k')
  if (!/^[a-z0-9]{1,2}(?:\.[a-z0-9]{1,2}){0,2}$/.test(codes) || params.has('titles') || params.has('open')) return
  const keys = Object.keys(issue.films).sort()
  return codes.split('.').map((code) => keys[Number.parseInt(code, 36)])
}

export function readTicket(issue, hash) {
  if (typeof hash !== 'string' || !hash.startsWith('#fri=') || hash.length > 5200) return
  const params = new URLSearchParams(hash.slice(1))
  if (['fri', 'titles', 'open', 'k', 'o', 'f', 'u'].some(key => params.getAll(key).length > 1)) return
  const raw = params.get('fri')
  const start = (params.has('k') || params.has('o') || params.has('u')) && /^w[0-9a-z]{3}$/.test(raw)
    ? dateAt('2000-01-07', Number.parseInt(raw.slice(1), 36)) : raw
  if (!start || !/^20\d\d-\d\d-\d\d$/.test(start) ||
    new Date(start).getUTCDay() !== 5 || dateAt(start, 0) !== start) return

  if (params.has('u')) {
    const ids = params.get('u')
    if (!/^(?:[0-9a-z]{2}){2,4}$/.test(ids) || [...params.keys()].some(k => k !== 'fri' && k !== 'u')) return
    const keys = Object.keys(issue.films).sort()
    const [first, ...seeds] = ids.match(/../g).map(id => keys[parseInt(id, 36)])
    if (!available(issue, first) || !seeds.every(key => available(issue, key)) ||
      new Set(seeds).size !== seeds.length || festival(issue, seeds, first).opening?.type !== 'unique') return
    return { seeds, start, first }
  }

  // A short printed opening and an explicit empty titles list mean the same
  // thing. Neither can be combined with a list of previously watched films.
  if (params.has('o') || params.get('titles') === '') {
    if (params.has('k') || params.has('f')) return
    let first = params.get('open')
    if (params.has('o')) {
      const code = params.get('o')
      if (params.has('titles') || params.has('open') || !/^(?:0|[1-9a-z][0-9a-z]?)$/.test(code)) return
      first = Object.keys(issue.films).sort()[Number.parseInt(code, 36)]
    }
    if (!first || first !== firstChoice(issue)) return
    return { seeds: [], start, first }
  }
  const seeds = params.has('k') ? printedTitles(issue, params) : params.get('titles')?.split(',')
  if (!seeds?.length || seeds.length > Object.keys(issue.films).length ||
    new Set(seeds).size !== seeds.length || !seeds.every((key) => available(issue, key))) return
  let first = params.get('open') || undefined
  if (params.has('f')) {
    const code = params.get('f')
    if (!params.has('k') || !/^(?:0|[1-9a-z][0-9a-z]?)$/.test(code)) return
    first = Object.keys(issue.films).sort()[Number.parseInt(code, 36)]
    if (!first || companion(issue, seeds)?.slug !== first) return
  }
  if (first && (!available(issue, first) || !festival(issue, seeds, first).first)) return
  return { seeds, start, first }
}
