import { test } from 'node:test'
import assert from 'node:assert/strict'
import { openingTrio, printedTicket, readTicket, ticketCode } from '../public/reel-model.js'
import { newOpening, fridayPlan } from '../public/reel-discovery.js'
import { boxOffice, pickFact } from '../public/reel-entry.js'
import { runningView } from '../public/reel-festival.js'
import { makeCut, cutCode, readCut } from '../public/reel-cut-model.js'
import { programme } from '../public/reel-programme.js'
import { inviteMatrix } from '../public/invite.js'
import { aiServices } from '../public/ai.js'

const base = ['기생충', '올드보이', '살인의-추억']
const fourth = '라디오-스타-영화'
const start = '2027-01-01'
const domain = 'https://differ.brian-dev.cloud'
function sample(edit) {
  const weeks = ['2026-12-06', '2026-12-13', '2026-12-20', '2026-12-27']
  const rows = weeks.flatMap((week, i) => aiServices.map((ai, j) => ({
    week, ai, id: i * 6 + j,
    titles: j === 3 ? [...base, fourth, ...(i ? ['명량'] : [])] : [...base],
  })))
  edit?.(rows)
  const films = Object.fromEntries([...new Set(rows.flatMap(row => row.titles))].map(key =>
    [key, { eligible: !!programme[key], name: programme[key]?.title ?? key, count: rows.filter(row => row.titles.includes(key)).length }]))
  return { start: 0, path: '/', slug: 'other-edition', text: '어떤 영화를 볼까?', week: weeks.at(-1), from: weeks[0], rows, films }
}
const html = (issue, seeds, plan, reply) => runningView(issue, { seeds, start, done: [], reply }, plan)

test('the three prints and the withheld fourth title are selected from measured answers', () => {
  const issue = sample()
  const before = structuredClone(issue)
  const front = openingTrio(issue)
  assert.deepEqual(front.keys, base)
  assert.equal(front.row.id, 3)
  assert.equal(front.fourth, fourth)
  assert.equal(front.joint, 24)
  assert.equal(front.exact, 1)
  assert.equal(front.weekly, true)
  const entry = boxOffice(issue)
  assert.equal((entry.match(/data-pick=/g) || []).length, 3)
  assert.ok(!entry.includes('라디오 스타'))
  assert.equal(newOpening(issue, base), undefined)
  assert.equal(fridayPlan(issue, base).steps[0].slug, fourth)
  assert.deepEqual(issue, before)
})

test('the clue changes with the actual selection without disclosing the remaining film', () => {
  const issue = sample(rows => { rows[1].titles = ['올드보이','살인의-추억'] })
  assert.match(pickFact(issue, new Set()), /한 편만 골라도/)
  assert.match(pickFact(issue, new Set(['기생충'])), /답변 24개 중 <strong>23개/)
  assert.doesNotMatch(pickFact(issue, new Set(['올드보이'])), /23개|세 편/)
  assert.match(pickFact(issue, new Set(base.slice(0, 2))), /두 편만/)
  const all = pickFact(issue, new Set(base))
  assert.match(all, /세 편이 모두 나온 답변은 23개예요/)
  assert.doesNotMatch(all, /라디오 스타/)
  assert.doesNotMatch(pickFact(issue, new Set([...base, fourth])), /세 편이 모두 나온 답변은/)
})

test('a weekly companion keeps the one-off alternative in its evidence, separate from the quick switch', () => {
  const issue = sample(rows => { rows[1].titles.push('명량', '서울의-봄') })
  const seeds = ['올드보이']
  const plan = fridayPlan(issue, seeds, newOpening(issue, seeds))
  assert.equal(plan.opening.type, 'companion')
  const result = html(issue, seeds, plan)
  assert.equal(result.match(/data-do="unique"/g).length, 1)
  assert.ok(result.indexOf('data-do="unique"') > result.indexOf('why-ticket'))
  assert.ok(result.includes('data-do="familiar"'))
})

test('a partial selection crosses out only the watched title and can go back to the familiar film', () => {
  const issue = sample()
  const seeds = ['올드보이']
  const plain = fridayPlan(issue, seeds)
  const first = newOpening(issue, seeds)
  assert.equal(first, fourth)
  const plan = fridayPlan(issue, seeds, first)
  assert.deepEqual(plan.opening.hit, seeds)
  assert.equal(plan.opening.recordId, 3)
  assert.notEqual(plain.steps[0].slug, first)
  assert.deepEqual(plan.opening.left, ['기생충', '살인의-추억', first])
  assert.ok(!plan.steps.some(row => row.slug === seeds[0]))
  const result = html(issue, seeds, plan)
  assert.ok(result.includes('data-do="familiar"'))
  assert.ok(result.includes('이 답변에서 〈올드보이〉를 빼면 세 편이 남아요.'))
  assert.ok(result.includes('〈기생충〉 24번, 〈살인의 추억〉 24번, 〈라디오 스타〉 4번'))
  assert.ok(!result.includes('올드보이〉와 함께 나온 영화'))
  assert.ok(!result.includes('직접 고른 개막작'))
  const oldLink = ticketCode(issue, seeds, start)
  const legacy = readTicket(issue, new URL(oldLink, domain).hash)
  assert.deepEqual(fridayPlan(issue, legacy.seeds, legacy.first), plain)
  for (const path of [printedTicket(issue, seeds, start, first), ticketCode(issue, seeds, start, first)]) {
    const ticket = readTicket(issue, new URL(path, domain).hash)
    assert.deepEqual(ticket, { start, seeds, first })
    assert.deepEqual(fridayPlan(issue, ticket.seeds, ticket.first), plan)
  }
  const scan = printedTicket(issue, seeds, start, first)
  assert.ok(inviteMatrix(domain + scan))
  for (const path of [scan + '&f=0', scan.replace(/&f=\w+/, '&f=zz'), scan.replace(/&f=\w+/, '&f=-1')]) {
    assert.equal(readTicket(issue, new URL(path, domain).hash), undefined)
  }
  const clip = makeCut(issue, plan.steps[0], start)
  assert.equal(clip.kind, 'm')
  assert.equal(readCut(issue, new URL(cutCode(issue, clip), domain).hash).slug, first)
  const response = html(issue, seeds, plan, true)
  assert.ok(response.includes('data-counter'))
  assert.doesNotMatch(response, /class="showing|data-do="(?:pin|manage|calendar)"|관람 도장/)
})

test('no companion when the source is ambiguous, not weekly, not shared, or a natural single exists', () => {
  const seeds = ['올드보이']
  for (const edit of [
    rows => { rows[9].titles = [...base, fourth] },
    rows => { rows[9].titles = [...base, '명량'] },
    rows => { rows[3].titles.push('확인-전') },
    rows => { rows[9].titles = [base[0], base[2], fourth, '명량'] },
    rows => { rows[0].titles = ['올드보이', '명량'] },
  ]) assert.equal(newOpening(sample(edit), seeds), undefined)
  assert.equal(newOpening(sample(), ['명량']), undefined)
  assert.equal(newOpening(sample(), [fourth]), undefined)
})

test('longer category routes print a short valid QR while accepting old ISO dates', () => {
  const issue = sample()
  for (const path of ['/reel/family', '/reel/world', '/reel/korean']) {
    issue.path = path
    for (const seeds of [[], base.slice(0, 1), base.slice(1), base]) {
      const first = seeds.length ? undefined : newOpening(issue, [])
      const scan = printedTicket(issue, seeds, start, first)
      assert.ok(inviteMatrix(domain + scan))
      const { hash } = new URL(scan, domain)
      assert.match(hash, /^#fri=w[0-9a-z]{3}&/)
      assert.deepEqual(readTicket(issue, hash), { start, seeds, first })
      assert.deepEqual(readTicket(issue, hash.replace(/fri=w.../, 'fri=' + start)), { start, seeds, first })
      assert.equal(readTicket(issue, hash.replace(/fri=w.../, 'fri=wzzz')), undefined)
    }
  }
})
