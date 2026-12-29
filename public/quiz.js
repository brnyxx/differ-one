import { icon, illustration } from './art.js'
import { escapeHtml as h, entityUrl } from './text.js'
import { mascot, portrait } from './arcade/art.js'
import { aiBadge, sourceLinks, candidateActions, quizDraft, saveQuizDraft } from './arcade/common.js'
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

// A comparison moves between two history entries in this tab only. Consume
// the transient fragment immediately. Shared tickets contain just one result.
const otherHash = ({ mask, week }) => '#against=' + mask + '&w=' + week
function readOther(week) {
  const fragment = new URLSearchParams(location.hash.slice(1))
  let other = history.state?.other
  if (fragment.has('against')) {
    const value = fragment.get('against')
    other = /^\d{1,4}$/.test(value) ? { mask: Number(value), week: fragment.get('w') } : null
    history.replaceState({ ...history.state, other }, '', location.pathname + location.search)
  }
  if (!other || other.week !== week || !Number.isInteger(other.mask) || other.mask < 0 || other.mask > 4095)
    return null
  return other
}

function compareAnswers(cert, otherMask, mine) {
  const rows = cert.pairs.map((p, i) => {
    const same = ((cert.mask ^ otherMask) & (1 << i)) === 0
    const theirs = same ? p.choice : p.opposite
    return { ...p, same, me: mine ? p.choice : theirs, friend: mine ? theirs : p.choice }
  })
  const both = rows.filter((r) => r.same)
  const best = both.filter((r) => r.propose).sort((a, b) => a.n / a.d - b.n / b.d)[0]
  const link = best
    ? `<div class="friend-pick"><small>둘 다 고른 답</small>
        <b>${h(best.choice)}</b><span>AI 추천 ${best.n}/${best.d}회</span></div>
      <a class="primary" data-pair-proposal href="${h(best.propose)}">둘이 약속 잡기 ${icon('arrow', 17)}</a>`
    : `<p>${both.length ? '같은 답이 있었어요. 이번엔 말없이 같은 카드를 고를 수 있을까요?' : '12번 모두 다른 답을 골랐어요. 이번엔 서로의 선택을 맞혀 볼까요?'}</p>
      <a class="primary" href="/arcade/telepathy">친구와 같은 카드 고르기 ${icon('arrow', 17)}</a>`
  return `<section class="panel stack friend-answers" aria-label="친구와 선택 비교">
    <div class="between"><h2>둘이 같은 답을 고른 횟수</h2><strong data-common>${both.length}/12</strong></div>
    <div class="answer-strip" aria-hidden="true">${rows.map((r, i) =>
      `<span class="${r.same ? 'equal' : ''}">${i + 1}</span>`).join('')}</div>
    <details class="explanation">
      <summary>같은 답 ${both.length}개 · 다른 답 ${12 - both.length}개 보기 ${icon('down', 17)}</summary>
      ${rows.map((r,i) => `<div class="friend-row">
        <small>${shortNumber(i + 1)} · ${h(r.prompt)}</small>${r.same
          ? `<b class="bright">둘 다 · ${h(r.me)}</b>`
          : `<b>나 · ${h(r.me)}</b><b>친구 · ${h(r.friend)}</b>`}
      </div>`).join('')}
    </details>${link}
    <small>비교 결과는 이 화면에서만 보여요. 친구에게 내 답이 자동으로 전송되지는 않아요.</small>
  </section>`
}

function questionArt(round) {
  // Each question gets one square in the 4 × 3 sheet.
  const x = ((round - 1) % 4) * 362
  const y = Math.floor((round - 1) / 4) * 362
  return `<svg class="quiz-cat" width="132" height="132" viewBox="${x} ${y} 362 362" aria-hidden="true">
    <image href="/arcade/questions.webp" width="1448" height="1086"/></svg>`
}

function initQuiz(root) {
  const { rounds, first, totalRounds, week } = JSON.parse($('#quiz-data').textContent)
  const comparisonLink = new URLSearchParams(location.hash.slice(1)).has('against')
  const other = invite ? null : readOther(week)
  // Restore a reload of this exact history entry only. A new invitation, link
  // or new week always gets its own run, without earlier answers in the URL.
  const saved = history.state?.quiz
  const resume = saved?.week === week && saved.invite === invite && Array.isArray(saved.picks) &&
    saved.picks.length < totalRounds && saved.picks.every((i) => i === 0 || i === 1)
  const solo = !invite && !other
  const address = new URL(location.href)
  const continued = solo && !resume && !comparisonLink && first === undefined ? quizDraft(week, totalRounds) : null
  const offerDraft = continued && address.hash !== '#resume'
  if (address.hash === '#resume') address.hash = ''
  const answers = resume ? saved.picks.slice() : continued || (first === undefined ? [] : [first])
  const previous = answers.slice()
  address.searchParams.delete('first')
  address.searchParams.delete('week')
  const reduce = matchMedia('(prefers-reduced-motion: reduce)')
  let submitting = false
  let lastTap = 0
  function show() {
    const q = rounds[answers.length]
    if (!q) {
      root.innerHTML = '<p class="panel">이번 주 문제를 준비하고 있어요. <a href="/arcade#games">다른 게임 고르기</a></p>'
      return
    }
    try {
      history.replaceState({ quiz: { week, invite, picks: answers }, other }, '', address)
    } catch { /* History storage is optional in embedded browsers. */ }
    if (solo && answers.length) saveQuizDraft(week, answers)
    const step = shortNumber(q.round)
    const goal = other ? '마지막 답을 고르면 친구와 같은 답을 확인해요.'
      : invite ? '다 고른 뒤에 내 결과를 비교방에 올릴 수 있어요.'
        : q.round === totalRounds ? '마지막 질문이에요. 고르면 내 고양이가 나와요.'
          : q.round === 1 ? '더 끌리는 쪽을 12번 고르면 나를 닮은 고양이가 나와요.'
            : '정답은 없어요. 지금 더 끌리는 쪽을 고르세요.'
    root.innerHTML = `<div class="quiz-top between">
        <a class="back-lobby" href="${invite ? '/crew/' + invite : '/arcade#games'}">${icon('back', 16)} ${invite ? '비교방' : '오락실'}</a>
        <strong>${other ? '친구와 비교 중' : '내 취향 테스트'}</strong>
        <button type="button" class="guide-trigger" data-guide="quiz" aria-haspopup="dialog">게임 방법</button>
      </div>
      <div class="question-panel">
        <div class="between"><span>${h(q.topicName)}</span>
          <span class="mono"><b>${step}</b> / ${totalRounds}</span></div>
        <progress class="du-progress du-progress-primary" max="${totalRounds}" value="${q.round}" aria-label="질문 순서" aria-valuetext="${totalRounds}개 중 ${q.round}번째"></progress>
        <div class="question-head">
          ${questionArt(q.round)}
          <h1 tabindex="-1" aria-label="${q.round}번째 질문. ${h(q.prompt)}">${h(q.prompt)}</h1>
        </div>
        <div class="question-options stack">${q.options.map((o, i) => {
          const key = i ? 'B' : 'A'
          const last = previous[answers.length] === i
          return `<button type="button" class="opening-pick" data-pick="${i}" aria-keyshortcuts="${key}"${last ? ' data-previous' : ''}>
            <b>${key}</b><span>${h(o.name)}${o.sub ? `<small>${h(o.sub)}</small>` : ''}
            ${last ? '<small>앞서 고른 답</small>' : ''}</span>${icon(last ? 'check' : 'right', 20)}</button>`
        }).join('')}
        </div>
        <div class="question-foot">
          <p>${goal}</p>
          <button type="button" class="ghost" data-back ${answers.length ? '' : 'disabled'}>${icon('back', 16)} 이전 질문</button>
        </div>
      </div>`
    const title = $('h1', root)
    if (answers.length || previous.length) title.focus({ preventScroll: true })
    if (title.getBoundingClientRect().top < 0) title.scrollIntoView({ block: 'start' })
  }
  async function submit() {
    if (submitting) return
    submitting = true
    root.innerHTML = `<div class="scanner" role="status">${mascot(6, 114)}<h1>나와 닮은 캐릭터를 찾고 있어요</h1>
      <p>내가 고른 답 ${totalRounds}개를 AI 추천과 비교하고 있어요.</p><progress class="du-progress du-progress-primary" aria-label="결과 확인 중"></progress></div>`
    try {
      const [res] = await Promise.all([
        act('quiz', 'score', { choices: answers }),
        new Promise((resolve) => setTimeout(resolve, reduce.matches ? 0 : 1200)),
      ])
      if (solo) saveQuizDraft(week, [])
      const code = res.pass.code
      const url = passUrl(code) + (invite ? '&crew=' + invite : other ? otherHash(other) : '')
      location.replace(url)
    } catch (error) {
      submitting = false
      root.innerHTML = `<div class="panel stack" role="alert"><h1>결과를 불러오지 못했어요</h1>
        <p>${h(error.message)}</p>${error.status === 409 ? '' :
          `<p>고른 답 ${answers.length}개가 이 화면에 남아 있어요.</p><button class="primary" data-retry>같은 답으로 다시 시도</button>`}
        <a class="secondary" href="/quiz${invite ? '?crew=' + invite : other && error.status !== 409 ? '?week=' + week + h(otherHash(other)) : ''}" data-fresh>이번 주 질문으로 다시 시작</a></div>`
      $('button, a', root).focus()
    }
  }
  function pick(index) {
    if (submitting || answers.length >= totalRounds || Date.now() - lastTap < 180) return
    lastTap = Date.now()
    previous[answers.length] = index
    answers.push(index)
    if (answers.length === totalRounds) void submit()
    else show()
  }
  root.addEventListener('click', (event) => {
    if (solo && event.target.closest('[data-fresh]')) saveQuizDraft(week, [])
    const button = event.target.closest('button')
    if (!button || button.disabled || submitting) return
    if (button.hasAttribute('data-continue-draft')) show()
    if (button.hasAttribute('data-start-over')) {
      answers.length = 0
      previous.length = 0
      saveQuizDraft(week, [])
      show()
      $('h1', root).focus({ preventScroll: true })
    }
    if (button.hasAttribute('data-pick')) pick(Number(button.dataset.pick))
    if (button.hasAttribute('data-back')) {
      lastTap = 0
      answers.pop()
      if (solo && !answers.length) saveQuizDraft(week, [])
      show()
    }
    if (button.hasAttribute('data-retry')) void submit()
  })
  document.addEventListener('keydown', (event) => {
    if (event.repeat || event.isComposing || event.ctrlKey || event.metaKey || event.altKey || $('dialog[open]') ||
      event.target.closest?.('input, textarea, select, [contenteditable]') || !$('.question-panel', root)) return
    if (event.code === 'KeyA' || event.code === 'KeyB') pick(Number(event.code === 'KeyB'))
  })
  if (week !== currentWeek) root.innerHTML = `<div class="panel stack"><h1>이번 주 질문이 바뀌었어요</h1>
    <a class="primary" href="/quiz${invite ? '?crew=' + invite : ''}">새 질문으로 시작하기</a></div>`
  else if (offerDraft) {
    const next = answers.length + 1
    root.innerHTML = `<a class="back-lobby" href="/arcade#games">${icon('back', 16)} 오락실</a>
      <div class="quiz-return stack">
        ${questionArt(next)}
        <h1>${next}번째 질문부터 이어서 풀까요?</h1>
        <p>${totalRounds}개 중 ${answers.length}개를 골랐어요. ${totalRounds - answers.length}개 더 고르면 내 고양이가 나와요.</p>
        <button class="primary" type="button" data-continue-draft>이어서 풀기 ${icon('arrow', 18)}</button>
        <button class="ghost" type="button" data-start-over>앞서 고른 답 지우고 처음부터</button>
      </div>`
  } else show()
}

// Keep input on the device. Fetch the shared pack only once the user searches.
// Each suggestion opens all its source questions. The quick action retains
// the specific question shown alongside the candidate.
function candidateFinder(root, week, syncSaved) {
  const input = $('#find-candidate', root)
  const results = $('#found-candidates', root)
  const more = $('[data-more-candidates]', root)
  const notice = $('#found-count', root)
  const browse = $('#candidate-list', root)
  let pack, waiting, matches
  const button = '<button type="button" data-clear>목록으로</button>'
  function update() {
    const query = input.value.trim()
    results.replaceChildren()
    results.hidden = true
    more.hidden = true
    notice.textContent = ''
    browse.hidden = !!query
    if (!query) return
    if (!normalize(query)) {
      notice.innerHTML = '한글, 영문, 숫자로 검색해 주세요. ' + button
      return
    }
    if (!pack) {
      notice.textContent = '이번 주 AI 추천 목록을 불러오고 있어요.'
      if (!waiting) waiting = request(packUrl(week), undefined, '').then((wire) => {
        pack = indexPack(wire)
        update()
      }).catch(() => {
        if (input.value.trim()) notice.innerHTML =
          '목록을 불러오지 못했어요. <button type="button" data-retry>다시 시도</button> ' + button
      }).finally(() => { waiting = null })
      return
    }
    matches = searchCards(pack.cards, query, Infinity)
    if (!matches.length) {
      notice.innerHTML = '맞는 이름이 없어요. 이름의 일부나 초성으로 찾아보세요. ' + button
      return
    }
    appendMatches()
  }
  function appendMatches() {
    const start = results.childElementCount
    const cards = matches.slice(start, start + 6)
    results.insertAdjacentHTML('beforeend', cards.map((card) => {
      const { topic, raw, name, q, n, d } = card
      const url = entityUrl({ key: topic }, card) + '?week=' + week
      return `<article class="panel escape-item">
        <small class="rx-topic">${illustration(topic)}${h(topics[topic])} · ${h(pack.bySlug.get(q).label)}</small>
        <div class="between"><h3><a href="${h(url)}">${h(name)} ${icon('right', 16)}</a></h3>
          <strong class="rx-count"><small>AI 추천</small>${n}/${d}</strong></div>
        <div class="between"><span class="tiny muted">질문 ${card.signals.length}개</span>${sourceLinks(card)}</div>
        ${candidateActions({ topic, id: raw, name, q })}
      </article>`
    }).join(''))
    results.hidden = false
    const remaining = matches.length - results.childElementCount
    notice.innerHTML = `전체 주제에서 ${matches.length}개${remaining ? ' 중 ' + results.childElementCount + '개 표시' : ''} · 이름을 누르면 관련 질문이 보여요. ${button}`
    more.hidden = !remaining
    if (remaining) more.textContent = `검색 결과 ${Math.min(6, remaining)}개 더 보기`
    syncSaved()
    if (start) $('h3 a', results.children[start]).focus()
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
  more.addEventListener('click', appendMatches)
  input.addEventListener('keydown', (e) => {
    if (e.isComposing) return
    if (e.key === 'Escape') clear()
    if (e.key === 'Enter' && results.childElementCount === 1) $('h3 a', results).click()
  })
  window.addEventListener('pageshow', update)
  update()
}

// Keep published page numbers stable. The full list is in the HTML for
// direct links, but a phone only needs six comparisons at a time.
function browseCandidates(root) {
  const cards = [...root.querySelectorAll('#browse-candidates .escape-item')]
  const more = $('[data-more-browse]', root)
  const next = $('.pager [rel="next"]', root)
  const batch = 6
  const restored = history.state?.visibleCandidates
  let visible = Number.isInteger(restored) && restored >= batch ? restored : batch
  function draw() {
    cards.forEach((card, index) => { card.hidden = index >= visible })
    const left = cards.length - visible
    more.hidden = left <= 0
    if (next) next.hidden = left > 0
    if (left > 0) more.innerHTML = `${Math.min(batch, left)}개 더 보기 ${icon('down', 16)}`
  }
  more.addEventListener('click', () => {
    const first = cards[visible]
    visible += batch
    draw()
    try { history.replaceState({ ...history.state, visibleCandidates: visible }, '') }
    catch { /* The next group is usable without persisted history. */ }
    $('h3 a', first).focus({ preventScroll: true })
    first.scrollIntoView({ block: 'start' })
  })
  draw()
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
        <a class="propose" aria-label="${h(item.name)} 친구에게 제안" href="/new/${h(item.topic)}?${h(params)}">제안 ${icon('right', 14)}</a>
        <button data-remove="${h(item.id)}" data-q="${h(item.q)}" aria-label="${h(item.name)} 저장 취소">${icon('close', 18)}</button>
      </div>`
    }).join('') : '<p class="muted">저장한 곳이나 작품이 없어요. 마음에 들면 ‘저장’을 눌러 보세요. 여기서 24개까지 모아 볼 수 있어요.</p>'
    if (openOnReady) {
      box.open = true
      openOnReady = false
      box.scrollIntoView()
    }
  }
  if (box) {
    browseCandidates(root)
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
      if (saved && week !== currentWeek) throw new Error('이전 결과는 저장할 수 없어요. 이번 주 목록에서 다시 찾아 주세요.')
      await act('pass', 'shortlist', { id: collect || remove, q, saved })
      if (remove) $('summary', box).focus({ preventScroll: true })
      notify(saved ? '내 기록에 저장했어요.' : '저장 목록에서 뺐어요.')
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
      button.disabled = !!value || week !== currentWeek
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
      notify(counts.selected === vote ? '투표했어요.' : '이번 주에 이미 투표했어요.')
    } catch (error) { notify(error.message) }
    finally { apply() }
  })
}

function joinForm(code, saved) {
  const joined = !!read(CREW_KEY)[code]
  return `<form class="panel stack" id="crew-add-self">
    <div class="row">${portrait(saved.number, 54)}<div><small>${joined ? '새로 올릴 결과' : '비교방에 올릴 결과'}</small><strong>${h(saved.name)}</strong></div></div>
    <label>방에서 쓸 이름<input required autocomplete="nickname" name="nickname" maxlength="12" placeholder="우주냥"></label>
    <p class="tiny muted">링크를 가진 사람이 이름과 캐릭터, 선택 기록을 볼 수 있어요.</p>
    <button class="primary">${joined ? '내 이름과 결과 바꾸기' : '이름과 결과 올리기'}</button>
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
  const archived = cert.week !== currentWeek
  if (archived) {
    for (const button of root.querySelectorAll('[data-collect]')) button.hidden = true
    const source = $('[data-weekend-source]', root)
    if (source) source.textContent =
      cert.week + ' 기준 결과예요. 투표와 저장은 이번 주 결과에서만 할 수 있어요. 약속을 제안하면 이번 주 목록에서 다시 찾아요.'
  }
  const classic = !cert.number
  const number = classic ? '' : 'CODE ' + shortNumber(cert.number) + ' · '
  const score = classic ? '이전 테스트 · ' : 'AI와 다르게 고른 정도 '
  const own = Number.isSafeInteger(cert.mask)
  const received = location.hash === '#compare'
  const other = !classic && own && !invite ? readOther(cert.week) : null
  const url = new URL('/type/' + cert.slug, location.origin)
  if (own) url.search = `?r=${cert.mask}&w=${cert.week}`
  if (own && !classic) url.hash = 'compare'
  const form = $('#crew-create-form', root)
  const toggle = $('[data-crew-toggle]', root)
  if (toggle && (!own || archived)) toggle.hidden = true
  if (form && toggle && own && !archived) {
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
    lines: [cert.headline, cert.highlight, cert.topAi && '내가 고른 답을 가장 자주 추천한 AI · ' + cert.topAi,
      '내 주말 계획', ...(cert.picks || cert.prescriptions.map((p) => p.name))].filter(Boolean),
    cert, code: cert.number, url: url.pathname, week: cert.week, filename: 'the-one-' + cert.slug,
  }))
  const shareButton = $('[data-cert-share]', root)
  if (shareButton) shareButton.onclick = () =>
    run(shareButton, () => share(`${number}${cert.name} · ${score}${cert.score}%\n${classic ? '이번 주말에 같이 해 볼까?' : '우린 12개 중에 몇 개나 같은 답을 골랐을까?'}`, url.href))
  if (classic) return
  // A section link must not overwrite #compare or put any answers in a new URL.
  for (const jump of root.querySelectorAll('[data-jump]')) {
    jump.onclick = (event) => {
      if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return
      const section = $(jump.hash, root)
      if (!section) return
      event.preventDefault()
      section.focus({ preventScroll: true })
      section.scrollIntoView()
    }
  }
  // Two people can have exactly the same answers. Opening one's own ticket
  // from the received version then changes only the fragment.
  window.addEventListener('hashchange', () => {
    if (received !== (location.hash === '#compare')) location.reload()
  })
  const slot = $('#crew-invite-slot')
  const player = await ready().catch(() => null)
  if (!player) {
    slot.innerHTML = `<div class="panel stack" role="alert"><p>내 기록을 불러오지 못했어요. 다시 연결하면 결과를 공유하거나 친구와 비교할 수 있어요.</p>
      <button type="button" class="secondary">다시 연결하기</button></div>`
    $('button', slot).onclick = () => location.reload()
    return
  }
  const saved = player.code
  const same = saved && saved.slug === cert.slug && saved.mask === cert.mask && saved.week === cert.week
  if (toggle) toggle.disabled = false
  if (shareButton) shareButton.disabled = false
  const target = invite ? '/quiz?crew=' + invite : archived ? '/quiz' : '/quiz' + otherHash(cert)
  if (own && (!same || received)) {
    $('[data-ticket-owner]', root).textContent = '링크 속 결과'
    const myLink = document.createElement('a')
    myLink.className = 'primary'
    myLink.href = saved ? passUrl(saved) : target
    myLink.textContent = saved ? '내 결과 보기' : '내 캐릭터 찾기'
    shareButton.replaceWith(myLink)
    $('[data-link-note]', root).textContent = '카드를 저장하면 이 링크에 담긴 결과가 이미지로 남아요.'
  }
  if (archived) {
    slot.innerHTML = '<a class="primary full" href="/quiz">이번 주 다시 테스트하기</a>'
  } else if (invite && own && same) {
    slot.innerHTML = joinForm(invite, saved)
    bindJoin(slot, invite, saved)
  } else if (own && other && same) {
    slot.innerHTML = compareAnswers(cert, other.mask, true)
  } else if (own && (!same || received)) {
    if (toggle) toggle.hidden = true
    const play = !invite
    const readyToCompare = play && saved?.week === cert.week
    slot.innerHTML = `<div class="shared-code stack"><div class="between"><b>링크로 받은 결과예요</b>
      ${readyToCompare ? '<button type="button" class="primary" data-compare>내 답과 비교하기</button>'
        : `<a class="primary" href="${h(target)}">${play ? '나도 풀고 비교하기' : '내 캐릭터 찾기'} ${icon('arrow', 18)}</a>`}
      </div>${play ? '<small>같은 질문 12개로 비교해요. 내 답은 친구에게 보내지 않아요.</small>' : ''}</div>`
    if (readyToCompare) $('[data-compare]', slot).onclick = () => {
      slot.innerHTML = compareAnswers(cert, saved.mask, false)
      slot.querySelector('summary').focus({ preventScroll: true })
    }
  } else if (saved?.slug === cert.slug && !own) {
    slot.innerHTML = `<a class="secondary full" href="${h(passUrl(saved))}">내가 고른 12개 선택 보기</a>`
  }
}

function pairSummary(report) {
  const { bestPair: best, worstPair: other, mostMainstream: popular, mostTerminal: rare } = report
  if (!best || !other) return ''
  return `<div class="pair-results stack">
    ${best.overlap !== undefined ? `<div class="pair-match">
      <small>${report.count > 2 ? '같은 답이 가장 많은 두 사람' : '둘이 같은 답을 고른 횟수'}</small>
      <strong>${h(best.a)} × ${h(best.b)}</strong>
      <p>12개 중 ${best.overlap}개를 똑같이 골랐어요.</p>
      ${best.pick ? `<p>함께 고른 답 · <b>${h(best.pick)}</b></p>` : ''}
    </div>` : ''}
    <div class="grid2">
      <div class="panel"><small>AI 추천에 가장 가까워요</small><strong>${h(popular.nickname)} · ${popular.score}%</strong></div>
      <div class="panel"><small>AI와 가장 다르게 골랐어요</small><strong>${h(rare.nickname)} · ${rare.score}%</strong></div>
    </div>
    ${report.count > 2 ? `<p>점수 차이가 가장 큰 두 사람 · ${h(other.a)} × ${h(other.b)} (${other.gap}%p)</p>` : ''}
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
    const comparable = (m) => m.week === currentWeek && m.typeSlug.startsWith('code-')
    const mixed = members.some((m) => !comparable(m))
    const invitation = `/quiz?crew=${code}`
    const roomUrl = new URL('/crew/' + code, location.origin).href
    const draft = $('#crew-add-self input', body)?.value
    const editing = !!$('#crew-body details[open]', root)
    const readyToJoin = !joined && !saved
    body.innerHTML = `<div class="crew-intro stack">
        <div class="crew-faces" aria-hidden="true">${members.slice(0, 4).map((m) =>
          portrait(Number(m.typeSlug.split('-')[1]), 54)).join('')}</div>
        <h1>${h(crew.title)}</h1>
        <p>${h(crew.week)} 시작 · ${members.length}명 참여</p>
        <div class="crew-score"><span>AI와 다르게 고른 정도<br>${members.length}명 평균</span><strong>${report.avgScore}%</strong></div>
        <p>${members.length === 1 && !mixed ? '한 명 더 참여하면 같은 답을 몇 개 골랐는지 볼 수 있어요.' : h(report.verdict)}</p>
        ${readyToJoin ? `<a class="primary" href="${invitation}">테스트하고 참여하기 ${icon('arrow', 16)}</a>` : ''}
        <button type="button" class="${joined ? 'primary' : 'secondary'}" data-crew-share>${icon('share', 17)} 친구 초대하기</button>
        <p class="tiny muted">방 링크를 가진 사람은 이름과 테스트 결과를 볼 수 있어요.</p>
      </div>
      ${saved ? `<details class="explanation" ${!joined || editing ? 'open' : ''}><summary>${joined ? '내 이름이나 결과 바꾸기' : '내 결과로 바로 참여하기'} ${icon('down', 17)}</summary>${joinForm(code, saved)}</details>` : ''}
      <div class="between crew-title"><h2>${mixed ? '친구들의 취향' : '우리의 취향 고양이'}</h2>
        <button class="ghost" type="button" data-refresh>${icon('reset', 14)} 새로고침</button></div>
      ${mixed ? '<p class="muted">이번 주 12문항을 푼 사람끼리만 같은 답을 몇 개 골랐는지 비교해요. 이전 결과는 다시 풀어 바꿀 수 있어요.</p>' : ''}
      <div class="crew-members">${members.map((m) =>
        `<a class="crew-member" href="/type/${h(m.typeSlug)}">
          ${portrait(Number(m.typeSlug.split('-')[1]), 50)}
          <div><b>${h(m.nickname)}</b><span>${h(m.typeName)}${m.topAi ? ' · ' + aiBadge(m.topAi) : ''}</span>
            ${comparable(m) ? '' : `<small>${m.typeSlug.startsWith('code-') ? h(m.week) + ' 기준' : '이전 테스트 · 10문항'}</small>`}</div>
          <strong>${m.score}%</strong>${icon('right', 16)}</a>`).join('')}</div>
      ${pairSummary(report)}
      ${saved || joined ? `<a class="secondary" href="${invitation}">테스트 다시 하고 참여하기</a>` : ''}
      <section class="report-block"><h2>우리끼리 주말 약속</h2>
        <p class="muted">같이 할 일을 정하고 투표해 보세요. 이미 시작한 투표가 있으면 이어서 볼 수 있어요.</p>
        <div class="grid2 promise-topics">${Object.entries(topics).map(([topic, label]) =>
          `<button class="secondary" data-promise-topic="${topic}">${illustration(topic)}<span>${label}<small>${crew.rooms?.[topic] ? '투표 이어가기' : '투표 시작하기'}</small></span>${icon('right', 16)}</button>`).join('')}</div>
      </section>`
    if (saved) {
      bindJoin(body, code, saved)
      if (draft) $('#crew-add-self input', body).value = draft
    }
    $('[data-crew-share]', body).onclick = () => share('우리 취향은 얼마나 비슷할까? 12개만 골라서 비교해 보자!', roomUrl)
    $('[data-refresh]', body).onclick = (event) => run(event.currentTarget, async () => {
      await update()
      $('[data-refresh]', body).focus({ preventScroll: true })
      notify('참여한 친구와 결과를 새로 불러왔어요.')
    })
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
    body.innerHTML = `<div role="alert" class="panel stack"><h1>비교방을 열지 못했어요</h1><p>${h(error.message)}</p>
      <button type="button" class="secondary" data-refresh>다시 불러오기</button>
      <a class="primary" href="/quiz">내 캐릭터 찾기</a><a href="/arcade" class="secondary">오락실로</a></div>`
    $('[data-refresh]', body).onclick = (event) => run(event.currentTarget, update)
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
