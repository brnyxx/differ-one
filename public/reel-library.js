import { escapeHtml as h } from './text.js'
import { dateAt, ticketCode, readTicket } from './reel-model.js'
import { sampleLine } from './reel-pencil.js'
import { programme } from './reel-programme.js'

const paths = ['/', '/reel/korean', '/reel/family', '/reel/world']
export const pinKey = (issue) => 'the-one.festival.1' + issue.path

export function readPin(issue) {
  try {
    const { week, start, seeds, first, done, line, passed, chosen } = JSON.parse(localStorage.getItem(pinKey(issue))) || {}
    if (!Array.isArray(seeds) || (!seeds.length && !first) || !Array.isArray(done) ||
      !/^20\d\d-\d\d-\d\d$/.test(week) || !/^20\d\d-\d\d-\d\d$/.test(start) ||
      seeds.length > 100 || done.length > 100 || new Set(seeds).size !== seeds.length ||
      new Date(start).getUTCDay() !== 5 || dateAt(start, 0) !== start ||
      ![...seeds, ...done, ...(first != null ? [first] : [])].every((key) => typeof key === 'string' && Object.hasOwn(programme, key))) return
    const saved = { week, seeds, first, start, done }
    if (sampleLine(line)) saved.line = line
    // Only titles already present on the proposal can be replayed. A pin
    // created before reply chains existed has no public exclusions to add.
    const valid = list => Array.isArray(list) && list.length && list.length <= seeds.length &&
      new Set(list).size === list.length && list.every(key => seeds.includes(key))
    if (valid(passed)) saved.passed = passed
    if (valid(chosen)) saved.chosen = chosen
    if (issue.week !== week) return saved
    if (readTicket(issue, '#' + ticketCode(issue, seeds, start, first).split('#')[1])) return saved
  } catch { /* A visiting user can still make a programme without storage. */ }
}

export function savedProgrammes(except) {
  const items = []
  for (const path of paths) {
    if (path === except) continue
    const pin = readPin({ path })
    if (!pin) continue
    const link = ticketCode({ path, week: pin.week }, pin.seeds, pin.start, pin.first)
    const label = pin.seeds.length
      ? '〈' + programme[pin.seeds[0]].title + '〉' + (pin.seeds.length > 1 ? ' 외 ' + (pin.seeds.length - 1) + '편' : '')
      : '처음 고른 영화 〈' + programme[pin.first].title + '〉'
    items.push(`<a href="${h(link)}">${h(label)} · ${h(pin.start)} 시작 ↗</a>`)
  }
  return items.length ? '<div class="pinned"><b>저장한 금요 상영표</b>' + items.join('') + '</div>' : ''
}

// A viewer who removes a film from their history should not find its stamp
// on a programme saved from a different list on the same device.
export function forgetEverywhere(removed) {
  for (const path of paths) {
    const key = pinKey({ path })
    if (!removed) {
      localStorage.removeItem(key)
      continue
    }
    const item = readPin({ path })
    if (!item || !item.done.includes(removed)) continue
    item.done = item.done.filter((slug) => slug !== removed)
    localStorage.setItem(key, JSON.stringify(item))
  }
}
