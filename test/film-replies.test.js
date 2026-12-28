import assert from 'node:assert/strict'
import { test } from 'node:test'
import { createCatalog } from '../match.js'
import { filmAnswer, filmBook, filmReplies, filmReplyViews, filmSpec, resolveFilm } from '../film-quiz.js'
import { aiServices } from '../public/ai.js'

const week = '2026-12-27'
const slug = 'film-korean-best-general-6'
const dates = ['2026-12-06', '2026-12-13', '2026-12-20', week]
const original = { week, slug, anchor: '강', choices: ['산', '바다', '들'], correct: 0 }

function movieData(extra = {}) {
  const hits = {
    강: [0, 3, 4, 9, 11],
    산: [0, 1, 2],
    바다: [6, 7, 8],
    들: [3, 4, 23],
    모호: [0, 6, 23, 11, 12],
    '산 시리즈': [1, 2, 23, 12, 13],
    ...extra,
  }
  const items = Object.entries(hits).map(([name, list]) => ({
    name, id: name, slug: name, n: list.length, d: 24,
    by: aiServices.map((ai, i) => [ai, list.filter((n) => n % 6 === i).length, 4]),
  }))
  return createCatalog({
    week, questions: { [slug]: { week, slug, from: dates[0], text: '가족 영화 추천', items } },
    answerWeeks: dates.map((date, n) => ({
      slug, week: date,
      services: aiServices.map((_, i) => Object.keys(hits).filter((k) => hits[k].includes(n * 6 + i))),
    })),
  }).movie
}

const alternatives = { 숲: [6, 0, 1, 10], 호수: [23], 자주: [6, 0, 1, 3, 4, 15, 16] }

test('a reply changes only the anchor and proves the new single match with the original records', () => {
  const movie = movieData(alternatives)
  const quiz = resolveFilm(movie, original)
  const replies = filmReplies(quiz)
  // 숲 gives three different counts despite fewer appearances than 자주.
  // 호수 occurs only once, in the last answer of the fourth week.
  assert.deepEqual(replies.map((r) => r && r.anchor.slug), [null, '숲', '호수'])
  assert.deepEqual(replies[1].choices.map((c) => c.joint), [[0, 1], [6], []])
  assert.deepEqual(replies[2].choices.map((c) => c.joint), [[], [], [23]])
  for (const correct of [1, 2]) {
    const reply = replies[correct]
    assert.equal(reply.sheet, quiz.sheet)
    const spec = { ...original, anchor: reply.anchor.slug, correct }
    assert.deepEqual(filmSpec(movie, reply), spec)
    assert.deepEqual(filmAnswer(resolveFilm(movie, spec)), filmAnswer(reply))
  }
  const views = filmReplyViews(quiz)
  assert.equal(views[0], null)
  assert.deepEqual(views[1], { anchor: { slug: '숲', name: '숲', n: 4 }, answer: filmAnswer(replies[1]) })
  assert.deepEqual(views[2].answer, { correct: 2, hits: [[], [], [{ ai: aiServices[5], week }]] })
  assert.deepEqual(quiz.choices.map((c) => c.joint), [[0], [], [3, 4]])
  assert.deepEqual(filmSpec(movie, quiz), original)
})

test('ties use the latest week, independent of AI order and choice order', () => {
  const movie = movieData({ 호수: [23], 강변: [0, 1, 6, 11], 달빛: [0, 1, 6, 20], 별빛: [0, 1, 6, 22] })
  const anchors = (quiz) => filmReplies(quiz).map((r) => r && r.anchor.slug)
  const first = anchors(resolveFilm(movie, original))
  assert.deepEqual(first, [null, '달빛', '호수'])
  const shuffled = resolveFilm(movie, { ...original, choices: ['바다', '들', '산'], correct: 2 })
  assert.deepEqual(anchors(shuffled), [first[1], first[2], null])
  assert.deepEqual(anchors(resolveFilm(movie, original)), first)
})

test('ambiguous matches, retired anchors and retired choices cannot start a new invitation', () => {
  const none = [null, null, null]
  assert.deepEqual(filmReplies(resolveFilm(movieData(), original)), none)
  const old = resolveFilm(movieData(alternatives), { ...original, choices: ['산', '바다', '산 시리즈'] })
  assert.equal(filmAnswer(old).correct, 0)
  assert.deepEqual(filmReplyViews(old), none)
})

test('book totals count the possible replies across every variant, including singletons', () => {
  const movie = movieData(alternatives)
  const book = filmBook(movie)
  let replyCount = 0, bothCount = 0
  for (const variants of book.pool.values()) for (const quiz of variants) {
    const spec = filmSpec(movie, quiz)
    const possible = spec.choices.map((_, correct) => correct !== spec.correct &&
      quiz.sheet.candidates.some(({ slug: anchor }) => Boolean(resolveFilm(movie, { ...spec, anchor, correct }))))
    assert.deepEqual(filmReplies(quiz).map(Boolean), possible)
    const count = possible.filter(Boolean).length
    replyCount += count
    if (count === 2) bothCount++
  }
  assert.ok(replyCount > 0 && bothCount > 0)
  assert.equal(book.replyCount, replyCount)
  assert.equal(book.bothCount, bothCount)
  const empty = filmBook({})
  assert.equal(empty.replyCount, 0)
  assert.equal(empty.bothCount, 0)
})
