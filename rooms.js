import { randomBytes, randomInt } from 'node:crypto'
import { DatabaseSync } from 'node:sqlite'
import { validatePick, rank } from './match.js'

export const codePattern = /^[23456789ABCDEFGHJKMNPQRSTUVWXYZ]{9}$/
export function check(ok, message, status = 400) {
  if (!ok) throw Object.assign(new Error(message), { status })
}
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

export function openRooms(path) {
  const db = new DatabaseSync(path)
  db.prepare('PRAGMA journal_mode = WAL').get()
  db.prepare('PRAGMA busy_timeout = 3000').get()
  db.prepare(
    'CREATE TABLE IF NOT EXISTS rooms(code TEXT PRIMARY KEY, expires INTEGER, body TEXT NOT NULL)'
  ).run()
  db.prepare('CREATE INDEX IF NOT EXISTS expiry ON rooms(expires)').run()
  // The creator can retry after a lost response without leaving a second room.
  db.prepare("CREATE INDEX IF NOT EXISTS creation ON rooms(json_extract(body, '$.requestId'))").run()
  const pending = db.prepare(
    "SELECT body FROM rooms WHERE json_extract(body, '$.requestId')=? AND expires>?"
  )
  const read = db.prepare('SELECT body FROM rooms WHERE code=? AND expires>?')
  const write = db.prepare('INSERT OR REPLACE INTO rooms VALUES(?,?,?)')
  const clean = db.prepare('DELETE FROM rooms WHERE expires<=?')
  const save = (room) => write.run(room.code, room.expires, JSON.stringify(room))
  function find(id) {
    const row = read.get(id, Date.now())
    check(row, '모임이 없거나 만료됐어요. 초대 코드를 확인해 주세요.', 404)
    return JSON.parse(row.body)
  }
  function create(t, size, pick, options = {}) {
    check(t && Number.isInteger(size) && size >= 2 && size <= 6, '인원은 2~6명으로 골라 주세요.')
    const idempotency = requestId(options.requestId)
    const title = roomTitle(options.title)
    const ballot = pickFor(t, pick)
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
      topic: t.key,
      size,
      version: 1,
      week: t.week,
      expires: Date.now() + 7 * 86400000,
      members: [{ key, pick: ballot, vote: null, exclude: [] }],
      final: null,
    }
    save(room)
    return { key, code: id, expires: room.expires }
  }
  function result(r, t, limit = 5, target, viewer) {
    // Names only personalize explanations. Do not let someone else's proposal affect
    // which examples appear as undersized games or proposed answers in my view.
    return rank(
      t,
      r.members.map((m) => (m === viewer ? m.pick : { q: m.pick.q })),
      r.members.flatMap((m) => m.exclude),
      { limit, include: [target, ...r.members.map((m) => m.vote)].filter(Boolean) }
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
      week: r.week,
    }
    if (!me) return base
    if (version === String(r.version)) return { unchanged: true }
    const common = {
      ...base,
      pick: { ...me.pick, name: t.people.get(me.pick.id)?.name },
      owner: me === r.members[0],
      vote: me.vote,
      removed: me.exclude.length,
      removedItems: me.exclude.map((id) => ({ id, name: t.people.get(id)?.name || '이전 후보' })),
      ballotVersion: r.ballotVersion ?? r.version,
    }
    if (!full(r)) return common
    const qs = [...new Set(r.members.map((m) => m.pick.q))].sort()
    const tally = {}
    for (const { vote } of r.members) if (vote) tally[vote] = (tally[vote] || 0) + 1
    const matches = r.final
      ? { count: r.final.count, top: [r.final.choice], options: [], tooSmall: [], unknown: 0 }
      : result(r, t, limit, undefined, me)
    matches.top = matches.top.map((c) => ({ ...c, proposed: c.id === me.pick.id }))
    // A comparison may quote a participant's proposal. Only return their own.
    if (matches.comparisons) matches.comparisons = matches.comparisons.filter((c) => c.id === me.pick.id)
    if (matches.changes) matches.changes = matches.changes.filter((c) => c.from === me.pick.q)
    return { ...common, qs, tally, matches, final: !!r.final, schedule: r.schedule || null }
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
      const member = { key: token(), requestId: id, pick: pickFor(t, input.pick), vote: null, exclude: [] }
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
      const schedule = meetingTime(input.schedule, r.version + 1)
      r.schedule = schedule ? { ...schedule, uid: r.schedule?.uid || token() } : null
      r.version++
      save(r)
      return snapshot()
    }
    check(!r.final, '이미 모두 동의한 모임이에요.', 409)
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
      for (const p of r.members) p.vote = null
    } else {
      check(full(r), '아직 모두 참여하지 않았어요.')
      check(typeof input.id === 'string', '후보를 골라 주세요.')
      const rows = result(r, t, 5, input.id)
      const candidate = rows.top.find((c) => c.id === input.id)
      check(candidate, '현재 보이는 후보 중에서 다시 골라 주세요.', 409)
      if (action === 'vote') {
        r.ballotVersion ??= r.version
        m.vote = m.vote === candidate.id ? null : candidate.id
        m.lastVote = r.version + 1
        if (r.members.every((p) => p.vote === candidate.id))
          r.final = { choice: candidate, count: rows.count }
      } else if (action === 'exclude') {
        check(m.exclude.length < 40, '제외한 후보를 복원한 후 다시 시도해 주세요.')
        m.exclude.push(candidate.id)
        const remaining = new Set(result(r, t).top.map((c) => c.id))
        for (const p of r.members) if (!remaining.has(p.vote)) p.vote = null
      } else check(false, '지원하지 않는 요청이에요.')
    }
    r.version++
    if (action !== 'vote') r.ballotVersion = r.version
    save(r)
    return action === 'leave' ? { left: true } : snapshot()
  }
  const activeWeeks = () =>
    db
      .prepare("SELECT DISTINCT json_extract(body, '$.week') AS week FROM rooms WHERE expires>?")
      .all(Date.now())
      .map((r) => r.week)
  return {
    create,
    find,
    view,
    act,
    activeWeeks,
    clean: () => clean.run(Date.now()),
    close: () => db.close(),
  }
}
