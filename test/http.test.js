import { test } from 'node:test'
import assert from 'node:assert/strict'
import { once } from 'node:events'
import { makeServer, refreshStore } from '../server.js'
import { topics } from '../topics.js'
import { createCatalog } from '../match.js'
import { openRooms } from '../rooms.js'
import { aiIcon, aiMark, aiName, aiServices } from '../public/ai.js'
import { games } from '../public/arcade/games.js'

const week = '2026-12-20'
const site = 'https://example.org'
const questions = {}
for (const topic of Object.values(topics)) {
  for (const [slug, label] of Object.entries(topic.questions)) {
    const name = topic.name === '해외여행' ? '일본' : '<test> & "영화"'
    questions[slug] = {
      slug,
      text: label + '?',
      from: week,
      items: [
        { id: 'one', slug: 'stardew-valley-2', name, n: 3, d: 4, by: [['Model', 3, 4]] },
        { id: 'two', slug: '제안', name: '후보', n: 1, d: 4, by: [['Model', 1, 4]] },
      ],
    }
  }
}
async function setup(test) {
  const snapshot = { week, questions }
  const catalog = createCatalog(snapshot)
  const rooms = openRooms(':memory:')
  const store = { catalog: () => catalog, snapshot }
  const server = makeServer(store, rooms, site)
  server.listen(0, '127.0.0.1')
  await once(server, 'listening')
  test.after(() => {
    server.close()
    rooms.close()
  })
  const base = 'http://127.0.0.1:' + server.address().port
  const get = (path, options) => fetch(base + path, options)
  const post = (path, body, headers = {}) =>
    get(path, {
      method: 'POST',
      headers: { origin: site, 'Content-Type': 'application/json', ...headers },
      body: JSON.stringify(body),
    })
  return { get, post, store }
}
test('home and create routes use real topic keys and public content is present in the first HTML', async (test) => {
  const { get } = await setup(test)
  for (const path of ['/arcade', '/new', '/topics']) {
    const response = await get(path)
    const html = await response.text()
    assert.equal(response.status, 200)
    assert.ok(!html.includes('undefined'))
    for (const key of Object.keys(topics))
      assert.ok(
        html.includes('href="' + { '/arcade': '/try/', '/new': '/new/', '/topics': '/topic/' }[path] + key + '"')
      )
    assert.ok(html.includes('출처: GenRank.com'))
    assert.ok(html.includes('og:image'))
  }
  for (const path of ['/try/outing', '/q/' + topics.outing.samples[0], '/e/outing/stardew-valley-2']) {
    const response = await get(path)
    const html = await response.text()
    assert.equal(response.status, 200)
    assert.ok(html.includes(week))
    assert.ok(html.includes('&lt;test&gt;'))
    assert.ok(!html.includes('<test>'))
    assert.ok(!html.includes('noindex'))
    assert.ok(html.includes(site + path))
  }
  const map = await (await get('/sitemap.xml')).text()
  assert.ok(map.includes('/e/outing/'))
  assert.ok(!map.includes('/r/'))
  const room = await (await get('/r/ABCDEFGH2')).text()
  assert.ok(room.includes('noindex'))
  assert.ok(!room.includes('Model'))
})
test('model aliases and versioned names use distinct local marks with text labels', async (test) => {
  const { get } = await setup(test)
  const names = ['GPT-6 Luna', 'Claude Haiku 5.5', 'Gemini 3.5 Flash-Lite', 'Google AI Overviews', 'Naver AI Briefing', 'Naver AI Tab']
  const aliases = ['GPT', 'Claude', 'Gemini', 'Google', 'Naver Briefing', 'Naver Tab']
  assert.deepEqual(names.map(aiName), ['ChatGPT', 'Claude', 'Gemini', '구글 AI 개요', '네이버 AI 브리핑', '네이버 AI탭'])
  assert.deepEqual(names.map(aiName), aiServices)
  assert.deepEqual(names.map(aiIcon), aliases.map(aiIcon))
  assert.equal(new Set(names.map(aiIcon)).size, 6)
  assert.equal(aiMark('unlisted model'), '')
  assert.equal(aiIcon('Naver'), '')
  assert.equal(aiName('unlisted model'), 'unlisted model')
  const html = await (await get('/demo')).text()
  for (const name of names) {
    const path = aiIcon(name)
    assert.ok(html.includes(aiMark(name, 21) + aiName(name)))
    assert.ok(aiMark(name).includes('alt="" aria-hidden="true"'))
    const res = await get(path)
    assert.equal(res.status, 200)
    assert.equal(res.headers.get('content-type'), path.endsWith('.svg') ? 'image/svg+xml' : 'image/png')
  }
  assert.equal((await get('/ai/other.svg')).status, 404)
})
test('game covers have two bounded sizes and static assets can revalidate by content', async (test) => {
  const { get } = await setup(test)
  for (const { slug } of games) {
    for (const suffix of ['-sm', '']) {
      const res = await get('/arcade/covers/' + slug + suffix + '.webp', { method: 'HEAD' })
      assert.equal(res.status, 200)
      assert.equal(res.headers.get('content-type'), 'image/webp')
      assert.ok(Number(res.headers.get('content-length')) > 0)
    }
  }
  assert.equal((await get('/arcade/covers/unknown.webp')).status, 404)
  const path = '/arcade/hub.js'
  const js = await get(path)
  assert.equal(js.headers.get('cache-control'), 'no-cache')
  const tag = js.headers.get('etag')
  assert.ok(tag)
  const headers = { 'If-None-Match': '"previous", ' + tag }
  const cached = await get(path, { headers })
  assert.equal(cached.status, 304)
  assert.equal(await cached.text(), '')
  assert.equal(cached.headers.get('etag'), tag)
  assert.equal((await get('/text.js', { headers })).status, 200)
  assert.equal((await get('/', { headers: { 'If-None-Match': '*' } })).status, 200)
})

test('only whitelisted assets and bounded same-origin mutations are served', async (test) => {
  const { get, post } = await setup(test)
  for (const path of [
    '/data/index.json',
    '/data/genrank.key',
    '/.env',
    '/server.js',
    '/api/topic/constructor',
    '/api/rooms/not-valid',
  ]) {
    assert.equal((await get(path)).status, 404)
  }
  assert.equal((await post('/api/rooms', {}, { origin: 'https://elsewhere.example' })).status, 403)
  assert.equal((await post('/api/rooms', {}, { 'Content-Type': 'text/plain' })).status, 415)
  assert.equal((await post('/api/rooms', { body: 'a'.repeat(18000) })).status, 413)
  assert.equal((await post('/api/preview', { topic: 'movie', picks: [{}, {}] })).status, 400)
  const response = await get('/api/topic/movie')
  assert.equal(response.headers.get('cache-control'), 'no-store')
  const data = await response.json()
  assert.equal(data.people, undefined)
  assert.equal(data.questions[0].items, undefined)
})
test('two HTTP participants, race on version, final decision and immediate deletion', async (test) => {
  const { get, post } = await setup(test)
  const [a, b] = topics.movie.samples
  const creator = await (await post('/api/rooms', { size: 2, topic: 'movie', pick: { q: a } })).json()
  const path = '/api/rooms/' + creator.code
  const other = await (await post(path, { action: 'join', pick: { q: b } })).json()
  const auth = (v) => ({ Authorization: 'Bearer ' + v.key })
  assert.ok(!(await (await get(path)).json()).matches)
  const view = await (await get(path, { headers: auth(creator) })).json()
  assert.equal(view.matches.count, 2)
  const vote = { action: 'vote', id: view.matches.top[0].id, version: view.version }
  const votes = await Promise.all([creator, other].map((v) => post(path, vote, auth(v))))
  assert.deepEqual(votes.map((v) => v.status).sort(), [200, 409])
  const failed = votes[0].status === 409 ? creator : other
  const decision = await (await post(path, { ...vote, version: view.version + 1 }, auth(failed))).json()
  assert.equal(decision.final, true)
  assert.equal(
    (await post(path, { action: 'close', version: decision.version }, auth(creator))).status,
    200
  )
  assert.equal((await get(path)).status, 404)
})

test('the demo is public and supports seeking on mobile browsers', async (test) => {
  const { get } = await setup(test)
  const page = await get('/demo/arcade')
  assert.equal(page.status, 200)
  const html = await page.text()
  assert.match(html, /<source src="\/demo\.mp4\?v=\d+" type="video\/mp4">/)
  assert.match(html, /<source src="\/demo\.webm\?v=\d+" type="video\/webm">/)
  assert.match(html, /60초 · 한국어 음성·자막/)
  assert.match(html, /출처: GenRank\.com · 2026-12-20 기준/)
  assert.match(html, /href="\/demo\/short"/)
  assert.match(html, /href="\/demo-short\.mp4\?v=\d+" download=/)
  for (const file of [
    'demo.mp4',
    'demo.webm',
    'demo-short.mp4',
    'demo-short.webm',
    'demo-night.mp4',
    'demo-night.webm',
    'demo-reel.mp4',
    'demo-reel.webm',
    'demo-quiz.mp4',
    'demo-quiz.webm',
    'demo-ticket.mp4',
    'demo-ticket.webm',
    'demo-duo.mp4',
    'demo-duo.webm',
  ]) {
    const response = await get('/' + file, { method: 'HEAD' })
    assert.equal(response.headers.get('content-type'), file.endsWith('mp4') ? 'video/mp4' : 'video/webm')
    assert.equal(response.headers.get('accept-ranges'), 'bytes')
    const bytes = Number(response.headers.get('content-length'))
    assert.ok(bytes > 1000)
    const clip = await get('/' + file, { headers: { Range: 'bytes=1-32' } })
    assert.equal(clip.status, 206)
    assert.equal(clip.headers.get('content-range'), 'bytes 1-32/' + bytes)
    assert.equal((await clip.arrayBuffer()).byteLength, 32)
    assert.equal((await get('/' + file, { headers: { Range: 'bytes=' + bytes + '-' } })).status, 416)
    const suffix = await get('/' + file, { headers: { Range: 'bytes=-7' } })
    assert.equal((await suffix.arrayBuffer()).byteLength, 7)
  }
})

for (const [path, file, width, height, duration, lines, chapters] of [
  ['/demo/arcade', 'demo', 1920, 1080, 60, 32, 8],
  ['/demo', 'demo-quiz', 1920, 1080, 46, 22, 8],
  ['/demo/ticket', 'demo-ticket', 1920, 1080, 30, 13, 7],
  ['/demo/duo', 'demo-duo', 1920, 1080, 46, 22, 7],
  ['/demo/night', 'demo-night', 1920, 1080, 36, 18, 5],
  ['/demo/short', 'demo-short', 1080, 1920, 15, 7, 4],
]) {
  test(`${path} plays the right film and matches Korean captions to the script`, async (test) => {
    const { get } = await setup(test)
    const page = await get(path)
    assert.equal(page.status, 200)
    const html = await page.text()
    assert.ok(html.includes(`<link rel="canonical" href="${site}${path}">`))
    assert.ok(html.includes(`property="og:video" content="${site}/${file}.mp4?v=`))
    assert.ok(html.includes(`width="${width}" height="${height}"`))
    assert.ok(html.includes(`<source src="/${file}.mp4?v=`))
    assert.ok(html.includes(`<source src="/${file}.webm?v=`))
    assert.equal((html.match(/<video /g) || []).length, 1)
    assert.match(html, /id="film-captions" aria-label="한국어 자막" aria-controls="demo-video"/)
    assert.match(html, /홍보 영상 재생/)
    assert.match(html, /id="demo-description">[^<]*GenRank API/)
    const finding = html.match(/<section class="demo-finding">([\s\S]*?)<\/section>/)?.[1]
    assert.equal(finding?.split('href="https://www.genrank.com/ko-kr/q/').length - 1, file === 'demo-night' ? 3 : ['demo-duo', 'demo-ticket'].includes(file) ? 2 : 1)
    assert.ok(html.includes('href="https://www.genrank.com/data/api"'))
    assert.ok(html.includes(`href="${path}" aria-current="page"`))
    assert.ok(html.includes(`${duration}초 · 한국어 음성·자막`))
    assert.ok(html.includes(`href="/${file}.ko.vtt?v=`))
    assert.equal((html.match(/download="THE-ONE-/g) || []).length, file === 'demo-quiz' ? 19 : 18)
    const poster = html.match(/<video [^>]*poster="([^"]+)"/)?.[1]
    assert.ok(poster?.startsWith(`/share/${file}.png?`))
    assert.equal((await get(poster, { method: 'HEAD' })).status, 200)
    const sub = html.match(/<track kind="captions"[^>]+srclang="ko" src="([^"]+)"/)?.[1]
    assert.ok(sub?.startsWith(`/${file}.ko.vtt?`))
    const captions = await get(sub)
    assert.equal(captions.status, 200)
    assert.match(captions.headers.get('content-type'), /^text\/vtt; charset=utf-8$/)
    const [header, ...cues] = (await captions.text()).trim().split('\n\n')
    assert.equal(header, 'WEBVTT')
    assert.equal(cues.length, lines)
    if (file === 'demo') {
      assert.ok(cues.some((cue) => cue.startsWith('00:00:13.714 --> ') && cue.includes('[해설] GenRank API로 모아 카드로 만들었어요.')))
      assert.match(html, /data-action="play-chapter" data-start="13\.714"[^>]*>\s*<span>0:13<\/span>GenRank API/)
    }
    if (file === 'demo-quiz') {
      assert.match(cues[0], /영화 퀴즈 하나 낼게/)
      assert.ok(cues.some((cue) => cue.startsWith('00:00:13.020 --> ') && cue.includes('GenRank API')))
      assert.ok(cues.some((cue) => cue.includes('리틀 포레스트')))
      assert.match(html, /출처: GenRank.com · 2026-12-27 기준/)
      assert.match(html, /영화 퀴즈|기적/)
      assert.match(html, /친구에게 문제 내기/)
      assert.ok(html.includes('download="THE-ONE-영화퀴즈-기적.png"'))
      const card = await get('/share/film-quiz.png')
      assert.equal(card.status, 200)
      assert.equal(card.headers.get('content-type'), 'image/png')
      const png = Buffer.from(await card.arrayBuffer())
      assert.deepEqual([png.readUInt32BE(16), png.readUInt32BE(20)], [1080, 1440])
      assert.equal((await get('/arcade/film-ticket.js')).status, 200)
      assert.doesNotMatch(html, /이전 판에 나온 카드/)
    } else if (file === 'demo-ticket') {
      assert.match(cues[0], /요즘 잠을 설친다는 친구/)
      assert.ok(cues.some((cue) => cue.startsWith('00:00:15.180 --> ') && cue.includes('GenRank API')))
      assert.ok(cues.some((cue) => cue.includes('[화면 속 답장] 같이 볼까?')))
      assert.match(html, /출처: GenRank.com · 2026-12-27 기준/)
      assert.match(finding, /35쌍 중 단 한 쌍/)
      assert.match(html, /id="demo-description">[^<]*각 질문에 더 자주 나[^<]*GenRank API/)
      assert.match(html, /영화 편지 쓰기/)
      assert.ok(html.includes('href="/ticket/mail"'))
      assert.ok(html.includes('/arcade/ticket-nav.css?v='))
      assert.doesNotMatch(html, /player-pass|arcade-bar|arcade\/pass\.js/)
      assert.doesNotMatch(html, /이전 판에 나온 카드|게임 결과도/)
    } else if (file === 'demo-duo') {
      assert.match(cues[0], /\[해설\] 창문 24칸 중에/)
      assert.match(html, /오래된 노트북으로 친구와 할 게임은/)
      assert.ok(cues.some((cue) => cue.startsWith('00:00:13.840 --> ') && cue.includes('GenRank API')))
      assert.ok(cues.some((cue) => cue.includes('[민트]')))
      assert.ok(cues.some((cue) => cue.includes('[분홍]')))
      assert.match(html, /출처: GenRank.com · 2026-12-27 기준/)
      assert.doesNotMatch(html, /2026-12-20 기준|이전 판에 나온 카드/)
      assert.match(html, /href="\/duo\/start#light-up"/)
    } else {
      assert.match(cues[0], /\[별이\]/)
      assert.ok(cues.some((cue) => cue.includes('[하늘]')))
      assert.match(html, /출처: GenRank.com · 2026-12-20 기준/)
    }
    assert.ok(cues.some((cue) => cue.includes('[해설]')))
    assert.equal(cues.some((cue) => cue.includes('[엄마]')), file === 'demo-night')
    const play = { demo: 'telepathy', 'demo-short': 'gacha' }[file]
    const target = play ? '/arcade/' + play : file === 'demo-quiz' ?
      '/film/' + encodeURIComponent('기적') + '?week=2026-12-27' : file === 'demo-duo' ?
      '/play/2026-12-27/1797fc98b0f33c04' : file === 'demo-ticket' ? '/ticket' : '/weekend#movie-night'
    assert.ok(html.includes(`<a class="primary" href="${target}">`))
    const seconds = (time) => Date.parse('1970-01-01T' + time + 'Z') / 1000
    let previous = 0
    const starts = []
    for (const cue of cues) {
      const [range, line] = cue.split('\n')
      const timing = range.match(/^(\d\d:\d\d:\d\d\.\d{3}) --> (\d\d:\d\d:\d\d\.\d{3}) line:2%$/)
      assert.ok(timing, range)
      const [start, end] = timing.slice(1).map(seconds)
      assert.ok(start === previous && end - start >= 0.6 && end <= duration)
      assert.ok(html.includes(line.replace(/^(?:\([^)]+\) )?(?:\[[^\]]+\] )?/, '')))
      starts.push(start)
      previous = end
    }
    const scenes = [...html.matchAll(/data-action="play-scene" data-start="([\d.]+)"/g)]
    const skips = [...html.matchAll(/data-action="play-chapter" data-start="([\d.]+)"/g)]
    assert.equal(previous, duration)
    assert.equal(scenes.length, chapters)
    assert.equal(new Set(scenes.map((m) => Math.floor(Number(m[1])))).size, chapters)
    assert.deepEqual(skips.map((m) => m[1]), scenes.map((m) => m[1]))
    assert.ok(scenes.every(([, time]) => starts.includes(Number(time))))
  })
}

test('examples start from escaped server data and never replace a broken shared choice with sample picks', async (test) => {
  const { get } = await setup(test)
  const [a, b] = topics.movie.samples
  const url = '/try/movie?together=1&p=' + a + '~one&p=' + b
  const response = await get(url)
  const html = await response.text()
  assert.equal(response.headers.get('cache-control'), 'no-store')
  assert.ok(!html.includes('<test>'))
  assert.match(html, /noindex/)
  const data = JSON.parse(
    html.match(/<script type="application\/json" id="sample-data">([^<]+)<\/script>/)[1]
  )
  assert.equal(data.topic.picks[0].name, '<test> & "영화"')
  assert.equal(data.topic.people, undefined)
  assert.deepEqual(
    data.picks.map((p) => p.q),
    [a, b]
  )
  assert.equal(data.matches.top[0].id, 'one')
  for (const broken of [
    '?p=' + a,
    '?together=1',
    '?p=' + a + '~one~two&p=' + b,
    '?p=' + a + '~gone&p=' + b + '&case=night',
  ]) {
    const result = await get('/try/movie' + broken)
    assert.equal(result.status, 400)
    const body = await result.text()
    assert.ok(body.includes('다시 고르기') && !body.includes('id="sample"'))
  }
})
test('room creation and joining can retry once and concurrent votes on the same ballot are counted', async (test) => {
  const { get, post } = await setup(test)
  const [a, b] = topics.movie.samples
  const create = {
    topic: 'movie',
    title: '  주말  <영화> ',
    size: 2,
    pick: { q: a },
    requestId: 'a'.repeat(32),
  }
  const owner = await (await post('/api/rooms', create)).json()
  assert.ok(owner.key)
  assert.deepEqual(await (await post('/api/rooms', create)).json(), owner)
  const path = '/api/rooms/' + owner.code
  const add = { action: 'join', pick: { q: b }, requestId: 'b'.repeat(32) }
  const member = await (await post(path, add)).json()
  assert.deepEqual(await (await post(path, add)).json(), member)
  const auth = (v) => ({ Authorization: 'Bearer ' + v.key })
  const unlisted = await (await get(path)).json()
  const anonymous = await (await get(path + '?context=1')).json()
  assert.deepEqual(anonymous.room, unlisted)
  assert.deepEqual(anonymous.topic.picks, [])
  assert.equal(anonymous.topic.people, undefined)
  assert.equal(anonymous.room.matches, undefined)
  assert.equal(unlisted.title, '주말 <영화>')
  assert.equal(unlisted.joined, 2)
  for (const key of ['requestId', 'matches', 'pick', 'members', 'schedule', 'tally', 'key'])
    assert.equal(unlisted[key], undefined)
  const result = await (await get(path, { headers: auth(member) })).json()
  assert.equal((await get(path + '?limit=-1')).status, 400)
  const vote = {
    action: 'vote',
    id: result.matches.top[0].id,
    version: result.version,
    ballotVersion: result.ballotVersion,
    previous: null,
  }
  const responses = await Promise.all([owner, member].map((v) => post(path, vote, auth(v))))
  assert.deepEqual(
    responses.map((v) => v.status),
    [200, 200]
  )
  const final = await (await get(path, { headers: auth(owner) })).json()
  assert.equal(final.final, true)
  const schedule = { start: Math.ceil(Date.now() / 60000) * 60000 + 3600000, minutes: 90 }
  assert.equal(
    (await post(path, { action: 'schedule', version: final.version, schedule }, auth(member))).status,
    403
  )
  assert.equal(
    (await post(path, { action: 'schedule', version: final.version, schedule }, auth(owner))).status,
    200
  )
  const shared = await (await get(path, { headers: auth(member) })).json()
  assert.equal(shared.schedule.start, schedule.start)
  assert.ok(shared.schedule.uid)
  assert.equal((await (await get(path)).json()).schedule, undefined)
})
test('the smaller font and sharing modules are served with explicit content types', async (test) => {
  const { get } = await setup(test)
  for (const path of ['/differ-ui.woff2', '/invite.js', '/appointment.js', '/card.js']) {
    const res = await get(path)
    assert.equal(res.status, 200)
    assert.equal(
      res.headers.get('content-type').split(';')[0],
      path.endsWith('.js') ? 'text/javascript' : 'font/woff2'
    )
    if (path.endsWith('.woff2')) assert.ok((await res.arrayBuffer()).byteLength < 300000)
  }
})

test('a slow GenRank check keeps games available without reporting a failure', async (t) => {
  const { get, store } = await setup(t)
  t.mock.method(console, 'log', () => {})
  let now = Date.now()
  t.mock.method(Date, 'now', () => now)
  const response = Promise.withResolvers()
  const pending = refreshStore(store, () => response.promise)
  try {
    assert.doesNotMatch(await (await get('/')).text(), /class="delayed"/)
    now += 3000
    const page = await get('/')
    assert.equal(page.status, 200)
    assert.equal(page.headers.get('cache-control'), 'no-store')
    const notice = (await page.text()).match(/<aside class="delayed" role="status">[\s\S]*?<\/aside>/)?.[0]
    assert.match(notice, /GenRank API에서 새 추천 기록을 확인하고 있어요/)
    assert.ok(notice.includes(week) && notice.includes('계속 볼 수 있어요'))
    assert.doesNotMatch(notice, /오류|자동으로 다시 시도/)
  } finally {
    response.resolve(store.snapshot)
    await pending
  }
  assert.doesNotMatch(await (await get('/')).text(), /class="delayed"/)
})

test('failed measurement keeps the saved week visible and a later refresh removes the warning', async (test) => {
  const { get, store } = await setup(test)
  const saved = store.snapshot
  const warn = test.mock.method(console, 'warn', () => {})
  test.mock.method(console, 'log', () => {})
  test.mock.method(Date, 'now', () => Date.parse('2026-12-27T14:58:00Z'))
  await refreshStore(store, async () => {
    throw new Error('sensitive internal detail')
  })
  assert.equal(store.snapshot, saved)
  assert.ok(!JSON.stringify(warn.mock.calls[0].arguments).includes('sensitive internal detail'))
  const health = await (await get('/api/health')).json()
  assert.deepEqual(health, { ok: true, week, questions: Object.keys(questions).length, delivery: 'saved' })
  const response = await get('/try/outing')
  assert.equal(response.headers.get('cache-control'), 'no-store')
  const sample = await response.text()
  assert.match(sample, /class="delayed" role="status"/)
  assert.match(sample, /GenRank API에서 새 추천 기록을 불러오는 중 오류/)
  assert.match(sample, /한국 시간 12월 28일 .*:13:00에 자동으로 다시 시도/)
  assert.match(sample, /저장된 자료/)
  assert.ok(sample.includes(week) && sample.includes('id="sample-data"'))
  assert.ok(!sample.includes('sensitive internal detail'))
  await refreshStore(store, async (old) => old)
  assert.equal((await (await get('/api/health')).json()).delivery, 'current')
  assert.doesNotMatch(await (await get('/')).text(), /class="delayed"/)
})

test('first measurement outage is visible, retryable and never exposes API errors', async (t) => {
  const { get, store } = await setup(t)
  const catalog = store.catalog()
  const snapshot = store.snapshot
  store.catalog = () => null
  store.snapshot = null
  t.mock.method(console, 'warn', () => {})
  t.mock.method(console, 'log', () => {})
  const initial = await (await get('/')).text()
  assert.match(initial, /role="status">GenRank API에서 첫 추천 기록을 불러오고 있어요/)
  assert.doesNotMatch(initial, /저장된 자료|자동으로 다시 시도/)
  await refreshStore(store, async () => {
    throw new Error('private network detail')
  })
  const html = await get('/')
  assert.equal(html.status, 503)
  assert.equal(html.headers.get('retry-after'), '60')
  const content = await html.text()
  assert.ok(content.includes('AI 답변을 기다리고 있어요'))
  assert.match(content, /role="alert">GenRank API에서 첫 추천 기록을 불러오지 못했어요/)
  assert.match(content, /한국 시간 .*자동으로 다시 시도/)
  assert.match(content, /href="">페이지 다시 열기/)
  assert.match(content, /href="\/demo-reel\.mp4">45초 소개 영상 보기/)
  assert.doesNotMatch(content, /src="\/(arcade\/pass|client)\.js/)
  assert.ok(content.includes('noindex'))
  assert.ok(!content.includes('private network detail'))
  const health = await get('/api/health')
  assert.equal(health.status, 503)
  assert.equal((await health.json()).ok, false)
  assert.equal((await get('/style.css')).status, 200)
  store.replace = async (value) => {
    store.snapshot = value
    store.catalog = () => catalog
  }
  await refreshStore(store, async () => snapshot)
  assert.equal((await get('/')).status, 200)
  assert.equal((await (await get('/api/health')).json()).delivery, 'current')
})

test('searchable pages own public images, while a missing or new card falls back to the topic', async (t) => {
  const { get } = await setup(t)
  for (const path of ['/weekend.css', '/program.js']) assert.equal((await get(path)).status, 200)
  const image = await get('/social/movie/000000000000000000000000.png')
  assert.equal(image.status, 200)
  assert.equal(image.headers.get('content-type'), 'image/png')
  assert.equal(Buffer.from(await image.arrayBuffer()).readUInt32BE(16), 1200)
  assert.equal((await get('/social/movie/key.png')).status, 404)
  assert.equal((await get('/social/rooms/000000000000000000000000.png')).status, 404)
  const privatePage = await (await get('/r/ABCDEFGH2')).text()
  assert.ok(privatePage.includes('noindex') && !privatePage.includes('/social/'))
})

test('help page includes the guide, data sources and privacy links before hydration', async (t) => {
  const { get } = await setup(t)
  const page = await get('/about')
  assert.equal(page.status, 200)
  const html = await page.text()
  for (const topic of ['start', 'method', 'points', 'plan', 'privacy', 'credits', 'festival-guide', 'letter-guide']) {
    assert.ok(html.includes('id="' + topic + '"') && html.includes('href="#' + topic + '"'), topic)
  }
  assert.equal(html.match(/class="help-route"/g)?.length, 3)
  assert.match(html, /data-open-pass/)
  assert.match(html, /href="\/join"/)
  assert.ok(html.includes('href="/demo/ticket"') && html.includes('href="/ticket"'))
  assert.ok(html.includes('href="/demo/reel"') && html.includes('금요 상영표 만들기'))
  assert.ok(html.includes('편지 링크 만들기') && html.includes('보낼 링크 복사'))
  assert.ok(html.includes('/share/reel-guide.png?v='))
  assert.equal((await get('/share/reel-guide.png', { method: 'HEAD' })).status, 200)
  assert.match(html, /영화 편지의 기획과 화면 구성.*Claude Fable 5\.2/)
  const css = await get('/arcade/help.css')
  assert.equal(css.status, 200)
  assert.match(css.headers.get('content-type'), /^text\/css/)
})

test('public forms include working controls before hydration, and stale tabs cannot mislabel fresh results', async (t) => {
  const { get, post } = await setup(t)
  const join = await (await get('/join')).text()
  assert.match(join, /<form id="join-form"/)
  assert.match(join, /id="room-code"/)
  for (const key of Object.keys(topics)) {
    const initial = await (await get('/new/' + key + '?size=4')).text()
    assert.match(initial, /id="room-title"/)
    assert.match(initial, /4명<\/b>/)
    assert.doesNotMatch(initial, /class="loader"/)
  }
  const old = '2026-12-13'
  for (const key of ['topic', 'picks']) {
    const response = await get('/api/' + key + '/movie?week=' + old)
    assert.equal(response.status, 409)
    const warning = await response.json()
    assert.equal(warning.reason, 'week_changed')
    assert.match(warning.error, /새로고침/)
  }
  assert.equal((await post('/api/preview', { topic: 'movie', week: old })).status, 409)
  assert.equal((await post('/api/rooms', { topic: 'movie', week: old })).status, 409)
  assert.equal((await get('/api/picks/movie?week=' + week)).status, 200)
})
test('a cold start carries the upstream retry window into HTTP', async (t) => {
  const { get, store } = await setup(t)
  store.catalog = () => null
  store.snapshot = null
  store.retryAt = Date.now() + 600000
  const r = await get('/')
  assert.equal(r.status, 503)
  assert.ok(+r.headers.get('retry-after') >= 599)
})

test('every film credits the questions and cards in its recording', async (t) => {
  const { get } = await setup(t)
  for (const [url, sources] of [
    ['/demo/arcade', [
      'q/film-hollywood-best-general-3', 'e/패밀리-어페어',
      'q/film-animated-best-general', 'e/플리',
      'q/travel-countries-best-general-5', 'e/포르투갈',
      'q/travel-countries-best-general-6', 'e/모리셔스',
      'q/gaming-pc-best-general-5', 'e/마인크래프트',
    ]],
    ['/demo', ['q/film-korean-best-general-6', 'e/기적', 'e/7번방의-선물', 'e/리틀-포레스트', 'e/수상한-그녀',
      'q/korean-movies-internationally-acclaimed-ko', 'e/괴물', 'e/박쥐', 'e/버닝', 'e/부산행']],
    ['/demo/ticket', ['q/film-japanese-best-general-2', 'q/film-japanese-best-general', 'c/content-film-japanese',
      'e/러브레터-1995년-영화', 'e/바닷마을-다이어리']],
    ['/demo/duo', ['q/pc-games-all-time-ko', 'q/gaming-pc-best-general-5', 'e/마인크래프트', 'e/stardew-valley-2']],
    ['/demo/short', ['q/travel-attractions-best-general-2', 'e/서울하수도과학관',
      'q/korean-movies-internationally-acclaimed-ko', 'e/밀양']],
    ['/demo/night', ['q/film-korean-best-general-6', 'q/korean-films-all-time-ko',
      'q/korean-movies-internationally-acclaimed-ko', 'e/극한직업', 'e/기생충']],
  ]) {
    const body = (await (await get(url)).text()).split('id="script"')[1]
    for (const suffix of sources) {
      assert.ok(body.includes('https://www.genrank.com/ko-kr/' + encodeURI(suffix)), url + ' ' + suffix)
    }
  }
})
test('historical links follow a specific measurement from a room through the candidate, question and category', async (t) => {
  const { get, store } = await setup(t)
  const old = '2026-12-13'
  const slug = Object.keys(topics.movie.questions)[0]
  const prior = structuredClone(questions)
  prior[slug].items[0].name = '지난 주 후보'
  prior[slug].category = 'content-film'
  const archive = createCatalog({ week: old, questions: prior })
  store.programme = (w) => (w === old ? archive : undefined)
  const ref = '/e/movie/stardew-valley-2?week=' + old
  const entity = await (await get(ref)).text()
  assert.match(entity, /지난 주 후보/)
  assert.match(entity, /noindex/)
  const q = '/q/' + slug + '?week=' + old
  assert.ok(entity.includes(q))
  const detail = await (await get(q)).text()
  assert.ok(detail.includes(ref))
  assert.ok(detail.includes('/c/content-film?week=' + old))
  const category = await (await get('/c/content-film?week=' + old)).text()
  assert.ok(category.includes(q))
  const group = '/topic/movie?week=' + old
  for (const html of [entity, detail, category]) {
    assert.ok(html.includes('class="overline" href="' + group + '"'))
    assert.doesNotMatch(html, /href="\/topic\/movie"/)
  }
  const topic = await (await get(group)).text()
  assert.ok(topic.includes(q) && topic.includes('/c/content-film?week=' + old))
  const fresh = await (await get('/e/movie/stardew-valley-2?week=2026-10-04')).text()
  assert.ok(fresh.includes('요청한 주') && fresh.includes(week))
  assert.doesNotMatch(fresh, /지난 주 후보/)
})

test('the filmed score reference can use an archived week without moving the player or their deck', async (test) => {
  const { get, store } = await setup(test)
  const then = '2026-12-13'
  const [a, b] = Object.keys(topics.movie.questions)
  const question = (n) => ({
    text: '영상 속 영화?', from: then, items: [{ id: 'one', slug: 'one', name: '첫날의 영화', n, d: 24, by: [['Model', n, 24]] }],
  })
  const archive = createCatalog({ week: then, questions: { [a]: question(1), [b]: question(19) } })
  store.programme = (key) => key === then ? archive : undefined
  const url = '/arcade/telepathy?scoreWeek=' + then
  const html = await (await get(url)).text()
  assert.ok(html.includes('data-week="' + week + '" data-live-week="' + week + '"'))
  assert.ok(html.includes('href="' + site + '/arcade/telepathy"'))
  assert.ok(html.includes('href="/e/movie/one?week=' + then + '"') && html.includes('첫날의 영화'))
  assert.ok(html.includes(then + ' 기준으로 계산한 점수') && html.includes('새 게임은 ' + week))
  assert.ok(html.includes('25점') && html.includes('100점'))
  assert.equal((await (await get('/api/arcade/pack')).json()).week, week)
  assert.doesNotMatch(await (await get('/arcade/telepathy')).text(), /첫날의 영화/)
  assert.doesNotMatch(await (await get('/arcade/telepathy/ABCDEFGHJ?scoreWeek=' + then)).text(), /첫날의 영화/)
  store.programme = () => undefined
  const expired = await (await get(url)).text()
  assert.match(expired, /보관 기간이 지났어요/)
  assert.doesNotMatch(expired, /첫날의 영화/)
  assert.ok((await (await get('/demo/arcade')).text()).includes('/arcade/telepathy?scoreWeek=' + week + '#score-guide'))
})

test('the Friday festival film has a permanent address, captions, chapters and an honest archive fallback', async (test) => {
  const { get } = await setup(test)
  const response = await get('/demo/reel')
  assert.equal(response.status, 200)
  const html = await response.text()
  assert.match(html, /<link rel="canonical" href="https:\/\/example.org\/demo\/reel">/)
  assert.match(html, /property="og:video" content="https:\/\/example.org\/demo-reel.mp4\?v=/)
  assert.match(html, /<source src="\/demo-reel.mp4\?v=\d+" type="video\/mp4">/)
  assert.match(html, /<source src="\/demo-reel.webm\?v=\d+" type="video\/webm">/)
  assert.match(html, /<track kind="captions" label="한국어" srclang="ko" src="\/demo-reel.ko.vtt/)
  assert.match(html, /href="\/\?week=2026-12-27">영상 속 상영표 만들기/)
  assert.ok(html.includes('href="/?week=2026-12-27#special">12월 특집에서 직접 지워 보기'))
  assert.match(html, /촬영한 주의 영화 목록을 불러오지 못했어요/)
  assert.doesNotMatch(html, /id="record-\d+"|<script type="module" src="\/client.js/)
  assert.equal((html.match(/data-action="play-chapter"/g) || []).length, 7)
  assert.equal((html.match(/data-action="play-scene"/g) || []).length, 7)
  assert.ok((await (await get('/sitemap.xml')).text()).includes('<loc>' + site + '/demo/reel</loc>'))
  for (const path of ['/demo-controls.js','/reel-video.css','/share/demo-reel.png']) {
    assert.equal((await get(path, { method: 'HEAD' })).status, 200)
  }
  const captions = await get('/demo-reel.ko.vtt')
  assert.equal(captions.status, 200)
  assert.match(captions.headers.get('content-type'), /^text\/vtt/)
  const [header, ...cues] = (await captions.text()).trim().split('\n\n')
  assert.equal(header, 'WEBVTT')
  assert.equal(cues.length, 19)
  assert.match(cues[2], /GenRank API로/)
  assert.match(cues[11], /나, 그거 봤어/)
  assert.match(cues[13], /명량/)
  assert.match(cues[16], /달력에/)
  assert.doesNotMatch(html, /href="#record-(6|16)"|#cut=/)
  let prev = '00:00:00.000'
  for (const cue of cues) {
    const [range, line] = cue.split('\n')
    const [from, arrow, to] = range.split(' ')
    assert.equal(arrow, '-->')
    assert.equal(from, prev)
    assert.ok(to > from && html.includes(line))
    prev = to
  }
  assert.equal(prev, '00:00:45.000')
})
