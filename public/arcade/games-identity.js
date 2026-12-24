import { icon } from '../art.js'
import { aiName } from '../ai.js'
import { byGame } from './games.js'
import { actionLink } from '../ui.js'
import { action, aiBadge, h, sourceLinks } from './common.js'
import { cleanName, randomFor, searchCards, shuffle, solo, topics } from './data.js'
import { bingoBoard, bingoScore, bingoTopics, chance, universes } from './puzzles.js'
import { count, evidenceRow, gameName, label, lead, onPlay, proof, receipt, scrollToBoard, waitMotion } from './puzzle-ui.js'

const letters = 'ABCDEF'
const periods = { outing: '오전', movie: '오후', game: '밤', trip: '다음 휴가' }

function universe(ctx) {
  const { root, data } = ctx
  const courses = universes(data)
  if (!courses.length) throw new Error('이번 주에는 코스를 만들 만큼 AI 추천이 모이지 않았어요.')
  const rows = (u) => u.stops.map((s) => `<span class="${s.topic === 'trip' ? 'pz-vacation' : ''}"><small>${periods[s.topic]}</small>
    <strong>${h(s.name)}</strong></span>`).join('')
  root.innerHTML = `<div class="stack">
    <div class="pz-departure"><h2>토요일을 어떻게 보내고 싶으세요?</h2>
      <p>마음에 드는 코스를 골라 보세요. 어느 AI의 추천으로 짰는지 알려 드려요.</p></div>
    <div class="pz-worlds">${courses.map((u, i) => `<button type="button" class="choice pz-world" data-play="depart" data-i="${i}">
      <b>코스 ${letters[i] || i + 1}${icon('arrow', 19)}</b>${rows(u)}<em>이 코스 선택</em></button>`).join('')}</div></div>`
  onPlay(ctx, async (_, index, button) => {
    button.classList.add('pz-launch')
    button.querySelector('em').textContent = '어느 AI인지 확인 중…'
    let result
    try {
      ;[result] = await Promise.all([ctx.act('choose', { index }), waitMotion(970)])
    } finally {
      button.classList.remove('pz-launch')
      button.querySelector('em').textContent = '이 코스 선택'
    }
    const chosen = courses[result.index]
    const model = aiName(chosen.model)
    const title = model + '의 토요일'
    const subtitle = '코스 ' + (letters[index] || index + 1) + ' · 이 AI만 추천한 횟수 ' + chosen.exclusive + '회'
    const aiVote = (s) => s.by.find(([name]) => name === chosen.model)
    const mentions = (s) => aiVote(s)[1] + '/' + aiVote(s)[2]
    const [favorite] = chosen.stops.slice().sort((a, b) => a.by.length - b.by.length || aiVote(b)[1] - aiVote(a)[1])
    root.innerHTML = `<div class="stack">
      ${receipt('내가 고른 코스 ' + (letters[index] || index + 1), title, chosen.model,
        `<div class="pz-isolation"><small>${h(model)}의 추천 · ${h(label(data, favorite))}</small>
          <b>${h(favorite.name)}　${aiVote(favorite)[2]}번 중 ${aiVote(favorite)[1]}번 추천</b>
          <p>네 가지 주제에서 이 AI만 추천한 횟수를 더하면 ${chosen.exclusive}번이에요.</p></div>
        <ul>${chosen.stops.map((s) => `<li class="pz-proof"><div>
          <strong>${periods[s.topic]}　${h(s.name)}</strong>
          <small>${h(model)} ${mentions(s)}회 · ${solo(s) ? '이 AI만 추천했어요' : '다른 AI도 ' + (s.n - aiVote(s)[1]) + '회 추천'}</small>
          <small>${h(label(data, s))} · AI가 ${s.d}번 중 ${s.n}번 추천</small></div>
          <div>${sourceLinks(s)}</div></li>`).join('')}</ul>`, chosen.model)}
      <details class="pz-archive"><summary>이 코스는 어떻게 만들었나요?</summary>
        <p class="tiny">주제마다 이 AI만 추천한 답을 모아 그중 가장 자주 나온 걸 골랐어요.
          그런 답이 없을 땐 다른 AI와 가장 적게 겹치는 답을 골랐어요.</p>
        <p class="tiny">다른 AI의 답변 ${chosen.possible}개 중 ${chosen.others}개에 같은 추천이 나왔어요.
          나머지 ${chosen.isolation}%는 추천이 겹치지 않았어요. 이 AI만 추천한 답부터 고르기 때문에 100%가 나올 수도 있어요.</p></details>
      <details class="pz-archive">
        <summary>다른 AI의 추천으로 짠 코스 보기</summary>
        <div class="pz-worlds">${courses.map((u, i) => i === index ? '' : `<article class="pz-world">
          <b><span>${letters[i] || i + 1}</span>${aiBadge(u.model)}</b>${rows(u)}
          <em>이 AI만 추천한 횟수 ${u.exclusive}회</em></article>`).join('')}</div>
      </details></div>`
    scrollToBoard(root)
    ctx.finish({
      title, subtitle, lines: chosen.stops.map((s) => periods[s.topic] + '　' + s.name + '　' + mentions(s) + '회'),
      text: `${gameName(ctx)} · 내가 고른 코스는 ${title}! 넌 어느 AI와 취향이 맞을까?`,
    })
  })
}

// Each hexadecimal digit sets a ridge height. Draw the identical signature on the PNG.
function fingerprintArt(hash) {
  const points = [...hash].map((hex, i) => {
    const r = 38 + parseInt(hex, 16) * 2
    const a = i * Math.PI * 2 / hash.length
    return [Math.round(80 + Math.cos(a) * r), Math.round(80 + Math.sin(a) * r)]
  })
  const ridges = Array.from({ length: 10 }, (_, i) => 1 - i * 0.087)
  const svg = `<svg class="pz-print" viewBox="0 0 160 160" role="img" aria-label="내가 고른 세 장으로 만든 무늬">
    ${ridges.map((r) => `<polygon transform="translate(80,80) scale(${r}) translate(-80,-80)" points="${points.map((p) => p.join(',')).join(' ')}"/>`).join('')}</svg>`
  return { svg, paint(c) {
    c.save()
    c.translate(540, 660)
    c.strokeStyle = '#66f9c7'
    c.lineWidth = 3
    for (const r of ridges) {
      c.beginPath()
      for (const [x, y] of points) c.lineTo((x - 80) * 2.5 * r, (y - 80) * 2.5 * r)
      c.closePath()
      c.stroke()
    }
    c.restore()
  } }
}

function drawFingerprint(art, cards, hash) {
  return (c) => {
    c.save()
    art.paint(c)
    c.textAlign = 'center'
    c.fillStyle = '#f5f5ff'
    c.font = '800 40px "One", "Differ UI", sans-serif'
    cards.forEach((s, i) => c.fillText(s.name + '　' + count(s), 540, 887 + i * 68, 880))
    c.fillStyle = '#66f9c7'
    ;[...hash].forEach((hex, i) => c.fillRect(147 + i * 12, 1072, 2 + (parseInt(hex, 16) % 8), 76))
    c.restore()
  }
}

async function fingerprint(ctx) {
  const { root, data } = ctx
  const params = new URLSearchParams(location.search)
  const hash = params.get('print')
  const invited = /^(?:[a-f0-9]{20}|[a-f0-9]{64})$/.test(hash)
  const invite = params.get('duo')?.slice(0, 17)
  const preset = data.byId.get(params.get('pick'))
  const picks = shuffle(data.cards, randomFor(data.week + '/fingerprint'))
  const free = preset ? [preset] : []
  const today = []
  let table, selected, found, query, slots, submit, results

  function search() {
    const full = selected.length === 3
    const source = query.value.trim() ? data.cards : picks
    const chosen = (c) => selected.some((s) => s.raw === c.raw)
    found = table ? table.deck.map((id) => data.byId.get(id)) : searchCards(source, query.value.trim()).filter((c) => !chosen(c))
    results.innerHTML = found.map((c, i) => `<button type="button" class="choice pz-item" data-play="add" data-i="${i}"
      aria-pressed="${chosen(c)}" ${full && !chosen(c) ? 'disabled' : ''}>
      <span><small>${topics[c.topic]}</small><b>${h(c.name)}</b></span>
      ${icon(chosen(c) ? 'check' : 'plus', 18)}</button>`).join('') ||
      '<p class="muted">일치하는 이름이 없어요. 이름의 일부나 초성으로 다시 찾아보세요.</p>'
  }
  function render() {
    slots.innerHTML = [0, 1, 2].map((i) => selected[i]
      ? `<button type="button" class="choice selected" data-play="remove" data-i="${i}" aria-label="${h(selected[i].name)} 빼기">
          <small>${topics[selected[i].topic]}${icon('close', 15)}</small><b>${h(selected[i].name)}</b></button>`
      : `<div><span>${i + 1}</span>빈칸</div>`).join('')
    submit.disabled = selected.length !== 3
    submit.hidden = submit.disabled
    submit.textContent = table?.invited ? '친구와 겹친 카드 보기' : table ? '친구에게 보낼 링크 만들기' : '같은 조합을 고른 기록 보기'
    root.querySelector('#pz-remaining').textContent = selected.length === 3 ? '세 장을 다 골랐어요' :
      selected.length ? `${3 - selected.length}장 더 골라 주세요` : '마음에 드는 세 장을 고르세요'
    search()
  }
  async function open(together) {
    const previous = table
    table = together ? await ctx.act('table', { invite }) : null
    if (previous && table && previous.day !== table.day) today.length = 0
    if (table && today.some((s) => !table.deck.includes(s.id))) today.length = 0
    selected = table ? today : free
    const tip = document.querySelector('.game-banner p')
    if (tip) tip.textContent = table ? byGame.get(ctx.game).tip : '좋아하는 장소나 작품을 세 개 골라요'
    const intro = table ? (table.invited ? '친구가 먼저 골랐어요. 세 장을 고르면 친구와 몇 장이나 같은지 알 수 있어요.' :
      invite ? '초대 링크가 만료됐어요. 오늘의 12장으로 새 링크를 만들어 보세요.' :
        '카드 열두 장 중 세 장을 골라 링크를 보내세요. 친구도 같은 열두 장을 보고 골라요.') :
      invited ? '친구가 고른 세 장을 맞혀 보세요. 순서는 상관없어요.' :
        preset ? '미리 담아 둔 카드를 누르면 뺄 수 있어요.' : '나와 같은 세 장을 고른 기록이 있는지 알아봐요. 순서는 상관없어요.'
    root.innerHTML = `<div class="stack pz-fingerprint">
      <div class="pz-tabs">
        ${action('친구와 비교하기', 'data-play="today" aria-pressed="' + !!table + '"', table ? 'primary' : 'secondary')}
        ${action('혼자 고르기', 'data-play="free" aria-pressed="' + !table + '"', table ? 'secondary' : 'primary')}
      </div>
      <div><h2 id="pz-remaining" aria-live="polite"></h2><p class="muted">${h(intro)}</p></div>
      <div id="pz-slots" class="pz-slots ${table ? 'pz-short' : ''}" aria-live="polite"></div>
      ${action('결과 보기', 'data-play="imprint" hidden disabled')}
      <label class="pz-searchbox" ${table ? 'hidden' : ''}>${icon('search', 19)}
        <input id="pz-query" type="search" maxlength="70" aria-label="이름이나 초성으로 검색" placeholder="이름이나 초성 검색 · 성수동, ㅅㅅㄷ" autocomplete="off">
      </label>
      <div id="pz-search" class="pz-cards ${table ? 'pz-twelve' : ''}"></div>
      ${table ? '<p class="tiny muted">링크를 받은 친구도 세 장을 골라야 내 답을 볼 수 있어요. 링크는 오늘 밤 12시(한국 시간)까지 열려요. 새 조합 보상은 하루에 한 번 받아요.</p>' : ''}
    </div>`
    query = root.querySelector('#pz-query')
    submit = root.querySelector('[data-play="imprint"]')
    slots = root.querySelector('#pz-slots')
    results = root.querySelector('#pz-search')
    query.addEventListener('input', search)
    render()
  }
  // A comparison starts on the shared set. A saved card or a solo link
  // should still open the full collection with the original choice intact.
  await open(!!invite || (!preset && !invited && params.get('mode') !== 'solo'))
  onPlay(ctx, async (play, i) => {
    if (play === 'today' || play === 'free') {
      if ((play === 'today') !== !!table) await open(play === 'today')
      root.querySelector(`[data-play="${play}"]`).focus({ preventScroll: true })
      return
    }
    if (play === 'remove' || play === 'add') {
      const at = play === 'remove' ? i : selected.indexOf(found[i])
      if (at >= 0) selected.splice(at, 1)
      else if (selected.length < 3) selected.push(found[i])
      query.value = ''
      render()
      if (selected.length === 3) {
        scrollToBoard(root)
        submit.focus({ preventScroll: true })
      } else {
        const next = results.querySelector(`[data-i="${play === 'remove' ? 0 : i}"]`)
        next?.focus({ preventScroll: true })
      }
      return
    }
    const payload = { ids: selected.map((c) => c.id) }
    if (table) Object.assign(payload, { mode: 'today', day: table.day, invite: table.invited ? invite : undefined })
    const res = await ctx.act('imprint', payload).catch(async (error) => {
      if (table && error.status === 409 && error.reason === 'deck_changed') await open(true)
      throw error
    })
    const cards = selected.map((c) => c.low)
    const friend = res.friend?.map((id) => data.byId.get(id))
    const same = friend?.filter((s) => selected.includes(s)) || []
    const sharedTopics = friend && [...new Set(friend.map((s) => s.topic))].filter((t) => selected.some((s) => s.topic === t))
    const comparison = same.length ? '함께 고른 카드　' + same.map((s) => s.name).join(' · ') :
      sharedTopics?.length ? '그래도 둘 다 ' + sharedTopics.map((t) => topics[t]).join('·') + ' 카드를 골랐어요.' :
        '이번 주말엔 친구가 고른 걸 같이 해 볼까요?'
    const art = fingerprintArt(res.hash)
    const title = '취향 코드 #' + res.hash.slice(0, 10).toUpperCase()
    const url = new URL(location.pathname, location.origin)
    if (table) url.searchParams.set('duo', res.invite)
    else url.searchParams.set('print', res.hash.slice(0, 20))
    const subtitle = table ? '오늘의 12장 · ' + table.day :
      invited ? (res.hash.startsWith(hash) ? '친구와 세 장 모두 일치!' : '친구와 다른 조합이에요.') : '내가 고른 세 장으로 만들었어요.'
    root.innerHTML = `<div class="stack">
      ${friend ? `<article class="stack pz-friend">
        <h2>${['세 장 모두 달랐어요', '친구와 한 장이 같아요', '친구와 두 장이 같아요', '세 장 모두 같아요!'][same.length]}</h2><p class="bright">${h(comparison)}</p>
        <div class="grid2">${[selected, friend].map((list, n) => `<div><b>${n ? '친구의 선택' : '내 선택'}</b>
          ${list.map((s) => `<p class="${same.includes(s) ? 'bright' : ''}">${same.includes(s) ? '✓ ' : ''}${h(s.name)}</p>`).join('')}</div>`).join('')}</div>
        ${proof(data, friend.map((c) => c.low), '친구가 고른 카드의 출처')}
      </article>` : ''}
      ${receipt('내 선택', title, subtitle, `<div class="pz-print-result">${art.svg}
        <div><b id="pz-total" aria-live="polite"></b>
          <p>이 브라우저에서 같은 조합을 여러 번 골라도 한 번만 세요.</p>
          ${res.fresh ? '' : '<small>전에 고른 적이 있는 조합이에요.</small>'}</div></div>
        <ul>${cards.map((s) => evidenceRow(data, s)).join('')}</ul>`)}
      ${table ? '<p class="tiny center">친구가 링크를 열어 세 장을 고르면 내가 고른 카드도 볼 수 있어요. 링크는 한국 시간으로 오늘 자정까지 쓸 수 있어요.</p>' : ''}
      <details class="pz-archive"><summary>AI는 이 세 장을 얼마나 자주 추천했나요?</summary>
        <p class="tiny">카드마다 어떤 질문에서 추천 비율이 가장 낮았는지 확인했어요. 한 답이 다른 답에 영향을 주지 않는다고 가정하고 세 비율을 곱했어요.<br>
          <b>${cards.map(count).join(' × ')} ≈ ${h(chance(res.probability))}</b><br>
          이 숫자로 AI의 다음 추천이나 사람들의 선택을 예측할 수는 없어요.</p>
      </details>
    </div>`
    scrollToBoard(root)
    const total = root.querySelector('#pz-total')
    let countNow = res.count
    const refresh = () => {
      const countText = countNow === 1 ? '이 조합은 아직 내 기록만 있어요' : `같은 조합을 고른 기록 ${countNow.toLocaleString('ko-KR')}건 (내 기록 포함)`
      total.textContent = countText
      ctx.finish(table ? {
        title: gameName(ctx), subtitle, url: url.href, shareLabel: '친구와 비교하기',
        lines: ['우리 둘이 같은 카드를 몇 장이나 고를까?', '세 장을 고르면 내가 고른 카드도 보여요.', '오늘 밤 12시까지 · 한국 시간'],
        text: `${table.day} 오늘의 12장. 세 장만 골라 봐! 나랑 몇 장이나 같을까? 오늘 자정까지.`,
      } : {
        title, subtitle: countText, url: url.href, retryUrl: '/arcade/fingerprint?mode=solo',
        text: `${gameName(ctx)} · ${title} · ${countText}. 우리 같은 세 장을 고를 수 있을까?`,
        draw: drawFingerprint(art, cards, res.hash),
      })
    }
    refresh()
    const timer = setInterval(async () => {
      if (!total.isConnected) return clearInterval(timer)
      if (document.hidden) return
      try {
        const updated = await ctx.act('poll', { hash: res.hash })
        if (updated.count > countNow) {
          countNow = updated.count
          refresh()
        }
      } catch {
        clearInterval(timer)
      }
    }, 12000)
    window.addEventListener('pagehide', (e) => { if (!e.persisted) clearInterval(timer) })
  })
}

function drawBingo(board, checks) {
  return (c) => {
    c.save()
    c.textAlign = 'center'
    c.textBaseline = 'middle'
    for (const [i, s] of board.entries()) {
      const x = 94 + (i % 5) * 180, y = 490 + Math.floor(i / 5) * 134
      const stamped = checks.includes(i)
      c.fillStyle = stamped ? '#73fbd0' : '#363350'
      c.fillRect(x, y, 171, 125)
      c.fillStyle = stamped ? '#141228' : '#e3dffd'
      c.font = '800 26px "One", "Differ UI", sans-serif'
      const title = cleanName(s.name) || s.name
      if (title.length <= 7) c.fillText(title, x + 85, y + 45, 154)
      else {
        c.fillText(title.slice(0, 6), x + 85, y + 28, 154)
        c.fillText(title.length > 12 ? title.slice(6, 11) + '…' : title.slice(6), x + 85, y + 60, 154)
      }
      c.font = '700 22px monospace'
      c.fillText((stamped ? '✓ ' : '') + count(s), x + 85, y + 96)
    }
    c.restore()
  }
}

function bingo(ctx) {
  const { root, data } = ctx
  const tabs = bingoTopics
  let topic = 'all', board, checks, detail
  const marks = new Map(tabs.map((t) => [t, []]))
  function inspect(i) {
    const s = board[i]
    detail.innerHTML = `<b>${h(s.name)}</b> · ${h(label(data, s))} · AI가 ${s.d}번 중 ${s.n}번 추천　${sourceLinks(s)}`
  }
  function render() {
    checks = marks.get(topic)
    board = bingoBoard(data, topic)
    if (!board.length) {
      root.innerHTML = '<p>이번 주는 추천 기록이 부족해 빙고판을 만들 수 없어요. 다음 주에 다시 도전해 주세요.</p>'
      return
    }
    const { lines, lit, xp, near } = bingoScore(board, checks)
    const goal = { all: '해 본 것만', outing: '가 본 곳을', movie: '본 영화를', game: '해 본 게임을' }[topic]
    root.innerHTML = `<div class="stack pz-bingo">
      <div class="pz-tabs">${tabs.map((t, i) => action(topics[t] || '통합',
        `data-play="topic" data-i="${i}" aria-pressed="${t === topic}"`, t === topic ? 'primary' : 'secondary')).join('')}</div>
      <div class="pz-bingo-goal"><h2>${goal} 눌러 보세요</h2><p>가로, 세로, 대각선 중 한 줄을 채우면 빙고!</p></div>
      ${lead(checks.length + '칸 · 경험 점수 ' + xp + '점', lines + '줄 빙고')}
      <div class="pz-board">${board.map((s, i) => `<button class="${lit.includes(i) ? 'is-lit' : near.includes(i) ? 'pz-near' : ''}" data-play="mark" data-i="${i}"
          aria-label="${h(s.name)}${i === 12 ? ', AI가 ' + s.d + '번 중 ' + s.n + '번 추천' : ''}${near.includes(i) ? ', 한 칸 더 채우면 빙고' : ''}" aria-pressed="${checks.includes(i)}" title="${h(s.name)}">
          <span>${h(cleanName(s.name) || s.name)}</span>${i === 12 ? '<em>' + count(s) + '</em>' : ''}</button>`).join('')}</div>
      <div id="pz-detail" class="tiny center" aria-live="polite">칸을 길게 누르면 이름 전체와 AI 추천 횟수가 보여요.</div>
      ${near.length ? '<p class="tiny center gold">한 칸만 더 채우면 빙고! 점선으로 표시된 칸을 확인해 보세요.</p>' : ''}
      ${action(checks.length ? '내 빙고 결과 보기' : '한 칸 이상 골라 주세요', 'data-play="stamp" ' + (checks.length ? '' : 'disabled'))}
      <details class="pz-archive"><summary>경험 점수와 보상은 어떻게 계산하나요?</summary>
        <p>AI가 드물게 추천한 걸 고를수록 경험 점수가 높아요. 보상은 기본 70 NC에 빙고 한 줄당 20 NC씩 더해 최대 200 NC예요. 이번 주에 같은 주제로 다시 도전하면 이전 기록보다 더 채운 줄만큼만 받아요.</p>
      </details></div>`
    detail = root.querySelector('#pz-detail')
  }
  render()
  let held = null, timer, startX, startY
  const cancel = () => clearTimeout(timer)
  root.addEventListener('focusin', (e) => {
    const tile = e.target.closest('[data-play="mark"]')
    if (tile && !tile.disabled) inspect(Number(tile.dataset.i))
  })
  root.addEventListener('pointerdown', (event) => {
    const b = event.target.closest('[data-play="mark"]')
    held = null
    if (!b || b.disabled) return
    cancel()
    startX = event.clientX
    startY = event.clientY
    timer = setTimeout(() => {
      held = Number(b.dataset.i)
      inspect(held)
    }, 500)
  })
  root.addEventListener('pointermove', (event) => {
    if (Math.hypot(event.clientX - startX, event.clientY - startY) > 8) cancel()
  })
  for (const name of ['pointerup', 'pointercancel', 'pointerleave']) {
    root.addEventListener(name, cancel)
  }
  root.addEventListener('contextmenu', (e) => {
    if (e.target.closest('[data-play="mark"]')) e.preventDefault()
  })
  onPlay(ctx, async (play, i) => {
    if (play === 'topic') {
      topic = tabs[i]
      render()
      return
    }
    if (play === 'mark') {
      if (held === i) {
        held = null
        return
      }
      if (checks.includes(i)) checks.splice(checks.indexOf(i), 1)
      else checks.push(i)
      render()
      inspect(i)
      root.querySelector(`[data-play="mark"][data-i="${i}"]`).focus({ preventScroll: true })
      return
    }
    const res = await ctx.act('stamp', { topic, checks })
    const subtitle = `${topics[topic] || '통합'} · ${res.lines}줄 빙고 · 경험 점수 ${res.xp}점`
    const rare = board[res.rarest]
    const next = board[res.suggestion]
    const extra = next && res.near.includes(res.suggestion) ? '이 한 칸이면 빙고!' : '다음 주말엔 이건 어때요?'
    root.querySelectorAll('button').forEach((b) => { b.disabled = true })
    const grid = root.querySelector('.pz-board')
    root.innerHTML = `<div class="stack pz-bingo">${receipt('경험 인증서', res.title, subtitle,
      `<div class="pz-isolation"><small>내가 고른 칸 중 AI가 가장 드물게 추천한 답</small>
        <b>${h(rare.name)}　${count(rare)}회</b>${h(label(data, rare))}　${sourceLinks(rare)}</div>`)}
      ${grid.outerHTML}
      ${next ? `<div class="pz-next"><small class="bright">${extra}</small>
        <div class="between"><h3>${h(next.name)}</h3>${actionLink({ key: next.topic }, next)}</div>
        <div class="tiny muted">${h(label(data, next))} · ${count(next)}회　${sourceLinks(next)}</div></div>` : ''}
      ${proof(data, checks.map((n) => board[n]), '내가 고른 칸의 추천 기록')}</div>`
    scrollToBoard(root)
    ctx.finish({ title: res.title, subtitle, text: `${gameName(ctx)}! ${subtitle} · 내가 고른 것 중 AI가 가장 드물게 추천한 건 ${rare.name} (${count(rare)}회).`, draw: drawBingo(board, checks) })
  })
}

export function mount(ctx) {
  return { universe, fingerprint, bingo }[ctx.game](ctx)
}
