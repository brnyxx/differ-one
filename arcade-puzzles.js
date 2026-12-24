import { createHash, randomBytes } from 'node:crypto'
import { cleanName, initialsOf, randomFor, sum } from './public/arcade/data.js'
import {
  alchemyDeals, bingoBoard, bingoScore, bingoTopics, bridgeDeals, cases, chosungDeal, dailyPicks, dayTrip,
  decodeAnswer, difference, mineDeal, multipliers, nextStop, probability, shotPoints, sniperDeals,
  universes, updownCard, updownCorrect,
} from './public/arcade/puzzles.js'

const token = () => randomBytes(16).toString('base64url')
const hashOf = (value) => createHash('sha256').update(JSON.stringify(value)).digest('hex')
const validIndex = (value, length) => Number.isInteger(value) && value >= 0 && value < length
const twoDays = 2 * 86400000

export function setupSolo(db) {
  db.prepare('CREATE TABLE IF NOT EXISTS fingerprints(hash TEXT PRIMARY KEY, week TEXT NOT NULL, count INTEGER NOT NULL)').run()
  db.prepare('CREATE TABLE IF NOT EXISTS fingerprint_signatures(signature TEXT PRIMARY KEY)').run()
  db.prepare('CREATE TABLE IF NOT EXISTS solo_runs(player TEXT, game TEXT, expires INTEGER NOT NULL, body TEXT NOT NULL, PRIMARY KEY(player, game))').run()
  db.prepare('CREATE INDEX IF NOT EXISTS solo_expiry ON solo_runs(expires)').run()
  db.prepare('DELETE FROM solo_runs WHERE expires <= ?').run(Date.now())
}

function save({ db, player, now }, run) {
  db.prepare('DELETE FROM solo_runs WHERE expires <= ?').run(now)
  db.prepare('INSERT OR REPLACE INTO solo_runs VALUES(?,?,?,?)').run(player, run.game, now + twoDays, JSON.stringify(run))
}
function current({ db, player, game, now, week, day }, slot = game) {
  const record = db.prepare('SELECT body FROM solo_runs WHERE player=? AND game=? AND expires>?').get(player, slot, now)
  if (!record) return null
  const run = JSON.parse(record.body)
  if (run.week !== week || (slot === 'sniper' && run.day !== day)) return null
  return run
}
function session({ game, week, day, now }, attrs = {}) {
  return { game, week, day, now, key: token(), ...attrs }
}
function requireRun(ctx, slot) {
  const run = current(ctx, slot)
  ctx.check(run && !run.done && run.key === ctx.input.ticket, '이 판은 이미 끝났거나 다른 기기에서 바뀌었어요. 다시 시작해 주세요.', 409)
  return run
}
function settle(ctx, run, nc) {
  run.done = true
  save(ctx, run)
  ctx.award(nc)
}
function requireStep({ input, check }, step) {
  check(step === input.step, '이미 처리한 차례예요. 현재 판을 새로 열어 주세요.', 409)
}

// A link grants access to one anonymous challenge only. No pass key, player
// name or search terms are stored. The shared board expires at midnight KST.
function invite({ db, day, game, week }, board, payload) {
  const code = randomBytes(12).toString('base64url')
  const expires = Date.parse(day + 'T00:00:00+09:00') + 86400000
  db.prepare('INSERT INTO solo_runs VALUES(?,?,?,?)').run('invite:' + code, game, expires,
    JSON.stringify({ day, week, board, ...payload }))
  return code
}
function invited(ctx, board) {
  const { input, day } = ctx
  if (typeof input.invite !== 'string' || !/^[\w-]{16}$/.test(input.invite)) return null
  const result = current({ ...ctx, player: 'invite:' + input.invite })
  return result?.day === day && result.board === board ? result : null
}

function fingerprint(ctx) {
  const { db, data, day, check, input, action, player, week, award, pass } = ctx
  if (action === 'poll') {
    check(typeof input.hash === 'string' && /^[a-f0-9]{64}$/.test(input.hash), '친구가 보낸 비교 링크를 확인해 주세요.')
    const current = db.prepare('SELECT count FROM fingerprints WHERE hash=?').get(input.hash)
    return { count: current?.count || 0, day }
  }
  const together = action === 'table' || input.mode === 'today'
  let deck, board, friend
  if (together) {
    deck = dailyPicks(data, day).map((c) => c.id)
    check(deck.length === 12, '오늘의 열두 장을 모으지 못했어요. 전체 목록에서 골라 주세요.', 409)
    board = hashOf(deck)
    friend = invited(ctx, board)
    if (action === 'table') return { day, deck, invited: !!friend }
    check(input.day === day && (!input.invite || friend), '카드가 바뀌었거나 초대가 끝났어요. 오늘의 카드 12장에서 다시 골라 주세요.', 409, 'deck_changed')
  }
  check(action === 'imprint' && Array.isArray(input.ids) && input.ids.length === 3, '카드 세 장을 골라 주세요.')
  const cards = input.ids.map((id) => data.byId.get(id))
  check(cards.every(Boolean) && new Set(cards.map((card) => card.raw)).size === 3, '서로 다른 카드 세 장을 골라 주세요.')
  if (together) check(input.ids.every((id) => deck.includes(id)), '오늘의 열두 장 중에서 골라 주세요.')
  // Hash the original IDs. The same "룩백" in two topics still refers to one entity.
  const hash = hashOf(cards.map((c) => c.raw).sort())
  const signature = hashOf([hash, player])
  const fresh = !!db.prepare('INSERT OR IGNORE INTO fingerprint_signatures VALUES(?)').run(signature).changes
  if (fresh) {
    db.prepare('INSERT INTO fingerprints(hash,week,count) VALUES(?,?,1) ON CONFLICT(hash) DO UPDATE SET count=count+1').run(hash, week)
    if (!together || pass.solo?.picksDay !== day) {
      award(60)
      if (together) {
        pass.solo ??= {}
        pass.solo.picksDay = day
      }
    }
  }
  const { count } = db.prepare('SELECT count FROM fingerprints WHERE hash=?').get(hash)
  const pair = together ? {
    invite: invite(ctx, board, { picks: input.ids.map((id) => deck.indexOf(id)) }),
    friend: friend?.picks.map((i) => deck[i]),
  } : {}
  return { hash, count, fresh, probability: probability(cards.map((c) => c.low)), ...pair }
}

function identity(ctx) {
  const { data, input, check, award, game, action, pass, week } = ctx
  if (game === 'fingerprint') return fingerprint(ctx)
  if (game === 'universe') {
    const courses = universes(data)
    check(action === 'choose' && validIndex(input.index, courses.length), '마음에 드는 하루 코스를 골라 주세요.')
    award(50)
    return { index: input.index }
  }
  const { topic, checks } = input
  check(action === 'stamp' && bingoTopics.includes(topic), '빙고 주제를 확인해 주세요.')
  const board = bingoBoard(data, topic)
  check(Array.isArray(checks) && checks.length > 0 && checks.length === new Set(checks).size &&
    checks.every((i) => validIndex(i, board.length)), '내가 경험한 칸에 도장을 찍어 주세요.')
  const result = bingoScore(board, checks)
  // A weekly board may be edited. Only pay the added lines on re-submission.
  pass.solo ??= {}
  if (pass.solo.bingo?.week !== week) pass.solo.bingo = { week }
  const best = pass.solo.bingo[topic] || 0
  const earned = Math.max(0, result.reward - best)
  pass.solo.bingo[topic] = Math.max(best, result.reward)
  if (earned) award(earned)
  return { ...result, earned }
}

function sniper(ctx) {
  const { data, check, action, input, game, day, week } = ctx
  const daily = input.practice !== true
  const slot = daily ? game : game + ':practice'
  check(action === 'start' || action === 'shoot', '표적을 다시 확인해 주세요.')
  const run = action === 'start'
    ? (daily && current(ctx, slot)) || session(ctx, { game: slot, shots: [] })
    : requireRun(ctx, slot)
  const deals = sniperDeals(data, daily ? 'daily/' + week + '/' + day : run.key)
  check(deals.length === 3, '이번 주에는 조건에 맞는 정답이 부족해요.', 409)
  if (action === 'shoot') {
    requireStep(ctx, run.shots.length)
    check(validIndex(input.index, 6), '표적 한 장을 골라 주세요.')
    run.shots.push(input.index)
  }
  const history = run.shots.map((index, i) => {
    const { q, options } = deals[i]
    return { q, options, index, points: shotPoints(options[index].n) }
  })
  const score = sum(history, (s) => s.points)
  const maxScore = sum(deals, (row) => Math.max(...row.options.map((s) => shotPoints(s.n))))
  const next = deals[run.shots.length]
  const target = next?.options.find((s) => s.n === 1 || s.n === 2)
  const round = next && {
    q: next.q,
    goal: target.n,
    otherCount: data.byId.get(target.id).signals.length - 1,
    aiCount: target.by.length,
    targets: next.options.map((s) => ({ name: s.name, id: s.id, voters: s.by.length })),
    excluded: [next.options.findIndex((s) => !s.n), next.options.findIndex((s) => s.n >= 18)],
  }
  // A newly published measurement week can replace today's deal before
  // midnight. The daily bonus belongs to the pass, independent of the deal.
  const eligible = daily && ctx.pass.solo?.sniperDay !== day
  const reward = run.reward ?? (eligible ? Math.round(score * 0.6) : 0)
  const board = daily && hashOf(deals.map(({ q, options }) => [q, ...options.map((s) => [s.id, s.n])]))
  const opponent = daily && input.invite ? invited(ctx, board) : null
  if (daily && !next && !run.invite) {
    run.invite = invite(ctx, board, { score })
    if (run.done) save(ctx, run)
  }
  if (!next && !run.done) {
    if (daily) {
      ctx.pass.solo ??= {}
      ctx.pass.solo.sniperDay = day
      run.reward = reward
    }
    settle(ctx, run, reward)
  } else if (!run.done) save(ctx, run)
  return { ticket: run.key, daily, day, history, round, score, maxScore, reward, eligible,
    invite: run.invite, opponent: opponent?.score, expired: !!(daily && input.invite && !opponent) }
}

function updown(ctx) {
  const { action, data, check, input, score } = ctx
  check(action === 'start' || action === 'guess', '위 또는 아래를 골라 주세요.')
  const run = action === 'start' ? session(ctx, { wins: 0 }) : requireRun(ctx)
  const rng = randomFor(token())
  const left = run.left || updownCard(data, rng)
  const right = run.right || left && updownCard(data, rng, left, run.wins)
  check(right, '이번 주에는 비교할 카드가 부족해요.', 409)
  let previous
  if (action === 'guess') {
    requireStep(ctx, run.wins)
    check(['up', 'down'].includes(input.guess), '위 또는 아래를 골라 주세요.')
    if (!updownCorrect(left, right, input.guess)) {
      const record = run.wins > 0 && score(run.wins)
      const reward = run.wins * 15 + (record ? 100 : 0)
      settle(ctx, run, reward)
      return { done: true, left, right, wins: run.wins, record, reward }
    }
    previous = left
    run.wins++
    run.left = right
  } else {
    run.left = left
  }
  // Per-turn stream keeps unlimited streaks independent of the HTTP body limit.
  const hidden = action === 'guess' ? updownCard(data, rng, right, run.wins) : right
  run.right = hidden
  save(ctx, run)
  return { ticket: run.key, left: run.left, right: { name: hidden.name, q: hidden.q, d: hidden.d }, previous, wins: run.wins }
}

function chosung(ctx) {
  const { data, action, input, check, now, score } = ctx
  check(['start', 'answer', 'stop'].includes(action), '초성 문제를 다시 확인해 주세요.')
  const run = action === 'start'
    ? session(ctx, { seed: token(), hard: input.hard === true, hits: 0, points: 0, step: 0, combo: 0, end: now + 60000 })
    : requireRun(ctx)
  const deal = chosungDeal(data, run.seed)
  let current = deal(run.step)
  check(current, '지금은 초성 문제를 만들 수 없어요. 잠시 뒤에 다시 시도해 주세요.', 409)
  let previous
  if (action !== 'start') requireStep(ctx, run.step)
  if (action === 'answer' && now < run.end) {
    const value = input.value
    check(value === null || (run.hard ? typeof value === 'string' && value.length > 0 && value.length <= 128
      : validIndex(value, current.options.length)), '답을 고르거나 건너뛰어 주세요.')
    const decoded = decodeAnswer(data, current, run.hard, value, run.combo)
    previous = { ...decoded, answer: current.answer, passed: value === null }
    run.step++
    if (decoded.correct) run.hits++
    run.combo = decoded.run
    run.points += decoded.points
    if (value === null) run.end -= 3000
    current = deal(run.step)
  }
  const remaining = Math.max(0, run.end - now)
  if (!remaining || action === 'stop') {
    const reward = Math.min(200, Math.floor(run.points / 100) * 10)
    if (run.points) score(run.points)
    check(run.step > 0 || !remaining, '첫 문제를 풀거나 건너뛰어 주세요.')
    settle(ctx, run, reward)
    const expired = !remaining && !previous ? current.answer : undefined
    return { done: true, points: run.points, hits: run.hits, step: run.step, reward, previous, expired }
  }
  save(ctx, run)
  return {
    ticket: run.key, step: run.step, remaining, hard: run.hard, hits: run.hits,
    combo: run.combo, points: run.points, previous, hint: initialsOf(current.answer),
    grade: data.byId.get(current.answer.id).grade, q: current.answer.q,
    options: run.hard ? [] : current.options.map((s) => cleanName(s.name)),
  }
}

function mines(ctx) {
  const { action, check, input, spend, data } = ctx
  check(['status', 'start', 'open', 'cashout'].includes(action), '지뢰밭 동작을 확인해 주세요.')
  const prior = current(ctx)
  if (action === 'status' && (!prior || prior.done)) return {}
  let run = prior
  if (action === 'start' && (!prior || prior.done)) {
    if (input.practice !== true) spend(20)
    run = session(ctx, { practice: input.practice === true, seed: token(), opened: [] })
  }
  if (action === 'open' || action === 'cashout') {
    run = requireRun(ctx)
    requireStep(ctx, run.opened.length)
  }
  const { q, loose, tiles } = mineDeal(data, run.seed) || {}
  check(tiles, '이번 주에는 지뢰밭을 만들 카드가 부족해요.', 409)
  if (action === 'open') {
    check(validIndex(input.index, 9) && !run.opened.includes(input.index), '아직 열지 않은 칸을 골라 주세요.')
    run.opened.push(input.index)
  }
  if (action === 'cashout') check(run.opened.length, '먼저 한 칸을 열어 주세요.')
  const hit = run.opened.some((i) => tiles[i].mine)
  const multiplier = hit ? 0 : multipliers[run.opened.length]
  const payout = run.practice ? 0 : Math.round(20 * multiplier)
  if (hit || run.opened.length === 6 || action === 'cashout') settle(ctx, run, payout)
  else if (action !== 'status') save(ctx, run)
  return {
    ticket: run.key, q, loose, tiles: tiles.map((s, i) => run.done || run.opened.includes(i) ? s : null),
    names: run.practice ? tiles.map((s) => s.name) : undefined,
    opened: run.opened, hit, multiplier, payout, practice: run.practice, done: !!run.done,
  }
}

function roulette(ctx) {
  const { action, check, input, spend, data, day, award, pass } = ctx
  check(['status', 'spin', 'swap', 'complete'].includes(action), '룰렛 동작을 확인해 주세요.')
  let run = current(ctx)
  if (run?.day !== day) run = null
  if (action === 'status' && !run) return {}
  if (action === 'spin') {
    check(!run || input.ticket === run.key, '이미 시작한 판이 있어요. 페이지를 다시 열어 주세요.', 409)
    const lock = input.lock ?? -1
    check(lock === -1 || (run && validIndex(lock, 3)), '다시 뽑고 싶지 않은 칸을 하나만 고르세요.')
    const cost = run ? (lock === -1 ? 10 : 15) : 0
    if (cost) spend(cost)
    const stops = dayTrip(data, token(), run?.stops, lock)
    check(stops.every(Boolean), '이번 주 하루 코스를 완성할 수 없어요.', 409)
    run = session(ctx, { stops, cost, claimed: !!run?.claimed || pass.solo?.likedDay === day,
      swapped: !!run?.swapped || pass.solo?.swappedDay === day })
    save(ctx, run)
  }
  if (action === 'swap') {
    check(run && input.ticket === run.key && !run.swapped, '오늘 이미 한 번 바꿨거나 코스가 달라졌어요. 페이지를 다시 열어 주세요.', 409)
    check(validIndex(input.index, run.stops.length), '바꾸고 싶은 칸을 하나만 고르세요.')
    const prev = run.stops[input.index]
    const next = nextStop(data, prev.topic, randomFor(token()), prev)
    check(next, '이번 주에는 이 칸에 넣을 다른 추천이 없어요.', 409)
    run.stops[input.index] = next
    pass.solo ??= {}
    pass.solo.swappedDay = day
    run = session(ctx, { stops: run.stops, cost: 0, claimed: run.claimed, swapped: true })
    save(ctx, run)
  }
  if (action === 'complete') {
    check(run && input.ticket === run.key && !run.claimed, '오늘 이미 찜했거나 코스가 달라졌어요. 페이지를 다시 열어 주세요.', 409)
    run.claimed = true
    pass.solo ??= {}
    pass.solo.likedDay = day
    award(30)
    save(ctx, run)
  }
  return { ticket: run.key, stops: run.stops, day, claimed: run.claimed, cost: run.cost, swapped: run.swapped }
}

function rounds(ctx) {
  const { data, game, action, input, check } = ctx
  const deal = { profiler: cases, bridge: bridgeDeals, alchemy: alchemyDeals }[game]
  check(deal && ['start', 'finish'].includes(action), '게임 종류와 요청을 확인해 주세요.')
  const run = action === 'start' ? session(ctx) : requireRun(ctx)
  const deck = deal(data, run.key)
  check(deck.length === 5, '이번 주에 출제 가능한 문제가 부족해요.', 409)
  if (action === 'start') {
    save(ctx, run)
    return { ticket: run.key }
  }
  const { answers } = input
  check(Array.isArray(answers) && answers.length === deck.length, '다섯 문제를 모두 풀어 주세요.')
  let hits = 0, reward = 0, hints = 0
  for (const [i, row] of deck.entries()) {
    const answer = answers[i]
    if (game === 'profiler') {
      check(data.models.includes(answer), '용의자 AI를 확인해 주세요.')
      if (row.by[0][0] === answer) hits++
    } else if (game === 'bridge') {
      check(row.options.some((s) => s.id === answer?.id) && typeof answer.hint === 'boolean', '징검다리 선택을 확인해 주세요.')
      if (row.answer.id === answer.id) hits++
      if (answer.hint && i > 0) hints++
    } else {
      check(row.options.includes(answer?.a) && row.options.includes(answer?.b) && answer.a !== answer.b, '서로 다른 질문 두 개를 선택해 주세요.')
      const { rank } = difference(data, answer.a, answer.b, row.target.id)
      if (rank && rank <= 3) {
        hits++
        reward += rank === 1 ? 60 : 30
      }
    }
  }
  if (game === 'profiler') reward = hits * 25 + (hits === 5 ? 50 : 0)
  if (game === 'bridge') reward = hits * 35
  settle(ctx, run, reward)
  return { hits, reward, points: Math.max(0, hits * 100 - hints * 10) }
}

export function handleSolo(ctx) {
  switch (ctx.game) {
    case 'universe': case 'fingerprint': case 'bingo': return identity(ctx)
    case 'sniper': return sniper(ctx)
    case 'updown': return updown(ctx)
    case 'chosung': return chosung(ctx)
    case 'mines': return mines(ctx)
    case 'roulette': return roulette(ctx)
    case 'profiler': case 'bridge': case 'alchemy': return rounds(ctx)
    default: ctx.check(false, '등록되지 않은 게임이에요.', 404)
  }
}
