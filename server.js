import { createServer } from 'node:http'
import { createHash } from 'node:crypto'
import { mkdir, readFile, readdir, writeFile, unlink, rename, stat } from 'node:fs/promises'
import { createReadStream } from 'node:fs'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'
import { dataDir, readIndex, sync } from './sync.js'
import { rank, createCatalog, listPicks, topicView } from './match.js'
import {
  publicQuiz,
  scoreQuiz,
  scoreBitmask,
  crewReport,
  crewPromiseSpec,
  TYPE_MAP,
} from './diagnosis.js'
import { check, openRooms, codePattern, pickFor, pageSize } from './rooms.js'
import { reelFilm, quizFilm, ticketFilm, duoFilm, feature, short, weekend } from './demo.js'
import { frame, pageFor, pageMeta, sitemap, errorPage } from './pages.js'
import { arcadePack } from './arcade-pack.js'
import * as classic from './diagnosis-classic.js'
import { coverCache } from './social.js'
import {
  authoredFilm, filmAnswer, filmBook, filmClue, filmFace, filmReplies, filmReplyViews, filmSpec, resolveFilm,
} from './film-quiz.js'
import { sharedFilmPage } from './film-pages.js'
import { mailPage } from './ticket-pages.js'
import { duoSpec, replayTarget } from './duo.js'
import { aiIcon, aiServices } from './public/ai.js'
import { games } from './public/arcade/games.js'

const port = Number(process.env.PORT || 8932)
const origin = new URL(process.env.SITE_ORIGIN || 'http://localhost:' + port).origin
const types = {
  js: 'text/javascript; charset=utf-8',
  css: 'text/css; charset=utf-8',
  woff2: 'font/woff2',
  mp3: 'audio/mpeg',
  svg: 'image/svg+xml',
  webp: 'image/webp',
  png: 'image/png',
  txt: 'text/plain; charset=utf-8',
}
const assets = new Set([
  'text.js',
  'reel.css',
  'reel-records.css',
  'reel-festival.css',
  'reel-festival.js',
  'reel-player.js',
  'reel-model.js',
  'reel-discovery.js',
  'reel-entry.js',
  'reel-entry.css',
  'reel-feature.js',
  'reel-feature.css',
  'reel-pencil.js',
  'reel-cut-model.js',
  'reel-cut-art.js',
  'reel-cut.mp3',
  'reel-trailer.js',
  'reel-trailer.css',
  'reel-recording.js',
  'reel-library.js',
  'reel-export.js',
  'reel-watch.js',
  'reel.js',
  'reel-engine.js',
  'reel-programme.js',
  'reel-art.js',
  'reel-korea-art.js',
  'reel-family-art.js',
  'reel-world-art.js',
  'reel-view.js',
  'share/reel.png',
  'share/reel-guide.png',
  'share/reel-family.png',
  'share/reel-korean.png',
  'share/reel-world.png',
  'ai.js',
  ...aiServices.map((name) => aiIcon(name).slice(1)),
  'arcade.css',
  'vendor/daisyui.css',
  'vendor/licenses.txt',
  ...['common', 'pass', 'hub', 'play', 'share', 'data', 'games', 'search', 'market', 'party',
    'puzzles', 'puzzle-ui', 'games-identity', 'games-deduction', 'games-puzzle', 'games-market',
    'games-tcg', 'games-party', 'guide', 'art'].map((name) => 'arcade/' + name + '.js'),
  'arcade/puzzles.css',
  'arcade/party.css',
  'arcade/taste.css',
  'arcade/home.css',
  'arcade/film.css',
  'arcade/film.js',
  'arcade/film-view.js',
  'arcade/film-ticket.js',
  'arcade/ticket.js',
  'arcade/ticket-start.js',
  'arcade/ticket-view.js',
  'arcade/ticket-image.js',
  'arcade/ticket.css',
  'arcade/ticket-nav.css',
  'arcade/cinema.woff2',
  'arcade/cinema-license.txt',
  'arcade/request.js',
  'arcade/duo.css',
  'arcade/duo.js',
  'arcade/town.js',
  'arcade/duo.webp',
  'arcade/duo-sm.webp',
  'arcade/guide-film.webp',
  'arcade/guide-proof.webp',
  'arcade/guide-votes.webp',
  'arcade/guide-start.webp',
  'arcade/guide-choose.webp',
  'arcade/guide-complete.webp',
  'arcade/help.css',
  'arcade/market.css',
  'arcade/cartridges.webp',
  'arcade/codes-1.webp',
  'arcade/codes-2.webp',
  ...[1, 2, 3, 4].map((n) => 'arcade/scenes-' + n + '.webp'),
  'arcade/moon.webp',
  'arcade/travel.webp',
  'arcade/travel-sm.webp',
  ...['aIdea', 'aGame', 'bGame', 'heart'].map((art) => 'arcade/' + art + '.webp'),
  ...games.flatMap(({ slug }) => ['arcade/covers/' + slug + '.webp', 'arcade/covers/' + slug + '-sm.webp']),
  'arcade/interests.webp',
  'arcade/questions.webp',
  'arcade/movie-night.webp',
  'arcade/topics.webp',
  'style.css',
  'art.js',
  'ui.js',
  'card.js',
  'invite.js',
  'appointment.js',
  'client.js',
  'demo-controls.js',
  'reel-video.css',
  'share/demo-reel.png',
  'program.js',
  'bill.js',
  'quiz.js',
  'quiz.css',
  'weekend.css',
  'icon.svg',
  'friends.webp',
  'differ-ui.woff2',
  'pretendard.woff2',
  'pretendard-license.txt',
  'share/demo.png',
  'share/demo-quiz.png',
  'share/demo-ticket.png',
  'share/demo-duo.png',
  'share/demo-night.png',
  'share/demo-short.png',
  'share/home.png',
  'share/film-start.png',
  'share/movie-letter.png',
  'share/movie-ticket.png',
  'share/film-quiz.png',
  'share/duo-start.png',
  'share/duo-pick.png',
  'share/room.png',
  'share/movie.png',
  'share/game.png',
  'share/trip.png',
  'share/outing.png',
])
const commonHeaders = {
  'X-Content-Type-Options': 'nosniff',
  'Referrer-Policy': 'no-referrer',
  'Content-Security-Policy':
    "default-src 'self'; script-src 'self'; style-src 'self'; img-src 'self' data:; object-src 'none'; frame-ancestors 'none'; base-uri 'none'; form-action 'self'",
  'Permissions-Policy': 'camera=(), microphone=(), geolocation=()',
  'X-Frame-Options': 'DENY',
}
const archiveName = (week) => 'week-' + week + '.json'
const datePattern = /^\d{4}-\d\d-\d\d$/

// Keep the parent's question and exact on-screen order. Only the server can
// choose a replacement anchor, and no voter or parent ID enters the new spec.
function filmReplySpec(input, key, filmQuiz, catalog, store) {
  const { week, title, question, choices, variant, reply, parentId } = input
  check(variant === 0 && typeof title === 'string' && typeof question === 'string' &&
    Array.isArray(choices) && choices.length === 3 && choices.every((s) => typeof s === 'string' && s) &&
    new Set(choices).size === choices.length && typeof reply?.target === 'string' &&
    typeof reply.anchor === 'string' && choices.includes(reply.target), '답장할 영화와 보기를 확인해 주세요.')
  const parent = parentId === undefined ? null : filmQuiz.view(parentId, key)
  check(!parent || parent.owner || Number.isInteger(parent.pick), '문제를 먼저 풀어야 답장을 보낼 수 있어요.', 403)
  const movie = week === catalog.movie.week ? catalog.movie :
    typeof week === 'string' && datePattern.test(week) && store.programme?.(week)?.movie
  check(movie && movie.week === week && (!parent || parent.spec.week === week),
    '이 문제의 추천 기록을 찾을 수 없어요. 새 문제를 골라 주세요.', 409, 'week_changed')
  const source = parent ? resolveFilm(movie, parent.spec) : filmBook(movie).pool.get(title)?.[0]
  check(
    source && source.anchor.slug === title && source.sheet.q.slug === question &&
      source.choices.every((choice, i) => choice.slug === choices[i]),
    '보고 있던 문제가 바뀌었어요. 문제를 다시 확인해 주세요.', 409, 'week_changed'
  )
  const next = filmReplies(source)[choices.indexOf(reply.target)]
  check(next, '이 보기로는 답장 퀴즈를 만들 수 없어요.')
  check(next.anchor.slug === reply.anchor,
    '답장에 쓸 영화가 바뀌었어요. 다시 확인해 주세요.', 409, 'week_changed')
  return filmSpec(movie, next)
}

export async function openStore(dir, rooms, first) {
  // Old rooms keep their original measurement, including after a server restart.
  const past = new Map()
  const published = new Map()
  // A 24-answer programme can fill 24 Fridays, after a deferred opening.
  // Keep the measurements on disk for 32 weeks without extending invite or
  // game lifetimes. Only load an older edition on a film-page request.
  const cinemaWeeks = new Set()
  let previousCinema
  async function cinema(week) {
    if (!cinemaWeeks.has(week)) return
    if (previousCinema?.movie.week !== week) {
      const raw = await readFile(join(dir, archiveName(week)), 'utf8')
      const { movie } = createCatalog(JSON.parse(raw))
      if (movie.week !== week) return
      previousCinema = { movie }
    }
    return previousCinema
  }
  let current
  const programme = (week) => published.get(week) || past.get(week)
  const activeWeeks = () => new Set([
    ...rooms.activeWeeks(), ...(rooms.filmQuiz ? rooms.filmQuiz.activeWeeks() : []),
  ])
  async function replace(snapshot) {
    check(datePattern.test(snapshot.week), '잘못된 측정 주')
    check(!current || snapshot.week >= current.week, '측정 주를 이전으로 되돌릴 수 없어요.')
    const next = createCatalog(snapshot)
    const path = join(dir, archiveName(snapshot.week))
    await writeFile(path + '.tmp', JSON.stringify(snapshot), { mode: 0o600 })
    await rename(path + '.tmp', path)
    if (current) rooms.arcade.settle(next, programme)
    past.set(snapshot.week, next)
    published.set(snapshot.week, next)
    current = snapshot
  }
  async function cleanup() {
    rooms.clean()
    if (!current) return
    const files = await readdir(dir)
    const active = activeWeeks()
    active.add(current.week)
    for (const f of files) {
      if (!/^week-\d{4}-\d\d-\d\d\.json$/.test(f)) continue
      const week = f.slice(5, -5)
      // Shared programmes can be opened the following weekend, after their room expires.
      // These archives only hold public measurements, never people's choices.
      const age = Date.parse(current.week) - Date.parse(week)
      // Keep each recorded edition available from its QR code.
      if (age >= 0 && (age <= 28 * 86400000 || week === duoFilm.week || week === quizFilm.week || week === reelFilm.week)) {
        if (!published.has(week)) {
          const prior = past.get(week) || createCatalog(JSON.parse(await readFile(join(dir, f), 'utf8')))
          published.set(week, prior)
        }
      } else {
        // A reply made from an archived puzzle may outlive the public window.
        if (active.has(week) && published.has(week)) past.set(week, published.get(week))
        published.delete(week)
        if (age > 28 * 86400000 && age <= 32 * 7 * 86400000) cinemaWeeks.add(week)
        else {
          cinemaWeeks.delete(week)
          if (previousCinema?.movie.week === week) previousCinema = undefined
          if (!active.has(week)) await unlink(join(dir, f))
        }
      }
      if (!active.has(week)) past.delete(week)
    }
  }
  if (first) await replace(first)
  rooms.clean()
  for (const week of activeWeeks()) {
    if (past.has(week) || !datePattern.test(week)) continue
    const data = JSON.parse(await readFile(join(dir, archiveName(week)), 'utf8'))
    past.set(week, createCatalog(data))
  }
  await cleanup()
  if (first) rooms.arcade.settle(past.get(first.week), programme)
  return {
    get snapshot() {
      return current
    },
    catalog: (week = current?.week) => past.get(week),
    programme,
    cinema,
    replace,
    cleanup,
  }
}

async function body(req, site) {
  check(!req.headers.origin || req.headers.origin === site, '이 사이트 안에서만 요청할 수 있어요.', 403)
  check(
    req.headers['content-type']?.split(';')[0].trim() === 'application/json',
    'JSON 형식으로 요청해 주세요.',
    415
  )
  let len = 0
  const chunks = []
  for await (const part of req) {
    len += part.length
    check(len <= 16384, '입력 내용이 너무 길어요.', 413)
    chunks.push(part)
  }
  let value
  try {
    value = JSON.parse(Buffer.concat(chunks).toString('utf8'))
  } catch {
    check(false, '요청 내용을 읽을 수 없어요.')
  }
  check(value && typeof value === 'object' && !Array.isArray(value), '잘못된 요청이에요.')
  return value
}
function limiter() {
  const rate = new Map()
  let minute = 0
  return (req, weight) => {
    const now = Math.floor(Date.now() / 60000)
    if (minute !== now) {
      rate.clear()
      minute = now
    }
    const ip =
      process.env.LISTEN_FDS === '1'
        ? req.headers['x-forwarded-for']?.split(',').at(-1).trim()
        : req.socket.remoteAddress
    const cnt = (rate.get(ip) || 0) + weight
    check(cnt <= 1200, '요청이 많아요. 잠시 후 다시 시도해 주세요.', 429)
    rate.set(ip, cnt)
  }
}
async function serveDemo(req, res, file) {
  const url = new URL('./public/' + file, import.meta.url)
  const { size } = await stat(url)
  const headers = {
    ...commonHeaders,
    'Accept-Ranges': 'bytes',
    'Content-Type': file.endsWith('.mp4') ? 'video/mp4' : 'video/webm',
    'Cache-Control': 'public, max-age=3600',
  }
  const range = req.headers.range
  let start = 0,
    end = size - 1
  if (range) {
    const bytes = range.match(/^bytes=(\d*)-(\d*)$/)
    if (!bytes || (!bytes[1] && !bytes[2])) {
      res.writeHead(416, { ...headers, 'Content-Range': 'bytes */' + size })
      return res.end()
    }
    if (!bytes[1]) start = Math.max(0, size - Number(bytes[2]))
    else {
      start = Number(bytes[1])
      if (bytes[2]) end = Math.min(end, Number(bytes[2]))
    }
    if (start > end || start >= size) {
      res.writeHead(416, { ...headers, 'Content-Range': 'bytes */' + size })
      return res.end()
    }
    headers['Content-Range'] = `bytes ${start}-${end}/${size}`
  }
  res.writeHead(range ? 206 : 200, { ...headers, 'Content-Length': end - start + 1 })
  if (req.method === 'HEAD') return res.end()
  const stream = createReadStream(url, { start, end })
  res.on('close', () => stream.destroy())
  stream.on('error', () => res.destroy())
  stream.pipe(res)
}

function retryNotice(at) {
  const date = new Date(at)
  if (!at || !Number.isFinite(date.getTime())) return '서버가 자동으로 다시 시도해요.'
  const when = date.toLocaleString('ko-KR', {
    timeZone: 'Asia/Seoul', month: 'long', day: 'numeric', hour: '2-digit', hourCycle: 'h23', minute: '2-digit', second: '2-digit',
  })
  return `한국 시간 ${when}에 자동으로 다시 시도해요.`
}

export function makeServer(store, rooms, site = origin, cardDir = join(dataDir, 'cards')) {
  const rate = limiter()
  const publicCovers = new WeakMap()
  const makeCover = coverCache(cardDir)
  const server = createServer({ requestTimeout: 15000, headersTimeout: 10000 }, async (req, res) => {
    let api = false
    function send(status, content, type = 'text/html; charset=utf-8', cache = 'no-store') {
      res.writeHead(status, { ...commonHeaders, 'Content-Type': type, 'Cache-Control': cache })
      res.end(req.method === 'HEAD' ? undefined : content)
    }
    const json = (value, status = 200) =>
      send(status, JSON.stringify(value), 'application/json; charset=utf-8')
    try {
      check(req.url.length <= 4096, '지나치게 긴 주소예요.', 414)
      const url = new URL(req.url, site)
      const { pathname: path, searchParams: s } = url
      api = path.startsWith('/api/')
      const post = req.method === 'POST'
      check(['GET', 'HEAD'].includes(req.method) || (api && post), '허용되지 않은 요청이에요.', 405)
      const file = path.slice(1)
      if (/^demo(?:-reel|-quiz|-ticket|-duo|-short|-night)?\.(mp4|webm)$/.test(file)) return await serveDemo(req, res, file)
      if (file.endsWith('.ko.vtt')) {
        const film = [reelFilm, quizFilm, ticketFilm, duoFilm, feature, short, weekend].find((entry) => file === entry.file + '.ko.vtt')
        check(film, '등록되지 않은 자막이에요.', 404)
        return send(200, film.captions, 'text/vtt; charset=utf-8', 'no-cache')
      }
      const poster = file.match(/^social\/(movie|game|trip|outing|home)\/([a-f0-9]{24})\.png$/)
      if (poster) {
        try {
          const data = await readFile(join(cardDir, poster[2] + '.png'))
          return send(200, data, types.png, 'public, max-age=86400')
        } catch (error) {
          if (error.code !== 'ENOENT') throw error
          const spec = publicCovers.get(store.catalog())?.get(poster[2])
          if (spec && spec.art === poster[1]) {
            try {
              const image = await makeCover(poster[2], spec.art, spec.title)
              return send(200, image, types.png, 'public, max-age=86400')
            } catch (err) {
              if (err.code !== 'ENOENT') console.warn('Card render unavailable', err.code || err.name)
            }
          }
          // Unknown URLs and installs without offline assets retain a working cover.
          const data = await readFile(new URL('./public/share/' + poster[1] + '.png', import.meta.url))
          return send(200, data, types.png, 'public, max-age=300')
        }
      }
      if (assets.has(file)) {
        const suffix = file.split('.').pop()
        const data = await readFile(new URL('./public/' + file, import.meta.url))
        const cache = ['js', 'css'].includes(suffix) ? 'no-cache' : 'public, max-age=86400'
        const tag = '"' + createHash('sha256').update(data).digest('base64url') + '"'
        res.setHeader('ETag', 'W/' + tag)
        const known = req.headers['if-none-match']?.split(',').some((value) =>
          value.trim() === '*' || value.trim().replace(/^W\//, '') === tag)
        if (known) return send(304, undefined, types[suffix], cache)
        res.setHeader('Content-Length', data.length)
        return send(200, data, types[suffix], cache)
      }
      if (path === '/robots.txt')
        return send(
          200,
          'User-agent: *\nDisallow: /api/\nDisallow: /r/\nDisallow: /crew/\nDisallow: /arcade/liar/\nDisallow: /arcade/telepathy/\nDisallow: /arcade/pitch/\nDisallow: /mine\nSitemap: ' +
            site +
            '/sitemap.xml\n',
          types.txt
        )
      let catalog = store.catalog()
      if (!catalog) {
        const retryAt = store.refreshStartedAt == null && store.retryAt
        res.setHeader('Retry-After', String(retryAt ? Math.max(1, Math.ceil((retryAt - Date.now()) / 1000)) : 60))
        const message = retryAt
          ? `GenRank API에서 첫 추천 기록을 불러오지 못했어요. 저장된 자료가 없어 지금은 추천 목록을 열 수 없어요. ${retryNotice(retryAt)}`
          : 'GenRank API에서 첫 추천 기록을 불러오고 있어요. 잠시 뒤 페이지를 다시 열어 주세요.'
        if (api) return json({ ok: false, error: message }, 503)
        const opening = path === '/' || path.startsWith('/reel/')
        return send(
          503,
          frame(
            {
              path: '/',
              status: 503,
              private: true,
              title: 'AI 답변을 기다리고 있어요',
              desc: message,
              reel: opening, footer: opening ? '<a href="https://www.genrank.com/ko-kr/q/korean-films-all-time-ko">GenRank에서 질문 보기 ↗</a>' : '',
              body: opening ? `<div class="empty"><h1>AI 답변을 기다리고 있어요</h1>
                <p class="delayed" role="${retryAt ? 'alert' : 'status'}">${message}</p>
                <a class="primary" href="">페이지 다시 열기</a>
                <a href="/demo-reel.mp4">45초 소개 영상 보기</a></div>` :
                `<div class="narrow error-box"><strong>THE ONE</strong><h1>AI 답변을 기다리고 있어요</h1>
                <p class="delayed" role="${retryAt ? 'alert' : 'status'}">${message}</p>
                <div class="actions"><a class="btn solid" href="">페이지 다시 열기</a>
                <a class="btn line" href="/demo-quiz.mp4">46초 소개 영상 보기</a></div></div>`,
            },
            site
          )
        )
      }
      const mail = path.match(/^\/ticket\/to\/([\w-]{22})$/)?.[1]
      if (mail) {
        const page = mailPage(mail, rooms.tickets.exists(mail))
        return send(page.status, frame(page, site))
      }
      const filmFor = (spec) => {
        const movie = (spec.week === catalog.movie.week ? catalog : store.programme?.(spec.week))?.movie
        return { movie, quiz: resolveFilm(movie, spec) }
      }
      const invitation = path.match(/^\/film\/share\/([a-z0-9]{12})$/)
      if (invitation) {
        const id = invitation[1]
        let view
        try {
          view = rooms.filmQuiz.view(id)
        } catch (error) {
          if (error.status !== 404) throw error
        }
        const { movie, quiz } = view ? filmFor(view.spec) : {}
        const page = sharedFilmPage(movie, quiz, id, view?.expires, Number.isInteger(view?.spec.hostPick))
        return send(page.status, frame({ ...page, week: movie?.week || catalog.movie.week, liveWeek: catalog.movie.week }, site))
      }
      const postcard = path.match(/^\/play\/(\d{4}-\d{2}-\d{2})\/[0-9a-f]{16}$/)
      if (postcard) {
        const when = postcard[1]
        const history = when === catalog.game.week ? catalog : store.programme?.(when)
        const target = history && replayTarget(history.game, path)
        if (target) {
          res.setHeader('Location', target)
          return send(302, '')
        }
        return send(404, frame({
          path: '/duo', private: true, status: 404, arcade: true, zoneStyle: 'duo', title: '지난 미션',
          body: '<div class="arcade-wrap duo-empty"><h1>이 엽서의 추천 기록을 찾을 수 없어요.</h1><p>이번 주 자료로 다른 미션을 골라 보세요.</p><a class="primary" href="/duo">이번 주 게임 고르기</a></div>',
        }, site))
      }
      const pairCover = path.match(/^\/pair-cover\/(movie|outing|game|trip)\.png$/)
      if (pairCover) {
        rate(req, 5)
        const key = pairCover[1]
        const t = (store.programme?.(s.get('week')) || catalog)[key]
        const picks = s.getAll('pick')
        check(picks.length === 2 && picks[0] !== picks[1], '두 후보가 필요해요.')
        const rows = [...t.people.values()]
        const names = picks.map((slug) => rows.find((e) => e.slug === slug)?.name)
        check(names.every(Boolean), '후보를 찾을 수 없어요.', 404)
        // Use only public catalog titles. Never persist a shared combination.
        const title = names.map((name, i) => i + 1 + '. ' + name).join('   ')
        try {
          const image = await makeCover('plan/' + JSON.stringify([key, names]), key, title)
          return send(200, image, types.png)
        } catch (error) {
          if (error.code !== 'ENOENT') throw error
          return send(
            200,
            await readFile(new URL('./public/share/' + key + '.png', import.meta.url)),
            types.png
          )
        }
      }
      if (path === '/sitemap.xml')
        return send(200, sitemap(catalog, site), 'application/xml; charset=utf-8', 'public, max-age=3600')
      if (api) {
        const arcadeAction = post && path === '/api/arcade/play'
        rate(req, post && !arcadeAction ? (path === '/api/rooms' || path === '/api/ticket' || path === '/api/film' || path === '/api/duo' || path === '/api/arcade/pass' ? 40 : 5) : 1)
        const key = req.headers.authorization?.match(/^Bearer ([\w-]{32})$/)?.[1]
        const input = post ? await body(req, site) : null
        if (post) catalog = store.catalog()
        if (arcadeAction && (!key || input.action !== 'poll')) rate(req, 4)
        // No asynchronous gap between reading a room and saving its next version.
        const room = (id) => {
          check(codePattern.test(id), '초대 코드를 다시 확인해 주세요.', 404)
          return rooms.find(id)
        }
        const topic = (key, week, expected) => {
          const all = store.catalog(week)
          check(all && Object.hasOwn(all, key), '주제를 찾을 수 없어요.', 404)
          check(
            !expected || all[key].week === expected,
            '이번 주 AI 추천이 바뀌었어요. 페이지를 새로고침한 뒤 다시 골라 주세요.',
            409, 'week_changed'
          )
          return all[key]
        }
        if (!post && path === '/api/health') {
          return json({
            ok: true,
            delivery: store.delayed ? 'saved' : 'current',
            week: store.snapshot.week,
            questions: Object.keys(store.snapshot.questions).length,
          })
        }
        if (!post && path === '/api/arcade/pack') {
          const source = s.has('week') && s.get('week') !== store.snapshot.week
            ? store.programme?.(s.get('week')) : catalog
          check(source, '이 기록은 보관 기간이 지났어요. 이번 주 게임을 열어 주세요.', 404)
          const pack = arcadePack(source)
          const compressed = (req.headers['accept-encoding'] || '').split(',').some((v) =>
            /^\s*gzip\s*(;\s*q=(?:1(?:\.0*)?|0\.\d*[1-9]\d*))?\s*$/i.test(v))
          res.setHeader('Vary', 'Accept-Encoding')
          if (compressed) res.setHeader('Content-Encoding', 'gzip')
          return send(200, compressed ? pack.gzip : pack.json, 'application/json; charset=utf-8', 'public, max-age=3600')
        }
        if (post && path === '/api/ticket') return json(rooms.tickets.create(catalog.movie, key, input), 201)
        const envelope = path.match(/^\/api\/ticket\/([\w-]{22})$/)?.[1]
        if (envelope) return json(post ? rooms.tickets.change(envelope, key, input) : rooms.tickets.view(envelope, key, s.get('open') === '1'))
        if (post && path === '/api/film') {
          if (Object.hasOwn(input, 'reply') || Object.hasOwn(input, 'parentId') || Object.hasOwn(input, 'deliver')) {
            check(input.hostPick === undefined && input.ordered === undefined &&
              (input.deliver === undefined || (input.deliver === true && typeof input.parentId === 'string')),
            '친구에게 보낼 문제를 확인해 주세요.')
            const spec = filmReplySpec(input, key, rooms.filmQuiz, catalog, store)
            const letter = input.deliver ? { parent: input.parentId, key } : undefined
            return json(rooms.filmQuiz.create(spec, input.requestId, letter), 201)
          }
          check(input.week === catalog.movie.week, '영화 추천 기록이 바뀌었어요. 새 문제를 골라 주세요.', 409, 'week_changed')
          // A public round has a fixed order. Never attach a pick to a
          // shuffled maker preview, or to an invitation sent as a reply.
          if (input.ordered !== undefined || input.hostPick !== undefined) {
            check(input.ordered === true && input.variant === 0 &&
              (input.hostPick === undefined || Number.isInteger(input.hostPick)), '보기를 다시 확인해 주세요.')
            const original = filmBook(catalog.movie).pool.get(input.title)?.[0]
            check(original && original.sheet.q.slug === input.question && Array.isArray(input.choices) &&
              input.choices.length === 3 && original.choices.every((m, i) => input.choices[i] === m.slug),
              '보고 있던 문제가 바뀌었어요. 문제를 다시 확인해 주세요.', 409, 'week_changed')
            const spec = { ...filmSpec(catalog.movie, original), hostPick: input.hostPick }
            return json(rooms.filmQuiz.create(spec, input.requestId), 201)
          }
          const spec = authoredFilm(catalog.movie, input.title, input.variant, input.requestId)
          check(spec, '영화와 보기를 다시 골라 주세요.')
          if (input.question != null || input.choices != null) {
            check(input.question === spec.slug && Array.isArray(input.choices) &&
              input.choices.length === spec.choices.length && spec.choices.every((slug) => input.choices.includes(slug)),
            '보고 있던 문제가 바뀌었어요. 문제를 다시 확인해 주세요.', 409, 'week_changed')
          }
          return json(rooms.filmQuiz.create(spec, input.requestId), 201)
        }
        const filmId = path.match(/^\/api\/film\/([a-z0-9]{12})$/)?.[1]
        if (filmId) {
          if (post && input.action === 'close') return json(rooms.filmQuiz.close(filmId, key))
          const saved = rooms.filmQuiz.view(filmId, key)
          const { movie, quiz } = filmFor(saved.spec)
          check(quiz, '이 문제의 추천 기록을 찾을 수 없어요. 새 퀴즈를 부탁해 보세요.', 404)
          if (s.has('clue')) {
            check(!post, '단서는 조회만 할 수 있어요.', 405)
            return json({ clue: filmClue(quiz) })
          }
          check(!post || input.action === 'pick', '보기를 하나 골라 주세요.')
          const view = post ? rooms.filmQuiz.answer(filmId, key, input.index) : saved
          const { owner, pick, counts, expires, inbox, sent, earlier } = view
          if (!counts) return json({ owner, pick, counts, expires })
          // Include only the questions and their verifiable answers. Prior
          // rooms' URLs, players' picks, totals and keys stay private.
          const trail = earlier?.map((previous) => resolveFilm(movie, previous)).filter(Boolean)
            .map((q) => ({ anchor: filmFace(movie, q).anchor, answer: filmAnswer(q) }))
          return json({ owner, pick, counts, expires, inbox, sent, trail,
            hostPick: saved.spec.hostPick, answer: filmAnswer(quiz), replies: filmReplyViews(quiz) })
        }
        if (post && path === '/api/duo') {
          const current = input.week === store.snapshot.week
          const saved = !current && typeof input.replay === 'string' && datePattern.test(input.week) &&
            store.programme?.(input.week)
          check(current || saved, '이번 주 추천이 달라졌어요. 새 기록을 보고 미션을 다시 골라 주세요.', 409, 'week_changed')
          const spec = duoSpec((saved || catalog).game, input)
          // An old browser tab must not silently start a mission using stale
          // counts. Only an explicit replay of that exact public result may do so.
          if (!current) check(spec && spec.replay === input.replay, '엽서의 게임과 질문을 다시 확인해 주세요.', 409, 'week_changed')
          check(spec, '두 게임과 친구의 조건을 다시 골라 주세요.')
          return json(rooms.duo.create(spec, input), 201)
        }
        if (/^\/api\/duo\/[23456789ABCDEFGHJKMNPQRSTUVWXYZ]{9}$/.test(path)) {
          const id = path.slice('/api/duo/'.length)
          return json(post ? rooms.duo.act(id, key, input) : rooms.duo.view(id, key))
        }
        if (post && path === '/api/arcade/invite')
          return json(rooms.arcade.invite(key, input.code, input.any === true ? rooms.invitationType : null))
        if (path === '/api/arcade/pass') {
          if (post && !req.headers.authorization) return json(rooms.arcade.issue(), 201)
          return json({ pass: rooms.arcade.read(key) })
        }
        if (post && path === '/api/arcade/play') {
          const active = store.catalog()
          return json(rooms.arcade.play(key, input, active, store.programme || store.catalog, rooms))
        }
        if (!post && path === '/api/arcade/leaderboard') {
          const game = s.get('game')
          const week = store.snapshot.week
          return json({ week, game, rows: rooms.arcade.board(week, game, key) })
        }
        const legacy = s.get('v') === '1'
        if (!post && path === '/api/quiz') {
          return json(legacy ? classic.publicQuiz(catalog) : publicQuiz(catalog))
        }
        if (post && path === '/api/quiz/score') {
          check(
            !input.week || input.week === store.snapshot.week,
            '이번 주 AI 추천이 바뀌었어요. 페이지를 새로고침한 뒤 다시 골라 주세요.',
            409, 'week_changed'
          )
          if (key && !legacy)
            return json(rooms.arcade.play(key, { ...input, game: 'quiz', action: 'score' },
              store.catalog(), store.programme || store.catalog, rooms))
          const scored = (legacy ? classic.scoreQuiz : scoreQuiz)(catalog, input.choices)
          check(scored, legacy ? '질문 10개에 모두 답했는지 확인해 주세요.' : '질문 12개에 모두 답해 주세요.')
          const stats = rooms.recordDiagnosis(store.snapshot.week, scored.type.slug)
          const rxKeys = scored.prescriptions.map((p) => ({ topic: p.topic, slug: p.slug }))
          const reactions = rooms.getReactions(store.snapshot.week, rxKeys)
          return json({ ...scored, stats, reactions })
        }
        if (post && path === '/api/react') {
          check(!input.week || input.week === store.snapshot.week, '이전 기록을 보고 있어요. 이번 주 목록을 열고 다시 투표해 주세요.', 409, 'week_changed')
          const targetTopic = input.topic
          check(Object.hasOwn(catalog, targetTopic), '주제를 찾을 수 없어요.', 404)
          const entity = [...catalog[targetTopic].people.values()].find((e) => e.slug === input.slug)
          check(entity, '후보를 찾을 수 없어요.', 404)
          if (key) return json(rooms.arcade.react(key, store.snapshot.week, targetTopic, entity.slug, input.vote, rooms))
          return json(rooms.reactItem(store.snapshot.week, targetTopic, entity.slug, input.vote))
        }
        if (post && path === '/api/crews') {
          check(
            !input.week || input.week === store.snapshot.week,
            '이번 주 AI 추천이 바뀌었어요. 페이지를 새로고침한 뒤 다시 골라 주세요.',
            409, 'week_changed'
          )
          const scored = (legacy ? classic.scoreBitmask : scoreBitmask)(catalog, input.mask)
          check(scored, '취향 테스트 결과를 다시 확인해 주세요.')
          const created = rooms.createCrew(store.snapshot.week, {
            title: input.title || '',
            nickname: input.nickname,
            typeSlug: scored.type.slug,
            score: scored.hongdaeScore,
            topAi: scored.doctorAi?.name || '',
            mask: scored.mask,
          })
          return json(created, 201)
        }
        const parts = file.split('/')
        const [, route, id, sub] = parts
        if (route === 'crews' && parts.length === 3 && !post) {
          const crew = rooms.findCrew(id)
          const members = crew.members.map((m) => ({
            ...m,
            typeName: TYPE_MAP.get(m.typeSlug)?.name || m.typeSlug,
          }))
          return json({ crew: { ...crew, members }, report: crewReport(members, catalog) })
        }
        if (route === 'crews' && parts.length === 4 && post && sub === 'join') {
          check(!input.week || input.week === store.snapshot.week, '이번 주 질문으로 바뀌었어요. 취향 테스트를 다시 풀고 참여해 주세요.', 409, 'week_changed')
          const scored = (legacy ? classic.scoreBitmask : scoreBitmask)(catalog, input.mask)
          check(scored, '취향 테스트 결과를 다시 확인해 주세요.')
          const joined = rooms.joinCrew(
            id,
            {
              nickname: input.nickname,
              week: store.snapshot.week,
              typeSlug: scored.type.slug,
              score: scored.hongdaeScore,
              topAi: scored.doctorAi?.name || '',
              mask: scored.mask,
            },
            key
          )
          const members = joined.crew.members.map((m) => ({
            ...m,
            typeName: TYPE_MAP.get(m.typeSlug)?.name || m.typeSlug,
          }))
          return json({ ...joined, crew: { ...joined.crew, members }, report: crewReport(members, catalog) })
        }
        if (route === 'crews' && parts.length === 4 && post && sub === 'promise') {
          const crew = rooms.findCrew(id)
          const targetTopic = input.topic
          check(Object.hasOwn(catalog, targetTopic), '주제를 찾을 수 없어요.', 404)
          const existingCode = crew.rooms?.[targetTopic]
          if (existingCode) {
            try {
              const active = rooms.find(existingCode)
              return json({ roomCode: active.code, topic: targetTopic, reused: true })
            } catch {}
          }
          const spec = crewPromiseSpec(catalog, crew.members, targetTopic)
          check(spec, '이 주제로 모임을 열 수 없어요.')
          const created = rooms.create(catalog[targetTopic], spec.size, spec.firstPick, {
            title: spec.title,
          })
          rooms.linkCrewRoom(id, targetTopic, created.code)
          return json({
            roomCode: created.code,
            key: created.key,
            topic: targetTopic,
            title: spec.title,
            size: spec.size,
            expires: created.expires,
          })
        }
        if (!post && parts.length === 3 && ['topic', 'picks'].includes(route)) {
          const r = s.has('room') ? room(s.get('room')) : null
          check(!r || r.topic === id, '모임 주제를 확인해 주세요.')
          const t = topic(id, r?.week, s.get('week'))
          if (route === 'picks') return json(listPicks(t, (s.get('q') || '').slice(0, 70).trim()))
          return json(topicView(t, s.getAll('id')))
        }
        if (path === '/api/preview' && post) {
          const t = topic(input.topic, undefined, input.week)
          check(
            Array.isArray(input.picks) && input.picks.length >= 2 && input.picks.length <= 6,
            '2~6명의 의견을 모아 주세요.'
          )
          const exclude = input.exclude ?? []
          check(
            Array.isArray(exclude) && exclude.length <= 40 && exclude.every((id) => t.people.has(id)),
            '제외할 후보를 확인해 주세요.'
          )
          return json(
            rank(
              t,
              input.picks.map((p) => pickFor(t, p)),
              exclude,
              { limit: pageSize(input.limit) }
            )
          )
        }
        if (path === '/api/rooms' && post)
          return json(
            rooms.create(topic(input.topic, undefined, input.week), input.size, input.pick, input),
            201
          )
        if (route === 'rooms' && parts.length === 3) {
          const r = room(id)
          const t = topic(r.topic, r.week)
          if (post) return json(rooms.act(r, t, key, input))
          const view = rooms.view(
            r,
            t,
            key,
            s.get('version'),
            pageSize(s.has('limit') ? Number(s.get('limit')) : undefined)
          )
          if (s.get('context') === '1' && !view.unchanged)
            return json({ room: view, topic: topicView(t, [view.pick?.id]) })
          return json(view)
        }
        check(false, '요청을 찾을 수 없어요.', 404)
      }
      const dated = (path === '/' || /^\/(plan|e|q|topic|c|film|reel)\//.test(path) || /^\/duo\/[^/]+\/[^/]+$/.test(path)) && s.has('week')
      const reportWeek = path.startsWith('/type/') && s.has('r') && s.get('w')
      const requested = reportWeek || (dated && s.get('week'))
      const moviePage = (path === '/' && !['zone', 'quick', 'saved', 'day'].some((key) => s.has(key))) ||
        /^\/(reel\/[^/]+|e\/movie\/[^/]+|topic\/movie|q\/[^/]+|c\/[^/]+)$/.test(path)
      let saved = requested && store.programme?.(requested)
      if (requested && !saved && moviePage) {
        const archive = await store.cinema?.(requested)
        if (archive && (!/^\/(q|c)\//.test(path) || archive.movie.questions.some((q) =>
          path === '/q/' + encodeURIComponent(q.slug) || path === '/c/' + encodeURIComponent(q.category)))) {
          saved = { ...catalog, movie: archive.movie }
        }
      }
      const activeWeek = saved ? requested : store.snapshot.week
      // A film or a shared score explanation can point at last week's public
      // measurements. Keep the actual game, pass and pack on the live week.
      const scores = path === '/arcade/telepathy' && s.get('scoreWeek')
      const page = pageFor(saved || catalog, url, store.snapshot.week, rooms.verifyReceipt, {
        screening: path === '/demo/reel' && store.programme?.(reelFilm.week)?.movie,
        previousGame: path === '/duo' && store.programme?.(
          new Date(Date.parse(activeWeek) - 7 * 86400000).toISOString().slice(0, 10)
        )?.game,
        scoreArchive: scores && datePattern.test(scores) && scores !== store.snapshot.week
          ? { week: scores, catalog: store.programme?.(scores) } : undefined,
        diagnosisStats: rooms.diagnosisSummary(activeWeek),
        getReactions: (list) => rooms.getReactions(activeWeek, list),
      })
      if (saved && requested !== store.snapshot.week) page.private = true
      if (!page.private && !page.status && !page.video && !page.coverFile) {
        const { hash, art } = pageMeta(page)
        if (!publicCovers.has(catalog)) publicCovers.set(catalog, new Map())
        publicCovers.get(catalog).set(hash, { art, title: page.title || 'THE ONE' })
      }
      if (
        dated &&
        !saved &&
        !page.status &&
        !path.startsWith('/plan/') &&
        s.get('week') !== store.snapshot.week
      ) {
        page.body =
          `<aside class="delayed">요청한 주의 기록은 보관 기간이 지났어요. ${store.snapshot.week} 기준으로 보여 드려요.</aside>` +
          page.body
      }
      if (saved && requested !== store.snapshot.week) {
        page.body =
          `<aside class="delayed">${requested} 기준으로 저장한 결과예요. 링크를 공유한 뒤 AI의 추천이 달라졌을 수 있어요.</aside>` +
          page.body
      }
      const checking = store.refreshStartedAt != null
      const delayed = store.delayed || (checking && Date.now() - store.refreshStartedAt >= 3000)
      return send(
        page.status || 200,
        frame({ ...page, week: activeWeek, liveWeek: store.snapshot.week, delayed,
          retryNotice: delayed && !checking ? retryNotice(store.retryAt) : '',
          cardCount: Object.values(catalog).reduce((n, t) => n + t.people.size, 0) }, site),
        'text/html; charset=utf-8',
        page.private || url.search || delayed ? 'no-store' : 'public, max-age=60, must-revalidate'
      )
    } catch (e) {
      const code = e instanceof URIError ? 400 : e.status || 500
      if (code >= 500) console.error('Request failed', e.name, e.code || '')
      if (res.headersSent) return res.end()
      if (api)
        return json(
          {
            error: e.status ? e.message : '처리하지 못했어요. 잠시 후 다시 시도해 주세요.',
            reason: e.status ? e.publicReason : undefined,
          },
          code
        )
      return send(code, frame(errorPage(code), site))
    }
  })
  return server
}
export async function refreshStore(store, fetchMeasurement = sync) {
  store.refreshStartedAt = Date.now()
  try {
    const next = await fetchMeasurement(store.snapshot)
    if (next.week < store.snapshot?.week)
      throw Object.assign(new Error('Earlier measurement'), { retryAfter: 60 })
    if (next !== store.snapshot) await store.replace(next)
    store.delayed = false
    store.retryAt = null
    console.log('GenRank measurement', next.week)
  } catch (e) {
    store.delayed = true
    store.retryAt = Date.now() + 1000 * (e.retryAfter || (store.snapshot ? 900 : 60))
    console.warn(
      'Keeping previous measurement',
      e?.message?.startsWith('GenRank HTTP') ? e.message : e?.code || e?.name
    )
  } finally {
    store.refreshStartedAt = null
  }
}
async function main() {
  await mkdir(dataDir, { mode: 0o700, recursive: true })
  const rooms = openRooms(join(dataDir, 'rooms.sqlite'))
  const saved = await readIndex()
  const store = await openStore(dataDir, rooms, saved)
  const refresh = async () => {
    await refreshStore(store)
    // Keep a known week available during outages. A new install has no fallback yet.
    const delay = store.retryAt ? Math.max(1000, store.retryAt - Date.now()) : 6 * 3600000
    // Long quota windows can exceed the range of a single Node timer.
    const later = () => {
      const left = (store.retryAt || 0) - Date.now()
      if (left > 0) setTimeout(later, Math.min(left, 2 ** 31 - 1)).unref()
      else void refresh()
    }
    setTimeout(later, Math.min(delay, 2 ** 31 - 1)).unref()
  }
  const server = makeServer(store, rooms)
  const ready = () => console.log('Ready', origin, store.snapshot?.week || 'awaiting first measurement')
  if (process.env.LISTEN_FDS === '1') server.listen({ fd: 3 }, ready)
  else server.listen(port, '127.0.0.1', ready)
  void refresh()
  setInterval(() => store.cleanup().catch((e) => console.error('Cleanup failed', e.name)), 3600000).unref()
  for (const signal of ['SIGTERM', 'SIGINT']) {
    process.once(signal, () =>
      server.close(() => {
        rooms.close()
        process.exit(0)
      })
    )
  }
}
if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) {
  main().catch((e) => {
    console.error('Startup failed', e.code || e.name, 'Check the API credential and saved measurement.')
    process.exitCode = 1
  })
}
