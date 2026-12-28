import { randomBytes, createHash } from 'node:crypto'
import { ticketDeck } from './ticket-pairs.js'

const validKey = (key) => typeof key === 'string' && /^[\w-]{32}$/.test(key)
const fingerprint = (scope, key) => createHash('sha256').update(scope + ':' + key).digest('hex')

// A link gives read access to the sender's line, never to the private
// response. The two browsers hold separate capabilities, not user accounts.
export function openTickets(db, { check, day }) {
  db.prepare(`CREATE TABLE IF NOT EXISTS cinema_mail(
    id TEXT PRIMARY KEY, expires INTEGER NOT NULL, sender TEXT NOT NULL UNIQUE,
    film_data TEXT NOT NULL, choice INTEGER NOT NULL, note TEXT NOT NULL,
    recipient TEXT, reply TEXT, reaction INTEGER)`).run()
  if (!db.prepare('PRAGMA table_info(cinema_mail)').all().some((c) => c.name === 'reaction'))
    db.prepare('ALTER TABLE cinema_mail ADD COLUMN reaction INTEGER').run()
  db.prepare('CREATE INDEX IF NOT EXISTS mail_expiry ON cinema_mail(expires)').run()
  const read = db.prepare('SELECT * FROM cinema_mail WHERE id=? AND expires>?')
  const prior = db.prepare('SELECT * FROM cinema_mail WHERE sender=? AND expires>?')
  const write = db.prepare(`INSERT INTO cinema_mail(id,expires,sender,film_data,choice,note)
    VALUES(?,?,?,?,?,?)`)
  const answer = db.prepare(`UPDATE cinema_mail SET recipient=?, reply=?, reaction=?
    WHERE id=? AND recipient IS NULL AND expires>?`)
  const remove = db.prepare('DELETE FROM cinema_mail WHERE id=? AND sender=?')
  const retract = db.prepare('UPDATE cinema_mail SET recipient=NULL, reply=NULL, reaction=NULL WHERE id=? AND recipient=?')
  const expired = db.prepare('DELETE FROM cinema_mail WHERE expires<=?')

  function line(text) {
    check(typeof text === 'string', '마음을 한 줄로 적어 주세요.')
    const clean = text.normalize('NFC').trim().replace(/\s+/gu, ' ')
    check(clean.length <= 72 && /[\p{L}\p{N}]/u.test(clean) &&
      !/[\p{Cc}\p{Cs}\u200b-\u200f\u202a-\u202e\u2060-\u206f\ufeff]/u.test(clean),
    '글자나 숫자를 넣어 72자 안으로 적어 주세요.')
    return clean
  }

  function find(id) {
    const mail = read.get(id, Date.now())
    check(mail, '만든 지 14일이 지났거나 보낸 사람이 편지를 지웠어요.', 404, 'expired')
    return mail
  }

  function roleOf(mail, key) {
    if (!validKey(key)) return 'guest'
    if (mail.sender === fingerprint('send', key)) return 'sender'
    return mail.recipient === fingerprint(mail.id, key) ? 'recipient' : 'guest'
  }

  function view(mail, key, open = true) {
    const role = roleOf(mail, key)
    const { id, expires, note, choice } = mail
    const { pair, week } = JSON.parse(mail.film_data)
    const header = { id, expires, role, answered: Boolean(mail.recipient) }
    // A guest can open a letter without making a selection. Previewing it
    // is read-only and reveals neither the sender's words nor the two titles.
    if (role === 'guest' && !open) return {
      ...header, prompts: pair.questions.map(({ slug, label }) => ({ slug, label })),
    }
    return {
      ...header, note, choice, pair, week,
      ...(role === 'guest' || !mail.recipient ? {} : { reply: mail.reply, reaction: mail.reaction }),
    }
  }

  function create(topic, key, input) {
    check(validKey(key), '이 브라우저에서 편지를 다시 만들어 주세요.')
    const sender = fingerprint('send', key)
    const previous = prior.get(sender, Date.now())
    const choice = input.choice
    const note = line(input.note)
    if (previous) {
      const saved = view(previous, key)
      check(saved.pair.id === input.pair && saved.week === input.week &&
        saved.choice === choice && saved.pair.movies[choice].slug === input.movie &&
        saved.pair.questions[choice].slug === input.question && saved.note === note, '먼저 만든 편지가 있어요. 편지함에서 열어 주세요.', 409)
      return saved
    }
    check(choice === 0 || choice === 1, '권하고 싶은 영화 한 편을 골라 주세요.')
    check(input.week === topic.week, '새 측정 주가 나왔어요. 새로고침하고 두 영화를 확인해 주세요.', 409, 'week_changed')
    const pair = ticketDeck(topic).byId.get(input.pair)
    check(pair, '지금은 이 두 편으로 편지를 쓸 수 없어요. 다른 두 편을 골라 주세요.', 409, 'week_changed')
    check(input.question === pair.questions[choice].slug && input.movie === pair.movies[choice].slug, '두 편의 순서가 바뀌었어요. 다시 확인해 주세요.', 409, 'week_changed')
    const id = randomBytes(16).toString('base64url')
    // Snapshot only the two titles and four counts approved by the server.
    // A subsequent weekly refresh cannot change a letter already sent.
    const data = JSON.stringify({ week: topic.week, pair })
    expired.run(Date.now())
    write.run(id, Date.now() + 14 * day, sender, data, choice, note)
    return view(find(id), key)
  }

  function change(id, key, input) {
    check(validKey(key), '편지를 작성한 브라우저에서 열어 주세요.', 403)
    const mail = find(id)
    const role = roleOf(mail, key)
    if (input.action === 'close') {
      check(role === 'sender', '보낸 사람만 편지를 지울 수 있어요.', 403)
      remove.run(id, mail.sender)
      return { closed: true }
    }
    if (input.action === 'retract') {
      check(role === 'recipient', '답장을 쓴 사람만 취소할 수 있어요.', 403)
      retract.run(id, mail.recipient)
      return view(find(id), key)
    }
    check(input.action === 'reply', '다시 시도해 주세요.')
    check(role !== 'sender', '내 편지에는 답장을 쓸 수 없어요.', 403)
    const reply = line(input.reply)
    const reaction = input.question == null ? null :
      JSON.parse(mail.film_data).pair.questions.findIndex((q) => q.slug === input.question)
    check(reaction !== -1, '편지에 있는 질문을 골라 주세요.')
    if (role === 'recipient' && mail.reply === reply && reaction === mail.reaction) return view(mail, key)
    check(answer.run(fingerprint(id, key), reply, reaction, id, Date.now()).changes === 1,
      '이미 답장이 도착한 편지예요.', 409, 'answered')
    return view(find(id), key)
  }

  return {
    create, change, view: (id, key, open) => view(find(id), key, open),
    exists: (id) => Boolean(read.get(id, Date.now())),
    clean: (now) => expired.run(now),
  }
}
