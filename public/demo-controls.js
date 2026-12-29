const $ = selector => document.querySelector(selector)

export function setupFilm(script) {
  const params = new URLSearchParams(location.search)
  const openTranscript = () => { if (location.hash === '#script') script.open = true }
  openTranscript()
  window.addEventListener('hashchange', openTranscript)
  const video = $('.demo-player video')
  const cover = $('.play-cover')
  const toggle = $('#film-captions')
  const track = video.querySelector('track')
  if (track?.track && video.textTracks) {
    const syncCaptions = () => {
      const enabled = track.track.mode === 'showing'
      toggle.setAttribute('aria-pressed', String(enabled))
      toggle.textContent = enabled ? '자막 끄기' : '자막 켜기'
      toggle.hidden = track.readyState === HTMLTrackElement.ERROR
      $('.demo-cc-error').hidden = !toggle.hidden
    }
    toggle.addEventListener('click', () => {
      track.track.mode = track.track.mode === 'showing' ? 'disabled' : 'showing'
      syncCaptions()
    })
    track.addEventListener('error', syncCaptions)
    video.textTracks.addEventListener('change', syncCaptions)
    syncCaptions()
  }
  const chapters = [...document.querySelectorAll('[data-action=play-chapter]')].reverse()
  // A link such as /demo?t=7 uses the chapter's displayed second. Sound still waits for a tap.
  const second = params.get('t')
  const entry = chapters.find((b) => String(Math.floor(Number(b.dataset.start))) === second)
  if (entry && Number(entry.dataset.start) > 0) {
    cover.dataset.start = entry.dataset.start
    const label = entry.querySelector('span').textContent + '부터 재생'
    cover.querySelector('span').textContent = label
    cover.setAttribute('aria-label', '홍보 영상 ' + label)
  }
  let active = chapters.at(-1)
  const updateChapter = () => {
    const at = !cover.hidden && entry ? Number(entry.dataset.start) : video.currentTime
    const current = chapters.find((b) => Number(b.dataset.start) <= at) || chapters.at(-1)
    if (current === active) return
    active.removeAttribute('aria-current')
    current.setAttribute('aria-current', 'step')
    active = current
  }
  const showControls = () => {
    cover.hidden = true
    video.controls = true
  }
  const showFailure = () => {
    showControls()
    $('.demo-error').hidden = false
  }
  video.addEventListener('timeupdate', updateChapter)
  video.addEventListener('seeked', updateChapter)
  video.addEventListener('error', showFailure)
  video.querySelector('source:last-of-type').addEventListener('error', showFailure)
  video.addEventListener('play', showControls)
  video.addEventListener('playing', () => { $('.demo-error').hidden = true })
  if (video.error || video.networkState === video.NETWORK_NO_SOURCE) showFailure()
  else if (video.paused && !video.currentTime) {
    video.controls = false
    cover.hidden = false
  }
  updateChapter()
}
export async function playFilm(start) {
  const video = $('.demo-player video')
  $('.play-cover').hidden = true
  video.controls = true
  if (start !== undefined) {
    // Chromium can retain both touching WebVTT cues when seeking exactly to their boundary.
    const seek = () => { video.currentTime = Number(start) > 0 ? Number(start) + 0.001 : 0 }
    if (video.readyState) seek()
    else video.addEventListener('loadedmetadata', seek, { once: true })
    const { top, bottom } = video.getBoundingClientRect()
    if (top < 0 || bottom > innerHeight) video.scrollIntoView({ block: 'center' })
  }
  video.focus({ preventScroll: true })
  try {
    await video.play()
  } catch (error) {
    if (error.name !== 'AbortError') $('.demo-error').hidden = false
  }
}

if ($('[data-reel-video]')) {
  setupFilm($('#script'))
  const openAnswer = () => {
    if (!/^#record(?:ing|-\d{1,2})$/.test(location.hash)) return
    const target = document.getElementById(location.hash.slice(1))
    if (!target) return
    $('#recording').open = true
    target.scrollIntoView({ block: 'start' })
  }
  window.addEventListener('hashchange', openAnswer)
  openAnswer()
  for (const button of document.querySelectorAll('[data-action^="play-"]')) {
    button.addEventListener('click', () => playFilm(button.dataset.start))
  }
}
