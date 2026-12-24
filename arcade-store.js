import { createHash, randomBytes, randomInt } from 'node:crypto'
import { arcadePack } from './arcade-pack.js'
import { handleSolo, setupSolo } from './arcade-puzzles.js'
import { handleMarket, setupMarket, settleMarket } from './arcade-market.js'
import { handleParty, partyHistory, setupParty } from './arcade-party.js'
import { byGame, ranked, parties, stampBonuses } from './public/arcade/games.js'
import { partyCode } from './public/arcade/party.js'
import { kstDay } from './public/arcade/data.js'
import { scoreQuiz, TYPE_MAP } from './diagnosis.js'

const hash = (key) => createHash('sha256').update(key).digest('hex')
const dayMs = 86400000
const token = () => randomBytes(24).toString('base64url')
const validAmount = (n) => Number.isSafeInteger(n) && n >= 0
const requestPattern = /^[a-zA-Z0-9_-]{16,64}$/
const names = ['달토끼', '우주고양이', '혜성', '초신성', '은하수', '탐사선', '소행성', '별똥별']
const playerName = () => names[randomInt(names.length)] + randomInt(1000, 10000)

function initialPass() {
  return {
    version: 1, nc: 500, shards: 0, boosters: 0, name: playerName(),
    code: null, stamps: [], cards: [], recent: [], badges: [], plays: 0,
  }
}

// Save the exact question as well as the entity. A movie can be recommended
// for several different reasons, and the appointment should use the chosen one.
function shortlist({ check, pass, input, data, week }) {
  const { id, q, saved } = input
  check(typeof id === 'string' && typeof q === 'string' && typeof saved === 'boolean', '고른 항목과 질문을 다시 확인해 주세요.')
  const list = (pass.shortlist || []).filter((item) => item.id !== id || item.q !== q)
  if (saved) {
    const item = data.byId.get(id)
    check(item && item.signals.some((s) => s.q === q), '이 질문에 대한 이번 주 AI 답변에서 찾지 못했어요.', 404)
    check(list.length < 24, '24개까지 저장할 수 있어요. 목록에서 하나를 뺀 뒤 다시 저장해 주세요.', 409)
    list.unshift({ id, raw: item.raw, topic: item.topic, name: item.name, q, label: data.bySlug.get(q).label, week })
  }
  pass.shortlist = list
  return { saved }
}

function stamp(pass, game, nc, day) {
  const first = !pass.stamps.includes(game)
  let bonus = 0, badge
  if (first) {
    pass.stamps.push(game)
    if (game === 'quiz') bonus += 120
    const milestone = stampBonuses.find(([n]) => n === pass.stamps.length)
    if (milestone) {
      badge = milestone[1]
      pass.badges.push(badge)
      bonus += milestone[2]
      if (milestone[0] === 12) pass.boosters++
    }
  }
  pass.plays++
  pass.nc += nc + bonus
  pass.recent = [game, ...pass.recent.filter((slug) => slug !== game)].slice(0, 6)
  if (pass.today?.day !== day) pass.today = { day, games: [] }
  if (!pass.today.games.includes(game)) pass.today.games.push(game)
  return { game, first, nc, bonus, badge }
}

export function openArcade(db, check) {
  db.prepare('CREATE TABLE IF NOT EXISTS arcade_players(player TEXT PRIMARY KEY, body TEXT NOT NULL)').run()
  db.prepare(`CREATE TABLE IF NOT EXISTS arcade_scores(
    week TEXT, game TEXT, player TEXT, name TEXT, score INTEGER NOT NULL, updated INTEGER NOT NULL,
    PRIMARY KEY(week,game,player))`).run()
  db.prepare('CREATE INDEX IF NOT EXISTS high_scores ON arcade_scores(week,game,score DESC,updated)').run()
  db.prepare(`CREATE TABLE IF NOT EXISTS arcade_operations(
    player TEXT NOT NULL, id TEXT NOT NULL, fingerprint TEXT NOT NULL, response TEXT NOT NULL,
    expires INTEGER NOT NULL, PRIMARY KEY(player,id))`).run()
  db.prepare('CREATE INDEX IF NOT EXISTS operation_expiry ON arcade_operations(expires)').run()
  setupSolo(db)
  setupMarket(db)
  setupParty(db)
  const withRooms = partyHistory(db)

  const read = db.prepare('SELECT body FROM arcade_players WHERE player=?')
  const update = db.prepare('UPDATE arcade_players SET body=? WHERE player=?')
  const replay = db.prepare('SELECT fingerprint,response FROM arcade_operations WHERE player=? AND id=?')
  const record = db.prepare('INSERT INTO arcade_operations VALUES(?,?,?,?,?)')
  const best = db.prepare(`INSERT INTO arcade_scores VALUES(?,?,?,?,?,?)
    ON CONFLICT(week,game,player) DO UPDATE SET score=excluded.score,updated=excluded.updated,name=excluded.name
    WHERE excluded.score > arcade_scores.score`)
  const list = db.prepare(`SELECT name,score,player FROM arcade_scores WHERE week=? AND game=?
    ORDER BY score DESC,updated ASC,player LIMIT 10`)

  function atomic(fn) {
    db.prepare('BEGIN IMMEDIATE').run()
    try {
      const result = fn()
      db.prepare('COMMIT').run()
      return result
    } catch (error) {
      db.prepare('ROLLBACK').run()
      throw error
    }
  }
  function getPass(player) {
    const row = read.get(player)
    if (!row) return null
    const pass = JSON.parse(row.body)
    const type = pass.code && TYPE_MAP.get(pass.code.slug)
    if (type && type.code === pass.code.number) pass.code.name = type.name
    return pass
  }
  function savePass(player, pass) {
    check(validAmount(pass.nc) && validAmount(pass.shards) && validAmount(pass.boosters), '포인트 정산이 올바르지 않아요.')
    pass.version++
    check(update.run(JSON.stringify(pass), player).changes === 1, '게임 기록을 찾을 수 없어요.', 401)
  }
  function authenticate(key) {
    check(typeof key === 'string' && /^[\w-]{32}$/.test(key), '게임 기록을 불러오려면 페이지를 새로 열어 주세요.', 401)
    const player = hash(key)
    const pass = getPass(player)
    check(pass, '이 브라우저에 저장된 게임 기록을 찾을 수 없어요.', 401)
    return { player, pass }
  }
  function issue() {
    const key = token()
    const pass = initialPass()
    db.prepare('INSERT INTO arcade_players VALUES(?,?)').run(hash(key), JSON.stringify(pass))
    return { key, pass }
  }
  function board(week, game, key) {
    check(ranked.includes(game), '순위표가 없는 게임이에요.', 404)
    const player = key && hash(key)
    return list.all(week, game).map((row) => ({ name: row.name, score: row.score, me: player === row.player }))
  }

  function play(key, input, catalog, archive, rooms) {
    const { action, game, requestId } = input
    const item = byGame.get(game)
    const poll = (parties.includes(game) || game === 'fingerprint') && action === 'poll'
    const week = catalog.movie.week
    check((item || game === 'pass') && typeof action === 'string', '게임과 동작을 확인해 주세요.')
    check(parties.includes(game) || !input.week || week === input.week,
      '이번 주 AI 추천이 바뀌었어요. 페이지를 다시 열고 게임을 시작해 주세요.', 409, 'week_changed')
    check(poll || (typeof requestId === 'string' && requestPattern.test(requestId)), '요청 번호를 확인해 주세요.')
    const now = Date.now()
    const day = kstDay(now)
    const data = arcadePack(catalog).data
    return atomic(() => {
      const { player, pass } = authenticate(key)
      const fingerprint = poll ? null : hash(JSON.stringify(input))
      const prior = !poll && replay.get(player, requestId)
      if (prior) {
        check(prior.fingerprint === fingerprint, '이미 다른 동작에 사용한 요청 번호예요.', 409)
        return { ...JSON.parse(prior.response), pass: withRooms(player, pass, now), replayed: true }
      }
      let award
      const ctx = {
        db, player, pass, catalog, data, rooms, archive, getPass, savePass,
        week, now, day, game, action, input, check,
        spend(amount) {
          check(validAmount(amount) && amount <= pass.nc, 'NC가 부족해요. 무료 게임으로 더 모아 보세요.', 409)
          pass.nc -= amount
        },
        award(nc) {
          check(!award && item && validAmount(nc), '보상을 확인할 수 없어요.')
          award = stamp(pass, game, nc, day)
          return award
        },
        score(n) {
          check(ranked.includes(game) && validAmount(n), '올릴 수 없는 점수예요.')
          return best.run(week, game, player, pass.name, n, now).changes === 1
        },
      }
      let result
      if (game === 'pass') {
        if (action === 'shortlist') result = shortlist(ctx)
        else if (action === 'rescue') {
          check(pass.nc < 50 && pass.rescueDay !== day, '50 NC 미만일 때 하루 한 번만 받을 수 있어요.', 409)
          pass.nc += 300
          pass.rescueDay = day
          result = { rescued: 300 }
        } else {
          check(action === 'name' && typeof input.name === 'string', '닉네임을 확인해 주세요.')
          const name = input.name.trim().normalize('NFC')
          check(/^[\p{L}\p{N}_ -]{1,12}$/u.test(name) && name.length <= 12, '한글, 영문, 숫자 등 1~12자로 입력해 주세요.')
          pass.name = name
          db.prepare('UPDATE arcade_scores SET name=? WHERE player=? AND week=?').run(name, player, week)
          result = {}
        }
      } else if (game === 'quiz') {
        check(action === 'score', '취향 테스트를 다시 시작해 주세요.')
        const scored = scoreQuiz(catalog, input.choices)
        check(scored, '질문 12개에 모두 답해 주세요.')
        const stats = rooms.recordDiagnosis(week, scored.type.slug)
        pass.code = { number: scored.code, slug: scored.type.slug, mask: scored.mask, week,
          name: scored.type.name, deviation: scored.deviation }
        ctx.award(80)
        result = { ...scored, stats, reactions: rooms.getReactions(week, scored.prescriptions) }
      } else if (game === 'escape') {
        check(action === 'create' && typeof input.room === 'string', '개설한 모임을 확인해 주세요.')
        const room = rooms.find(input.room)
        check(room.members[0]?.key === input.owner, '약속을 만든 브라우저에서만 보상을 받을 수 있어요.', 403)
        if (!pass.stamps.includes(game)) ctx.award(50)
        result = { created: true }
      } else if (item.id <= 12) result = handleSolo(ctx)
      else if (item.id <= 20) result = handleMarket(ctx)
      else result = handleParty(ctx)

      if (!poll || award) savePass(player, pass)
      const response = { ...result, award }
      if (!poll) record.run(player, requestId, fingerprint, JSON.stringify(response), now + dayMs)
      return result?.unchanged && !award ? result : { ...response, pass: withRooms(player, pass, now) }
    })
  }
  function settle(catalog, archive) {
    const data = arcadePack(catalog).data
    atomic(() => settleMarket({
      db, check, catalog, archive, data, week: data.week, now: Date.now(), getPass, savePass,
    }))
  }
  function clean(now) {
    db.prepare('DELETE FROM party_rooms WHERE expires<=?').run(now)
    db.prepare('DELETE FROM solo_runs WHERE expires<=?').run(now)
    db.prepare('DELETE FROM arcade_operations WHERE expires<=?').run(now)
    db.prepare('DELETE FROM arcade_scores WHERE updated<?').run(now - 28 * dayMs)
  }
  // A pasted game code opens a preview. Resolving it does not join the room.
  function invite(key, code, invitationType) {
    authenticate(key)
    check(typeof code === 'string' && partyCode.test(code), '초대 코드는 영문과 숫자 아홉 자리예요.', 400)
    const now = Date.now()
    const row = db.prepare('SELECT body FROM party_rooms WHERE code=? AND expires>?').get(code, now)
    const room = row && JSON.parse(row.body)
    if (!room && invitationType) {
      const type = invitationType(code, now)
      if (type) return { type }
    }
    check(room && !room.practice && parties.includes(room.game), '초대를 찾지 못했어요. 코드와 유효 기간을 확인해 주세요.', 404)
    return { game: room.game }
  }
  function react(key, week, topic, slug, vote, rooms) {
    return atomic(() => {
      const { player, pass } = authenticate(key)
      if (pass.votes?.week !== week) pass.votes = { week, items: {} }
      const id = topic + ':' + slug
      const selected = pass.votes.items[id]
      if (selected) return { ...rooms.getReactions(week, [{ topic, slug }])[id], selected }
      const counts = rooms.reactItem(week, topic, slug, vote)
      pass.votes.items[id] = vote
      savePass(player, pass)
      return { ...counts, selected: vote }
    })
  }
  function readPass(key) {
    const { player, pass } = authenticate(key)
    return withRooms(player, pass)
  }
  return { issue, play, board, settle, clean, invite, react, read: readPass }
}
