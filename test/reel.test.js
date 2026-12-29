import assert from 'node:assert/strict'
import { test } from 'node:test'
import { createCatalog } from '../match.js'
import { programmeFor } from '../reel.js'
import { cut, evidence, switchCut } from '../public/reel-engine.js'
import { entryView, resultView } from '../public/reel-view.js'
import { frame, pageFor, pageMeta, sitemap } from '../pages.js'
import { aiServices } from '../public/ai.js'
import { source } from '../public/text.js'

const site = 'https://example.invalid'
const question = 'korean-films-all-time-ko'
const dates = ['2026-12-06', '2026-12-13', '2026-12-20', '2026-12-27']
const week = dates.at(-1)
const base = ['극한직업', '기생충', '올드보이']
const initial = () => new Set(base)
function fixture(extra = '명량') {
  // Deliberately use a different answer, title order, AI and week from production.
  const answers = Array.from({ length: 24 }, () => ['시', '하녀', '살인의-추억', ...base])
  answers[14] = [base[2], extra, base[0], base[1]]
  answers[20] = [...base]
  answers[2] = [base[0], '시', base[1]]
  const items = [...new Set(answers.flat())].map((slug) => {
    const indices = answers.flatMap((list, n) => list.includes(slug) ? [n] : [])
    const by = aiServices.map((ai, i) => [ai, indices.filter((n) => n % 6 === i).length, 4])
    return { name: slug, id: slug, slug, n: indices.length, d: 24, by }
  })
  return {
    week,
    questions: {
      [question]: { week, from: dates[0], slug: question, category: 'content-film-korean', text: '역대 최고의 한국 영화는?', items },
    },
    answerWeeks: dates.map((week, i) => ({
      slug: question, week, services: answers.slice(i * 6, (i + 1) * 6),
    })),
  }
}
const issueFor = (snapshot) => programmeFor(createCatalog(snapshot).movie).get('/')

test('same-week totals are checked but the remaining film comes from one real row', () => {
  const issue = issueFor(fixture())
  const data = evidence(issue, initial())
  assert.equal(issue.start, 20)
  assert.equal(data.pick.id, 14)
  assert.equal(data.pick.ai, 'Gemini')
  assert.equal(data.previous.week, week)
  assert.equal(data.together.length, 23)
  assert.equal(data.oneMore.length, 1)
  assert.deepEqual(data.pick.left, ['명량'])
  assert.equal(data.common, '시')
  assert.equal(issue.films['시'].count, 22)
  const other = issueFor(fixture('헤어질-결심'))
  assert.deepEqual(cut(other, initial()).pick.left, ['헤어질-결심'])
  assert.deepEqual(cut(issue, initial()).pick.left, ['명량'])
})

test('selecting a subset changes the answer, without mixing answers or saving an alternate', () => {
  const issue = issueFor(fixture())
  const seen = initial()
  const change = switchCut(issue, seen)
  assert.equal(change.slug, '올드보이')
  assert.deepEqual(change.next.left, ['시'])
  assert.deepEqual(seen, initial())
  assert.match(resultView(issue, change.alternate), /data-title="시"/)
  assert.match(resultView(issue, seen), /data-title="명량"/)
  for (let n = 0; n < 8; n++) {
    const chosen = new Set(base.filter((_, i) => n & (1 << i)))
    const result = cut(issue, chosen)
    if (result.single.length) {
      const row = result.single[0]
      const rest = issue.rows[row.id].titles.filter((key) => !chosen.has(key))
      assert.deepEqual(row.left, rest)
      assert.equal(rest.length, 1)
      assert.ok(row.hit.length > 0)
      assert.ok(!chosen.has(row.left[0]))
    } else {
      assert.ok(result.pick.left.length > 1)
      assert.ok(!resultView(issue, chosen).includes('class="sheet result"'))
    }
  }
  assert.match(resultView(issue, new Set()), /세 편이/)
  assert.match(resultView(issue, new Set(Object.keys(issue.films))), /더 소개할 영화가 없어요/)
})

test('a missing, duplicate, unknown or inconsistent measurement never creates an extra film', () => {
  for (const modify of [
    (s) => { s.answerWeeks.pop() },
    (s) => { s.answerWeeks.push(s.answerWeeks[0]) },
    (s) => { s.answerWeeks[0].services.pop() },
    (s) => { s.answerWeeks[0].services[0].push('자료에-없는-제목') },
    (s) => { s.questions[question].items[0].n++ },
    (s) => { s.questions[question].items[0].by[0][1]-- },
    (s) => { s.questions[question].from = dates[1] },
  ]) {
    const broken = fixture()
    modify(broken)
    assert.equal(issueFor(broken), undefined)
    const page = pageFor(createCatalog(broken), new URL('/', site))
    assert.match(page.body, /아직 한 편을/)
    assert.ok(!page.body.includes('id="reel-data"'))
  }
})

test('ties respect overlap, then lower frequency, then recency. Unknown titles stay in the response', () => {
  const issue = issueFor(fixture())
  const seen = initial()
  issue.rows[0].titles = ['하녀', ...base]
  issue.rows[1].titles = ['시', ...base]
  issue.rows[3].titles = ['확인-전', '명량', ...base]
  issue.films['확인-전'] = { eligible: false, count: 1 }
  assert.equal(cut(issue, seen).pick.id, 14)
  issue.films['명량'].count = 24
  assert.equal(cut(issue, seen).pick.id, 0)
  issue.films['하녀'].count = 24
  assert.equal(cut(issue, seen).pick.id, 1)
  issue.films['시'].count = 24
  const { pick, cuts } = cut(issue, seen)
  assert.equal(pick.id, 14)
  assert.equal(cuts[3].eligible, false)
  assert.deepEqual(cuts[3].left, ['확인-전', '명량'])
})

test('the opening HTML includes the discovery, date, raw list, source links and separate public URLs', () => {
  const catalog = createCatalog(fixture())
  const page = pageFor(catalog, new URL('/', site))
  const html = frame(page, site)
  assert.ok(html.includes('이 세 편,'))
  assert.ok(html.includes('23개에 이 세 편이'))
  assert.ok(html.includes('명량'))
  assert.ok(html.includes('2026-12-27 기준 4주'))
  assert.equal(html.match(/data-seat="/g).length, 24)
  assert.ok(!html.includes('noindex'))
  assert.ok(html.includes('href="' + source('q', question) + '"'))
  assert.ok(html.includes('href="' + source('e', '명량') + '"'))
  assert.ok(html.includes('href="' + source('c', 'content-film-korean') + '"'))
  const paths = ['/', '/arcade', '/q/' + question, '/c/content-film-korean', '/e/movie/' + encodeURIComponent('명량')]
  const xml = sitemap(catalog, site)
  const pages = paths.map((path) => {
    assert.ok(xml.includes('<loc>' + site + path + '</loc>'), path)
    return pageMeta(pageFor(catalog, new URL(path, site)))
  })
  for (const key of ['title', 'desc', 'share']) assert.equal(new Set(pages.map((page) => page[key])).size, paths.length)
  assert.equal(pageFor(catalog, new URL('/?zone=6', site)).path, '/arcade')
  assert.equal(pageFor(catalog, new URL('/reel/missing', site)).status, 404)
})

test('question and title markup is escaped in the server document and interactive views', () => {
  const issue = issueFor(fixture())
  issue.text = '<img onerror="bad">'
  issue.films['명량'].name = '</script>'
  for (const html of [entryView(issue), resultView(issue, initial())]) {
    assert.ok(html.includes('&lt;img'))
    assert.ok(html.includes('&lt;/script&gt;'))
    assert.ok(!html.includes('<img onerror=') && !html.includes('</script>'))
  }
})
