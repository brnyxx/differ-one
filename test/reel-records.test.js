import { test } from 'node:test'
import assert from 'node:assert/strict'
import { createCatalog } from '../match.js'
import { pageFor, frame, pageMeta, sitemap } from '../pages.js'
import { aiServices } from '../public/ai.js'
import { source } from '../public/text.js'
import { programme } from '../public/reel-programme.js'
import { programmeFor } from '../reel.js'
import { cut } from '../public/reel-engine.js'
import { readTicket, screenings } from '../public/reel-model.js'

const site = 'https://example.org'
const slug = 'korean-films-all-time-ko'
const category = 'content-film-korean'
const weeks = ['2026-12-06', '2026-12-13', '2026-12-20', '2026-12-27']
const week = weeks.at(-1)
const film = '/e/movie/' + encodeURIComponent('시')
const question = '/q/' + slug
const index = '/c/' + category
const get = (catalog, path) => pageFor(catalog, new URL(path, site))

function snapshot() {
  const list = ['하녀', '명량', '기생충']
  const answers = Array.from({ length: 24 }, (_, i) => i === 9 ? [...list, '시'] : list)
  const items = [...list, '시'].map((name) => {
    const by = aiServices.map((ai, k) => [ai, answers.filter((row, i) => i % 6 === k && row.includes(name)).length, 4])
    return { name, id: name, slug: name, d: 24, n: by.reduce((sum, [, n]) => sum + n, 0), by }
  })
  return {
    week,
    questions: { [slug]: { text: '역대 최고의 한국 영화는?', from: weeks[0], category, items } },
    answerWeeks: weeks.map((week, i) => ({ week, slug, services: answers.slice(i * 6, i * 6 + 6) })),
  }
}

test('film records keep public metadata and direct evidence links outside the arcade layout', () => {
  const catalog = createCatalog(snapshot())
  const xml = sitemap(catalog, site)
  const shares = new Set()
  for (const [path, target, kind, id] of [
    ['/topic/movie', index, 'c', category], [index, question, 'q', slug],
    [question, film, 'e', '시'], [film, question, 'q', slug],
  ]) {
    const page = get(catalog, path)
    const html = frame(page, site)
    assert.equal(page.reelRecord, true)
    assert.ok(!page.reel && !page.home && !page.private)
    assert.ok(xml.includes('<loc>' + site + path + '</loc>'))
    assert.ok(html.includes('rel="canonical" href="' + site + path + '"'))
    assert.ok(html.includes('href="' + target + '"') && html.includes(source(kind, id)))
    assert.ok(html.includes('/reel-records.css') && html.includes('남은 한 편') && html.includes(week))
    assert.match(html, /<svg class="print"/)
    assert.doesNotMatch(html, /arcade-bar|player-pass|noindex|<script|class="wallet"|undefined|NaN/)
    const { share, title } = pageMeta(page)
    assert.ok(title && share.startsWith('/social/movie/') && html.includes(site + share))
    shares.add(share)
  }
  assert.equal(shares.size, 4)
  assert.ok(!get(catalog, '/topic/game').reelRecord)
})

test('one mention can be traced to its actual week and service, with separate film credits', () => {
  const catalog = createCatalog(snapshot())
  const { body } = get(catalog, film)
  const list = body.split('class="record-weeks"')[1].split('</details>')[0]
  assert.equal((list.match(/<li>/g) || []).length, 4)
  const rows = [...list.matchAll(/<li>(.*?)<\/li>/gs)].map((m) => m[1])
  assert.deepEqual(rows.map((r) => r.match(/datetime="([^"]+)"/)[1]), [...weeks].reverse())
  assert.deepEqual(rows.map((r) => (r.match(/class="ai-mark"/g) || []).length), [0, 0, 1, 0])
  assert.ok(rows[2].includes(aiServices[3]))
  assert.ok(body.includes(source('e', '시')) && body.includes(source('c', category)))
  assert.ok(body.includes(programme['시'].watch) && body.includes(programme['시'].source))
  assert.ok(body.includes(programme['시'].director))
})

test('a missing or inconsistent answer cannot supply weekly evidence or a film replay', () => {
  for (const change of [
    (data) => data.answerWeeks.pop(),
    (data) => data.answerWeeks[1].services[3].pop(),
    (data) => data.questions[slug].items.at(-1).by[3][1]++,
  ]) {
    const data = snapshot()
    change(data)
    const { body } = get(createCatalog(data), film)
    assert.match(body, /4주 합계만/)
    assert.match(body, /답변 24개 중 <strong>1개<\/strong>/)
    assert.doesNotMatch(body, /class="record-weeks"|class="record-replay"/)
  }
})

test('film and question examples open a Friday programme with the advertised first film', () => {
  const catalog = createCatalog(snapshot())
  const issues = programmeFor(catalog.movie)
  for (const path of [question, film]) {
    const { body } = get(catalog, path)
    const link = body.match(/href="([^"]+#fri=[^"]+)"/)[1].replaceAll('&amp;', '&')
    const url = new URL(link, site)
    const issue = issues.get(url.pathname)
    const { seeds, start } = readTicket(issue, url.hash)
    assert.equal(url.searchParams.get('week'), week)
    assert.equal(new Date(start).getUTCDay(), 5)
    assert.deepEqual(seeds, ['하녀', '명량', '기생충'])
    assert.equal(screenings(issue, seeds)[0].slug, '시')
    const [answer] = cut(issue, new Set(seeds)).single
    assert.deepEqual(answer.left, ['시'])
    assert.ok(body.includes(answer.week) && body.includes(answer.ai))
  }
})

test('archived film records retain the requested week and render untrusted labels as text', () => {
  const data = snapshot()
  data.questions[slug].text = '어떤 영화? <img onerror="bad">'
  const catalog = createCatalog(data)
  const suffix = '?week=' + week
  for (const [path, next] of [[film, question], [question, index], [index, question], ['/topic/movie', index]]) {
    const page = get(catalog, path + suffix)
    const html = frame({ ...page, private: true, delayed: true, retryNotice: '재시도 <bad>' }, site)
    assert.ok(html.includes('href="' + next + suffix + '"'))
    assert.ok(html.includes('noindex') && html.includes('재시도 &lt;bad&gt;'))
    assert.ok(html.includes('&lt;img onerror='))
    assert.doesNotMatch(html, /<img onerror|href="\/film\?title=|href="\/ticket\//)
  }
})
