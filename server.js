import { createServer } from 'node:http'
import { mkdir, readFile, readdir, writeFile, unlink, rename, stat } from 'node:fs/promises'
import { createReadStream } from 'node:fs'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'
import { dataDir, readIndex, sync } from './sync.js'
import { rank, createCatalog, listPicks, topicView } from './match.js'
import { check, openRooms, codePattern, pickFor, pageSize } from './rooms.js'
import { feature, short } from './demo.js'
import { frame, pageFor, sitemap, errorPage } from './pages.js'

const port = Number(process.env.PORT || 8932)
const origin = new URL(process.env.SITE_ORIGIN || 'http://localhost:' + port).origin
const types = {
  js: 'text/javascript; charset=utf-8',
  css: 'text/css; charset=utf-8',
  woff2: 'font/woff2',
  svg: 'image/svg+xml',
  webp: 'image/webp',
  png: 'image/png',
  txt: 'text/plain; charset=utf-8',
}
const assets = new Set([
  'style.css',
  'art.js',
  'ui.js',
  'card.js',
  'invite.js',
  'appointment.js',
  'client.js',
  'program.js',
  'weekend.css',
  'icon.svg',
  'friends.webp',
  'differ-ui.woff2',
  'pretendard.woff2',
  'pretendard-license.txt',
  'share/demo.png',
  'share/demo-short.png',
  'share/home.png',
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
export async function openStore(dir, rooms, first) {
  // Old rooms keep their original measurement, including after a server restart.
  const past = new Map()
  let current
  async function replace(snapshot) {
    check(datePattern.test(snapshot.week), '잘못된 측정 주')
    const next = createCatalog(snapshot)
    const path = join(dir, archiveName(snapshot.week))
    await writeFile(path + '.tmp', JSON.stringify(snapshot), { mode: 0o600 })
    await rename(path + '.tmp', path)
    past.set(snapshot.week, next)
    current = snapshot
  }
  async function cleanup() {
    rooms.clean()
    if (!current) return
    const active = new Set([current.week, ...rooms.activeWeeks()])
    for (const f of await readdir(dir)) {
      if (!/^week-\d{4}-\d\d-\d\d\.json$/.test(f)) continue
      const week = f.slice(5, -5)
      if (!active.has(week)) {
        past.delete(week)
        await unlink(join(dir, f))
      }
    }
  }
  if (first) await replace(first)
  rooms.clean()
  for (const week of rooms.activeWeeks()) {
    if (past.has(week) || !datePattern.test(week)) continue
    const data = JSON.parse(await readFile(join(dir, archiveName(week)), 'utf8'))
    past.set(week, createCatalog(data))
  }
  await cleanup()
  return {
    get snapshot() {
      return current
    },
    catalog: (week = current?.week) => past.get(week),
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

export function makeServer(store, rooms, site = origin) {
  const rate = limiter()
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
      if (/^demo(?:-short)?\.(mp4|webm)$/.test(file)) return await serveDemo(req, res, file)
      if (file === 'demo.ko.vtt' || file === 'demo-short.ko.vtt') {
        const film = file === 'demo.ko.vtt' ? feature : short
        return send(200, film.captions, 'text/vtt; charset=utf-8', 'no-cache')
      }
      const poster = file.match(/^social\/(movie|game|trip|outing|home)\/([a-f0-9]{24})\.png$/)
      if (poster) {
        try {
          const data = await readFile(join(dataDir, 'cards', poster[2] + '.png'))
          return send(200, data, types.png, 'public, max-age=86400')
        } catch (error) {
          if (error.code !== 'ENOENT') throw error
          // A candidate can be new this week. Keep a working topic cover until the next export.
          const data = await readFile(new URL('./public/share/' + poster[1] + '.png', import.meta.url))
          return send(200, data, types.png, 'public, max-age=300')
        }
      }
      if (assets.has(file)) {
        const suffix = file.split('.').pop()
        const data = await readFile(new URL('./public/' + file, import.meta.url))
        return send(
          200,
          data,
          types[suffix],
          ['js', 'css'].includes(suffix) ? 'no-cache' : 'public, max-age=86400'
        )
      }
      if (path === '/robots.txt')
        return send(
          200,
          'User-agent: *\nDisallow: /api/\nDisallow: /r/\nDisallow: /mine\nSitemap: ' +
            site +
            '/sitemap.xml\n',
          types.txt
        )
      const catalog = store.catalog()
      if (!catalog) {
        res.setHeader('Retry-After', '60')
        const message = 'GenRank 측정 자료를 아직 불러오지 못했어요. 잠시 뒤 다시 시도해 주세요.'
        if (api) return json({ ok: false, error: message }, 503)
        return send(
          503,
          frame(
            {
              path: '/',
              status: 503,
              private: true,
              title: '측정 자료를 기다리고 있어요',
              desc: message,
              body: `<div class="narrow error-box"><h1>측정 자료를 기다리고 있어요</h1>
            <p role="alert">${message}</p><a class="btn solid" href="">다시 시도</a></div>`,
            },
            site
          )
        )
      }
      if (path === '/sitemap.xml')
        return send(200, sitemap(catalog, site), 'application/xml; charset=utf-8', 'public, max-age=3600')
      if (api) {
        rate(req, post ? (path === '/api/rooms' ? 40 : 5) : 1)
        const key = req.headers.authorization?.match(/^Bearer ([\w-]{32})$/)?.[1]
        const input = post ? await body(req, site) : null
        // No asynchronous gap between reading a room and saving its next version.
        const room = (id) => {
          check(codePattern.test(id), '초대 코드를 다시 확인해 주세요.', 404)
          return rooms.find(id)
        }
        const topic = (key, week) => {
          const all = store.catalog(week)
          check(all && Object.hasOwn(all, key), '주제를 찾을 수 없어요.', 404)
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
        const parts = file.split('/')
        const [, route, id] = parts
        if (!post && parts.length === 3 && ['topic', 'picks'].includes(route)) {
          const r = s.has('room') ? room(s.get('room')) : null
          check(!r || r.topic === id, '모임 주제를 확인해 주세요.')
          const t = topic(id, r?.week)
          if (route === 'picks') return json(listPicks(t, (s.get('q') || '').slice(0, 70).trim()))
          return json(topicView(t, s.getAll('id')))
        }
        if (path === '/api/preview' && post) {
          const t = topic(input.topic)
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
          return json(rooms.create(topic(input.topic), input.size, input.pick, input), 201)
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
      const page = pageFor(catalog, url)
      return send(
        page.status || 200,
        frame({ ...page, week: store.snapshot.week, delayed: store.delayed }, site),
        'text/html; charset=utf-8',
        page.private || url.search ? 'no-store' : 'public, max-age=60, must-revalidate'
      )
    } catch (e) {
      const code = e instanceof URIError ? 400 : e.status || 500
      if (code >= 500) console.error('Request failed', e.name, e.code || '')
      if (res.headersSent) return res.end()
      if (api)
        return json({ error: e.status ? e.message : '처리하지 못했어요. 잠시 후 다시 시도해 주세요.' }, code)
      return send(code, frame(errorPage(code), site))
    }
  })
  return server
}
export async function refreshStore(store, fetchMeasurement = sync) {
  try {
    const next = await fetchMeasurement(store.snapshot)
    if (next !== store.snapshot) await store.replace(next)
    store.delayed = false
    console.log('GenRank measurement', next.week)
  } catch (e) {
    store.delayed = true
    console.warn(
      'Keeping previous measurement',
      e?.message?.startsWith('GenRank HTTP') ? e.message : e?.code || e?.name
    )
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
    setTimeout(refresh, store.snapshot ? 6 * 3600000 : 60000).unref()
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
