import { createHash, randomInt } from 'node:crypto'

const quizId = () => Array.from({ length: 12 }, () => randomInt(36).toString(36)).join('')
const validKey = (key) => typeof key === 'string' && /^[\w-]{32}$/.test(key)
// A voter has no shared account. Even a reused browser key leaves different records in different quizzes.
const digest = (scope, key) => createHash('sha256').update(scope + ':' + key).digest('hex')

export function openFilmQuiz(db, { check, token, requestId, day }) {
  db.prepare('PRAGMA foreign_keys = ON').run()
  db.prepare(`CREATE TABLE IF NOT EXISTS film_quizzes(
    id TEXT PRIMARY KEY, expires INTEGER NOT NULL, request TEXT NOT NULL,
    owner_key TEXT NOT NULL, spec TEXT NOT NULL)`).run()
  db.prepare('CREATE INDEX IF NOT EXISTS film_expiry ON film_quizzes(expires)').run()
  db.prepare('CREATE INDEX IF NOT EXISTS film_creation ON film_quizzes(request,expires)').run()
  db.prepare(`CREATE TABLE IF NOT EXISTS film_answers(
    quiz TEXT NOT NULL REFERENCES film_quizzes(id) ON DELETE CASCADE,
    voter TEXT NOT NULL, pick INTEGER NOT NULL, PRIMARY KEY(quiz,voter)) WITHOUT ROWID`).run()
  db.prepare('CREATE INDEX IF NOT EXISTS film_tally ON film_answers(quiz,pick)').run()
  // The voter explicitly sends a second quiz to the first quiz's owner.
  // Removing either quiz severs the thread. No secret or voter key is copied.
  db.prepare(`CREATE TABLE IF NOT EXISTS film_letters(
    child TEXT PRIMARY KEY REFERENCES film_quizzes(id) ON DELETE CASCADE,
    parent TEXT NOT NULL, voter TEXT NOT NULL, UNIQUE(parent,voter),
    FOREIGN KEY(parent,voter) REFERENCES film_answers(quiz,voter) ON DELETE CASCADE)`).run()
  const deliver = db.prepare('INSERT INTO film_letters(child,parent,voter) VALUES(?,?,?)')
  const previous = db.prepare(`SELECT q.id,q.spec FROM film_letters l JOIN film_quizzes q ON q.id=l.parent
    WHERE l.child=? AND q.expires>?`)
  const incoming = db.prepare(`SELECT q.id FROM film_letters l JOIN film_quizzes q ON q.id=l.child
    WHERE l.parent=? AND q.expires>? ORDER BY q.expires DESC,q.id`)
  const sent = db.prepare(`SELECT q.id FROM film_letters l JOIN film_quizzes q ON q.id=l.child
    WHERE l.parent=? AND l.voter=? AND q.expires>?`)
  const prior = db.prepare('SELECT * FROM film_quizzes WHERE request=? AND expires>?')
  const taken = db.prepare('SELECT 1 FROM film_quizzes WHERE id=?')
  const insert = db.prepare('INSERT INTO film_quizzes(id,expires,request,owner_key,spec) VALUES(?,?,?,?,?)')
  const read = db.prepare('SELECT * FROM film_quizzes WHERE id=? AND expires>?')
  const mine = db.prepare('SELECT pick FROM film_answers WHERE quiz=? AND voter=?')
  const tally = db.prepare('SELECT pick,COUNT(*) AS total FROM film_answers WHERE quiz=? GROUP BY pick')
  const vote = db.prepare('INSERT INTO film_answers(quiz,voter,pick) VALUES(?,?,?)')
  const remove = db.prepare('DELETE FROM film_quizzes WHERE id=?')
  const expired = db.prepare('DELETE FROM film_quizzes WHERE expires<=?')
  // A reply can extend a saved measurement's lifetime beyond the public archive.
  const active = db.prepare("SELECT DISTINCT json_extract(spec,'$.week') AS week FROM film_quizzes WHERE expires>? ORDER BY week")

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

  function history(id) {
    const result = []
    const now = Date.now()
    while (result.length < 2) {
      const old = previous.get(id, now)
      if (!old) break
      result.unshift(JSON.parse(old.spec))
      id = old.id
    }
    return result
  }

  function create(spec, request, letter) {
    check(requestId(request), '요청을 다시 시작해 주세요.')
    const { week, slug, anchor, choices, correct } = spec || {}
    check(
      typeof week === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(week) &&
      Array.isArray(choices) && [2, 3].includes(choices.length) && new Set(choices).size === choices.length &&
      [slug, anchor, ...choices].every((v) => typeof v === 'string' && v.trim()) &&
      Number.isInteger(correct) && correct >= 0 && correct < choices.length,
      '영화와 보기를 다시 확인해 주세요.'
    )
    const { hostPick } = spec
    check(hostPick === undefined || (Number.isInteger(hostPick) && choices[hostPick]),
      '내가 고른 영화를 확인해 주세요.')
    const body = JSON.stringify({ week, slug, anchor, choices, correct, hostPick })
    const now = Date.now()
    let voter
    if (letter) {
      const { parent, key } = letter
      const old = find(parent)
      voter = validKey(key) && digest(parent, key)
      check(voter && mine.get(parent, voter), '답을 고른 사람만 문제를 보낼 수 있어요.', 403)
      const chain = [...history(parent), old.spec]
      check(hostPick === undefined && chain.every((p) => p.week === week && p.slug === slug &&
        p.choices.length === choices.length && p.choices.every((s, i) => s === choices[i]) &&
        p.correct !== correct), '이미 정답으로 나온 영화예요. 다른 영화를 골라 주세요.', 409)
    }
    const hash = digest(letter ? 'letter:' + letter.parent + ':' + voter : 'create', request)
    const saved = prior.get(hash, now)
    if (saved) {
      check(saved.spec === body, '이미 다른 퀴즈에 사용한 요청 번호예요.', 409)
      return { id: saved.id, key: saved.owner_key, expires: saved.expires }
    }
    if (letter) check(!sent.get(letter.parent, voter, now), '이미 이 문제에 답장을 보냈어요.', 409)
    let id = quizId()
    while (taken.get(id)) id = quizId()
    const key = token()
    const expires = now + 14 * day
    insert.run(id, expires, hash, key, body)
    if (letter) deliver.run(id, letter.parent, voter)
    return { id, key, expires }
  }

  function find(id) {
    check(typeof id === 'string' && /^[a-z0-9]{12}$/.test(id), '퀴즈 링크를 확인해 주세요.', 404)
    const row = read.get(id, Date.now())
    check(row, '퀴즈가 끝났거나 링크가 만료됐어요. 친구에게 새 퀴즈를 부탁해 보세요.', 404)
    return { ...row, spec: JSON.parse(row.spec) }
  }

  // Internal only. The HTTP layer hides the correct choice until this voter answers.
  function describe(row, key, pick) {
    const { id, expires, spec } = row
    const owner = row.owner_key === key
    const counts = owner || pick !== null ? spec.choices.map(() => 0) : null
    if (counts) {
      for (const item of tally.all(id)) counts[item.pick] = item.total
    }
    const view = { id, expires, spec, owner, counts, pick }
    if (counts) {
      const earlier = history(id)
      if (earlier.length) view.earlier = earlier
      if (owner) {
        const inbox = incoming.all(id, Date.now())
        if (inbox.length) view.inbox = inbox.map((r) => r.id)
      } else {
        const outbox = sent.get(id, digest(id, key), Date.now())
        if (outbox) view.sent = outbox.id
      }
    }
    return view
  }
  function view(id, key) {
    const row = find(id)
    const pick = validKey(key) && key !== row.owner_key ? mine.get(id, digest(id, key))?.pick : null
    return describe(row, key, pick ?? null)
  }
  function answer(id, key, index) {
    const row = find(id)
    check(validKey(key), '이 브라우저에서 퀴즈를 다시 열어 주세요.', 403)
    check(key !== row.owner_key, '내가 낸 퀴즈에는 답할 수 없어요.', 403)
    check(Number.isInteger(index) && index >= 0 && index < row.spec.choices.length, '보기에서 하나를 골라 주세요.')
    const voter = digest(id, key)
    const previous = mine.get(id, voter)
    if (previous) check(previous.pick === index, '이미 고른 답은 바꿀 수 없어요.', 409)
    else vote.run(id, voter, index)
    return describe(row, key, index)
  }
  function close(id, key) {
    const row = find(id)
    check(key === row.owner_key, '퀴즈를 낸 사람만 닫을 수 있어요.', 403)
    remove.run(id)
    return { closed: true }
  }

  return {
    create: (spec, request, letter) => change(() => create(spec, request, letter)),
    view,
    answer: (id, key, index) => change(() => answer(id, key, index)),
    close: (id, key) => change(() => close(id, key)),
    activeWeeks: () => active.all(Date.now()).map((row) => row.week),
    clean: (now = Date.now()) => expired.run(now),
  }
}
