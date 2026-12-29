import { test } from 'node:test'
import assert from 'node:assert/strict'
import { programme } from '../public/reel-programme.js'
import { artSlugs, printFor } from '../public/reel-art.js'

const films = [
  '기생충', '살인의-추억', '올드보이', '시', '명량', '하녀', '헤어질-결심', '오발탄',
  '극한직업', '7번방의-선물', '국제시장', '완득이', '아이-캔-스피크-2017년-영화',
  '라디오-스타-영화', '수상한-그녀', '리틀-포레스트', '공동경비구역-jsa',
  '시민-케인', '잔느-딜망', '현기증', '2001-스페이스-오디세이-2', '대부', '쇼생크-탈출', '대부-2',
]

test('each film in the first two issues and the matched results has a distinct print', () => {
  assert.deepEqual(new Set(artSlugs), new Set(Object.keys(programme)))
  for (const slug of films) assert.ok(artSlugs.includes(slug), slug)
  assert.equal(new Set(artSlugs.map(printFor)).size, artSlugs.length)
})

test('prints stand alone in a share image and can be embedded repeatedly on a page', () => {
  for (const slug of [...artSlugs, 'a', 'b', 'c']) {
    const svg = printFor(slug)
    assert.equal(printFor(slug), svg)
    assert.match(svg, /^<svg class="print" viewBox="0 0 160 120"[^>]*><rect width="160" height="120" fill="#[a-f0-9]{6}"\/>/)
    assert.match(svg, /^<svg [^>]*width="160" height="120"[^>]*xmlns="http:\/\/www.w3.org\/2000\/svg"/)
    assert.match(svg, /^<svg [^>]*preserveAspectRatio="xMidYMid slice"[^>]*aria-hidden="true"/)
    assert.match(svg, /<\/svg>$/)
    assert.doesNotMatch(svg, /<(?!\/?(?:svg|g|rect|path|circle|ellipse)\b)|\s(?:role|style|id|on\w+|[\w:]*href)=|url\(/i)
  }
})

test('unknown slugs select one of three illustrations without reflecting input', () => {
  const extras = new Set(['a', 'b', 'c'].map(printFor))
  assert.equal(extras.size, 3)
  for (const slug of artSlugs) assert.ok(!extras.has(printFor(slug)), slug)
  for (const slug of ['__proto__', 'constructor', 'toString', '"<script>alert(1)</script>', '새로운-영화', '', null, undefined]) {
    assert.ok(extras.has(printFor(slug)))
  }
})
