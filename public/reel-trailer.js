import { escapeHtml as h, ext, source } from './text.js'
import { firstFriday, openingTrio } from './reel-model.js'
import { cutCode, readCut, penLayer, replyCode, excluded } from './reel-cut-model.js'
import { download, invitationCalendar } from './reel-export.js'
import { projector } from './reel-cut-art.js'
import { bindPencil, defaultLine } from './reel-pencil.js'
import { recordPreview, recordingType } from './reel-recording.js'
import { absentSentence, proposalLine, remainingSentence, sequence } from './reel-feature.js'
import { programme } from './reel-programme.js'
import { homeScreen, viewing } from './reel-watch.js'
import { art, info, brand, film, time, credit, nFilms, recordedAnswer } from './reel-view.js'

function reference(issue, { row, kind, slug, gap }) {
  const list = row.titles.map(key => {
    const anchor = film(issue, key)
    return key === slug ? '<strong>' + anchor + '</strong>' : kind === 's' || kind === 'u' ? '<s>' + anchor + '</s>' : anchor
  }).join(' · ')
  const note = kind === 'u' ? '다른 답변에도 나온 영화에만 줄을 그었어요. 친구의 관람 기록은 담지 않았어요.' :
    gap ? '〈' + film(issue, gap.slug) + '〉 없이 나온 유일한 답변의 두 편이에요.' :
    kind === 's' ? '다른 제목에 선을 그으면 이 한 편이 남아요.' : '이 답변에서 고른 한 편이에요.'
  return `<details class="cut-source"><summary>${brand(row.ai)} ${time(row.week)} 측정 · 답변에 나온 영화</summary>
    <p>${h(issue.text)}<br>${list}</p><p>${note}</p>
    <p>${credit(issue)} · <a href="${source('q', issue.slug)}" ${ext}>최신 질문 열기 ↗</a></p>
    ${recordedAnswer(issue, row)}
    <a href="/e/movie/${encodeURIComponent(slug)}?week=${issue.week}">이 영화가 나온 다른 답변 보기</a>
  </details>`
}

const controls = `<div class="projection"><div class="film-loading">10초 예고편을 불러오는 중이에요.</div>
  <canvas width="720" height="1280" role="img" aria-label="10초 금요 영화제 예고편. 영화 선정 근거는 답변 목록에서 읽을 수 있어요."></canvas>
  <div class="transport"><button data-play disabled>재생</button><progress max="10" value="0" aria-label="예고편 진행 시간"></progress><button data-sound disabled>소리 켜기</button></div>
</div>`

const showtime = date => Number(date.slice(5, 7)) + '월 ' + Number(date.slice(-2)) + '일 금요일 저녁 8시'
function screening({ date, slug }) {
  const venue = viewing(slug).caption.split(' · ')[0]
  return `<div class="cut-when"><time class="cut-date" datetime="${h(date)}">${h(date.slice(0, 4))}년 ${showtime(date)}</time>
    <span>${homeScreen(slug) ? '집에서 · ' : ''}${h(venue)}</span></div>`
}
const copyNote = '<div class="copy-feedback" role="status" aria-atomic="true"></div>'

function guestOffer(issue, clip) {
  const { slug, row, kind, line, gap, passed } = clip
  const expired = clip.date < firstFriday()
  const trio = row.titles.length === 4 && openingTrio(issue)
  const companion = trio?.row?.id === row.id && trio.fourth === slug && trio.exact === 1
  const movie = programme[slug]
  const offer = viewing(slug)
  const intro = movie.intro.match(/^.*?[.?!](?=\s|$)/)?.[0] || movie.intro
  const access = slug !== '하녀' && offer.caption.split(' · ')[1]
  return `<h1 id="cut-title"><span>〈${h(movie.title)}〉</span> <span>같이 볼래요<span class="ink">?</span></span></h1>
    ${passed.length ? `<div class="invited-answer">
      ${proposalLine(issue, passed, slug, line, { guest: true })}
      <small>${kind === 's' && remainingSentence(row, slug, passed) || '답장할 때도 줄을 그은 영화는 빼고 골라요.'}<br>
        <a href="${source('q', issue.slug)}" ${ext}>${brand(row.ai)} ${time(row.week)} 답변 · GenRank.com ↗</a></small>
      </div>` :
      kind === 'u' ? `<p class="invited-why">${time(row.week)} ${brand(row.ai)} 답변에서 다른 답변과 겹치는 ${nFilms(row.titles.length - 1)}을 지우니 이 영화만 남았어요.<br>${credit(issue)} · 답변 ${issue.rows.length}개</p>` :
      (companion || kind === 's') && row.titles.length <= 6 ? `<div class="invited-answer">${sequence(issue, { ...row, slug, hit: kind === 's' ? row.titles.filter(key => key !== slug) : [] }, line)}
      <small>${kind === 's' ? '추천 목록에서 ' + nFilms(row.titles.length - 1) + '을 지우고 남은 한 편이에요.' : '함께 추천된 네 편 중 가장 드물게 나온 영화예요.'}<br>
        <a href="${source('q', issue.slug)}" ${ext}>${brand(row.ai)} ${time(row.week)} 답변 · GenRank.com ↗</a></small></div>` :
      gap ? `<div class="invited-answer">${proposalLine(issue, [gap.slug], slug, line, { guest: true })}
        <small>${absentSentence(issue, gap, slug)}<br>
        <a href="${source('q', issue.slug)}" ${ext}>${brand(row.ai)} ${time(row.week)} 답변 · GenRank.com ↗</a></small></div>` : ''}
    <div class="cut-film">${art(slug)}
      <div><strong>${info(movie)}</strong><p>${h(intro)}</p></div>
    </div>
    <a href="${h(offer.href)}" class="primary cut-venue" ${ext}>${h(offer.label)}
      <span>${access ? h(access) + ' ' : ''}↗<span class="sr"> (새 창)</span></span>
    </a>
    <p class="cut-guide">${h(slug === '하녀' ? '김기영 감독의 1960년작 〈하녀〉를 고르세요.' : offer.note)}</p>
    ${expired ? `<p class="cut-guide">약속 시간이 지났어요. ${showtime(firstFriday())}로 다시 제안해 보세요.</p>` : ''}
    <button class="primary accept-cut" data-reply>${expired ? '다음 금요일 제안 복사' : '같이 볼게요 · 답장 복사'}</button>
    ${copyNote}
    <button class="pass-on" data-pencil aria-describedby="pen-help">이미 봤어요 · ${expired ? '다른 영화 찾기' : '그날 볼 다른 영화 찾기'} ${penLayer}</button>
    <p id="pen-help" class="cut-guide">복사한 답장은 친구와의 대화창에 붙여 넣어 보내세요.</p>`
}

function sharingNote(clip) {
  const crossed = excluded(clip)
  if (!crossed.length) return '영화와 날짜, 추천한 AI의 답변' + (clip.line !== defaultLine ? '과 직접 그은 선' : '') +
    '을 공유해요. 내 관람 기록은 이 기기에만 남아요.'
  const titles = crossed.slice(-2).map(key => '〈' + h(programme[key].title) + '〉').join(' ')
  const count = crossed.length === 1 ? '이 영화를' : '이 ' + nFilms(crossed.length) + '을'
  return '초대장에는 ' + titles + (crossed.length > 2 ? ' 등 ' + crossed.length + '편' : '') +
    '에 줄이 그어져요. 친구가 답장할 때도 ' + count + ' 빼고 골라요. 관람 기록은 보내지 않아요.'
}

function panel(issue, clip, guest, reply = false) {
  const invitation = guest ? screening(clip) + guestOffer(issue, clip) : `
    <div class="clip-actions">
      <button class="primary" data-send>${reply ? '답장' : '초대'} 링크 복사</button>
      ${navigator.share ? '<button data-share>공유 메뉴</button>' : ''}
      <button data-save hidden>영상 저장</button>
    </div>
    ${copyNote}
    <p class="privacy">${sharingNote(clip)}</p>`
  return `<div class="cut-layout">
    <div class="cut-info">
      ${invitation}
    </div>
    <div class="cut-player">
      ${controls}
      <div role="status" class="cut-feedback"></div>
    </div>
    <div class="cut-extra">
      ${reference(issue, clip)}
      ${guest ? '<a class="start-own" href="/">내가 본 영화로 다시 만들기</a>' : ''}
    </div>
  </div>`
}

function manualCopy(feedback, text, label, reason = '자동으로 복사하지 못했어요.') {
  feedback.textContent = reason + ' 아래 내용을 선택해 복사해 주세요.'
  const field = document.createElement('textarea')
  field.readOnly = true
  field.rows = 2
  field.setAttribute('aria-label', label)
  field.value = text
  feedback.append(field)
  field.onclick = () => field.select()
  field.focus({ preventScroll: true })
  field.select()
  field.scrollIntoView({ block: 'nearest' })
}

function dateButton(issue, clip) {
  const button = document.createElement('button')
  button.className = 'one-night'
  button.textContent = '〈' + programme[clip.slug].title + '〉 일정 파일 받기'
  button.onclick = () => {
    const event = invitationCalendar(clip, issue.text, source('q', issue.slug))
    download(new Blob([event], { type: 'text/calendar;charset=utf-8' }), 'the-one-' + clip.date + '.ics')
  }
  return button
}

export function bindCopy(button, feedback, text, label, { issue, clip, message }) {
  const original = button.textContent
  button.onclick = async () => {
    if (button.getAttribute('aria-busy') === 'true') return
    button.setAttribute('aria-busy', 'true')
    try {
      await navigator.clipboard.writeText(text)
      button.textContent = label + ' 복사 완료'
      button.dataset.copied = 'true'
      const preview = message ? '“' + text + '”' : showtime(clip.date) + ' · 〈' + programme[clip.slug].title + '〉'
      feedback.replaceChildren(preview, document.createElement('br'), '복사했어요. 대화창에 붙여 넣어 보내세요.')
      feedback.append(dateButton(issue, clip))
      if (!message) {
        const details = document.createElement('details')
        const caption = document.createElement('summary')
        caption.textContent = '복사한 주소 보기'
        const url = document.createElement('span')
        url.textContent = text
        url.className = 'copied-url'
        details.append(caption, url, '주소 속 날짜는 AI 답변의 측정 기준일이에요.')
        feedback.append(details)
      }
    } catch {
      button.textContent = original
      delete button.dataset.copied
      if (button.isConnected) manualCopy(feedback, text, label)
    } finally {
      button.removeAttribute('aria-busy')
    }
  }
}

function play(root, issue, clip, guest, reply = false) {
  const $ = selector => root.querySelector(selector)
  const canvas = $('canvas')
  const play = $('[data-play]')
  const vol = $('[data-sound]')
  const save = $('[data-save]')
  const send = $('[data-send]')
  const share = $('[data-share]')
  const feedback = $('.copy-feedback')
  const progress = $('progress')
  const status = $('.cut-feedback')
  const url = location.origin + cutCode(issue, clip)
  const abort = new AbortController()
  const { signal } = abort
  let frame, origin, observer, elapsed = 0, last = -1, playing = false, recording = false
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
    observer?.disconnect()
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
    observer?.disconnect()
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
    const label = reply ? '답장 링크' : '초대 링크'
    bindCopy(send, feedback, url, label, { issue, clip })
    if (share) share.onclick = async () => {
      const text = showtime(clip.date) + '에 〈' + programme[clip.slug].title + '〉 ' + (reply ? '어때요?' : '같이 볼래요?')
      try {
        await navigator.share({ title: '금요 영화제', text, url })
        share.textContent = '공유 앱 열림'
        feedback.textContent = '공유 앱에서 전송 여부를 확인해 주세요.'
      } catch (e) {
        if (e.name === 'AbortError' || signal.aborted) return
        share.textContent = '공유 메뉴'
        manualCopy(feedback, url, label, '공유 메뉴를 열지 못했어요.')
      }
    }
  } else {
    const friday = firstFriday()
    const expired = clip.date < friday
    const date = expired ? friday : clip.date
    const answer = (expired ? '' : '좋아요! ') + showtime(date) + '에 〈' + programme[clip.slug].title + '〉 ' +
      (expired ? '같이 볼까요?' : '같이 봐요.')
    bindCopy($('[data-reply]'), feedback, answer, '답장', { issue, clip: { ...clip, date }, message: true })
    const next = (button, code) => {
      window.scrollTo({ top: 0, behavior: 'instant' })
      location.assign(replyCode(issue, clip, code))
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
    $('.film-loading').remove()
    message('')
    play.disabled = vol.disabled = false
    if (save && recordingType(canvas)) save.hidden = false
    if (document.hidden || matchMedia('(prefers-reduced-motion: reduce)').matches) return
    if (!guest || !window.IntersectionObserver) return start()
    // On a phone the invitation comes first. Do not finish the clip offscreen.
    observer = new IntersectionObserver(entries => {
      if (!signal.aborted && !document.hidden && entries.some(e => e.intersectionRatio >= .4)) start()
    }, { threshold: .4 })
    observer.observe(canvas)
  }).catch(() => {
    clearTimeout(timeout)
    $('.film-loading')?.remove()
    $('canvas').hidden = true
    message('이 화면에서 예고편을 재생하지 못했어요. 아래 답변에서 영화를 확인할 수 있어요.')
  })
}

export function preview(issue, clip, reply = false) {
  const modal = document.createElement('dialog')
  modal.className = 'cut-dialog'
  modal.setAttribute('aria-labelledby', 'cut-title')
  modal.innerHTML = `<div class="dialog-head">
    <div>${screening(clip)}
      <h2 id="cut-title">〈${h(programme[clip.slug].title)}〉 <span>${reply ? '어때요?' : '같이 볼래요?'}</span></h2>
    </div>
    <button data-dismiss>닫기</button>
  </div>${panel(issue, clip, false, reply)}`
  document.body.append(modal)
  modal.showModal()
  play(modal, issue, clip, false, reply)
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
