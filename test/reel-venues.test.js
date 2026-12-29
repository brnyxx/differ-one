import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { programme } from '../public/reel-programme.js'
import { homeScreen, viewing, watchLinks } from '../public/reel-watch.js'

test('a home suggestion needs a checked film page, even when the catalogue links elsewhere', () => {
  for (const slug of ['하녀', '시', '시민-케인', '오발탄', '바보들의-행진', '서편제', '20세기-소녀', '미나문방구']) {
    assert.equal(homeScreen(slug), true, slug)
  }
  for (const slug of ['잔느-딜망', '완득이', '태극기-휘날리며', '시민덕희', '괜찮아-괜찮아-괜찮아', 'unknown', 'constructor']) {
    assert.equal(homeScreen(slug), false, slug)
  }
  for (const slug of Object.keys(programme).filter(homeScreen)) {
    const url = new URL(viewing(slug).href)
    assert.equal(url.protocol, 'https:', slug)
    assert.doesNotMatch(url.href, /justwatch\.com|\/db\/videos\//, slug)
  }
})

test('the additional Friday films link to the editions and ratings in the source notes', async () => {
  const docs = await readFile(new URL('../docs/reel-sources.md', import.meta.url), 'utf8')
  for (const slug of ['괴물', '돼지가-우물에-빠진-날', '서울의-봄', '신세계-2013년-영화',
    '블레이드-러너', '쉰들러-리스트', '데어-윌-비-블러드']) {
    const { title, year, age } = programme[slug]
    const { href, caption } = viewing(slug)
    const row = docs.split('\n').find(line => line.startsWith(`| ${title} (${year}) |`))
    assert.equal(homeScreen(slug), true, slug)
    assert.ok(row?.includes(`[${caption}](${href})`) && row.includes(age), slug)
    assert.ok(watchLinks(slug).includes(href), slug)
  }
  const blood = watchLinks('데어-윌-비-블러드')
  assert.match(blood, /상암 영상도서관 소장 정보/)
  assert.doesNotMatch(blood, /다른 관람처·가격/)
})
