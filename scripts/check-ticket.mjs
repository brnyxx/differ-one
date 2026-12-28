import assert from 'node:assert/strict'
import { join } from 'node:path'
import { readFile } from 'node:fs/promises'
import { inviteMatrix } from '../public/invite.js'
import { ticketDeck, ticketPath } from '../ticket-pairs.js'

const action = (name) => '[data-mail="' + name + '"]'
const note = '요즘 잠을 통 못 잔다며. 파도 소리 듣는 동안은 잠깐 쉬었으면 해서.'
const thanks = '우리 그때 갔던 바다 기억나? 이번엔 같이 보자.'

export async function checkTicket({ page, site, capture, catalog }) {
  const deck = ticketDeck(catalog.movie)
  const pair = deck.pairs[0]
  assert.ok(pair)
  const largest = deck.pairs.slice().sort((a, b) =>
    Math.max(...b.movies.map((m) => m.name.length)) - Math.max(...a.movies.map((m) => m.name.length)))[0]
  // A quick tap from the trailer can arrive before the module graph loads.
  let resume
  const downloading = new Promise((resolve) => { resume = resolve })
  await page.route('**/arcade/ticket.js', async (route) => {
    await downloading
    await route.continue()
  }, { times: 1 })
  try {
    await page.goto(site + '/ticket', { waitUntil: 'commit' })
    await page.locator('[data-question="1"]').click()
    await page.locator(action('write')).click()
    assert.ok(await page.locator('#mt-message').isVisible())
  } finally {
    resume()
  }
  assert.equal(await page.locator('#mt-compose h2').innerText(), pair.movies[1].name)
  assert.ok(await page.locator('#mt-message').isHidden())

  for (const [width, height] of [[390,844],[320,610],[360,710],[768,1024],[1024,768],[1366,832]]) {
    await page.setViewportSize({ width, height })
    await page.goto(site + '/ticket')
    await page.locator('.mt-card').waitFor()
    await capture(page, 'ticket-front-' + width)
    const lead = page.locator('.mt-film h3').first()
    assert.equal(await lead.innerText(), pair.movies[0].name)
    const primary = await page.locator(action('write')).boundingBox()
    assert.ok(primary.y + primary.height < height, 'Primary action below fold at ' + width)
    await page.locator('[data-question="1"]').click()
    assert.equal(await lead.innerText(), pair.movies[1].name)
    assert.equal(await page.locator('.mt-film').first().locator('i.on').count(), pair.questions[1].counts[1])
    await capture(page, 'ticket-turn-' + width)
    if (width === 390) {
      await page.locator('.mt-record summary').click()
      await page.locator('.mt-record').evaluate((e) => e.scrollIntoView())
      assert.equal(await page.locator('.mt-logos img').count(), 6)
      await capture(page, 'ticket-proof')
      await page.locator(action('hide-source')).click()
      if (pair.proof) {
        await page.locator(action('proof')).click()
        assert.equal(await page.locator('.mt-evidence small').count(), pair.proof.flips)
        await capture(page, 'ticket-first-evidence')
        await page.locator(action('hide-source')).click()
      }
      await page.locator('[data-next]').click()
      await page.waitForURL(site + ticketPath(deck.pairs[1]))
      await capture(page, 'ticket-next')
      if (pair.proof) {
        await page.locator(action('proof')).click()
        const table = page.locator('.mt-evidence')
        await page.locator('#mt-detail').evaluate((e) => e.scrollIntoView())
        assert.equal(await table.locator('small').count(), deck.pairs[1].proof.flips)
        await capture(page, 'ticket-next-evidence')
        const exclude = page.locator('#mt-subtotal')
        if (await exclude.count()) {
          const { proof, questions } = deck.pairs[1]
          const sums = () => table.locator('.mt-sums tr:visible td').allTextContents()
          const remaining = proof.rows.filter(({ cells: [[a, b]] }) => a + b > 0)
          const expected = questions.map((q, i) => q.counts.map((_, j) =>
            remaining.reduce((total, r) => total + r.cells[i][j], 0)).join(' / '))
          const totals = questions.map((q) => q.counts.join(' / '))
          const picked = await page.locator('[data-write-label]').innerText()
          assert.deepEqual(await sums(), totals)
          await page.locator('label[for="mt-subtotal"]').click()
          assert.deepEqual(await sums(), expected)
          assert.equal(await table.locator('tbody:last-child tr:visible').count(), remaining.length)
          assert.equal(await page.locator('[data-write-label]').innerText(), picked)
          await capture(page, 'ticket-next-recount')
          await exclude.uncheck()
          assert.deepEqual(await sums(), totals)
          await page.setViewportSize({ width: 320, height: 610 })
          await page.goto(site + '/ticket')
          await page.goto(site + ticketPath(deck.pairs[1]) + '#mt-detail')
          assert.ok(await page.locator('#sources[open]').count())
          assert.ok((await page.locator('#mt-detail').boundingBox()).y < 120)
          await exclude.focus()
          await page.keyboard.press('Space')
          assert.deepEqual(await sums(), expected)
          await capture(page, 'ticket-recount-320')
        }
      }
      continue
    }
    await page.locator(action('write')).click()
    await page.locator('#mt-note').fill(note)
    assert.equal(await page.locator('#mt-compose h2').innerText(), pair.movies[1].name)
    await capture(page, 'ticket-compose-' + width)
    if (width === 320) {
      await page.goto(site + ticketPath(largest))
      await capture(page, 'ticket-long', true)
    }
  }
}

async function photo(page, dir, file, url) {
  await page.locator(action('save')).click()
  const img = page.locator('#mt-dialog img')
  await img.evaluate((el) => el.decode())
  const corners = await img.evaluate((el, cells) => {
    const canvas = document.createElement('canvas')
    canvas.width = el.naturalWidth
    canvas.height = el.naturalHeight
    const ctx = canvas.getContext('2d')
    ctx.drawImage(el, 0, 0)
    const square = ctx.getImageData(742, canvas.height - 434 + 66, 246, 246)
    const dark = (i, j) => square.data[4 * (246 * (i * 6 + 27) + j * 6 + 27)] < 108
    return cells ? cells.every((row, i) => row.every((on, j) => dark(i, j) === on)) : !dark(0, 0)
  }, url && inviteMatrix(url))
  assert.ok(corners, url ? 'Wrong invitation URL' : 'Finished mail must not contain a QR link')
  const [download] = await Promise.all([
    page.waitForEvent('download'), page.locator('#mt-dialog a[download]').click(),
  ])
  const path = join(dir, file + '.png')
  await download.saveAs(path)
  const bytes = await readFile(path)
  assert.equal(bytes.readUInt32BE(16), 1080)
  assert.ok(bytes.readUInt32BE(20) >= 1440)
  await page.locator('#mt-dialog button').first().click()
}

export async function checkMail({ page, site, capture, newPage, dir, catalog }) {
  const pair = ticketDeck(catalog.movie).pairs[0]
  await page.goto(site + '/ticket')
  await page.locator('[data-question="1"]').click()
  await page.locator(action('write')).click()
  await page.locator('#mt-note').fill(note)
  await page.locator(action('back')).click()
  await page.locator(action('write')).click()
  assert.equal(await page.locator('#mt-note').inputValue(), note)
  assert.equal(await page.locator('#mt-compose h2').innerText(), pair.movies[1].name)
  await capture(page, 'letter-compose')
  await page.locator('#mt-compose [type="submit"]').click()
  await page.waitForURL(/\/ticket\/to\/[\w-]{22}$/)
  const url = page.url()
  await page.locator(action('share')).click()
  assert.equal((await page.evaluate(() => window.lastShare)).url, url)
  assert.equal(await page.locator('.mt-written blockquote').innerText(), note)
  assert.ok(await page.locator(action('copy')).isVisible())
  await capture(page, 'letter-link')
  await page.evaluate(() => {
    Object.defineProperty(navigator, 'clipboard', {
      value: { writeText: async (text) => { window.copied = text } },
    })
  })
  await page.locator(action('copy')).click()
  assert.ok(await page.evaluate(() => window.copied === location.href))
  await photo(page, dir, 'letter-invitation', url)
  const guest = await newPage()
  const reader = await newPage(320, 660)
  await guest.goto(url)
  await guest.locator('[data-prompt="0"]').waitFor()
  const sealed = await guest.locator('main').innerText()
  for (const text of [note, ...pair.movies.map((m) => m.name)]) assert.ok(!sealed.includes(text))
  await capture(guest, 'letter-sealed')
  await guest.locator('[data-prompt="0"]').click()
  await guest.locator(action('answer')).waitFor()
  assert.ok((await guest.locator('h1').innerText()).includes('다른 쪽'))
  assert.ok((await guest.locator('.mt-lead p').innerText()).includes(pair.movies[0].name))
  await capture(guest, 'letter-different')
  await guest.locator(action('reselect')).click()
  await guest.locator('.mt-actions [data-mail="open"]').click()
  await guest.locator(action('answer')).waitFor()
  assert.equal(await guest.locator('.mt-written blockquote').innerText(), note)
  await guest.locator(action('reselect')).click()
  await guest.locator('[data-prompt="1"]').click()
  await guest.locator(action('answer')).waitFor()
  assert.ok((await guest.locator('h1').innerText()).includes('같은 쪽'))
  assert.ok(!await page.locator('.mt-reaction').count())
  await capture(guest, 'letter-received')
  await guest.locator(action('answer')).click()
  await guest.locator('#mt-note').fill(thanks)
  await guest.locator(action('omit')).click()
  assert.equal(await guest.locator('.mt-pick-reply').count(), 0)
  await guest.locator(action('reread')).click()
  await guest.locator(action('reselect')).click()
  await guest.locator('[data-prompt="0"]').click()
  await guest.locator(action('answer')).click()
  assert.equal(await guest.locator('#mt-note').inputValue(), thanks)
  await capture(guest, 'letter-answer')
  await guest.locator('#mt-answer [type="submit"]').click()
  await guest.locator('.mt-reply').waitFor()
  assert.deepEqual(await guest.locator('.mt-written blockquote').allTextContents(), [note, thanks])
  assert.equal(await guest.locator('.mt-opener').count(), 0)
  assert.equal(await guest.locator('.mt-reply blockquote + .mt-reaction').count(), 1)
  assert.deepEqual(await guest.locator('.mt-stub td').allTextContents(),
    [1, 0].flatMap((i) => [1, 0].map((j) => pair.questions[i].counts[j] + '번')))
  await capture(guest, 'letter-return')
  await reader.goto(url)
  await reader.locator(action('open')).click()
  await reader.getByText(/이 편지엔 이미/).waitFor()
  assert.ok(!(await reader.locator('body').innerText()).includes(thanks))
  await capture(reader, 'letter-other')
  await page.bringToFront()
  if (await page.locator(action('check')).count()) {
    await page.locator('.mt-manage summary').click()
    if (await page.locator(action('check')).isVisible()) await page.locator(action('check')).click()
  }
  await page.locator('.mt-reply').waitFor()
  assert.equal(await page.locator('.mt-reply blockquote').innerText(), thanks)
  await page.locator('.mt-reaction').waitFor()
  assert.equal(await page.locator('.mt-reaction').innerText(), await guest.locator('.mt-reaction').innerText())
  await capture(page, 'letter-replied')
  await photo(page, dir, 'letter-keepsake')
  await page.reload()
  await page.locator('.mt-reply').waitFor()
  await page.locator('.mt-inbox').click()
  await page.locator('.mt-list li').first().waitFor()
  await capture(page, 'letter-inbox')
  await page.locator('.mt-list li a').first().click()
  await page.locator('.mt-reply').waitFor()
  await guest.locator('.mt-manage summary').click()
  await guest.locator(action('retract')).click()
  await guest.locator(action('confirm')).click()
  await guest.locator(action('answer')).waitFor()
  await page.reload()
  await page.locator('.mt-manage summary').click()
  await page.locator(action('check')).waitFor()

  // Withhold the question after picking it. Only the reply should make the round trip.
  await guest.goto(url)
  await guest.locator('[data-prompt="0"]').click()
  await guest.locator(action('answer')).click()
  await guest.locator('#mt-note').fill(thanks)
  await guest.locator(action('omit')).click()
  const outgoing = guest.waitForRequest((req) => req.method() === 'POST' &&
    new URL(req.url()).pathname.startsWith('/api/ticket/') && req.postDataJSON().action === 'reply')
  await guest.locator('#mt-answer [type="submit"]').click()
  assert.equal((await outgoing).postDataJSON().question, null)
  await guest.locator('.mt-reply').waitFor()
  await page.reload()
  await page.locator('.mt-reply').waitFor()
  for (const p of [page, guest]) {
    assert.equal(await p.locator('.mt-reply blockquote').innerText(), thanks)
    assert.equal(await p.locator('.mt-reaction').count(), 0)
  }
  await capture(guest, 'letter-reply-only')
  await page.locator('.mt-manage summary').click()
  await page.locator(action('close')).click()
  await page.locator(action('confirm')).click()
  await page.locator('.mt-empty-list').waitFor()
  await capture(page, 'letter-empty')
  const incognito = await newPage(360, 710)
  await incognito.addInitScript(() => {
    for (const name of ['localStorage', 'sessionStorage'])
      Object.defineProperty(window, name, { get() { throw new Error('No browser storage') } })
    Object.defineProperty(navigator, 'share', { value: undefined })
    Object.defineProperty(navigator, 'clipboard', { value: undefined })
  })
  await incognito.goto(site + '/ticket')
  await incognito.locator(action('write')).click()
  await incognito.locator('#mt-note').fill('!!!')
  await incognito.locator('#mt-compose [type="submit"]').click()
  await incognito.locator('[data-error]').waitFor()
  await incognito.locator('#mt-note').fill(note)
  await incognito.locator('#mt-compose [type="submit"]').click()
  await incognito.locator('.mt-warning').waitFor()
  await incognito.locator(action('copy')).click()
  assert.equal(await incognito.locator('#mt-dialog input').inputValue(), incognito.url())
  await incognito.locator(action('dismiss')).click()
  await incognito.locator('.mt-manage summary').click()
  await incognito.locator(action('close')).click()
  await incognito.locator(action('confirm')).click()
  await incognito.locator('.mt-empty-list').waitFor()
}
