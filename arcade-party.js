import { randomInt } from 'node:crypto'
import { arcadePack } from './arcade-pack.js'
import { rank } from './match.js'
import { obsessed, shuffle } from './public/arcade/data.js'
import { alternatives, pairScores, partyCode, pitchCards, telepathyRounds } from './public/arcade/party.js'

const alphabet = '23456789ABCDEFGHJKMNPQRSTUVWXYZ'
const day = 86400000
const drawCode = () => Array.from({ length: 9 }, () => alphabet[randomInt(alphabet.length)]).join('')
const choose = (rows) => rows[randomInt(rows.length)]
const roomConflict = '친구가 먼저 선택했어요. 새로 열린 화면을 확인해 주세요.'

export function setupParty(db) {
  db.prepare(
    'CREATE TABLE IF NOT EXISTS party_rooms(code TEXT PRIMARY KEY, week TEXT NOT NULL, expires INTEGER NOT NULL, body TEXT NOT NULL)'
  ).run()
  db.prepare('CREATE INDEX IF NOT EXISTS party_expiry ON party_rooms(expires)').run()
}

// Rebuild the list when returning a pass. A friend's move can change whose
// turn it is without changing this player's balance or saved history.
export function partyHistory(db) {
  const read = db.prepare('SELECT body FROM party_rooms WHERE code=? AND expires>?')
  const priority = (entry) => entry.practice ? 3 : { play: 0, wait: 1, result: 2 }[entry.turn]
  return (player, pass, now = Date.now()) => {
    if (!pass.party?.length) return pass
    const party = []
    for (const ref of pass.party) {
      if (ref.expires <= now) continue
      const row = read.get(ref.code, now)
      const room = row && JSON.parse(row.body)
      const me = room?.members.find((m) => m.player === player)
      if (!me || room.game !== ref.game || room.expires !== ref.expires) continue
      const [turn, status] = nextMove(room, me)
      party.push({ code: room.code, game: room.game, expires: room.expires, practice: room.practice, turn, status })
    }
    return { ...pass, party: party.sort((a, b) => priority(a) - priority(b)) }
  }
}

function nextMove(room, me) {
  const owner = room.members[0] === me
  const waiting = ['wait', `친구 입장 대기 · ${room.members.length}/${room.size}명`]
  switch (room.phase) {
    case 'waiting':
      return owner && room.members.length >= 2 ? ['play', '지금 시작 가능'] : waiting
    case 'choose': {
      const round = (room.round + 1) + '/3판 · '
      return me.answers.length <= room.round
        ? ['play', round + '내 차례'] : ['wait', round + '친구 선택 기다리는 중']
    }
    case 'submit':
      if (!me.pick) return ['play', '내 카드 내기']
      if (owner && room.members.filter((m) => m.pick).length >= 2) return ['play', '투표 시작 가능']
      return room.members.length < room.size ? waiting : ['wait', '친구 카드 기다리는 중']
    case 'vote':
      return !me.vote ? ['play', '내 투표 차례'] : ['wait', '친구 투표 기다리는 중']
    case 'offer':
      if (!owner) return ['play', '한 줄로 설득하기']
      return room.members.length < room.size ? waiting : ['wait', '친구의 한 줄 기다리는 중']
    case 'judge':
      return owner ? ['play', '내가 판정할 차례'] : ['wait', '친구 판정 기다리는 중']
    default:
      return ['result', '결과 보기']
  }
}

function line(check, text, limit, label, reason) {
  check(typeof text === 'string', label + '을 확인해 주세요.', 400, reason)
  const result = text.normalize('NFC').trim().replace(/\s+/gu, ' ')
  check(
    result.length >= 1 && result.length <= limit && !/[\p{Cc}\u202a-\u202e\u2066-\u2069]/u.test(result),
    label + '은 1~' + limit + '자로 적어 주세요.', 400, reason
  )
  return result
}
function addMember(ctx, room) {
  const { check, player, input, pass } = ctx
  const name = line(check, input.name || pass.name, 12, '별명', 'party_name')
  check(!room.members.some((m) => m.name === name), '이 방에 같은 별명이 있어요. 다른 별명으로 들어와 주세요.', 400, 'party_name')
  room.members.push({ player, name, answers: [] })
  const history = (pass.party || []).filter((v) => v.expires > ctx.now && v.code !== room.code)
  pass.party = [{ game: room.game, code: room.code, expires: room.expires, practice: room.practice }, ...history].slice(0, 18)
}

function createParty(ctx) {
  const { db, check, input, game, week, now, data, catalog } = ctx
  check(!input.week || week === input.week, '이번 주 AI 추천 목록이 바뀌었어요. 페이지를 다시 열어 주세요.', 409, 'week_changed')
  const practice = game !== 'pitch' && input.practice === true
  const size = game === 'pitch' || practice ? 2 : input.size
  check(Number.isInteger(size) && size >= 2 && size <= 6, '2~6명 중 몇 명이 함께할지 정해 주세요.')
  let code = drawCode()
  const existing = db.prepare('SELECT 1 FROM party_rooms WHERE code=?')
  while (existing.get(code)) code = drawCode()
  const room = {
    code, week, game, size, practice, members: [], phase: 'waiting', version: 1,
    expires: now + (practice ? 1 : 7) * day,
  }
  addMember(ctx, room)
  if (practice) room.members.push({ name: room.members[0].name === '연습 상대' ? '연습 상대 2' : '연습 상대', answers: [] })
  if (game === 'liar') {
    const question = data.bySlug.get(input.q)
    check(question, '질문 하나를 골라 주세요.')
    room.topic = question.topic
    room.q = question.slug
    const rows = data.byQuestion.get(room.q)
    check(rows.length > size, '인원에 비해 카드가 부족해요. 다른 질문을 골라 주세요.')
    if (room.topic === 'game') {
      const people = catalog.game.people
      room.eligible = rows
        .filter((s) => people.get(data.byId.get(s.id).raw)?.game?.max >= size)
        .map((s) => s.id)
      check(room.eligible.length >= size, '이 인원으로 함께할 게임이 부족해요. ‘친구와 함께’로 바꿔 보세요.')
    }
    room.phase = 'submit'
  } else if (game === 'telepathy') {
    room.rounds = telepathyRounds(data, code, size)
    check(room.rounds.length === 3, '이번 주에 세 판을 만들 수 없어요. 다른 게임을 즐겨 주세요.', 409)
    room.round = 0
    room.results = []
    if (practice) room.phase = 'choose'
  } else {
    const { a, b } = input
    const q = data.bySlug.get(a)
    check(q && a !== b && q.topic === data.bySlug.get(b)?.topic, '같은 주제에서 서로 다른 조건 두 개를 골라 주세요.')
    if (!pitchCards(data, a, b).length) {
      const topic = catalog[q.topic]
      const next = rank(topic, [{ q: a }, { q: b }]).changes.find((v) => v.from === b)
      const alt = data.bySlug.get(next?.alternatives[0]?.q) || alternatives(data, a, b)[0]?.q
      check(false, '두 조건에 다 맞는 카드가 없어요.' + (alt ? ' 두 번째 조건을 ‘' + alt.label + '’로 바꿔 보세요.' : ''))
    }
    room.a = a
    room.b = b
    room.topic = q.topic
    room.phase = 'offer'
  }
  return room
}

function openVote(room, data) {
  const used = new Set(room.members.map((m) => m.pick))
  const clone = data.byQuestion.get(room.q).find((s) => !used.has(s.id))
  room.clone = clone.id
  // Don't derive this order from the shared invitation code.
  room.ballot = shuffle([...used, clone.id], () => randomInt(2 ** 32) / 2 ** 32)
  room.phase = 'vote'
}

function revealLiar(room) {
  room.phase = 'done'
  room.result = room.ballot.map((id) => ({
    id,
    clone: id === room.clone,
    owners: room.members.filter((m) => m.pick === id).map((m) => m.name),
    voters: room.members.filter((m) => m.vote === id).map((m) => m.name),
  }))
  for (const m of room.members) m.reward = m.vote === room.clone ? 100 : 0
}

function liar(ctx, room, me, owner) {
  const { action, input, check, data, catalog, rooms } = ctx
  if (action === 'submit') {
    check(room.phase === 'submit' && !me.pick, roomConflict, 409)
    check(data.signal(input.id, room.q), '이 질문에서 AI가 추천한 카드 중 한 장을 골라 주세요.')
    check(!room.eligible || room.eligible.includes(input.id), '함께 플레이할 수 있는 게임을 골라 주세요.')
    me.pick = input.id
    if (room.practice) {
      const pool = room.eligible || data.byQuestion.get(room.q).map((s) => s.id)
      room.members[1].pick = choose(pool.filter((id) => id !== me.pick))
    }
    if (room.members.length === room.size && room.members.every((m) => m.pick)) openVote(room, data)
  } else if (action === 'open') {
    check(owner, '방장만 지금 마감할 수 있어요.', 403)
    check(room.phase === 'submit', roomConflict, 409)
    const ready = room.members.filter((m) => m.pick)
    check(me.pick && ready.length >= 2, '방장을 포함해 두 명 이상 제출해야 해요.')
    room.members = ready
    room.size = ready.length
    openVote(room, data)
  } else if (action === 'vote') {
    check(room.phase === 'vote' && !me.vote, roomConflict, 409)
    check(room.ballot.includes(input.id) && input.id !== me.pick, '내가 낸 카드는 고를 수 없어요. 다른 카드를 골라 주세요.')
    me.vote = input.id
    if (room.practice) {
      const bot = room.members[1]
      bot.vote = choose(room.ballot.filter((id) => id !== bot.pick))
    }
    if (room.members.every((m) => m.vote)) revealLiar(room)
  } else if (action === 'reveal') {
    check(owner, '방장만 투표를 마감할 수 있어요.', 403)
    check(room.phase === 'vote' && me.vote, '먼저 한 표를 던져 주세요.', 409)
    revealLiar(room)
  } else if (action === 'promise') {
    check(!room.practice && room.phase === 'done', '실제 친구들과 투표를 마치면 약속을 열 수 있어요.', 409)
    if (!room.promise) {
      const ids = room.members.map((m) => data.byId.get(m.pick).raw)
      room.promise = rooms.createSurvivorRoom(catalog[room.topic], room.q, ids)
    } else {
      rooms.find(room.promise.code)
    }
  } else check(false, '지금은 카드를 내거나 투표할 수 없어요.')
}

function telepathy(ctx, room, me, owner) {
  const { check, action, input, data } = ctx
  if (action === 'start') {
    check(owner, '방장만 먼저 시작할 수 있어요.', 403)
    check(room.phase === 'waiting' && room.members.length >= 2, '두 명 이상 모이면 시작할 수 있어요.', 409)
    room.size = room.members.length
    room.phase = 'choose'
    return
  }
  check(action === 'choose', '이번 판에 낼 한 장을 골라 주세요.')
  check(room.phase === 'choose' && input.round === room.round && me.answers.length === room.round, roomConflict, 409)
  const { cards } = room.rounds[room.round]
  check(Number.isInteger(input.pos) && cards[input.pos], '열두 장 중에서 골라 주세요.')
  me.answers.push(input.pos)
  if (room.practice) room.members[1].answers.push(randomInt(cards.length))
  if (room.members.some((m) => m.answers.length <= room.round)) return
  room.results.push(room.members.map((m) => ({
    name: m.name, ...cards[m.answers[room.round]],
  })))
  room.round++
  room.pairs = pairScores(room.members, room.rounds.slice(0, room.round), data)
  if (room.round < 3) return
  room.phase = 'done'
  for (const m of room.members) {
    const best = room.pairs.find((p) => p.left === m.name || p.right === m.name)
    m.reward = Math.max(50, Math.min(300, best.score))
  }
}

function pitch(ctx, room, me, owner) {
  const { check, action, input, data } = ctx
  if (action === 'offer') {
    check(!owner, '조건을 고른 사람은 친구가 추천을 보낼 때까지 기다려 주세요.', 403)
    check(room.phase === 'offer', roomConflict, 409)
    for (const q of [room.a, room.b]) {
      check(data.signal(input.id, q), '‘' + data.bySlug.get(q).label + '’ 조건에 맞지 않는 카드예요.')
    }
    room.offer = { id: input.id, text: line(check, input.text, 90, '추천 글') }
    room.phase = 'judge'
  } else if (action === 'judge') {
    check(owner, '조건을 고른 친구만 추천을 받아들일지 정할 수 있어요.', 403)
    check(room.phase === 'judge', roomConflict, 409)
    check(typeof input.accept === 'boolean', '솔깃한지 정해 주세요.')
    const card = pitchCards(data, room.a, room.b).find((s) => s.id === room.offer.id)
    room.accept = input.accept
    room.score = input.accept ? card.score : 0
    room.phase = 'done'
    room.members[0].reward = input.accept ? 0 : 70
    room.members[1].reward = input.accept ? 70 : 0
  } else check(false, '한 줄 설득 대결에서 지금 할 수 있는 일을 확인해 주세요.')
}

// Build responses by allow-list. No room document, player hash, hidden vote,
// current pair choice or appointment key for a different member leaves this module.
function view(room, player) {
  const index = room.members.findIndex((m) => m.player === player)
  const me = room.members[index]
  const state = {
    code: room.code, week: room.week, expires: room.expires, version: room.version,
    phase: room.phase, size: room.size, joined: room.members.length, topic: room.topic,
    q: room.q, a: room.a, b: room.b, member: !!me, owner: index === 0, practice: room.practice,
  }
  if (!me) return state
  state.name = me.name
  state.members = room.members.map((m) => ({
    name: m.name,
    ready: Boolean(
      (room.phase === 'submit' && m.pick) ||
      (room.phase === 'vote' && m.vote) ||
      (room.phase === 'choose' && m.answers.length > room.round)
    ),
  }))
  if (room.phase === 'done') state.reward = room.practice ? 0 : me.reward
  if (room.game === 'liar') {
    state.pick = me.pick
    if (room.phase === 'submit') state.eligible = room.eligible
    if (room.phase === 'vote') state.ballot = room.ballot
    state.vote = me.vote
    if (room.phase === 'done') {
      state.result = room.result
      state.hasPromise = !!room.promise
    }
  } else if (room.game === 'telepathy') {
    state.round = room.round
    state.board = room.phase === 'choose' ? room.rounds[room.round] : null
    state.pos = me.answers[room.round]
    state.results = room.results
    state.pairs = room.pairs
  } else {
    state.offer = room.offer
    state.accept = room.accept
    state.score = room.score
  }
  return state
}

function hearing(ctx) {
  const { check, data, pass, week, now, input, action, award } = ctx
  if (action === 'defend') {
    const pool = data.rows.filter(obsessed)
    check(pool.length, '이번 주에는 혼자 세 번 이상 추천한 AI가 없어요.', 409)
    const { id, q } = choose(pool)
    pass.hearing = { week, id, q, code: drawCode(), ends: now + 30000 }
    return { hearing: pass.hearing, remaining: 30000 }
  }
  const event = pass.hearing
  check(event && event.code === input.code && event.week === week && now <= event.ends + 10 * 60000,
    '이미 판결했거나 시간이 지났어요. 새 사건을 맡아 주세요.', 409)
  check(now >= event.ends, '친구가 30초 동안 설명을 마치면 판정해 주세요.', 409)
  check(typeof input.accept === 'boolean', '판결을 선택해 주세요.')
  delete pass.hearing
  const reward = input.accept ? 70 : 0
  award(reward)
  return { hearing: event, accept: input.accept, reward }
}

export function handleParty(ctx) {
  const { db, input, action, game, check, now, player, award } = ctx
  check(['liar', 'telepathy', 'pitch'].includes(game), '게임을 확인해 주세요.')
  if (game === 'pitch' && ['defend', 'verdict'].includes(action)) return hearing(ctx)
  let room
  let changed = action !== 'poll'
  if (action === 'create') room = createParty(ctx)
  else {
    check(typeof input.code === 'string' && partyCode.test(input.code), '초대 코드를 확인해 주세요.', 404)
    const row = db.prepare('SELECT body FROM party_rooms WHERE code=? AND expires>?').get(input.code, now)
    check(row, '초대가 만료됐거나 방이 없어요. 새 판을 열어 주세요.', 404)
    room = JSON.parse(row.body)
    check(room.game === game, '이 게임의 초대 링크를 확인해 주세요.', 404)
    const me = room.members.find((m) => m.player === player)
    check(!room.practice || me, '연습은 혼자 진행해요. 새 판을 열어 주세요.', 403)
    const previous = { phase: room.phase, round: room.round, promise: !!room.promise }
    if (action === 'join') {
      if (me) return { room: view(room, player) }
      check(['waiting', 'submit', 'offer'].includes(room.phase) && room.members.length < room.size,
        '이 방은 이미 시작했어요. 새 판을 열어 주세요.', 409)
      addMember(ctx, room)
      if (game === 'telepathy' && room.members.length === room.size) room.phase = 'choose'
    } else if (action === 'poll') {
      if (room.version === input.version && (!me || me.claimed || room.phase !== 'done' || room.practice))
        return { unchanged: true }
    } else {
      check(me, '먼저 이 방에 입장해 주세요.', 403)
      const owner = room.members[0] === me
      // Independent sealed responses can arrive concurrently. The phase,
      // round and per-player checks below still reject old or repeated moves.
      const parallel = ['choose', 'submit', 'vote', 'promise'].includes(action)
      check(Number.isSafeInteger(input.version) && input.version >= (room.phaseVersion || 1) &&
        (input.version === room.version || (parallel && input.version < room.version)), roomConflict, 409)
      if (room.week !== ctx.week) {
        const catalog = ctx.archive(room.week)
        check(catalog, '이 방을 만들 때 쓴 AI 추천을 불러오지 못했어요.', 410)
        ctx = { ...ctx, catalog, data: arcadePack(catalog).data, week: room.week }
      }
      if (game === 'liar') liar(ctx, room, me, owner)
      if (game === 'telepathy') telepathy(ctx, room, me, owner)
      if (game === 'pitch') pitch(ctx, room, me, owner)
    }
    if (changed && (action !== 'promise' || !previous.promise)) {
      room.version++
      if (previous.phase !== room.phase || previous.round !== room.round) room.phaseVersion = room.version
    }
  }
  const result = { room: view(room, player) }
  if (room.phase === 'done' && !room.practice) {
    const index = room.members.findIndex((m) => m.player === player)
    const me = room.members[index]
    if (me && !me.claimed) {
      award(me.reward)
      me.claimed = true
      changed = true
    }
    if (action === 'promise') {
      const { keys, ...appointment } = room.promise
      result.appointment = { ...appointment, key: keys[index] }
    }
  }
  if (changed) {
    db.prepare('INSERT OR REPLACE INTO party_rooms(code,week,expires,body) VALUES(?,?,?,?)')
      .run(room.code, room.week, room.expires, JSON.stringify(room))
  }
  return result
}
