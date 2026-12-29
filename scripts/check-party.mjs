import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { indexPack } from '../public/arcade/data.js'
import { partyCode, telepathyRounds } from '../public/arcade/party.js'

// Every action uses a real control. The second context owns a separate
// anonymous pass and never reads the host's cookies, room credentials or picks.
export async function checkParty({ page, site, capture, newPage }) {
  const response = await page.request.get(site + '/api/arcade/pack')
  assert.ok(response.ok())
  const data = indexPack(await response.json())
  const guest = await newPage()
  const root = (p) => p.locator('#game-play')
  const target = (p, name, value) => root(p).locator(
    `[data-party="${name}"]${value === undefined ? '' : `[data-value="${value}"]`}`
  )
  const pass = (p) => p.evaluate(() => JSON.parse(localStorage.getItem('theone:pass:1')))
  const ready = (p) => p.locator('#game-play[aria-busy]').waitFor({ state: 'detached' })
  const shared = (p) => p.evaluate(() => window.lastShare)
  const click = async (p, cmd, value) => {
    await target(p, cmd, value).first().click()
    await ready(p)
  }
  const photo = async (p, name) => {
    await root(p).evaluate((el) => el.scrollIntoView({ block: 'start' }))
    await capture(p, 'party-' + name)
  }
  const landing = async (p, game) => {
    await p.goto(site + '/arcade/' + game)
    await target(p, 'create').waitFor()
  }
  const shareRoom = async (game, byCode = false) => {
    await root(page).locator('[name="party-name"]').fill('우주')
    await target(page, 'create').click()
    await page.waitForURL(site + '/arcade/' + game + '/*')
    await root(page).locator('.pt-invite .invite-qr').waitFor()
    const code = page.url().split('/').pop()
    assert.match(code, partyCode)
    assert.match(await page.locator('meta[name="robots"]').getAttribute('content'), /noindex/)
    await click(page, 'share')
    const invite = await shared(page)
    assert.equal(invite.url, page.url())
    assert.ok(invite.text.includes(code))
    if (game === 'liar') await photo(page, 'liar-invite')
    if (byCode) {
      await landing(guest, 'telepathy')
      await root(guest).locator('details').filter({ has: guest.locator('[data-party="enter"]') }).locator('summary').click()
      await root(guest).locator('[name="invite"]').fill(code.toLowerCase())
      await target(guest, 'enter').click()
    } else if (game === 'pitch') {
      await guest.goto(site + '/arcade?zone=6#games')
      await guest.locator('#invite-code').fill(invite.url)
      await guest.locator('#join-game button').click()
      await guest.waitForURL(page.url())
    } else await guest.goto(invite.url)
    await target(guest, 'join').waitFor()
    await root(guest).locator('[name="party-name"]').fill('별이')
    await click(guest, 'join')
    return code
  }
  const complete = async (p, game) => {
    await p.locator('#game-end [data-share]').waitFor()
    assert.ok((await pass(p)).stamps.includes(game), game + ' stamp')
    assert.ok(await root(p).locator('a[href*="genrank.com/ko-kr/q/"]').count(), game + ' question')
    assert.ok(await root(p).locator('a[href*="genrank.com/ko-kr/e/"]').count(), game + ' candidate')
  }
  const proposal = async (card) => {
    const { raw } = data.byId.get(card.id)
    const path = '/new/' + card.topic
    const href = path + '?id=' + encodeURIComponent(raw) + '&q=' + encodeURIComponent(card.q) + '&size=2'
    for (const p of [page, guest]) assert.equal(await root(p).locator('[data-proposal]').getAttribute('href'), href)
    await root(page).locator('[data-proposal]').click()
    await page.waitForURL((url) => url.pathname === path)
    assert.equal(await page.locator('#flow .counter b').textContent(), '2명')
    await page.locator('#flow [data-action="next"]').click()
    assert.equal(await page.locator('#pick-list .selected-item strong').textContent(), card.name)
    assert.equal(await page.locator('#pick-list [aria-pressed=true]').getAttribute('data-q'), card.q)
    assert.ok(await page.locator('[data-action="submit-pick"]').isEnabled())
  }
  const practice = async (game) => {
    await landing(page, game)
    const before = await pass(page)
    await target(page, 'practice').click()
    await page.waitForURL(site + '/arcade/' + game + '/*')
    await root(page).getByText(/연습 상대는 무작위/).waitFor()
    if (game === 'liar') {
      await click(page, 'card')
      await click(page, 'submit')
      await root(page).locator('[data-party="vote"]:enabled').first().click()
    } else {
      for (let round = 0; round < 3; round++) {
        await click(page, 'choose', round)
        if (round < 2) await click(page, 'next')
      }
    }
    await page.locator('#game-end [data-share]').waitFor()
    const after = await pass(page)
    assert.equal(after.nc, before.nc)
    assert.equal(after.plays, before.plays)
    assert.deepEqual(after.stamps, before.stamps)
    assert.equal(await target(page, 'promise').count(), 0)
    assert.equal(await root(page).locator('[data-proposal]').count(), 0)
  }
  try {
    const blocked = await newPage(320, 680)
    let writes = 0
    await blocked.addInitScript(() => {
      Storage.prototype.setItem = () => { throw new DOMException('Disabled', 'SecurityError') }
    })
    blocked.on('request', (r) => { if (r.url().endsWith('/api/arcade/play')) writes++ })
    await landing(blocked, 'telepathy')
    await click(blocked, 'create')
    await root(blocked).locator('.pt-storage:focus').waitFor()
    assert.equal(writes, 0)
    assert.equal(blocked.url(), site + '/arcade/telepathy')
    await capture(blocked, 'party-storage-help')
    await blocked.context().close()
    // #21. The first-ranked answer is a human pick. The server must insert
    // the next highest unsubmitted name and never admit that clone to #24.
    await landing(page, 'liar')
    const q = await root(page).locator('select[name="first"]').inputValue()
    const [first, clone, other] = data.byQuestion.get(q)
    const code = await shareRoom('liar', true)
    for (const [p, row] of [[page, first], [guest, other]]) {
      await root(p).locator('input[name="query"]').fill(row.name)
      await click(p, 'card', row.id)
      await click(p, 'submit')
    }
    for (const p of [page, guest]) {
      await target(p, 'vote', clone.id).waitFor()
      assert.equal(await target(p, 'vote').count(), 3)
      assert.equal(await root(p).locator('.is-clone').count(), 0)
      assert.equal(await root(p).locator('.pt-evidence').count(), 0)
    }
    await photo(page, 'liar-ballot')
    await click(page, 'vote', clone.id)
    await click(guest, 'vote', clone.id)
    for (const p of [page, guest]) {
      await complete(p, 'liar')
      assert.ok((await root(p).locator('.is-clone').innerText()).includes(clone.name))
      assert.match(await root(p).innerText(), /AI의 카드를 찾았어요/)
    }
    await photo(page, 'liar-result')
    await page.locator('#game-end [data-share]').click()
    assert.ok(!(await shared(page)).url.includes(code))
    for (const p of [page, guest]) {
      await target(p, 'promise').click()
      await p.waitForURL(site + '/r/*')
      await p.locator('.candidate.first [data-action="vote"]').waitFor()
      const actual = await p.locator('.candidate[data-row]').evaluateAll((els) => els.map((e) => e.dataset.row))
      assert.deepEqual(new Set(actual), new Set([first, other].map((s) => data.byId.get(s.id).raw)))
    }
    assert.equal(page.url(), guest.url())
    const winner = await page.locator('.candidate.first').getAttribute('data-row')
    const choice = [first, other].find((s) => data.byId.get(s.id).raw === winner)
    assert.ok(choice)
    await page.locator('.candidate.first [data-action="vote"]').click()
    await page.locator('[data-action="vote"][aria-pressed="true"]').waitFor()
    await guest.locator('.candidate.first [data-action="vote"]').click()
    await guest.locator('[data-action="calendar"]').waitFor()
    await page.locator('[data-action="schedule"]').click()
    const date = await page.evaluate(() => {
      const date = new Date(Date.now() + 2 * 86400000)
      return new Date(+date - date.getTimezoneOffset() * 60000).toISOString().slice(0, 16)
    })
    await page.locator('#calendar input[name="date"]').fill(date)
    await page.locator('#calendar button[type="submit"]').click()
    await guest.locator('.time-panel strong').waitFor()
    await guest.locator('[data-action="calendar"]').click()
    const calendar = guest.waitForEvent('download')
    await guest.locator('#calendar button[type="submit"]').click()
    const ics = await readFile(await (await calendar).path(), 'utf8')
    assert.match(ics, /BEGIN:VEVENT/)
    assert.ok(ics.replaceAll('\r\n ', '').includes(choice.name))

    // #22. Deliberately miss three times. The result must let each player
    // turn a personal choice into a one-line pitch with no private room ID.
    await landing(page, 'telepathy')
    const pairCode = await shareRoom('telepathy')
    const rounds = telepathyRounds(data, pairCode)
    const mine = []
    for (const [i, board] of rounds.entries()) {
      if (i) {
        await click(page, 'next')
        await click(guest, 'next')
      }
      const pool = board.cards.map((card) => data.signal(card.id, card.q))
      const low = pool.findIndex((s) => s.n <= 3)
      const high = pool.findIndex((s) => s.n >= 14)
      mine.push(pool[low])
      await target(page, 'choose', low).waitFor()
      for (const p of [page, guest]) assert.equal(await target(p, 'choose').count(), 12)
      if (!i) await photo(page, 'telepathy-board')
      await click(page, 'choose', low)
      assert.ok(await target(page, 'choose', low).isDisabled())
      assert.equal(await root(guest).locator('[data-party="choose"][aria-pressed="true"]').count(), 0)
      await click(guest, 'choose', high)
    }
    await complete(page, 'telepathy')
    await complete(guest, 'telepathy')
    assert.equal(await root(page).locator('[data-proposal]').count(), 0)
    assert.equal(await target(page, 'compare').count(), 3)
    assert.equal(await root(page).locator('.pt-versus span:first-child em').count(), 3)
    assert.equal(await root(guest).locator('.pt-versus span:last-child em').count(), 3)
    await click(page, 'compare', 1)
    assert.equal(await root(page).locator('[data-pick-name]').textContent(), mine[1].name)
    await root(page).locator('#pt-message').fill('다음에는 이쪽도 같이 해보자!')
    await photo(page, 'telepathy-missed')
    await click(page, 'recommend')
    const pitch = await shared(page)
    assert.ok(pitch.text.includes(mine[1].name) && pitch.text.includes('다음에는'))
    assert.ok(!pitch.url.includes(pairCode) && !pitch.text.includes(pairCode))
    assert.ok(pitch.url.includes('/e/' + mine[1].topic + '/'))

    // The rarer shared answer is suggested, but either match can transfer.
    await landing(page, 'telepathy')
    const matchCode = await shareRoom('telepathy')
    let rare, frequent
    for (const [i, board] of telepathyRounds(data, matchCode).entries()) {
      if (i) {
        await click(page, 'next')
        await click(guest, 'next')
      }
      const pool = board.cards.map((card) => data.signal(card.id, card.q))
      const low = pool.findIndex((s) => s.n <= 3)
      const high = pool.findIndex((s) => s.n >= 14)
      if (i === 0) frequent = pool[high]
      if (i === 1) rare = pool[low]
      await click(page, 'choose', i === 0 ? high : low)
      await click(guest, 'choose', i === 1 ? low : high)
    }
    for (const p of [page, guest]) {
      await complete(p, 'telepathy')
      const match = root(p).locator('.pt-match')
      assert.equal(await match.locator('h3').textContent(), rare.name)
      assert.match(await match.innerText(), /함께 고른 카드 2장/)
      assert.match(await root(p).locator('.pt-score').innerText(), /두 번이나 같은 카드를 골랐어요/)
      assert.equal(await match.locator('[data-measurement] strong').textContent(), rare.d + '회 중 ' + rare.n + '회')
      assert.ok((await match.innerText()).includes(data.bySlug.get(rare.q).text))
      assert.ok((await match.innerText()).includes(data.week))
      assert.ok((await match.locator('.source-links a').first().getAttribute('href')).endsWith('/q/' + rare.q))
      assert.equal(await target(p, 'match', 1).getAttribute('aria-pressed'), 'true')
      await click(p, 'match', 0)
      assert.equal(await target(p, 'match', 0).getAttribute('aria-pressed'), 'true')
      assert.equal(await match.locator('h3').textContent(), frequent.name)
      assert.equal(await match.locator('[data-measurement] strong').textContent(), frequent.d + '회 중 ' + frequent.n + '회')
      const link = match.locator('[data-proposal]')
      assert.ok((await link.innerText()).includes('〈' + frequent.name + '〉'))
      const intent = new URL(await link.getAttribute('href'), site)
      assert.equal(intent.searchParams.get('id'), data.byId.get(frequent.id).raw)
      assert.equal(intent.searchParams.get('q'), frequent.q)
      await click(p, 'match', 1)
    }
    await photo(page, 'telepathy-matched')
    await proposal(rare)

    // When only two other players match, keep their win on the room board.
    // The host's result, proposal and share card must reflect their own picks.
    await landing(page, 'telepathy')
    await root(page).locator('[name="size"]').selectOption('3')
    await shareRoom('telepathy')
    const third = await newPage()
    await third.goto(page.url())
    await root(third).locator('[name="party-name"]').fill('하늘')
    await click(third, 'join')
    for (let i = 0; i < 3; i++) {
      if (i) for (const p of [page, guest, third]) await click(p, 'next')
      await click(page, 'choose', 0)
      await click(guest, 'choose', 1)
      await click(third, 'choose', 1)
    }
    for (const p of [page, guest, third]) {
      await complete(p, 'telepathy')
      assert.equal(await root(p).locator('.pt-pair').count(), 3)
      assert.match(await root(p).locator('.pt-prize').innerText(), p === page ? /세 판 모두 다른 카드를 골랐어요/ : /세 판 모두 같은 카드를 골랐어요/)
      assert.equal(await root(p).locator('.pt-match').count(), p === page ? 0 : 1)
    }
    await photo(page, 'telepathy-three')
    assert.equal(await root(page).locator('[data-proposal]').count(), 0)
    await page.locator('#game-end [data-share]').click()
    await ready(page)
    assert.match((await shared(page)).text, /세 판 모두 다른 카드를 골랐어요/)
    await third.context().close()

    // #23. The defender sees the recommendation and message but no counts.
    await landing(page, 'pitch')
    const firstCondition = await root(page).locator('select[name="first"]').inputValue()
    await shareRoom('pitch')
    const offered = await target(guest, 'card').first().getAttribute('data-value')
    await click(guest, 'card')
    await root(guest).locator('textarea[name="memo"]').fill('내가 고른 한 장, 토요일에 같이 볼래?')
    await click(guest, 'submit')
    await target(page, 'accept').waitFor()
    assert.ok((await root(page).innerText()).includes('토요일에 같이 볼래'))
    assert.equal(await root(page).locator('.pt-evidence').count(), 0)
    assert.equal(await root(page).locator('[data-proposal]').count(), 0)
    await photo(page, 'pitch-blind')
    await click(page, 'accept')
    await complete(page, 'pitch')
    await complete(guest, 'pitch')
    assert.equal(await root(page).locator('.pt-evidence').count(), 2)
    assert.match(await root(guest).innerText(), /설득 성공/)
    await photo(page, 'pitch-accepted')
    await proposal(data.signal(offered, firstCondition))

    // Let the real 30-second clock run while trying the solo practice modes.
    await landing(guest, 'pitch')
    await click(guest, 'lawyer-mode')
    await click(guest, 'defend')
    assert.ok(await target(guest, 'acquit').isDisabled())
    await photo(guest, 'hearing')
    await practice('liar')
    await practice('telepathy')
    await guest.bringToFront()
    await root(guest).locator('[data-party="acquit"]:enabled').waitFor({ timeout: 36000 })
    await click(guest, 'acquit')
    await complete(guest, 'pitch')
    assert.match(await root(guest).innerText(), /무죄! 설득 성공/)
  } finally {
    await guest.context().close()
  }
}
