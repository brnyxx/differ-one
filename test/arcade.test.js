import { test } from 'node:test'
import assert from 'node:assert/strict'
import { randomUUID } from 'node:crypto'
import { once } from 'node:events'
import { readFile } from 'node:fs/promises'
import { DatabaseSync } from 'node:sqlite'
import { makeServer } from '../server.js'
import { createCatalog } from '../match.js'
import { pageFor, frame, pageMeta, sitemap } from '../pages.js'
import {
  TYPES, buildWeeklyQuiz, closestCodes, exploreItems, publicQuiz,
  scoreQuiz, scoreBitmask, crewReport, typePrescriptions,
} from '../diagnosis.js'
import { TYPES as formerTypes } from '../diagnosis-classic.js'
import { openArcade } from '../arcade-store.js'
import { openRooms, check } from '../rooms.js'
import { games, stampBonuses, gamePicks, quickRound } from '../public/arcade/games.js'

const snapshot = JSON.parse(await readFile(new URL('../data/index.json', import.meta.url)))
const catalog = createCatalog(snapshot)
const site = 'https://example.org'
const week = snapshot.week
const rounds = buildWeeklyQuiz(catalog)
const answers = (mask) => rounds.map((r, i) => r.options.findIndex((o) => o.role === (mask & (1 << i) ? 'B' : 'A')))

test('recommendations respect party size, time and the remaining free card packs', () => {
  const pass = { stamps: ['universe'], market: { daily: { opened: 3, day: week } } }
  const short = gamePicks('short', pass, week)
  assert.ok(short.length >= 2 && short.every((game) => quickRound(game, 30) && game.price === '무료'))
  assert.equal(short.at(-1).slug, 'universe')
  assert.equal(gamePicks('minute', pass, week).some((g) => ['gacha', 'toto', 'updown', 'futures'].includes(g.slug)), false)
  assert.ok(gamePicks('short', pass, '2026-12-27').some((g) => g.slug === 'gacha'))
  assert.ok(gamePicks('duo', pass, week).some((g) => g.slug === 'telepathy'))
  const solo = gamePicks('minute', pass, week).find((g) => g.slug === 'fingerprint')
  assert.equal(solo.href, '/arcade/fingerprint?mode=solo')
  assert.equal(solo.people, '1인')
  const duo = gamePicks('duo', pass, week).find((g) => g.slug === 'fingerprint')
  assert.equal(duo.href, '/arcade/fingerprint')
  assert.equal(duo.people, '1~2인')
  assert.ok(gamePicks('group', null, week).every((g) => g.people.endsWith('6인')))
})

test('12 ordered choices reach all 24 codes and preserve each question and alternative', () => {
  const publicData = publicQuiz(catalog)
  assert.equal(publicData.totalRounds, 12)
  assert.equal(publicData.week, week)
  assert.deepEqual(publicData, publicQuiz(createCatalog(snapshot)))
  assert.ok(publicData.rounds.every((r) => r.options.every((o) => !('role' in o || 'n' in o || 'by' in o))))
  for (const round of rounds) {
    const [a, b] = round.options.slice().sort((x, y) => x.role.localeCompare(y.role))
    assert.notEqual(a.id, b.id)
    assert.ok(a.n / a.d > b.n / b.d, round.prompt)
  }
  const reached = new Map()
  for (let mask = 0; mask < 4096; mask++) {
    const result = scoreQuiz(catalog, answers(mask))
    assert.equal(result.mask, mask)
    assert.ok(result.deviation >= 0 && result.deviation <= 100)
    assert.ok(result.variance >= 0 && result.variance <= .5)
    assert.equal(result.report.length, 12)
    assert.ok(result.report.every((s) => s.slug && s.otherQ && s.otherLabel && s.otherSlug))
    assert.ok(result.aiAffinity.every((m) => m.syncPct >= 0 && m.syncPct <= 100))
    assert.equal(result.prescriptions.length, 4)
    for (const p of result.prescriptions) {
      if (week === '2026-12-20') assert.ok(p.fromChoice)
      if (!p.fromChoice) continue
      const chosen = result.report[p.anchorRound - 1]
      assert.equal(p.anchorId, chosen.id)
      assert.equal(p.q, chosen.q)
      assert.equal(p.anchorN, chosen.n)
      assert.equal(p.anchorD, chosen.d)
      assert.notEqual(p.id, chosen.id)
      const candidate = catalog[p.topic].people.get(p.id)
      assert.equal(p.n, candidate.signals.get(p.q).n)
      if (p.topic === 'game') assert.ok(candidate.game?.max >= 2)
    }
    assert.equal(result.type.slug, TYPES[result.code - 1].slug)
    reached.set(result.code, (reached.get(result.code) || 0) + 1)
  }
  assert.equal(reached.size, 24, JSON.stringify([...reached]))
  assert.equal(scoreBitmask(catalog, 0).deviation, 0)
  assert.equal(scoreBitmask(catalog, 4095).deviation, 100)
  for (const mask of [4096, -1, 1.1, '4', NaN, null]) assert.equal(scoreBitmask(catalog, mask), null)
  for (const choices of [null, false, [], answers(0).slice(1), Array(12).fill(2), Array(12).fill('0')])
    assert.equal(scoreQuiz(catalog, choices), null)
})

test('code suggestions keep their source and the two code comparisons match an independent count', () => {
  const sets = new Set()
  const seen = new Set(rounds.flatMap((r) => r.options.map((o) => o.id)))
  for (const type of TYPES) {
    const picks = typePrescriptions(catalog, type.slug)
    assert.equal(new Set(picks.map((p) => p.topic)).size, 4)
    sets.add(picks.map((p) => p.id).join('|'))
    for (const p of picks) {
      const entry = catalog[p.topic].people.get(p.id)
      const signal = entry.signals.get(p.q)
      assert.equal(p.n, signal.n)
      assert.equal(p.d, signal.d)
      assert.ok(p.anchor && !seen.has(p.id))
      assert.ok(rounds.some((r) => r.options.some((o) => o.q === p.q)))
      if (p.topic === 'game') assert.ok(entry.game?.max >= 2)
    }
  }
  assert.equal(sets.size, 24)
  const masks = new Map(TYPES.map((t) => [t.code, []]))
  for (let i = 0; i < 4096; i++) masks.get(scoreBitmask(catalog, i).code).push(i)
  const shared = (a, b) => rounds.length - (a ^ b).toString(2).replaceAll('0', '').length
  for (const mask of [0, 1379, 4095, null]) {
    const code = mask == null ? 24 : scoreBitmask(catalog, mask).code
    const own = mask == null ? masks.get(code) : [mask]
    const scores = []
    for (const [other, group] of masks) {
      if (other === code) continue
      let total = 0
      for (const a of own) for (const b of group) total += shared(a, b)
      scores.push(total / (own.length * group.length))
    }
    const [near, far] = closestCodes(catalog, code, mask)
    assert.ok(Math.abs(Math.max(...scores) - near.matches) < 1e-10)
    assert.ok(Math.abs(Math.min(...scores) - far.matches) < 1e-10)
    assert.equal(new Set([code, near.type.code, far.type.code]).size, 3)
  }
})

test('group similarity compares choices from the same week, not only the two scores', () => {
  const member = (nickname, mask, score) => ({ nickname, mask, score, week, typeSlug: 'code-05' })
  const members = [member('하늘', 0, 40), member('바다', 4095, 40), member('별', 3, 33)]
  const report = crewReport(members, catalog)
  assert.equal(report.bestPair.overlap, 10)
  assert.equal(report.bestPair.b, '별')
  assert.ok(report.bestPair.pick)
  members[2].week = '2025-10-12'
  assert.equal(crewReport(members, catalog).bestPair.overlap, 0)
})

test('catalog and game SSR have distinct titles, covers and canonical paths, including earlier code URLs', () => {
  const map = sitemap(catalog, site)
  const paths = [...games.map((g) => '/arcade/' + g.slug), ...[...TYPES, ...formerTypes].map((t) => '/type/' + t.slug)]
  const ids = new Set()
  for (const path of paths) {
    const page = pageFor(catalog, new URL(path, site))
    const html = frame({ ...page, week }, site)
    assert.ok(map.includes('<loc>' + site + path + '</loc>'), path)
    assert.ok(!page.private && !page.status && html.includes('href="' + site + path + '"'), path)
    assert.ok(html.includes('출처: GenRank.com') && html.includes(week))
    assert.doesNotMatch(html, /undefined|NaN|style="|<script>(?!<\/script>)/)
    const meta = pageMeta(page)
    for (const value of [meta.desc, meta.title, meta.hash]) {
      assert.ok(value && !ids.has(value), path + ' ' + value)
      ids.add(value)
    }
  }
  for (const path of ['/arcade/not-a-game', '/arcade/gacha/222222222', '/arcade/liar/not-a-code', '/type/code-25'])
    assert.equal(pageFor(catalog, new URL(path, site)).status, 404)
  for (const path of ['/type/code-24?r=4095&w=' + week, '/arcade/liar/222222222', '/quiz?crew=333333333'])
    assert.equal(pageFor(catalog, new URL(path, site)).private, true)
})

test('lobby filters, invitations and return links stay under /arcade', () => {
  const get = (path) => pageFor(catalog, new URL(path, site))
  const lobby = get('/arcade?zone=6#games')
  const html = frame({ ...lobby, week }, site)
  assert.equal(lobby.path, '/arcade')
  assert.ok(html.includes('rel="canonical" href="' + site + '/arcade"'))
  for (const menu of ['data-nav', 'data-tab']) {
    assert.ok(html.includes(`href="/arcade" ${menu}="home" aria-current="page"`))
    assert.ok(html.includes(`href="/arcade#games" ${menu}="games"`))
    assert.ok(html.includes(`href="/arcade?zone=6#games" ${menu}="party"`))
  }
  assert.ok(html.includes('href="/arcade#find-game"'))
  assert.ok(html.includes('href="/arcade?zone=6#friend-guide"'))
  assert.ok(html.includes('href="/">남은 한 편</a>'))
  assert.doesNotMatch(html, /href="\/[?#]/)
  for (const path of ['/ticket', '/duo', '/duo/222222222', '/join', '/mine'])
    assert.ok(get(path).body.includes('href="/arcade"'), path)
  assert.match(get('/film').body, /href="\/arcade(?:#games)?"/)
  for (const { slug, zone } of games) {
    const game = get('/arcade/' + slug)
    assert.ok(game.body.includes(`href="/arcade?zone=${zone + 1}#games"`), slug)
  }
})

test('the arcade lobby question counts the same recommendations as the first quiz round', () => {
  const html = pageFor(catalog, new URL('/arcade', site)).body
  const counts = [...html.matchAll(/<meter min="0" max="(\d+)" value="(\d+)" aria-label="[^"]+ 추천 횟수"/g)]
  assert.deepEqual(counts.map(([, d, n]) => [+n, +d]), rounds[0].options.map(({ n, d }) => [n, d]))
  for (const [i, option] of publicQuiz(catalog).rounds[0].options.entries()) {
    assert.ok(html.includes(`data-first="${i}" href="/quiz?first=${i}&amp;week=${week}"`))
    assert.ok(html.includes(`${option.name} 추천 횟수`))
  }
})

test('game previews follow the public instructions and keep private invite codes out of image URLs', () => {
  for (const game of games) {
    for (const path of new Set([game.href, '/arcade/' + game.slug])) {
      const page = pageFor(catalog, new URL(path, site))
      assert.equal(page.gameCover.subtitle, game.tip)
      assert.equal(page.gameCover.topic, `${game.people} · ${game.time}`)
      const changed = { ...page, gameCover: { ...page.gameCover, subtitle: '새로운 게임 방법' } }
      assert.notEqual(pageMeta(changed).share, pageMeta(page).share)
      assert.equal(pageMeta({ ...page, body: 'updated' }).share, pageMeta(page).share)
    }
  }
  const invite = pageFor(catalog, new URL('/arcade/telepathy/222222222', site))
  assert.equal(pageMeta(invite).hash, '')
  assert.ok(!pageMeta(invite).share.includes('222222222'))
})

test('the first completion, milestone bonuses and low balance claim are atomic, once only', (t) => {
  const db = new DatabaseSync(':memory:')
  t.after(() => db.close())
  const store = openArcade(db, check)
  const rooms = { recordDiagnosis: () => ({}), getReactions: () => ({}) }
  const play = (key, input) => store.play(key, { week, requestId: randomUUID(), ...input }, catalog, null, rooms)
  const seed = (values) => {
    const { key, pass } = store.issue()
    db.prepare('UPDATE arcade_players SET body=? WHERE rowid=last_insert_rowid()')
      .run(JSON.stringify({ ...pass, ...values }))
    return key
  }
  const previous = { number: 1, slug: 'code-01', name: '이전 이름', mask: 0, week }
  assert.deepEqual(store.read(seed({ code: previous })).code, { ...previous, name: TYPES[0].name })
  for (const [count, badge, bonus] of stampBonuses) {
    const key = seed({ stamps: games.slice(1, count).map((g) => g.slug) })
    const input = { game: 'quiz', action: 'score', choices: answers(0), requestId: randomUUID() }
    const first = play(key, input)
    assert.equal(first.pass.nc, 700 + bonus)
    assert.equal(first.pass.stamps.length, count)
    assert.equal(first.pass.boosters, Number(count === 12))
    assert.equal(first.award.badge, badge)
    assert.ok(play(key, input).replayed)
    assert.throws(() => play(key, { ...input, choices: answers(1099) }), /요청 번호/)
    const repeat = play(key, { ...input, requestId: randomUUID() })
    assert.equal(repeat.pass.nc, 780 + bonus)
    assert.deepEqual(repeat.pass.badges, [badge])
    assert.equal(repeat.pass.stamps.length, count)
  }
  const key = seed({ nc: 49 })
  const rescue = { game: 'pass', action: 'rescue' }
  assert.equal(play(key, rescue).pass.nc, 349)
  const saved = store.read(key)
  db.prepare('UPDATE arcade_players SET body=? WHERE rowid=(SELECT MAX(rowid) FROM arcade_players)')
    .run(JSON.stringify({ ...saved, nc: 1 }))
  assert.throws(() => play(key, rescue), /하루 한 번/)
  assert.equal(store.read(key).nc, 1)
  assert.throws(() => play(key, { game: 'gacha', action: 'open', kind: 'red' }), /부족/)
  assert.equal(store.read(key).nc, 1)
})

test('filtered alternatives, matching appointment and private shortlist keep the question that gave the candidate', () => {
  const db = new DatabaseSync(':memory:')
  try {
    const store = openArcade(db, check)
    const { key } = store.issue()
    const all = exploreItems(catalog, { tier: 'deep' })
    const movie = exploreItems(catalog, { topic: 'movie', tier: 'deep' })
    const deep = exploreItems(catalog, { tier: 'deep', limit: all.total })
    assert.equal(new Set(deep.items.map((o) => o.topic + ':' + o.id + ':' + o.q)).size, deep.total)
    assert.equal(new Set(all.items.map((o) => o.topic + ':' + o.id)).size, all.items.length)
    assert.deepEqual(deep.items.slice(0, all.items.length), all.items)
    const last = pageFor(catalog, new URL('/explore?tier=deep&page=9999', site))
    const lastPage = Math.ceil(deep.total / 24)
    assert.ok(last.body.includes(lastPage + '/' + lastPage + '쪽'))
    assert.ok(last.body.includes('이전 24개') && !last.body.includes('다음 24개'))
    assert.equal(movie.total, movie.counts.deep)
    assert.ok(movie.total && movie.total < all.counts.deep)
    for (const [tier, count] of Object.entries(movie.counts))
      assert.equal(exploreItems(catalog, { topic: 'movie', tier }).total, count)
    const item = movie.items[0]
    const action = { game: 'pass', action: 'shortlist', week, id: 'movie:' + item.id, q: item.q, saved: true }
    const update = (input) => store.play(key, { ...action, requestId: randomUUID(), ...input }, catalog)
    const list = update().pass.shortlist
    assert.equal(list[0].name, item.name)
    assert.equal(list[0].raw, item.id)
    assert.equal(update().pass.shortlist.length, 1)
    assert.equal(store.issue().pass.shortlist, undefined)
    assert.throws(() => update({ q: 'fake' }), /찾지 못했어요/)
    assert.equal(update({ saved: false }).pass.shortlist.length, 0)
    const params = new URLSearchParams({ id: item.id, q: item.q })
    const page = pageFor(catalog, new URL('/new/movie?' + params, site))
    assert.ok(page.body.includes('class="preset-choice"') && page.body.includes(item.name))
  } finally { db.close() }
})

test('HTTP pass, compact pack, quiz, archived result, request replay and crew membership', async (t) => {
  const rooms = openRooms(':memory:')
  const previous = createCatalog({ ...snapshot, week: '2026-10-25' })
  const server = makeServer({ snapshot, catalog: () => catalog, programme: (w) => w === '2026-10-25' ? previous : null }, rooms, site)
  server.listen(0, '127.0.0.1')
  await once(server, 'listening')
  t.after(() => { server.close(); rooms.close() })
  const base = 'http://127.0.0.1:' + server.address().port
  const call = (path, body, key, origin = site) => fetch(base + path, {
    method: body ? 'POST' : 'GET', body: body && JSON.stringify(body),
    headers: { origin, 'Content-Type': 'application/json', ...(key && { Authorization: 'Bearer ' + key }) },
  })
  const pass = '/api/arcade/pass'
  assert.equal((await call(pass)).status, 401)
  assert.equal((await call(pass, {}, null, 'https://other.example.org')).status, 403)
  const { key, pass: fresh } = await (await call(pass, {})).json()
  assert.equal(fresh.nc, 500)
  const pick = exploreItems(catalog, { tier: 'deep' }).items[0]
  const ballot = { week, topic: pick.topic, slug: pick.slug, vote: 'keep' }
  assert.deepEqual(await (await call('/api/react', ballot, key)).json(), { keep: 1, pass: 0, selected: 'keep' })
  assert.deepEqual(await (await call('/api/react', { ...ballot, vote: 'pass' }, key)).json(),
    { keep: 1, pass: 0, selected: 'keep' })
  const joinPath = '/api/arcade/invite'
  assert.equal((await call(joinPath, { code: '123' })).status, 401)
  assert.equal((await call(joinPath, { code: 'bad' }, key)).status, 400)
  assert.equal((await call(joinPath, { code: 'ABCD23456' }, key)).status, 404)
  const created = await (await call('/api/arcade/play', {
    game: 'telepathy', action: 'create', size: 2, name: '별', requestId: randomUUID(), week,
  }, key)).json()
  const otherKey = (await (await call(pass, {})).json()).key
  assert.deepEqual(await (await call(joinPath, { code: created.room.code }, otherKey)).json(), { game: 'telepathy' })
  // Clients act on these reasons even when the explanation for a player changes.
  const rejectedPlay = async (payload, status, reason) => {
    const response = await call('/api/arcade/play', { week, requestId: randomUUID(), ...payload }, otherKey)
    assert.equal(response.status, status)
    const data = await response.json()
    assert.equal(data.reason, reason)
    assert.equal(typeof data.error, 'string')
    assert.equal(Object.hasOwn(data, 'code'), false)
  }
  const joinRoom = { game: 'telepathy', action: 'join', code: created.room.code }
  await rejectedPlay({ ...joinRoom, name: '우주에서제일길고긴별명열세자' }, 400, 'party_name')
  await rejectedPlay({ ...joinRoom, name: '별' }, 400, 'party_name')
  await rejectedPlay({ ...joinRoom, code: '123' }, 404, undefined)
  await rejectedPlay({ game: 'fingerprint', action: 'table', week: previous.movie.week }, 409, 'week_changed')
  await rejectedPlay({ game: 'fingerprint', action: 'imprint', mode: 'today', day: '2000-01-01' }, 409, 'deck_changed')
  assert.equal((await (await call(pass, null, otherKey)).json()).pass.party, undefined)
  const zipped = await call('/api/arcade/pack?week=' + week)
  assert.equal(zipped.headers.get('content-encoding'), 'gzip')
  assert.equal((await zipped.json()).week, week)
  assert.equal((await call('/api/arcade/pack?week=expired')).status, 404)
  const post = { week, requestId: randomUUID(), choices: answers(4095) }
  const score = '/api/quiz/score'
  assert.equal((await call(score, { ...post, week: previous.movie.week }, key)).status, 409)
  const scored = await (await call(score, post, key)).json()
  assert.equal(scored.pass.nc, 700)
  assert.equal(scored.pass.code.mask, 4095)
  assert.ok((await (await call(score, post, key)).json()).replayed)
  assert.equal(rooms.diagnosisSummary(week).total, 1)
  assert.equal((await call('/api/arcade/play', { game: 'quiz', action: 'score', ...post })).status, 401)
  assert.equal((await call('/api/arcade/play', { game: 'pass', action: 'name', name: '<i>', requestId: randomUUID() }, key)).status, 400)
  const archived = await (await call('/type/code-24?r=4095&w=' + previous.movie.week)).text()
  assert.match(archived, /noindex/)
  const best = scoreBitmask(previous, 4095).doctorAi
  assert.ok(archived.includes('내가 고른 답을 가장 자주 추천한 AI'))
  assert.ok(archived.includes('12번 모두 AI가 덜 추천한 쪽을 골랐어요.'))
  assert.ok(archived.includes(Math.round(best.trials) + '번 중 ' + best.mentions + '번'))
  assert.match(archived, /2026-10-25 기준으로 저장한 결과예요.*링크를 공유한 뒤/)
  assert.ok(archived.includes(`data-week="2026-10-25" data-live-week="${week}"`))
  const board = await (await call('/api/crews', { nickname: '하늘', week, mask: 4095 })).json()
  const preview = (code) => call(joinPath, { code, any: true }, otherKey)
  const appointment = rooms.create(catalog.movie, 2, { q: catalog.movie.questions[0].slug })
  assert.deepEqual(await (await preview(appointment.code)).json(), { type: 'appointment' })
  assert.equal(rooms.find(appointment.code).members.length, 1)
  assert.deepEqual(await (await preview(created.room.code)).json(), { game: 'telepathy' })
  assert.deepEqual(await (await preview(board.code)).json(), { type: 'crew' })
  assert.equal(rooms.findCrew(board.code).members.length, 1)
  assert.equal((await call(joinPath, { code: appointment.code }, otherKey)).status, 404)
  assert.equal((await call(joinPath, { code: appointment.code, any: true })).status, 401)
  const join = '/api/crews/' + board.code + '/join'
  assert.equal((await call(join, { nickname: '바다', week: previous.movie.week, mask: 0 })).status, 409)
  const guest = await (await call(join, { nickname: '바다', week, mask: 0 })).json()
  assert.equal(guest.report.bestPair.overlap, 0)
  const updates = await (await call(join, { nickname: '파도', week, mask: 4095 }, guest.memberKey)).json()
  assert.equal(updates.crew.members.length, 2)
  assert.equal(updates.report.bestPair.overlap, 12)
  const publicResponse = await (await call('/api/crews/' + board.code)).text()
  assert.ok(!publicResponse.includes(board.memberKey) && !publicResponse.includes(guest.memberKey))
})
