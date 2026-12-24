import { actionLink, ext, source } from '../ui.js'
import { action, h, sourceLinks, sprite } from './common.js'
import { ratio, shortNumber, sum, topics } from './data.js'
import { alchemyDeals, alchemyPool, bridgeDeals, chance, difference, multipliers, probability, stops } from './puzzles.js'
import { count, label, lead, onPlay, proof, receipt, scrollToBoard, waitMotion } from './puzzle-ui.js'

async function mines(ctx) {
  const { root, data } = ctx
  let state
  function lobby() {
    const disabled = ctx.pass.nc < 20
    root.innerHTML = `<div class="stack">
      <div class="panel center stack">
        <div>${sprite('mines', 74)}</div>
        <h2>9칸 중 지뢰는 3개</h2>
        <p>추천이 적은 대피소를 찾을 때마다 배수가 올라가요.<br>지뢰를 밟기 전, 언제든 멈춰서 NC를 챙겨요.</p>
        ${ladder(0)}
      </div>
      ${action(disabled ? '입장에 20 NC가 필요해요' : '20 NC로 도전', 'data-play="paid"' + (disabled ? ' disabled' : ''))}
      ${action('무료 연습 · 이름 보고 추리', 'data-play="practice"', 'secondary')}
      <p class="tiny muted center">실전에서는 이름이 가려지고 지뢰를 밟으면 입장료를 잃어요. 연습은 NC 변동이 없어요.</p></div>`
  }
  function ladder(n) {
    return `<div class="pz-ladder">${multipliers.slice(1).map((m, i) =>
      `<span class="${i + 1 === n ? 'active' : i < n ? 'past' : ''}">×${m}</span>`).join('')}</div>`
  }
  function render() {
    const { q, tiles, practice, names, done, hit, payout, multiplier, opened, loose } = state
    const level = opened.length - Number(hit)
    const net = payout - 20
    const delta = (net > 0 ? '+' : '−') + Math.abs(net) + ' NC'
    const amount = practice ? '연습 · ×' + multiplier : done ? '순증감 ' + delta :
      level ? '지금 멈추면 ' + delta : '입장료 20 NC'
    const title = hit ? '클론 지뢰 폭발!' : level === 6 ? '완벽한 탈출!' : level + '칸 탈출 성공'
    const question = data.bySlug.get(q)
    const rows = tiles.filter(Boolean)
    const visible = opened.length ? tiles[opened.at(-1)] : null
    const log = [0, 1, 2].map((row) => [0, 1, 2].map((col) => {
      const i = row * 3 + col
      return opened.includes(i) ? (tiles[i].mine ? '💣' : '🟩') : '⬜'
    }).join('')).join(' / ')
    root.innerHTML = `<div class="stack pz-mines">
      ${lead((practice ? '무료 연습' : '실전') + ' · ' + question.label, amount)}
      ${practice && !done ? `<div class="pz-mission"><b>${h(question.text)}</b>
        <p>이름을 보고 덜 나왔을 것 같은 답을 골라요. 자주 추천된 세 장이 지뢰예요.</p></div>` : ''}
      ${ladder(level)}
      ${done ? `<h2 class="center ${hit ? 'pz-urgent' : 'bright'}">${title}</h2>` :
        `<p class="tiny muted center">대피소 ${6 - level}칸 · 지뢰 3칸 · 다음 성공 ×${multipliers[level + 1]}</p>`}
      ${done && !practice ? `<p class="center tiny">입장료 −20 NC · 원금 포함 지급 ${payout} NC · 순증감 ${delta}</p>` : ''}
      <div class="pz-mine-grid">${tiles.map((s, i) => `<button type="button" class="choice pz-tile
          ${s ? s.mine ? 'pz-mine' : 'pz-safe' : ''} ${done && !opened.includes(i) ? 'pz-unseen' : ''}"
          data-play="open" data-i="${i}" ${s ? 'disabled' : 'aria-label="' + (i + 1) + '번 ' + (practice ? h(names[i]) : '칸') + ' 열기"'}>
          ${s ? `<small>${s.mine ? '지뢰' : '대피소'}</small><strong>${h(s.name)}</strong><em>${count(s)}</em>` :
            practice ? `<small>${shortNumber(i + 1)}</small><strong>${h(names[i])}</strong>` : `<b>${shortNumber(i + 1)}</b>`}
        </button>`).join('')}</div>
      ${!done ? action(level ? (practice ? '연습 종료 · ×' + multiplier : '멈추고 ' + payout + ' NC 받기 · 순증감 ' + delta) : '먼저 한 칸을 열어 주세요',
        'data-play="cashout"' + (level ? '' : ' disabled')) : ''}
      ${visible ? `<p class="tiny center">${h(visible.name)} · ${visible.by.length}개 AI · ${count(visible)}회　${sourceLinks(visible)}</p>` : ''}
      <p class="tiny muted center">${loose ? 'AI 4곳 이상 추천은 지뢰, 5표 이하의 나머지는 대피소예요.' :
        'AI 5곳 이상 또는 14표 이상은 지뢰, 4표 이하는 대피소예요.'}</p>
      ${done ? proof(data, rows, '아홉 칸 공개') : ''}</div>`
    if (done) {
      ctx.finish({ title, subtitle: amount, lines: log.split(' / '), text: `클론 지뢰밭 ${log} · ${title} ${amount}` })
    }
  }
  onPlay(ctx, async (play, index, button) => {
    if (play === 'paid' || play === 'practice') {
      state = await ctx.act('start', { practice: play === 'practice' })
    } else {
      button.classList.add('pz-flip')
      try {
        ;[state] = await Promise.all([
          ctx.act(play, { ticket: state.ticket, index, step: state.opened.length }), waitMotion(200),
        ])
      } finally {
        button.classList.remove('pz-flip')
      }
    }
    render()
  })
  state = await ctx.act('status')
  if (state.ticket) render()
  else lobby()
}

async function bridge(ctx) {
  const { data, root } = ctx
  const { ticket } = await ctx.act('start')
  const deck = bridgeDeals(data, ticket)
  const answers = []
  let hinted = false
  const name = (q) => data.bySlug.get(q).label
  const route = (s) => `${s.start.name} — ${name(s.a)} → ${s.answer.name} — ${name(s.b)} → ${s.end.name}`
  const evidence = (s) => [
    data.signal(s.start.id, s.a), data.signal(s.answer.id, s.a),
    data.signal(s.answer.id, s.b), data.signal(s.end.id, s.b),
  ]
  function render(reveal = false) {
    const i = answers.length - Number(reveal)
    const s = deck[i]
    const row = answers[i]
    const selected = row?.id
    const hit = s.answer.id === selected
    const points = answers.filter((a, j) => deck[j].answer.id === a.id).length * 100 - answers.filter((a) => a.hint).length * 10
    const wrong = selected && !hit && data.byId.get(selected)
    const side = wrong && data.signal(selected, s.a) ? s.a : s.b
    root.innerHTML = `<div class="stack pz-bridge">
      ${lead('징검다리 ' + (i + 1) + ' / 5', '현재 ' + Math.max(0, points - Number(!reveal && hinted) * 10) + '점')}
      <div class="pz-link ${reveal ? 'is-connected' : ''}">
        <b>${h(s.start.name)}</b><i></i><strong>${reveal ? h(s.answer.name) : '?'}</strong><i></i><b>${h(s.end.name)}</b>
      </div>
      ${reveal ? `<div class="panel stack">
          <h3 class="${hit ? 'bright' : 'gold'}">${hit ? '두 질문이 연결됐어요!' : '이렇게 이어져요.'}</h3>
          ${wrong ? `<p class="tiny">내가 고른 ‘${h(wrong.name)}’은 두 질문 중
            ‘${h(name(side))}’에만 나왔어요. ${sourceLinks(data.signal(selected, side))}</p>` : ''}
          <p>${h(s.start.name)} ＋ ${h(s.answer.name)} → <b>${h(name(s.a))}</b></p>
          <p>${h(s.answer.name)} ＋ ${h(s.end.name)} → <b>${h(name(s.b))}</b></p>
          ${action(i === deck.length - 1 ? '결과 보기' : '다음 다리 건너기 →', 'data-play="next"')}
        </div>${proof(data, evidence(s), '연결 근거')}` :
        `<p class="center">양쪽과 각각 같은 질문에 등장한 후보는?</p>
        ${!i || hinted ? `<div class="panel tiny center">${i ? '두 단서' : '첫 문제 무료 단서'}　<b class="bright">${h(name(s.a))}</b> ＋ <b class="gold">${h(name(s.b))}</b></div>` :
          action('질문 힌트 보기 · −10점', 'data-play="hint"', 'secondary')}`}
      <div class="pz-planks">${s.options.map((c, j) => `<button type="button" data-play="connect" data-i="${j}"
        class="choice ${reveal && c === s.answer ? 'selected' : c.id === selected ? 'pz-wrong' : ''}" ${reveal ? 'disabled' : ''}>
        <small>${shortNumber(j + 1)}</small>${h(c.name)}</button>`).join('')}</div></div>`
  }
  onPlay(ctx, async (play, i) => {
    if (play === 'hint') {
      hinted = true
      return render()
    }
    if (play === 'connect') {
      answers.push({ id: deck[answers.length].options[i].id, hint: hinted })
      render(true)
      scrollToBoard(root)
      return
    }
    if (answers.length < deck.length) {
      hinted = false
      return render()
    }
    const { hits, points } = await ctx.act('finish', { ticket, answers })
    const title = hits + '개 연결 · ' + points + '점'
    const lines = deck.map(route)
    root.innerHTML = `<div class="stack">
      ${receipt('취향의 징검다리', title, `추가 힌트 ${answers.filter((a) => a.hint).length}회`,
        `<ol>${lines.map((s) => `<li class="pz-proof">${h(s)}</li>`).join('')}</ol>`)}
      ${proof(data, deck.flatMap(evidence), '다리별 연결 근거')}</div>`
    scrollToBoard(root)
    ctx.finish({ title, subtitle: '취향의 징검다리', lines,
      text: `취향의 징검다리 ${title}! ${lines[deck.findIndex((s, i) => s.answer.id === answers[i].id)] || lines[0]}` })
  })
  render()
}

async function alchemy(ctx) {
  const { data, root } = ctx
  const { ticket } = await ctx.act('start')
  const deck = alchemyDeals(data, ticket)
  const answers = []
  const name = (q) => data.bySlug.get(q).label
  const examples = alchemyPool(data).filter((s) => !deck.some((r) => r.target.id === s.target.id))
  const example = examples.find((s) => name(s.a) === '한국 영화 명작' && name(s.b) === '천만 관객 한국 영화') ||
    examples.find((s) => s.target.topic === 'movie') || examples[0]
  const links = (target, pair) => `<span class="source-links">
    <a href="${source('q', pair.a)}" ${ext}>더한 질문</a>
    <a href="${source('q', pair.b)}" ${ext}>뺀 질문</a>
    <a href="${source('e', target.slug)}" ${ext}>후보 원문</a></span>`
  let a, b
  function render(sealed = false) {
    const i = answers.length - Number(sealed)
    const row = deck[i]
    const { target } = row
    const mix = a && b ? difference(data, a, b, target.id) : null
    const ok = mix && mix.rank > 0 && mix.rank <= 3
    const rankText = !mix ? '' : !mix.before ? '첫 질문에 목표가 없어요.' : !mix.rank
      ? '목표까지 같이 빠졌어요.' : `${mix.before}위 → ${mix.rank}위${ok ? mix.rank === 1 ? '　황금 연성!' : '　연성 성공!' : ''}`
    root.innerHTML = `<div class="stack pz-alchemy">
      ${lead('연성 ' + (i + 1) + ' / 5', topics[target.topic])}
      <div class="panel center">
        <small class="gold">목표를 TOP 3에 올려요</small><h2>${h(target.name)}</h2>
        <p class="tiny muted">첫 질문에서 두 번째 질문에 나온 후보를 전부 빼요.</p>
        ${!i && example && !sealed ? `<div class="pz-demo tiny">
          <b>예시　${h(name(example.a))} − ${h(name(example.b))}</b><br>
          ${h(example.target.name)}　${example.before}위 → ${example.rank}위</div>` : ''}
      </div>
      <div class="pz-flasks">
        ${[a, b].map((q, j) => `<button class="choice ${q ? 'selected' : ''}" type="button" data-play="remove" data-i="${j}"
          ${sealed || !q ? 'disabled' : ''}>
          <small>${j ? '−　뺄 질문' : '+　더할 질문'}</small><b>${q ? h(name(q)) + ' ×' : '질문 선택'}</b>
        </button>`).join('')}
      </div>
      ${sealed ? '' : `<div class="pz-reagents">${row.options.map((q, j) => `<button class="choice"
        type="button" data-play="place" data-i="${j}" aria-pressed="${a === q || b === q}">
        ${q === a ? '＋ ' : q === b ? '− ' : ''}${h(name(q))}</button>`).join('')}</div>`}
      ${mix ? `<div class="panel stack pz-mixture" aria-live="polite">
          ${lead('공통 후보 ' + mix.removed + '개 제거', rankText)}
          ${mix.top.map((s, j) => `<div class="between tiny ${s.id === target.id ? 'bright' : ''}">
            <b>${j + 1}위　${h(s.name)}</b> ${count(s)}회</div>`).join('')}
          ${sealed ? ok ? links(target, { a, b }) :
            `<p class="tiny">성공 조합　${h(name(row.a))} − ${h(name(row.b))} = ${h(target.name)} ${row.rank}위　${links(target, row)}</p>` : ''}
        </div>` : ''}
      ${sealed ? action(i === 4 ? '연성 결과 보기' : '다음 연성 →', 'data-play="next"') :
        action(ok ? '이 조합으로 연성 확정' : mix ? '이 문제 넘기기' : '질문 두 장을 골라요',
          'data-play="seal"' + (mix ? '' : ' disabled'), ok ? 'primary' : 'secondary')}
      ${!sealed && (a || b) ? action('두 칸 비우기', 'data-play="reset"', 'ghost') : ''}
      <p class="tiny muted center">게임 순위는 AI 언급이 많은 순이에요. 동률은 후보 ID 순으로 정해요.</p>
    </div>`
  }
  onPlay(ctx, async (play, i) => {
    if (play === 'seal') {
      answers.push({ a, b })
      render(true)
      scrollToBoard(root)
      return
    }
    if (play === 'next' && answers.length === 5) {
      const { hits } = await ctx.act('finish', { ticket, answers })
      const title = `${hits}/5회 연성 성공`
      const recipes = deck.map((s, j) => {
        const choice = answers[j]
        const mix = difference(data, choice.a, choice.b, s.target.id)
        return mix.rank && mix.rank <= 3 ? { ...choice, rank: mix.rank, target: s.target } : { ...s, example: true }
      })
      const lines = recipes.map((r) =>
        `${r.example ? '예시　' : ''}${name(r.a)} − ${name(r.b)} = ${r.target.name} ${r.rank}위`)
      root.innerHTML = `<div class="stack">
        ${receipt('TOP 3 연성 레시피', title, '확정한 조합과 놓친 문제의 성공 예시',
          `<ol>${recipes.map((r, i) => `<li class="pz-proof">${h(lines[i])}${links(r.target, r)}</li>`).join('')}</ol>`)}</div>`
      scrollToBoard(root)
      ctx.finish({ title, subtitle: '차집합 연금술', lines, text: `차집합 연금술 ${title}! ${lines[0]}` })
      return
    }
    if (play === 'place') {
      const next = deck[answers.length].options[i]
      if (a === next) a = null
      else if (b === next) b = null
      else if (!a) a = next
      else b = next
    } else if (play === 'remove') {
      if (i === 0) a = null
      else b = null
    } else {
      a = b = null
    }
    render()
  })
  render()
}

async function roulette(ctx) {
  const { root, data } = ctx
  let state, lock = -1
  const time = ['낮', '저녁', '심야']
  function cardInfo() {
    const rows = state.stops
    const title = '1/24 랜덤 데이'
    const subtitle = state.day + ' · 티켓 ' + state.ticket.slice(0, 6).toUpperCase()
    const lines = rows.map((s, i) => `${time[i]}　${s.name}　${count(s)}`)
    return { title, subtitle, lines, shareLabel: '세 코스 공유', text: `오늘의 세 코스! ${rows.map((s, i) => time[i] + ' ' + s.name + ' (' + count(s) + ')').join(' → ')}` }
  }
  function render() {
    const rows = state.stops
    const cost = !rows ? 0 : lock < 0 ? 10 : 15
    const disabled = ctx.pass.nc < cost
    const card = rows ? cardInfo() : null
    root.innerHTML = `<div class="stack">
      ${lead(card ? card.subtitle : '오늘의 첫 회는 무료', rows ? (state.claimed ? '오늘 보상 완료' : '선택 중') : '3코스')}
      ${rows ? '<p class="muted tiny center">다시 돌리기 10 NC · 한 칸을 눌러 고정하고 돌리면 15 NC</p>' : ''}
      <div class="pz-machine"><div class="pz-bulbs" aria-hidden="true"></div>
        <div class="pz-reels">
          ${stops.map((topic, i) => `<button type="button" class="pz-reel" data-play="lock" data-i="${i}"
            ${rows ? '' : 'disabled'} aria-pressed="${lock === i}">
            <small>${time[i]} · ${topics[topic]}</small>
            <strong>${rows ? h(rows[i].name) : '?'}</strong>
            <b>${rows ? count(rows[i]) : '···'}</b>
            ${rows ? `<em>${lock === i ? '고정 해제' : '고정'}</em>` : ''}
          </button>`).join('')}</div>
        <div class="pz-bulbs" aria-hidden="true"></div>
      </div>
      ${action(disabled ? cost + ' NC가 필요해요' : !rows ? '무료로 레버 당기기' :
        (lock < 0 ? '세 코스 다시 돌리기' : time[lock] + ' 고정하고 다시 돌리기') + ' · ' + cost + ' NC',
        'data-play="spin"' + (disabled ? ' disabled' : ''))}
      ${!rows ? '<p class="muted tiny center">세 코스를 다시 돌리면 10 NC, 하나를 고정하면 15 NC예요.</p>' :
        `<div class="stack panel">
          <div class="between"><b>하루 코스 티켓</b>
            ${action('티켓 PNG 저장', 'data-play="save"', 'ghost')}</div>
          <p class="tiny muted">${state.swapped ? '오늘의 무료 교체권을 썼어요.' : '가기 어렵거나 찾기 힘들 땐 한 칸만 바꿔보세요. 하루 한 번 무료예요.'}</p>
          ${rows.map((s, i) => `<div class="pz-itinerary">
            <div><small>${time[i]} · ${h(label(data, s))} · ${count(s)}회</small>
              <h3>${h(s.name)}</h3>${sourceLinks(s)}</div>
            <div class="stack center">${actionLink({ key: s.topic }, s)}
              ${state.swapped || lock === i ? '' : action('다른 ' + topics[s.topic], 'data-play="swap" data-i="' + i + '"', 'ghost')}</div></div>`).join('')}
          <details class="pz-archive"><summary>세 코스의 AI 언급률 비교</summary>
            <p class="tiny">세 질문의 평균 언급률은 ${h(chance(sum(rows, ratio) / rows.length * 100))}예요.
            추천이 서로 독립이라고 가정하면 ${rows.map(count).join(' × ')} ≈ ${h(chance(probability(rows)))}예요.
            실제 공동 추천 빈도는 별도로 측정해야 해요.</p>
          </details>
        </div>
        ${state.claimed ? '<p class="bright center">오늘의 코스 찜 보상을 받았어요.</p>' :
          action('오늘 코스 찜하기 · +30 NC', 'data-play="complete"', 'secondary')}
        <p class="tiny muted center">보상은 하루 한 번이에요. 다시 돌리면 현재 티켓이 교체돼요.<br>방문이나 감상 전 운영 여부를 확인해 주세요.</p>`}
    </div>`
    if (state.claimed) ctx.finish(card)
  }
  onPlay(ctx, async (play, i) => {
    if (play === 'lock') {
      lock = lock === i ? -1 : i
    } else if (play === 'save') {
      return ctx.png({ ...cardInfo(), filename: 'the-one-day.png' })
    } else if (play === 'swap') {
      state = await ctx.act('swap', { ticket: state.ticket, index: i })
      ctx.notify(time[i] + ' 코스를 바꿨어요. ' + state.stops[i].name)
    } else if (play === 'complete') {
      state = await ctx.act('complete', { ticket: state.ticket })
    } else {
      const machine = root.querySelector('.pz-machine')
      machine.classList.add('pz-spinning')
      try {
        ;[state] = await Promise.all([ctx.act('spin', { ticket: state.ticket, lock }), waitMotion(840)])
      } finally {
        machine.classList.remove('pz-spinning')
      }
    }
    render()
  })
  state = await ctx.act('status')
  render()
}

export function mount(ctx) {
  return { mines, bridge, alchemy, roulette }[ctx.game](ctx)
}
