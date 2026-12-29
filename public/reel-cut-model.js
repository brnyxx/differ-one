import { available, onlyHere } from './reel-model.js'
import { coverStory } from './reel-discovery.js'
import { sampleLine, defaultLine } from './reel-pencil.js'

const epoch = Date.UTC(2020, 0, 1)
const day = 86400000

// A reel identifies one public answer, its chosen title and a Friday. It has
// no watch flags, other showings, seed list, input events or device id.
export function makeCut(issue, step, date, line = defaultLine) {
  if (!step) return
  const row = step.manual ? issue.rows.find((r) => r.ai === step.ai && r.week === step.week) :
    issue.rows.find((r) => r.id === (step.recordId ?? step.id))
  if (!row || !row.titles.includes(step.slug)) return
  const kind = step.type === 'unique' ? 'u' : step.type === 'absent' && coverStory(issue)?.run.opening.slug === step.slug ? 'e' :
    !step.manual && step.left.length === 1 && step.hit.length ? 's' : 'm'
  return checked(issue, row, step.slug, date, line, kind)
}

function checked(issue, row, slug, date, line, kind) {
  if (!row || !available(issue, slug) || !sampleLine(line) || !/^20\d\d-\d\d-\d\d$/.test(date)) return
  const stamp = new Date(date)
  if (stamp.getUTCDay() !== 5 || stamp.getTime() < epoch || stamp.toISOString().slice(0, 10) !== date) return
  const gap = kind === 'e' && coverStory(issue)
  if (kind === 'e' && (!gap || gap.row.id !== row.id || gap.run.opening.slug !== slug)) return
  if (kind === 'u' && onlyHere(issue, row) !== slug) return
  if (kind === 's' && (row.titles.length < 2 || !row.titles.every((key) => available(issue, key)))) return
  return { row, slug, date, line, kind, gap }
}

export function cutCode(issue, clip) {
  const { row, slug, date, line, kind } = clip
  const days = ((Date.parse(date) - epoch) / day).toString(36).padStart(3, '0')
  const title = row.titles.indexOf(slug).toString(36).padStart(2, '0')
  return issue.path + '?week=' + issue.week + '#cut=' + days + row.id.toString(36) + title + kind + line
}

export function readCut(issue, hash) {
  const match = hash.match(/^#cut=([0-9a-z]{3})([0-9a-z])([0-9a-z]{2})([emsu])([a-zA-Z0-9_-]{8})$/)
  if (!match) return
  const [, days, id, index, kind, line] = match
  const row = issue.rows.find((r) => r.id === parseInt(id, 36))
  const date = new Date(epoch + parseInt(days, 36) * day).toISOString().slice(0, 10)
  return checked(issue, row, row?.titles[parseInt(index, 36)], date, line, kind)
}

// Use the same sixteen heights on the button, the measured grid and film.
export function penPath(code) {
  return 'M' + sampleLine(code).map((y, i) => (i * 16) + ' ' + (6 + 44 * y).toFixed(1)).join('L')
}

export const penLayer = '<svg class="drawn" viewBox="0 0 240 56" preserveAspectRatio="none" aria-hidden="true"><path/></svg>'
