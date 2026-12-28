import { once } from 'node:events'
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { createCatalog } from '../match.js'
import { filmAnswer, filmBook, dailyFilm, nextFilm, filmClue, filmFace, filmPath, filmSpec, authoredFilm, resolveFilm, sharedAppearances } from '../film-quiz.js'
import { aiServices } from '../public/ai.js'
import { makeServer } from '../server.js'
import { openRooms } from '../rooms.js'

const week = '2026-12-27'
const slug = 'film-korean-best-general-6'
const dates = ['2026-12-06', '2026-12-13', '2026-12-20', week]
const seed = 'A'.repeat(32)
function data() {
  const hits = {
    '강': [0, 1, 2, 3, 4, 5],
    '바다': [6, 7, 8],
    '산': [1, 9, 13],
    '들': [3, 4, 5],
  }
  const items = Object.entries(hits).map(([name, list]) => ({
    name, id: name, slug: name, n: list.length, d: 24,
    by: aiServices.map((ai, i) => [ai, list.filter((n) => n % 6 === i).length, 4]),
  }))
  return {
    week, questions: { [slug]: { week, slug, from: dates[0], text: '가족 영화 추천', items } },
    answerWeeks: dates.map((date, n) => ({
      slug, week: date,
      services: aiServices.map((_, i) => Object.keys(hits).filter((k) => hits[k].includes(n * 6 + i))),
    })),
  }
}

test('equal recommendation counts give different results on the same question, week and service', () => {
  const movie = createCatalog(data()).movie
  const p = filmBook(movie).pool.get('강')[0]
  assert.ok(p.uniform)
  assert.deepEqual(p.choices.map((c) => c.n), [3, 3, 3])
  const a = filmAnswer(p)
  assert.equal(p.choices[a.correct].slug, '산')
  assert.deepEqual(a.hits[a.correct], [{ ai: aiServices[1], week: dates[0] }])
  assert.deepEqual(a.hits.map((list) => list.length).sort(), [0, 1, 3])
  const clues = filmClue(p)
  assert.equal(clues.length, 6)
  assert.equal(clues.filter((r) => r.also.includes(a.correct)).length, 1)
  assert.ok(!('correct' in filmFace(movie, p)))
  assert.deepEqual(filmSpec(movie, resolveFilm(movie, filmSpec(movie, p))), filmSpec(movie, p))
  const saved = authoredFilm(movie, '강', 0, seed)
  assert.deepEqual(saved, authoredFilm(movie, '강', 0, seed))
  assert.equal(resolveFilm(movie, { ...saved, correct: (saved.correct + 1) % 3 }), undefined)
  assert.equal(authoredFilm(movie, '강', 0, ['x']), undefined)
  assert.equal(authoredFilm(movie, '강', -1, seed), undefined)
  assert.equal(resolveFilm(movie, { ...saved, week: dates[0] }), undefined)
})

test('the next question visits every eligible title once and preserves existing links with older labels', () => {
  const snapshot = data()
  const top = snapshot.questions[slug].items[2]
  for (const name of ['LG U+ (영상 시청 서비스)', 'Apple TV app', '산 시리즈', '〈호수〉', '골짜기']) {
    snapshot.questions[slug].items.push({ ...top, name, slug: name, id: name })
    for (const row of snapshot.answerWeeks) for (const items of row.services) {
      if (items.includes('산')) items.push(name)
    }
  }
  const movie = createCatalog(snapshot).movie
  const book = filmBook(movie)
  const first = dailyFilm(movie, '2026-12-28')
  assert.ok(book.list.length >= 3)
  assert.equal(book.list[0], first)
  assert.equal(dailyFilm(movie, '2026-12-29'), nextFilm(movie, first))
  const seen = new Set()
  let current = first
  for (let i = 0; i < book.list.length; i++) {
    assert.ok(!seen.has(current.anchor.slug))
    seen.add(current.anchor.slug)
    current = nextFilm(movie, current)
  }
  assert.equal(current, first)
  assert.ok(book.pool.get('〈호수〉').every((q) => q.anchor.name === '호수'))
  for (const list of book.pool.values()) for (const p of list) {
    for (const m of [p.anchor, ...p.choices]) assert.doesNotMatch(m.name, /LG U|Apple TV|시리즈/)
  }
  const old = resolveFilm(movie, { week, slug, anchor: '강', choices: ['바다', 'Apple TV app', '들'], correct: 1 })
  assert.equal(filmAnswer(old).correct, 1)
  assert.ok(book.contrasts > 0 && book.total >= book.contrasts)
})

test('missing, ambiguous or inconsistent measurements cannot become a quiz', () => {
  for (const change of [
    (s) => s.answerWeeks.pop(),
    (s) => s.answerWeeks.push(s.answerWeeks[0]),
    (s) => s.answerWeeks[0].services.pop(),
    (s) => { s.answerWeeks[0].services[0] = null },
    (s) => { s.questions[slug].from = dates[1] },
    (s) => { s.questions[slug].items[0].n++ },
    (s) => { s.questions[slug].items[1].by[0][1]++ },
    (s) => { s.questions[slug].items[1].name = '강' },
  ]) {
    const s = data()
    change(s)
    assert.equal(filmBook(createCatalog(s).movie).list.length, 0)
  }
})

test('quiz links expose neither a key nor a result until the person answers, including across weekly updates', async (t) => {
  const snapshot = data()
  const original = createCatalog(snapshot)
  let current = original
  const rooms = openRooms(':memory:')
  const site = 'https://example.org'
  const store = { snapshot, catalog: () => current, programme: (date) => date === week ? original : undefined }
  const server = makeServer(store, rooms, site)
  server.listen(0, '127.0.0.1')
  await once(server, 'listening')
  t.after(() => { server.close(); rooms.close() })
  const path = 'http://127.0.0.1:' + server.address().port
  const call = (p, key, body) => fetch(path + p, {
    method: body ? 'POST' : 'GET', headers: { origin: site, 'Content-Type': 'application/json',
      ...(key ? { Authorization: 'Bearer ' + key } : {}) },
    body: body && JSON.stringify(body),
  })
  const form = { week, title: '강', variant: 0, requestId: seed }
  const visible = original.movie && filmBook(original.movie).pool.get(form.title)[0]
  form.question = visible.sheet.q.slug
  form.choices = visible.choices.map((item) => item.slug).reverse()
  assert.equal((await call('/api/film', null, { ...form, choices: ['a', 'b', 'c'] })).status, 409)
  assert.equal((await call('/api/film', null, { ...form, question: 'changed' })).status, 409)
  const response = await call('/api/film', null, form)
  assert.equal(response.status, 201)
  const { key, id } = await response.json()
  const api = '/api/film/' + id
  const share = '/film/share/' + id
  const guest = 'z'.repeat(32)
  const page = await call(share)
  assert.equal(page.headers.get('Cache-Control'), 'no-store')
  const html = await page.text()
  assert.ok(!html.includes(key) && !html.includes('"answer":') && !html.includes('"correct":'))
  assert.match(html, /noindex/)
  const preview = await (await call(api, guest)).json()
  assert.deepEqual([preview.pick, preview.counts, preview.answer], [null, null, undefined])
  assert.ok(!JSON.stringify(preview).includes(key))
  assert.ok((await (await call(api + '?clue=1')).json()).clue.length > 0)
  const owner = await (await call(api, key)).json()
  const vote = { action: 'pick', index: owner.answer.correct }
  assert.equal((await call(api, key, vote)).status, 403)
  current = createCatalog({ ...snapshot, week: '2027-01-03', answerWeeks: [] })
  assert.equal((await call('/api/film', null, form)).status, 409)
  assert.equal((await call(share)).status, 200)
  const result = await (await call(api, guest, vote)).json()
  assert.equal(result.pick, vote.index)
  assert.equal(result.counts[vote.index], 1)
  const after = await (await call(api, key)).json()
  assert.deepEqual(after.counts, result.counts)
  assert.equal((await (await call(api)).json()).counts, null)
  assert.equal((await call(api, guest, { action: 'close' })).status, 403)
  assert.equal((await call(api, key, { action: 'close' })).status, 200)
  assert.equal((await call(share)).status, 404)
  const replay = await call(filmPath('강') + '?week=' + week)
  assert.match(await replay.text(), /data-film="round"/)
})

test('the observation requires identical answers and a different pattern with the same total', () => {
  const snapshot = data()
  const measure = () => sharedAppearances(filmBook(createCatalog(snapshot).movie).sheets.get(slug))
  assert.equal(measure(), undefined)
  for (const name of ['바닷가', '물결']) {
    const source = snapshot.questions[slug].items[1]
    snapshot.questions[slug].items.push({ ...source, name, id: name, slug: name })
    for (const row of snapshot.answerWeeks) for (const list of row.services)
      if (list.includes(source.slug)) list.push(name)
  }
  const note = measure()
  assert.deepEqual(note.group.map((m) => m.slug).sort(), ['바다', '바닷가', '물결'].sort())
  assert.equal(note.apart, 3)
  assert.equal(note.rows.length, 24)
  assert.equal(note.rows.filter((r) => r.together).length, 3)
  assert.equal(note.rows.filter((r) => r.peer && !r.together).length, 3)
  assert.equal(note.rows[6].size, 3)
  snapshot.answerWeeks[1].services[0].pop()
  assert.equal(measure(), undefined)
})
