import { actionLink } from '../ui.js'
import { action, h, sourceLinks } from './common.js'
import { cleanName, randomFor, searchCards, shortAI, shuffle, solo, topics } from './data.js'
import { bingoBoard, bingoScore, bingoTopics, chance, universes } from './puzzles.js'
import { count, evidenceRow, label, lead, onPlay, proof, receipt, scrollToBoard, waitMotion } from './puzzle-ui.js'

const letters = ['α', 'β', 'γ', 'δ', 'ε', 'ζ']
const periods = { outing: '오전', movie: '오후', game: '밤', trip: '다음 휴가' }

function universe(ctx) {
  const { root, data } = ctx
  const courses = universes(data)
  if (!courses.length) throw new Error('이번 주에 AI별 코스를 만들 수 없어요.')
  const rows = (u) => u.stops.map((s) => `<span class="${s.topic === 'trip' ? 'pz-vacation' : ''}"><small>${periods[s.topic]}</small>
    <strong>${h(s.name)}</strong></span>`).join('')
  root.innerHTML = `<div class="stack">
    ${lead('AI 이름은 잠시 비밀', '토요일 코스 하나 선택')}
    <p class="tiny muted">다른 AI는 고르지 않은 답부터 모았어요. 여섯 우주 중 내 취향과 가장 잘 맞는 조합을 찾아보세요.</p>
    <div class="pz-worlds">${courses.map((u, i) => `<button type="button" class="choice pz-world" data-play="depart" data-i="${i}">
      <b>우주 ${letters[i] || i + 1}</b>${rows(u)}<em>이 우주로 떠나기 ↗</em></button>`).join('')}</div></div>`
  onPlay(ctx, async (_, index, button) => {
    button.classList.add('pz-launch')
    button.querySelector('em').textContent = '우주 이동 중…'
    let result
    try {
      ;[result] = await Promise.all([ctx.act('choose', { index }), waitMotion(970)])
    } finally {
      button.classList.remove('pz-launch')
      button.querySelector('em').textContent = '이 우주로 떠나기 ↗'
    }
    const chosen = courses[result.index]
    const title = shortAI(chosen.model) + '의 평행우주'
    const subtitle = '우주 ' + (letters[index] || index + 1) + ' · 이 AI만 고른 횟수 ' + chosen.exclusive + '회'
    const aiVote = (s) => s.by.find(([name]) => name === chosen.model)
    const mentions = (s) => aiVote(s)[1] + '/' + aiVote(s)[2]
    const [favorite] = chosen.stops.slice().sort((a, b) => a.by.length - b.by.length || aiVote(b)[1] - aiVote(a)[1])
    const model = shortAI(chosen.model)
    root.innerHTML = `<div class="stack">
      ${receipt('토요일 탑승권　' + (letters[index] || index + 1), title, chosen.model,
        `<div class="pz-isolation"><small>대표 답 · ${h(label(data, favorite))}</small>
          <b>${h(favorite.name)}　${aiVote(favorite)[2]}주 중 ${aiVote(favorite)[1]}주</b>
          <p>네 질문에서 이 AI만 해당 답을 고른 횟수는 총 ${chosen.exclusive}회예요.</p></div>
        <ul>${chosen.stops.map((s) => `<li class="pz-proof"><div>
          <strong>${periods[s.topic]}　${h(s.name)}</strong>
          <small>${h(model)} ${mentions(s)}회 · ${solo(s) ? '단독 추천' : '다른 AI도 ' + (s.n - aiVote(s)[1]) + '회 추천'}</small>
          <small>${h(label(data, s))} · 전체 ${count(s)}회</small></div>
          <div>${sourceLinks(s)}</div></li>`).join('')}</ul>`)}
      <details class="pz-archive"><summary>대표 답은 어떻게 골랐나요?</summary>
        <p class="tiny">각 주제에서 이 AI만 추천한 답 중 가장 자주 나온 답을 골랐어요.
          단독 추천이 없는 주제는 함께 추천한 AI가 가장 적은 답을 썼어요.</p>
        <p class="tiny">다른 AI들은 같은 질문에 총 ${chosen.possible}번 답하면서 이 코스를 ${chosen.others}번 언급했어요.
          언급하지 않은 비율인 고립률은 ${chosen.isolation}%예요. 단독 답을 우선 뽑아서 100%도 자주 나와요.</p></details>
      <details class="pz-archive">
        <summary>나머지 우주의 정체</summary>
        <div class="pz-worlds">${courses.map((u, i) => i === index ? '' : `<article class="panel pz-world">
          <b>${letters[i] || i + 1} · ${h(shortAI(u.model))}</b>${rows(u)}
          <em>단독 추천 ${u.exclusive}회</em></article>`).join('')}</div>
      </details></div>`
    scrollToBoard(root)
    ctx.finish({
      title, subtitle, lines: chosen.stops.map((s) => periods[s.topic] + '　' + s.name + '　' + mentions(s) + '회'),
      text: `내가 고른 토요일은 ${title}! 대표 답은 ${favorite.name}, 네 코스에서 이 AI만 고른 횟수는 ${chosen.exclusive}회. 너의 토요일은?`,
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
  const svg = `<svg class="pz-print" viewBox="0 0 160 160" role="img" aria-label="선택한 세 카드의 고유 지문">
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
      <small>${topics[c.topic]} <span>${chosen(c) ? '✓' : '＋'}</span></small><b>${h(c.name)}</b></button>`).join('') ||
      '<p class="muted">이번 주 목록에서 찾지 못했어요. 짧은 이름이나 초성으로 찾아보세요.</p>'
  }
  function render() {
    slots.innerHTML = [0, 1, 2].map((i) => selected[i]
      ? `<button type="button" class="choice selected" data-play="remove" data-i="${i}" aria-label="${h(selected[i].name)} 빼기">
          <small>${topics[selected[i].topic]}　×</small><b>${h(selected[i].name)}</b></button>`
      : `<div><span>0${i + 1}</span>빈칸</div>`).join('')
    submit.disabled = selected.length !== 3
    submit.textContent = submit.disabled ? `${selected.length}/3　카드 ${3 - selected.length}장 더 고르기` :
      table?.invited ? '내 세 장 확정하고 친구와 비교' : table ? '내 세 장으로 초대장 만들기' : '세 장의 취향 지문 각인하기'
    search()
  }
  async function open(together) {
    const previous = table
    table = together ? await ctx.act('table', { invite }) : null
    if (previous && table && previous.day !== table.day) today.length = 0
    if (table && today.some((s) => !table.deck.includes(s.id))) today.length = 0
    selected = table ? today : free
    const intro = table ? (table.invited ? '친구의 초대가 도착했어요. 같은 12장 중 세 장을 고르면 친구의 선택이 열려요.' :
      invite ? '이 초대는 끝났어요. 오늘의 12장으로 새 초대장을 만들어 보세요.' :
        '친구와 똑같은 12장 중 세 장을 골라요. 한 장만 겹쳐도 공통점을 발견할 수 있어요.') :
      invited ? '친구와 같은 세 장을 고를 수 있을까요? 순서는 상관없어요.' : ''
    root.innerHTML = `<div class="stack">
      <div class="pz-tabs">
        ${action('전체에서 검색', 'data-play="free" aria-pressed="' + !table + '"', table ? 'secondary' : 'primary')}
        ${action('친구와 오늘의 12장', 'data-play="today" aria-pressed="' + !!table + '"', table ? 'primary' : 'secondary')}
      </div>
      ${intro ? `<p class="tiny center">${h(intro)}</p>` : ''}
      <div id="pz-slots" class="pz-slots ${table ? 'pz-short' : ''}" aria-live="polite"></div>
      ${action('세 장을 고르면 지문이 열려요', 'data-play="imprint" disabled')}
      <label ${table ? 'hidden' : ''}>이름이나 초성으로 검색
        <input id="pz-query" type="search" maxlength="70" placeholder="예) 성수동, ㅅㅅㄷ, GRIS" autocomplete="off">
      </label>
      <div id="pz-search" class="pz-cards ${table ? 'pz-twelve' : ''}"></div>
      ${table ? '<p class="tiny muted">공유한 링크에서 세 장을 제출한 사람만 내 선택을 볼 수 있어요. 한국 시간 자정까지 유효하며 오늘의 12장 보상은 하루 첫 새 조합에 지급돼요.</p>' : ''}
    </div>`
    query = root.querySelector('#pz-query')
    submit = root.querySelector('[data-play="imprint"]')
    slots = root.querySelector('#pz-slots')
    results = root.querySelector('#pz-search')
    query.addEventListener('input', search)
    render()
  }
  await open(!!invite)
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
      if (table && error.status === 409 && error.message.includes('초대')) await open(true)
      throw error
    })
    const cards = selected.map((c) => c.low)
    const friend = res.friend?.map((id) => data.byId.get(id))
    const same = friend?.filter((s) => selected.includes(s)) || []
    const sharedTopics = friend && [...new Set(friend.map((s) => s.topic))].filter((t) => selected.some((s) => s.topic === t))
    const comparison = same.length ? '함께 고른 카드　' + same.map((s) => s.name).join(' · ') :
      sharedTopics?.length ? '선택은 달라도 둘 다 ' + sharedTopics.map((t) => topics[t]).join('·') + ' 카드를 골랐어요.' :
        '서로 다른 여섯 장! 친구가 고른 카드 중 하나를 함께 즐겨 보세요.'
    const art = fingerprintArt(res.hash)
    const title = '취향 지문 #' + res.hash.slice(0, 10).toUpperCase()
    const url = new URL(location.pathname, location.origin)
    if (table) url.searchParams.set('duo', res.invite)
    else url.searchParams.set('print', res.hash.slice(0, 20))
    const subtitle = table ? '오늘의 12장 · ' + table.day :
      invited ? (res.hash.startsWith(hash) ? '친구와 세 장 모두 일치!' : '친구와는 다른 지문이에요.') : '세 장의 조합을 각인했어요.'
    root.innerHTML = `<div class="stack">
      ${friend ? `<article class="panel stack pz-friend">
        <h2>친구와 ${same.length}장 일치!</h2><p class="bright">${h(comparison)}</p>
        <div class="grid2">${[selected, friend].map((list, n) => `<div><b>${n ? '친구의 선택' : '내 선택'}</b>
          ${list.map((s) => `<p class="${same.includes(s) ? 'bright' : ''}">${same.includes(s) ? '✓ ' : ''}${h(s.name)}</p>`).join('')}</div>`).join('')}</div>
        ${proof(data, friend.map((c) => c.low), '친구가 고른 카드의 출처')}
      </article>` : ''}
      ${receipt('지문 대조 결과', title, subtitle, `<div class="pz-print-result">${art.svg}
        <div><b id="pz-total" aria-live="polite"></b>
          <p>세 장이 같은 패스를 한 번씩만 세요.</p>
          ${res.fresh ? '' : '<small>이전에 각인한 조합이에요.</small>'}</div></div>
        <ul>${cards.map((s) => evidenceRow(data, s)).join('')}</ul>`)}
      ${table ? '<p class="tiny center">공유한 링크에서 세 장을 제출하면 내 선택이 보여요. 한국 시간 자정에 링크가 만료돼요.</p>' : ''}
      <details class="pz-archive"><summary>세 장의 AI 언급률을 곱해 보면?</summary>
        <p class="tiny">각 후보의 언급률이 가장 낮은 질문을 골랐어요. 세 추천이 서로 독립이라고 가정한 계산 예시예요.
          <b>${cards.map(count).join(' × ')} ≈ ${h(chance(res.probability))}</b><br>
          이 값으로 다음 추천이나 사람들의 선택 확률을 알 수는 없어요.</p>
      </details>
    </div>`
    scrollToBoard(root)
    const total = root.querySelector('#pz-total')
    let countNow = res.count
    const refresh = () => {
      const countText = countNow === 1 ? '이 조합은 내 패스가 처음이에요' : `내 패스 포함 같은 조합 ${countNow.toLocaleString('ko-KR')}개 패스`
      total.textContent = countText
      ctx.finish(table ? {
        title: '친구와 오늘의 12장', subtitle, url: url.href, shareLabel: '친구와 비교하기',
        lines: ['같은 12장, 서로의 선택은?', '세 장을 고르면 내 선택이 열려요.', '오늘 밤 12시까지 · 한국 시간'],
        text: `${table.day} 오늘의 12장. 세 장만 골라봐! 나랑 몇 장이나 같을까? 오늘 자정까지.`,
      } : {
        title, subtitle: countText, url: url.href,
        text: `${title} · ${countText}. 나랑 같은 세 장을 고를 공범을 찾습니다!`,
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
    detail.innerHTML = `<b>${h(s.name)}</b> · ${h(label(data, s))} · ${count(s)}　${sourceLinks(s)}`
  }
  function render() {
    checks = marks.get(topic)
    board = bingoBoard(data, topic)
    if (!board.length) {
      root.innerHTML = '<p class="panel">빙고를 만들 후보가 부족해요. 다음 측정 주에 다시 도전해 주세요.</p>'
      return
    }
    const { lines, lit, xp, near } = bingoScore(board, checks)
    root.innerHTML = `<div class="stack pz-bingo">
      <div class="pz-tabs">${tabs.map((t, i) => action(topics[t] || '통합',
        `data-play="topic" data-i="${i}" aria-pressed="${t === topic}"`, t === topic ? 'primary' : 'secondary')).join('')}</div>
      <p class="muted tiny center">해 본 칸을 눌러요. 길게 누르면 이름과 출처만 보여요.</p>
      <div class="pz-board">${board.map((s, i) => `<button class="${lit.includes(i) ? 'is-lit' : near.includes(i) ? 'pz-near' : ''}" data-play="mark" data-i="${i}"
          aria-label="${h(s.name)}${i === 12 ? ', 심해 보스' : ''}${near.includes(i) ? ', 한 칸 더 채우면 빙고' : ''}" aria-pressed="${checks.includes(i)}" title="${h(s.name)}">
          <span>${h(cleanName(s.name) || s.name)}</span>${i === 12 ? '<em>' + count(s) + '</em>' : ''}</button>`).join('')}</div>
      <div id="pz-detail" class="tiny center" aria-live="polite">가운데는 ${count(board[12])}회 언급된 심해 칸이에요.</div>
      ${near.length ? '<p class="tiny center gold">한 칸만 더 채우면 빙고! 점선 칸도 경험해 보셨나요?</p>' : ''}
      ${lead(checks.length + '칸 · ' + lines + '줄 빙고', '희귀 경험 ' + xp + ' XP')}
      ${action('경험 빙고 인증하기', 'data-play="stamp" ' + (checks.length ? '' : 'disabled'))}
      <p class="muted tiny center">기본 70 NC + 한 줄당 20 NC, 최대 200 NC. 이번 주 같은 주제는 늘어난 줄만큼 추가 지급해요.</p></div>`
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
    const subtitle = `${topics[topic] || '통합'} · ${res.lines}줄 빙고 · ${res.xp} XP`
    const rare = board[res.rarest]
    const next = board[res.suggestion]
    const extra = next && res.near.includes(res.suggestion) ? '한 칸 남은 빙고, 다음 주말엔?' : '아직 경험하지 못했다면 다음 주말엔?'
    root.querySelectorAll('button').forEach((b) => { b.disabled = true })
    const grid = root.querySelector('.pz-board')
    root.innerHTML = `<div class="stack pz-bingo">${receipt('경험 인증서', res.title, subtitle,
      `<div class="pz-isolation"><small>내 경험 중 AI 언급률이 가장 낮은 한 장</small>
        <b>${h(rare.name)}　${count(rare)}회</b>${h(label(data, rare))}　${sourceLinks(rare)}</div>`)}
      ${grid.outerHTML}
      ${next ? `<div class="panel stack"><small class="bright">${extra}</small>
        <div class="between"><h3>${h(next.name)}</h3>${actionLink({ key: next.topic }, next)}</div>
        <div class="tiny muted">${h(label(data, next))} · ${count(next)}회　${sourceLinks(next)}</div></div>` : ''}
      ${proof(data, checks.map((n) => board[n]), '내가 찍은 칸')}</div>`
    scrollToBoard(root)
    ctx.finish({ title: res.title, subtitle, text: `내 인생 경험 빙고! ${subtitle} · 가장 드문 내 경험은 ${rare.name} ${count(rare)}회.`, draw: drawBingo(board, checks) })
  })
}

export function mount(ctx) {
  return { universe, fingerprint, bingo }[ctx.game](ctx)
}
