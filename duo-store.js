// The server resolves the game and mission from the selected week's catalog.
// Only the two private keys and their request IDs stay outside the shareable plan.
export function openDuo(db, { check, code, codePattern, token, requestId, meetingTime, day }) {
  db.prepare(
    'CREATE TABLE IF NOT EXISTS duo_invites(code TEXT PRIMARY KEY, expires INTEGER NOT NULL, body TEXT NOT NULL)'
  ).run()
  db.prepare('CREATE INDEX IF NOT EXISTS duo_expiry ON duo_invites(expires)').run()
  db.prepare("CREATE INDEX IF NOT EXISTS duo_creation ON duo_invites(json_extract(body, '$.requestId'))").run()
  const byRequest = db.prepare(
    "SELECT body FROM duo_invites WHERE json_extract(body, '$.requestId')=? AND expires>?"
  )
  const taken = db.prepare(`SELECT 1 FROM duo_invites WHERE code=?
    UNION ALL SELECT 1 FROM rooms WHERE code=? UNION ALL SELECT 1 FROM crews WHERE code=?
    UNION ALL SELECT 1 FROM party_rooms WHERE code=? LIMIT 1`)
  const read = db.prepare('SELECT body FROM duo_invites WHERE code=? AND expires>?')
  const insert = db.prepare('INSERT INTO duo_invites(code,expires,body) VALUES(?,?,?)')
  const update = db.prepare('UPDATE duo_invites SET body=? WHERE code=?')
  const remove = db.prepare('DELETE FROM duo_invites WHERE code=?')
  const expired = db.prepare('DELETE FROM duo_invites WHERE expires<=?')

  // Serialize the read and write even if two server processes share the database.
  function change(fn) {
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

  function find(id) {
    check(typeof id === 'string' && codePattern.test(id), '초대 코드를 다시 확인해 주세요.', 404)
    const row = read.get(id, Date.now())
    check(row, '초대가 끝났거나 유효 기간이 지났어요. 친구에게 새 링크를 요청해 주세요.', 404)
    return JSON.parse(row.body)
  }

  function describe(r, key) {
    const owner = key === r.ownerKey
    const accepted = !!r.guestKey
    return {
      code: r.code, ...r.plan, expires: r.expires, version: r.version,
      owner, member: owner || (accepted && key === r.guestKey), accepted, done: r.done,
    }
  }

  function create(spec, input) {
    const id = requestId(input?.requestId)
    check(id, '요청을 다시 시작해 주세요.')
    const { role, start, minutes, note = '' } = input
    check(role === 0 || role === 1, '내가 맡을 역할을 하나 골라 주세요.')
    check(typeof note === 'string', '친구에게 남길 말을 확인해 주세요.')
    const line = note.normalize('NFC').trim().replace(/\s+/gu, ' ')
    check(line.length <= 50 && !/[\p{Cc}\u202a-\u202e\u2066-\u2069]/u.test(line), '친구에게 남길 말은 50자 이내로 적어 주세요.')
    const { week, first, second, question, game, name, title, roles, counts, questionLabel, replay } = spec
    const plan = { week, first, second, question, game, name, title, roles, counts, questionLabel, replay, note: line, role, start, minutes }
    const now = Date.now()
    const prior = byRequest.get(id, now)
    if (prior) {
      const r = JSON.parse(prior.body)
      check(JSON.stringify(r.plan) === JSON.stringify(plan), '이미 다른 초대에 사용한 요청 번호예요.', 409)
      return { ...describe(r, r.ownerKey), key: r.ownerKey }
    }
    check(Number.isSafeInteger(start) && start > now && start <= now + 14 * day && start % 60000 === 0,
      '지금부터 14일 안에 만날 시간을 골라 주세요.')
    meetingTime(input)
    let next = code()
    while (taken.get(next, next, next, next)) next = code()
    const r = {
      code: next, plan, requestId: id, ownerKey: token(), expires: now + 21 * day,
      version: 1, done: [false, false],
    }
    insert.run(next, r.expires, JSON.stringify(r))
    return { ...describe(r, r.ownerKey), key: r.ownerKey }
  }

  function act(id, key, input) {
    const r = find(id)
    const { action, version } = input || {}
    check(Number.isSafeInteger(version) && version > 0, '초대를 다시 열어 주세요.')
    const me = describe(r, key)
    if (action === 'accept') {
      const acceptId = requestId(input.requestId)
      check(acceptId, '요청을 다시 시작해 주세요.')
      check(!me.owner && acceptId !== r.requestId, '내가 보낸 초대는 친구만 수락할 수 있어요.', 403)
      check(!key || me.member, '친구에게 받은 초대 링크를 다시 열어 주세요.', 403)
      // Only the original request can recover a lost acceptance response.
      if (r.acceptId === acceptId && version === 1) {
        return { ...describe(r, r.guestKey), key: r.guestKey }
      }
      check(!me.accepted, '이미 다른 친구가 수락했어요.', 409)
      r.acceptId = acceptId
      r.guestKey = token()
    } else {
      check(me.member, '이 약속에 참여한 사람만 바꿀 수 있어요.', 403)
      if (action === 'close') check(me.owner, '초대를 보낸 사람만 약속을 닫을 수 있어요.', 403)
      else {
        check(action === 'done' && typeof input.done === 'boolean', '완료 여부를 다시 확인해 주세요.')
        check(me.accepted, '친구가 초대를 수락하면 완료를 표시할 수 있어요.', 409)
      }
    }
    check(r.version === version, '약속이 바뀌었어요. 최신 내용을 확인한 뒤 다시 시도해 주세요.', 409)
    if (action === 'close') {
      remove.run(id)
      return { closed: true }
    }
    if (action === 'done') {
      const role = me.owner ? r.plan.role : 1 - r.plan.role
      if (r.done[role] === input.done) return me
      r.done[role] = input.done
    }
    r.version++
    update.run(JSON.stringify(r), id)
    return action === 'accept' ? { ...describe(r, r.guestKey), key: r.guestKey } : describe(r, key)
  }

  return {
    create: (spec, input) => change(() => create(spec, input)),
    view: (id, key) => describe(find(id), key),
    act: (id, key, input) => change(() => act(id, key, input)),
    clean: (now) => expired.run(now),
  }
}
