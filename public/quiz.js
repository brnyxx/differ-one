import { icon, typeStamp } from './art.js'
import { escapeHtml as h } from './ui.js'

const DIAG_KEY = 'igyeon:diagnosis:1'
const REACT_KEY = 'igyeon:reactions:1'
const CREW_KEY = 'igyeon:crews:1'
const ROOM_KEY = 'igyeon:rooms:1'
const TOPIC_NAMES = { outing: '나들이', movie: '영화', game: 'PC 게임', trip: '해외여행' }

const $ = (sel, root = document) => root.querySelector(sel)
const readJson = (key, fallback = {}) => {
  try {
    return JSON.parse(localStorage.getItem(key) || 'null') ?? fallback
  } catch {
    return fallback
  }
}
const writeJson = (key, value) => {
  try {
    localStorage.setItem(key, JSON.stringify(value))
  } catch {}
}

let toastTimer
function notify(msg) {
  const el = $('#toast')
  if (!el) return
  el.textContent = msg
  el.classList.add('show')
  clearTimeout(toastTimer)
  toastTimer = setTimeout(() => el.classList.remove('show'), 2600)
}

async function postJson(url, payload, token) {
  const headers = { 'Content-Type': 'application/json' }
  if (token) headers.Authorization = 'Bearer ' + token
  const res = await fetch(url, { method: 'POST', headers, body: JSON.stringify(payload) })
  const data = await res.json().catch(() => ({}))
  if (!res.ok) throw new Error(data.error || '요청을 처리하지 못했어요. 잠시 후 다시 시도해 주세요.')
  return data
}

async function shareOrCopy(title, text, url) {
  if (navigator.share) {
    try {
      await navigator.share({ title, text, url })
      return
    } catch (e) {
      if (e?.name === 'AbortError') return
    }
  }
  try {
    await navigator.clipboard.writeText(url)
    notify('링크를 복사했어요!')
  } catch {
    notify('주소창의 링크를 복사해 주세요.')
  }
}

/* ---------------- /quiz runner ---------------- */
function initQuiz(root) {
  const raw = $('#quiz-data')
  if (!raw) return
  const quiz = JSON.parse(raw.textContent)
  const crewCode = new URLSearchParams(location.search).get('crew') || ''
  const rounds = quiz.rounds || []
  let step = 0
  const choices = []
  let busy = false

  function render() {
    if (step >= rounds.length) {
      root.innerHTML = `<div class="quiz-card quiz-loading" role="status" aria-live="polite">
        <div class="quiz-scanner" aria-hidden="true"></div>
        <h2>AI 6곳의 답변과 대조하는 중…</h2>
        <p>${h(quiz.week)} 측정 주 실측 데이터로 홍대병 농도를 계산하고 있어요.</p>
      </div>`
      return
    }
    const r = rounds[step]
    const pct = Math.round(((step + 1) / rounds.length) * 100)
    root.innerHTML = `<div class="quiz-card">
      <div class="quiz-top">
        <button type="button" class="quiz-back" data-q-back aria-label="이전 문항">${icon('back', 20)}</button>
        <progress class="diag-progress" max="${rounds.length}" value="${step + 1}" aria-label="진행률 ${pct}%"></progress>
        <span class="quiz-counter">${String(step + 1).padStart(2, '0')} / ${String(rounds.length).padStart(2, '0')}</span>
      </div>
      <span class="quiz-topic-tag">${h(r.topicName)}</span>
      <h1 class="quiz-prompt">${h(r.prompt)}</h1>
      <div class="quiz-options">
        ${r.options
          .map(
            (o, i) => `<button type="button" class="quiz-opt" data-q-pick="${i}">
          <span class="quiz-opt-key">${i === 0 ? 'A' : 'B'}</span>
          <span class="quiz-opt-body"><strong>${h(o.name)}</strong><small>${h(o.sub)}</small></span>
        </button>`
          )
          .join('')}
      </div>
      <div class="quiz-error" id="quiz-error" hidden></div>
    </div>`
  }

  async function submit() {
    busy = true
    render()
    const wait = new Promise((resolve) => setTimeout(resolve, 1150))
    try {
      const [result] = await Promise.all([
        postJson('/api/quiz/score', { week: quiz.week, choices }),
        wait,
      ])
      writeJson(DIAG_KEY, {
        week: result.week,
        mask: result.mask,
        typeSlug: result.type.slug,
        typeName: result.type.name,
        score: result.hongdaeScore,
        topAi: result.doctorAi?.name || '',
      })
      const q = new URLSearchParams({ r: String(result.mask), w: result.week })
      if (/^[23456789ABCDEFGHJKMNPQRSTUVWXYZ]{9}$/.test(crewCode)) q.set('crew', crewCode)
      location.href = `/type/${result.type.slug}?${q.toString()}`
    } catch (e) {
      busy = false
      step = Math.max(0, rounds.length - 1)
      render()
      const box = $('#quiz-error', root)
      if (box) {
        box.hidden = false
        box.innerHTML = `${h(e.message)} <button type="button" class="btn soft" data-q-retry>다시 계산하기</button>`
      }
    }
  }

  root.addEventListener('click', (ev) => {
    if (busy) return
    const back = ev.target.closest('[data-q-back]')
    if (back) {
      if (step > 0) {
        step--
        choices.pop()
        render()
      } else {
        location.href = crewCode ? '/crew/' + crewCode : '/'
      }
      return
    }
    if (ev.target.closest('[data-q-retry]')) {
      step = rounds.length
      void submit()
      return
    }
    const pick = ev.target.closest('[data-q-pick]')
    if (pick) {
      choices[step] = Number(pick.dataset.qPick)
      step++
      if (step >= rounds.length) void submit()
      else render()
    }
  })

  render()
}

/* ---------------- Reactions (shared) ---------------- */
function applyReactionUI(container, week) {
  const saved = readJson(REACT_KEY, {})
  for (const btn of container.querySelectorAll('[data-react-btn]')) {
    const key = `${week}:${btn.dataset.topic}:${btn.dataset.slug}`
    const vote = saved[key]
    btn.classList.toggle('active-keep', vote === 'keep' && btn.dataset.vote === 'keep')
    btn.classList.toggle('active-pass', vote === 'pass' && btn.dataset.vote === 'pass')
    btn.setAttribute('aria-pressed', String(vote === btn.dataset.vote))
  }
}

function bindReactions(container, week) {
  applyReactionUI(container, week)
  container.addEventListener('click', async (ev) => {
    const btn = ev.target.closest('[data-react-btn]')
    if (!btn || btn.disabled) return
    const { topic, slug, vote } = btn.dataset
    const key = `${week}:${topic}:${slug}`
    const saved = readJson(REACT_KEY, {})
    if (saved[key] === vote) {
      notify(vote === 'keep' ? '이미 나만 알기에 담았어요.' : '이미 이건 좀에 눌렀어요.')
      return
    }
    btn.disabled = true
    try {
      const counts = await postJson('/api/react', { week, topic, slug, vote })
      saved[key] = vote
      writeJson(REACT_KEY, saved)
      const group = btn.closest('.rx-react')
      if (group) {
        const keepEl = group.querySelector('[data-count="keep"]')
        const passEl = group.querySelector('[data-count="pass"]')
        if (keepEl) keepEl.textContent = counts.keep
        if (passEl) passEl.textContent = counts.pass
      }
      applyReactionUI(container, week)
      notify(vote === 'keep' ? '나만 알기 목록에 표를 보탰어요!' : '이건 좀… 표를 남겼어요.')
    } catch (e) {
      notify(e.message)
    } finally {
      btn.disabled = false
    }
  })
}

/* ---------------- Diagnosis Certificate PNG ---------------- */
async function drawCertificatePng(cert) {
  const canvas = document.createElement('canvas')
  canvas.width = 1080
  canvas.height = 1350
  const ctx = canvas.getContext('2d')
  await document.fonts.ready

  const ink = '#202127'
  const muted = '#646261'
  const paper = '#fffbf3'
  const orange = '#fa5529'
  const blue = '#2459db'
  const gold = '#ffbd14'
  const font = (size, weight = 700) => {
    ctx.font = `${weight} ${size}px 'Differ UI', 'Apple SD Gothic Neo', 'Malgun Gothic', sans-serif`
  }

  ctx.fillStyle = '#f4ede0'
  ctx.fillRect(0, 0, canvas.width, canvas.height)

  // Outer card
  ctx.fillStyle = paper
  ctx.strokeStyle = ink
  ctx.lineWidth = 6
  ctx.beginPath()
  ctx.roundRect(54, 54, 972, 1242, 44)
  ctx.fill()
  ctx.stroke()

  // Header
  ctx.textBaseline = 'middle'
  ctx.textAlign = 'left'
  ctx.fillStyle = muted
  font(28, 760)
  ctx.fillText('AI 6대장 실측 취향 소견서', 102, 126)
  font(24, 650)
  ctx.fillText(`${cert.week} 측정 주`, 102, 168)

  // Rotated stamp
  ctx.save()
  ctx.translate(840, 140)
  ctx.rotate(0.06)
  const stampColor = cert.stage === 'terminal' ? '#c2330f' : cert.stage === 'mid' ? '#945d00' : '#1f48aa'
  const stampBg = cert.stage === 'terminal' ? '#ffe9e1' : cert.stage === 'mid' ? '#fff4c8' : '#eaf0ff'
  ctx.fillStyle = stampBg
  ctx.strokeStyle = stampColor
  ctx.lineWidth = 5
  ctx.beginPath()
  ctx.roundRect(-140, -34, 280, 68, 16)
  ctx.fill()
  ctx.stroke()
  ctx.fillStyle = stampColor
  ctx.textAlign = 'center'
  font(26, 880)
  ctx.fillText(cert.stageLabel, 0, 2)
  ctx.restore()

  // Dashed divider
  ctx.strokeStyle = '#cfc7b6'
  ctx.lineWidth = 4
  ctx.setLineDash([12, 12])
  ctx.beginPath()
  ctx.moveTo(100, 214)
  ctx.lineTo(980, 214)
  ctx.stroke()
  ctx.setLineDash([])

  // Big type name
  ctx.fillStyle = ink
  ctx.textAlign = 'center'
  font(74, 900)
  ctx.fillText(cert.name, 540, 326, 860)

  // Headline wrap
  font(30, 640)
  ctx.fillStyle = '#4a4640'
  const words = cert.headline.split(/\s+/)
  const lines = ['']
  for (const w of words) {
    const next = (lines.at(-1) + ' ' + w).trim()
    if (ctx.measureText(next).width <= 840) lines[lines.length - 1] = next
    else lines.push(w)
  }
  lines.slice(0, 2).forEach((line, i) => ctx.fillText(line, 540, 412 + i * 44))

  // Score gauge
  ctx.fillStyle = '#f3ece0'
  ctx.beginPath()
  ctx.roundRect(102, 520, 876, 150, 28)
  ctx.fill()
  ctx.textAlign = 'left'
  ctx.fillStyle = ink
  font(30, 780)
  ctx.fillText('홍대병 농도', 142, 568)
  ctx.textAlign = 'right'
  ctx.fillStyle = cert.stage === 'terminal' ? orange : cert.stage === 'mid' ? '#b07200' : blue
  font(54, 900)
  ctx.fillText(`${cert.score}%`, 938, 568)

  ctx.fillStyle = '#e0d7c7'
  ctx.beginPath()
  ctx.roundRect(142, 616, 796, 28, 14)
  ctx.fill()
  ctx.fillStyle = cert.stage === 'terminal' ? orange : cert.stage === 'mid' ? gold : blue
  ctx.beginPath()
  ctx.roundRect(142, 616, Math.max(28, (796 * cert.score) / 100), 28, 14)
  ctx.fill()

  // Hashtags
  ctx.textAlign = 'center'
  ctx.fillStyle = ink
  font(30, 760)
  ctx.fillText(cert.tags.join('   '), 540, 728, 860)

  // Prescriptions
  ctx.textAlign = 'left'
  ctx.fillStyle = ink
  font(32, 850)
  ctx.fillText('이번 주 맞춤 처방전 4종', 102, 816)

  const rx = cert.prescriptions.slice(0, 4)
  rx.forEach((item, i) => {
    const col = i % 2
    const row = Math.floor(i / 2)
    const x = 102 + col * 448
    const y = 858 + row * 136
    ctx.fillStyle = '#fff5e4'
    ctx.strokeStyle = '#dfd6c5'
    ctx.lineWidth = 3
    ctx.beginPath()
    ctx.roundRect(x, y, 428, 118, 22)
    ctx.fill()
    ctx.stroke()
    ctx.fillStyle = muted
    font(22, 740)
    ctx.fillText(item.topicName, x + 24, y + 32)
    ctx.fillStyle = ink
    font(30, 840)
    ctx.fillText(item.name, x + 24, y + 68, 380)
    ctx.fillStyle = '#b52b09'
    font(20, 700)
    ctx.fillText(item.badge, x + 24, y + 98, 380)
  })

  // Footer
  ctx.fillStyle = '#202127'
  font(28, 820)
  ctx.textAlign = 'left'
  ctx.fillText('홍대병 정밀 진단 · 이견일치', 102, 1218)
  ctx.fillStyle = muted
  font(24, 600)
  ctx.textAlign = 'right'
  ctx.fillText('출처: GenRank.com', 978, 1218)

  return new Promise((resolve) => canvas.toBlob(resolve, 'image/png'))
}

/* ---------------- /type/:slug ---------------- */
function initDiagnosis(root) {
  const dataEl = $('#cert-data')
  if (!dataEl) return
  const cert = JSON.parse(dataEl.textContent)
  bindReactions(root, cert.week)

  const params = new URLSearchParams(location.search)
  const crewInvite = params.get('crew') || ''
  const saved = readJson(DIAG_KEY, null)

  // If user landed on /type/:slug from a crew link, show 1-tap join banner
  if (/^[23456789ABCDEFGHJKMNPQRSTUVWXYZ]{9}$/.test(crewInvite)) {
    const slot = $('#crew-invite-slot', root)
    if (slot) {
      slot.innerHTML = `<div class="crew-invite-banner">
        <strong>단톡방 집단 검진 결과가 준비됐어요!</strong>
        <form class="crew-inline-form" id="crew-join-quick">
          <label>단톡방에 표시할 닉네임
            <input name="nickname" maxlength="12" placeholder="예: 민수" required>
          </label>
          <button type="submit" class="diag-cta orange">단톡방 보드에 내 진단서 붙이기</button>
        </form>
      </div>`
      $('#crew-join-quick', slot)?.addEventListener('submit', async (ev) => {
        ev.preventDefault()
        const nick = new FormData(ev.currentTarget).get('nickname')?.toString().trim()
        const mask = params.has('r') ? Number(params.get('r')) : saved?.mask
        if (!Number.isSafeInteger(mask)) {
          location.href = `/quiz?crew=${crewInvite}`
          return
        }
        try {
          const crews = readJson(CREW_KEY, {})
          const res = await postJson(
            `/api/crews/${crewInvite}/join`,
            { nickname: nick, mask },
            crews[crewInvite]
          )
          crews[crewInvite] = res.memberKey
          writeJson(CREW_KEY, crews)
          location.href = `/crew/${crewInvite}`
        } catch (err) {
          notify(err.message)
        }
      })
    }
  } else if (!params.has('r') && saved?.typeSlug === cert.slug && saved.week === cert.week && Number.isSafeInteger(saved.mask)) {
    const slot = $('#crew-invite-slot', root)
    if (slot) {
      slot.innerHTML = `<div class="crew-invite-banner">
        <strong>내가 방금 측정한 진단 결과(${saved.score}%)가 있어요.</strong>
        <a class="btn solid" href="/type/${h(cert.slug)}?r=${saved.mask}&amp;w=${h(saved.week)}">내 10문항 검사 기록지 펼쳐보기 ${icon('right', 16)}</a>
      </div>`
    }
  }

  root.addEventListener('click', async (ev) => {
    if (ev.target.closest('[data-cert-save]')) {
      const btn = ev.target.closest('[data-cert-save]')
      btn.disabled = true
      try {
        const blob = await drawCertificatePng(cert)
        if (!blob) throw new Error('이미지를 만들지 못했어요.')
        const url = URL.createObjectURL(blob)
        const a = document.createElement('a')
        a.href = url
        a.download = `홍대병진단서-${cert.slug}.png`
        document.body.appendChild(a)
        a.click()
        a.remove()
        setTimeout(() => URL.revokeObjectURL(url), 1000)
        notify('진단서 이미지를 저장했어요!')
      } catch (e) {
        notify(e.message)
      } finally {
        btn.disabled = false
      }
      return
    }
    if (ev.target.closest('[data-cert-share]')) {
      const url = location.href
      await shareOrCopy(
        `${cert.name} · 홍대병 정밀 진단`,
        `나 홍대병 ${cert.score}% '${cert.name}' 나옴! 너도 30초 진단해봐.`,
        url
      )
      return
    }
    if (ev.target.closest('[data-crew-toggle]')) {
      const form = $('#crew-create-form', root)
      if (form) form.hidden = !form.hidden
    }
  })

  $('#crew-create-form', root)?.addEventListener('submit', async (ev) => {
    ev.preventDefault()
    const fd = new FormData(ev.currentTarget)
    const nickname = String(fd.get('nickname') || '').trim()
    const title = String(fd.get('title') || '').trim()
    const mask = Number.isSafeInteger(cert.mask)
      ? cert.mask
      : saved?.mask ?? 0
    try {
      const res = await postJson('/api/crews', {
        week: cert.week,
        title,
        nickname,
        mask,
      })
      const crews = readJson(CREW_KEY, {})
      crews[res.code] = res.memberKey
      writeJson(CREW_KEY, crews)
      location.href = `/crew/${res.code}`
    } catch (e) {
      notify(e.message)
    }
  })
}

/* ---------------- /explore ---------------- */
function initExplore(root) {
  const week = root.dataset.week || ''
  bindReactions(root, week)
  const form = $('#explore-filter-form', root)
  form?.addEventListener('change', () => form.requestSubmit())
}

/* ---------------- /crew/:code ---------------- */
function initCrew(root) {
  const code = root.dataset.code
  const week = root.dataset.week
  const body = $('#crew-body', root)
  const crews = readJson(CREW_KEY, {})
  const saved = readJson(DIAG_KEY, null)

  function renderCrew(data) {
    const rep = data.report
    const members = data.crew.members || []
    const linkedRooms = data.crew.rooms || {}
    const joined = Boolean(crews[code])
    const roomButtons = Object.entries(TOPIC_NAMES)
      .map(([key, label]) => {
        const existing = linkedRooms[key]
        return `<button type="button" class="promise-btn" data-promise-topic="${key}">
          <span>${h(label)}</span>
          <small>${existing ? '열린 모임 이어가기' : '모임 방 만들기'}</small>
        </button>`
      })
      .join('')

    body.innerHTML = `<div class="crew-summary">
      <span class="cert-kicker">${h(data.crew.title)} · ${h(data.crew.week)} 측정 주</span>
      <div class="crew-avg">${rep.avgScore}%</div>
      <p>${h(rep.verdict)}</p>
      <div class="cert-actions">
        <button type="button" class="btn solid" data-crew-share>${icon('share', 17)} 단톡방 초대 링크 복사</button>
      </div>
    </div>
    <section class="diag-block">
      <h2>참여한 멤버 (${members.length}명)</h2>
      <div class="crew-members">
        ${members
          .map(
            (m) => `<a class="crew-member" href="/type/${h(m.typeSlug)}">
            ${typeStamp(m.typeSlug)}
            <div class="crew-member-body">
              <strong>${h(m.nickname)}</strong>
              <small>${h(m.typeName)}${m.topAi ? ' · ' + h(m.topAi) : ''}</small>
            </div>
            <span class="crew-score">${m.score}%</span>
          </a>`
          )
          .join('')}
      </div>
      ${
        rep.bestPair && rep.worstPair
          ? `<div class="crew-pair-grid">
            <div class="crew-pair"><span class="match-label">환상의 공범</span><strong>${h(rep.bestPair.a)} × ${h(rep.bestPair.b)} (${rep.bestPair.sync}%)</strong></div>
            <div class="crew-pair"><span class="match-label">파토 주의 상극</span><strong>${h(rep.worstPair.a)} × ${h(rep.worstPair.b)} (차이 ${rep.worstPair.gap}%)</strong></div>
          </div>`
          : ''
      }
      <div class="crew-inline-form">
        ${
          saved && Number.isSafeInteger(saved.mask)
            ? `<form id="crew-add-self" class="crew-inline-form">
                <label>${joined ? '내 닉네임·결과 업데이트' : '내 진단 결과로 바로 합류하기'} (${h(saved.typeName)} ${saved.score}%)
                  <input name="nickname" maxlength="12" placeholder="단톡방 닉네임 (예: 영희)" required>
                </label>
                <button type="submit" class="btn soft">${joined ? '내 결과 갱신' : '보드에 합류하기'}</button>
              </form>`
            : `<a class="diag-cta orange" href="/quiz?crew=${h(code)}">30초 진단하고 이 방에 합류하기 ${icon('arrow', 18)}</a>`
        }
        ${saved ? `<a class="text-link" href="/quiz?crew=${h(code)}">다시 진단해서 합류하기 ${icon('right', 15)}</a>` : ''}
      </div>
    </section>
    <section class="diag-block">
      <h2>처방전대로 이번 주 약속 잡기</h2>
      <p class="block-sub">우리 방 진단 조합을 바탕으로 실제 이견일치 합의 방(2주 분할 · 캘린더 포함)을 열어요.</p>
      <div class="promise-grid">${roomButtons}</div>
    </section>`
  }

  async function load() {
    try {
      const res = await fetch(`/api/crews/${code}`)
      const data = await res.json()
      if (!res.ok) throw new Error(data.error || '단톡방을 찾을 수 없어요.')
      renderCrew(data)
    } catch (e) {
      body.innerHTML = `<div class="quiz-error">${h(e.message)} <a class="btn line" href="/">처음으로</a></div>`
    }
  }

  body.addEventListener('click', async (ev) => {
    if (ev.target.closest('[data-crew-share]')) {
      await shareOrCopy(
        '단톡방 홍대병 집단 검진',
        '30초 테스트하고 우리 단톡방 홍대병 농도랑 궁합 같이 확인해봐!',
        location.href
      )
      return
    }
    const pBtn = ev.target.closest('[data-promise-topic]')
    if (pBtn) {
      pBtn.disabled = true
      try {
        const res = await postJson(`/api/crews/${code}/promise`, { topic: pBtn.dataset.promiseTopic })
        if (res.key) {
          const mine = readJson(ROOM_KEY, {})
          mine[res.roomCode] = {
            key: res.key,
            topic: res.topic,
            title: res.title || '',
            expires: res.expires,
          }
          writeJson(ROOM_KEY, mine)
        }
        location.href = `/r/${res.roomCode}`
      } catch (e) {
        notify(e.message)
        pBtn.disabled = false
      }
    }
  })

  body.addEventListener('submit', async (ev) => {
    if (ev.target.id !== 'crew-add-self') return
    ev.preventDefault()
    const nickname = String(new FormData(ev.target).get('nickname') || '').trim()
    try {
      const res = await postJson(
        `/api/crews/${code}/join`,
        { nickname, mask: saved.mask },
        crews[code]
      )
      crews[code] = res.memberKey
      writeJson(CREW_KEY, crews)
      notify('단톡방 보드에 등록했어요!')
      await load()
    } catch (e) {
      notify(e.message)
    }
  })

  void load()
}

/* ---------------- Boot ---------------- */
const quizEl = $('#quiz-app')
if (quizEl) initQuiz(quizEl)

const diagEl = $('#diagnosis-page')
if (diagEl) initDiagnosis(diagEl)

const expEl = $('#explore-page')
if (expEl) initExplore(expEl)

const crewEl = $('#crew-page')
if (crewEl) initCrew(crewEl)
