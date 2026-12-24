import { icon } from './art.js'
import { escapeHtml as h, entityUrl } from './ui.js'
import { mascot, portrait } from './arcade/art.js'
import { sourceLinks, candidateActions } from './arcade/common.js'
import { normalize } from './arcade/search.js'
import { indexPack, packUrl, searchCards, shortNumber, topics } from './arcade/data.js'
import { act, currentWeek, getPass, notify, passUrl, ready, request } from './arcade/pass.js'
import { png, share } from './arcade/share.js'

const REACT_KEY = 'igyeon:reactions:1'
const CREW_KEY = 'igyeon:crews:1'
const ROOM_KEY = 'igyeon:rooms:1'
const $ = (selector, root = document) => root.querySelector(selector)
const crewParam = new URLSearchParams(location.search).get('crew')
const invite = /^[23456789ABCDEFGHJKMNPQRSTUVWXYZ]{9}$/.test(crewParam) ? crewParam : ''
function read(key) {
  try { return JSON.parse(localStorage.getItem(key)) || {} }
  catch { return {} }
}
function store(key, entry, value) {
  try {
    localStorage.setItem(key, JSON.stringify({ ...read(key), [entry]: value }))
  } catch {
    notify('저장이 꺼져 있어요. 페이지를 닫으면 참여 권한을 잃을 수 있어요.')
  }
}
async function run(button, fn) {
  if (button.disabled) return
  button.disabled = true
  try { await fn() }
  catch (error) { notify(error.message) }
  finally { button.disabled = false }
}

function questionArt(round) {
  // Each question gets one square in the 4 × 3 sheet.
  const x = ((round - 1) % 4) * 362
  const y = Math.floor((round - 1) / 4) * 362
  return `<svg class="quiz-cat" width="100" height="100" viewBox="${x} ${y} 362 362" aria-hidden="true">
    <image href="/arcade/questions.webp" width="1448" height="1086"/></svg>`
}

function initQuiz(root) {
  const { rounds, first, totalRounds, week } = JSON.parse($('#quiz-data').textContent)
  // Restore a reload of this exact history entry only. A new invitation, link
  // or new week always gets its own run, without earlier answers in the URL.
  const saved = history.state?.quiz
  const resume = saved?.week === week && saved.invite === invite && Array.isArray(saved.picks) &&
    saved.picks.length < totalRounds && saved.picks.every((i) => i === 0 || i === 1)
  const answers = resume ? saved.picks.slice() : first === undefined ? [] : [first]
  const address = new URL(location.href)
  address.searchParams.delete('first')
  address.searchParams.delete('week')
  const reduce = matchMedia('(prefers-reduced-motion: reduce)')
  let submitting = false
  let lastTap = 0
  function show() {
    const q = rounds[answers.length]
    if (!q) {
      root.innerHTML = '<p class="panel">이번 주 문제를 준비하고 있어요. <a href="/#games">다른 게임 고르기</a></p>'
      return
    }
    try {
      history.replaceState({ quiz: { week, invite, picks: answers } }, '', address)
    } catch { /* History storage is optional in embedded browsers. */ }
    const step = shortNumber(q.round)
    root.innerHTML = `<div class="quiz-top between">
        <a class="back-lobby" href="${invite ? '/crew/' + invite : '/#games'}">${icon('back', 16)} ${invite ? '취향 보드' : '오락실'}</a>
        <span>CODE 24 판독기</span>
      </div>
      <div class="question-panel">
        <div class="between"><span>${h(q.topicName)}</span>
          <span class="mono"><b>${step}</b> / ${totalRounds}</span></div>
        <progress max="${totalRounds}" value="${q.round}" aria-label="질문 순서"></progress>
        <div class="question-head">
          ${questionArt(q.round)}
          <h1 aria-live="polite" tabindex="-1">${h(q.prompt)}</h1>
        </div>
        <div class="question-options stack">${q.options.map((o, i) =>
          `<button type="button" class="opening-pick" data-pick="${i}"><b>${i ? 'B' : 'A'}</b>
            <span>${h(o.name)}${o.sub ? `<small>${h(o.sub)}</small>` : ''}</span>${icon('right', 20)}</button>`).join('')}
        </div>
        <button type="button" class="ghost" data-back ${answers.length ? '' : 'disabled'}>${icon('back', 16)} 이전 질문</button>
      </div>`
    if (answers.length) $('h1', root).focus({ preventScroll: true })
  }
  async function submit() {
    if (submitting) return
    submitting = true
    root.innerHTML = `<div class="scanner" role="status">${mascot(6, 114)}<h1>내 코드 판독 중</h1>
      <p>${totalRounds}개 선택을 AI 추천과 비교하고 있어요.</p><progress aria-label="판독 중"></progress></div>`
    try {
      const [res] = await Promise.all([
        act('quiz', 'score', { choices: answers }),
        new Promise((resolve) => setTimeout(resolve, reduce.matches ? 0 : 1200)),
      ])
      const code = res.pass.code
      const url = passUrl(code) + (invite ? '&crew=' + invite : '')
      location.replace(url)
    } catch (error) {
      submitting = false
      root.innerHTML = `<div class="panel stack" role="alert"><h1>판독을 마치지 못했어요</h1>
        <p>${h(error.message)}</p>${error.status === 409 ? '' : '<button class="primary" data-retry>다시 제출</button>'}
        <a class="secondary" href="/quiz${invite ? '?crew=' + invite : ''}">이번 주 다시 시작</a></div>`
    }
  }
  function pick(index) {
    if (submitting || answers.length >= totalRounds || Date.now() - lastTap < 180) return
    lastTap = Date.now()
    answers.push(index)
    if (answers.length === totalRounds) void submit()
    else show()
  }
  root.addEventListener('click', (event) => {
    const button = event.target.closest('button')
    if (!button || button.disabled || submitting) return
    if (button.hasAttribute('data-pick')) pick(Number(button.dataset.pick))
    if (button.hasAttribute('data-back')) {
      answers.pop()
      show()
    }
    if (button.hasAttribute('data-retry')) void submit()
  })
  document.addEventListener('keydown', (event) => {
    if (event.repeat || event.ctrlKey || event.metaKey || event.altKey || $('dialog[open]')) return
    if (event.code === 'KeyA' || event.code === 'KeyB') pick(Number(event.code === 'KeyB'))
  })
  if (week === currentWeek) show()
}

// Keep input on the device. Fetch the shared pack only once the user searches.
// Each suggestion opens all its source questions. The quick action retains
// the specific question shown alongside the candidate.
function candidateFinder(root, week, syncSaved) {
  const input = $('#find-candidate', root)
  const results = $('#found-candidates', root)
  const notice = $('#found-count', root)
  const browse = $('#candidate-list', root)
  let pack, waiting
  const button = '<button type="button" data-clear>목록으로</button>'
  function update() {
    const query = input.value.trim()
    results.replaceChildren()
    results.hidden = true
    notice.textContent = ''
    browse.hidden = !!query
    if (!query) return
    if (!normalize(query)) {
      notice.innerHTML = '한글, 영문, 숫자로 검색해 주세요. ' + button
      return
    }
    if (!pack) {
      notice.textContent = '이번 주 후보를 불러오고 있어요.'
      if (!waiting) waiting = request(packUrl(week), undefined, '').then((wire) => {
        pack = indexPack(wire)
        update()
      }).catch(() => {
        if (input.value.trim()) notice.innerHTML =
          '목록을 불러오지 못했어요. <button type="button" data-retry>다시 시도</button> ' + button
      }).finally(() => { waiting = null })
      return
    }
    const matches = searchCards(pack.cards, query, Infinity)
    const lead = matches.slice(0, 6)
    notice.innerHTML = (matches.length
      ? `전체 주제에서 ${matches.length}개${matches.length > 6 ? ' 중 6개 표시' : ''} · 이름을 누르면 모든 질문이 보여요.`
      : '맞는 이름이 없어요. 이름의 일부나 초성으로 찾아보세요.') + ' ' + button
    if (!lead.length) return
    results.innerHTML = lead.map((card) => {
      const { topic, raw, name, q, n, d } = card
      const url = entityUrl({ key: topic }, card) + '?week=' + week
      return `<article class="panel escape-item">
        <small>${h(topics[topic])} · ${h(pack.bySlug.get(q).label)}</small>
        <div class="between"><h3><a href="${h(url)}">${h(name)} ${icon('right', 16)}</a></h3>
          <strong class="bright mono">${n}/${d}</strong></div>
        <div class="between"><span class="tiny muted">질문 ${card.signals.length}개</span>${sourceLinks(card)}</div>
        ${candidateActions({ topic, id: raw, name, q })}
      </article>`
    }).join('')
    results.hidden = false
    syncSaved()
  }
  function clear() {
    input.value = ''
    update()
    input.focus({ preventScroll: true })
  }
  notice.addEventListener('click', (e) => {
    if (e.target.closest('[data-clear]')) clear()
    if (e.target.closest('[data-retry]')) update()
  })
  input.addEventListener('input', update)
  input.addEventListener('keydown', (e) => {
    if (e.isComposing) return
    if (e.key === 'Escape') clear()
    if (e.key === 'Enter' && results.childElementCount === 1) $('h3 a', results).click()
  })
  window.addEventListener('pageshow', update)
  update()
}

function savedCandidates(root, week) {
  const box = $('#shortlist', root)
  let openOnReady = location.hash === '#shortlist'
  function render() {
    const pass = getPass()
    if (!pass) return
    const saved = pass.shortlist || []
    for (const button of root.querySelectorAll('[data-collect]')) {
      const { collect: id, q } = button.dataset
      const active = saved.some((item) => item.id === id && item.q === q)
      button.setAttribute('aria-pressed', String(active))
      $('span', button).textContent = active ? '저장됨' : '저장'
    }
    if (!box) return
    $('[data-pick-count]', box).textContent = saved.length
    $('#shortlist-items', box).innerHTML = saved.length ? saved.map((item) => {
      const params = new URLSearchParams({ id: item.raw, q: item.q })
      return `<div class="saved-candidate">
        <div><b>${h(item.name)}</b>
          <small>${h(topics[item.topic])} · ${h(item.label)}${week === item.week ? '' : ' · ' + h(item.week) + ' 기록'}</small></div>
        <a class="propose" href="/new/${h(item.topic)}?${h(params)}">제안 ${icon('right', 14)}</a>
        <button data-remove="${h(item.id)}" data-q="${h(item.q)}" aria-label="${h(item.name)} 저장 취소">${icon('close', 18)}</button>
      </div>`
    }).join('') : '<p class="muted">다시 보고 싶은 후보에 저장을 누르면 내 패스에 최대 24개까지 모을 수 있어요.</p>'
    if (openOnReady) {
      box.open = true
      openOnReady = false
      box.scrollIntoView()
    }
  }
  if (box) {
    candidateFinder(root, week, render)
    window.addEventListener('hashchange', () => {
      openOnReady = location.hash === '#shortlist'
      render()
    })
    document.addEventListener('click', (event) => {
      if (event.target.closest('.pass-picks')) box.open = true
    })
  }
  render()
  document.addEventListener('theone:pass', render)
  root.addEventListener('click', (event) => {
    const button = event.target.closest('[data-collect],[data-remove]')
    if (!button) return
    void run(button, async () => {
      const { collect, remove, q } = button.dataset
      const saved = !!collect && button.getAttribute('aria-pressed') !== 'true'
      if (saved && week !== currentWeek) throw new Error('이번 주 질문에서 같은 후보를 다시 찾아 주세요.')
      await act('pass', 'shortlist', { id: collect || remove, q, saved })
      if (remove) $('summary', box).focus({ preventScroll: true })
      notify(saved ? '내 패스의 약속 후보에 저장했어요.' : '약속 후보에서 뺐어요.')
    })
  })
}

function reactions(root, week) {
  savedCandidates(root, week)
  function apply() {
    const saved = read(REACT_KEY)
    for (const button of root.querySelectorAll('[data-react-btn]')) {
      const { topic, slug, vote } = button.dataset
      const votes = getPass()?.votes
      const value = (votes?.week === week && votes.items[topic + ':' + slug]) || saved[`${week}:${topic}:${slug}`]
      button.setAttribute('aria-pressed', String(value === vote))
      button.classList.toggle('active-' + vote, value === vote)
      button.disabled = !!value
    }
  }
  apply()
  document.addEventListener('theone:pass', apply)
  root.addEventListener('click', async (event) => {
    const button = event.target.closest('[data-react-btn]')
    if (!button || button.disabled) return
    const { topic, slug, vote } = button.dataset
    const key = `${week}:${topic}:${slug}`
    const related = [...root.querySelectorAll('[data-react-btn]')]
      .filter((b) => b.dataset.topic === topic && b.dataset.slug === slug)
    for (const b of related) b.disabled = true
    try {
      await ready()
      const counts = await request('/api/react', { week, topic, slug, vote })
      store(REACT_KEY, key, counts.selected)
      for (const b of related) $('[data-count]', b).textContent = counts[b.dataset.vote]
      notify(counts.selected === vote ? '이번 주 투표에 한 표를 보탰어요.' : '이미 이번 주에 투표한 후보예요.')
    } catch (error) { notify(error.message) }
    finally { apply() }
  })
}

function joinForm(code, saved) {
  const joined = !!read(CREW_KEY)[code]
  return `<form class="panel stack" id="crew-add-self">
    <label>${joined ? '내 결과 갱신' : '내 취향을 보드에 올리기'} · ${h(saved.name)}
      <input required name="nickname" maxlength="12" placeholder="방에서 쓸 이름"></label>
    <p class="tiny muted">링크를 가진 사람이 이름과 코드, 판독 결과를 볼 수 있어요.</p>
    <button class="primary">${joined ? '보드에 새 결과 올리기' : '이름과 결과 올리기'}</button>
  </form>`
}
function bindJoin(root, code, saved) {
  const form = $('#crew-add-self', root)
  if (!form) return
  form.onsubmit = (event) => {
    event.preventDefault()
    void run($('button', form), async () => {
      const nickname = form.elements.nickname.value.trim()
      const result = await request(`/api/crews/${code}/join`, {
        nickname, mask: saved.mask, week: saved.week,
      }, read(CREW_KEY)[code] || '')
      store(CREW_KEY, code, result.memberKey)
      location.href = '/crew/' + code
    })
  }
}

async function initReport(root) {
  const cert = JSON.parse($('#cert-data').textContent)
  reactions(root, cert.week)
  const classic = !cert.number
  const number = classic ? '' : 'CODE ' + shortNumber(cert.number) + ' · '
  const score = classic ? '홍대병 ' : 'AI 추천 이탈률 '
  const own = Number.isSafeInteger(cert.mask)
  const url = new URL('/type/' + cert.slug, location.origin)
  if (own) url.search = `?r=${cert.mask}&w=${cert.week}`
  const form = $('#crew-create-form', root)
  const toggle = $('[data-crew-toggle]', root)
  if (toggle && !own) toggle.hidden = true
  if (form && toggle && own) {
    toggle.onclick = () => {
      form.hidden = !form.hidden
      toggle.setAttribute('aria-expanded', String(!form.hidden))
      if (!form.hidden) form.elements.nickname.focus()
    }
    form.onsubmit = (event) => {
      event.preventDefault()
      void run($('button', form), async () => {
        const { code, memberKey } = await request('/api/crews' + (classic ? '?v=1' : ''), {
          nickname: form.elements.nickname.value.trim(), title: form.elements.title.value.trim(),
          mask: cert.mask, week: cert.week,
        }, '')
        store(CREW_KEY, code, memberKey)
        location.href = '/crew/' + code
      })
    }
  }
  const save = $('[data-cert-save]', root)
  if (save) save.onclick = () => run(save, () => png({
    title: number + cert.name, subtitle: score + cert.score + '%',
    lines: [cert.headline, cert.highlight, cert.topAi && '가장 많이 겹친 AI · ' + cert.topAi,
      '내 주말 후보', ...(cert.picks || cert.prescriptions.map((p) => p.name))].filter(Boolean),
    cert, code: cert.number, url: url.pathname, week: cert.week, filename: 'the-one-' + cert.slug,
  }))
  const shareButton = $('[data-cert-share]', root)
  if (shareButton) shareButton.onclick = () =>
    run(shareButton, () => share(`${number}${cert.name} · ${score}${cert.score}%\n너는 어떤 코드가 나올까?`, url.href))
  if (classic) return
  const slot = $('#crew-invite-slot')
  const saved = (await ready()).code
  const same = saved && saved.slug === cert.slug && saved.mask === cert.mask && saved.week === cert.week
  if (invite && own && same) {
    slot.innerHTML = joinForm(invite, saved)
    bindJoin(slot, invite, saved)
  } else if (own && !same) {
    if (toggle) toggle.hidden = true
    slot.innerHTML = `<div class="shared-code between">공유받은 코드예요.
      <a href="/quiz${invite ? '?crew=' + invite : ''}" class="primary">내 코드 받기 ${icon('arrow', 18)}</a></div>`
  } else if (saved?.slug === cert.slug && !own) {
    slot.innerHTML = `<a class="secondary full" href="${h(passUrl(saved))}">내가 고른 12개 선택 보기</a>`
  }
}

function pairSummary(report) {
  const { bestPair: best, worstPair: other, mostMainstream: popular, mostTerminal: rare } = report
  if (!best || !other) return ''
  return `<div class="pair-results stack">
    <div class="grid2">
      <div class="panel"><small>대세에 가장 가까운</small><strong>${h(popular.nickname)} · ${popular.score}%</strong></div>
      <div class="panel"><small>이탈률이 가장 높은</small><strong>${h(rare.nickname)} · ${rare.score}%</strong></div>
    </div>
    ${best.overlap !== undefined ? `<div class="panel">
      <b>${h(best.a)} × ${h(best.b)}</b>　12개 중 ${best.overlap}개를 똑같이 골랐어요.
      ${best.pick ? `<p>둘이 고른 답 · ${h(best.pick)}</p>` : ''}
    </div>` : ''}
    ${report.count > 2 ? `<p>이탈률 차이가 가장 큰 두 사람은 ${h(other.a)}, ${h(other.b)} (차이 ${other.gap}%p)예요.</p>` : ''}
  </div>`
}

async function initCrew(root) {
  const code = root.dataset.code
  const body = $('#crew-body', root)
  const endpoint = '/api/crews/' + code
  async function update() {
    const [{ crew, report }] = await Promise.all([request(endpoint, undefined, ''), ready()])
    const player = getPass()
    const joined = !!read(CREW_KEY)[code]
    const saved = player?.code?.week === currentWeek ? player.code : null
    const members = crew.members
    const invitation = `/quiz?crew=${code}`
    const roomUrl = new URL('/crew/' + code, location.origin).href
    body.innerHTML = `<div class="panel crew-intro stack">
        <h1>${h(crew.title)}</h1>
        <p>${crew.week} 측정 주에 시작 · ${members.length}명 평균 이탈률</p>
        <strong class="big bright">${report.avgScore}%</strong>
        <p>${h(report.verdict)}</p>
        <button type="button" class="primary" data-crew-share>${icon('share', 17)} 친구 초대하기</button>
        <p class="tiny muted">보드 주소를 받은 사람은 이름과 판독 결과를 볼 수 있어요.</p>
      </div>
      ${!joined && !saved ? `<a class="primary" href="${invitation}">취향 고르고 함께하기 ${icon('arrow', 16)}</a>` : ''}
      <div class="between"><h2>우리의 취향 코드</h2>
        <button class="ghost" type="button" data-refresh>${icon('reset', 14)} 새로고침</button></div>
      <div class="crew-members">${members.map((m) =>
        `<a class="crew-member" href="/type/${h(m.typeSlug)}">
          ${portrait(Number(m.typeSlug.split('-')[1]) || 1, 46)}
          <div><b>${h(m.nickname)}</b><span>${h(m.typeName)}${m.topAi ? ' · ' + h(m.topAi) : ''}</span></div>
          <strong>${m.score}%</strong>${icon('right', 16)}</a>`).join('')}</div>
      ${pairSummary(report)}
      ${saved ? `<details class="explanation" ${joined ? '' : 'open'}><summary>${joined ? '내 이름이나 결과 바꾸기' : '내 코드로 바로 참여하기'}</summary>${joinForm(code, saved)}</details>` : ''}
      ${saved || joined ? `<a class="secondary" href="${invitation}">다시 판독해서 참여하기</a>` : ''}
      <section class="stack report-block"><h2>우리끼리 주말 약속</h2>
        <p class="muted">주제를 고르면 우리 코드에 어울리는 후보로 모임이 열려요. 한 번에 의견이 안 맞으면 두 주로 나눠요.</p>
        <div class="grid2">${Object.entries(topics).map(([topic, label]) =>
          `<button class="secondary" data-promise-topic="${topic}">${label} ${crew.rooms?.[topic] ? '이어가기' : '시작'}</button>`).join('')}</div>
      </section>`
    if (saved) bindJoin(body, code, saved)
    $('[data-crew-share]', body).onclick = () => share('우리 취향은 얼마나 비슷할까? 12개만 골라서 비교해 보자!', roomUrl)
    $('[data-refresh]', body).onclick = (event) => run(event.currentTarget, update)
    for (const button of body.querySelectorAll('[data-promise-topic]')) {
      button.onclick = () => run(button, async () => {
        const res = await request(endpoint + '/promise', { topic: button.dataset.promiseTopic }, read(CREW_KEY)[code] || '')
        if (res.key) store(ROOM_KEY, res.roomCode, {
          key: res.key, topic: res.topic, title: res.title || '', expires: res.expires,
        })
        location.href = '/r/' + res.roomCode
      })
    }
  }
  try { await update() }
  catch (error) {
    body.innerHTML = `<div role="alert" class="panel stack"><p>${h(error.message)}</p>
      <a class="primary" href="/quiz">내 코드 받기</a><a href="/" class="secondary">오락실로</a></div>`
  }
}

const quiz = $('#quiz-app')
const report = $('#diagnosis-page')
const explore = $('#explore-page')
const crew = $('#crew-page')
if (quiz) initQuiz(quiz)
if (report) initReport(report).catch((error) => notify(error.message))
if (explore) {
  reactions(explore, currentWeek)
  $('[data-list-share]', explore).onclick = () => share('이번 주 AI 추천에서 다른 코스를 골라볼까?')
}
if (crew) void initCrew(crew)
