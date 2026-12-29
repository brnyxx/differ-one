import { createHash } from 'node:crypto'
import { aiName, aiServices } from './public/ai.js'
import { cleanName, kstDay } from './public/arcade/data.js'

const books = new WeakMap()
const day = 86400000
const seed = (s) => createHash('sha256').update(s).digest().readUInt32BE()
const short = ({ name }) => (cleanName(name) || name).replace(/^〈(.+)〉$/, '$1')
const byName = (a, b) => a.name.localeCompare(b.name, 'ko') || a.slug.localeCompare(b.slug)
const same = (a, b) => a.length === b.length && a.every((x, i) => b[i] === x)
const overlap = (a, b) => a.hits.filter((n) => b.hits.includes(n))

// A hit identifies one question, one measurement week and one AI service.
// Equal four-week totals cannot tell us whether two titles appeared together.
export function measuredFilms(topic, q) {
  if (!Array.isArray(topic?.answerWeeks)) return
  const end = Date.parse(topic.week)
  if (!Number.isFinite(end)) return
  const records = []
  for (let ago = 3; ago >= 0; ago--) {
    const week = new Date(end - ago * day * 7).toISOString().slice(0, 10)
    if (ago === 3 && q.from !== week) return
    const rows = topic.answerWeeks.filter((row) => row?.slug === q.slug && row.week === week)
    const services = rows[0]?.services
    if (rows.length !== 1 || !Array.isArray(services) || services.length !== aiServices.length) return
    for (const [i, slugs] of services.entries()) {
      if (!Array.isArray(slugs) || slugs.some((s) => typeof s !== 'string' || !s)) return
      records.push({ week, ai: aiServices[i], titles: new Set(slugs) })
    }
  }

  const titles = []
  for (const e of topic.byQuestion.get(q.slug)) {
    const s = e.signals.get(q.slug)
    if (s.d !== 24 || !Array.isArray(s.by)) continue
    const hits = []
    const counts = Array(aiServices.length).fill(0)
    for (const [i, r] of records.entries()) if (r.titles.has(e.slug)) {
      hits.push(i)
      counts[i % aiServices.length]++
    }
    const measured = new Map(s.by.map(([name, n]) => [aiName(name), n]))
    if (!hits.length || hits.length !== s.n || measured.size !== s.by.length ||
      !s.by.every(([name, n, d]) => aiServices.includes(aiName(name)) && Number.isInteger(n) && d === 4) ||
      !same(counts, aiServices.map((name) => measured.get(name) || 0))) continue
    titles.push({ slug: e.slug, name: short(e), original: e.name, n: s.n, hits })
  }
  return { q, titles, records }
}

function questionRecords(topic, q) {
  const data = measuredFilms(topic, q)
  if (!data) return
  const { titles, records } = data
  const unique = titles.filter((t) => !titles.some((other) => other !== t &&
    (other.name === t.name || other.slug === t.slug)))
  if (unique.length < 4) return
  return { q, titles: unique.sort((a, b) => b.n - a.n || byName(a, b)), records }
}

// Keep the source IDs for existing invitations. For new questions, skip
// providers, film series, ambiguous translations and malformed labels. Do not
// add the mentions of a suspected alias to another title's measured count.
const hold = new Set([
  '광해', '대부 1', '인사이드 아웃 1', '미첼 가족', '10 Things I Hate About You', '하우 투 루즈 어 가이 인 10 데이즈',
  '러브 와이파이 궁', '스탠바이미 도라엠 2', '아보미네이션', '이별의 아침에 약속의 꽃을飾자',
])
function eligible({ name, original }) {
  return !hold.has(name) && !/(?: 시리즈$|^LG U\+$|^Apple TV app$)/i.test(name) &&
    !/[(（](?:영상 시청 서비스|OTT 서비스|스트리밍 서비스)[)）]/i.test(original)
}

// Prefer three equally common titles with a different answer pattern. A hint
// can eliminate one distractor. A correct option must have exactly one hit.
function makeVariants(sheet, anchor) {
  const rows = sheet.candidates.filter((b) => b !== anchor).map((b) => ({ ...b, joint: overlap(anchor, b) }))
  const correct = rows.filter((b) => b.joint.length === 1)
  const wrong = rows.filter((b) => b.joint.length !== 1)
  if (!correct.length || wrong.length < 2) return []
  const variants = []
  for (const right of correct) {
    const sorted = [...wrong].sort((a, b) =>
      Number(b.n === right.n) - Number(a.n === right.n) ||
      Math.abs(a.n - right.n) - Math.abs(b.n - right.n) || b.n - a.n)
    const peers = sorted.filter((b) => b.n === right.n)
    const zero = peers.find((b) => !b.joint.length)
    const many = peers.find((b) => b.joint.length > 1)
    const pair = zero && many ? [zero, many] : sorted.slice(0, 2)
    const choices = [right, ...pair].sort((a, b) => byName(a, b))
    const uniform = choices.every((x) => x.n === right.n)
    const spread = new Set(choices.map((x) => x.joint.length)).size
    const contrast = Boolean(zero && many)
    const quality = (uniform ? 150 : 0) + (contrast ? 15 : 0) + 20 * spread + Math.min(right.n, 12) * 3 +
      Math.min(anchor.n, 12) - choices.reduce((n, x) => n + Math.max(0, x.name.length - 9), 0)
    variants.push({ sheet, anchor, choices, quality, uniform, contrast })
  }
  return variants
}

// Each question has exactly 24 independently verified answer slots. Keep the
// masks local to that sheet so neither a different week nor a different
// question can supply the extra hit that would change the answer.
const replyIndexes = new WeakMap()
function replyIndex(sheet) {
  if (replyIndexes.has(sheet)) return replyIndexes.get(sheet)
  const movies = sheet.candidates.map((title) => ({
    title,
    mask: title.hits.reduce((bits, i) => bits | (1 << i), 0),
    compact: /[가-힣]/.test(title.name) && title.name.length <= 12,
    lastWeek: Math.floor(title.hits.at(-1) / aiServices.length),
  }))
  // A one-off title may be the only way to return the question to a friend.
  // Prefer the latest available evidence on ties, independent of AI order.
  movies.sort((a, b) => Number(b.title.n > 1) - Number(a.title.n > 1) ||
    Number(b.compact) - Number(a.compact) || b.title.n - a.title.n ||
    a.title.name.length - b.title.name.length || b.lastWeek - a.lastWeek || byName(a.title, b.title))
  const index = new Map(movies.map((m) => [m.title.slug, m]))
  replyIndexes.set(sheet, index)
  return index
}

function replyAnchors({ sheet, anchor, choices }) {
  const index = replyIndex(sheet)
  const options = choices.map((c) => index.get(c.slug))
  const best = [null, null, null]
  // Old invitations can still be solved, but their retired choices must
  // never be used to create a new invitation.
  if (options.length !== 3 || options.includes(undefined)) return best
  const contrast = [false, false, false]
  for (const movie of index.values()) {
    if (movie.title.slug === anchor.slug || options.includes(movie)) continue
    let correct = -1, zero = false, many = false
    for (let i = 0; i < 3; i++) {
      const hits = movie.mask & options[i].mask
      if (!hits) zero = true
      // Clearing the lowest set bit leaves a nonzero mask only for 2+ hits.
      else if (hits & (hits - 1)) many = true
      else if (correct < 0) correct = i
      else {
        correct = -1
        break
      }
    }
    if (correct < 0 || choices[correct].joint.length === 1 || contrast[correct]) continue
    if (!best[correct] || (zero && many)) {
      best[correct] = movie.title
      contrast[correct] = zero && many
    }
  }
  return best
}

export function filmReplies(quiz) {
  return replyAnchors(quiz).map((anchor) => anchor && ({
    sheet: quiz.sheet, anchor,
    choices: quiz.choices.map((c) => ({ ...c, joint: overlap(anchor, c) })),
  }))
}

export function filmReplyViews(quiz) {
  return filmReplies(quiz).map((r) => r && ({ anchor: item(r.anchor), answer: filmAnswer(r) }))
}

// A daily puzzle should reward reading the clues. Prefer compact titles seen
// in several answers, with three distinct outcomes despite identical totals.
function featureLevel(quiz) {
  const { anchor, choices, contrast } = quiz
  const titles = [anchor, ...choices]
  const similar = choices.some(({ name }) => name.length === anchor.name.length &&
    [...name].filter((char, i) => char !== anchor.name[i]).length === 1)
  if (contrast && !similar && anchor.n <= 14 && titles.every((m) => m.n >= 3 && m.name.length <= 12 && /[가-힣]/.test(m.name) &&
    new Set(m.hits.map((i) => i % aiServices.length)).size >= 2)) return 0
  if (contrast && anchor.n >= 3) return 1
  return anchor.n > 1 ? 2 : 3
}

// Interleave genres and vary the answer choices at the top of the catalogue.
function runningOrder(pool) {
  const groups = [new Map(), new Map(), new Map(), new Map()]
  const best = [...pool.values()].map((v) => v[0]).sort((a, b) => b.quality - a.quality || byName(a.anchor, b.anchor))
  for (const quiz of best) {
    const group = groups[featureLevel(quiz)]
    if (!group.has(quiz.sheet)) group.set(quiz.sheet, [])
    group.get(quiz.sheet).push(quiz)
  }
  const list = []
  for (const group of groups) {
    const used = new Set()
    const options = (quiz) => JSON.stringify(quiz.choices.map((c) => c.slug))
    while (group.size) for (const [sheet, queue] of group) {
      const fresh = queue.findIndex((q) => !used.has(options(q)))
      const [quiz] = queue.splice(Math.max(fresh, 0), 1)
      used.add(options(quiz))
      list.push(quiz)
      if (!queue.length) group.delete(sheet)
    }
  }
  return list
}

// Keep the seven daily questions apart. Continue with the correct film when
// possible. A title can lead only one puzzle per lap, even if several answers
// point to it (or back to each other).
function continuations(list) {
  const next = new Map()
  if (list.length < 2) return next
  const runs = list.slice(0, 7).map((q) => [q])
  const pending = new Map(list.slice(runs.length).map((p) => [p.anchor.slug, p]))
  // Give each day's answer a chance before filling gaps with other genres.
  while (pending.size) {
    const waiting = []
    for (const run of runs) {
      const correct = run.at(-1).choices.find((c) => c.joint.length === 1)
      const following = pending.get(correct.slug)
      if (following) {
        run.push(following)
        pending.delete(correct.slug)
      } else waiting.push(run)
    }
    for (const run of waiting) {
      if (!pending.size) break
      const following = pending.values().next().value
      run.push(following)
      pending.delete(following.anchor.slug)
    }
  }
  const sequence = runs.flat()
  sequence.forEach((quiz, i) => next.set(quiz, sequence[(i + 1) % sequence.length]))
  return next
}

export function filmBook(topic) {
  if (books.has(topic)) return books.get(topic)
  const sheets = new Map()
  const pool = new Map()
  let example, total = 0, contrasts = 0, replyCount = 0, bothCount = 0
  if (Array.isArray(topic?.answerWeeks)) for (const q of topic.questions) {
    const sheet = questionRecords(topic, q)
    if (!sheet) continue
    sheets.set(q.slug, sheet)
    sheet.candidates = sheet.titles.filter(eligible)
    for (const a of sheet.candidates) {
      const variants = makeVariants(sheet, a)
      if (!variants.length) continue
      if (!pool.has(a.slug)) pool.set(a.slug, [])
      pool.get(a.slug).push(...variants)
      // The same count can mean "always with the anchor" or "only once".
      for (const v of variants) {
        total++
        if (v.contrast) contrasts++
        const replies = replyAnchors(v).filter(Boolean).length
        replyCount += replies
        if (replies === 2) bothCount++
        const single = v.choices.find((e) => e.joint.length === 1)
        const all = v.choices.find((e) => e.n === single.n && e.joint.length === e.n)
        if (!all || all.n < 3) continue
        const score = all.n * 3 + a.n - Math.max(0, a.name.length + single.name.length + all.name.length - 19)
        if (!example || score > example.score) example = { sheet, anchor: a, all, single, score }
      }
    }
  }
  for (const list of pool.values()) list.sort((a, b) => b.quality - a.quality || a.sheet.q.slug.localeCompare(b.sheet.q.slug))
  const list = runningOrder(pool)
  const book = { sheets, pool, list, next: continuations(list), example, total, contrasts, replyCount, bothCount }
  books.set(topic, book)
  return book
}

// Equal totals can conceal two very different lists of answers. Only show
// groups with another title of the same frequency outside the group.
export function sharedAppearances(sheet) {
  if (!sheet) return
  const groups = new Map()
  for (const item of sheet.candidates) {
    if (item.n < 2 || item.n >= sheet.records.length) continue
    const key = item.hits.join(',')
    if (!groups.has(key)) groups.set(key, [])
    groups.get(key).push(item)
  }
  let best
  for (const group of groups.values()) {
    if (group.length < 3) continue
    const [first] = group
    const peers = sheet.candidates.filter((m) => m.n === first.n && !group.includes(m))
      .map((m) => ({ movie: m, apart: first.n - overlap(first, m).length }))
      .sort((a, b) => b.apart - a.apart || a.movie.name.length - b.movie.name.length)
    if (!peers.length || (best && group.length <= best.group.length)) continue
    const rows = sheet.records.map(({ week, ai, titles }, i) => ({
      week, ai, size: titles.size, together: first.hits.includes(i), peer: peers[0].movie.hits.includes(i),
    }))
    best = { group, peer: peers[0].movie, apart: peers[0].apart, rows, question: sheet.q }
  }
  return best
}

export const filmPath = (slug) => '/film/' + encodeURIComponent(slug)
export const filmChallenge = (id) => '/film/share/' + id

export function dailyFilm(topic, today = kstDay()) {
  const { list } = filmBook(topic)
  if (!list.length) return
  const age = Math.max(0, Math.floor((Date.parse(today) - Date.parse(topic.week)) / day))
  // New data arrives on Sunday. Monday starts with the top pick.
  const offset = age === 0 ? Math.min(6, list.length - 1) : age < 7 ? age - 1 : age
  return list[offset % list.length]
}

export function nextFilm(topic, puzzle) {
  return filmBook(topic).next.get(puzzle)
}

const item = ({ slug, name, n }) => ({ slug, name, n })
export function filmFace(topic, puzzle) {
  const { anchor, choices, sheet: { q } } = puzzle
  return {
    week: topic.week, slug: q.slug, label: q.label, question: q.text, anchor: item(anchor),
    choices: choices.map(item),
  }
}

// The clue is a chronological extract, not an inference from aggregate counts.
export function filmClue({ anchor, choices, sheet }) {
  return anchor.hits.map((i) => {
    const { week, ai } = sheet.records[i]
    return { week, ai, also: choices.flatMap((e, n) => e.joint.includes(i) ? [n] : []) }
  })
}

export function filmAnswer(puzzle) {
  const { sheet, choices } = puzzle
  return {
    correct: choices.findIndex((e) => e.joint.length === 1),
    hits: choices.map((choice) => choice.joint.map((i) => {
      const { week, ai } = sheet.records[i]
      return { week, ai }
    })),
  }
}

export function filmSpec(topic, puzzle) {
  return { week: topic.week, slug: puzzle.sheet.q.slug, anchor: puzzle.anchor.slug,
    choices: puzzle.choices.map((c) => c.slug), correct: filmAnswer(puzzle).correct }
}

export function resolveFilm(topic, spec) {
  if (!topic || topic.week !== spec?.week || !Array.isArray(spec.choices) ||
    spec.choices.length !== 3 || new Set(spec.choices).size !== 3) return
  const sheet = filmBook(topic).sheets.get(spec.slug)
  const anchor = sheet?.titles.find((x) => x.slug === spec.anchor)
  if (!anchor || spec.choices.includes(anchor.slug)) return
  const choices = spec.choices.map((slug) => sheet.titles.find((e) => e.slug === slug))
  if (choices.some((e) => !e)) return
  const solved = choices.map((e) => ({ ...e, joint: overlap(anchor, e) }))
  if (solved.filter((e) => e.joint.length === 1).length !== 1) return
  if (solved[spec.correct]?.joint.length !== 1) return
  return { sheet, anchor, choices: solved }
}

export function authoredFilm(topic, title, variant, requestId) {
  if (typeof requestId !== 'string' || !/^[\w-]{32}$/.test(requestId)) return
  const quiz = filmBook(topic).pool.get(title)?.[variant]
  if (!Number.isSafeInteger(variant) || !quiz || !Array.isArray(quiz.choices)) return
  const choices = [...quiz.choices].sort((a, b) => seed(requestId + a.slug) - seed(requestId + b.slug))
  return filmSpec(topic, { ...quiz, choices })
}
