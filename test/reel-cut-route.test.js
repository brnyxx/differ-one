import { test } from 'node:test'
import assert from 'node:assert/strict'
import { aiServices } from '../public/ai.js'
import { projector } from '../public/reel-cut-art.js'
import { sampleLine } from '../public/reel-pencil.js'
import { programme } from '../public/reel-programme.js'

const weeks = ['2026-12-06', '2026-12-13', '2026-12-20', '2026-12-27']
const passed = ['기생충', '아가씨', '명량', '돼지가-우물에-빠진-날', '살인의-추억']
const rows = weeks.flatMap((week, i) => aiServices.map((ai, j) => ({
  id: 6 * i + j, week, ai, titles: i === 2 && j === 0 ? ['하녀', '살인의-추억'] : passed.slice(0, i + 1),
})))
const row = rows[12]
const name = key => programme[key].title
const previousNames = passed.map(name)
const films = Object.fromEntries([...passed, '하녀'].map(key => [key, {
  name: name(key), count: rows.filter(item => item.titles.includes(key)).length, eligible: true,
}]))
const issue = { films, rows, week: weeks.at(-1), text: '역대 최고의 한국 영화는?', slug: 'korean-films-all-time-ko' }
const clip = { row, date: '2027-01-01', kind: 'm', slug: '하녀', line: 'A_FXzskG' }
const longUrl = 'https://example.org/#cut=' + 'a'.repeat(80)

function studio(t) {
  t.after(() => {
    delete globalThis.document
    delete globalThis.Image
  })
  globalThis.document = { fonts: { ready: Promise.resolve() } }
  globalThis.Image = class { set src(url) { this.url = url; this.onload() } }
  return async (input, url = 'https://example.org') => {
    let frame, path
    const stack = []
    const c = {
      globalAlpha: 1,
      save() { stack.push(this.globalAlpha) },
      restore() { this.globalAlpha = stack.pop() },
      fillRect() {}, rect() {}, clip() {}, translate() {}, scale() {}, rotate() {},
      measureText(text) { return { width: text.length * 33 } },
      fillText(text) { if (this.globalAlpha) frame.words.push(text) },
      drawImage(img) { frame.images.push(img.url) },
      beginPath() { path = [] },
      moveTo() {},
      lineTo(x, y) { path.push(y) },
      stroke() { frame.strokes.push({ title: frame.words.at(-1), color: this.strokeStyle, path }) },
    }
    const draw = await projector({ getContext: () => c }, issue, input, url)
    return seconds => {
      frame = { words: [], images: [], strokes: [] }
      draw(seconds)
      assert.equal(stack.length, 0)
      return frame
    }
  }
}

test('the exchange replays the last pencil line on up to three earlier invitations in order', async t => {
  const play = studio(t)
  for (const n of [1, 2, 3, 5]) {
    const previous = passed.slice(-n)
    const recent = previous.slice(-3).map(name)
    const show = await play({ ...clip, passed: previous })
    const first = show(0)
    assert.deepEqual(first.words.filter(word => previousNames.includes(word)), recent)
    assert.equal(first.images.length, recent.length)
    assert.equal(first.strokes.length, 0)
    assert.equal(first.words.includes('앞선 2편 생략'), n === 5)
    assert.ok(first.words.includes(name(clip.slug)) && !first.words.includes('GenRank API'))
    assert.ok(!first.words.includes('?') && first.words.includes('금요일 초대장'))
    assert.equal(show(.95).strokes.length, 1)
    const reveal = show(2.96)
    assert.deepEqual(reveal.strokes.map(stroke => stroke.title), recent)
    assert.ok(reveal.words.includes(name(clip.slug)))
    for (const { path, color } of reveal.strokes) {
      assert.equal(color, '#d43b24')
      const low = Math.min(...path)
      const range = Math.max(...path) - low
      assert.deepEqual(path.map(y => Math.round(7 * (y - low) / range)), sampleLine(clip.line).map(y => y * 7))
    }
    assert.deepEqual(show(0), first)
  }
})

test('the film has its own measured answer, synopsis and date, with a fallback when the QR cannot fit', async t => {
  const play = studio(t)
  const show = await play({ ...clip, passed })
  const poster = show(5.1)
  for (const text of [row.ai + ' 답변', row.week + ' 측정', issue.text, name(clip.slug), '영화 소개', 'GenRank API'])
    assert.ok(poster.words.includes(text))
  assert.ok(poster.words.join(' ').includes(programme[clip.slug].intro.split('. ')[0] + '.'))
  assert.equal(poster.images.filter(url => url.startsWith('data:image/svg+xml')).length, 1)
  assert.ok(!poster.words.some(word => previousNames.includes(word)))
  const invitation = show(8.4)
  for (const text of ['01.01 금요일', '저녁 8시', '관람처 열기']) assert.ok(invitation.words.includes(text))
  const long = await play({ ...clip, passed }, longUrl)
  const note = long(9).words.join(' ')
  assert.match(note, /초대 링크에서 관람처 확인/)
  assert.doesNotMatch(note, /관람처 열기/)
})

test('an empty exchange leaves the original missing-title trailer intact', async t => {
  const play = studio(t)
  const original = { ...clip, kind: 'e', gap: { slug: '기생충', count: 23, row } }
  const before = await play(original, longUrl)
  const empty = await play({ ...original, passed: [] }, longUrl)
  for (const when of [0, 2.6, 3.5, 5.4, 7, 9]) assert.deepEqual(before(when), empty(when))
  assert.ok(before(2.6).words.includes('또 기생충?'))
  assert.ok(before(5.4).words.includes('그날 나온 두 편'))
  assert.ok(!before(9).words.includes('초대 링크에서'))
})
