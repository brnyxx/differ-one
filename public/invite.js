// A room link is short enough for QR version 4-L, one 80-byte data block.
// Keep it local. An external image service would receive the invitation code.
const side = 33
const powers = [1]
for (let i = 1; i < 255; i++) {
  const x = powers[i - 1] << 1
  powers.push(x & 256 ? x ^ 0x11d : x)
}
const logarithms = new Uint8Array(256)
powers.forEach((x, i) => {
  logarithms[x] = i
})
function product(a, b) {
  return a && b ? powers[(logarithms[a] + logarithms[b]) % 255] : 0
}
function checkBytes(data) {
  let divisor = [1]
  for (let i = 0; i < 20; i++) {
    const next = [...divisor, 0]
    divisor.forEach((v, j) => {
      next[j + 1] ^= product(v, powers[i])
    })
    divisor = next
  }
  const block = [...data, ...Array(20).fill(0)]
  data.forEach((_, i) => {
    const k = block[i]
    divisor.forEach((v, j) => {
      block[i + j] ^= product(k, v)
    })
  })
  return block.slice(-20)
}

export function inviteMatrix(link) {
  const bytes = new TextEncoder().encode(link)
  if (!bytes.length || bytes.length > 78) return null
  const data = [0x40 | (bytes.length >> 4)]
  let nibble = bytes.length & 15
  for (const b of bytes) {
    data.push((nibble << 4) | (b >> 4))
    nibble = b & 15
  }
  data.push(nibble << 4)
  for (let i = 0; data.length < 80; i++) data.push(i % 2 ? 0x11 : 0xec)
  const words = data.concat(checkBytes(data))
  const cells = Array.from({ length: side }, () => Array(side).fill(null))
  function square(cx, cy, radius) {
    for (let y = -radius; y <= radius; y++)
      for (let x = -radius; x <= radius; x++) {
        const d = Math.max(Math.abs(x), Math.abs(y))
        if (cells[cy + y]?.[cx + x] === null)
          cells[cy + y][cx + x] = radius === 2 ? d !== 1 : d !== 4 && d !== 2
      }
  }
  square(3, 3, 4)
  square(side - 4, 3, 4)
  square(3, side - 4, 4)
  square(side - 7, side - 7, 2)
  for (let i = 8; i < side - 8; i++) cells[6][i] = cells[i][6] = i % 2 === 0
  // Format bits for level L, mask 0. The remaining seven modules use zero padding.
  for (let i = 0; i < 15; i++) {
    const b = !!(0x77c4 & (1 << i))
    if (i < 8) cells[8][side - 1 - i] = b
    else cells[side - 15 + i][8] = b
    if (i < 8) cells[i < 6 ? i : i + 1][8] = b
    else cells[8][i === 8 ? 7 : 14 - i] = b
  }
  cells[side - 8][8] = true
  let index = 0
  for (let col = side - 1, up = true; col > 0; col -= 2, up = !up) {
    if (col === 6) col--
    for (let i = 0; i < side; i++) {
      const y = up ? side - 1 - i : i
      for (let x = col; x > col - 2; x--) {
        if (cells[y][x] !== null) continue
        const bit = ((words[index >> 3] || 0) >> (7 - (index % 8))) & 1
        cells[y][x] = !!bit !== ((x + y) % 2 === 0)
        index++
      }
    }
  }
  return cells
}
export function inviteCode(link) {
  const grid = inviteMatrix(link)
  if (!grid) return ''
  let path = ''
  grid.forEach((row, y) =>
    row.forEach((dark, x) => {
      if (dark) path += `M${x + 4} ${y + 4}h1v1h-1z`
    })
  )
  return `<svg class="invite-qr" role="img" aria-label="이 모임에 참여하는 QR 코드" viewBox="0 0 41 41" shape-rendering="crispEdges"><rect width="41" height="41" fill="white"/><path fill="#17181f" d="${path}"/></svg>`
}
export function invitationId(value) {
  const s = value.trim()
  const path = s.match(/https?:\/\/[^\s/]+\/(?:r|crew|duo|arcade\/(?:telepathy|liar|pitch))\/([23456789a-hjkmnp-z]{9})(?=[/?#\s]|$)/i)
  if (path) return path[1].toUpperCase()
  const raw = s
    .replace(/^.*초대 코드\s*/is, '')
    .split(/\r?\n/)[0]
    .replace(/[\s-]+/g, '')
    .toUpperCase()
  return /^[23456789ABCDEFGHJKMNPQRSTUVWXYZ]{9}$/.test(raw) ? raw : null
}
