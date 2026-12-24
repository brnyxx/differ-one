import { test } from 'node:test'
import assert from 'node:assert/strict'
import { invitationId, inviteMatrix } from '../public/invite.js'
import { comparisonPair } from '../public/ui.js'
import { calendarFile } from '../public/appointment.js'

test('invites accept the complete message, a formatted code and links with tracking parameters', () => {
  const id = 'ABCDEF234'
  for (const s of [
    'abc def 234',
    'ABC-DEF-234',
    'https://differ.brian-dev.cloud/r/ABCDEF234/?from=chat#info',
    'https://differ.brian-dev.cloud/arcade/telepathy/ABCDEF234',
    '친구의 취향 https://differ.brian-dev.cloud/crew/ABCDEF234#result',
    '친구들!\n초대 코드 ABC DEF 234\nhttps://differ.brian-dev.cloud/r/ABCDEF234',
  ])
    assert.equal(invitationId(s), id)
  for (const s of ['', '123456789', 'ABCDEF234K', 'ABCDEF23', 'https://foo.bar/ABCDEF234'])
    assert.equal(invitationId(s), null)
  const grid = inviteMatrix('https://differ.brian-dev.cloud/r/' + id)
  assert.equal(grid.length, 33)
  assert.equal(
    grid.flat().every((v) => typeof v === 'boolean'),
    true
  )
  assert.equal(inviteMatrix('x'.repeat(79)), null)
})
test('Korean iCalendar files preserve the instant, escape text and fold at Unicode boundaries', () => {
  const title = '친구들; 토요일, 모임\\\\\n위치: ' + '박물관'.repeat(20)
  const body = calendarFile({
    uid: 'uid1',
    start: Date.UTC(2026, 11, 24, 14, 30),
    minutes: 90,
    version: 8,
    title,
    location: '서울, 종로구',
    description: '여행\r\n정하기',
  })
  assert.ok(body.split('\r\n').every((l) => Buffer.byteLength(l) <= 75))
  assert.ok(!body.includes('�'))
  const lines = body.replaceAll('\r\n ', '').split('\r\n')
  for (const item of [
    'UID:uid1@differ.brian-dev.cloud',
    'SEQUENCE:8',
    'DTSTART:20261224T143000Z',
    'DTEND:20261224T160000Z',
    'LOCATION:서울\\, 종로구',
    'DESCRIPTION:여행\\n정하기',
  ])
    assert.ok(lines.includes(item))
  assert.ok(lines.find((l) => l.startsWith('SUMMARY:')).includes('친구들\\; 토요일\\,'))
  assert.equal(
    lines.find((l) => l.startsWith('위치:')),
    undefined
  )
})

test('comparison opens on my vote and another voted candidate or different missing conditions', () => {
  const rows = ['a', 'b', 'c', 'd'].map((id, i) => ({ id, missing: [i < 2 ? 'q1' : 'q2'] }))
  assert.deepEqual(comparisonPair(rows), [0, 2])
  assert.deepEqual(comparisonPair(rows, { c: 1, d: 2 }), [3, 2])
  assert.deepEqual(comparisonPair(rows, { b: 2, c: 2, d: 1 }, 'd'), [3, 1])
  assert.deepEqual(comparisonPair(rows, { b: 1 }, 'b'), [1, 2])
  for (const row of rows) row.missing = []
  assert.deepEqual(comparisonPair(rows), [0, 1])
  assert.deepEqual(comparisonPair(rows, { b: 1 }, 'b'), [1, 0])
})

test('local time fields are accepted by datetime-local and a shared label keeps the year', async () => {
  const { timeLabel, localValue } = await import('../public/appointment.js')
  const start = new Date(2027, 0, 4, 20, 30).getTime()
  assert.equal(localValue(start), '2027-01-04T20:30')
  const label = timeLabel({ start, minutes: 90 })
  assert.ok(label.includes('2027.') && label.includes('오후 8시 30분') && label.includes('1시간 30분'))
})
