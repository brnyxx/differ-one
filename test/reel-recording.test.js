import assert from 'node:assert/strict'
import { getEventListeners } from 'node:events'
import { test } from 'node:test'
import { recordingType, recordPreview } from '../public/reel-recording.js'

// Advance the display and the encoder independently. A recorder can still
// send its final data after the user closes the preview.
function display(t) {
  const original = globalThis.MediaRecorder
  t.after(() => {
    if (original) globalThis.MediaRecorder = original
    else delete globalThis.MediaRecorder
  })
  let recorder, next
  globalThis.MediaRecorder = class {
    static isTypeSupported(type) { return ['video/mp4', 'video/webm'].includes(type) }
    constructor(stream, options) {
      this.stream = stream
      this.mimeType = options.mimeType
      recorder = this
    }
    start() { this.state = 'recording' }
    stop() { this.state = 'inactive' }
    push(data) { this.ondataavailable?.({ data: new Blob([data]) }) }
  }
  const win = Object.assign(new EventTarget(), {
    performance: { now: () => 450 },
    requestAnimationFrame(callback) { next = callback; return 1 },
    cancelAnimationFrame() { next = null },
  })
  const doc = Object.assign(new EventTarget(), { defaultView: win })
  const video = { stop: t.mock.fn() }
  const audio = { stop: t.mock.fn() }
  const tracks = [video]
  const canvas = {
    ownerDocument: doc,
    captureStream: t.mock.fn(() => ({
      getTracks: () => tracks, getVideoTracks: () => [video], addTrack: track => tracks.push(track),
    })),
  }
  const output = { stream: { getTracks: () => [audio], getAudioTracks: () => [audio] } }
  const source = { connect: t.mock.fn(), start: t.mock.fn(), stop: t.mock.fn(), disconnect: t.mock.fn() }
  const context = {
    state: 'running', createMediaStreamDestination: () => output, createBufferSource: () => source,
    get destination() { throw new Error('Recording must not play through the speakers') },
  }
  function released() {
    assert.ok(!next)
    assert.equal(video.stop.mock.callCount(), 1)
    assert.equal(getEventListeners(doc, 'visibilitychange').length, 0)
    assert.equal(getEventListeners(win, 'pagehide').length, 0)
    if (recorder) assert.equal(recorder.state, 'inactive')
  }
  return {
    canvas, doc, win, source, output, context, audio, released,
    get recorder() { return recorder },
    at(seconds) { next(450 + seconds * 1000) },
  }
}

test('format probing prefers MP4 and never starts a capture', async t => {
  const { canvas } = display(t)
  assert.equal(recordingType(canvas), 'mp4')
  assert.equal(recordingType({}), '')
  MediaRecorder.isTypeSupported = undefined
  assert.equal(recordingType(canvas), 'mp4')
  MediaRecorder.isTypeSupported = () => false
  assert.equal(recordingType(canvas), '')
  await assert.rejects(recordPreview(canvas, { draw() {} }), /브라우저/)
  assert.equal(canvas.captureStream.mock.callCount(), 0)
})

test('ten seconds of drawing wait for the final data and use only the supplied audio buffer', async t => {
  const view = display(t)
  const { canvas, source, output, context, audio } = view
  const sound = {}
  const frames = [], progress = []
  const result = recordPreview(canvas, {
    sound, context, draw: value => frames.push(value), onProgress: value => progress.push(value),
  })
  assert.deepEqual(canvas.captureStream.mock.calls[0].arguments, [24])
  assert.equal(source.buffer, sound)
  assert.equal(source.connect.mock.calls[0].arguments[0], output)
  assert.equal(source.start.mock.callCount(), 1)
  assert.equal(view.recorder.stream.getTracks()[1], audio)
  view.at(0.01)
  view.at(1.25)
  view.recorder.push('first')
  view.at(10.01)
  assert.deepEqual(frames, [0, 1.25, 10])
  assert.deepEqual(progress, frames)
  view.recorder.push('last')
  view.recorder.onstop()
  const blob = await result
  assert.equal(blob.type, 'video/mp4')
  assert.equal(await blob.text(), 'firstlast')
  assert.equal(source.disconnect.mock.callCount(), 1)
  assert.equal(source.stop.mock.callCount(), 1)
  assert.equal(audio.stop.mock.callCount(), 1)
  view.released()
})

test('WebM fallback records a single video track without an audio context', async t => {
  const view = display(t)
  MediaRecorder.isTypeSupported = type => type === 'video/webm'
  assert.equal(recordingType(view.canvas), 'webm')
  const result = recordPreview(view.canvas, { draw() {} })
  assert.equal(view.recorder.stream.getTracks().length, 1)
  assert.equal(view.recorder.mimeType, 'video/webm')
  view.at(10)
  view.recorder.push('frame')
  view.recorder.onstop()
  assert.equal((await result).type, 'video/webm')
  view.released()
})

test('cancellation during encoder flush discards partial output and late events', async t => {
  const view = display(t)
  const controller = new AbortController()
  const result = recordPreview(view.canvas, { draw() {}, signal: controller.signal })
  const lateStop = view.recorder.onstop
  view.recorder.push('partial')
  view.at(10)
  controller.abort()
  lateStop()
  await assert.rejects(result, { name: 'AbortError' })
  assert.equal(getEventListeners(controller.signal, 'abort').length, 0)
  view.released()
})

test('closing the preview before audio resumes prevents a late capture', async t => {
  const view = display(t)
  const controller = new AbortController()
  let resume
  view.context.state = 'suspended'
  view.context.resume = () => new Promise(resolve => { resume = resolve })
  const result = recordPreview(view.canvas, {
    draw() {}, context: view.context, sound: {}, signal: controller.signal,
  })
  controller.abort()
  await assert.rejects(result, { name: 'AbortError' })
  view.context.state = 'running'
  resume()
  await Promise.resolve()
  assert.equal(view.canvas.captureStream.mock.callCount(), 0)
  assert.equal(getEventListeners(view.doc, 'visibilitychange').length, 0)
})

test('missing encoder output and background transitions cannot produce a partial download', async t => {
  for (const mode of ['empty', 'hidden', 'pagehide', 'timeout']) {
    await t.test(mode, async t => {
      const view = display(t)
      if (mode === 'timeout') t.mock.timers.enable({ apis: ['setTimeout'] })
      const result = recordPreview(view.canvas, { draw() {} })
      if (mode === 'hidden') {
        view.doc.hidden = true
        view.doc.dispatchEvent(new Event('visibilitychange'))
      } else if (mode === 'pagehide') view.win.dispatchEvent(new Event('pagehide'))
      else {
        view.at(10)
        if (mode === 'timeout') t.mock.timers.tick(6000)
        else view.recorder.onstop()
      }
      await assert.rejects(result)
      view.released()
    })
  }
})

test('the destination track is released even if creating the audio source fails', async t => {
  const view = display(t)
  view.context.createBufferSource = () => { throw new Error('source failed') }
  await assert.rejects(recordPreview(view.canvas, { draw() {}, context: view.context, sound: {} }), /source failed/)
  assert.equal(view.audio.stop.mock.callCount(), 1)
  view.released()
})
