import { measuredFilms } from './film-quiz.js'
import { cut } from './public/reel-engine.js'
import { programme } from './public/reel-programme.js'

// The editor picks the question and the length of the opening list.
// Each actual list, including the extra title, comes from the measured weeks.
export const reels = [
  { path: '/', name: '한국 영화 명작', slug: 'korean-films-all-time-ko', size: 3, cover: 'reel' },
  { path: '/reel/family', name: '가족과 볼 한국 영화', slug: 'film-korean-best-general-6', size: 5, cover: 'reel-family' },
  { path: '/reel/korean', name: '한국 영화 다섯 편', slug: 'korean-films-all-time-ko', size: 5, cover: 'reel-korean' },
  { path: '/reel/world', name: '세계 영화 명작', slug: 'greatest-films-all-time-ko', size: 6, cover: 'reel-world' },
]
const cache = new WeakMap()
const nonKorean = new Set(['바람과-함께-사라지다-1939년-영화'])
function readSheet(topic, slug) {
  const q = topic.questions.find((entry) => entry.slug === slug)
  const sheet = q && measuredFilms(topic, q)
  if (!sheet || sheet.titles.length !== topic.byQuestion.get(slug).length) return
  const rows = sheet.records.map(({ week, ai, titles }, id) => ({ id, week, ai, titles: [...titles] }))
  const films = Object.fromEntries(sheet.titles.map(({ slug, name, n, original }) => {
    const eligible = Object.hasOwn(programme, slug) &&
      !(q.category === 'content-film-korean' && nonKorean.has(slug))
    return [slug, { name: eligible ? programme[slug].title : original || name, count: n, eligible }]
  }))
  // A missing title could turn two remaining films into an apparent single.
  // Reject the sheet instead of quietly shrinking an answer.
  if (rows.some(({ titles }) => titles.some((key) => !Object.hasOwn(films, key)))) return
  return { text: q.text, category: q.category, week: topic.week, from: q.from, rows, films }
}

function buildIssue(sheet, config) {
  const { films, rows } = sheet
  const openings = []
  for (const row of rows) {
    if (row.titles.length < 2 || row.titles.length > 6 || row.titles.some((key) => !films[key].eligible)) continue
    const issue = { ...sheet, ...config, start: row.id }
    const pick = cut(issue, new Set(row.titles)).single[0]
    if (!pick) continue
    const exact = pick.hit.length === row.titles.length
    const today = row.week === sheet.week
    const rare = row.titles.every((key) => films[key].count > films[pick.left[0]].count)
    // Prefer the same service answering the same question in two weeks.
    // No claim of an identical list is made for a partial overlap.
    const level = exact ? row.ai === pick.ai ? rare ? 0 : 1 : 2 : 3
    openings.push({ row, issue, level, today, delta: Math.abs(row.titles.length - config.size) })
  }
  openings.sort((a, b) => a.level - b.level || a.delta - b.delta ||
    Number(b.today) - Number(a.today) || b.row.week.localeCompare(a.row.week) || a.row.id - b.row.id)
  return openings
}

export function programmeFor(topic) {
  if (!topic) return new Map()
  if (cache.has(topic)) return cache.get(topic)
  const issues = new Map()
  const sheets = new Map()
  for (const config of reels) {
    if (!sheets.has(config.slug)) sheets.set(config.slug, readSheet(topic, config.slug))
    const sheet = sheets.get(config.slug)
    if (!sheet) continue
    const opening = buildIssue(sheet, config).find(({ row }) =>
      !Array.from(issues.values()).some((other) => other.slug === config.slug &&
        row.titles.length === other.rows[other.start].titles.length &&
        other.rows[other.start].titles.every((key) => row.titles.includes(key))))
    if (!opening) continue
    const issue = opening.issue
    if (config.path === '/reel/korean' && opening.row.titles.length !== config.size) {
      issue.name = '한국 영화 한 번 더'
    }
    issues.set(config.path, issue)
  }
  cache.set(topic, issues)
  return issues
}
