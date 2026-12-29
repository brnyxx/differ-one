import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { programme } from '../public/reel-programme.js'

test('the original Korean, family and world film lists have a viewing page for every title', () => {
  const titles = [
    '기생충', '살인의-추억', '올드보이', '시', '하녀', '명량', '헤어질-결심', '오발탄', '공동경비구역-jsa', '극한직업',
    '라디오-스타-영화', '완득이', '7번방의-선물', '국제시장', '아이-캔-스피크-2017년-영화', '수상한-그녀', '리틀-포레스트',
    '시민-케인', '잔느-딜망', '대부', '대부-2', '현기증', '쇼생크-탈출', '2001-스페이스-오디세이-2',
  ]
  for (const slug of titles) assert.ok(Object.hasOwn(programme, slug), slug)
  assert.equal(programme['하녀'].year, 1960)
  assert.equal(programme['올드보이'].year, 2003)
  assert.match(programme['올드보이'].watch, /\/oldeuboi$/)
  assert.equal(programme['대부-2'].year, 1974)
  assert.notEqual(programme['대부-2'].watch, programme['대부'].watch)
})

test('each film has credits and a short, two-sentence introduction of its own', () => {
  const intros = new Set()
  for (const [slug, film] of Object.entries(programme)) {
    assert.ok(film.title.trim() && film.director.trim(), slug)
    assert.ok(Number.isInteger(film.year) && film.year >= 1888, slug)
    if (film.minutes !== undefined) assert.ok(Number.isInteger(film.minutes) && film.minutes > 0, slug)
    assert.ok(film.intro.length >= 45 && film.intro.length <= 83, slug)
    assert.match(film.intro, /^[^.!?\n]+[.!?] [^.!?\n]+[.!?]$/u, slug)
    assert.ok(!intros.has(film.intro), slug)
    intros.add(film.intro)
  }
})

test('viewing links lead to a specific film and distinguish on-site access from streaming', () => {
  const routes = {
    'www.justwatch.com': /^\/kr\/영화\/[\w-]+$/,
    'www.netflix.com': /^\/kr\/title\/\d+$/,
    'www.tving.com': /^\/contents\/M\d+$/,
    'www.youtube.com': /^\/watch\?v=[\w-]{11}$/,
    'www.kmdb.or.kr': /^\/db\/(?:videos\/\d+|kor\/detail\/movie\/K\/00609)$/,
  }
  for (const [slug, film] of Object.entries(programme)) {
    const url = new URL(film.watch)
    assert.equal(url.protocol, 'https:', slug)
    assert.ok(Object.hasOwn(routes, url.host), slug)
    assert.match(decodeURI(url.pathname) + url.search, routes[url.host], slug)
    assert.match(film.watchLabel, /[가-힣]/u, slug)
    if (url.host === 'www.kmdb.or.kr') {
      if (url.pathname.includes('/videos/')) assert.match(film.watchLabel, /영상도서관/, slug)
      else {
        assert.equal(slug, '하녀')
        assert.match(film.watchLabel, /본편/)
      }
    }
    assert.equal(new URL(film.source).protocol, 'https:', slug)
    assert.notEqual(film.watch, film.source, slug)
  }
})

test('each GenRank slug links to the same viewing page and source in the catalogue', async () => {
  const docs = await readFile(new URL('../docs/reel-sources.md', import.meta.url), 'utf8')
  const rows = docs.split('\n').filter(line => line.startsWith('| ['))
  for (const [slug, film] of Object.entries(programme)) {
    const row = rows.find(line => line.includes('](https://www.genrank.com/ko-kr/e/' + slug + ')'))
    assert.ok(row?.includes('](' + film.watch + ')'), slug)
    assert.ok(row.includes('](' + film.source + ')'), slug)
  }
})
