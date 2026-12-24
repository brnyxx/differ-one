import { randomInt, randomUUID } from 'node:crypto'
import { kstDay, pick, shortAI, shuffle, solo } from './public/arcade/data.js'
import {
  blindTable, chipTargets, directions, fight, floors, forecast, odds, openPack,
  opportunities, packPrice, pokerDeck, scoreHand, shards, tower,
} from './public/arcade/market.js'

const random = () => randomInt(2 ** 32) / 2 ** 32
const hide = ({ q, id, name }) => ({ q, id, name })
const unavailable = '이번 주에는 게임에 쓸 카드가 부족해요.'
const validAmount = (value, min, max) => Number.isSafeInteger(value) && value >= min && value <= max
const hasFive = (ids) => Array.isArray(ids) && ids.length === 5 && new Set(ids).size === 5

function auctionLots(data) {
  const first = blindTable(data, random)
  if (!first.length) return []
  const trap = first.find((s) => !s.n)
  const ids = new Set([trap.id])
  const lots = [trap]
  // Every table has at least one rare pick and one zero-vote decoy.
  for (const pool of [
    data.rows.filter((s) => s.n <= 3),
    data.rows.filter((s) => s.n >= 14), data.rows.filter((s) => s.n >= 4 && s.n <= 11),
    data.rows.filter((s) => s.n <= 6),
  ]) {
    const lot = pick(pool.filter((s) => !ids.has(s.id)), random)
    if (!lot) return []
    ids.add(lot.id)
    lots.push(lot)
  }
  return shuffle(lots, random)
}

function openLot(run) {
  const lot = run.lots[run.sales.length]
  if (!lot) return
  const local = /[가-힣]/.test(lot.name) && (lot.topic === 'outing' || !/[a-z]/i.test(lot.name))
  const estimates = [
    lot.n >= 14 ? 130 : 30,
    lot.n <= 3 ? 100 : 40,
    local ? 90 : 30,
  ]
  run.bids = estimates.map((value, i) => ({
    player: i + 1, limit: Math.min(run.budgets[i + 1], value + randomInt(-2, 5) * 10),
  })).sort((a, b) => b.limit - a.limit)
  run.price = Math.min(10, run.bids[0].limit)
  run.leader = run.price ? run.bids[0].player : null
}

function bid(run, raise) {
  const [first, next] = run.bids
  let price = run.price + raise
  let buyer = 0
  if (!raise) {
    // On a pass, let the bots settle among themselves at the next best bid.
    price = Math.min(first.limit, Math.max(price, next.limit + 10))
    buyer = price > 0 ? first.player : null
  } else if (first.limit > price) {
    run.price = price + 10
    run.leader = first.player
    return
  }
  const lot = run.lots[run.sales.length]
  const points = lot.n && buyer !== null ? 25 - lot.n : 0
  if (buyer !== null) {
    run.budgets[buyer] -= price
    run.scores[buyer] += points
  }
  run.sales.push({ lot, buyer, points, price })
  openLot(run)
}

function auctionView(run) {
  const { budgets, scores, sales, price, leader, lots } = run
  const lot = lots[sales.length]
  const done = !lot
  return {
    budgets, scores, sales, price, leader, done, current: lot ? hide(lot) : null,
    won: done && scores[0] > 0 && scores[0] === Math.max(...scores),
  }
}

const weekMs = 7 * 86400000
const nextWeek = (week) => new Date(Date.parse(week) + weekMs).toISOString().slice(0, 10)
const fees = { auction: 30, poker: 20 }

export function setupMarket(db) {
  db.prepare(`CREATE TABLE IF NOT EXISTS market_runs(
    player TEXT NOT NULL, game TEXT NOT NULL, week TEXT NOT NULL, body TEXT NOT NULL,
    PRIMARY KEY(player,game))`).run()
  db.prepare(`CREATE TABLE IF NOT EXISTS futures_positions(
    position INTEGER PRIMARY KEY, player TEXT NOT NULL, week TEXT NOT NULL, due TEXT NOT NULL,
    settled INTEGER, body TEXT NOT NULL)`).run()
  db.prepare('CREATE INDEX IF NOT EXISTS open_positions ON futures_positions(due) WHERE settled IS NULL').run()
  db.prepare('CREATE INDEX IF NOT EXISTS player_positions ON futures_positions(player,position)').run()
}

// Entry and exit use the very same question, never an entity's maximum across
// the catalog. A missing entity in a measured question means no mentions.
// A missing *question* or a skipped settlement week instead voids the position.
function closingQuote(row, ctx) {
  const { q, id, due, d } = row
  if (due === ctx.week) {
    const measured = ctx.data.byQuestion.get(q)
    if (!measured?.length || measured[0].d !== d) return null
    const point = ctx.data.signal(id, q)
    return point && point.d !== d ? null : { n: point?.n || 0, ais: point?.by.length || 0 }
  }
  const topic = ctx.archive?.(due)?.[row.topic]
  const pool = topic?.byQuestion.get(q)
  if (!pool?.length || pool[0].signals.get(q).d !== d) return null
  const point = topic.people.get(row.raw)?.signals.get(q)
  return point && point.d !== d ? null : { n: point?.n || 0, ais: point?.by.length || 0 }
}

export function settleMarket(ctx) {
  const { db, week, getPass, savePass, now } = ctx
  const pending = db.prepare('SELECT * FROM futures_positions WHERE settled IS NULL AND due<=?').all(week)
  const settle = db.prepare('UPDATE futures_positions SET settled=?,body=? WHERE position=? AND settled IS NULL')
  const summaries = new Map()
  for (const record of pending) {
    const position = JSON.parse(record.body)
    const next = closingQuote(position, ctx)
    const result = next ? forecast(position, next) : { payout: position.stake, multiplier: 1 }
    const receipt = { ...position, ...result, next, status: !next ? 'void' : result.payout ? 'won' : 'lost' }
    if (!settle.run(now, JSON.stringify(receipt), record.position).changes) continue
    const summary = summaries.get(record.player) ||
      { week, count: 0, won: 0, voided: 0, stake: 0, payout: 0, unread: true }
    summary.count++
    if (receipt.status === 'won') summary.won++
    if (receipt.status === 'void') summary.voided++
    summary.stake += position.stake
    summary.payout += result.payout
    summaries.set(record.player, summary)
  }
  for (const [player, summary] of summaries) {
    const pass = getPass(player)
    if (!pass) continue
    pass.nc += summary.payout
    pass.market.settlement = summary
    savePass(player, pass)
  }
  // When scores would be incomparable after a new measurement, return any
  // entry fee still held in a game that had not reached its final result.
  for (const row of db.prepare('SELECT player,game FROM market_runs WHERE week<?').all(week)) {
    const fee = fees[row.game]
    if (!fee) continue
    const pass = getPass(row.player)
    if (pass) {
      pass.nc += fee
      savePass(row.player, pass)
    }
  }
  db.prepare('DELETE FROM market_runs WHERE week<?').run(week)
  db.prepare('DELETE FROM futures_positions WHERE settled<?').run(now - 4 * weekMs)
}

function historicalRound({ week, archive, data }) {
  const prior = new Date(Date.parse(week) - weekMs).toISOString().slice(0, 10)
  const before = archive?.(prior)
  if (!before) return null
  const pool = []
  for (const [topic, t] of Object.entries(before)) {
    for (const e of t.people.values()) {
      const id = topic + ':' + e.id
      for (const [q, point] of e.signals) {
        if (point.n < 3) continue
        const current = data.byQuestion.get(q)
        if (!current?.length || point.d !== current[0].d) continue
        const next = data.signal(id, q)
        pool.push({
          week: prior, due: week, name: e.name, slug: e.slug, id, q,
          n: point.n, d: point.d, ais: point.by.length,
          next: { n: next?.n || 0, ais: next?.by.length || 0 },
        })
      }
    }
  }
  return pick(pool, random) || null
}

function futures(ctx) {
  const { db, data, player, input, action, week, spend, award, check } = ctx
  const records = () => db.prepare(
    'SELECT body FROM futures_positions WHERE player=? ORDER BY position DESC LIMIT 40'
  ).all(player).map((row) => JSON.parse(row.body))
  if (action === 'inspect') {
    const summary = ctx.pass.market.settlement
    const fresh = summary?.week === week && summary.unread
    if (fresh) summary.unread = false
    return { positions: records(), history: historicalRound(ctx), fresh }
  }
  if (action === 'practice') return { history: historicalRound(ctx) }
  check(action === 'predict', '예측을 선택해 주세요.')
  const { id, q, side, stake } = input
  const signal = data.signal(id, q)
  check(signal && typeof side === 'string' && Object.hasOwn(directions, side), '고른 카드와 예측을 다시 확인해 주세요.')
  check(validAmount(stake, 20, 300), '20~300 NC 범위에서 골라 주세요.')
  check(side !== 'breakout' || solo(signal), '‘다른 AI도’는 한 AI만 추천한 카드에서 고를 수 있어요.')
  check(side !== 'long' || signal.n < signal.d, '모든 답변에 나온 카드라 추천 횟수가 더 늘 수 없어요.')
  const pending = records().filter((p) => p.status === 'open')
  check(pending.length < 16, '한 주에 16건까지 예측할 수 있어요.')
  check(!pending.some((p) => p.id === id && p.q === q), '이 질문에서 이 카드의 추천 횟수는 이미 예측했어요.', 409)
  const { name, topic, slug, raw } = data.byId.get(id)
  const position = {
    status: 'open', week, due: nextWeek(week), label: data.bySlug.get(q).label,
    id, name, topic, slug, raw, q, n: signal.n, d: signal.d, ais: signal.by.length, stake, side,
  }
  spend(stake)
  db.prepare('INSERT INTO futures_positions (player,week,due,body) VALUES(?,?,?,?)')
    .run(player, week, position.due, JSON.stringify(position))
  award(0)
  return { position, positions: records() }
}

function portfolio({ data, action, input, award, check, pass }) {
  check(action === 'publish' && Array.isArray(input.picks) && input.picks.length === 5, '카드를 다섯 장 담아 주세요.')
  const groups = opportunities(data)
  const picks = input.picks.map((p) => {
    const s = p && typeof p.kind === 'string' && Object.hasOwn(groups, p.kind) && groups[p.kind].find((s) => s.q === p.q && s.id === p.id)
    check(s, '목록에 있는 카드만 담을 수 있어요.')
    return { id: s.id, q: s.q, kind: p.kind }
  })
  check(hasFive(picks.map((s) => s.id)), '서로 다른 카드 다섯 장을 담아 주세요.')
  pass.market.portfolio = { week: data.week, picks }
  award(pass.stamps.includes('arbitrage') ? 0 : 40)
  return { picks }
}

function gacha({ data, input, action, spend, pass, check, award }) {
  const { kind, topic } = input
  const market = pass.market
  check(action === 'open' && typeof kind === 'string' && Object.hasOwn(packPrice, kind), '열고 싶은 팩을 골라 주세요.')
  const openings = market.openings || 0
  check(input.openings === undefined || input.openings === openings,
    '다른 창에서 이미 팩을 열었어요. 페이지를 다시 열어 최근에 뽑은 카드를 확인해 주세요.', 409)
  const owned = new Set(pass.cards)
  const voucher = kind === 'red' && pass.boosters > 0
  const free = kind === 'normal' && market.daily.opened < 3
  let cards, cost = 0
  if (kind === 'redeem') {
    const rest = data.cards.filter((c) => c.topic === topic && c.grade === 'UR' && !owned.has(c.id))
    check(rest.length, '이 주제에 새로 모을 UR 카드가 없어요.')
    check(pass.shards >= packPrice.redeem, '파편 100개가 필요해요.')
    pass.shards -= packPrice.redeem
    cards = [pick(rest, random)]
  } else {
    const quote = voucher || free ? 0 : packPrice[kind]
    check(input.expectedCost === undefined || input.expectedCost === quote,
      '무료 횟수나 부스터권이 바뀌었어요. 새로고침 후 비용을 확인해 주세요.', 409)
    cards = openPack(data.cards, kind === 'red', random)
    check(cards.length === 5, unavailable, 409)
    if (free) market.daily.opened++
    else if (voucher) pass.boosters--
    else {
      cost = packPrice[kind]
      spend(cost)
    }
  }
  const pulls = cards.map((c) => {
    const dust = owned.has(c.id) ? shards[c.grade] : 0
    if (dust) pass.shards += dust
    else {
      owned.add(c.id)
      pass.cards.push(c.id)
    }
    return { id: c.id, dust }
  })
  market.openings = openings + 1
  market.latest = { pulls, kind, week: data.week, cost, free, voucher }
  award(0)
  return market.latest
}

function fandom({ data, input, action, pass, check, award }) {
  check(action === 'issue', '최애 성적표를 만들어 주세요.')
  const id = input.id
  const unknown = typeof input.query === 'string' && input.query.trim()
  check(data.byId.has(id) || (unknown && unknown.length <= 48 && !/[\p{Cc}\u202a-\u202e\u2066-\u2069]/u.test(unknown)),
    '검색할 이름을 48자 이내로 입력해 주세요.')
  award(pass.stamps.includes('fandom') ? 0 : 40)
  return { id: data.byId.has(id) ? id : null }
}

function gameState({ db, player, game, week, check, input }) {
  const row = db.prepare('SELECT body FROM market_runs WHERE player=? AND game=? AND week=?').get(player, game, week)
  let run = row && JSON.parse(row.body)
  return {
    read: () => run,
    require: () => {
      check(run && run.ticket === input.ticket, '이미 진행한 차례예요. 새로고침하면 진행 중인 판을 이어 가요.', 409)
      return run
    },
    write: (state, snapshot) => {
      run = state
      if (!state) {
        db.prepare('DELETE FROM market_runs WHERE player=? AND game=?').run(player, game)
        return snapshot
      }
      run.ticket = randomUUID()
      db.prepare('INSERT OR REPLACE INTO market_runs(player,game,week,body) VALUES(?,?,?,?)')
        .run(player, game, week, JSON.stringify(run))
      return { ...snapshot, ticket: run.ticket }
    },
  }
}

function toto(ctx, state) {
  const { data, input, action, spend, award, check, day } = ctx
  const last = ctx.pass.market.toto
  const practice = last?.day === day
  const streak = practice || last?.day === kstDay(ctx.now - 86400000) ? last.streak : 0
  if (action === 'inspect' || action === 'start') {
    const active = state.read()
    const run = active?.day === day ? active : { rows: blindTable(data, random), day, special: randomInt(4) }
    check(run.rows.length, unavailable, 409)
    const view = { rows: run.rows.map(hide), special: run.special, practice, streak }
    return run.ticket ? { ...view, ticket: run.ticket } : state.write(run, view)
  }
  const run = state.require()
  check(action === 'bet' && validAmount(input.index, 0, 3), '카드를 한 장 골라 주세요.')
  check(run.day === day, '날짜가 바뀌었어요. 새로고침하고 오늘의 네 장을 확인해 주세요.', 409)
  // Only the first reveal of a KST day changes the wallet, even on a miss.
  // Practice cannot build tomorrow's streak or turn a wager into an award.
  const stake = practice ? 0 : input.stake
  if (!practice) {
    check(validAmount(stake, 10, 200), '10~200 NC 범위에서 골라 주세요.')
    spend(stake)
  }
  const selected = run.rows[input.index]
  const bonus = !practice && !!selected.n && run.special === input.index && streak > 0
  const multiplier = odds(selected, bonus)
  const payout = Math.round(multiplier * stake)
  if (!practice) {
    ctx.pass.market.toto = { day, streak: selected.n ? streak + 1 : 0 }
    award(payout)
  }
  return state.write(null, { rows: run.rows, payout, multiplier, bonus, index: input.index, stake, practice })
}

function auction({ action, input, data, spend, check, award }, state) {
  const active = state.read()
  if (action === 'inspect' || action === 'start') {
    if (active) return { ...auctionView(active), ticket: active.ticket }
    if (action === 'inspect') return {}
    const run = { lots: auctionLots(data), sales: [], budgets: [300, 300, 300, 300], scores: [0, 0, 0, 0] }
    check(run.lots.length === 5, unavailable, 409)
    spend(fees.auction)
    openLot(run)
    return state.write(run, auctionView(run))
  }
  const run = state.require()
  check(action === 'bid' && [0, 10, 30].includes(input.raise), '10이나 30만 올릴 수 있어요.')
  check(!input.raise || run.price + input.raise <= run.budgets[0], '경매 예산이 부족해요.')
  bid(run, input.raise)
  const result = auctionView(run)
  if (result.done) award(result.won ? 120 : 0)
  return state.write(result.done ? null : run, result)
}

function rental(data, owned) {
  const choices = data.cards.filter((c) => !owned.has(c.id))
  // Include both high-HP and burst cards so a brand-new pass has a viable team.
  const tanks = shuffle(choices.filter((c) => c.min <= 3 && c.signals.length >= 3), random)
  const counters = ['Claude', 'GPT', 'Google'].map((model) =>
    pick(choices.filter((c) => shortAI(c.ai) === model && c.min <= 2), random)).filter(Boolean)
  const pool = [...tanks.slice(0, 2), ...counters, ...shuffle(choices, random)]
  return [...new Set(pool.map((c) => c.id))].slice(0, 5)
}

function battleView(run) {
  const { floor, wins, losses, cards, rentals, fights, done, total, stampBonus = 0, ticket } = run
  return {
    floor, wins, losses, cards, rentals, fights, done, total, stampBonus, ticket,
    opponent: cards && !done ? run.tower[floor][wins + losses] : null,
  }
}
function battle({ data, pass, action, award, input, check }, state) {
  const cards = new Set(pass.cards.filter((id) => data.byId.has(id)))
  if (action === 'inspect') {
    const active = state.read()
    if (active) return battleView(active)
    const run = {
      floor: 0, wins: 0, losses: 0, fights: [], total: 0, cards: null,
      tower: tower(data, random), rentals: rental(data, cards),
    }
    check(run.tower.every((deck) => deck.length === 3) && cards.size + run.rentals.length >= 5, unavailable, 409)
    return state.write(run, battleView(run))
  }
  const run = state.require()
  if (action === 'start') {
    check(!run.cards && hasFive(input.cards) && input.cards.every((id) => cards.has(id) || run.rentals.includes(id)),
      '도감이나 대여 목록에서 서로 다른 다섯 장을 골라 주세요.')
    run.cards = input.cards
  } else {
    check(action === 'duel' && run.cards?.includes(input.id), '출전시킨 카드 한 장을 골라 주세요.')
    check(!run.fights.some((f) => f.floor === run.floor && f.id === input.id), '이번 층에 이미 쓴 카드예요.')
    const opponent = run.tower[run.floor][run.wins + run.losses]
    const round = fight(data.byId.get(input.id), data.byId.get(opponent))
    run.fights.push({ floor: run.floor, id: input.id, opponent, ...round })
    if (round.won) run.wins++
    else run.losses++
    if (run.wins === 2) {
      const prize = floors[run.floor].prize
      run.total += prize
      const { bonus } = award(prize)
      run.stampBonus = (run.stampBonus || 0) + bonus
      if (run.floor === floors.length - 1) run.done = true
      else {
        run.floor++
        run.wins = 0
        run.losses = 0
      }
    } else if (run.losses === 2) run.done = true
  }
  return state.write(run.done ? null : run, battleView(run))
}

function pokerView({ hand, round, discards, records, done, total, ticket }) {
  return { hand, round, discards, records, done, total, ticket }
}
function poker({ data, input, action, check, spend, award, score }, state) {
  if (action === 'inspect' || action === 'start') {
    const active = state.read()
    if (active) return pokerView(active)
    if (action === 'inspect') return {}
    const deck = pokerDeck(data, random)
    check(deck.length === 52, unavailable, 409)
    spend(fees.poker)
    const run = { deck, hand: deck.splice(0, 8), round: 0, discards: 3, records: [], total: 0 }
    return state.write(run, pokerView(run))
  }
  const run = state.require()
  const { indices } = input
  check(['discard', 'submit'].includes(action) && Array.isArray(indices) &&
    validAmount(indices.length, action === 'submit' ? 2 : 1, 5) && new Set(indices).size === indices.length &&
    indices.every((i) => validAmount(i, 0, 7)), '서로 다른 카드를 확인해 주세요.')
  if (action === 'discard') {
    check(run.discards > 0, '이번 라운드의 교체 기회를 다 썼어요.')
    for (const i of indices) run.hand[i] = run.deck.pop()
    run.discards--
    return state.write(run, pokerView(run))
  }
  const cards = indices.map((i) => run.hand[i])
  const hand = scoreHand(cards)
  const target = chipTargets[run.round]
  const clear = hand.score >= target
  run.records.push({ ...hand, target, cards, clear })
  run.total += hand.score
  run.done = !clear || run.round === chipTargets.length - 1
  if (run.done) {
    const best = score(run.total)
    const reward = clear ? 150 + (run.total >= 5000 ? 50 : 0) : 0
    award(reward)
    return state.write(null, { ...pokerView(run), reward, best })
  }
  run.round++
  run.discards = 3
  run.deck = pokerDeck(data, random)
  run.hand = run.deck.splice(0, 8)
  return state.write(run, pokerView(run))
}

export function handleMarket(ctx) {
  const { pass, game, day, check } = ctx
  pass.market ??= {}
  if (pass.market.daily?.day !== day)
    pass.market.daily = { day, opened: 0 }
  if (game === 'futures') return futures(ctx)
  if (game === 'arbitrage') return portfolio(ctx)
  if (game === 'gacha') return gacha(ctx)
  if (game === 'fandom') return fandom(ctx)
  const state = gameState(ctx)
  if (game === 'toto') return toto(ctx, state)
  if (game === 'auction') return auction(ctx, state)
  if (game === 'battle') return battle(ctx, state)
  if (game === 'poker') return poker(ctx, state)
  check(false, '게임을 찾을 수 없어요.', 404)
}
