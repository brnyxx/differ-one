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

export function openRooms(path) {
  const db = new DatabaseSync(path)
  db.prepare('PRAGMA journal_mode = WAL').get()
  db.prepare('PRAGMA busy_timeout = 3000').get()
  db.prepare(
    'CREATE TABLE IF NOT EXISTS rooms(code TEXT PRIMARY KEY, expires INTEGER, body TEXT NOT NULL)'
  ).run()
  db.prepare('CREATE INDEX IF NOT EXISTS expiry ON rooms(expires)').run()
  const read = db.prepare('SELECT body FROM rooms WHERE code=? AND expires>?')
  const write = db.prepare('INSERT OR REPLACE INTO rooms VALUES(?,?,?)')
  const clean = db.prepare('DELETE FROM rooms WHERE expires<=?')
  const save = (room) => write.run(room.code, room.expires, JSON.stringify(room))
  function find(id) {
    const row = read.get(id, Date.now())
    check(row, '모임이 없거나 만료됐어요. 초대 코드를 확인해 주세요.', 404)
    return JSON.parse(row.body)
  }
  function create(t, size, pick) {
    check(t && Number.isInteger(size) && size >= 2 && size <= 6, '인원은 2~6명으로 골라 주세요.')
    const key = token()
    let id = code()
    while (read.get(id, 0)) id = code()
    const room = {
      code: id,
      topic: t.key,
      size,
      version: 1,
      week: t.week,
      expires: Date.now() + 7 * 86400000,
      members: [{ key, pick: pickFor(t, pick), vote: null, exclude: [] }],
      final: null,
    }
    save(room)
    return { key, code: id }
  }
  function result(r, t) {
    return rank(
      t,
      r.members.map((m) => m.pick),
      r.members.flatMap((m) => m.exclude)
    )
  }
  const full = (r) => r.members.length === r.size
  function view(r, t, key, version) {
    const me = r.members.find((m) => m.key === key)
    const base = {
      code: r.code,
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
    }
    if (!full(r)) return common
    const qs = [...new Set(r.members.map((m) => m.pick.q))].sort()
    const tally = {}
    for (const { vote } of r.members) if (vote) tally[vote] = (tally[vote] || 0) + 1
    const matches = r.final ? { ...r.final, top: [r.final.choice] } : result(r, t)
    // A comparison may quote a participant's proposal. Only return their own.
    if (matches.comparisons) matches.comparisons = matches.comparisons.filter((c) => c.id === me.pick.id)
    if (matches.changes) matches.changes = matches.changes.filter((c) => c.from === me.pick.q)
    return { ...common, qs, tally, matches, final: !!r.final }
  }

  // The single Node process updates a room synchronously. All actions that depend
  // on a prior result must refer to its version. Late joins also check capacity.
  function act(r, t, key, input) {
    const m = r.members.find((v) => v.key === key)
    if (input.action === 'join') {
      if (m) return { code: r.code, key }
      check(!full(r), '이미 인원이 다 모였어요.', 409)
      const member = { key: token(), pick: pickFor(t, input.pick), vote: null, exclude: [] }
      r.members.push(member)
      r.version++
      save(r)
      return { code: r.code, key: member.key }
    }
    check(m, '이 브라우저에서 먼저 참여해 주세요.', 403)
    check(r.version === input.version, '다른 의견이 도착했어요. 새 결과를 보고 다시 선택해 주세요.', 409)
    if (input.action === 'close') {
      check(m === r.members[0], '모임을 만든 사람만 닫을 수 있어요.', 403)
      db.prepare('DELETE FROM rooms WHERE code=?').run(r.code)
      return { closed: true }
    }
    check(!r.final, '이미 모두 동의한 모임이에요.', 409)
    if (input.action === 'pick' || input.action === 'leave' || input.action === 'restore') {
      if (input.action === 'pick') {
        const next = pickFor(t, input.pick)
        if (next.q === m.pick.q && next.id === m.pick.id) return view(r, t, key)
        m.pick = next
      }
      if (input.action === 'restore') {
        if (!m.exclude.length) return view(r, t, key)
        m.exclude = []
      }
      if (input.action === 'leave') {
        check(m !== r.members[0], '모임을 만든 사람은 모임을 종료해 주세요.')
        r.members = r.members.filter((v) => v !== m)
      }
      for (const p of r.members) p.vote = null
    } else {
      check(full(r), '아직 모두 참여하지 않았어요.')
      const rows = result(r, t)
      const candidate = rows.top.find((c) => c.id === input.id)
      check(candidate, '현재 제안에서 골라 주세요.', 409)
      if (input.action === 'vote') {
        m.vote = m.vote === candidate.id ? null : candidate.id
        if (r.members.every((p) => p.vote === candidate.id)) {
          r.final = { choice: candidate, count: rows.count, options: [], tooSmall: [], unknown: 0 }
        }
      } else if (input.action === 'exclude') {
        check(m.exclude.length < 40, '제외한 후보를 복원한 후 다시 시도해 주세요.')
        m.exclude.push(candidate.id)
        const remaining = new Set(result(r, t).top.map((c) => c.id))
        for (const p of r.members) if (!remaining.has(p.vote)) p.vote = null
      } else check(false, '지원하지 않는 요청이에요.')
    }
    r.version++
    save(r)
    return input.action === 'leave' ? { left: true } : view(r, t, key)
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
