// Optional, isolated browser rehearsal with real saved measurements. No external requests.
import { createRequire } from 'node:module'
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { once } from 'node:events'
import { join } from 'node:path'
import assert from 'node:assert/strict'
import { openRooms } from '../rooms.js'
import { readIndex } from '../sync.js'
import { makeServer } from '../server.js'
import { createCatalog } from '../match.js'
import { movieNight } from '../findings.js'
import { selectBill, countPairs, matchOrder } from '../public/bill.js'
import { programUrl } from '../public/program.js'
const require = createRequire(import.meta.url)
const engine = process.argv.includes('--webkit') ? 'webkit' : 'chromium'
const pw = require(process.env.PW || 'playwright-core')
const dir = process.env.QA_OUTPUT || 'output/journey/' + engine
await mkdir(dir, { recursive: true })
const snapshot = await readIndex()
if (!snapshot) throw new Error('Run npm run sync first.')
const catalog = createCatalog(snapshot)
const night = movieNight(catalog.movie)
if (!night) throw new Error('No pairwise movie gap in this measurement.')
const { qs, plans } = night
const rooms = openRooms(':memory:')
const port = Number(process.env.QA_PORT || 39848)
const site = 'http://127.0.0.1:' + port
const server = makeServer({ catalog: () => catalog, snapshot }, rooms, site)
server.listen(port, '127.0.0.1')
await once(server, 'listening')
const errors = []
const act = (p, a) =>
  p
    .locator('[data-action="' + a + '"]')
    .first()
    .click()
const click = (p, name) => p.locator('[data-bill-act="' + name + '"]').click()
const names = async (p) => (await p.locator('.slots h3').allTextContents()).map((s) => s.trim())
const billNames = (dates) => dates.map((d) => d.name)
async function capture(p, name) {
  await p.evaluate(async () => {
    await document.fonts.ready
    await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(() => resolve())))
  })
  const issues = await p.evaluate(() => {
    const selection =
      'header nav,.programme,.show-slot,.programme-actions,.seen-tools,.slots,.keep,.saved-line,.order-times,.decision-content,button.btn,dialog[open],main h1,.category-list,.demo-films,.demo-meta,.demo-actions,.demo-finding,.demo-finding a,.demo-chapters button,.demo-downloads li,#script dd'
    return [...document.querySelectorAll(selection), document.documentElement]
      .filter((el) => el.clientWidth > 0 && el.scrollWidth > el.clientWidth + 2)
      .map((el) => [
        el.className || el.tagName,
        el.scrollWidth - el.clientWidth,
        el.textContent.slice(0, 44),
      ])
  })
  // Avoid the WebKit screenshotter's inline style injection under strict CSP.
  if (engine === 'chromium') await p.screenshot({ path: join(dir, name + '.png'), animations: 'disabled' })
  if (issues.length) errors.push({ name, issues })
}
let browser
try {
  browser = await pw[engine].launch({
    headless: true,
    ...(engine === 'chromium'
      ? {
          executablePath: process.env.CHROME,
          args: ['--disable-background-networking', '--disable-gpu', '--mute-audio'],
        }
      : {}),
  })
  async function tab(width, height) {
    const p = await browser.newPage({
      viewport: { width, height },
      isMobile: width < 600,
      hasTouch: width < 600,
      locale: 'ko-KR',
      timezoneId: 'Asia/Seoul',
      acceptDownloads: true,
    })
    p.setDefaultTimeout(11500)
    p.on('pageerror', (e) => errors.push([p.url(), String(e)]))
    p.on('console', (msg) => {
      if (msg.text().includes('Content Security Policy')) errors.push([p.url(), msg.text()])
    })
    // Include this page's blob URLs for WebKit's built-in video controls.
    await p.route('**/*', (r) =>
      new URL(r.request().url()).origin === site ? r.continue() : r.abort()
    )
    await p.addInitScript(() =>
      Object.defineProperty(navigator, 'share', {
        configurable: true,
        value: async (data) => {
          window.lastShare = data
        },
      })
    )
    return p
  }
  const a = await tab(390, 844)
  const b = await tab(375, 667)
  const c = await tab(320, 568)
  const openHome = async (p) => {
    await p.goto(site + '/weekend')
    await p.waitForSelector('.movie-night')
  }
  const confirm = async (p) => p.locator('dialog[open] button[value="yes"]').click()
  const saved = (p, key) =>
    p
      .locator('[data-saved-act="' + key + '"]')
      .first()
      .click()
  const getFile = async (p, cb) => {
    const download = p.waitForEvent('download')
    await cb()
    return readFile(await (await download).path(), 'utf8')
  }
  const part = process.env.QA_PART
  const first = selectBill({ topic: { questions: qs.map((slug) => ({ slug })) }, plans })
  const initial = billNames(first.dates)
  const custom = billNames(selectBill(first.bill, { keep: qs[1], reversed: true }).dates)
  if (!part || part === 'home') {
    const actions = []
    for (const [width, height] of [
      [320, 568],
      [360, 740],
      [375, 667],
      [390, 844],
      [430, 932],
      [600, 800],
      [608, 840],
      [768, 1024],
      [850, 710],
      [1024, 768],
      [1360, 920],
    ]) {
      const screen = await tab(width, height)
      await openHome(screen)
      await capture(screen, 'home-' + width)
      const visible = await screen.evaluate(() => {
        const header = document.querySelector('.arcade-bar')
        const jump = document.querySelector('.vote-jump')
        const brand = header.querySelector('.one-logo')
        return [
          header.offsetHeight,
          brand.getBoundingClientRect().top,
          jump.getBoundingClientRect().bottom,
          innerHeight,
        ]
      })
      assert.ok(visible[1] > 3 && visible[2] < visible[3], width + ' ' + visible)
      assert.ok(
        await screen
          .locator('.featured .keep button,.featured .programme-actions button')
          .evaluateAll((list) => list.every((b) => b.offsetHeight >= 43))
      )
      actions.push([width, height])
      await screen.context().close()
    }
    await a.setViewportSize({ width: 390, height: 844 })
    await openHome(a)
    await a.locator('.pass-summary').click()
    await a.locator('#player-pass[open]').waitFor()
    assert.equal(await a.locator('#player-pass').evaluate((el) => getComputedStyle(el).color),
      'rgb(23, 27, 36)')
    await capture(a, 'weekend-pass')
    await a.locator('[data-close-pass]').click()
    assert.deepEqual(await names(a), initial)
    await click(a, 'seen')
    const which = first.dates.findIndex(
      (d) => countPairs([plans.find((p) => p.both.includes(first.keep))], [d.slug]) > 0
    )
    const index = Math.max(0, which)
    await a.locator('[data-skip="' + index + '"]').click()
    await a.locator('[data-bill-act=undo-seen]').waitFor()
    assert.ok(!(await names(a)).includes(initial[index]))
    assert.ok(
      (await a.locator('#available-count').innerText()).includes(
        countPairs(plans, [first.dates[index].slug]) + '쌍'
      )
    )
    await capture(a, 'seen')
    await click(a, 'undo-seen')
    assert.deepEqual(await names(a), initial)
    await a.locator('[data-keep="' + qs[1] + '"]').click()
    await click(a, 'reverse')
    assert.deepEqual(await names(a), custom)
    await a.locator('.change-ours').click()
    await a.waitForSelector('.results [data-bill]')
    assert.deepEqual(await names(a), custom)
    assert.equal(await a.locator('[aria-pressed=true][data-keep]').getAttribute('data-keep'), qs[1])
    await capture(a, 'changed')
    await a.locator('.results [data-bill]').scrollIntoViewIfNeeded()
    await capture(a, 'alternative')
    await click(a, 'save')
    await act(a, 'more')
    await a.locator('dialog [data-q="' + qs[1] + '"]').click()
    await a.locator('dialog [data-action=submit-pick]').click()
    await a.locator('#modal').waitFor({ state: 'hidden' })
    assert.deepEqual(await names(a), custom)
    await click(a, 'save')
    await a.goto(site + '/mine')
    await a.waitForSelector('.saved-line')
    assert.equal(await a.locator('.saved-line').count(), 2)
    assert.match(await a.locator('.saved-line .small-date').first().innerText(), /4명/)
    await saved(a, 'next')
    await a.goto(site + '/weekend')
    await a.waitForSelector('.saved-line')
    assert.equal(await a.locator('.movie-night').isVisible(), false)
    assert.ok((await a.locator('.saved-line h3').innerText()).includes(custom[1]))
    await capture(a, 'return')
    await saved(a, 'share')
    const sent = await a.evaluate(() => window.lastShare)
    assert.match(sent.text, /남은 약속/)
    assert.doesNotMatch(sent.text, /이번에는/)
    assert.equal(new URL(sent.url).searchParams.get('size'), '4')
    await b.goto(sent.url)
    assert.deepEqual(await names(b), custom)
    assert.deepEqual(await b.locator('.when').allTextContents(), ['완료', '남은 약속'])
    assert.equal(await b.locator('[data-bill-act=reverse]').count(), 0)
    await capture(b, 'received')
    await click(b, 'save')
    await b.goto(site + '/mine')
    await saved(b, 'calendar')
    const one = await getFile(b, () => b.locator('.plan-dates button').first().click())
    assert.equal((one.match(/BEGIN:VEVENT/g) || []).length, 1)
    assert.ok(one.includes(custom[1]))
    await saved(b, 'next')
    await saved(b, 'share')
    assert.match((await b.evaluate(() => window.lastShare)).text, /두 번 다 함께/)
    await b.goto(site + '/weekend')
    await b.waitForSelector('[data-bill-act=undo-seen]')
    assert.ok((await names(b)).every((n) => !custom.includes(n)))
    await capture(b, 'finished')
    await b.goto(site + '/mine')
    await b.waitForSelector('.saved-line')
    await saved(b, 'undo')
    await saved(b, 'remove')
    await confirm(b)
    console.log('VIEWPORTS', JSON.stringify(actions), 'SAVED', custom)
  }
  if (!part || part === 'filmorder') {
    const p = await tab(390, 844)
    const savedPlans = () => p.evaluate(() => localStorage.getItem('igyeon:programs:1'))
    await openHome(p)
    await click(p, 'save')
    await p.waitForFunction(() => !!localStorage.getItem('igyeon:programs:1'))
    const before = await savedPlans()
    const films = ['극한직업', '기생충']
    await p.goto(site + '/demo/night')
    await p.locator('.demo-actions a[href="/weekend#movie-night"]').click()
    await p.locator('.movie-night[data-film-order]').waitFor()
    if (night.family && matchOrder(plans, films)) {
      assert.equal(await p.locator('.movie-night').getAttribute('data-film-order'), 'available')
      assert.deepEqual(await names(p), films)
      assert.match(await p.locator('[data-keep][aria-pressed=true]').innerText(), /한국 명작/)
      await capture(p, 'film-order')
      await click(p, 'reverse')
      assert.deepEqual(await names(p), [...films].reverse())
      await p.locator('[data-restore-film]').click()
      assert.deepEqual(await names(p), films)
      assert.ok(await p.locator('[data-restore-film]').isHidden())
      await p.locator('[data-film-calendar]').click()
      assert.equal(await p.locator('.plan-dates [name=day]').count(), 2)
      await capture(p, 'film-calendar')
      const ics = await getFile(p, () => p.locator('.plan-dates button[type=submit]').click())
      assert.equal(ics.match(/BEGIN:VEVENT/g)?.length, 2)
      assert.ok(ics.includes(films[0]) && ics.indexOf(films[1]) > ics.indexOf(films[0]))
    } else {
      assert.equal(await p.locator('.movie-night').getAttribute('data-film-order'), 'unavailable')
      assert.match(await p.locator('[data-film-week]').innerText(), /같은 조합이 없어/)
    }
    assert.equal(await savedPlans(), before)
    await p.context().close()
    console.log('FILM order, calendar and saved plans OK')
  }
  if (!part || part === 'order') {
    if (part) await openHome(a)
    else {
      await a.locator('#new-example').click()
      while (await a.locator('[data-bill-act=undo-seen]').count()) await click(a, 'undo-seen')
    }
    await a.locator('[data-keep="' + qs[1] + '"]').click()
    await click(a, 'reverse')
    await click(a, 'share')
    const invite = await a.evaluate(() => window.lastShare)
    assert.ok(!invite.url.includes('/r/'))
    await b.goto(invite.url)
    assert.deepEqual(await names(b), custom)
    await act(b, 'start-order')
    await confirm(b)
    await b.waitForSelector('.invitation')
    const firstRoom = b.url()
    assert.ok(firstRoom.includes('/r/'))
    assert.deepEqual(await names(b), custom)
    for (const p of [a, c]) {
      await p.goto(firstRoom)
      await act(p, 'join-order')
      await p.waitForSelector('.room-controls')
    }
    for (const p of [a, b, c]) {
      await p.waitForSelector('.order-vote')
      assert.deepEqual(await names(p), custom)
      assert.match(await p.locator('.order-vote').innerText(), /0\/3/)
    }
    await act(b, 'vote-order')
    await click(c, 'reverse')
    await act(c, 'vote-order')
    await c.reload()
    await c.waitForSelector('[data-action=vote-order][aria-pressed=true]')
    assert.deepEqual(await names(c), [...custom].reverse())
    await a.waitForSelector('[data-action="inspect-order"][data-index="1"]')
    await capture(a, 'split')
    await act(a, 'vote-order')
    await c.waitForFunction(
      () =>
        document.querySelectorAll('[data-action=inspect-order]').length === 2 &&
        [...document.querySelectorAll('[data-action=inspect-order]')].some((b) =>
          b.textContent.includes('2명')
        )
    )
    const desired = c.locator('[data-action=inspect-order]').filter({ hasText: '2명' })
    await desired.click()
    assert.deepEqual(await names(c), custom)
    await act(c, 'vote-order')
    for (const p of [a, b, c]) {
      await p.waitForSelector('.is-final .order-times')
      assert.deepEqual(await p.locator('.when').allTextContents(), ['첫 약속', '둘째 약속'])
      assert.deepEqual(await names(p), custom)
      assert.equal(await p.locator('[data-bill-act=reverse]').count(), 0)
    }
    await click(a, 'share')
    const undated = await a.evaluate(() => window.lastShare.url)
    assert.ok(new URL(undated).searchParams.has('receipt') && !new URL(undated).searchParams.has('at'))
    const receiver = await tab(375, 667)
    await receiver.goto(undated)
    assert.deepEqual(await receiver.locator('.when').allTextContents(), ['첫 약속', '둘째 약속'])
    await capture(receiver, 'agreed-undated')
    await receiver.context().close()
    await act(b, 'order-times')
    await b.locator('.plan-dates button[type=submit]').click()
    await b.waitForSelector('[data-action=order-download]')
    await a.waitForSelector('[data-action=order-download]')
    await c.waitForSelector('[data-action=order-download]')
    const file = await getFile(c, () => act(c, 'order-download'))
    assert.equal((file.match(/BEGIN:VEVENT/g) || []).length, 2)
    for (const value of custom) assert.ok(file.includes(value))
    assert.ok(file.indexOf(custom[0]) < file.indexOf(custom[1]))
    for (const p of [a, b, c]) {
      await p.reload()
      await p.waitForSelector('.is-final .order-times')
      await p.evaluate(() => scrollTo(0, 0))
      await capture(p, 'decided-' + p.viewportSize().width)
      await p.locator('.order-times').scrollIntoViewIfNeeded()
      await capture(p, 'calendar-' + p.viewportSize().width)
    }
    await click(a, 'share')
    const confirmed = await a.evaluate(() => window.lastShare)
    assert.doesNotMatch(confirmed.text, /정할까요/)
    assert.match(confirmed.text, /전원 동의/)
    for (const q of qs) assert.ok(confirmed.text.includes('/q/' + q))
    assert.ok(confirmed.text.includes('/e/') && confirmed.text.includes('오후'))
    assert.ok(!confirmed.url.includes('/r/'))
    const reader = await tab(390, 844)
    await reader.goto(confirmed.url)
    assert.equal(await reader.locator('meta[property="og:url"]').getAttribute('content'), confirmed.url)
    assert.ok(custom.every((n) => confirmed.text.includes(n)))
    assert.equal(await reader.locator('.slot-time').count(), 2)
    assert.equal(await reader.locator('[data-action="start-order"]').count(), 0)
    assert.deepEqual(await names(reader), custom)
    const imageUrl = await reader.locator('meta[property="og:image"]').getAttribute('content')
    assert.ok(imageUrl.startsWith(site + '/pair-cover/'))
    const poster = await (await reader.request.get(imageUrl)).body()
    assert.equal(poster.readUInt32BE(16), 1200)
    await writeFile(join(dir, 'receipt-cover.png'), poster)
    await capture(reader, 'receipt')
    const secondFile = await getFile(reader, () => click(reader, 'download'))
    assert.equal((secondFile.match(/BEGIN:VEVENT/g) || []).length, 2)
    const pending = reader.waitForEvent('download')
    await click(reader, 'card')
    await (await pending).saveAs(join(dir, 'decision-card.png'))
    await click(reader, 'save')
    await reader.goto(site + '/mine')
    await reader.waitForSelector('.saved-line')
    await saved(reader, 'next')
    await saved(reader, 'share')
    const sent = await reader.evaluate(() => window.lastShare)
    assert.match(sent.text, /남은 약속/)
    assert.match(sent.text, /전원 동의/)
    assert.equal(new URL(confirmed.url).searchParams.get('at'), new URL(sent.url).searchParams.get('at'))
    assert.equal((await reader.goto(sent.url)).status(), 200)
    const remaining = await getFile(reader, () => click(reader, 'download'))
    assert.equal((remaining.match(/BEGIN:VEVENT/g) || []).length, 1)
    assert.ok(remaining.includes(custom[1]))
    await reader.context().close()
    await c.goto(site + '/weekend')
    await c.waitForSelector('#resume[data-agreed] a')
    const resumeTitle = await c.locator('#resume b').innerText()
    assert.ok(custom.every((n) => resumeTitle.includes(n)))
    assert.equal(await c.locator('.movie-night').isVisible(), false)
    assert.ok(
      await c.locator('.arcade-bar .one-logo').evaluate((el) => el.getBoundingClientRect().top > 5 && el.clientHeight < 46)
    )
    await capture(c, 'resume-320')
    console.log('ROOM', custom, 'Different order → unanimous → two shared times → both downloaded')
  }
  if (!part || part === 'modal') {
    await a.goto(site + '/try/movie')
    await act(a, 'edit')
    await a.route(
      '**/api/picks/**',
      async (r) => {
        await new Promise((resolve) => setTimeout(resolve, 2900))
        await r.abort()
      },
      { times: 1 }
    )
    await a.locator('dialog [data-action=item-tab]').click()
    const clear = a.locator('dialog [data-action=clear-item]')
    if (await clear.isVisible()) await clear.click()
    await a.waitForSelector('dialog .dialog-status:not([hidden])')
    await capture(a, 'modal-delay')
    await a.waitForSelector('dialog [data-action=retry-search]')
    await capture(a, 'modal-retry')
    await act(a, 'retry-search')
    await a.waitForSelector('dialog .search-list')
    await a.locator('#query').fill('이런제목은없어요1234567')
    await a.waitForSelector('dialog .empty-state')
    await capture(a, 'modal-empty')
    await a.locator('dialog [data-action=cancel]').first().click()
    const url = new URL('/try/movie', site)
    for (const q of qs) url.searchParams.append('p', q)
    url.searchParams.set('together', '1')
    await c.goto(url.href)
    await act(c, 'decide-order')
    await confirm(c)
    await c.waitForSelector('.is-final .order-times')
    await act(c, 'order-times')
    await c.locator('.plan-dates button[type=submit]').click()
    await c.waitForSelector('[data-action=order-download]')
    await act(c, 'reconsider')
    await c.waitForSelector('[data-action=decide-order]')
    console.log('LOCAL decision, calendar and revision. MODAL delayed, retry and empty.')
  }
  if (!part || part === 'recovery') {
    // A filter veto changes the proposed pair, not the set of questions.
    await a.goto(site + '/try/outing?case=night')
    const old = await names(a)
    const exclude = a.locator('.candidate [data-action=exclude]').first()
    await exclude.click()
    await a.waitForSelector('[data-action=restore]')
    const proposed = await names(a)
    assert.equal(proposed.length, 2)
    assert.notDeepEqual(proposed, old)
    await click(a, 'share')
    const sent = await a.evaluate(() => window.lastShare)
    await b.goto(sent.url)
    assert.deepEqual(await names(b), proposed)
    await act(b, 'start-order')
    await confirm(b)
    await b.waitForSelector('.invitation')
    assert.deepEqual(await names(b), proposed)
    await a.goto(site + '/try/movie')
    await act(a, 'edit')
    await act(a, 'item-tab')
    const selected = a.locator('dialog [data-action=clear-item]')
    if (await selected.isVisible()) await selected.click()
    await a.waitForSelector('dialog .search-list')
    await a.route(
      '**/api/picks/**',
      (r) => r.fulfill({ status: 409, json: { reason: 'week_changed', error: '이번 주 AI 추천이 바뀌었어요.' } }),
      { times: 1 }
    )
    const title = first.dates[0].name
    await a.locator('#query').fill(title)
    await a.waitForSelector('[data-action=refresh-search]')
    await act(a, 'refresh-search')
    await a.waitForSelector('dialog .search-list')
    assert.equal(await a.locator('#query').inputValue(), title)
    const submit = a.locator('dialog [data-action=submit-pick]')
    assert.ok(await submit.isDisabled())
    assert.equal(await a.locator('dialog #selection a').count(), 0)
    await capture(a, 'refreshed')
    const filmChoice = a
      .locator('dialog .search-list [data-action=item]')
      .filter({ hasText: title })
      .first()
    await filmChoice.click()
    const reason = first.dates[0].evidence[0].q
    await a.locator('dialog [data-action=reason][data-q="' + reason + '"]').click()
    assert.ok(await submit.isEnabled())
    assert.ok((await a.locator('dialog #selection a').getAttribute('href')).endsWith('/q/' + reason))
    await submit.click()
    await a.locator('#modal').waitFor({ state: 'hidden' })
    assert.ok((await a.locator('.opinion').first().getAttribute('aria-label')).includes(title))
    await capture(a, 'refreshed-choice')
    await a.goto(site + '/weekend')
    if (!part) {
      await a.waitForSelector('#resume[data-agreed]')
      await a.locator('#new-example').click()
    }
    await act(a, 'start-order')
    await confirm(a)
    await a.waitForSelector('.invitation')
    await c.goto(a.url())
    await act(c, 'join-order')
    await c.waitForSelector('.room-controls')
    await a.reload()
    await act(a, 'resize')
    await act(a, 'less')
    await act(a, 'save-size')
    await a.waitForSelector('.order-vote')
    await act(a, 'vote-order')
    await a.waitForSelector('[data-action=vote-order][aria-pressed=true]')
    await c.reload()
    await act(c, 'vote-order')
    await c.waitForSelector('.is-final')
    assert.match(await c.locator('.decision-context').innerText(), /2명 모두 동의/)
    await capture(c, 'resized')
    console.log('RECOVERY vetoed outing shared and voted, 409 search recovers, party 3 → 2 ratified')
  }
  if (!part || part === 'regular') {
    await a.goto(site + '/new/movie')
    await act(a, 'next')
    await a.locator('[data-q="' + qs[0] + '"]').click()
    await act(a, 'submit-pick')
    await a.waitForSelector('.invitation')
    for (const [i, p] of [b, c].entries()) {
      await p.goto(a.url())
      await p.locator('[data-q="' + qs[i + 1] + '"]').click()
      await act(p, 'submit-pick')
      await p.waitForSelector('.room-controls')
    }
    for (const p of [a, b, c]) {
      await p.waitForSelector('.order-vote')
      await p.locator('[data-keep="' + qs[0] + '"]').click()
      await click(p, 'reverse')
      await act(p, 'vote-order')
    }
    for (const p of [a, b, c]) {
      await p.waitForSelector('.is-final .order-times')
      assert.deepEqual(await names(p), [...initial].reverse())
    }
    console.log('STANDARD room with 3 different personal choices → reverse order agreed')
  }
  if (!part || part === 'paths') {
    for (const path of [
      '/topics',
      '/topic/movie',
      '/c/content-film-korean',
      '/q/' + qs[0],
      '/e/movie/' + first.dates[0].slug,
      '/join',
      '/new/game',
      '/discover',
      '/try/outing?case=night',
      '/try/game',
      '/try/trip',
    ]) {
      await c.goto(site + path)
      await capture(c, 'path-' + encodeURIComponent(path))
    }
    await c.goto(site + '/try/outing?case=night')
    if (await c.locator('[data-action=swap]').count()) {
      await act(c, 'swap')
      await c.waitForSelector('.change-sources')
      await capture(c, 'change-dialog')
      await confirm(c)
      await c.waitForSelector('.candidate.first')
    }
    await c.goto(site + '/try/movie')
    await act(c, 'compare')
    await c.waitForSelector('.compare-table')
    await capture(c, 'compare')
    await c.locator('dialog [data-action=cancel]').first().click()
    await c.goto(site + '/arcade')
    await c.setViewportSize({ width: 400, height: 820 })
    const initialHeight = await c
      .locator('.arcade-bar')
      .evaluate((el) => el.getBoundingClientRect().height)
    await c.evaluate(() => document.documentElement.style.setProperty('zoom', '1.25'))
    assert.ok(
      (await c.locator('.arcade-bar').evaluate((el) => el.getBoundingClientRect().height)) > initialHeight
    )
    assert.equal(await c.evaluate(() => parseFloat(getComputedStyle(document.documentElement).zoom)), 1.25)
    await capture(c, 'enlarged')
    for (const width of [320, 375, 390, 430]) {
      await c.setViewportSize({ width, height: 820 })
      const headerFits = await c.locator('.arcade-bar').evaluate((header) => {
        const rect = (selector) => header.querySelector(selector).getBoundingClientRect()
        const brand = rect('.one-logo')
        const join = rect('.head-invite')
        return brand.width >= 60 && brand.right <= join.x &&
          rect('.pass-summary').right <= document.documentElement.clientWidth
      })
      assert.ok(headerFits, 'header at 125% on ' + width)
    }
    console.log('PATHS 11 public routes, vote comparison, condition change and 125% scale')
  }
  if ((!part && !process.env.QA_SKIP_VIDEO) || part === 'movie') {
    async function checkChapterCaption(page, start) {
      await page.waitForFunction((at) => {
        const v = document.querySelector('video')
        return !v.seeking && v.currentTime >= at + 0.15 && v.textTracks[0].activeCues?.length > 0
      }, start)
      const active = await page.locator('video').evaluate((v) =>
        Array.from(v.textTracks[0].activeCues, (cue) => [cue.startTime, cue.line, cue.snapToLines]))
      assert.deepEqual(active, [[start, 2, false]])
    }
    await a.goto(site + '/arcade')
    assert.equal(await a.locator('video').count(), 0)
    await a.locator('.watch-demo').click()
    for (const [path, name, expected] of [
      ['/demo', 'quiz', [1920, 1080, 46, 22]],
      ['/demo/ticket', 'ticket', [1920, 1080, 30, 13]],
      ['/demo/duo', 'duo', [1920, 1080, 46, 22]],
      ['/demo/arcade', 'feature', [1920, 1080, 60, 32]],
      ['/demo/short', 'short', [1080, 1920, 15, 7]],
      ['/demo/night', 'night', [1920, 1080, 36, 18]],
    ]) {
      if (path !== '/demo') await a.locator(`.demo-films [href="${path}"]`).click()
      await a.waitForURL(site + path)
      const v = a.locator('.demo-player video')
      await a.waitForFunction(() => document.querySelector('video')?.readyState >= 1)
      assert.equal(await v.evaluate((video) => video.paused), true)
      await a.locator('.play-cover').waitFor()
      assert.equal(await a.locator('.demo-films [aria-current]').getAttribute('href'), path)
      for (const [width, height] of [[320, 568], [1366, 850], [390, 844]]) {
        await a.setViewportSize({ width, height })
        await capture(a, `film-${name}-${width}`)
      }
      const toggle = a.locator('#film-captions')
      await toggle.waitFor()
      if (await toggle.getAttribute('aria-pressed') === 'true') await toggle.click()
      await toggle.click()
      assert.equal(await v.evaluate((video) => video.textTracks[0].mode), 'showing')
      assert.equal(await toggle.getAttribute('aria-pressed'), 'true')
      assert.equal(await v.evaluate((video) => video.paused), true)
      await act(a, 'play-film')
      await a.waitForFunction(() => document.querySelector('video').currentTime > 0)
      assert.equal(await a.locator('.play-cover').isVisible(), false)
      assert.equal(await v.evaluate((video) => video.controls), true)
      const scenes = a.locator('[data-action=play-chapter]')
      const hasApiChapter = ['feature', 'quiz', 'ticket'].includes(name)
      const chapter = hasApiChapter ? scenes.filter({ hasText: 'GenRank API' }) : scenes.nth(1)
      await chapter.click()
      const start = await chapter.getAttribute('data-start')
      await a.locator(`[data-action=play-chapter][data-start="${start}"][aria-current=step]`).waitFor()
      await checkChapterCaption(a, Number(start))
      await v.evaluate((video) => video.pause())
      assert.ok(Math.abs(await v.evaluate((video) => video.currentTime) - Number(start)) < 2)
      await a.locator('#script summary').click()
      await capture(a, `film-${name}-script`)
      const last = a.locator('[data-action=play-scene]').last()
      const seconds = Number(await last.getAttribute('data-start'))
      await last.click()
      await a.waitForFunction((sec) => document.querySelector('video').currentTime >= sec, seconds)
      const details = await v.evaluate(async (video) => {
        const captions = video.textTracks[0]
        if (captions.mode !== 'showing') throw new Error('Korean captions disabled on seek')
        const track = video.querySelector('track')
        if (track.readyState !== 2)
          await new Promise((resolve, reject) => {
            track.addEventListener('load', resolve, { once: true })
            track.addEventListener('error', reject, { once: true })
          })
        return [video.videoWidth, video.videoHeight, Math.round(video.duration), captions.cues.length]
      })
      assert.deepEqual(details, expected)
      if (hasApiChapter) {
        const cue = await v.evaluate((video) => Array.from(video.textTracks[0].cues)
          .find((entry) => entry.text.includes('GenRank API'))?.startTime)
        assert.equal(cue, Number(start))
      }
      await toggle.click()
      assert.equal(await v.evaluate((video) => video.textTracks[0].mode), 'disabled')
      await v.evaluate((video) => { video.textTracks[0].mode = 'showing' })
      await a.locator('#film-captions[aria-pressed="true"]').waitFor()
      assert.equal(await a.locator('.demo-cc-error').isVisible(), false)
      assert.equal(await a.locator('.demo-error').isVisible(), false)
      const href = await a.locator('#downloads a[download$=".vtt"]').first().getAttribute('href')
      assert.equal(href, await v.locator('track').getAttribute('src'))
      await v.evaluate((video) => video.pause())
      if (name === 'ticket') {
        await a.locator('.demo-actions .primary').click()
        await a.waitForURL(site + '/ticket')
        await a.locator('.mt-footer a[href="/demo/ticket"]').click()
        await a.waitForURL(site + path)
      }
      console.log('FILM', path, 'play, seek, captions', details)
    }
    await c.goto(site + '/demo/arcade?t=13')
    const preview = c.locator('.play-cover')
    await preview.waitFor()
    assert.equal(await preview.innerText(), '0:13부터 재생')
    assert.ok(await c.locator('video').evaluate((v) => v.paused && v.currentTime === 0))
    assert.match(await c.locator('.demo-chapters [aria-current=step]').innerText(), /GenRank API/)
    await capture(c, 'film-feature-genrank')
    const button = c.locator('#film-captions')
    if (await button.getAttribute('aria-pressed') !== 'true') await button.click()
    await preview.tap()
    await checkChapterCaption(c, 13.714)
    await c.locator('[data-action=play-chapter]').first().tap()
    await checkChapterCaption(c, 0)
    await c.locator('video').evaluate((v) => v.pause())
    await c.goto(site + '/demo?t=999')
    await preview.waitFor()
    assert.equal(await preview.innerText(), '재생')
    console.log('FILM chapter link, single active caption, restart and invalid start OK')
  }
  if (!part || part === 'memory' || part === 'saved') {
    const p = await tab(390, 844)
    const days = p.locator('.plan-dates input[name=day]')
    const submit = p.locator('.plan-dates button[type=submit]').first()
    const sent = async () => {
      await saved(p, 'share')
      return p.evaluate(() => window.lastShare)
    }
    await openHome(p)
    await click(p, 'share')
    assert.ok(
      (await p.evaluate(() => window.lastShare.text)).includes(
        '‘' + (await p.locator('button[data-keep][aria-pressed=true]').innerText()) + '’'
      )
    )
    await click(p, 'save')
    await p.goto(site + '/mine')
    await saved(p, 'calendar')
    await p.evaluate(() => {
      const original = Storage.prototype.setItem
      Storage.prototype.setItem = function (k, v) {
        if (k === 'igyeon:programs:1' && !window.allowStorage)
          throw new DOMException('Full', 'QuotaExceededError')
        return original.call(this, k, v)
      }
    })
    const starts = await days.evaluateAll((inputs) => inputs.map((x) => x.value))
    const fileFallback = p.locator('[data-export-only]')
    await submit.click()
    await fileFallback.waitFor()
    assert.match(await p.locator('.dialog-feedback').innerText(), /저장하지 못/)
    assert.deepEqual(await days.evaluateAll((inputs) => inputs.map((x) => x.value)), starts)
    await capture(p, 'storage-full')
    const file = await getFile(p, () => fileFallback.click())
    assert.equal((file.match(/BEGIN:VEVENT/g) || []).length, 2)
    assert.ok(!new URL((await sent()).url).searchParams.has('at'))
    await saved(p, 'calendar')
    await submit.click()
    await fileFallback.waitFor()
    await p.evaluate(() => (window.allowStorage = true))
    await getFile(p, () => submit.click())
    const original = await sent()
    const times = new URL(original.url).searchParams.get('at')
    assert.ok(times)
    await p.goto(site + '/weekend')
    await p.locator('#new-example').click()
    await click(p, 'save')
    await p.goto(site + '/mine')
    assert.equal(new URL((await sent()).url).searchParams.get('at'), times)
    const changed = new URL(original.url)
    changed.searchParams.set('at', times.replace(/\.120$/, '.60'))
    await p.goto(changed.href)
    await click(p, 'save')
    await p.waitForSelector('dialog form.confirm')
    assert.match(await p.locator('.confirm').innerText(), /시간/)
    await capture(p, 'replace-time')
    await p.locator('dialog button[value=no]').click()
    await p.goto(site + '/mine')
    assert.equal(new URL((await sent()).url).searchParams.get('at'), times)
    await saved(p, 'next')
    const one = await sent()
    await saved(p, 'next')
    await p.goto(one.url)
    await click(p, 'save')
    await p.goto(site + '/mine')
    assert.equal(new URL((await sent()).url).searchParams.get('step'), '2')
    await saved(p, 'remove')
    await confirm(p)
    await p.locator('#programs .saved-line').waitFor({ state: 'detached' })
    await openHome(p)
    assert.deepEqual(await names(p), initial)
    await click(p, 'save')
    await p.goto(site + '/mine')
    await saved(p, 'next')
    await saved(p, 'calendar')
    assert.equal(await days.count(), 1)
    const duration = p.locator('select[name=minutes]')
    assert.ok(await duration.isEnabled())
    await duration.selectOption('60')
    await getFile(p, () => submit.click())
    const after = await sent()
    assert.match(new URL(after.url).searchParams.get('at'), /^0\.\d+\.60$/)
    await p.goto(after.url)
    await capture(p, 'remaining-date')
    assert.match(await p.locator('.slots').innerText(), /저장한 날짜가 없어요/)
    const recovered = await getFile(p, () => click(p, 'download'))
    assert.equal((recovered.match(/BEGIN:VEVENT/g) || []).length, 1)
    assert.ok(recovered.replaceAll(/\r\n /g, '').includes('SUMMARY:' + initial[1] + ' · THE ONE'))
    await p.context().close()
    console.log(
      'MEMORY full storage → download-only and retry. Dates retained on re-save, replace cancelled, progress 2 preserved over an older 1. Second date shared alone.'
    )
  }
  if (!part || part === 'history' || part === 'saved') {
    const p = await tab(375, 667)
    const programs = () => p.evaluate(() => JSON.parse(localStorage.getItem('igyeon:programs:1')))
    await openHome(p)
    assert.deepEqual(await p.locator('.when').allTextContents(), ['이번 주', '다음 주'])
    await click(p, 'share')
    const proposal = await p.evaluate(() => window.lastShare.url)
    await p.goto(proposal)
    assert.deepEqual(await p.locator('.when').allTextContents(), ['첫 약속', '둘째 약속'])
    await capture(p, 'proposal-undated')
    await click(p, 'save')
    await p.goto(site + '/mine')
    await saved(p, 'calendar')
    const submit = p.locator('.plan-dates button[type=submit]').first()
    const days = p.locator('.plan-dates input[name=day]')
    const duration = p.locator('.plan-dates select[name=minutes]')
    await getFile(p, () => submit.click())
    const [original] = await programs()
    const { start, nextStart } = original.schedule
    assert.equal(original.schedule.minutes, 120)
    // Pass the end of the first event without having to wait a week.
    await p.clock.setFixedTime(new Date(start + 3 * 3600000))
    await saved(p, 'edit-calendar')
    assert.equal(await days.count(), 2)
    assert.ok(!(await days.first().isEditable()) && (await days.last().isEditable()))
    assert.ok(await duration.isDisabled())
    await p.keyboard.press('Escape')
    await saved(p, 'next')
    await saved(p, 'edit-calendar')
    assert.equal(await days.count(), 1)
    assert.ok((await days.isEditable()) && (await duration.isDisabled()))
    assert.equal(await duration.inputValue(), '120')
    const later = nextStart + 86400000
    const local = new Date(later + 9 * 3600000).toISOString().slice(0, 16)
    await days.fill(local)
    await capture(p, 'preserved-duration')
    const ics = await getFile(p, () => submit.click())
    const stamp = (ms) => new Date(ms).toISOString().replace(/[-:]/g, '').replace('.000', '')
    assert.equal((ics.match(/BEGIN:VEVENT/g) || []).length, 1)
    assert.ok(
      ics.includes('DTSTART:' + stamp(later)) && ics.includes('DTEND:' + stamp(later + 2 * 3600000))
    )
    assert.ok(ics.includes(initial[1]))
    const [changed] = await programs()
    assert.deepEqual(changed.schedule, { start, nextStart: later, minutes: 120 })
    assert.equal(changed.step, 1)
    assert.equal((await p.locator('.saved-line .slot-time').innerText()).match(/2시간/g)?.length, 2)
    await saved(p, 'share')
    const sent = await p.evaluate(() => window.lastShare)
    assert.equal(sent.text.match(/2시간/g)?.length, 2)
    assert.equal(new URL(sent.url).searchParams.get('at'), [start, later, 120].join('.'))
    await p.goto(sent.url)
    assert.equal((await p.locator('.slots').innerText()).match(/2시간/g)?.length, 2)
    await capture(p, 'preserved-shared')
    // A previous release allowed A→B and B→A to coexist. Try both storage orders.
    await p.goto(proposal)
    const reverse = {
      ...original,
      id: crypto.randomUUID(),
      step: 2,
      dates: original.dates.slice().reverse(),
    }
    for (const records of [
      [original, reverse],
      [reverse, original],
    ]) {
      await p.evaluate(
        (entries) => localStorage.setItem('igyeon:programs:1', JSON.stringify(entries)),
        records
      )
      await click(p, 'save')
      assert.equal(await p.locator('dialog[open]').count(), 0)
      const retained = await programs()
      assert.equal(retained.length, 2)
      assert.equal(retained[0].id, original.id)
      assert.deepEqual(retained[0].schedule, original.schedule)
      assert.deepEqual(retained[1], reverse)
    }
    await p.goto(site + '/mine')
    assert.equal(await p.locator('.saved-line').count(), 2)
    await capture(p, 'legacy-orders')
    await p.context().close()
    console.log(
      'HISTORY unscheduled proposal uses first/second. First elapsed, then completed, 120 min preserved. Second moved by one day with one 120 min ICS. Saved text, share and reopened dates agree. Both legacy orders retained in both storage orders.'
    )
  }
  if (!part || part === 'limits' || part === 'saved') {
    // Exhaust one overlap while alternatives remain for another condition.
    for (const width of [320, 375, 390]) {
      const p = await tab(width, width === 320 ? 568 : 844)
      await openHome(p)
      const family = plans.find((v) => v.both.includes(first.keep))
      const skip = family.choices[1]
      for (const _ of skip) {
        await click(p, 'seen')
        await p.locator('[data-skip="1"]').click()
      }
      const jump = p.locator('.vote-jump')
      const alternative = p.locator('#offer-order')
      assert.equal(await names(p).then((list) => list.length), 0)
      assert.ok(
        countPairs(
          plans,
          skip.map((v) => v.slug)
        ) > 0
      )
      assert.match(await jump.innerText(), /다른 조건/)
      assert.equal(await alternative.count(), 1)
      assert.ok(await alternative.getAttribute('data-keep'))
      await jump.click()
      await p.waitForFunction(() => {
        const r = document.querySelector('#offer-order').getBoundingClientRect()
        return r.top >= 0 && r.bottom <= innerHeight
      })
      await capture(p, 'exhausted-' + width)
      await alternative.click()
      assert.equal((await names(p)).length, 2)
      assert.match(await jump.innerText(), /순서 투표/)
      assert.equal(await alternative.getAttribute('data-action'), 'start-order')
      await p.locator('[data-keep="' + first.keep + '"]').click()
      await click(p, 'undo-seen')
      assert.equal(await alternative.getAttribute('data-action'), 'start-order')
      await p.context().close()
    }
    const demo = await tab(375, 730)
    for (const path of ['/try/game', '/try/outing?case=night']) {
      await demo.goto(site + path)
      const choice = demo.locator('.candidate.first')
      await choice.locator('[data-action=share-pick]').click()
      const shared = await demo.evaluate(() => window.lastShare.text)
      const row = JSON.parse(await demo.locator('#sample-data').textContent()).matches.top[0]
      for (const q of [...row.evidence.map((v) => v.q), ...row.missing])
        assert.ok(shared.includes('/ko-kr/q/' + q))
      assert.ok(shared.includes('/ko-kr/e/' + encodeURIComponent(row.slug)))
      assert.ok(shared.includes(snapshot.week))
    }
    await demo.goto(site + '/discover#pairs')
    await demo.locator('#pairs').scrollIntoViewIfNeeded()
    assert.equal(
      await demo.locator('#pairs > .study-sources a').count(),
      new Set(Object.values(catalog).flatMap((t) => t.questions.map((q) => q.category))).size
    )
    await capture(demo, 'all-sources')
    await demo.context().close()
    console.log(
      'LIMITS 320/375/390 exhausted condition → alternative or undo, single picks include all source URLs, category aggregate references'
    )
  }
  if (!part || part === 'archive' || part === 'saved') {
    // Form a signed order on an in-memory, older, modified snapshot. The HTTP
    // store only has the current week, just as it would after the archive expires.
    const older = structuredClone(snapshot)
    older.week = new Date(Date.parse(snapshot.week) - 42 * 86400000).toISOString().slice(0, 10)
    const source = first.dates[0].evidence[0]
    const priorRow = older.questions[source.q].items.find((r) => r.slug === first.dates[0].slug)
    priorRow.n = source.n === 1 ? 2 : 1
    const t = createCatalog(older).movie
    const slugs = first.dates.map((v) => v.slug)
    const owner = rooms.create(t, 3, null, { proposal: { qs, slugs } })
    const apply = (key, input) => {
      const r = rooms.find(owner.code)
      return rooms.act(r, t, key, { version: r.version, ...input })
    }
    const second = apply(null, { action: 'join' }),
      third = apply(null, { action: 'join' })
    const members = [owner, second, third]
    for (const m of members) apply(m.key, { action: 'vote', slugs })
    const start = Math.ceil(Date.now() / 60000) * 60000 + 86400000
    const choice = apply(owner.key, {
      action: 'schedule',
      schedule: { start, nextStart: start + 604800000, minutes: 120 },
    })
    const proposal = {
      key: 'movie',
      week: older.week,
      size: 3,
      questions: qs,
      dates: choice.finalPair.dates,
      receipt: choice.receipt,
      schedule: choice.schedule,
    }
    assert.ok(proposal.receipt)
    apply(owner.key, { action: 'close' })
    const url = programUrl(proposal, site)
    const p = await tab(390, 844)
    await p.addInitScript(() => {
      window.renderedLabels = []
      const draw = CanvasRenderingContext2D.prototype.fillText
      CanvasRenderingContext2D.prototype.fillText = function (...args) {
        window.renderedLabels.push(String(args[0]))
        return draw.apply(this, args)
      }
    })
    const oldProposal = programUrl({ ...proposal, schedule: undefined, receipt: undefined }, site)
    assert.equal((await p.goto(oldProposal)).status(), 200)
    assert.deepEqual(await p.locator('.when').allTextContents(), ['첫 약속', '둘째 약속'])
    await capture(p, 'recovered-undated')
    assert.equal((await p.goto(url)).status(), 200)
    assert.deepEqual(await p.locator('.when').allTextContents(), ['첫 약속', '둘째 약속'])
    await capture(p, 'recovered-bill')
    assert.ok((await p.locator('.programme').innerText()).includes(snapshot.week))
    assert.ok((await p.locator('.slots').innerText()).includes(source.n + '/' + source.d))
    await click(p, 'share')
    const compare = async () => {
      const s = await p.evaluate(() => window.lastShare)
      assert.equal(new URL(s.url).searchParams.get('week'), older.week)
      assert.equal(new URL(s.url).searchParams.get('receipt'), choice.receipt)
      assert.ok(s.text.includes(snapshot.week + ' 기준') && !s.text.includes(older.week))
      assert.ok(s.text.includes('전원 동의'))
    }
    await compare()
    const ics = (await getFile(p, () => click(p, 'download'))).replaceAll(/\r\n /g, '')
    assert.ok(ics.includes(snapshot.week + ' 기준') && !ics.includes(older.week))
    for (const q of qs) assert.ok(ics.includes('/ko-kr/q/' + q))
    await click(p, 'save')
    await p.goto(site + '/mine')
    await p.waitForSelector('.saved-line')
    assert.ok((await p.locator('.saved-line').innerText()).includes(snapshot.week))
    await capture(p, 'recovered-saved')
    await saved(p, 'share')
    await compare()
    const pending = p.waitForEvent('download')
    await saved(p, 'card')
    await (await pending).saveAs(join(dir, 'recovered-card.png'))
    const labels = await p.evaluate(() => window.renderedLabels)
    assert.ok(
      labels.some((s) => s.includes(snapshot.week + ' 기준')) &&
        !labels.some((s) => s.includes(older.week))
    )
    assert.ok(labels.some((s) => s.includes(source.n + '/' + source.d)))
    const local = new URL(url)
    local.searchParams.delete('receipt')
    local.searchParams.set('chosen', '1')
    await p.goto(local.href)
    await click(p, 'save')
    await p.waitForSelector('dialog form.confirm')
    assert.match(await p.locator('.confirm').innerText(), /전원 동의/)
    await p.locator('dialog button[value=no]').click()
    await p.goto(site + '/mine')
    await saved(p, 'share')
    await compare()
    await p.context().close()
    console.log(
      'ARCHIVE historical receipt conserved with current measurement in display, PNG, saved entry, share and ICS. Replacing receipt cancelled.'
    )
  }
  if (part)
    assert.ok(
      [
        'home',
        'archive',
        'limits',
        'memory',
        'saved',
        'history',
        'order',
        'regular',
        'modal',
        'paths',
        'recovery',
        'movie',
        'filmorder',
      ].includes(part)
    )
  assert.deepEqual(errors, [])
  console.log('BROWSER', engine, 'week', snapshot.week, 'no page errors or horizontal overflow')
} finally {
  server.close()
  server.closeAllConnections()
  rooms.close()
  for (const context of browser?.contexts() || []) await context.close()
  await browser?.close()
}
