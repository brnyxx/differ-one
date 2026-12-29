import { test } from 'node:test'
import assert from 'node:assert/strict'
import { calendarText, invitationCalendar, posterBlob } from '../public/reel-export.js'
import { artSlugs } from '../public/reel-art.js'
import { programme } from '../public/reel-programme.js'
import { viewing } from '../public/reel-watch.js'

const films = ['하녀', '기생충', '명량', '올드보이', '헤어질-결심', '시', '오발탄']
function ticket(slugs = films) {
  return {
    week: '2026-12-27', question: '역대 최고의 한국 영화는?', answers: 24,
    source: 'https://www.genrank.com/ko-kr/q/korean-films-all-time-ko',
    link: 'https://differ.brian-dev.cloud/?week=2026-12-27#fri=2027-01-01&titles=' + encodeURIComponent('살인의-추억'),
    seeds: ['살인의-추억'],
    steps: slugs.map((slug, i) => ({
      slug, date: new Date(Date.UTC(2027, 0, 1 + i * 7)).toISOString().slice(0, 10),
      seen: false, week: '2026-12-20', ai: 'ChatGPT', watch: programme[slug].watch,
    })),
    hinge: { week: '2026-12-20', ai: 'ChatGPT', left: 0 },
  }
}

const unfold = text => text.replaceAll('\r\n ', '')

test('seven Korean Fridays start at 20:00 KST, end at the running time and retain links', () => {
  const input = ticket()
  const raw = calendarText(input)
  assert.ok(raw.endsWith('END:VCALENDAR\r\n'))
  for (const line of raw.split('\r\n')) assert.ok(Buffer.byteLength(line) <= 75)
  const ics = unfold(raw)
  assert.equal(ics.match(/BEGIN:VEVENT/g).length, 7)
  assert.equal(new Set(ics.match(/^UID:.+$/gm)).size, 7)
  assert.match(ics, /DTSTART:20270101T110000Z\r\nDTEND:20270101T125100Z/)
  assert.match(ics, /DTSTART:20270108T110000Z\r\nDTEND:20270108T131300Z/)
  assert.match(ics, /DTSTART:20270212T110000Z\r\nDTEND:20270212T124700Z/)
  assert.ok(ics.includes(input.link))
  assert.ok(ics.includes(input.source))
  assert.ok(ics.includes('2026-12-20 측정 주 · ChatGPT'))
  for (const step of input.steps) {
    assert.ok(ics.includes('〈' + programme[step.slug].title + '〉'))
    assert.ok(ics.includes('URL:' + new URL(step.watch).href))
  }
})

test('an on-site copy gives an all-day availability check, distinct from KMDb online video', () => {
  const input = ticket(['잔느-딜망', '하녀'])
  input.steps[0].date = '2027-12-31'
  input.steps[1].date = '2028-01-07'
  const [, library, online] = unfold(calendarText(input)).split('BEGIN:VEVENT')
  assert.match(library, /DTSTART;VALUE=DATE:20271231\r\nDTEND;VALUE=DATE:20280101/)
  assert.match(library, /TRANSP:TRANSPARENT/)
  assert.match(library, /상암 영상도서관 소장 정보 확인/)
  assert.match(library, /예약되지는 않아요/)
  assert.doesNotMatch(library, /저녁 8시|LOCATION:집|DTSTART:/)
  assert.match(online, /DTSTART:20280107T110000Z/)
  assert.doesNotMatch(online, /소장 정보 확인/)
})

test('a streaming link takes precedence over a secondary library copy', () => {
  const input = ticket(['데어-윌-비-블러드'])
  input.steps[0].watch = viewing('데어-윌-비-블러드').href
  const ics = unfold(calendarText(input))
  assert.ok(ics.includes('URL:' + new URL(input.steps[0].watch).href))
  assert.match(ics, /DTSTART:20270101T110000Z/)
  assert.doesNotMatch(ics, /소장 정보 확인|VALUE=DATE/)
})

test('calendar skips watched films without moving later dates or changing their IDs', () => {
  const input = ticket(films.slice(0, 2))
  const ids = unfold(calendarText(input)).match(/^UID:.+$/gm)
  input.steps[0].seen = true
  input.question = '제목, 질문; \\\r\nBEGIN:VEVENT'
  const ics = unfold(calendarText(input))
  assert.deepEqual(ics.match(/^UID:.+$/gm), [ids[1]])
  assert.match(ics, /금요 영화제 2주 차 · 〈기생충〉/)
  assert.equal(ics.match(/^BEGIN:VEVENT$/gm).length, 1)
  assert.ok(ics.includes('제목\\, 질문\\; \\\\\\nBEGIN:VEVENT'))
  assert.match(ics, /DTSTART:20270108T110000Z/)
  input.steps[1].seen = true
  assert.equal(calendarText(input), '')
})

test('an empty schedule cannot be saved', async () => {
  assert.equal(calendarText(ticket([])), '')
  await assert.rejects(posterBlob(ticket([])), /상영표에 담긴 영화가 없어요/)
})

// Record the drawing calls only. Actual image decoding and painting happen in the browser.
function recordDrawing(t) {
  const words = []
  const images = []
  const context = {
    fillRect() {}, strokeRect() {}, save() {}, restore() {}, translate() {}, rotate() {},
    measureText(text) { return { width: text.length * 28 } },
    fillText(text) { words.push(text) },
    drawImage(image) { images.push(decodeURIComponent(image.src)) },
  }
  const canvas = {
    getContext() { return context },
    toBlob(done, type) { done(new Blob([], { type })) },
  }
  t.after(() => {
    delete globalThis.document
    delete globalThis.Image
  })
  globalThis.document = { createElement: () => canvas, fonts: { ready: Promise.resolve() } }
  globalThis.Image = class { async decode() {} }
  return { canvas, words, images }
}

test('the social print names the starting film and the answer that changed the run', async t => {
  const input = ticket()
  const { canvas, words, images } = recordDrawing(t)
  const blob = await posterBlob(input)
  assert.equal(blob.type, 'image/png')
  assert.deepEqual([canvas.width, canvas.height], [1080, 1350])
  assert.equal(images.length, 7)
  assert.ok(images.every(src => src.startsWith('data:image/svg+xml;')))
  assert.ok(words.some(s => s.includes('〈살인의 추억〉')))
  assert.ok(words.includes('12월 20일 ChatGPT 답변 하나를 빼면'))
  assert.ok(words.includes('7편 → 0편'))
  assert.ok(words.includes('GenRank.com · 2026.12.27 기준 4주 · 답변 24개'))
  assert.ok(!words.includes('관람 완료'))
  const titles = films.map(slug => programme[slug].title)
  assert.deepEqual(words.filter(s => titles.includes(s)), titles)
})

test('a single screening without a pivotal answer prints its runtime and omits the stamp', async t => {
  const { words, images } = recordDrawing(t)
  const input = ticket(['하녀'])
  input.hinge = null
  await posterBlob(input)
  assert.equal(images.length, 1)
  assert.ok(words.includes('1시간 51분'))
  assert.ok(words.join(' ').includes(programme['하녀'].intro))
  assert.ok(!words.includes('관람 완료'))
})

test('short and long posters stamp only watched films and do not invent a missing answer', async t => {
  const { canvas, words, images } = recordDrawing(t)
  for (const n of [1, 2, 24]) {
    words.length = images.length = 0
    const input = ticket(artSlugs.slice(0, n))
    input.hinge = null
    input.steps[0].seen = true
    await posterBlob(input)
    assert.equal(images.length, n)
    assert.equal(words.filter(s => s === '관람 완료').length, 1)
    assert.ok(!words.some(s => s.includes('답변 하나를 빼면')))
    assert.ok(canvas.height >= 1350)
  }
})

test('an invitation adds the agreed screening alone and keeps all earlier choices out of the calendar', () => {
  const { source, question, steps } = ticket(['명량'])
  const clip = { row: { ai: '네이버 AI 브리핑', week: steps[0].week }, date: steps[0].date, slug: '명량',
    passed: ['기생충', '하녀', '살인의-추억'], line: 'phA9bB11' }
  const file = invitationCalendar(clip, question, source).replaceAll('\r\n ', '')
  assert.equal(file.match(/BEGIN:VEVENT/g).length, 1)
  assert.match(file, /DTSTART:20270101T110000Z\r\n/)
  assert.match(file, /DTEND:20270101T130800Z\r\n/)
  assert.match(file, /SUMMARY:금요 영화제 · 〈명량〉\r\n/)
  assert.ok(file.includes('2026-12-20 측정 주 · 네이버 AI 브리핑'))
  assert.ok(file.includes(source))
  assert.ok(file.includes(viewing('명량').href))
  assert.doesNotMatch(file, /주 차|기생충|하녀|살인의 추억|#cut=|#fri=|phA9bB11/)
})
