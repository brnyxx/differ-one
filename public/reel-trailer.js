import { escapeHtml as h, ext, source } from './text.js'
import { firstFriday, ticketCode } from './reel-model.js'
import { cutCode, readCut, penLayer } from './reel-cut-model.js'
import { projector } from './reel-cut-art.js'
import { bindPencil, defaultLine } from './reel-pencil.js'
import { recordPreview, recordingType } from './reel-recording.js'
import { programme } from './reel-programme.js'
import { viewing } from './reel-watch.js'
import { brand, film, time, credit, recordedAnswer } from './reel-view.js'

function reference(issue, { row, kind, slug, gap }) {
  const list = row.titles.map(key => {
    const anchor = film(issue, key)
    return key === slug ? '<strong>' + anchor + '</strong>' : kind === 's' ? '<s>' + anchor + '</s>' : anchor
  }).join(' · ')
  const note = gap ? '〈' + film(issue, gap.slug) + '〉 없이 나온 유일한 답변의 두 편이에요.' :
    kind === 's' ? '다른 제목에 선을 그으면 이 한 편이 남아요.' : '이 답변에서 고른 한 편이에요.'
  return `<details class="cut-source"><summary>${brand(row.ai)} ${time(row.week)} 측정 · 답변에 나온 영화</summary>
    <p>${h(issue.text)}<br>${list}</p><p>${note}</p>
    <p>${credit(issue)} · <a href="${source('q', issue.slug)}" ${ext}>최신 질문 열기 ↗</a></p>
    ${recordedAnswer(issue, row)}
    <a href="/e/movie/${encodeURIComponent(slug)}?week=${issue.week}">이 영화가 나온 다른 답변 보기</a>
  </details>`
}

const controls = `<div class="projection">
  <canvas width="720" height="1280" role="img" aria-label="10초 금요 영화제 예고편. 영화 선정 근거는 답변 목록에서 읽을 수 있어요."></canvas>
  <div class="transport"><button data-play disabled>재생</button><progress max="10" value="0" aria-label="예고편 진행 시간"></progress><button data-sound disabled>소리 켜기</button></div>
</div>`

function panel(issue, clip, guest) {
  const { slug, date } = clip
  const title = h(programme[slug].title)
  const offer = viewing(slug)
  const share = `<div class="clip-actions">
      <button class="primary" data-send>${navigator.share ? '예고편 공유' : '예고편 링크 복사'}</button>
      <button data-save hidden>영상 저장</button>
    </div>`
  const result = `<div class="cut-info">
    <p class="cut-date">${h(date)} 금요일 저녁 8시</p>
    ${guest ? `<h1 id="cut-title">〈${title}〉 <br>같이 볼래요<span class="ink">?</span></h1>
      <p>${h(programme[slug].intro)}</p>
      <a href="${h(offer.href)}" class="primary" ${ext}>${h(offer.label)} ↗</a>
      <p>${h(offer.note)}</p>
      <button class="pass-on" data-pencil>〈${title}〉 봤다면 지워 보기 ${penLayer}</button>
      <p>줄을 긋거나 누르면 다른 영화로 답장할 수 있어요.</p>` : `<h2 id="cut-title">〈${title}〉</h2>
      <p>${clip.line !== defaultLine ? '직접 그은 선이 예고편에 들어갔어요.' : '답변에서 영화를 고른 과정을 담았어요.'} 같이 보고 싶은 사람에게 보내세요.</p>
      ${share}
      <p class="privacy">날짜와 영화, 선을 그은 답변만 공유돼요. 관람 목록과 도장은 이 기기에 남아요.</p>`}
    <div role="status" class="cut-feedback"></div>
    ${reference(issue, clip)}
    ${guest ? '<a class="start-own" href="/">내가 본 영화로 다시 만들기</a>' : ''}
  </div>`
  return `<div class="cut-layout">${controls}${result}</div>`
}

function play(root, issue, clip, guest) {
  const $ = selector => root.querySelector(selector)
  const canvas = $('canvas')
  const play = $('[data-play]')
  const vol = $('[data-sound]')
  const save = $('[data-save]')
  const send = $('[data-send]')
  const progress = $('progress')
  const status = $('.cut-feedback')
  const url = location.origin + cutCode(issue, clip)
  const abort = new AbortController()
  const { signal } = abort
  let frame, origin, elapsed = 0, last = -1, playing = false, recording = false
  let context, audio, muted = true, track, file, objectUrl, draw
  const message = s => { status.textContent = s }
  const timeout = setTimeout(() => message('예고편을 준비하고 있어요. 잠시만 기다려 주세요.'), 2200)

  function stopTrack() {
    if (track) {
      track.stop()
      track.disconnect()
      track = undefined
    }
  }
  function sync() {
    stopTrack()
    if (!playing || muted || !audio || elapsed >= 10) return
    track = context.createBufferSource()
    track.buffer = audio
    track.connect(context.destination)
    track.start(0, elapsed)
  }
  async function prepareAudio() {
    try {
      const Audio = window.AudioContext || window.webkitAudioContext
      context ||= new Audio()
      if (context.state !== 'running') await Promise.race([
        context.resume(), new Promise(resolve => setTimeout(resolve, 2500)),
      ])
      if (!audio && !signal.aborted) {
        const request = new AbortController()
        const stop = () => request.abort()
        const timer = setTimeout(stop, 5500)
        signal.addEventListener('abort', stop, { once: true })
        try {
          const res = await fetch('/reel-cut.mp3', { signal: request.signal })
          if (res.ok) audio = await context.decodeAudioData(await res.arrayBuffer())
        } finally {
          clearTimeout(timer)
          signal.removeEventListener('abort', stop)
        }
      }
      return context.state === 'running' && audio
    } catch { return false }
  }
  function pause() {
    playing = false
    cancelAnimationFrame(frame)
    stopTrack()
    play.textContent = elapsed >= 10 ? '다시 재생' : '재생'
  }
  function tick(now) {
    elapsed = Math.max(0, Math.min(10, (now - origin) / 1000))
    if (last !== Math.floor(elapsed * 24)) {
      last = Math.floor(elapsed * 24)
      draw(elapsed)
      progress.value = elapsed
    }
    if (elapsed >= 10) return pause()
    frame = requestAnimationFrame(tick)
  }
  function start() {
    if (playing || !draw || recording) return
    if (elapsed >= 10) elapsed = 0
    playing = true
    play.textContent = '일시 정지'
    origin = performance.now() - 1000 * elapsed
    sync()
    tick(performance.now())
  }
  function close() {
    abort.abort()
    clearTimeout(timeout)
    pause()
    if (context) context.close().catch(() => {})
    if (objectUrl) URL.revokeObjectURL(objectUrl)
    if (!guest) root.remove()
  }
  function download() {
    const a = document.createElement('a')
    a.download = file.name
    a.href = objectUrl
    root.append(a)
    a.click()
    a.remove()
  }
  async function exportFile() {
    if (file) return download()
    pause()
    recording = true
    play.disabled = vol.disabled = save.disabled = true
    message('10초 동안 이 화면을 열어 두세요. 파일에는 소리가 들어가요.')
    try {
      const sound = await prepareAudio()
      if (signal.aborted) return
      if (!sound) message('소리를 불러오지 못해 무음으로 저장해요.')
      const blob = await recordPreview(canvas, { draw, signal, sound, context, onProgress(t) {
        progress.value = elapsed = t
        save.textContent = Math.ceil(10 - t) + '초 남음'
      } })
      if (signal.aborted) return
      const type = blob.type.endsWith('mp4') ? 'mp4' : 'webm'
      file = new File([blob], '남은-한-편-' + clip.date + '.' + type, { type: blob.type })
      objectUrl = URL.createObjectURL(file)
      download()
      message(type.toUpperCase() + ' 영상이 완성됐어요.' + (!sound ? ' 무음 영상이에요.' : ''))
      if (navigator.canShare?.({ files: [file] })) {
        const button = document.createElement('button')
        button.textContent = '영상 파일 공유'
        button.onclick = () => navigator.share({ files: [file] }).catch(e => {
          if (e.name !== 'AbortError') message('영상을 저장한 뒤 파일로 보내 주세요.')
        })
        status.append(button)
      }
    } catch (e) {
      if (!signal.aborted) message('저장을 마치지 못했어요. 다시 시도하거나 예고편 링크를 보내세요.')
    } finally {
      recording = false
      play.disabled = vol.disabled = save.disabled = false
      last = -1
      save.textContent = file ? '다시 저장' : '영상 저장'
      pause()
    }
  }
  if (!guest) {
    $('[data-dismiss]').onclick = () => root.close()
    root.addEventListener('close', close, { once: true })
    save.onclick = exportFile
    send.onclick = async () => {
      try {
        if (navigator.share) {
          await navigator.share({ title: '금요 영화제', text: '〈' + programme[clip.slug].title + '〉 같이 볼래요?', url })
        } else {
          await navigator.clipboard.writeText(url)
          message('예고편 링크를 복사했어요.')
        }
      } catch (e) {
        if (e.name === 'AbortError') return
        message('주소를 복사해서 보내세요.')
        const input = document.createElement('input')
        input.readOnly = true
        input.setAttribute('aria-label', '예고편 주소')
        input.value = url
        status.append(input)
        input.select()
      }
    }
  } else {
    const next = (button, code) => {
      const friday = firstFriday()
      location.assign(ticketCode(issue, [clip.slug], clip.date < friday ? friday : clip.date) + '&pen=' + code)
    }
    bindPencil(root, next)
    $('[data-pencil]').onclick = () => next(null, defaultLine)
  }
  document.addEventListener('visibilitychange', () => { if (document.hidden && playing) pause() }, { signal })
  window.addEventListener('pagehide', e => { if (!e.persisted) close(); else pause() }, { signal })
  play.onclick = () => playing ? pause() : start()
  vol.onclick = async () => {
    if (muted && !await prepareAudio()) return message('소리를 준비하지 못했어요. 다시 눌러 주세요.')
    if (signal.aborted) return
    muted = !muted
    vol.textContent = muted ? '소리 켜기' : '소리 끄기'
    if (!muted && !playing) start()
    else sync()
  }
  projector(canvas, issue, clip, url).then(render => {
    if (signal.aborted) return
    clearTimeout(timeout)
    draw = render
    draw(0)
    message('')
    play.disabled = vol.disabled = false
    if (save && recordingType(canvas)) save.hidden = false
    if (!document.hidden && !matchMedia('(prefers-reduced-motion: reduce)').matches) start()
  }).catch(() => {
    clearTimeout(timeout)
    message('이 화면에서 예고편을 재생하지 못했어요. 아래 답변에서 영화를 확인할 수 있어요.')
  })
}

export function preview(issue, clip) {
  const modal = document.createElement('dialog')
  modal.className = 'cut-dialog'
  modal.setAttribute('aria-labelledby', 'cut-title')
  modal.innerHTML = `<div class="dialog-head"><strong>금요 영화제 · 10초 예고편</strong><button data-dismiss>닫기</button></div>${panel(issue, clip, false)}`
  document.body.append(modal)
  modal.showModal()
  play(modal, issue, clip, false)
}

export function receive(issue) {
  const stage = document.getElementById('stage')
  const clip = readCut(issue, location.hash)
  if (!clip || new URLSearchParams(location.search).get('week') !== issue.week) {
    stage.innerHTML = '<p class="delayed" role="status">예고편의 원래 답변을 찾지 못했어요. <a href="/">새 상영표 만들기</a></p>'
    return
  }
  document.title = '〈' + programme[clip.slug].title + '〉 금요 영화제 초대장 · 남은 한 편'
  stage.innerHTML = `<section class="guest-cut">${panel(issue, clip, true)}</section>`
  play(stage.querySelector('.guest-cut'), issue, clip, true)
}
