import { test } from 'node:test'
import assert from 'node:assert/strict'
import { once } from 'node:events'
import { readFile } from 'node:fs/promises'
import { createCatalog } from '../match.js'
import {
  TYPES,
  catalogReport,
  buildWeeklyQuiz,
  publicQuiz,
  scoreQuiz,
  scoreBitmask,
  typePrescriptions,
  exploreItems,
  crewReport,
  crewPromiseSpec,
} from '../diagnosis-classic.js'
import { openRooms } from '../rooms.js'
import { makeServer } from '../server.js'
import { topics } from '../topics.js'

const realSnapshot = JSON.parse(await readFile(new URL('../data/index.json', import.meta.url), 'utf8'))
const site = 'https://example.org'

test('live snapshot computes 6-AI report, 10 dynamic VS rounds, and reaches all 12 types across 1024 bitmasks', () => {
  const catalog = createCatalog(realSnapshot)
  const report = catalogReport(catalog)
  assert.equal(report.week, realSnapshot.week)
  assert.ok(report.totalModels >= 5)
  assert.ok(Number(report.soloPct) > 50)
  assert.ok(report.obsessCount > 50)
  assert.ok(report.deepCount > 1000)
  assert.ok(report.diffs.outing.count > 0)
  assert.ok(report.diffs.movie.count > 0)
  assert.ok(report.diffs.game.count > 0)

  const rounds = buildWeeklyQuiz(catalog)
  assert.equal(rounds.length, 10)
  const pub = publicQuiz(catalog)
  assert.equal(pub.rounds.length, 10)
  for (const r of pub.rounds) {
    assert.equal(r.options.length, 2)
    assert.equal(r.options[0].n, undefined)
    assert.equal(r.options[0].by, undefined)
    assert.equal(r.options[0].role, undefined)
  }

  const allA = scoreBitmask(catalog, 0)
  const allB = scoreBitmask(catalog, 1023)
  assert.ok(allB.hongdaeScore > allA.hongdaeScore + 50)
  assert.equal(allB.totalRounds, 10)
  assert.equal(allB.report.length, 10)
  assert.ok(allB.prescriptions.length === 4)

  const reached = new Set()
  for (let mask = 0; mask < 1024; mask++) {
    const res = scoreBitmask(catalog, mask)
    assert.ok(res.hongdaeScore >= 4 && res.hongdaeScore <= 99)
    assert.ok(res.doctorAi && res.aiAffinity.length >= 5)
    reached.add(res.type.slug)
  }
  assert.equal(reached.size, TYPES.length)

  for (const t of TYPES) {
    const rx = typePrescriptions(catalog, t.slug)
    assert.equal(rx.length, 4, t.slug)
  }
})

test('minimal synthetic catalog degrades gracefully without crashing or undefined output', () => {
  const [q1, q2] = Object.keys(topics.movie.questions)
  const snap = {
    week: '2026-12-20',
    questions: {
      [q1]: {
        slug: q1,
        text: '질문1?',
        from: '2026-11-29',
        items: [
          { id: 'm1', slug: 'm1', name: '영화1', n: 3, d: 4, by: [['ModelA', 3, 4]] },
          { id: 'm2', slug: 'm2', name: '영화2', n: 1, d: 4, by: [['ModelA', 1, 4]] },
        ],
      },
      [q2]: {
        slug: q2,
        text: '질문2?',
        from: '2026-11-29',
        items: [
          { id: 'm1', slug: 'm1', name: '영화1', n: 4, d: 4, by: [['ModelA', 4, 4]] },
          { id: 'm3', slug: 'm3', name: '영화3', n: 1, d: 4, by: [['ModelA', 1, 4]] },
        ],
      },
    },
  }
  const catalog = createCatalog(snap)
  const rounds = buildWeeklyQuiz(catalog)
  assert.equal(rounds.length, 10)
  const res = scoreQuiz(catalog, Array(10).fill(0))
  assert.ok(res && res.type && res.prescriptions.length >= 1)
  const exp = exploreItems(catalog, { tier: 'obsess' })
  assert.ok(Array.isArray(exp.items))
})

test('HTTP diagnosis, reactions, and crew-to-room promise lifecycle work end-to-end', async (t) => {
  const catalog = createCatalog(realSnapshot)
  const rooms = openRooms(':memory:')
  const store = { catalog: () => catalog, snapshot: realSnapshot }
  const server = makeServer(store, rooms, site)
  server.listen(0, '127.0.0.1')
  await once(server, 'listening')
  t.after(() => {
    server.close()
    rooms.close()
  })
  const base = 'http://127.0.0.1:' + server.address().port
  const get = (path, headers) => fetch(base + path, { headers })
  const post = (path, body, headers = {}) =>
    fetch(base + path, {
      method: 'POST',
      headers: { origin: site, 'Content-Type': 'application/json', ...headers },
      body: JSON.stringify(body),
    })

  // Static assets & CSP check
  for (const asset of ['/quiz.css', '/quiz.js']) {
    const res = await get(asset)
    assert.equal(res.status, 200)
  }

  // Public pages render cleanly without inline style attributes
  for (const path of ['/', '/arcade', '/weekend', '/quiz', '/types', '/type/global-hongdae', '/explore']) {
    const res = await get(path)
    assert.equal(res.status, 200, path)
    const html = await res.text()
    assert.ok(!html.includes('style="'), path + ' has inline style')
    assert.ok(!html.includes('undefined'), path + ' contains undefined')
    assert.ok(!html.includes('noindex'), path + ' should be indexable')
    assert.ok(html.includes('출처: GenRank.com'), path)
  }

  // Quiz API & scoring
  const quiz = await (await get('/api/quiz?v=1')).json()
  assert.equal(quiz.rounds.length, 10)
  assert.equal((await post('/api/quiz/score?v=1', { week: '2026-01-01', choices: Array(10).fill(0) })).status, 409)

  // Choose role B for all rounds
  const allBChoices = buildWeeklyQuiz(catalog).map((r) => r.options.findIndex((o) => o.role === 'B'))
  const scoreRes = await post('/api/quiz/score?v=1', { week: quiz.week, choices: allBChoices })
  assert.equal(scoreRes.status, 200)
  const scored = await scoreRes.json()
  assert.equal(scored.mask, 1023)
  assert.equal(scored.type.slug, 'deep-diver')
  assert.equal(scored.stats.total, 1)

  // Personal result page is noindex and includes 10-round scorecard
  const personalHtml = await (await get(`/type/${scored.type.slug}?r=1023&w=${quiz.week}`)).text()
  assert.ok(personalHtml.includes('noindex'))
  assert.ok(personalHtml.includes('내가 고른 답 10개 다시 보기'))
  assert.doesNotMatch(personalHtml, /진단서|홍대병|실패 확률/)
  assert.match(personalHtml, /이전 취향 테스트 · 10문항/)
  assert.match(personalHtml, /이번 주의 12문항/)
  assert.match(personalHtml, /이전 테스트 결과 1건 중 1건/)
  assert.equal((personalHtml.match(/class="scorecard-item/g) || []).length, 10)

  // Reactions API
  const rx = scored.prescriptions[0]
  const reactRes = await post('/api/react', { week: quiz.week, topic: rx.topic, slug: rx.slug, vote: 'keep' })
  assert.equal(reactRes.status, 200)
  assert.deepEqual(await reactRes.json(), { keep: 1, pass: 0 })

  // Crew create -> join -> report -> promise room bridge
  const createdRes = await post('/api/crews?v=1', {
    week: quiz.week,
    title: '주말 테스트팟',
    nickname: '철수',
    mask: 1023,
  })
  assert.equal(createdRes.status, 201)
  const created = await createdRes.json()
  assert.ok(created.code && created.memberKey)

  const joinRes = await post(`/api/crews/${created.code}/join?v=1`, {
    nickname: '영희',
    mask: 0,
  })
  assert.equal(joinRes.status, 200)
  const joined = await joinRes.json()
  assert.equal(joined.crew.members.length, 2)
  assert.equal(joined.report.stageCounts.terminal, 1)
  assert.equal(joined.report.stageCounts.mainstream, 1)
  assert.match(joined.report.verdict, /이번 주와 다음 주에 번갈아/)
  assert.equal(joined.report.bestPair.overlap, undefined)

  // Check robots.txt disallows /crew/
  const robots = await (await get('/robots.txt')).text()
  assert.ok(robots.includes('Disallow: /crew/'))

  // Promise creates a real consensus room
  const promRes = await post(`/api/crews/${created.code}/promise`, { topic: 'movie' })
  assert.equal(promRes.status, 200)
  const prom = await promRes.json()
  assert.ok(prom.roomCode && prom.key)
  const roomView = await (await get(`/api/rooms/${prom.roomCode}`, { Authorization: 'Bearer ' + prom.key })).json()
  assert.equal(roomView.topic, 'movie')
  assert.equal(roomView.size, 2)
  assert.equal(roomView.owner, true)

  // Calling promise again reuses the active room
  const promAgain = await (await post(`/api/crews/${created.code}/promise`, { topic: 'movie' })).json()
  assert.equal(promAgain.roomCode, prom.roomCode)
  assert.equal(promAgain.reused, true)

  // Helper check
  const spec = crewPromiseSpec(catalog, joined.crew.members, 'outing')
  assert.equal(spec.size, 2)
  assert.equal(crewReport(joined.crew.members).count, 2)
})
