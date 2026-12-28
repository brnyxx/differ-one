import { openArcade } from './arcade-store.js'
import { openDuo } from './duo-store.js'
import { openFilmQuiz } from './film-quiz-store.js'
import { openTickets } from './ticket-store.js'
import { createHmac, randomBytes, randomInt, timingSafeEqual } from 'node:crypto'
import { DatabaseSync } from 'node:sqlite'
import { validatePick, rank, measuredPair } from './match.js'
import { matchOrder, orderId, strongestMiss } from './public/bill.js'

export const codePattern = /^[23456789ABCDEFGHJKMNPQRSTUVWXYZ]{9}$/
// UI recovery must survive changes to the Korean message. Only explicit public
// reasons cross the HTTP boundary, never a database or operating system code.
export function check(ok, message, status = 400, reason) {
  if (!ok) throw Object.assign(new Error(message), { status, publicReason: reason })
}
const day = 86400000
const alphabet = '23456789ABCDEFGHJKMNPQRSTUVWXYZ'
const token = () => randomBytes(24).toString('base64url')
const code = () => Array.from({ length: 9 }, () => alphabet[randomInt(alphabet.length)]).join('')

export function pickFor(t, p) {
  check(validatePick(t, p), '제안과 선택 이유가 맞지 않아요. 다시 골라 주세요.')
  return { q: p.q, id: p.id || null }
}

export function pageSize(value = 5) {
  check(Number.isSafeInteger(value) && value >= 5 && value <= 5000, '후보 개수를 확인해 주세요.')
  return value
}
function requestId(id) {
  if (id === undefined) return undefined
  check(typeof id === 'string' && /^[\w-]{32}$/.test(id), '요청을 다시 시작해 주세요.')
  return id
}
function roomTitle(value = '') {
  check(typeof value === 'string', '모임 이름을 확인해 주세요.')
  const title = value.normalize('NFC').trim().replace(/\s+/gu, ' ')
  check(
    title.length <= 30 && !/[\p{Cc}\u202a-\u202e\u2066-\u2069]/u.test(title),
    '모임 이름은 30자 이내로 적어 주세요.'
  )
  return title
}
function meetingTime(value, version) {
  if (value === null) return null
  const { start, minutes } = value || {}
  const now = Date.now()
  check(
    Number.isSafeInteger(start) && start % 60000 === 0 && start > now && start <= now + 366 * 86400000,
    '오늘부터 1년 안의 다가올 시간을 선택해 주세요.'
  )
  check([30, 60, 90, 120, 180, 240, 480].includes(minutes), '예상 시간을 확인해 주세요.')
  return { start, minutes, version }
}

function proposedPair(t, size, proposal) {
  const qs = proposal?.qs
  check(
    Array.isArray(qs) &&
      qs.length >= 2 &&
      qs.length <= (proposal.resized === true ? 6 : size) &&
      new Set(qs).size === qs.length &&
      qs.every((q) => validatePick(t, { q })),
    '두 약속의 조건을 다시 골라 주세요.'
  )
  const pair = measuredPair(t, qs, size, proposal.slugs)
  check(pair, '이 인원과 조건으로 두 약속을 다시 골라 주세요.')
  return { qs, pair }
}
function pairSchedule(value, previous, version) {
  if (value === null) return null
  // Holding the first meeting must not lock the date of the second.
  const keep = previous && previous.start <= Date.now()
  if (keep) {
    check(previous.start === value?.start, '지난 약속의 시작 시간은 그대로 두세요.')
    check(value.minutes === previous.minutes, '지난 약속의 소요 시간은 그대로 두세요.')
  }
  const first = keep
    ? { start: previous.start, minutes: previous.minutes, version }
    : meetingTime(value, version)
  const second = meetingTime({ start: value.nextStart, minutes: first.minutes }, version)
  check(second.start >= first.start + first.minutes * 60000, '첫 약속이 끝난 뒤로 다음 시간을 골라 주세요.')
  return { ...first, nextStart: second.start }
}

// A shared receipt confirms a fixed order and time without exposing the room,
// personal picks, invitations or voting tokens. Progress is local to the reader.
function receiptData({ topic, week, size, qs, slugs, schedule }) {
  return JSON.stringify([
    'pair-v1',
    topic,
    week,
    size,
    qs,
    slugs,
    schedule ? [schedule.start, schedule.nextStart, schedule.minutes] : null,
  ])
}
function clearVotes(r) {
  for (const p of r.members) {
    p.vote = null
    delete p.pair
  }
}
export function openRooms(path) {
  const db = new DatabaseSync(path)
  db.prepare('PRAGMA journal_mode = WAL').get()
  db.prepare('PRAGMA busy_timeout = 3000').get()
  db.prepare(
    'CREATE TABLE IF NOT EXISTS rooms(code TEXT PRIMARY KEY, expires INTEGER, body TEXT NOT NULL)'
  ).run()
  db.prepare(
    'CREATE TABLE IF NOT EXISTS diagnosis_stats(week TEXT NOT NULL, type_slug TEXT NOT NULL, total INTEGER NOT NULL DEFAULT 0, PRIMARY KEY(week, type_slug))'
  ).run()
  db.prepare(
    'CREATE TABLE IF NOT EXISTS item_reactions(week TEXT NOT NULL, topic TEXT NOT NULL, slug TEXT NOT NULL, keep_count INTEGER NOT NULL DEFAULT 0, pass_count INTEGER NOT NULL DEFAULT 0, PRIMARY KEY(week, topic, slug))'
  ).run()
  db.prepare(
    'CREATE TABLE IF NOT EXISTS crews(code TEXT PRIMARY KEY, expires INTEGER NOT NULL, body TEXT NOT NULL)'
  ).run()
  db.prepare('CREATE INDEX IF NOT EXISTS crew_expiry ON crews(expires)').run()
  db.prepare('CREATE TABLE IF NOT EXISTS settings(name TEXT PRIMARY KEY, value BLOB NOT NULL)').run()
  db.prepare("INSERT OR IGNORE INTO settings VALUES('receipt',?)").run(randomBytes(32))
  const secret = db.prepare("SELECT value FROM settings WHERE name='receipt'").get().value
  const sign = (data) => createHmac('sha256', secret).update(receiptData(data)).digest()
  const verifyReceipt = (value, data) => {
    if (typeof value !== 'string' || !/^[A-Za-z0-9_-]{43}$/.test(value)) return false
    const expected = sign(data).toString('base64url')
    return timingSafeEqual(Buffer.from(expected), Buffer.from(value))
  }
  db.prepare('CREATE INDEX IF NOT EXISTS expiry ON rooms(expires)').run()
  // The creator can retry after a lost response without leaving a second room.
  db.prepare("CREATE INDEX IF NOT EXISTS creation ON rooms(json_extract(body, '$.requestId'))").run()
  const pending = db.prepare(
    "SELECT body FROM rooms WHERE json_extract(body, '$.requestId')=? AND expires>?"
  )
  const read = db.prepare('SELECT body FROM rooms WHERE code=? AND expires>?')
  const write = db.prepare('INSERT OR REPLACE INTO rooms VALUES(?,?,?)')
  const clean = db.prepare('DELETE FROM rooms WHERE expires<=?')
  const cleanCrews = db.prepare('DELETE FROM crews WHERE expires<=?')
  const bumpStat = db.prepare(
    'INSERT INTO diagnosis_stats(week, type_slug, total) VALUES(?,?,1) ON CONFLICT(week, type_slug) DO UPDATE SET total = total + 1'
  )
  const readStats = db.prepare('SELECT type_slug, total FROM diagnosis_stats WHERE week=?')
  const bumpKeep = db.prepare(
    'INSERT INTO item_reactions(week, topic, slug, keep_count, pass_count) VALUES(?,?,?,1,0) ON CONFLICT(week, topic, slug) DO UPDATE SET keep_count = keep_count + 1'
  )
  const bumpPass = db.prepare(
    'INSERT INTO item_reactions(week, topic, slug, keep_count, pass_count) VALUES(?,?,?,0,1) ON CONFLICT(week, topic, slug) DO UPDATE SET pass_count = pass_count + 1'
  )
  const readReaction = db.prepare(
    'SELECT keep_count AS keep, pass_count AS pass FROM item_reactions WHERE week=? AND topic=? AND slug=?'
  )
  const readCrew = db.prepare('SELECT body FROM crews WHERE code=? AND expires>?')
  const arcade = openArcade(db, check)
  const duo = openDuo(db, { check, code, codePattern, token, requestId, meetingTime, day })
  const filmQuiz = openFilmQuiz(db, { check, token, requestId, day })
  const tickets = openTickets(db, { check, day })
  const findInvite = db.prepare(`SELECT 'appointment' AS type FROM rooms WHERE code=? AND expires>?
    UNION ALL SELECT 'crew' FROM crews WHERE code=? AND expires>?
    UNION ALL SELECT 'duo' FROM duo_invites WHERE code=? AND expires>? LIMIT 1`)
  function invitationType(code, now) {
    return findInvite.get(code, now, code, now, code, now)?.type
  }
  const writeCrew = db.prepare('INSERT OR REPLACE INTO crews VALUES(?,?,?)')
  const save = (room) => write.run(room.code, room.expires, JSON.stringify(room))

  function nicknameFor(value) {
    const cleanName = String(value ?? '').normalize('NFC').trim().replace(/\s+/gu, ' ')
    check(
      cleanName.length >= 1 && cleanName.length <= 12 && !/[\p{Cc}\u202a-\u202e\u2066-\u2069]/u.test(cleanName),
      '닉네임은 1~12자로 적어 주세요.'
    )
    return cleanName
  }
  function diagnosisSummary(week) {
    const rows = readStats.all(week)
    const byType = {}
    let total = 0
    for (const r of rows) {
      byType[r.type_slug] = r.total
      total += r.total
    }
    return { week, total, byType }
  }
  function recordDiagnosis(week, typeSlug) {
    bumpStat.run(week, typeSlug)
    return diagnosisSummary(week)
  }
  function reactItem(week, topic, slug, vote) {
    check(vote === 'keep' || vote === 'pass', '반응을 확인해 주세요.')
    if (vote === 'keep') bumpKeep.run(week, topic, slug)
    else bumpPass.run(week, topic, slug)
    return readReaction.get(week, topic, slug) || { keep: 0, pass: 0 }
  }
  function getReactions(week, list = []) {
    const out = {}
    for (const item of list) {
      if (!item?.topic || !item?.slug) continue
      const row = readReaction.get(week, item.topic, item.slug)
      out[item.topic + ':' + item.slug] = row ? { keep: row.keep, pass: row.pass } : { keep: 0, pass: 0 }
    }
    return out
  }
  function publicCrew(crew) {
    return {
      code: crew.code,
      week: crew.week,
      title: crew.title,
      expires: crew.expires,
      rooms: crew.rooms || {},
      members: crew.members.map(({ memberKey, ...rest }) => rest),
    }
  }
  function findCrewRaw(id) {
    check(codePattern.test(id), '단톡방 코드를 확인해 주세요.', 404)
    const row = readCrew.get(id, Date.now())
    check(row, '단톡방이 없거나 만료됐어요. 코드를 다시 확인해 주세요.', 404)
    return JSON.parse(row.body)
  }
  function findCrew(id) {
    return publicCrew(findCrewRaw(id))
  }
  function createCrew(week, { title = '', nickname, typeSlug, score, topAi, mask }) {
    const nick = nicknameFor(nickname)
    const label = roomTitle(title) || '우리 단톡방 취향 코드'
    const memberKey = token()
    let id = code()
    while (readCrew.get(id, 0)) id = code()
    const crew = {
      code: id,
      week,
      title: label,
      createdAt: Date.now(),
      expires: Date.now() + 21 * day,
      rooms: {},
      members: [
        {
          id: token().slice(0, 12),
          memberKey,
          nickname: nick,
          typeSlug,
          score,
          topAi: topAi || '',
          mask,
          week,
          joinedAt: Date.now(),
        },
      ],
    }
    writeCrew.run(id, crew.expires, JSON.stringify(crew))
    return { code: id, memberKey, expires: crew.expires, crew: publicCrew(crew) }
  }
  function joinCrew(id, { nickname, typeSlug, score, topAi, mask, week }, memberKey) {
    const crew = findCrewRaw(id)
    const nick = nicknameFor(nickname)
    const existing = memberKey && crew.members.find((m) => m.memberKey === memberKey)
    if (existing) {
      existing.nickname = nick
      existing.typeSlug = typeSlug
      existing.score = score
      existing.topAi = topAi || ''
      existing.mask = mask
      existing.week = week || crew.week
      existing.joinedAt = Date.now()
      writeCrew.run(crew.code, crew.expires, JSON.stringify(crew))
      return { code: crew.code, memberKey: existing.memberKey, expires: crew.expires, crew: publicCrew(crew) }
    }
    check(crew.members.length < 12, '단톡방 취향 보드는 최대 12명까지 참여할 수 있어요.', 409)
    const nextKey = token()
    crew.members.push({
      id: token().slice(0, 12),
      memberKey: nextKey,
      nickname: nick,
      typeSlug,
      score,
      topAi: topAi || '',
      mask,
      week: week || crew.week,
      joinedAt: Date.now(),
    })
    writeCrew.run(crew.code, crew.expires, JSON.stringify(crew))
    return { code: crew.code, memberKey: nextKey, expires: crew.expires, crew: publicCrew(crew) }
  }
  function linkCrewRoom(id, topicKey, roomCode) {
    const crew = findCrewRaw(id)
    crew.rooms = crew.rooms || {}
    crew.rooms[topicKey] = roomCode
    writeCrew.run(crew.code, crew.expires, JSON.stringify(crew))
    return publicCrew(crew)
  }
  function find(id) {
    const row = read.get(id, Date.now())
    check(row, '모임이 없거나 만료됐어요. 초대 코드를 확인해 주세요.', 404)
    return JSON.parse(row.body)
  }
  function create(t, size, pick, options = {}) {
    check(t && Number.isInteger(size) && size >= 2 && size <= 6, '인원은 2~6명으로 골라 주세요.')
    const idempotency = requestId(options.requestId)
    const title = roomTitle(options.title)
    const proposal = options.proposal === undefined ? null : proposedPair(t, size, options.proposal)
    const ballot = proposal ? null : pickFor(t, pick)
    if (idempotency) {
      const prior = pending.get(idempotency, Date.now())
      if (prior) {
        const r = JSON.parse(prior.body)
        return { key: r.members[0].key, code: r.code, expires: r.expires }
      }
    }
    const key = token()
    let id = code()
    while (read.get(id, 0)) id = code()
    const room = {
      code: id,
      title,
      requestId: idempotency,
      proposal,
      topic: t.key,
      size,
      version: 1,
      week: t.week,
      createdAt: Date.now(),
      expires: Date.now() + 7 * day,
      members: [{ key, pick: ballot, vote: null, exclude: [] }],
      final: null,
    }
    save(room)
    return { key, code: id, expires: room.expires }
  }
  // Only the party engine can create a fixed ballot. The public room API
  // never accepts a list of survivors or another participant's credentials.
  function createSurvivorRoom(t, q, ids) {
    check(Array.isArray(ids) && ids.length >= 2 && ids.length <= 6, '참여 인원을 확인해 주세요.')
    const picks = ids.map((id) => {
      check(t?.people.has(id), '제출한 후보를 찾을 수 없어요.')
      if (t.key === 'game') check(t.people.get(id).game?.max >= ids.length, '함께 플레이할 수 없는 게임이에요.')
      return pickFor(t, { q, id })
    })
    const title = '라이어 생존자 · ' + t.name
    const created = create(t, picks.length, picks[0], { title })
    const room = find(created.code)
    room.survivors = true
    for (const pick of picks.slice(1)) room.members.push({ key: token(), pick, vote: null, exclude: [] })
    save(room)
    return { code: room.code, expires: room.expires, topic: t.key, title, keys: room.members.map((m) => m.key) }
  }
  function result(r, t, limit = 5, target, viewer) {
    if (r.proposal)
      return { count: 0, top: [], plans: [r.proposal.pair], options: [], tooSmall: [], unknown: 0 }
    if (r.survivors) {
      const q = r.members[0].pick.q
      const ids = new Set(r.members.map((m) => m.pick.id))
      const candidates = t.byQuestion.get(q).filter((e) => ids.has(e.id))
      t = { ...t, byQuestion: new Map([[q, candidates]]) }
    }
    // Only pin the viewer's own proposal. Another member's private choice must
    // never change the visible page or the examples shown to this viewer.
    return rank(
      t,
      r.members.map((m) => (m === viewer ? m.pick : { q: m.pick.q })),
      r.members.flatMap((m) => m.exclude),
      { limit, include: [target, viewer?.pick?.id, ...r.members.map((m) => m.vote)].filter(Boolean) }
    )
  }
  const full = (r) => r.members.length === r.size
  function view(r, t, key, version, limit = 5) {
    const me = r.members.find((m) => m.key === key)
    const base = {
      code: r.code,
      title: r.title || '',
      topic: r.topic,
      size: r.size,
      joined: r.members.length,
      expires: r.expires,
      version: r.version,
      member: !!me,
      paired: !!r.proposal,
      ...(r.survivors ? { survivors: true } : {}),
      week: r.week,
    }
    if (!me) return base
    if (version === String(r.version)) return { unchanged: true }
    const common = {
      ...base,
      pick: me.pick ? { ...me.pick, name: t.people.get(me.pick.id)?.name } : null,
      owner: me === r.members[0],
      vote: me.vote,
      removed: me.exclude.length,
      removedItems: me.exclude.map((id) => ({ id, name: t.people.get(id)?.name || '이전 후보' })),
      ballotVersion: r.ballotVersion ?? r.version,
    }
    if (!full(r))
      return r.proposal ? { ...common, qs: r.proposal.qs, invitedPair: r.proposal.pair } : common
    const qs = r.proposal?.qs || [...new Set(r.members.map((m) => m.pick.q))].sort()
    const tally = {}
    for (const { vote } of r.members) if (vote) tally[vote] = (tally[vote] || 0) + 1
    const matches = r.final?.pair
      ? { count: 0, top: [], plans: [r.final.pair] }
      : r.final
        ? { count: r.final.count, top: [r.final.choice], options: [], tooSmall: [], unknown: 0 }
        : result(r, t, limit, undefined, me)
    matches.top = matches.top.map((c) => ({ ...c, proposed: c.id === me.pick.id }))
    // A comparison may quote a participant's proposal. Only return their own.
    if (matches.comparisons) matches.comparisons = matches.comparisons.filter((c) => c.id === me.pick.id)
    if (matches.changes) matches.changes = matches.changes.filter((c) => c.from === me.pick.q)
    const votes = new Map()
    for (const m of r.members) {
      if (!m.pair || !m.vote || votes.has(m.vote)) continue
      const choice = matchOrder(matches.plans || [], m.pair)
      if (choice) votes.set(m.vote, { id: m.vote, ...choice })
    }
    const discovery =
      t.key === 'movie' && qs.length === 3 && (r.final?.pair || r.proposal)
        ? strongestMiss(
            qs,
            rank(
              t,
              qs.map((q) => ({ q }))
            ).plans
          )
        : undefined
    const receipt = r.final?.pair
      ? sign({
          topic: r.topic,
          week: r.week,
          size: r.size,
          qs,
          slugs: r.final.pair.dates.map((d) => d.slug),
          schedule: r.schedule,
        }).toString('base64url')
      : undefined
    return {
      ...common,
      qs,
      tally,
      matches,
      receipt,
      discovery,
      pairVotes: [...votes.values()],
      final: !!r.final,
      finalPair: r.final?.pair || null,
      schedule: r.schedule || null,
    }
  }

  // Votes on an unchanged slate commute. All other changes still need the exact version.
  function act(r, t, key, input) {
    const limit = pageSize(input.limit)
    const snapshot = () => view(r, t, key, undefined, limit)
    const m = r.members.find((v) => v.key === key)
    const { action, version } = input
    if (action === 'join') {
      const id = requestId(input.requestId)
      const existing = m || (id && r.members.find((p) => p.requestId === id))
      if (existing) return { code: r.code, key: existing.key, expires: r.expires }
      check(!full(r), '이미 인원이 다 모였어요.', 409)
      const member = {
        key: token(),
        requestId: id,
        pick: r.proposal ? null : pickFor(t, input.pick),
        vote: null,
        exclude: [],
      }
      r.members.push(member)
      r.ballotVersion = ++r.version
      save(r)
      return { code: r.code, key: member.key, expires: r.expires }
    }
    check(m, '이 브라우저에서 먼저 참여해 주세요.', 403)
    const owner = m === r.members[0]
    const sameBallot =
      action === 'vote' &&
      Number.isSafeInteger(version) &&
      version < r.version &&
      version >= Math.max(r.ballotVersion ?? r.version, m.lastVote || 0) &&
      input.ballotVersion === r.ballotVersion &&
      input.previous === m.vote
    check(
      r.version === version || sameBallot,
      '다른 의견이 도착했어요. 새 결과를 보고 다시 선택해 주세요.',
      409
    )
    if (action === 'close') {
      check(owner, '모임을 만든 사람만 닫을 수 있어요.', 403)
      db.prepare('DELETE FROM rooms WHERE code=?').run(r.code)
      return { closed: true }
    }
    if (action === 'schedule') {
      check(owner, '모임을 만든 사람만 약속 시간을 정할 수 있어요.', 403)
      check(r.final, '모두 동의한 뒤에 약속 시간을 정할 수 있어요.', 409)
      const schedule = r.final.pair
        ? pairSchedule(input.schedule, r.schedule, r.version + 1)
        : meetingTime(input.schedule, r.version + 1)
      if (r.final.holdUntil) {
        const until = schedule ? schedule.nextStart + schedule.minutes * 60000 + day : 0
        r.expires = Math.max(r.final.holdUntil, until, Date.now() + day)
      }
      r.schedule = schedule ? { ...schedule, uid: r.schedule?.uid || token() } : null
      r.version++
      save(r)
      return snapshot()
    }
    check(!r.final, '이미 모두 동의한 모임이에요.', 409)
    if (r.survivors)
      check(['vote', 'exclude', 'restore'].includes(action), '라이어에서 정한 인원과 후보는 고정돼요.')
    if (r.proposal)
      check(['leave', 'vote', 'resize'].includes(action), '제안한 두 약속은 모임에서 변경할 수 없어요.')
    if (['pick', 'leave', 'resize', 'restore'].includes(action)) {
      if (action === 'pick') {
        const next = pickFor(t, input.pick)
        if (next.q === m.pick.q && next.id === m.pick.id) return snapshot()
        m.pick = next
      }
      if (action === 'resize') {
        check(owner, '모임을 만든 사람만 인원을 바꿀 수 있어요.', 403)
        const min = Math.max(2, r.members.length)
        check(
          Number.isInteger(input.size) && input.size >= min && input.size <= 6,
          '이미 참여한 사람을 포함해 2~6명으로 정해 주세요.'
        )
        if (input.size === r.size) return snapshot()
        if (r.proposal) {
          const pair = measuredPair(
            t,
            r.proposal.qs,
            input.size,
            r.proposal.pair.dates.map((d) => d.slug)
          )
          check(pair, '두 약속 모두 함께할 수 있는 인원을 골라 주세요.')
          r.proposal.pair = pair
        }
        r.size = input.size
      }
      if (action === 'restore') {
        if (!m.exclude.length) return snapshot()
        if (input.id !== undefined) {
          check(m.exclude.includes(input.id), '내가 제외한 후보 중에서 선택해 주세요.')
          m.exclude = m.exclude.filter((id) => id !== input.id)
        } else m.exclude = []
      }
      if (action === 'leave') {
        check(!owner, '모임을 만든 사람은 모임을 종료해 주세요.')
        r.members = r.members.filter((v) => v !== m)
      }
      clearVotes(r)
    } else {
      check(full(r), '아직 모두 참여하지 않았어요.')
      const pairVote = action === 'vote' && input.slugs !== undefined
      check(pairVote || typeof input.id === 'string', '후보를 골라 주세요.')
      const rows = result(r, t, 5, input.id)
      const pair = pairVote && matchOrder(rows.plans, input.slugs)
      const candidate = pairVote
        ? pair && { id: orderId(input.slugs) }
        : rows.top.find((c) => c.id === input.id)
      check(candidate, '현재 보이는 후보 중에서 다시 골라 주세요.', 409)
      if (action === 'vote') {
        r.ballotVersion ??= r.version
        m.vote = m.vote === candidate.id ? null : candidate.id
        m.lastVote = r.version + 1
        if (m.vote && pair) m.pair = input.slugs.slice()
        else delete m.pair
        if (r.members.every((p) => p.vote === candidate.id)) {
          r.final = pair ? { pair } : { choice: candidate, count: rows.count }
          if (pair && r.createdAt) {
            // Only rooms created under the new retention notice can be extended.
            r.expires = Date.now() + 21 * day
            r.final.holdUntil = r.expires
          }
        }
      } else if (action === 'exclude') {
        check(m.exclude.length < 40, '제외한 후보를 복원한 후 다시 시도해 주세요.')
        m.exclude.push(candidate.id)
        const updated = result(r, t)
        const remaining = new Set(updated.top.map((c) => c.id))
        for (const p of r.members) {
          if (p.pair ? matchOrder(updated.plans, p.pair) : remaining.has(p.vote)) continue
          p.vote = null
          delete p.pair
        }
      } else check(false, '지원하지 않는 요청이에요.')
    }
    r.version++
    if (action !== 'vote') r.ballotVersion = r.version
    save(r)
    return action === 'leave' ? { left: true } : snapshot()
  }
  const activeWeeks = () =>
    db
      .prepare(`SELECT json_extract(body, '$.week') AS week FROM rooms WHERE expires>?
        UNION SELECT week FROM party_rooms WHERE expires>?`)
      .all(Date.now(), Date.now())
      .map((r) => r.week)
  return {
    create,
    createSurvivorRoom,
    arcade,
    duo,
    filmQuiz,
    tickets,
    find,
    view,
    act,
    activeWeeks,
    verifyReceipt,
    recordDiagnosis,
    diagnosisSummary,
    reactItem,
    getReactions,
    createCrew,
    findCrew,
    invitationType,
    joinCrew,
    linkCrewRoom,
    clean: () => {
      const now = Date.now()
      clean.run(now)
      cleanCrews.run(now)
      arcade.clean(now)
      duo.clean(now)
      filmQuiz.clean(now)
      tickets.clean(now)
    },
    close: () => db.close(),
  }
}
