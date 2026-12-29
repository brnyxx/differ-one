import test from 'node:test'
import assert from 'node:assert/strict'
import { aiServices } from '../public/ai.js'
import { advance, alwaysWith, coverStory, exception, fridayPlan, oncePerWeek, soleAlternative, staircase } from '../public/reel-discovery.js'
import { festivalEntry, runningView, makeTicket } from '../public/reel-festival.js'
import { printedTicket, readTicket, screenings, ticketCode } from '../public/reel-model.js'
import { programme } from '../public/reel-programme.js'
import { makeCut, invitationCut, cutCode, readCut, penPath, readReply, replyCode, excluded } from '../public/reel-cut-model.js'
import { inviteMatrix } from '../public/invite.js'
import { defaultLine } from '../public/reel-pencil.js'
import { source } from '../public/text.js'

const dates = ['2026-12-06', '2026-12-13', '2026-12-20', '2026-12-27']
const start = '2027-01-01'
const origin = 'https://differ.brian-dev.cloud'
const frequent = '극한직업'
const shared = [frequent, '명량', '올드보이']
const guest = '버닝'

// The only exception and the weekly film belong to different services and
// titles from those in the live edition. Both are recomputed for each case.
function issueFor(change = () => {}) {
  const lists = Array.from({ length: 24 }, () => [...shared, '하녀', '살인의-추억'])
  lists[3] = ['명량', '하녀']
  for (const i of [4, 8, 12, 23]) lists[i] = [...shared, guest]
  lists[18] = [...shared]
  change(lists)
  const rows = lists.map((titles, id) => ({ week: dates[Math.floor(id / 6)], ai: aiServices[id % 6], id, titles }))
  return {
    path: '/', slug: 'korean-films-all-time-ko', start: 18, text: '좋아하는 영화는?', from: dates[0], week: dates[3],
    rows, films: Object.fromEntries([...new Set(lists.flat())].map((key) => [key, {
      name: programme[key]?.title || key, count: lists.filter((list) => list.includes(key)).length,
      eligible: !!programme[key],
    }])),
  }
}
const state = (seeds) => ({ start, seeds, done: [], preview: true, shared: false })

test('the unusual answer is derived from all 24 measurements, never inferred from a total or a date', () => {
  const issue = issueFor()
  const original = structuredClone(issue)
  const gap = coverStory(issue)
  assert.equal(gap.slug, frequent)
  assert.equal(gap.row.id, 3)
  assert.equal(gap.count, 23)
  assert.equal(staircase(issue, gap), false)
  const html = festivalEntry(issue)
  assert.equal((html.match(/class="repeated"/g) || []).length, 23)
  assert.ok(html.includes(source('q', issue.slug)))
  assert.match(html, /24번 중 23번 나온/)
  assert.doesNotMatch(html, /기자회견|봉준호가 다시/)
  const run = fridayPlan(issue, [frequent])
  assert.equal(run.opening.recordId, 3)
  assert.equal(run.opening.type, 'absent')
  assert.deepEqual(run.opening.left, ['명량', '하녀'])
  assert.equal(run.opening.slug, '하녀')
  assert.equal(run.steps[1].slug, '명량')
  assert.equal(new Set(run.steps.map((row) => row.id)).size, run.steps.length)
  assert.deepEqual(issue, original)
  for (const change of [
    (lists) => { lists[3].push(frequent) },
    (lists) => { lists[3] = [] },
    (lists) => { lists[3] = ['명량', '판본-미확인'] },
    (lists) => { lists[17] = ['명량'] },
    (lists) => { lists.pop() },
  ]) assert.equal(exception(issueFor(change), frequent), undefined)
  const second = issueFor((lists) => { lists[0] = ['명량', '하녀'] })
  second.films[frequent].count = 23
  assert.equal(exception(second, frequent), undefined)
})

test('the staircase commentary only appears for the verified title, service, pair and week', () => {
  const issue = issueFor()
  const gap = { slug: '기생충', row: { week: dates[2], ai: 'ChatGPT', titles: ['하녀', '살인의-추억'] } }
  assert.equal(staircase(issue, gap), true)
  for (const diff of [{ week: dates[0] }, { ai: 'Gemini' }, { titles: ['하녀', '시'] }])
    assert.equal(staircase(issue, { ...gap, row: { ...gap.row, ...diff } }), false)
  assert.equal(staircase({ ...issue, slug: 'unrelated' }, gap), false)
})

test('four mentions are not four distinct weeks and the shortcut must really change the first film', () => {
  const issue = issueFor()
  const note = oncePerWeek(issue, guest)
  assert.deepEqual(note.common, shared)
  const plan = fridayPlan(issue, shared)
  assert.equal(plan.steps[0].slug, guest)
  assert.equal(plan.opening, undefined)
  const earlier = fridayPlan(issue, [frequent])
  assert.deepEqual(advance(issue, [frequent], earlier.steps)?.add, shared.slice(1))
  assert.equal(advance(issue, shared, plan.steps), undefined)
  const moved = issueFor((lists) => { [lists[5], lists[8]] = [lists[8], lists[5]] })
  assert.equal(oncePerWeek(moved, guest), undefined)
  assert.equal(moved.films[guest].count, 4)
  assert.match(runningView(issue, state(shared), plan), /딱 한 곳씩/)
})

test('every selection receives an available movie when possible and no screening can silently invent a sole remainder', () => {
  const issue = issueFor((lists) => { lists[0].push('작품정보-미확인', '쉬리') })
  const keys = Object.keys(issue.films).filter((key) => issue.films[key].eligible)
  for (let mask = 1; mask < 1 << keys.length; mask++) {
    const seeds = keys.filter((_, i) => mask & 1 << i)
    const original = screenings(issue, seeds)
    const { steps, opening } = fridayPlan(issue, seeds)
    if (original.length) assert.deepEqual(steps, original)
    assert.equal(steps.length > 0, seeds.length < keys.length)
    const seen = new Set(seeds)
    for (const step of steps) {
      const record = issue.rows[step.recordId ?? step.id]
      assert.ok(issue.films[step.slug].eligible)
      assert.equal(seen.has(step.slug), false)
      assert.ok(record.titles.includes(step.slug))
      assert.deepEqual(step.titles, record.titles)
      if (step !== opening) assert.deepEqual(record.titles.filter((key) => !seen.has(key)), [step.slug])
      seen.add(step.slug)
    }
  }
})

test('a printed QR opens exactly the films named on the paper, without stamps or implicit selections', () => {
  const issue = issueFor()
  for (const seeds of [[frequent], shared.slice(1), shared]) {
    const run = fridayPlan(issue, seeds)
    const ticket = makeTicket(issue, { ...state(seeds), done: [run.steps[0].slug] }, run, origin)
    const address = new URL(ticket.scan)
    assert.ok(ticket.scan.length <= 78)
    assert.deepEqual(readTicket(issue, address.hash), { start, seeds, first: undefined })
    assert.equal(address.searchParams.get('week'), issue.week)
    assert.equal(address.searchParams.has('k'), false)
    assert.ok(!ticket.scan.includes('done'))
  }
  assert.equal(printedTicket(issue, [...shared, guest], start), undefined)
  assert.equal(printedTicket(issue, shared, start, guest), undefined)
  for (const code of ['-1', 'zz', '1.1', '2.', '2.3.4.5', '0&open=시', '1&titles=시', 'a/b', ''])
    assert.equal(readTicket(issue, '#fri=' + start + '&k=' + code), undefined)
})

test('the pencil invitation replays one verified selection and never serialises the personal programme', () => {
  const issue = issueFor()
  const gap = coverStory(issue)
  const line = 'aB_xY1-3'
  const codes = new Set()
  for (const row of gap.run.steps) {
    const clip = makeCut(issue, { ...row, done: [guest], seeds: [frequent] }, start, line)
    const address = cutCode(issue, clip)
    const { hash, search } = new URL(address, origin)
    assert.equal(search, '?week=' + issue.week)
    assert.match(hash, /^#cut=[a-z0-9]{6}[ems]aB_xY1-3$/)
    assert.ok(inviteMatrix(origin + address))
    assert.ok(!codes.has(address))
    codes.add(address)
    assert.deepEqual(readCut(issue, hash), clip)
    assert.equal(clip.slug, row.slug)
    assert.equal(clip.kind, row.id === -2 ? 'e' : 's')
    assert.equal(clip.row.ai, row.ai)
    assert.equal(clip.row.week, row.week)
    assert.equal(clip.line, line)
    assert.ok(!['hit', 'left', 'done', 'seeds'].some(field => field in clip.row))
  }
  assert.notEqual(penPath(defaultLine), penPath(line))
  assert.equal(penPath(line).split('L').length, 16)
})

test('unavailable titles, unsupported dates, non-existent answers and spliced special editions are rejected', () => {
  const issue = issueFor()
  const { opening, steps } = coverStory(issue).run
  const hash = (step) => new URL(cutCode(issue, makeCut(issue, step, start)), origin).hash
  const first = hash(opening)
  for (const code of [first + 'A', first.slice(0,-1), first.slice(0,-1) + '!', '#cut=000' + first.slice(8),
    first.slice(0,8) + 'z' + first.slice(9), first.slice(0,9) + 'zz' + first.slice(11),
    hash(steps[1]).replace(/s(.{8})$/, 'e$1')]) assert.equal(readCut(issue, code), undefined)
  for (const date of ['2027-01-02', '2027-02-30', '2019-01-04', '2100-01-01', '2027-01-01foo']) {
    assert.equal(makeCut(issue, opening, date), undefined)
  }
  issue.films[opening.slug].eligible = false
  assert.equal(readCut(issue, first), undefined)
  assert.equal(makeCut(issue, opening, start), undefined)
})

test('replies stay on one Friday, never bring back crossed films, and finish without inventing a title', () => {
  const issue = issueFor()
  const draw = 'bb11JJdd'
  let clip = makeCut(issue, coverStory(issue).run.steps[0], start)
  const used = [frequent]
  for (let i = 0; i < Object.keys(issue.films).length; i++) {
    assert.ok(!used.includes(clip.slug))
    used.push(clip.slug)
    const url = new URL(replyCode(issue, clip, draw, start), origin)
    const ticket = readTicket(issue, url.hash)
    const reply = readReply(issue, url.hash, ticket)
    assert.deepEqual(ticket.seeds, used)
    assert.equal(ticket.start, start)
    assert.equal(reply.line, draw)
    assert.equal(reply.moved, false)
    assert.equal(reply.via, cutCode(issue, clip))
    const run = fridayPlan(issue, ticket.seeds)
    const html = runningView(issue, { ...state(ticket.seeds), ...reply, reply: true, passed: ticket.seeds }, run)
    if (!run.steps.length) {
      assert.match(html, /이번엔 더 권할/)
      assert.doesNotMatch(html, /data-counter|data-teaser|data-do="pin"/)
      assert.match(html, /초대로 돌아가기/)
      break
    }
    const next = makeCut(issue, run.steps[0], ticket.start, reply.line, ticket.seeds)
    const address = cutCode(issue, next)
    assert.ok(!/titles=|done=|seeds=|via=|pen=/.test(address))
    clip = readCut(issue, new URL(address, origin).hash)
    assert.deepEqual(clip, next)
    assert.deepEqual(excluded(clip), used)
    assert.match(html, /data-do="pass"/)
    assert.match(html, /data-counter/)
    assert.doesNotMatch(html, /data-do="pin"/)
  }
  assert.deepEqual(used.slice(0, 3), [frequent, '하녀', '명량'])
  assert.equal(used.length, Object.keys(issue.films).length)
})

test('a multi-film answer carries only this invitation’s explicit choices through every reply', () => {
  const issue = issueFor(lists => { lists[0] = lists[0].filter(key => key !== '올드보이') })
  const step = fridayPlan(issue, ['올드보이']).steps[0]
  const line = '0AB_f2d-'
  assert.ok(step.left.length > 1)
  const legacy = makeCut(issue, step, start, line)
  assert.equal(legacy.kind, 'm')
  assert.deepEqual(excluded(legacy), [])
  const chosen = ['올드보이']
  const sent = invitationCut(issue, { ...step, seeds: [...chosen, guest], done: [guest] }, start, line, [], chosen)
  assert.deepEqual(excluded(sent), chosen)
  const clip = readCut(issue, new URL(cutCode(issue, sent), origin).hash)
  const url = new URL(replyCode(issue, clip, line, start), origin)
  const ticket = readTicket(issue, url.hash)
  assert.deepEqual(ticket.seeds, [...chosen, step.slug])
  assert.equal(ticket.start, start)
  assert.ok(!fridayPlan(issue, ticket.seeds).steps.some(item => chosen.includes(item.slug)))
  assert.deepEqual(invitationCut(issue, step, start, line, [], []), legacy)
  assert.equal(invitationCut(issue, step, start, line, [], [step.slug]), undefined)
  const gap = coverStory(issue).run.steps[0]
  assert.deepEqual(invitationCut(issue, gap, start, line, [], [frequent]), makeCut(issue, gap, start, line))
  assert.deepEqual(excluded(invitationCut(issue, gap, start, line, [frequent], [guest])), [frequent])
  // Two frequently repeated films can be missing from the very same answer.
  const tie = issueFor()
  const other = fridayPlan(tie, chosen).steps[0]
  assert.equal(other.type, 'absent')
  assert.deepEqual(excluded(invitationCut(tie, other, start, line, [], chosen)), chosen)
})

test('a counter-offer only carries printed titles and explicitly passed proposals, even for old links', () => {
  const issue = issueFor()
  const line = '0AB_f2d-'
  const steps = coverStory(issue).run.steps
  const clip = makeCut(issue, { ...steps[0], done: shared, seeds: [guest] }, start, line)
  assert.deepEqual(clip.passed, [])
  assert.deepEqual(excluded(clip), [frequent])
  const single = makeCut(issue, steps[1], start, line)
  assert.deepEqual(excluded(single), single.row.titles.filter(key => key !== single.slug))
  const legacy = new URL(ticketCode(issue, [clip.slug], start) + '&pen=' + line, origin).hash
  assert.deepEqual(readReply(issue, legacy, readTicket(issue, legacy)), { line })
  const renewal = new URL(replyCode(issue, clip, line, '2027-01-08'), origin).hash
  assert.equal(readReply(issue, renewal, readTicket(issue, renewal)).moved, true)
  const url = new URL(replyCode(issue, clip, line, start), origin)
  assert.deepEqual(readTicket(issue, url.hash).seeds, [frequent, clip.slug])
  const code = new URL(cutCode(issue, clip), origin).hash
  const self = Object.keys(issue.films).sort().indexOf(clip.slug).toString(36).padStart(2, '0')
  for (const wrong of ['~', '~0', '~00zz', '~0000', '~' + self, '~00!', '~__', '~00~11', '#']) {
    assert.equal(readCut(issue, code + wrong), undefined)
  }
  for (const bad of [[clip.slug], [guest, guest], ['not-a-film'], 'title']) {
    assert.equal(makeCut(issue, steps[0], start, line, bad), undefined)
  }
  for (const wrong of [legacy + '&via=bad', url.hash + '&pen=' + line, url.hash + '&via=', url.hash + '_',
    url.hash.replace(encodeURIComponent(frequent), encodeURIComponent(guest))]) {
    assert.equal(readReply(issue, wrong, readTicket(issue, wrong)), undefined)
  }
})

test('a film accompanies a combination only when every matching answer supports the claim', () => {
  const data = issueFor(lists => {
    lists[18] = ['명량', '올드보이', '살인의-추억']
    for (const i of [4, 8, 12, 23]) lists[i] = [frequent, '올드보이', guest]
  })
  const row = data.rows[18]
  const slug = '살인의-추억'
  const note = alwaysWith(data, row, slug)
  assert.equal(note.together.length, 19)
  assert.equal(note.only.length, 1)
  const inputs = ['명량', '올드보이']
  const run = fridayPlan(data, inputs)
  assert.equal(run.steps[0].slug, slug)
  const view = runningView(data, { ...state(inputs), passed: inputs }, run)
  assert.match(view.replace(/<\/?span(?: class="work")?>/g, ''), /〈명량〉과 〈올드보이〉를 지우니 이 답변에는 〈살인의 추억〉만 남았어요/)
  assert.match(view, /19개 답변에는 빠짐없이/)
  assert.match(view, /답변 19개 확인하기/)
  for (const edit of [
    d => { d.rows[0].titles = d.rows[0].titles.filter(key => key !== slug); d.films[slug].count-- },
    d => { d.rows[0].week = d.rows[6].week },
    d => { d.rows[0].ai = d.rows[1].ai },
    d => { d.rows[3].titles.push('명량') },
    d => { d.rows[3].titles = [] },
    d => { d.films[slug].count-- },
    d => { d.rows.pop() },
  ]) {
    const invalid = structuredClone(data)
    edit(invalid)
    assert.equal(alwaysWith(invalid, row, slug), undefined)
  }
})

test('the first choice identifies its dated answer before the plot and separates watching from replacing', () => {
  const issue = issueFor()
  const first = fridayPlan(issue, [frequent])
  const html = runningView(issue, state([frequent]), first)
  const short = html.split('class="short-answer"')[1].split('class="single-print"')[0]
  assert.ok(short.includes(source('q', issue.slug)))
  assert.ok(short.includes(first.opening.week) && short.includes(first.opening.ai))
  assert.match(short, /답변 24개 중/)
  assert.match(short, /빠진 건 이 답변뿐이에요/)
  for (const key of first.opening.titles) {
    assert.ok(short.includes(issue.films[key].name))
    assert.ok(html.split('class="playbill why-ticket"')[1].includes(issue.films[key].count + '번'))
  }
  const positions = ['data-do="pass"', 'class="short-answer"', 'class="single-print"', 'class="poster-actions"', 'data-teaser=', 'data-do="pin"', 'data-record='].map(key => html.indexOf(key))
  assert.ok(positions.every((x, i) => x > (i ? positions[i - 1] : -1)))
  assert.doesNotMatch(html, /약속은 그대로|지운 영화 1편/)
  const tied = issueFor(lists => { lists[4] = [...shared, '하녀', guest]; lists[8] = [...shared, '하녀', guest] })
  const run = fridayPlan(tied, [frequent])
  tied.films['명량'].count = tied.films['하녀'].count
  assert.doesNotMatch(runningView(tied, state([frequent]), run).split('class="single-print"')[0], /덜 자주/)
})

test('a frequent companion can lose to the only title left by itself in a complete answer', () => {
  const excluded = ['명량', '올드보이', '극한직업']
  const create = (change = () => {}) => issueFor(lists => {
    for (let i = 0; i < lists.length; i++) lists[i] = i < 17 ? [...excluded] : ['시']
    for (let i = 0; i < 14; i++) lists[i].push('하녀', '시')
    for (let i = 0; i < 9; i++) lists[i].push('버닝')
    lists[16].push('버닝')
    change(lists)
  })
  const issue = create()
  const run = fridayPlan(issue, excluded)
  const selected = run.steps[0]
  const group = soleAlternative(issue, selected, excluded)
  assert.equal(selected.slug, '버닝')
  assert.equal(group.together.length, 17)
  assert.equal(group.otherCount, 14)
  assert.equal(group.count, 10)
  assert.equal(group.only[0].id, selected.id)
  const view = runningView(issue, { ...state(excluded), passed: excluded, reply: true }, run)
  assert.match(view, /답변 17개 확인하기/)
  assert.match(view, /늘 다른 후보도 남아요/)
  assert.match(view, /한 편만 남은 답변/)
  assert.equal((view.match(/class="together-sources"/g) || []).length, 1)
  assert.equal(soleAlternative(issue, selected, [...excluded, '시']), undefined)
  for (const edit of [
    lists => { lists[15].push('하녀') },
    lists => { lists[16].push('판본-미확인') },
    lists => { lists[1] = [] },
    lists => { lists[12].push('하녀') },
    lists => { for (let i = 9; i < 14; i++) lists[i].push('버닝') },
    lists => { lists.pop() },
  ]) assert.equal(soleAlternative(create(edit), selected, excluded), undefined)
})
