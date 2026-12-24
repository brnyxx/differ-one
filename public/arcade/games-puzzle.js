import { illustration } from '../art.js'
import { actionLink, ext, source } from '../ui.js'
import { action, h, modelBadges, sourceLinks, sprite } from './common.js'
import { ratio, shortNumber, sum, topics } from './data.js'
import { alchemyDeals, alchemyPool, bridgeDeals, chance, difference, multipliers, probability, stops } from './puzzles.js'
import { count, gameName, label, lead, onPlay, proof, receipt, roundLead, scrollToBoard, waitMotion } from './puzzle-ui.js'

async function mines(ctx) {
  const { root, data } = ctx
  let state
  function lobby() {
    const disabled = ctx.pass.nc < 20
    root.innerHTML = `<div class="stack pz-mines">
      <div class="pz-mine-start">
        ${sprite('mines', 104)}
        <div><h2>9칸 중 지뢰는 3개</h2>
          <p>안전한 칸을 열 때마다 보상이 커져요. 멈추면 그때까지 쌓인 보상을 받아요.</p></div>
      </div>
      ${ladder(0)}
      <div class="pz-mine-actions">
        ${action(disabled ? '도전하려면 20 NC가 필요해요' : '이름을 가리고 도전하기 · 20 NC', 'data-play="paid"' + (disabled ? ' disabled' : ''))}
        <p>지뢰를 밟으면 보상은 0 NC예요. 입장료는 돌려받지 못해요.</p>
        ${action('이름을 보고 연습하기 · 무료', 'data-play="practice"', 'secondary')}
        <p>AI가 자주 추천한 답을 피해 보세요. 연습에는 입장료도 게임 보상도 없어요.</p>
      </div></div>`
  }
  function ladder(n) {
    return `<div class="pz-ladder">${multipliers.slice(1).map((m, i) =>
      `<span class="${i + 1 === n ? 'active' : i < n ? 'past' : ''}"><small>${i + 1}칸</small>×${m}</span>`).join('')}</div>`
  }
  function render() {
    const { q, tiles, practice, names, done, hit, payout, multiplier, opened, loose } = state
    const level = opened.length - Number(hit)
    const net = payout - 20
    const delta = (net > 0 ? '+' : '−') + Math.abs(net) + ' NC'
    const amount = practice ? '안전한 칸 ' + level + '/6' :
      done || level ? '입장료를 빼면 ' + delta : '입장료 20 NC'
    const title = hit ? '지뢰를 밟았어요!' : level === 6 ? '여섯 칸 모두 성공!' : level + '칸 열고 멈췄어요'
    const question = data.bySlug.get(q)
    const rows = tiles.filter(Boolean)
    const visible = opened.length ? tiles[opened.at(-1)] : null
    const log = [0, 1, 2].map((row) => [0, 1, 2].map((col) => {
      const i = row * 3 + col
      return opened.includes(i) ? (tiles[i].mine ? '💣' : '🟩') : '⬜'
    }).join('')).join(' / ')
    root.innerHTML = `<div class="stack pz-mines">
      ${lead((practice ? '무료 연습' : '실전') + ' · ' + question.label, amount)}
      ${practice && !done ? `<div class="pz-mine-question"><h2>${h(question.text)}</h2>
        <p>AI가 자주 추천한 답 세 개가 지뢰예요. 드물게 나왔을 것 같은 답을 고르세요.</p></div>` : ''}
      ${ladder(level)}
      ${done ? `<h2 class="center ${hit ? 'pz-urgent' : 'bright'}">${title}</h2>` :
        `<div class="pz-lead"><span>안전 ${6 - level}칸 · 지뢰 3칸</span><strong>다음 칸이 안전하면 ${practice ? '×' + multipliers[level + 1] : Math.round(20 * multipliers[level + 1]) + ' NC'}</strong></div>`}
      ${done && !practice ? `<p class="center tiny">받은 보상 ${payout} NC − 입장료 20 NC = ${delta}</p>` : ''}
      <div class="pz-mine-grid">${tiles.map((s, i) => `<button type="button" class="choice pz-tile
          ${s ? s.mine ? 'pz-mine' : 'pz-safe' : ''} ${done && !opened.includes(i) ? 'pz-unseen' : ''}"
          data-play="open" data-i="${i}" ${s ? 'disabled' : 'aria-label="' + (i + 1) + '번 ' + (practice ? h(names[i]) : '칸') + ' 열기"'}>
          ${s ? `<small>${s.mine ? '지뢰' : '안전'}</small><strong>${h(s.name)}</strong><em>${count(s)}</em>` :
            practice ? `<small>${shortNumber(i + 1)}</small><strong>${h(names[i])}</strong>` : `<b>${shortNumber(i + 1)}</b>`}
        </button>`).join('')}</div>
      ${!done ? action(level ? (practice ? '여기서 연습 끝내기 · ×' + multiplier : '멈추고 ' + payout + ' NC 받기') : '먼저 한 칸을 열어 주세요',
        'data-play="cashout"' + (level ? '' : ' disabled')) : ''}
      ${visible ? `<p class="tiny center">${h(visible.name)} · AI ${visible.by.length}곳에서 총 ${visible.n}번 추천　${sourceLinks(visible)}</p>` : ''}
      <p class="tiny muted center">${loose ? 'AI 4곳 이상이 추천한 답이 지뢰예요.' :
        'AI 5곳 이상이 추천했거나 14번 이상 나온 답이 지뢰예요.'}</p>
      ${done ? proof(data, rows, '아홉 칸의 추천 기록') : ''}</div>`
    if (done) {
      ctx.finish({ title, subtitle: amount, lines: log.split(' / '), text: `${gameName(ctx)} ${log} · ${title} ${amount}` })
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
  const route = (s) => `${s.answer.name} · ${name(s.a)} / ${name(s.b)}`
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
    const shown = !i || hinted || reveal
    const kind = { outing: '나들이 코스', movie: '영화', game: '게임', trip: '여행지' }[s.start.topic]
    const pair = (q, card) => `<div class="pz-pair"><small>${h(name(q))}</small>
      <span>${h(card.name)} · <b>${h(s.answer.name)}</b></span></div>`
    root.innerHTML = `<div class="stack pz-bridge">
      ${roundLead(i, deck.length, Math.max(0, points - Number(!reveal && hinted) * 10) + '점')}
      ${reveal ? '' : `<h2 class="center">두 질문에 모두 나온 ${kind} 하나를 골라 보세요</h2>`}
      <div class="pz-link ${reveal ? 'is-connected' : ''}">
        <b><small>${shown ? h(name(s.a)) : '첫 번째 질문'}</small>${h(s.start.name)}</b><i></i>
        <strong><small>두 질문의 공통 답</small>${reveal ? h(s.answer.name) : '?'}</strong><i></i>
        <b><small>${shown ? h(name(s.b)) : '두 번째 질문'}</small>${h(s.end.name)}</b>
      </div>
      ${reveal ? `<div class="pz-verdict stack" role="status">
          <h3 class="${hit ? 'bright' : 'gold'}">${hit ? '정답! +100점' : '정답은 ‘' + h(s.answer.name) + '’'}</h3>
          ${wrong ? `<p class="tiny">내 선택 · ${h(wrong.name)}<br>두 질문 중 ‘${h(name(side))}’에만 나왔어요.
            ${sourceLinks(data.signal(selected, side))}</p>` : ''}
          ${pair(s.a, s.start)}${pair(s.b, s.end)}
          ${action(i === deck.length - 1 ? '결과 보기' : '다음 문제', 'data-play="next"')}
        </div>${proof(data, evidence(s), '두 질문의 추천 기록')}` : shown ?
          `<p class="tiny muted center">${i ? '힌트 사용 −10점' : '첫 문제는 질문을 무료로 볼 수 있어요.'} · 정답 +100점</p>` :
          `<div class="pz-hint">${action('두 질문 보기 · −10점', 'data-play="hint"', 'secondary')}
            <p>양쪽 카드가 각각 어떤 질문에 나왔는지 볼 수 있어요.</p></div>`}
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
    const title = hits + '개 정답 · ' + points + '점'
    const lines = deck.map((s, i) => (s.answer.id === answers[i].id ? '○ ' : '× ') + route(s))
    root.innerHTML = `<div class="stack">
      ${receipt(gameName(ctx), title, `정답 ${hits}개 × 100점 · 힌트 ${answers.filter((a) => a.hint).length}회 × (−10점)`,
        `<ol>${deck.map((s, i) => {
          const correct = s.answer.id === answers[i].id
          return `<li class="pz-proof"><div><strong>${i + 1}. ${h(s.answer.name)}</strong>
            <small>${h(name(s.a))} · ${h(name(s.b))}</small>
            ${correct ? '' : `<small>내 선택 · ${h(data.byId.get(answers[i].id).name)}</small>`}</div>
            <b class="${correct ? 'bright' : 'pz-urgent'}">${correct ? '정답' : '오답'}</b></li>`
        }).join('')}</ol>`)}
      ${proof(data, deck.flatMap(evidence), '문제별 추천 기록')}</div>`
    scrollToBoard(root)
    ctx.finish({ title, subtitle: gameName(ctx), lines,
      text: `${gameName(ctx)} ${title}! ${lines[deck.findIndex((s, i) => s.answer.id === answers[i].id)] || lines[0]}` })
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
    <a href="${source('q', pair.a)}" ${ext}>첫 번째 목록</a>
    <a href="${source('q', pair.b)}" ${ext}>두 번째 목록</a>
    <a href="${source('e', target.slug)}" ${ext}>이 답의 추천 기록</a></span>`
  let a, b
  function render(sealed = false) {
    const i = answers.length - Number(sealed)
    const row = deck[i]
    const { target } = row
    const mix = a && b ? difference(data, a, b, target.id) : null
    const ok = mix && mix.rank > 0 && mix.rank <= 3
    const rankText = !mix ? '' : !mix.before ? '첫 목록에 이 답이 없어요' : !mix.rank
      ? '이 답도 함께 빠졌어요' : `${mix.before}위 → ${mix.rank}위${ok ? '　성공!' : ''}`
    const prompt = !a ? '먼저 이 답이 들어 있을 만한 목록을 고르세요.' :
      !b ? '순위가 더 높은 답들을 빼 보세요. 이 답까지 겹치면 함께 빠져요.' :
      !mix.before ? '첫 칸을 눌러 비운 뒤 다른 목록을 골라 보세요.' :
      ok ? '순위를 확정하거나 다른 조합도 시도해 보세요.' :
      '다른 목록을 누르면 두 번째 목록만 바뀌어요.'
    root.innerHTML = `<div class="stack pz-alchemy">
      ${roundLead(i, deck.length, '1위 60 NC · 2~3위 30 NC')}
      <div class="pz-rank-goal">
        ${illustration(target.topic)}
        <div><small>${topics[target.topic]} · 이 답을 3위 안에 올리세요</small><h2>${h(target.name)}</h2>
          <p>목록을 두 개 고르면 첫 번째 목록에서 겹치는 답이 빠져요.</p></div>
      </div>
      <div class="pz-flasks">
        ${[a, b].map((q, j) => `<button class="choice ${q ? 'selected' : j === Number(!!a) ? 'pz-waiting' : ''}" type="button" data-play="remove" data-i="${j}"
          ${q ? `aria-label="${j + 1}번 목록 ${h(name(q))}${sealed ? '' : ' 비우기'}"` : ''}
          ${sealed || !q ? 'disabled' : ''}>
          <small>${j ? '② 겹치는 답 빼기' : '① 이 답이 있는 목록'}</small>
          <b>${q ? h(name(q)) + (sealed ? '' : ' ×') : j && !a ? '다음 차례' : '아래에서 선택'}</b>
        </button>`).join('')}
      </div>
      ${sealed ? '' : `<p class="tiny center" role="status">${prompt}</p>
        <div class="pz-reagents">${row.options.map((q, j) => `<button class="choice"
        type="button" data-play="place" data-i="${j}" aria-pressed="${a === q || b === q}">
        ${q === a ? '① ' : q === b ? '② ' : ''}${h(name(q))}</button>`).join('')}</div>`}
      ${mix ? `<div class="stack pz-mixture" aria-live="polite">
          ${lead('겹친 답 ' + mix.removed + '개 제외', rankText)}
          ${mix.top.length ? '' : '<p class="tiny muted">첫 번째 목록의 답이 모두 겹쳐서 아무것도 남지 않았어요.</p>'}
          ${mix.top.map((s, j) => `<div class="between tiny ${s.id === target.id ? 'bright' : ''}">
            <b>${j + 1}위　${h(s.name)}</b> ${count(s)}회</div>`).join('')}
          ${sealed ? ok ? links(target, { a, b }) :
            `<p class="tiny">이렇게 고르면 3위 안에 들어요.<br>${h(name(row.a))} − ${h(name(row.b))} → ${h(target.name)} ${row.rank}위　${links(target, row)}</p>` : ''}
        </div>` : ''}
      ${sealed ? action(i === 4 ? '최종 결과 보기' : '다음 문제', 'data-play="next"') :
        mix ? action(ok ? mix.rank + '위로 확정 · ' + (mix.rank === 1 ? 60 : 30) + ' NC' : '건너뛰고 예시 보기 · 0 NC',
          'data-play="seal"', ok ? 'primary' : 'secondary') : ''}
      ${!sealed && (a || b) ? action('두 칸 비우기', 'data-play="reset"', 'ghost') : ''}
      ${!i && example && !sealed && !mix ? `<details class="pz-archive"><summary>예시 보기</summary>
        <p>‘${h(name(example.a))}’ 목록에서 ‘${h(name(example.b))}’ 목록과 겹치는 답을 빼면 ‘${h(example.target.name)}’ 순위가 ${example.before}위에서 ${example.rank}위로 올라요.</p>
      </details>` : ''}
      ${mix ? '<p class="tiny muted center">추천 횟수가 같으면 첫 번째 목록의 순서를 따라요.</p>' : ''}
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
      const title = `5문제 중 ${hits}개 성공`
      const recipes = deck.map((s, j) => {
        const choice = answers[j]
        const mix = difference(data, choice.a, choice.b, s.target.id)
        return mix.rank && mix.rank <= 3 ? { ...choice, rank: mix.rank, target: s.target } : { ...s, example: true }
      })
      const lines = recipes.map((r) =>
        `${r.example ? '예시　' : ''}${name(r.a)} − ${name(r.b)} = ${r.target.name} ${r.rank}위`)
      root.innerHTML = `<div class="stack">
        ${receipt('3위 안에 드는 조합', title, hits === 5 ? '다섯 문제 모두 성공했어요!' : '건너뛴 문제에는 3위 안에 드는 조합을 하나씩 적어 뒀어요.',
          `<ol>${recipes.map((r, i) => `<li class="pz-proof">${h(lines[i])}${links(r.target, r)}</li>`).join('')}</ol>`)}</div>`
      scrollToBoard(root)
      ctx.finish({ title, subtitle: gameName(ctx), lines, text: `${gameName(ctx)} ${title}! ${lines[0]}` })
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
  const time = ['낮', '저녁', '밤']
  function cardInfo() {
    const rows = state.stops
    const title = gameName(ctx)
    const subtitle = state.day
    const lines = rows.map((s, i) => `${time[i]}　${s.name}　${count(s)}`)
    return { title, subtitle, lines, shareLabel: '코스 공유', text: `${title} · ${rows.map((s, i) => time[i] + ' ' + s.name + ' (' + count(s) + ')').join(' → ')}` }
  }
  function render() {
    const rows = state.stops
    const cost = !rows ? 0 : lock < 0 ? 10 : 15
    const disabled = ctx.pass.nc < cost
    const card = rows ? cardInfo() : null
    root.innerHTML = `<div class="stack pz-day">
      <div class="center"><h2>${rows ? '오늘의 코스' : '오늘은 뭐 하지?'}</h2>
        <p class="muted">${rows ? '마음에 드는 칸을 하나 눌러 보세요. 다시 뽑아도 그 칸은 그대로예요.' : '나들이 장소, 영화, 게임을 하나씩 뽑아요. 각각 AI 한 곳만 추천한 답이에요.'}</p>
      </div>
      <div class="pz-machine">
        <div class="pz-reels">
          ${stops.map((topic, i) => `<button type="button" class="pz-reel" data-play="lock" data-i="${i}"
            ${rows ? '' : 'disabled'} aria-pressed="${lock === i}">
            <small>${time[i]}</small>
            <strong>${illustration(topic)}${rows ? h(rows[i].name) : topics[topic]}</strong>
            ${rows ? `<em>${lock === i ? '고정 해제' : '고정'}</em>` : ''}
          </button>`).join('')}</div>
      </div>
      ${!rows ? '' : state.claimed ? '<p class="bright center">오늘 코스를 찜하고 30 NC를 받았어요.</p>' :
        action('이 코스 찜하기 · +30 NC', 'data-play="complete"')}
      ${action(disabled ? cost + ' NC가 필요해요' : !rows ? '오늘의 코스 뽑기 · 무료' :
        (lock < 0 ? '세 칸 모두 다시 뽑기' : time[lock] + '만 남기고 다시 뽑기') + ' · ' + cost + ' NC',
        'data-play="spin"' + (disabled ? ' disabled' : ''), rows ? 'secondary' : 'primary')}
      ${!rows ? '<p class="muted tiny center">코스 뽑기와 한 칸 바꾸기는 하루에 한 번씩 무료예요.<br>세 칸 다시 뽑기 10 NC · 한 칸 고정하고 다시 뽑기 15 NC</p>' :
        `<div class="pz-details">
          <div class="between"><h3>상세 일정</h3>
            ${action('이미지로 저장', 'data-play="save"', 'ghost')}</div>
          <p class="tiny muted">${state.swapped ? '오늘은 이미 한 칸을 무료로 바꿨어요.' : '하루에 한 번, 마음에 안 드는 칸 하나를 무료로 바꿀 수 있어요.'}</p>
          ${rows.map((s, i) => `<div class="pz-itinerary">
            <div><small>${time[i]} · ${h(label(data, s))} · AI가 ${s.d}번 중 ${s.n}번 추천</small>
              <h3>${h(s.name)}</h3><small>추천한 AI · ${modelBadges(s)}</small>${sourceLinks(s)}</div>
            <div class="stack center">${actionLink({ key: s.topic }, s)}
              ${state.swapped || lock === i ? '' : action('무료로 바꾸기', 'data-play="swap" data-i="' + i + '" aria-label="' + time[i] + ' 코스 무료로 바꾸기"', 'ghost')}</div></div>`).join('')}
          <details class="pz-archive"><summary>AI가 얼마나 자주 추천했나요?</summary>
            <p class="tiny">세 가지의 평균 추천 비율은 ${h(chance(sum(rows, ratio) / rows.length * 100))}예요.
            한 답이 다른 답에 영향을 주지 않는다고 가정하고 세 비율을 곱했어요.<br>
            <b>${rows.map(count).join(' × ')} ≈ ${h(chance(probability(rows)))}</b><br>
            실제로 AI가 세 가지를 한꺼번에 추천한 비율은 알 수 없어요.</p>
          </details>
        </div>
        <p class="tiny muted center">찜 보상은 하루에 한 번만 받아요. 다시 뽑으면 지금 코스가 바뀌어요.<br>출발 전에 운영 시간과 관람 가능 여부를 확인해 주세요.</p>`}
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
