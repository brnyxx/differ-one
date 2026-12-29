import { available, firstFriday, onlyHere, ticketCode } from './reel-model.js'
import { coverStory } from './reel-discovery.js'
import { sampleLine, defaultLine } from './reel-pencil.js'

const epoch = Date.UTC(2020, 0, 1)
const day = 86400000

// A new invitation contains one public answer, a film, a Friday and one line.
// Only exclusions printed on the invitation can follow it. Never derive
// the list from an entire programme or the sender's watch history.
export function makeCut(issue, step, date, line = defaultLine, passed = []) {
  if (!step) return
  const row = step.manual ? issue.rows.find((r) => r.ai === step.ai && r.week === step.week) :
    issue.rows.find((r) => r.id === (step.recordId ?? step.id))
  if (!row || !row.titles.includes(step.slug)) return
  const gap = step.type === 'absent' && coverStory(issue)
  const kind = step.type === 'unique' ? 'u' : gap && gap.slug === step.missing && gap.run.opening.slug === step.slug ? 'e' :
    !step.manual && step.left.length === 1 && step.hit.length ? 's' : 'm'
  return checked(issue, row, step.slug, date, line, kind, passed)
}

function checked(issue, row, slug, date, line, kind, passed) {
  if (!Array.isArray(passed) || new Set(passed).size !== passed.length || passed.includes(slug) ||
    !passed.every(key => available(issue, key))) return
  if (!row || !available(issue, slug) || !sampleLine(line) || !/^20\d\d-\d\d-\d\d$/.test(date)) return
  const stamp = new Date(date)
  if (stamp.getUTCDay() !== 5 || stamp.getTime() < epoch || stamp.toISOString().slice(0, 10) !== date) return
  const gap = kind === 'e' && coverStory(issue)
  if (kind === 'e' && (!gap || gap.row.id !== row.id || gap.run.opening.slug !== slug)) return
  if (kind === 'u' && onlyHere(issue, row) !== slug) return
  if (kind === 's' && (row.titles.length < 2 || !row.titles.every((key) => available(issue, key)))) return
  return { row, slug, date, line, kind, gap, passed: [...passed] }
}

export function cutCode(issue, clip) {
  const { row, slug, date, line, kind } = clip
  const days = ((Date.parse(date) - epoch) / day).toString(36).padStart(3, '0')
  const title = row.titles.indexOf(slug).toString(36).padStart(2, '0')
  const keys = Object.keys(issue.films).sort()
  const history = clip.passed?.length ? '~' + clip.passed.map(key => keys.indexOf(key).toString(36).padStart(2, '0')).join('') : ''
  return issue.path + '?week=' + issue.week + '#cut=' + days + row.id.toString(36) + title + kind + line + history
}

export function readCut(issue, hash) {
  if (typeof hash !== 'string' || hash.length > 21 + Object.keys(issue.films).length * 2) return
  const match = hash.match(/^#cut=([0-9a-z]{3})([0-9a-z])([0-9a-z]{2})([emsu])([a-zA-Z0-9_-]{8})(?:~((?:[0-9a-z]{2})+))?$/)
  if (!match) return
  const [, days, id, index, kind, line, history] = match
  const keys = Object.keys(issue.films).sort()
  const passed = history ? history.match(/../g).map(code => keys[parseInt(code, 36)]) : []
  const row = issue.rows.find((r) => r.id === parseInt(id, 36))
  const date = new Date(epoch + parseInt(days, 36) * day).toISOString().slice(0, 10)
  return checked(issue, row, row?.titles[parseInt(index, 36)], date, line, kind, passed)
}

// The initial printed invitation already shows which films were ruled out.
// A rare-film reel ('u') crosses out repeats, not films the guest has seen.
export function excluded(clip) {
  if (clip.passed.length) return clip.passed
  if (clip.gap) return [clip.gap.slug]
  return clip.kind === 's' ? clip.row.titles.filter(key => key !== clip.slug) : []
}

// A companion recommendation can come from a list with several films
// left. Unlike a one-film remainder its source alone cannot tell a guest
// what was crossed out. Carry the titles tapped for this invitation only.
export function invitationCut(issue, step, date, line, passed, chosen = []) {
  const clip = makeCut(issue, step, date, line, passed)
  if (!clip || clip.passed.length || clip.kind === 'u' || !chosen.length) return clip
  const printed = excluded(clip)
  if (chosen.every(key => printed.includes(key))) return clip
  return makeCut(issue, step, date, line, [...new Set([...chosen, ...printed])])
}

export function replyCode(issue, clip, line, friday = firstFriday()) {
  const start = clip.date < friday ? friday : clip.date
  const titles = [...excluded(clip), clip.slug]
  const from = cutCode(issue, clip).split('#cut=')[1]
  return ticketCode(issue, titles, start) + '&pen=' + line + '&via=' + from
}

// Rebuild the invitation locally, so Undo has a safe destination even after
// a refresh. The old one-title reply format did not carry the original cut.
export function readReply(issue, hash, ticket) {
  const params = new URLSearchParams(hash.slice(1))
  const line = params.get('pen')
  if (!ticket || ticket.first || params.getAll('pen').length !== 1 || !sampleLine(line)) return
  if (!params.has('via')) return ticket.seeds.length === 1 ? { line } : undefined
  const clip = readCut(issue, '#cut=' + params.get('via'))
  if (!clip || '#' + replyCode(issue, clip, line, ticket.start).split('#')[1] !== hash) return
  return { line, via: cutCode(issue, clip), moved: ticket.start > clip.date }
}

// Use the same sixteen heights on the button, the measured grid and film.
export function penPath(code) {
  return 'M' + sampleLine(code).map((y, i) => (i * 16) + ' ' + (6 + 44 * y).toFixed(1)).join('L')
}

export const penLayer = '<svg class="drawn" viewBox="0 0 240 56" preserveAspectRatio="none" aria-hidden="true"><path/></svg>'
