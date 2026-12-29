const seconds = 10
const fps = 24

export function recordingType(canvas) {
  const Recorder = globalThis.MediaRecorder
  if (typeof canvas?.captureStream !== 'function' || typeof Recorder !== 'function') return ''
  // Earlier Safari versions only recorded MP4 and had no MIME probe.
  if (typeof Recorder.isTypeSupported !== 'function') return 'mp4'
  for (const type of ['mp4', 'webm']) {
    try {
      if (Recorder.isTypeSupported('video/' + type)) return type
    } catch { /* The next container may still work. */ }
  }
  return ''
}

export async function recordPreview(canvas, { draw, signal, onProgress, sound, context }) {
  const cancelled = () => signal.reason || new DOMException('예고편 저장을 취소했어요.', 'AbortError')
  if (signal?.aborted) throw cancelled()
  const type = recordingType(canvas)
  if (!type) throw new Error('이 브라우저에서는 예고편을 저장할 수 없어요.')
  const mimeType = 'video/' + type
  const doc = canvas.ownerDocument || document
  const win = doc.defaultView || window
  return new Promise((resolve, reject) => {
    const chunks = []
    let recorder, stream, video, audio, source, frame, timer, start
    let ended = false, stopping = false, last = -1
    const abort = () => finish(cancelled())
    const background = () => finish(new Error('화면을 벗어나 저장을 멈췄어요. 예고편을 다시 저장해 주세요.'))
    const visibility = () => { if (doc.hidden) background() }
    function deadline(ms) {
      clearTimeout(timer)
      timer = setTimeout(() => finish(new Error('예고편 저장이 지연돼 멈췄어요. 다시 시도해 주세요.')), ms)
    }
    function finish(error) {
      if (ended) return
      ended = true
      clearTimeout(timer)
      if (frame !== undefined) win.cancelAnimationFrame(frame)
      signal?.removeEventListener('abort', abort)
      doc.removeEventListener('visibilitychange', visibility)
      win.removeEventListener('pagehide', background)
      if (recorder) {
        recorder.onstop = recorder.ondataavailable = recorder.onerror = null
        if (recorder.state !== 'inactive') {
          try { recorder.stop() } catch { /* The encoder may already be shutting down. */ }
        }
      }
      if (source) {
        try { source.stop() } catch { /* Setup failed before the first sample. */ }
        source.disconnect()
      }
      // The audio track can exist even when adding it to the canvas failed.
      for (const track of new Set([...(stream?.getTracks() || []), ...(audio?.getTracks() || [])])) track.stop()
      if (error) reject(error)
      else if (!stopping || !chunks.length) reject(new Error('완성된 영상이 없어요. 다시 저장해 주세요.'))
      else resolve(new Blob(chunks, { type: mimeType }))
    }

    function paint(now) {
      if (ended || stopping) return
      if (doc.hidden) return background()
      try {
        if (video.readyState === 'ended' || (sound && context.state !== 'running'))
          throw new Error('녹화가 중단됐어요. 예고편을 다시 저장해 주세요.')
        // Use elapsed time, not a frame counter. A 120 Hz display must still
        // produce the same ten-second film as a 60 Hz display.
        const t = Math.min(seconds, Math.max(0, (now - start) / 1000))
        const index = Math.floor(t * fps)
        if (index > last) {
          last = index
          draw(t)
          if (ended) return
          video.requestFrame?.()
          onProgress?.(t)
          if (ended) return
        }
        if (t < seconds) frame = win.requestAnimationFrame(paint)
        else {
          stopping = true
          deadline(5000)
          recorder.stop()
        }
      } catch (error) { finish(error) }
    }

    async function begin() {
      if (doc.hidden) return background()
      if (sound && context?.state === 'suspended') await context.resume()
      if (ended) return
      if (doc.hidden) return background()
      if (sound && context?.state !== 'running') throw new Error('예고편 소리를 준비하지 못했어요.')
      stream = canvas.captureStream(fps)
      video = stream.getVideoTracks()[0]
      if (!video) throw new Error('화면을 녹화할 수 없어요.')
      if (sound) {
        const destination = context.createMediaStreamDestination()
        audio = destination.stream
        source = context.createBufferSource()
        source.buffer = sound
        source.connect(destination)
        stream.addTrack(audio.getAudioTracks()[0])
      }
      // Prefer a combination also understood by phone galleries when available.
      const avc = 'video/mp4;codecs=' + (sound ? 'avc1.42E01F,mp4a.40.2' : 'avc1.42E01F')
      const typeHint = type === 'mp4' && MediaRecorder.isTypeSupported?.(avc) ? avc : mimeType
      recorder = new MediaRecorder(stream, { mimeType: typeHint, videoBitsPerSecond: 5000000 })
      recorder.ondataavailable = ({ data }) => { if (data?.size) chunks.push(data) }
      recorder.onerror = event => finish(event.error || new Error('영상을 저장하지 못했어요.'))
      // The last dataavailable event precedes stop, even without a timeslice.
      recorder.onstop = () => finish()
      recorder.start()
      if (ended) return
      source?.start()
      start = win.performance.now()
      deadline(seconds * 1000 + 3000)
      paint(start)
    }
    signal?.addEventListener('abort', abort)
    doc.addEventListener('visibilitychange', visibility)
    win.addEventListener('pagehide', background)
    deadline(5000)
    begin().catch(finish)
  })
}
