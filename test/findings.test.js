import { test } from 'node:test'
import assert from 'node:assert/strict'
import { createCatalog, rank } from '../match.js'
import { movieStudy, movieNight, pairStudy } from '../findings.js'
import { frame, pageFor, pageMeta, sitemap } from '../pages.js'
import { calendarFile } from '../public/appointment.js'
import { programUrl } from '../public/program.js'
import { topics } from '../topics.js'

const [a, b, c, d, e, f] = Object.keys(topics.movie.questions)
const week = '2026-12-20'
const film = (id, n = 4) => ({ id, name: id, slug: id, n, d: 6, by: [['A', n, 6]] })
function snapshot(entries) {
  const questions = Object.fromEntries(
    Object.entries(entries).map(([slug, items]) => [slug, { text: slug + '?', from: week, items }])
  )
  return createCatalog({ week, questions })
}
const three = () =>
  snapshot({
    [a]: [film('ab'), film('ac'), film('weak', 1)],
    [b]: [film('ab'), film('bc'), film('weak', 2)],
    [c]: [film('bc'), film('ac')],
  })
const choices = (...qs) => qs.map((q) => ({ q }))
const site = 'https://example.org'

test('pairwise film overlap can hide a three-way gap and every lock covers all three', () => {
  const t = three().movie
  const summary = movieStudy(t)
  assert.deepEqual(summary, { total: 1, pairwise: 1, triples: [[a, b, c]] })
  const { plans, total, groups } = movieNight(t)
  assert.equal(total, 4)
  assert.deepEqual(
    groups.map((g) => g.rows.length),
    [2, 1, 1]
  )
  assert.equal(plans.length, 3)
  assert.deepEqual(new Set(plans.flatMap((p) => p.both)), new Set([a, b, c]))
  for (const p of plans) {
    assert.equal(p.dates.length, 2)
    assert.equal(
      p.dates.some((r) => r.name === 'weak'),
      false
    )
    assert.notEqual(p.dates[0].slug, p.dates[1].slug)
    for (const row of p.dates) {
      assert.ok(row.evidence.some((s) => s.q === p.both[0]))
      assert.equal(row.id, undefined)
      assert.equal(row.proposed, undefined)
    }
    assert.deepEqual(new Set(p.dates.flatMap((r) => r.evidence.map((s) => s.q))), new Set([a, b, c]))
  }
})

test('one result takes precedence, and changing the measurement invalidates the derived study', () => {
  const first = three().movie
  assert.equal(movieStudy(first).triples.length, 1)
  const second = snapshot({ [a]: [film('z')], [b]: [film('z')], [c]: [film('z')] }).movie
  assert.equal(movieStudy(second).pairwise, 1)
  assert.equal(movieStudy(second).triples.length, 0)
  assert.equal(movieNight(second), null)
  assert.deepEqual(rank(second, choices(a, b, c)).plans, [])
  assert.equal(movieStudy(first).triples.length, 1)
})

test('a repeated reason, private proposal and order cannot change the programme, a veto can', () => {
  const t = three().movie
  const before = rank(t, choices(a, b, c))
  const again = rank(t, [{ q: c, id: 'ac' }, ...choices(b, a, c)])
  assert.deepEqual(again.plans, before.plans)
  const locked = rank(t, choices(a, b, c), ['ab'])
  assert.ok(locked.plans.length)
  assert.ok(locked.plans.every((p) => p.dates.every((v) => v.name !== 'ab')))
  assert.ok(locked.plans.find((p) => p.both.includes(a)).dates.some((x) => x.name === 'weak'))
  assert.deepEqual(rank(t, choices(a, b, c), ['ab', 'weak', 'ac']).plans, [])
})

test('two-date search includes lower ranked groups and refuses to drop even one of six reasons', () => {
  const all = [a, b, c, d, e, f]
  const t = snapshot(
    Object.fromEntries(
      all.map((q, i) => [q, [...(i < 5 ? [film('almost')] : []), film(i < 3 ? 'left' : 'right')]])
    )
  ).movie
  const result = rank(t, choices(...all), [], { limit: 1 })
  assert.equal(result.count, 0)
  assert.deepEqual(
    result.top.map((r) => r.name),
    ['almost']
  )
  assert.ok(result.plans.length)
  assert.deepEqual(
    new Set(result.plans.flatMap((p) => p.dates.flatMap((r) => r.evidence.map((s) => s.q)))),
    new Set(all)
  )
  assert.deepEqual(rank(t, choices(...all), ['right']).plans, [])
})

test('both games must fit everyone and unknown capacity cannot enter a second date', () => {
  const [x, y] = topics.game.samples
  const t = snapshot({
    [x]: [film('잇-테이크-투'), film('unknown')],
    [y]: [film('terraria-2')],
  }).game
  assert.equal(rank(t, choices(x, y)).plans.length, 1)
  assert.deepEqual(rank(t, choices(x, x, y)).plans, [])
})

test('gap count distinguishes real alternatives from impossible changes', () => {
  const data = snapshot({ [a]: [film('z')], [b]: [film('b')], [c]: [film('q')] })
  const study = pairStudy(data)
  assert.deepEqual([study.total, study.gaps, study.solved], [3, 3, 0])
  assert.equal(pairStudy(three()).gaps, 0)
})

test('home launches all 24 games and weekend preserves the two-week movie bill in HTML', () => {
  const catalog = three()
  const home = pageFor(catalog, new URL('/', site))
  const homeHtml = frame({ ...home, week }, site)
  assert.ok(homeHtml.includes('AI 답변으로 즐기는 <strong>미니게임 24개</strong>'))
  assert.ok(homeHtml.includes('href="/quiz"'))
  const buttons = [...homeHtml.matchAll(/data-guide="([^"]+)"/g)].map((m) => m[1])
  assert.equal(buttons.length, 24)
  assert.deepEqual(buttons, [...homeHtml.matchAll(/data-tile="([^"]+)"/g)].map((m) => m[1]))
  assert.ok(homeHtml.includes('id="game-guide"') && homeHtml.includes('/arcade/guide.js'))
  assert.equal(new Set([...homeHtml.matchAll(/data-tile="([^"]+)"/g)].map((m) => m[1])).size, 24)
  assert.ok(homeHtml.includes('href="/arcade/telepathy"'))
  assert.ok(homeHtml.includes('href="/quiz"'))
  assert.ok(homeHtml.includes('출처: GenRank.com'))
  assert.ok(homeHtml.includes(week + ' 기준'))
  assert.ok(homeHtml.includes('href="/weekend"'))
  assert.ok(homeHtml.includes('href="/discover"'))
  assert.ok(homeHtml.includes('href="/new"') && homeHtml.includes('href="/join"'))

  const weekend = pageFor(catalog, new URL('/weekend', site))
  const html = frame({ ...weekend, week }, site)
  assert.ok(html.includes('둘씩은 4편'))
  assert.ok(html.includes('셋이선'))
  assert.ok(html.includes('두 번 다 지킬 조건'))
  assert.ok(html.includes('출처: GenRank.com'))
  assert.ok(html.includes(week + ' 기준'))
  assert.ok(html.includes('data-bill-act="save"'))
  for (const slug of [a, b, c])
    assert.ok(html.includes('href="https://www.genrank.com/ko-kr/q/' + slug + '"'))
  assert.ok(html.includes('href="https://www.genrank.com/ko-kr/e/ab"'))
  const map = sitemap(catalog, site)
  const meta = ['/', '/weekend', '/quiz', '/types', '/explore', '/type/global-hongdae', '/discover', '/topic/movie', '/q/' + a, '/q/' + b, '/e/movie/ab'].map((path) => {
    assert.ok(map.includes('<loc>' + site + path + '</loc>'))
    const page = pageFor(catalog, new URL(path, site))
    const view = frame({ ...page, week }, site)
    assert.ok(!view.includes('noindex'))
    assert.ok(view.includes('rel="canonical" href="' + site + path + '"'))
    assert.ok(view.includes('property="og:image:alt"'))
    return pageMeta(page)
  })
  for (const field of ['title', 'desc', 'share'])
    assert.equal(new Set(meta.map((m) => m[field])).size, meta.length)
  const input = pageFor(catalog, new URL('/try/movie?p=' + a + '&p=' + b, site))
  assert.ok(input.private)
  assert.equal(pageMeta(input).hash, '')
})

test('a two-event calendar keeps unique event IDs, line folds and a single calendar envelope', () => {
  const dates = [1, 2].map((n) => ({
    uid: 'saved-' + n,
    start: Date.UTC(2027, 0, n),
    minutes: 90,
    title: '함께 볼 영화'.repeat(12),
    description: '친구, 가족\n모두',
  }))
  const text = calendarFile(dates)
  assert.equal(text.match(/BEGIN:VCALENDAR/g).length, 1)
  assert.equal(text.match(/BEGIN:VEVENT/g).length, 2)
  assert.equal(text.match(/END:VEVENT/g).length, 2)
  assert.ok(text.includes('UID:saved-1@') && text.includes('UID:saved-2@'))
  assert.ok(text.split('\r\n').every((s) => Buffer.byteLength(s) <= 75))
})

test('shared pair keeps the intended order, discloses no invitation and rejects stale or forged data', () => {
  const catalog = three()
  const link = new URL(
    programUrl(
      {
        key: 'movie',
        week,
        size: 3,
        questions: [a, b, c],
        dates: [{ slug: 'bc' }, { slug: 'ab' }],
        room: 'PRIVATE',
        name: 'SOMEONE',
        token: 'SECRET',
      },
      site
    )
  )
  assert.doesNotMatch(link.href, /PRIVATE|SOMEONE|SECRET/)
  const page = pageFor(catalog, link)
  assert.equal(page.private, true)
  assert.ok(page.body.indexOf('/e/movie/bc') < page.body.indexOf('/e/movie/ab'))
  assert.ok(frame(page, site).includes('noindex'))
  link.searchParams.set('week', '2026-12-13')
  assert.ok(pageFor(catalog, link).body.includes('AI 추천 기록이 바뀌었어요'))
  for (const [key, value] of [
    ['size', 2],
    ['q', 'bad'],
    ['pick', 'missing'],
    ['week', 'arbitrary'],
  ]) {
    const invalid = new URL(link)
    invalid.searchParams.set(key, value)
    assert.equal(pageFor(catalog, invalid).status, 400)
  }
  link.searchParams.set('pick', 'ab')
  link.searchParams.append('pick', 'weak')
  assert.equal(pageFor(catalog, link).status, 400)
})
