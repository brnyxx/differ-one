import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { join } from 'node:path'
import { readIndex, dataDir } from '../sync.js'
import { createCatalog, rank } from '../match.js'
import { movieNight, movieStudy, pairStudy } from '../findings.js'
import { pageFor, pageMeta, sitemap, frame } from '../pages.js'

const data = await readIndex()
if (!data) throw new Error('Run npm run sync first.')
const catalog = createCatalog(data)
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
const images = new Set(),
  titles = new Set(),
  descriptions = new Set()
let questionPages = 0,
  entityPages = 0,
  questionLinks = 0,
  generated = 0
for (const url of urls) {
  const page = pageFor(catalog, url)
  assert.ok(!page.private && !page.status, url.pathname)
  const html = frame({ ...page, week: data.week }, origin)
  assert.ok(!html.includes('noindex') && !html.includes('undefined'), url.pathname)
  assert.ok(html.includes('href="' + url.href + '"'), url.pathname)
  assert.ok(html.includes('출처: GenRank.com') && html.includes(data.week), url.pathname)
  const { hash, desc, share, title } = pageMeta(page)
  assert.ok(desc && title && share)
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
  if (hash && process.argv.includes('--cards')) {
    const bytes = await readFile(join(dataDir, 'cards', hash + '.png'))
    assert.ok(bytes.subarray(1, 4).toString() === 'PNG')
    assert.equal(bytes.readUInt32BE(16), 1200)
    assert.equal(bytes.readUInt32BE(20), 630)
    generated++
  }
}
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
      film: { total, pairwise, gaps },
      pairs: { checked: two.total, gaps: two.gaps, alternatives: two.solved },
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
