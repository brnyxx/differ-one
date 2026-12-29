// Every URL character holds two heights, each on an eight-level scale.
const alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_'
const clamp = value => Math.max(0, Math.min(1, value))

function pack(levels) {
  let code = ''
  for (let i = 0; i < 16; i += 2) code += alphabet[levels[i] * 8 + levels[i + 1]]
  return code
}

export const defaultLine = pack([5, 5, 4, 4, 4, 4, 3, 3, 4, 3, 3, 3, 3, 3, 2, 2])

export function sampleLine(code) {
  if (typeof code !== 'string' || code.length !== 8) return
  const heights = []
  for (const char of code) {
    const pair = alphabet.indexOf(char)
    if (pair < 0) return
    heights.push((pair >> 3) / 7, (pair & 7) / 7)
  }
  return heights
}

export function encodeLine(points) {
  if (!Array.isArray(points)) return defaultLine
  const samples = []
  for (const point of points) {
    if (Number.isFinite(point?.x) && Number.isFinite(point?.y)) {
      samples.push({ x: clamp(point.x), y: clamp(point.y) })
    }
  }
  samples.sort((a, b) => a.x - b.x || a.y - b.y)

  // Collapse vertical runs symmetrically so reversing the stroke has no effect.
  const knots = []
  for (let i = 0; i < samples.length;) {
    const { x, y } = samples[i++]
    while (samples[i]?.x === x) i++
    knots.push({ x, y: (y + samples[i - 1].y) / 2 })
  }
  if (knots.length < 2) return defaultLine

  // Sample across the drawn width only. A perfectly level stroke gets a slight
  // lift between the two nearest ink levels, staying within one step of the pen.
  const start = knots[0]
  const width = knots.at(-1).x - start.x
  const flat = knots.every(point => point.y === start.y)
  const levels = []
  let right = 1
  for (let i = 0; i < 16; i++) {
    const x = start.x + width * (i / 15)
    while (right < knots.length - 1 && knots[right].x < x) right++
    const a = knots[right - 1]
    const b = knots[right]
    const t = clamp((x - a.x) / (b.x - a.x))
    const height = (a.y + (b.y - a.y) * t) * 7
    if (flat) levels.push(i < 7 || i === 9 ? Math.ceil(height) : Math.floor(height))
    else levels.push(Math.round(height))
  }
  return pack(levels)
}

// A drag may replace the entire button before the browser dispatches click.
// Stop that one pointer click, even if it lands on a newly rendered control.
function suppressClick(scope) {
  const guard = new AbortController()
  const options = { capture: true, signal: guard.signal }
  function release() {
    clearTimeout(timer)
    guard.abort()
  }
  const timer = setTimeout(release, 650)
  scope.addEventListener('pointerdown', release, options)
  scope.addEventListener('click', event => {
    if (event.detail === 0) return
    release()
    event.preventDefault()
    event.stopImmediatePropagation()
  }, options)
}

export function bindPencil(root, finish) {
  const scope = root.ownerDocument || root
  root.addEventListener('pointerdown', event => {
    if (event.button !== 0 || event.isPrimary === false) return
    const button = event.target.closest('button[data-pencil]')
    if (!button || button.disabled || !root.contains(button)) return
    const path = button.querySelector('svg.drawn path')
    if (!path) return
    const svg = path.ownerSVGElement?.getBoundingClientRect()
    const box = svg?.width && svg.height ? svg : button.getBoundingClientRect()
    if (!box.width || !box.height) return

    const { pointerId, clientX, clientY } = event
    const drawing = new AbortController()
    const options = { capture: true, passive: true, signal: drawing.signal }
    const point = e => ({
      x: clamp((e.clientX - box.left) / box.width),
      y: clamp((e.clientY - box.top) / box.height),
    })
    let points = [point(event)]
    let left = points[0].x
    let right = left
    let vertical = 0
    let moved = false

    function move(e) {
      if (e.pointerId !== pointerId) return
      if (!moved && Math.hypot(e.clientX - clientX, e.clientY - clientY) < 6) return
      moved = true
      const p = point(e)
      left = Math.min(left, p.x)
      right = Math.max(right, p.x)
      vertical = Math.max(vertical, Math.abs(e.clientY - clientY))
      if (points.length >= 384) points = points.filter((_, i) => i % 2 === 0)
      points.push(p)
      if ((right - left) * box.width < vertical) return
      const line = points.map(({ x, y }) => Math.round(x * 240) + ' ' + Math.round(y * 56))
      path.setAttribute('d', 'M' + line.join('L'))
    }

    function end(e) {
      if (e.type !== 'pointerdown' && e.type !== 'blur' && e.pointerId !== pointerId) return
      if (e.type === 'lostpointercapture' && e.target !== button && root.contains(button)) return
      const cancelled = e.type !== 'pointerup'
      if (!cancelled) move(e)
      drawing.abort()
      if (!cancelled && !moved) return
      path.removeAttribute('d')
      if (e.type === 'pointerdown' && e.isPrimary) return
      suppressClick(scope)
      const width = right - left
      if (!cancelled && width >= 0.28 && width * box.width >= vertical && root.contains(button) && !button.disabled) {
        finish(button, encodeLine(points))
      }
    }

    // Keep collecting outside the button without cancelling scroll or pinch.
    if (event.isTrusted) button.setPointerCapture?.(pointerId)
    scope.defaultView?.addEventListener('blur', end, { signal: drawing.signal })
    scope.addEventListener('pointermove', move, options)
    for (const name of ['pointerup', 'pointercancel', 'pointerdown', 'lostpointercapture']) {
      scope.addEventListener(name, end, options)
    }
  }, { passive: true })
}
