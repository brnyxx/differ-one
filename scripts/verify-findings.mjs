import assert from 'node:assert/strict'
import { readFile, mkdtemp, symlink, readdir, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { once } from 'node:events'
import { makeServer } from '../server.js'
import { openRooms } from '../rooms.js'
import { join, resolve } from 'node:path'
import { createHash } from 'node:crypto'
import { ticketDeck, ticketPath } from '../ticket-pairs.js'
import { duoStudy, duoPath, duoSpec, replayTarget } from '../duo.js'
import { aiName, aiServices } from '../public/ai.js'
import { arcadePack } from '../arcade-pack.js'
import { cleanName } from '../public/arcade/data.js'
import { linkPoints } from '../public/arcade/party.js'
import { countPairs } from '../public/bill.js'
import { entityUrl } from '../public/ui.js'
import { newCover } from '../social.js'
import { readIndex, dataDir } from '../sync.js'
import {
  dailyFilm, filmBook, filmPath, filmAnswer, filmClue, filmFace, filmReplies, filmReplyViews, nextFilm,
} from '../film-quiz.js'
import { createCatalog, rank } from '../match.js'
import { movieNight, movieStudy, pairStudy } from '../findings.js'
import { pageFor, pageMeta, sitemap, frame } from '../pages.js'

const data = await readIndex()
if (!data) throw new Error('Run npm run sync first.')
// Mutate only the in-memory copy. No API requests or writes to the live cache.
const rollover = process.argv.includes('--simulate-refresh')
if (rollover) {
  const next = (date) => new Date(Date.parse(date) + 7 * 86400000).toISOString().slice(0, 10)
  data.week = next(data.week)
  for (const r of data.answerWeeks || []) r.week = next(r.week)
  for (const q of Object.values(data.questions)) {
    q.from = next(q.from)
    q.week = data.week
  }
  const family = data.questions['film-korean-best-general-6']
  const classic = data.questions['korean-films-all-time-ko']
  const international = data.questions['korean-movies-internationally-acclaimed-ko']
  const missing = classic.items.find(
    (e) =>
      international.items.some((item) => item.id === e.id) && !family.items.some((item) => item.id === e.id)
  )
  if (missing) family.items.push(missing)
  family.items.push({
    ...family.items[0],
    id: 'synthetic',
    slug: 'synthetic-refresh',
    name: '합성 주차 확인용 영화',
  })
}
const catalog = createCatalog(data)

// Recount every generated quiz by looking up the two titles in each single
// AI response. The cells_4w totals alone cannot verify an answer.
const films = filmBook(catalog.movie)
let variants = 0, filmContrasts = 0, replyCount = 0, bothCount = 0
const filmRows = new Map()
const choiceGroups = new Map()
for (const [slug, sheet] of films.sheets) {
  const weeks = data.answerWeeks.filter((r) => r.slug === slug).sort((a, b) => a.week.localeCompare(b.week))
  const rows = weeks.flatMap(({ week, services }) =>
    services.map((titles, i) => ({ week, ai: aiServices[i], titles: new Set(titles) })))
  assert.equal(rows.length, 24, slug)
  assert.equal(new Set(rows.map((r) => r.week + ':' + r.ai)).size, rows.length, slug)
  assert.equal(weeks[0].week, data.questions[slug].from)
  assert.equal(weeks.at(-1).week, data.week)
  // Reuse only the editorial list of eligible titles. No joint counts,
  // hit indices or masks from the generator are inputs to the recount.
  const titles = new Map()
  for (const title of sheet.candidates) {
    const records = rows.filter((row) => row.titles.has(title.slug))
    const { name: full } = catalog.movie.byQuestion.get(slug).find((e) => e.slug === title.slug)
    const name = (cleanName(full) || full).replace(/^〈(.+)〉$/, '$1')
    assert.equal(title.name, name, title.slug)
    assert.equal(title.n, records.length, title.slug)
    titles.set(title.slug, { records, face: { slug: title.slug, name, n: records.length } })
  }
  filmRows.set(slug, titles)
}

// A question and an unordered set of three choices can recur with many
// anchors. Count the set once, but check the two wrong picks of every quiz.
function possibleAnswers(slug, choices) {
  const key = JSON.stringify([slug, ...choices.toSorted()])
  if (choiceGroups.has(key)) return choiceGroups.get(key)
  const winners = new Map(choices.map((choice) => [choice, new Set()]))
  assert.equal(winners.size, 3, key)
  for (const [anchor, { records }] of filmRows.get(slug)) {
    if (winners.has(anchor)) continue
    const singles = choices.filter((choice) => records.filter((r) => r.titles.has(choice)).length === 1)
    if (singles.length === 1) winners.get(singles[0]).add(anchor)
  }
  choiceGroups.set(key, winners)
  return winners
}

function recountFilm(puzzle, choices) {
  const slug = puzzle.sheet.q.slug
  const titles = filmRows.get(slug)
  const { records, face: anchor } = titles.get(puzzle.anchor.slug)
  const clue = records.map(({ week, ai, titles }) => ({
    week, ai, also: choices.flatMap((choice, i) => titles.has(choice) ? [i] : []),
  }))
  const hits = choices.map((_, i) => clue.filter((r) => r.also.includes(i)).map(({ week, ai }) => ({ week, ai })))
  const answer = { correct: hits.findIndex((arr) => arr.length === 1), hits }
  const context = [slug, anchor.slug, ...choices].join(' / ')
  assert.equal(hits.filter((arr) => arr.length === 1).length, 1, context)
  assert.deepEqual(filmClue(puzzle), clue, context)
  assert.deepEqual(filmAnswer(puzzle), answer, context)
  const face = filmFace(catalog.movie, puzzle)
  assert.equal(face.week, data.week, context)
  assert.equal(face.question, data.questions[slug].text, context)
  assert.deepEqual(face.anchor, anchor, context)
  assert.deepEqual(face.choices, choices.map((choice) => titles.get(choice).face), context)
  return { anchor, answer }
}

const rotate = (list) => [...list.slice(1), list[0]]
const rotation = new Set()
let cursor = films.list[0]
let continuations = 0
for (let i = 0; i < films.list.length; i++) {
  assert.equal(films.pool.get(cursor.anchor.slug)[0], cursor)
  assert.ok(!rotation.has(cursor.anchor.slug))
  rotation.add(cursor.anchor.slug)
  const following = nextFilm(catalog.movie, cursor)
  if (following?.anchor.slug === cursor.choices[filmAnswer(cursor).correct].slug) continuations++
  if (films.list.length >= 14 && films.list.slice(0, 7).includes(cursor)) {
    assert.ok(!films.list.slice(0, 7).includes(following), 'Next round must not give away another daily question')
  }
  cursor = following
}
if (films.list.length > 1) assert.equal(cursor, films.list[0])
assert.equal(rotation.size, films.pool.size)
for (const list of films.pool.values()) for (const puzzle of list) {
  const slug = puzzle.sheet.q.slug
  const choices = puzzle.choices.map((e) => e.slug)
  const original = recountFilm(puzzle, choices)
  const counts = original.answer.hits.map((arr) => arr.length)
  const totals = choices.map((choice) => filmRows.get(slug).get(choice).records.length)
  const contrast = new Set(totals).size === 1 && counts.includes(0) && counts.some((n) => n > 1)
  assert.equal(puzzle.contrast, contrast)
  if (contrast) filmContrasts++
  const winners = possibleAnswers(slug, choices)
  assert.ok(winners.get(choices[original.answer.correct]).has(original.anchor.slug))
  const replies = filmReplies(puzzle)
  assert.equal(replies.length, 3)
  const expected = choices.map((choice, i) => {
    const allowed = winners.get(choice)
    const reply = replies[i]
    const context = [slug, original.anchor.slug, choice].join(' / ')
    if (i === original.answer.correct || !allowed.size) {
      assert.equal(reply, null, context)
      return null
    }
    assert.ok(reply && allowed.has(reply.anchor.slug), context)
    assert.ok(reply.sheet === puzzle.sheet && reply.choices !== puzzle.choices, context)
    assert.notEqual(reply.anchor.slug, original.anchor.slug, context)
    const view = recountFilm(reply, choices)
    assert.equal(view.answer.correct, i, context)
    return view
  })
  assert.deepEqual(filmReplyViews(puzzle), expected)
  // Invitations may shuffle the options. The reply must follow the film,
  // even when its letter and the positions of the other hits have changed.
  const shuffled = { ...puzzle, choices: rotate(puzzle.choices) }
  assert.deepEqual(filmReplyViews(shuffled), rotate(expected).map((view, correct) =>
    view && { anchor: view.anchor, answer: { correct, hits: rotate(view.answer.hits) } }))
  assert.deepEqual(recountFilm(puzzle, choices), original)
  const available = expected.filter(Boolean).length
  replyCount += available
  if (available === 2) bothCount++
  variants++
}
assert.equal(films.total, variants)
assert.equal(films.contrasts, filmContrasts)
assert.equal(films.replyCount, replyCount)
assert.equal(films.bothCount, bothCount)
const allThree = [...choiceGroups.values()].filter((winners) => [...winners.values()].every((s) => s.size)).length
const quizzes = new Map(films.list.map((p) => [filmPath(p.anchor.slug), p]))
function verifyFilmData(page, url) {
  const config = JSON.parse(page.body.split('id="film-data" type="application/json">')[1].split('</script>')[0])
  const quiz = url.pathname === '/arcade' ? dailyFilm(catalog.movie, config.day) : quizzes.get(url.pathname)
  assert.deepEqual(config.face, filmFace(catalog.movie, quiz), url.pathname)
  assert.deepEqual(config.clue, filmClue(quiz), url.pathname)
  assert.deepEqual(config.answer, filmAnswer(quiz), url.pathname)
  assert.deepEqual(config.replies, filmReplyViews(quiz), url.pathname)
  return config
}

// Recount the set of (game A, game B) independently from the saved
// measurements. Per-service ties must not turn a majority into unanimity.
const pc = catalog.game
const multiplayer = [...pc.people.values()].filter((e) => e.game?.max >= 2)
const duo = duoStudy(pc)
const seenPairs = new Map()
const publicReplays = new Set()
let flips = 0, unanimous = 0
for (const [i, a] of multiplayer.entries()) {
  for (const b of multiplayer.slice(i + 1)) {
    if (a.game.shop === b.game.shop) continue
    const common = []
    for (const { slug } of pc.questions) {
      const items = data.questions[slug].items
      const [left, right] = [a, b].map((e) => items.find((v) => v.id === e.id))
      if (left?.d !== 24 || right?.d !== 24 || !left.n || !right.n) continue
      const count = (g, name) => g.by.find(([model]) => aiName(model) === name)?.[1] || 0
      const leads = aiServices.map((name) => Math.sign(count(left, name) - count(right, name)))
      common.push({ slug, sign: Math.sign(left.n - right.n), leads })
    }
    if (common.length < 2) continue
    const flipsAll = common.some((r) => r.leads.every((n) => n === 1)) &&
      common.some((r) => r.leads.every((n) => n === -1))
    const flipsTotal = common.some((r) => r.sign === 1) && common.some((r) => r.sign === -1)
    const pair = duo.pairs.find((p) => (p.first === a && p.second === b) || (p.first === b && p.second === a))
    assert.ok(pair, a.name + ' / ' + b.name)
    assert.equal(pair.rows.length, common.length)
    assert.equal(pair.story.unanimous, flipsAll)
    assert.equal(pair.story.reversed, flipsTotal)
    if (flipsTotal) flips++
    if (flipsAll) unanimous++
    const path = duoPath(pair)
    assert.ok(!seenPairs.has(path))
    seenPairs.set(path, pair)
    for (const { slug, sign } of common) {
      for (const title of sign ? [sign === 1 ? a : b] : [a, b]) {
        const spec = duoSpec(pc, { first: pair.first.slug, second: pair.second.slug, question: slug, game: title.slug })
        assert.ok(spec && !publicReplays.has(spec.replay))
        publicReplays.add(spec.replay)
        const url = new URL(replayTarget(pc, spec.replay), 'https://example.org')
        assert.equal(url.pathname, path)
        assert.equal(url.searchParams.get('q'), slug)
        assert.equal(url.searchParams.get('pick'), title.slug)
        assert.equal(spec.counts.reduce((n, x) => n + x, 0), title.signals.get(slug).n)
      }
    }
  }
}
assert.deepEqual([seenPairs.size, flips, unanimous], [duo.pairs.length, duo.reversed, duo.unanimous])
if (rollover) {
  const page = pageFor(catalog, new URL('https://example.org/weekend'))
  assert.ok(!movieNight(catalog.movie)?.family)
  assert.doesNotMatch(page.body, /가족 셋이 볼|우리 집 상영표|우리 집 취향/)
  const home = pageFor(catalog, new URL('https://example.org/arcade'))
  assert.ok(home.title.includes(data.week))
  assert.ok(home.body.includes('/quiz'))
}
// Recount independently from the same compact deck a friend downloads.
// A row must be traceable to its actual card, question and measurement.
const deck = arcadePack(catalog).data
const comparable = deck.cards.filter((card) => (card.topic !== 'game' || card.maxPlayers >= 2) &&
  card.signals.filter((s) => s.d === 24).length >= 2)
const contrasts = comparable.filter(({ signals }) => signals.some((s) => s.d === 24 && s.n === 1) &&
  signals.some((s) => s.d === 24 && s.n >= 12))
const byCard = new Map(contrasts.map((e) => [entityUrl({ key: e.topic }, e), e]))
function verifyContrast(body) {
  const path = body.match(/href="(\/e\/[^"]+)"/)?.[1]
  const e = byCard.get(path)
  assert.ok(e, path)
  assert.ok(body.includes(data.week) && body.includes('/ko-kr/e/' + encodeURIComponent(e.slug)), path)
  const refs = [...body.matchAll(/class="score-row">([\s\S]*?)<\/div>/g)]
  assert.equal(refs.length, 2)
  for (const [index, [, row]] of refs.entries()) {
    const q = row.match(/href="https:\/\/www\.genrank\.com\/ko-kr\/q\/([^"]+)"/)?.[1]
    const signal = deck.signal(e.id, q)
    assert.ok(signal && signal.d === 24 && (index ? signal.n === 1 : signal.n >= 12), path)
    assert.ok(row.includes(signal.n + '/24회') && row.includes('>' + linkPoints(signal) + '점<'), path)
  }
  return path
}
let onDemand = 0
const movie = catalog.movie
const study = movieStudy(movie)
const hidden = new Set()
const distinct = (keys) => [...keys].sort().join(',')
for (const [index, qs] of study.triples.entries()) {
  const { groups, plans, total } = movieNight(movie, index)
  const union = groups.flatMap((g) => g.rows.map((e) => e.id))
  assert.equal(new Set(union).size, total)
  hidden.add(distinct(qs))
  assert.equal(plans.length, 3)
  const pairs = new Set()
  for (const [i, a] of groups.entries())
    for (const b of groups.slice(i + 1)) {
      for (const left of a.rows)
        for (const right of b.rows) {
          const ids = [left.id, right.id].sort()
          assert.notEqual(ids[0], ids[1])
          pairs.add(JSON.stringify(ids))
        }
    }
  assert.equal(pairs.size, countPairs(plans))
  for (const row of groups.flatMap((g) => g.rows)) {
    assert.equal(
      countPairs(plans, [row.slug]),
      [...pairs].filter((p) => !JSON.parse(p).includes(row.id)).length
    )
  }
  for (const plan of plans) {
    const queries = plan.dates.map((row) => new Set(row.evidence.map((cell) => cell.q)))
    for (const q of qs) assert.ok(queries.some((side) => side.has(q)))
    assert.equal(plan.both.length, 1)
    assert.ok(queries.every((side) => side.has(plan.both[0])))
  }
}
assert.equal(hidden.size, study.triples.length)

// Independent enumeration by measured entity. No GenRank page requests.
let total = 0,
  pairwise = 0,
  gaps = 0
const population = [...movie.people.values()]
const keys = movie.questions.map((q) => q.slug)
for (const [i, a] of keys.entries()) {
  for (const [j, b] of keys.entries()) {
    if (i >= j) continue
    for (const c of keys.slice(j + 1)) {
      total++
      const pairs = [
        [a, b],
        [a, c],
        [b, c],
      ]
      if (!pairs.every((pair) => population.some((v) => pair.every((q) => v.signals.has(q))))) continue
      pairwise++
      const qs = [a, b, c]
      if (population.some((v) => qs.every((q) => v.signals.has(q)))) continue
      gaps++
      assert.ok(hidden.has(distinct(qs)))
    }
  }
}
assert.deepEqual([total, pairwise, gaps], [study.total, study.pairwise, study.triples.length])

const two = pairStudy(catalog)
for (const s of two.subjects) {
  const eligible = [...s.t.people.values()].filter((v) => s.t.key !== 'game' || v.game?.max >= 2)
  const count = (qs) => eligible.filter((v) => qs.every((q) => v.signals.has(q))).length
  for (const g of s.gaps) {
    assert.equal(count(g.qs), 0)
    if (g.changed) {
      assert.equal(g.qs.filter((q, i) => q !== g.changed[i]).length, 1)
      assert.equal(count(g.changed), g.count)
    } else
      assert.equal(
        rank(
          s.t,
          g.qs.map((q) => ({ q }))
        ).changes.length,
        0
      )
  }
}
const origin = 'https://differ.brian-dev.cloud'
const urls = [...sitemap(catalog, origin).matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => new URL(m[1]))
const catalogPages = new Set(
  Object.values(catalog).flatMap((t) => [...t.people.values()].map((e) => entityUrl(t, e)))
)
const categoryPages = new Set(
  Object.values(catalog)
    .flatMap((t) => t.questions.map((q) => q.category))
    .filter(Boolean)
)
// Compare every film letter against both original rows, even the lower
// totals. Reconstruct each total from the model records independently.
const letters = ticketDeck(catalog.movie)
const letterPages = new Map()
const uniqueTitles = new Set()
for (const pair of letters.pairs) {
  const signature = pair.movies.map((m) => m.slug).sort().join('/')
  assert.ok(!uniqueTitles.has(signature), signature)
  uniqueTitles.add(signature)
  letterPages.set(ticketPath(pair), pair)
  assert.ok(pair.questions[0].slug !== pair.questions[1].slug)
  assert.equal(pair.questions[0].category, pair.questions[1].category)
  let flips = 0
  for (const [i, q] of pair.questions.entries()) {
    const original = data.questions[q.slug]
    assert.equal(original.week, data.week)
    assert.equal(q.text, original.text)
    assert.equal(q.category, original.category)
    const hits = []
    for (const m of pair.movies) {
      const [record] = original.items.filter((r) => r.name === m.original && r.slug === m.slug)
      assert.equal(record.d, 24)
      assert.ok(record.n > 0)
      hits.push(record.by.reduce((sum, [, n]) => sum + n, 0))
      assert.equal(record.n, hits.at(-1))
    }
    assert.deepEqual(hits, q.counts)
    assert.ok(hits[i] - hits[1 - i] >= 4)
  }
  if (pair.proof) {
    for (const ai of aiServices) {
      const row = pair.proof.rows.find((r) => r.name === ai)
      const cells = pair.questions.map((q) => pair.movies.map((movie) => {
        const entry = data.questions[q.slug].items.find((m) => m.slug === movie.slug)
        return entry.by.filter(([service]) => aiName(service) === ai)
          .reduce((sum, [, n]) => sum + n, 0)
      }))
      const [[a, b], [c, d]] = cells
      const reversed = (a > b && c < d) || (a < b && c > d)
      assert.equal(row.reversed, reversed)
      assert.deepEqual(row.cells, cells)
      if (reversed) flips++
    }
    assert.equal(flips, pair.proof.flips)
  }
}
const rendered = new Set(),
  linked = new Set(),
  raster = new Set()
const images = new Set(),
  titles = new Set(),
  descriptions = new Set()
let questionPages = 0,
  entityPages = 0,
  questionLinks = 0,
  generated = 0
for (const url of urls) {
  const page = pageFor(catalog, url)
  rendered.add(url.pathname + url.search)
  assert.ok(!page.private && !page.status, url.pathname)
  const html = frame({ ...page, week: data.week }, origin)
  assert.ok(!html.includes('noindex') && !html.includes('undefined'), url.pathname)
  assert.ok(html.includes('href="' + url.href + '"'), url.pathname)
  assert.ok(html.includes('출처: GenRank.com') && html.includes(data.week), url.pathname)
  const { hash, desc, share, title, art } = pageMeta(page)
  assert.ok(desc && title && share)
  const genrank = 'https://www.genrank.com/ko-kr/'
  if (letterPages.has(url.pathname)) {
    const pair = letterPages.get(url.pathname)
    const payload = JSON.parse(html.split('id="mt-data">')[1].split('</script>')[0])
    assert.deepEqual(payload.pair, pair)
    assert.equal(payload.week, data.week)
    for (const m of pair.movies) assert.ok(page.body.includes(genrank + 'e/' + encodeURIComponent(m.slug)))
    for (const q of pair.questions) {
      assert.ok(page.body.includes(genrank + 'q/' + q.slug))
      assert.ok(page.body.includes(genrank + 'c/' + q.category))
    }
    assert.ok(page.body.includes('id="sources"') && page.body.includes('GenRank API'))
  }
  if (quizzes.has(url.pathname)) {
    const p = quizzes.get(url.pathname)
    assert.ok(page.body.includes(genrank + 'q/' + p.sheet.q.slug))
    for (const e of [p.anchor, ...p.choices]) assert.ok(page.body.includes(genrank + 'e/' + encodeURIComponent(e.slug)))
    assert.equal((page.body.match(/data-film-pick=/g) || []).length, 3)
    assert.ok(page.body.includes(data.week))
    const next = nextFilm(catalog.movie, p)
    const config = verifyFilmData(page, url)
    assert.equal(config.next, next ? filmPath(next.anchor.slug) : '')
    assert.equal(!!config.continuation, next?.anchor.slug === p.choices[config.answer.correct].slug)
    quizzes.delete(url.pathname)
  }
  if (seenPairs.has(url.pathname)) {
    const pair = seenPairs.get(url.pathname)
    for (const game of [pair.first, pair.second])
      assert.ok(html.includes(genrank + 'e/' + encodeURIComponent(game.slug)))
    for (const record of [pair.story.before, pair.story.after])
      assert.ok(html.includes(genrank + 'q/' + record.q.slug))
    assert.equal((page.body.match(/<th scope="row"><span class="ai-name">/g) || []).length, 6)
    assert.ok(page.body.includes('GenRank API') && page.body.includes(data.week))
  }
  if (url.pathname === '/discover') {
    const pairs = page.body.split('<section id="pairs">')[1].split('<details')[0]
    assert.ok(pairs.includes(data.week) && pairs.includes('출처: GenRank.com'))
    for (const category of categoryPages) assert.ok(pairs.includes(genrank + 'c/' + category), category)
    assert.ok(title.includes(data.week))
  }
  if (url.pathname === '/arcade/telepathy') {
    const guide = page.body.split('id="score-guide"')[1]
    const results = [...guide.matchAll(/<li>([\s\S]*?)<\/li>/g)].map(([, body]) => verifyContrast(body))
    assert.equal(results.length, contrasts.length)
    assert.deepEqual(new Set(results), new Set(byCard.keys()))
    if (results.length) assert.ok(guide.includes(comparable.length + '장') && guide.includes('>' + results.length + '장<'))
  }
  if (url.pathname === '/arcade') {
    if (films.list.length) verifyFilmData(page, url)
    const previews = [...page.body.matchAll(/<article data-score-example[^>]*>([\s\S]*?)<\/article>/g)]
    assert.equal(previews.length, new Set(contrasts.map((e) => e.topic)).size)
    for (const [, body] of previews) verifyContrast(body)
    assert.ok(page.body.includes(data.week) && page.body.includes('출처: GenRank.com'))
    assert.ok(page.body.includes('href="/quiz"') && page.body.includes('https://www.genrank.com/ko-kr/q/'))
    assert.ok(title.includes(data.week))
  }
  if (url.pathname === '/weekend' && movieNight(movie)) {
    const hero = page.body.split('class="night-copy"')[1].split('class="bill-wrap"')[0]
    assert.ok(hero.includes(data.week) && hero.includes('출처: GenRank.com'))
    for (const q of movieNight(movie).qs) assert.ok(hero.includes(genrank + 'q/' + q))
    assert.ok(title.includes(data.week))
  }
  if (url.pathname.startsWith('/e/movie/')) {
    const key = decodeURIComponent(url.pathname.split('/').pop())
    if (films.pool.has(key)) {
      assert.ok(page.body.includes('href="' + filmPath(key) + '"'))
      assert.ok(page.body.includes('href="/film?title=' + encodeURIComponent(key) + '"'))
    }
  }
  if (url.pathname.startsWith('/q/')) {
    const first = films.list.find((p) => p.sheet.q.slug === url.pathname.slice(3))
    if (first) assert.ok(page.body.includes('href="' + filmPath(first.anchor.slug) + '"'))
  }
  if (url.pathname.startsWith('/e/') || url.pathname.startsWith('/q/')) {
    for (const [, body] of page.body.matchAll(/<article>([\s\S]*?)<\/article>/g)) {
      const ref = body.match(/href="\/(q|e)\/(?:[^/"]+\/)?([^"/?]+)"/)
      if (!ref) continue
      assert.ok(body.includes(genrank + ref[1] + '/' + ref[2]), url.href + ' → ' + ref[2])
      assert.ok(body.includes(data.week), url.href)
    }
  }
  if (url.pathname === '/join') assert.ok(html.includes('id="join-form"'))
  if (url.pathname.startsWith('/new/')) assert.ok(html.includes('id="room-title"'))
  if (url.pathname.startsWith('/c/'))
    assert.ok(html.includes('https://www.genrank.com/ko-kr' + url.pathname))
  if (url.pathname.startsWith('/q/'))
    for (const match of page.body.matchAll(/href="(\/e\/[^"]+)"/g)) linked.add(match[1])
  assert.ok(!titles.has(title), title + ' ' + url.href)
  assert.ok(!descriptions.has(desc), desc + ' ' + url.href)
  assert.ok(!images.has(share), share + ' ' + url.href)
  images.add(share)
  titles.add(title)
  descriptions.add(desc)
  if (url.pathname.startsWith('/q/')) {
    questionPages++
    assert.ok(html.includes('https://www.genrank.com/ko-kr' + url.pathname))
  }
  if (url.pathname.startsWith('/e/')) {
    entityPages++
    assert.ok(html.includes('https://www.genrank.com/ko-kr/e/' + url.pathname.split('/').pop()))
  }
  questionLinks += (html.match(/href="https:\/\/www.genrank.com\/ko-kr\/q\//g) || []).length
  if (process.argv.includes('--cards')) {
    const dir = join(dataDir, 'cards')
    const bytes = await readFile(
      hash ? join(dir, hash + '.png') : new URL('../public' + share.split('?')[0], import.meta.url)
    ).catch((error) => {
      if (!rollover || !hash || error.code !== 'ENOENT') throw error
      onDemand++
      return newCover(dir, art, page.title || 'THE ONE')
    })
    const digest = createHash('sha256').update(bytes).digest('hex')
    assert.ok(!raster.has(digest), 'Duplicate PNG for ' + url.href)
    raster.add(digest)
    assert.ok(bytes.subarray(1, 4).toString() === 'PNG')
    assert.equal(bytes.readUInt32BE(16), page.video?.width || 1200)
    assert.equal(bytes.readUInt32BE(20), page.video?.height || 630)
    if (hash) generated++
  }
}
for (const path of seenPairs.keys()) assert.ok(rendered.has(path), path)
for (const path of letterPages.keys()) assert.ok(rendered.has(path), path)
assert.ok(rendered.has('/') && rendered.has('/arcade'))
assert.ok(rendered.has('/ticket') && !rendered.has('/ticket/mail'))
assert.deepEqual(linked, catalogPages)
for (const path of catalogPages) assert.ok(rendered.has(path), path)
for (const slug of categoryPages) assert.ok(rendered.has('/c/' + slug), slug)
if (rollover && process.argv.includes('--cards')) {
  assert.ok(onDemand > 0)
  // Exercise the HTTP path that a crawler sees if this week has no offline PNG yet.
  const dir = await mkdtemp(join(tmpdir(), 'igyeon-cards-'))
  const rooms = openRooms(':memory:')
  const server = makeServer({ catalog: () => catalog, snapshot: data }, rooms, origin, dir)
  try {
    await symlink(resolve(dataDir, 'cards', 'lettering'), join(dir, 'lettering'), 'dir')
    server.listen(0, '127.0.0.1')
    await once(server, 'listening')
    const base = 'http://127.0.0.1:' + server.address().port
    const path = entityUrl(movie, movie.people.get('synthetic'))
    const { share, hash, art } = pageMeta(pageFor(catalog, new URL(path, origin)))
    const page = await fetch(base + path)
    assert.equal(page.status, 200)
    assert.ok((await page.text()).includes(origin + share))
    const getPng = async (url) => {
      const r = await fetch(base + url)
      assert.equal(r.status, 200)
      assert.equal(r.headers.get('content-type'), 'image/png')
      return Buffer.from(await r.arrayBuffer())
    }
    const rendered = await getPng(share)
    assert.notDeepEqual(rendered, await getPng('/share/' + art + '.png'))
    assert.deepEqual(rendered, await readFile(join(dir, hash + '.png')))
    assert.deepEqual(rendered, await getPng(share))
    const covers = await readdir(dir)
    const ids = [...movie.people.values()].slice(0, 2).map((v) => v.slug)
    const received = await getPng(
      '/pair-cover/movie.png?' + new URLSearchParams(ids.map((id) => ['pick', id]))
    )
    assert.notDeepEqual(received, rendered)
    assert.deepEqual(await readdir(dir), covers)
    console.log('HTTP new title rendered and cached, private plan not persisted')
  } finally {
    server.close()
    server.closeAllConnections()
    rooms.close()
    await rm(dir, { recursive: true, force: true })
  }
}
assert.equal(quizzes.size, 0)
assert.equal(images.size, urls.length)
assert.equal(titles.size, urls.length)
assert.equal(descriptions.size, urls.length)
assert.equal(questionPages, keysOfCatalog(catalog).size)
function keysOfCatalog(all) {
  return new Set(Object.values(all).flatMap((t) => t.questions.map((q) => q.slug)))
}
console.log(
  JSON.stringify(
    {
      week: data.week,
      simulated: rollover,
      onDemand,
      letters: { ...letters.stats, flips: Array.from({ length: 7 }, (_, n) =>
        letters.pairs.filter((p) => p.proof?.flips === n).length) },
      filmQuiz: {
        titles: films.list.length, questions: films.sheets.size, variants, contrasts: filmContrasts,
        wrongChoices: variants * 2, replyCount, bothCount, choiceGroups: choiceGroups.size, allThree,
        rotation: rotation.size, continuations,
      },
      film: { total, pairwise, gaps, twoWeekChoices: countPairs(movieNight(movie)?.plans || []) },
      categories: categoryPages.size,
      distinctFiles: raster.size,
      pairs: { checked: two.total, gaps: two.gaps, alternatives: two.solved },
      duo: { pairs: seenPairs.size, flips, unanimous, replays: publicReplays.size },
      scoreCards: { compared: comparable.length, contrasts: contrasts.length },
      publicPages: urls.length,
      questionPages,
      entityPages,
      questionLinks,
      generated,
      images: images.size,
      titles: titles.size,
      descriptions: descriptions.size,
    },
    null,
    2
  )
)
