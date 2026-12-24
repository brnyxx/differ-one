// Offline export covers existing URLs. This renderer gives a newly measured
// public page its own PNG between releases, without a browser or API on request.
import { readFile, writeFile, rename } from 'node:fs/promises'
import { join } from 'node:path'
import { crc32, inflate, deflate } from 'node:zlib'
import { promisify } from 'node:util'
const unpack = promisify(inflate),
  pack = promisify(deflate)
const width = 1200,
  height = 630,
  tile = 72,
  batch = 256
const rowBytes = 1 + width * 4
function chunk(kind, bytes) {
  const buf = Buffer.alloc(12 + bytes.length)
  buf.writeUInt32BE(bytes.length, 0)
  buf.write(kind, 4, 4, 'ascii')
  bytes.copy(buf, 8)
  buf.writeUInt32BE(crc32(buf.subarray(4, -4)), 8 + bytes.length)
  return buf
}
async function png(pixels) {
  const head = Buffer.alloc(13)
  head.writeUInt32BE(width, 0)
  head.writeUInt32BE(height, 4)
  head[8] = 8
  head[9] = 6
  const body = Buffer.alloc(height * rowBytes)
  for (let y = 0; y < height; y++) pixels.copy(body, y * rowBytes + 1, y * width * 4, (y + 1) * width * 4)
  return Buffer.concat([
    Buffer.from('89504e470d0a1a0a', 'hex'),
    chunk('IHDR', head),
    chunk('IDAT', await pack(body)),
    chunk('IEND', Buffer.alloc(0)),
  ])
}

// Each block contains 256 glyph advances and their alpha masks. Read only the
// blocks a title needs. The files are built with the same font as the site.
export async function newCover(dir, art, title) {
  const base = join(dir, 'lettering')
  const pixels = await unpack(await readFile(join(base, art + '.rgba.z')))
  if (pixels.length !== width * height * 4) throw new Error('Invalid card canvas')
  const blocks = new Map()
  const glyphs = []
  async function block(group) {
    if (!blocks.has(group)) {
      try {
        blocks.set(group, await unpack(await readFile(join(base, group + '.alpha.z'))))
      } catch (error) {
        if (group === 0 || error.code !== 'ENOENT') throw error
        blocks.set(group, null)
      }
    }
    return blocks.get(group)
  }
  for (const ch of Array.from(title.normalize('NFC')).slice(0, 90)) {
    const code = ch.codePointAt(0)
    const mask = await block(Math.floor(code / batch))
    const data = mask || (await block(0))
    const pos = mask ? code % batch : 63
    const start = batch + pos * tile * tile
    glyphs.push({ advance: data[pos], mask: data.subarray(start, start + tile * tile) })
  }
  let x = 0,
    y = 0
  for (const g of glyphs) {
    if (x + g.advance > 650) {
      x = 0
      y++
    }
    g.x = 66 + x
    g.row = y
    x += g.advance
  }
  // Archived installations can retain their earlier light templates.
  const ink = pixels[0] < 130 ? [250, 249, 255] : [32, 33, 39]
  for (const g of glyphs) {
    if (g.row >= 4) break
    const top = 265 - Math.min(y, 3) * 35 + g.row * 70
    for (let i = 0; i < g.mask.length; i++) {
      const alpha = g.mask[i] / 255
      if (!alpha) continue
      const off = 4 * ((top + Math.floor(i / tile)) * width + g.x + (i % tile))
      for (let k = 0; k < 3; k++)
        pixels[off + k] = Math.round(pixels[off + k] * (1 - alpha) + ink[k] * alpha)
    }
  }
  return png(pixels)
}

export function coverCache(dir) {
  const pending = new Map()
  let tail = Promise.resolve()
  return function render(hash, art, title) {
    if (pending.has(hash)) return pending.get(hash)
    if (pending.size >= 64) throw Object.assign(new Error('Card service busy'), { status: 503 })
    const task = tail
      .then(async () => {
        const data = await newCover(dir, art, title)
        if (hash.startsWith('plan/')) return data
        const file = join(dir, hash + '.png')
        const tmp = file + '.' + process.pid + '.tmp'
        await writeFile(tmp, data, { mode: 0o600 })
        await rename(tmp, file)
        return data
      })
      .finally(() => pending.delete(hash))
    tail = task.catch(() => {})
    pending.set(hash, task)
    return task
  }
}
