import { test } from 'node:test'
import assert from 'node:assert/strict'
import { bindPencil, defaultLine, encodeLine, sampleLine } from '../public/reel-pencil.js'

test('eight URL-safe characters encode sixteen heights in left-to-right order', () => {
  assert.match(defaultLine, /^[A-Za-z0-9_-]{8}$/)
  const pen = sampleLine(defaultLine)
  assert.equal(pen.length, 16)
  assert.ok(pen[0] > pen.at(-1))
  const alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_'
  for (let i = 0; i < alphabet.length; i += 8) {
    const code = alphabet.slice(i, i + 8)
    const y = sampleLine(code)
    assert.equal(y.length, 16)
    assert.ok(y.every(height => height >= 0 && height <= 1))
    assert.equal(encodeLine(y.map((height, j) => ({ x: j / 15, y: height }))), code)
  }
  assert.deepEqual(sampleLine('A_-AAAAA').slice(0, 6), [0, 0, 1, 1, 1, 6 / 7])
  for (const code of [null, undefined, 12345678, [], '7letters!', 'AAAAAAAA\n', 'A/AAAAAA', 'A+AAAAAA', 'AAAAAAA=']) {
    assert.equal(sampleLine(code), undefined)
  }
})

test('sampling keeps a corner and ignores direction, starting position and event speed', () => {
  const stroke = [{ x: 0.2, y: 0.1 }, { x: 0.4, y: 0.9 }, { x: 0.8, y: 0.2 }]
  const before = structuredClone(stroke)
  const code = encodeLine(stroke)
  assert.deepEqual(stroke, before)
  assert.equal(encodeLine(stroke.slice().reverse()), code)
  assert.equal(encodeLine(stroke.map(({ x, y }, i) => ({ x: x / 2, y, pressure: i / 2, timeStamp: i }))), code)
  assert.equal(encodeLine([stroke[0], { x: 0.3, y: 0.5 }, stroke[1], stroke[1], stroke[2]]), code)
  assert.notEqual(encodeLine([stroke[0], stroke[2]]), code)
  sampleLine(code).forEach((height, i) => {
    const expected = i <= 5 ? 0.1 + 0.8 * i / 5 : 0.9 - 0.7 * (i - 5) / 10
    assert.ok(Math.abs(height - expected) < 1 / 7)
  })
})

test('a level stroke has a light lift while empty and extreme input stays bounded', () => {
  const flat = sampleLine(encodeLine([{ x: 0, y: 0.5 }, { x: 1, y: 0.5 }]))
  assert.ok(flat[0] > flat.at(-1))
  assert.ok(flat.every(y => Math.abs(y - 0.5) < 1 / 7))
  for (const points of [null, {}, [], [null, { x: NaN, y: 0 }], [{ x: 1, y: 0 }, { x: 1, y: 1 }]]) {
    assert.equal(encodeLine(points), defaultLine)
  }
  const stroke = [{ x: 3, y: 20 }, { x: 0.5, y: 0.2 }, { x: 0.5, y: 1 }, { x: -10, y: -1 }]
  const code = encodeLine(stroke)
  assert.equal(encodeLine(stroke.slice().reverse()), code)
  assert.equal(sampleLine(code)[0], 0)
  assert.equal(sampleLine(code).at(-1), 1)
})

// Model document capture and a delegated stage separately. The stage replaces
// the drawing button during finish, before the compatibility click arrives.
function stage() {
  const page = new EventTarget()
  page.defaultView = new EventTarget()
  const root = new EventTarget()
  const calls = []
  let button
  const replace = () => {
    const path = {
      setAttribute(name, value) { this[name] = value },
      removeAttribute(name) { delete this[name] },
    }
    button = {
      path,
      querySelector: selector => selector === 'svg.drawn path' ? path : null,
      getBoundingClientRect: () => ({ left: 10, top: 20, width: 240, height: 56 }),
    }
    return button
  }
  root.ownerDocument = page
  root.contains = el => el === button
  root.closest = selector => selector === 'button[data-pencil]' ? button : null
  bindPencil(root, (el, code) => {
    calls.push({ el, code })
    replace()
  })
  function fire(type, x = 0, y = 0, options = {}) {
    const event = () => Object.assign(new Event(type, { cancelable: true }), {
      pointerId: 1, isPrimary: true, pointerType: 'touch', button: 0, detail: 1,
      clientX: x + 10, clientY: y + 20, ...options,
    })
    const e = event()
    if (type === 'blur') page.defaultView.dispatchEvent(e)
    else page.dispatchEvent(e)
    if (type === 'pointerdown' && !e.defaultPrevented) root.dispatchEvent(event())
    return e
  }
  return { fire, calls, replace }
}

test('delegated drags draw only on the path and finish once before the replacement can be clicked', () => {
  const { fire, calls, replace } = stage()
  const first = replace()
  fire('pointerdown', 12, 45)
  fire('pointermove', 120, 14)
  assert.equal(first.path.d, 'M12 45L120 14')
  fire('pointerup', 228, 31)
  fire('pointerup', 228, 31)
  assert.equal(calls.length, 1)
  assert.equal(calls[0].el, first)
  assert.equal(first.path.d, undefined)
  assert.equal(fire('click').defaultPrevented, true)
  fire('pointerdown', 228, 31, { pointerType: 'pen' })
  fire('pointermove', 120, 14, { pointerType: 'pen' })
  fire('pointerup', 12, 45, { pointerType: 'pen' })
  assert.equal(calls.length, 2)
  assert.notEqual(calls[1].el, first)
  assert.equal(calls[1].code, calls[0].code)
  assert.equal(fire('click').defaultPrevented, true)
})

test('short drags, scrolling, cancellation and replacement clear the path without opening a film', () => {
  const { fire, calls, replace } = stage()
  for (const action of ['short', 'vertical', 'pointercancel', 'blur', 'replaced']) {
    const button = replace()
    fire('pointerdown', 10, 10)
    const end = action === 'short' ? 60 : 110
    const y = action === 'vertical' ? 181 : 25
    assert.equal(fire('pointermove', end, y).defaultPrevented, false)
    if (action === 'replaced') replace()
    fire(['pointercancel', 'blur'].includes(action) ? action : 'pointerup', end, y)
    assert.equal(button.path.d, undefined)
    assert.equal(fire('click').defaultPrevented, true)
  }
  assert.equal(calls.length, 0)
})

test('keyboard clicks and taps reach the existing click handler even immediately after a stroke', () => {
  const { fire, calls, replace } = stage()
  replace()
  fire('pointerdown', 20, 10, { pointerType: 'mouse' })
  fire('pointerup', 91, 20, { pointerType: 'mouse' })
  assert.equal(calls.length, 1)
  assert.equal(fire('click', 0, 0, { detail: 0 }).defaultPrevented, false)
  fire('pointerdown', 90, 18)
  fire('pointermove', 91, 19)
  fire('pointerup', 92, 18)
  assert.equal(fire('click').defaultPrevented, false)
  assert.equal(calls.length, 1)
})
