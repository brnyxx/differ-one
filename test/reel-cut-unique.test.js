import { test } from 'node:test'
import assert from 'node:assert/strict'
import { aiServices } from '../public/ai.js'
import { projector } from '../public/reel-cut-art.js'
import { makeCut } from '../public/reel-cut-model.js'
import { programme } from '../public/reel-programme.js'

const weeks = ['2026-12-06', '2026-12-13', '2026-12-20', '2026-12-27']
const date = '2027-01-01'

function edition(titles, slug) {
  const shared = titles.filter(key => key !== slug)
  const rows = weeks.flatMap((week, i) => aiServices.map((ai, j) => {
    const id = 6 * i + j
    return { week, ai, id, titles: id === 9 ? titles : shared.slice(0, 1 + id % shared.length) }
  }))
  const films = Object.fromEntries(titles.map(key => [key, {
    name: key === '하녀' ? '하녀 (1960)' : programme[key].title,
    eligible: true, count: rows.filter(row => row.titles.includes(key)).length,
  }]))
  return { text: '역대 최고의 한국 영화는?', week: weeks.at(-1), rows, films }
}

// Record what would be painted, including the path of each pencil stroke.
async function frames(t, issue, slug, line) {
  t.after(() => {
    delete globalThis.document
    delete globalThis.Image
  })
  globalThis.document = { fonts: { ready: Promise.resolve() } }
  globalThis.Image = class { set src(value) { this.url = value; this.onload() } }
  const stack = []
  let frame, path
  const context = {
    globalAlpha: 1,
    save() { stack.push(this.globalAlpha) },
    restore() { this.globalAlpha = stack.pop() },
    translate() {}, scale() {}, fillRect() {}, clip() {},
    measureText(text) { return { width: text.length * 30 } },
    fillText(text) { if (this.globalAlpha) frame.words.push(text) },
    drawImage(image) { frame.images.push(image.url) },
    beginPath() { path = [] },
    rect(...box) { path.push(box) },
    lineTo(x, y) { path.push([x, y]) },
    stroke() { frame.strokes.push({ color: this.strokeStyle, path, after: frame.words.at(-1) }) },
  }
  const clip = makeCut(issue, { type: 'unique', id: 9, slug }, date, line)
  const draw = await projector({ getContext: () => context }, issue, clip, 'https://example.org')
  return seconds => {
    frame = { words: [], images: [], strokes: [] }
    draw(seconds)
    assert.equal(stack.length, 0)
    return frame
  }
}

test('the trailer preserves the order and source names, then crosses out only repeated titles', async t => {
  const slug = '돼지가-우물에-빠진-날'
  const titles = ['하녀', '살인의-추억', '기생충', '오발탄', '올드보이', '바보들의-행진',
    '시', '8월의-크리스마스', '헤어질-결심', slug, '버닝', '명량']
  const issue = edition(titles, slug)
  const names = titles.map(key => issue.films[key].name)
  const show = await frames(t, issue, slug)
  const early = show(.2).words.filter(word => names.includes(word))
  assert.ok(early.length && early.length < names.length)
  assert.deepEqual(early, names.slice(0, early.length))
  const list = show(.85)
  assert.deepEqual(list.words.filter(word => names.includes(word)), names)
  assert.equal(list.strokes.length, 0)
  assert.ok(list.words.includes('구글 AI 개요') && list.words.includes('2026-12-13 측정'))
  assert.ok(list.words.includes('GenRank API'))
  const partial = show(2.4)
  assert.ok(partial.strokes.length > 0 && partial.strokes.length < titles.length - 1)
  const finished = show(4.1)
  assert.deepEqual(finished.words.filter(word => /^\d+개$/.test(word)),
    titles.map(key => (issue.films[key].count - 1) + '개'))
  const crossed = finished.strokes.slice(0, -1)
  assert.deepEqual(crossed.map(mark => mark.after), names.filter(name => name !== issue.films[slug].name))
  assert.ok(crossed.every(mark => mark.color === '#676e69'))
  assert.equal(finished.strokes.at(-1).color, '#d43b24')
  assert.equal(finished.strokes.at(-1).path[0].length, 4)
  assert.deepEqual(show(.85), list)
})

test('only the illustrated title uses the personal underline, even in a three-film answer', async t => {
  const slug = '쉰들러-리스트'
  const issue = edition(['쇼생크-탈출', slug, '2001-스페이스-오디세이-2'], slug)
  const first = await frames(t, issue, slug, 'AAAAAAAA')
  const second = await frames(t, issue, slug, '________')
  assert.deepEqual(first(4.1), second(4.1))
  const poster = first(5.9)
  assert.ok(poster.words.includes('이 답변에만 나왔어요.'))
  assert.ok(poster.words.includes(programme[slug].title))
  assert.ok(poster.images.some(url => url.startsWith('data:image/svg+xml')))
  assert.notDeepEqual(poster.strokes, second(5.9).strokes)
  const invitation = first(9)
  assert.ok(invitation.words.includes(date + ' 금요일'))
  assert.ok(invitation.words.includes('저녁 8시'))
})
