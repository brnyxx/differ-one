import { action, h, sourceLinks, sprite } from './common.js'
import { obsessed, pick, searchCards, shortAI, shortNumber, shuffle, topics } from './data.js'
import { directions, forecast, odds, opportunities, watchWallet } from './market.js'

const amount = (n) => n.toLocaleString('ko-KR')
const fmt = (n) => Number(n.toFixed(2))
const yes = (ok) => ok ? '' : ' disabled'
const sign = (n) => n > 0 ? '+' : ''
const button = (label, key, value = '', kind = 'secondary', enabled = true) =>
  action(label, `data-move="${key}" data-value="${h(value)}"${yes(enabled)}`, kind)
const choice = (label, key, value, active, enabled = true) =>
  `<button type="button" class="choice mx-choice" data-move="${key}" data-value="${h(value)}" aria-pressed="${active}"${yes(enabled)}>${label}</button>`
const questionName = (data, s) => data.bySlug.get(s.q)?.label || s.label || ''
const question = (data, s) => h(questionName(data, s))
const models = (s) => s.by.map(([name]) => h(shortAI(name))).join(' · ')
const counts = (s) => `<b class="mono bright">${s.n}/${s.d}</b>`
const labels = ['A', 'B', 'C', 'D']
const hint = (message) => `<p class="tiny muted">${message}</p>`
const proof = (s) => `<div class="mx-proof">${sourceLinks(s)}${s.otherQ
  ? `<a href="https://www.genrank.com/ko-kr/q/${encodeURIComponent(s.otherQ)}" target="_blank" rel="noopener noreferrer">실제 등장 질문</a>` : ''}</div>`
const slip = (data, s) => `<div class="mx-line">
  <div class="between"><strong>${h(s.name)}</strong>${counts(s)}</div>
  ${hint(`${question(data, s)} · ${s.n ? models(s) : '이 질문에는 없었어요.'}`)}${proof(s)}</div>`

function chips(stake, values, available, cap) {
  const max = Math.min(available, cap)
  return `<div class="mx-chips row">
    ${[...new Set([...values, ...(max >= values[0] ? [max] : [])])].map((n) =>
      choice(`${n === max ? '최대 ' : ''}${n}`, 'stake', n, n === stake, n <= available)).join('')}
    <strong class="gold mono">${amount(stake)} NC</strong>
  </div>`
}

function onMove(ctx, fn) {
  ctx.root.addEventListener('click', (e) => {
    const target = e.target.closest('button[data-move]')
    if (!target || target.disabled) return
    const { move, value } = target.dataset
    void ctx.busy(() => fn(move, value))
  })
}

async function toto(ctx) {
  const { data, root } = ctx
  let deal = await ctx.act('inspect')
  let index = -1, stake = 10
  function draw() {
    const { practice, streak } = deal
    const boost = !practice && streak > 0
    const q = data.bySlug.get(deal.rows[0].q)
    const rareOdds = odds({ n: 1, d: data.byQuestion.get(q.slug)[0].d }, boost && index === deal.special)
    const mode = practice ? '무료 연습' : '오늘의 실전'
    const label = index < 0 ? '위에서 한 장을 골라요' :
      practice ? `${labels[index]} 선택 · 정답 공개` : `${labels[index]}에 ${stake} NC 걸고 공개`
    root.innerHTML = `<div class="stack">
      <section class="mx-tote panel stack">
        <div class="between"><span class="mx-kicker">${h(topics[q.topic])} · 블라인드 4장</span>
          <span class="mono gold">${mode}${streak ? ' · ' + streak + '일 연속 적중' : ''}</span></div>
        <h2>${h(q.text)}</h2>
        <p>한 번이라도 나온 후보를 찾아요. 네 장 중 한 장은 다른 질문에서 온 함정이에요.</p>
        <div class="grid2 mx-targets">${deal.rows.map((s, i) =>
          choice(`<span class="between"><b class="mono">${labels[i]}</b>
            ${i === deal.special && boost ? '<b class="gold">★ ×1.2</b>' : '<small>?회</small>'}</span>
            <strong>${h(s.name)}</strong>`, 'pick', i, index === i)).join('')}
        </div>
        ${hint('등장 횟수 1~2회 한 장, 4~11회 한 장, 14회 이상 한 장, 0회 한 장. 드문 후보일수록 배당이 커요.')}
        ${boost ? hint('어제 실전 적중! 오늘 ★ 카드까지 맞히면 1.2배 보너스가 붙어요. 최대 24배예요.') : ''}
      </section>
      <section class="panel stack">
        ${practice ? `<h3>연습 목표 · 1~2회 후보 찾기</h3>
          <p>오늘의 실전은 끝났어요. 한국 시간 자정까지 NC와 연승 기록 변화 없이 계속 연습할 수 있어요.</p>` :
          `<div class="between"><h3>얼마를 걸까요?</h3><span>보유 ${amount(ctx.pass.nc)} NC</span></div>
          <p><strong class="gold">하루 첫 판만</strong> NC가 오가요. 이후엔 자정까지 무료 연습이에요.</p>
          ${chips(stake, [10, 30, 50, 100], ctx.pass.nc, 200)}
          ${hint(`0회면 ${stake} NC를 잃고, 1회면 건 점수를 포함해 ${amount(Math.round(stake * rareOdds))} NC를 받아요.`)}`}
        ${button(label, 'bet', '', 'primary', index >= 0 && (practice || stake <= ctx.pass.nc))}
      </section>
    </div>`
  }
  function reveal(res) {
    const s = res.rows[res.index]
    const trap = res.rows.find((row) => row.otherQ)
    const actual = data.signal(trap.id, trap.otherQ)
    const bonus = res.award?.bonus || 0
    const net = res.payout - res.stake + bonus
    const title = (res.practice ? '연습 · ' : '') +
      (s.n ? `${s.n === 1 ? '딱 한 번! ' : ''}${fmt(res.multiplier)}배 적중` : '앗, 다른 질문이었어요!')
    const delta = res.practice ? 'NC 변화 없음' : `${sign(net)}${amount(net)} NC`
    const result = `${s.name} · ${s.n}/${s.d}회 · ${delta}`
    root.innerHTML = `<div class="panel stack mx-reveal">
      <div class="center"><h2>${title}</h2><p class="big ${s.n ? 'bright' : ''}">${delta}</p>
        ${res.practice ? '' : hint(`건 점수 ${res.stake} NC × ${fmt(res.multiplier)}배 = ${amount(res.payout)} NC 지급${res.bonus ? ' · 연속 적중 보너스 적용' : ''}${bonus ? ' · 도장 +' + bonus : ''}`)}</div>
      <p>함정은 <strong>${h(trap.name)}</strong>! ‘${question(data, trap)}’엔 없었지만
        ‘${question(data, { q: trap.otherQ })}’엔 ${actual ? actual.n + '회 ' : ''}나왔어요.</p>
      <div class="grid2">${res.rows.map((row, i) => `<div class="mx-ticket ${i === res.index ? 'mx-highlight' : ''}">
        <div class="between"><strong>${labels[i]}${i === res.index ? ' · 내 선택' : ''}</strong><span class="mono gold">×${fmt(i === res.index ? res.multiplier : odds(row))}</span></div>
        ${slip(data, row)}</div>`).join('')}</div>
      ${hint('다음 실전은 한국 시간 자정에 열려요. 연습은 NC와 연승 기록에 영향을 주지 않아요.')}
      ${button('새 네 장으로 무료 연습', 'again')}
    </div>`
    ctx.finish({ title, subtitle: result, lines: res.rows.map((row, i) =>
      `${i === res.index ? '▶ ' : ''}${row.name}  ${row.n}/${row.d}회`), text: `역배당 토토 · ${title} · ${result}` })
  }
  watchWallet(ctx, () => {
    if (root.querySelector('[data-move="bet"]')) draw()
  })
  onMove(ctx, async (move, value) => {
    if (move === 'bet') return reveal(await ctx.act('bet', { ticket: deal.ticket, index, stake: deal.practice ? 0 : stake }))
    if (move === 'again') {
      deal = await ctx.act('start')
      ctx.finish(null)
      index = -1
      stake = 10
    }
    if (move === 'pick') index = Number(value)
    if (move === 'stake') stake = Number(value)
    draw()
  })
  draw()
}

const bidders = ['나', 'GPT봇', 'Claude봇', '네이버봇']
const saleLine = ({ lot, price, buyer, points }) =>
  `${buyer === null ? '유찰' : bidders[buyer] + ' ' + price + '칩'} · ${lot.name} ${lot.n}/${lot.d}회 · +${points}점`

async function auction(ctx) {
  const { root, data } = ctx
  let run = await ctx.act('inspect')
  function draw() {
    if (!run.ticket && !run.done) {
      root.innerHTML = `<div class="panel stack">
        <div class="between"><h2>다섯 번의 경매, 세 명의 라이벌</h2>${sprite('auction', 60)}</div>
        <p>AI가 적게 언급한 후보를 사세요. 언급 수가 1회면 24점, 24회면 1점이에요. 다른 질문에서 들어온 함정은 0점!</p>
        <div class="mx-rivals">
          <div><strong>GPT봇</strong>유명한 후보라면 비싸도 사요.</div>
          <div><strong>Claude봇</strong>낯선 이름에 과감하게 입찰해요.</div>
          <div><strong>네이버봇</strong>한글 이름과 국내 명소를 좋아해요.</div>
        </div>
        ${hint('세 봇은 게임용 캐릭터예요. 입장료를 내면 모두 경매 전용 300칩으로 시작해요. 공동 1위도 120 NC를 받아요.')}
        ${button('30 NC로 경매 입장', 'start', '', 'primary', ctx.pass.nc >= 30)}
      </div>`
      return
    }
    const { scores, price, budgets, leader, current, sales, done, won } = run
    const winners = bidders.filter((_, i) => scores[i] === Math.max(...scores))
    const bonus = run.award?.bonus || 0
    const net = (won ? 120 : 0) - 30 + bonus
    const result = Math.max(...scores) === 0 ? '모두 0점으로 종료' :
      `${winners.join(' · ')} ${winners.length > 1 ? '공동 ' : ''}우승`
    root.innerHTML = `<div class="stack">
      <div class="mx-budget">${bidders.map((bot, i) =>
        `<div class="${i === leader && !done ? 'mx-leading' : ''}"><strong>${bot}</strong>
        <b>${scores[i]}점</b><meter value="${budgets[i]}" min="0" max="300" aria-label="${bot} 경매 예산"></meter>
        <small>${budgets[i]}칩</small></div>`).join('')}</div>
      ${done ? `<section class="panel center stack"><h2 class="gold">${result}</h2>
        <p>내 점수 ${scores[0]}점 · ${sales.filter((s) => s.buyer === 0).length}장 낙찰</p>
        <strong>순변화 ${balanceText(net)}</strong>
        ${hint(`입장료 −30 · 우승 보상 +${won ? 120 : 0}${bonus ? ' · 도장 +' + bonus : ''} NC`)}
        ${hint('0회 후보는 함정, 나머지는 25에서 등장 횟수를 뺀 만큼 득점해요.')}</section>` :
        `<section class="panel mx-lot stack">
          <div class="between"><span class="mx-kicker">LOT ${shortNumber(sales.length + 1)} / 05</span>
            <span class="tiny">${question(data, current)}</span></div>
          <div class="center"><h2>${h(current.name)}</h2>
            <p class="gold big">${price}칩</p><span>${leader ? bidders[leader] + ' 입찰 중' : '아직 입찰이 없어요'}</span></div>
          <div class="grid3">
            ${[10, 30].map((n) => button('+' + n, 'bid', n, 'primary', price + n <= budgets[0])).join('')}
            ${button('포기', 'bid', 0)}
          </div>
          ${hint(`입찰하면 봇이 10칩을 더 올리거나 내게 낙찰돼요. ${price + 10 > budgets[0] ? '예산이 모자라니 이번에는 포기해요.' : ''}`)}
        </section>`}
      ${sales.length ? `<section class="panel stack">
        <h3>낙찰 기록</h3>
        ${sales.slice().reverse().map(({ lot, buyer, price, points }) => `<div class="mx-sale">
          <div class="between"><strong class="gold">${buyer === null ? '유찰' : bidders[buyer] + ' · ' + price + '칩'}</strong>
          <strong>${lot.n ? '+' + points + '점' : '함정 · 0점'}</strong></div>${slip(data, lot)}</div>`).join('')}
        </section>` : ''}
    </div>`
    if (done) ctx.finish({ title: result, subtitle: `내 경매 점수 ${scores[0]}점`,
      lines: sales.map(saleLine), text: `블라인드 희귀도 경매 · ${result}\n${sales.map(saleLine).join('\n')}` })
  }
  watchWallet(ctx, () => { if (!run.ticket && !run.done) draw() })
  onMove(ctx, async (move, value) => {
    run = await ctx.act(move, { ticket: run.ticket, raise: Number(value) })
    draw()
  })
  draw()
}

const tabStrip = (tabs, active) => `<div class="mx-tabs">${Object.entries(tabs).map(([id, text]) =>
  choice(text, 'tab', id, id === active)).join('')}</div>`

function marketFinder(data, select, query = '') {
  const suggestions = searchCards(data.cards, query.trim()).flatMap((c) => c.signals)
  const rows = query.trim() ? suggestions.slice(0, 12) : select
  return rows.map((s) => `<button type="button" class="mx-find-row" data-move="asset" data-value="${h(s.id + '|' + s.q)}">
    <span><strong>${h(s.name)}</strong><small>${question(data, s)}</small></span>
    <span>${counts(s)}<small>AI ${s.by.length}곳</small></span></button>`).join('') || hint('일치하는 후보가 없어요.')
}
const tradeText = (p) => `${p.name} · ${p.n}/${p.d}회 → ${directions[p.side]} 예측 · ${p.stake} NC`
const statusLabel = { open: '정산 대기', won: '적중', lost: '빗나감', void: '비교 불가 · 전액 반환' }
const balanceText = (net) => `${sign(net)}${amount(net)} NC`
function closingText(p) {
  if (p.status === 'open') return hint(`${p.due} 측정 자료가 도착하면 자동 정산해요.`)
  if (p.status === 'void') return hint(`질문이 미집계됐거나 전체 응답 수가 달라 예치한 ${amount(p.stake)} NC를 돌려드렸어요.`)
  const same = p.side !== 'breakout' && p.n === p.next.n
  const result = same ? '언급 수가 그대로여서 빗나갔어요.' : p.next.n === 0 ? '집계한 질문에 이름이 없어 0회예요.' : ''
  return `<strong>순변화 ${balanceText(p.payout - p.stake)}</strong>
    ${hint(`${result} 예치 ${p.stake} NC × ${fmt(p.multiplier)}배 = ${amount(p.payout)} NC 지급`)}`
}
const tradeTicket = (ctx, p) => ctx.finish({
  title: '다음 주 예측표', subtitle: tradeText(p),
  lines: [p.label, p.week + ' 측정 주', `${p.n}/${p.d}회 · AI ${p.ais}곳`, `${p.due} 측정 주에 자동 정산`],
  text: `${p.label} · ${tradeText(p)} · ${p.due}에 결과 확인!`,
})

async function futures(ctx) {
  const { root, data } = ctx
  const select = [
    ...shuffle(data.rows.filter(obsessed), Math.random).slice(0, 3),
    ...shuffle(data.rows.filter((s) => s.n >= 5 && s.n < 14), Math.random).slice(0, 3),
    ...shuffle(data.rows.filter((s) => s.n >= 20), Math.random).slice(0, 3),
  ]
  if (!select.length) select.push(...data.rows.slice(0, 3))
  let { positions, history, fresh } = await ctx.act('inspect')
  const summary = ctx.pass.market.settlement
  let tab = fresh || new URLSearchParams(location.search).has('history') ? 'history' : 'live'
  let current = select[0], stake = 20, side = '', practice, outcome, opened
  function resetPractice() {
    const s = pick(select, Math.random)
    const n = Math.max(0, Math.min(s.d, s.n + Math.floor(9 * Math.random()) - 4))
    practice = history || {
      ...s, ais: s.by.length,
      next: { n, ais: !n ? 0 : Math.max(Math.ceil(n / 4), Math.min(data.models.length, n, s.by.length + Math.round(Math.random() * 2 - 1))) },
    }
    outcome = null
  }
  resetPractice()
  function draw() {
    const live = tab === 'live'
    const s = live ? { ...current, ais: current.by.length } : practice
    const pending = positions.filter((p) => p.status === 'open')
    const blocked = !live ? '' : pending.length >= 16 ? '이번 주 16건을 모두 예측했어요' :
      pending.some((p) => p.id === s.id && p.q === s.q) ? '이미 예측했어요 · 다른 후보 선택' : ''
    const tabs = { live: '다음 주 예측', practice: '무료 연습', history: '내 기록 ' + positions.length }
    const caption = history ? `지난 측정 비교 · ${history.week} → ${history.due}` : '가상 시뮬레이션 · 다음 주 수치는 가상이에요'
    const rule = side === 'breakout' ? '언급 수와 상관없이 추천한 AI가 한 곳에서 두 곳 이상으로 늘면 4배예요.' :
      '상승·하락 적중 시 1.3배에 1회 차이마다 0.25배를 더해요. 같은 횟수면 빗나가요.'
    root.innerHTML = `<div class="stack">
      ${tabStrip(tabs, tab)}
      ${tab === 'history' ? `<section class="stack">
        ${opened ? '<h2 class="bright">예측을 기록했어요.</h2>' : ''}
        ${!opened && summary?.week === data.week ? `<div class="panel stack">
          <h2>이번 주 정산 · 순변화 <span class="bright">${balanceText(summary.payout - summary.stake)}</span></h2>
          <p>${summary.count}건 중 ${summary.won}건 적중 · ${summary.voided}건 반환</p>
          ${hint(`총 ${amount(summary.stake)} NC 예치 · 반환금 포함 ${amount(summary.payout)} NC 지급 완료`)}
        </div>` : ''}
        ${positions.length ? positions.map((p, i) => `<article class="panel stack mx-position">
          <div class="between"><small>${p.week} → ${p.due}</small><strong class="gold">${statusLabel[p.status]}</strong></div>
          <h3>${h(tradeText(p))}</h3>
          <p>${h(p.label)} · AI ${p.ais}곳${p.next ? ` → ${p.next.n}/${p.d}회 · AI ${p.next.ais}곳` : ''}</p>
          ${closingText(p)}
          <div class="between">${proof(p)}${p.status === 'open' ? button('예측표 열기', 'ticket', i, 'ghost') : ''}</div>
        </article>`).join('') : '<p class="panel">열어 둔 예측이 없어요. 연습에서는 NC가 들지 않아요.</p>'}
        ${hint('진행 중인 예측과 최근 4주간 정산한 예측을 최대 40건까지 보여드려요.')}
      </section>` : `<section class="panel stack mx-exchange">
        <div class="between"><span class="mx-kicker">${live ? '실측 · ' + data.week : caption}</span>
          <span class="tiny">${question(data, s)}</span></div>
        <div class="between">
          <h2>${h(s.name)}</h2><span>AI ${s.ais}곳</span>
        </div>
        <div class="mx-strip" aria-label="${s.d}회 중 ${s.n}회">
          ${Array.from({ length: Math.min(s.d, 48) }, (_, i) => `<i class="${i < s.n ? 'mx-lit' : ''}"></i>`).join('')}
        </div>
        <div class="between">${counts(s)}${proof(s)}</div>
        ${hint('최근 4주를 합한 횟수예요. 바로 다음 집계와는 3주가 겹쳐요.')}
        ${outcome ? `<div class="mx-ticket">
          <h3>${outcome.payout ? '예측 적중!' : '아깝게 빗나갔어요'}</h3>
          <p>${directions[side]} 선택 · ${s.n}회에서 ${s.next.n}회로, AI ${s.ais}곳에서 ${s.next.ais}곳으로</p>
          <p>${history ? '과거 실측' : '가상 변동'} · ${fmt(outcome.multiplier)}배 · 실제 NC 변동 없음</p>
        </div>${button('다른 후보로 연습', 'newPractice', '', 'primary')}` : `<div class="grid3">
          ${Object.entries(directions).map(([id, label], i) =>
            choice(`<b>${['↑', '↓', '↗'][i]} ${label}</b>`, 'side', id, side === id,
              id === 'long' ? s.n < s.d : id !== 'breakout' || s.ais === 1)).join('')}
        </div>
        ${hint(rule)}
        ${!side ? hint('확산은 현재 AI 한 곳만 언급한 후보에서 선택할 수 있어요.') : ''}
        ${live ? chips(stake, [20, 50, 100, 200], ctx.pass.nc, 300) : ''}
        ${live ? hint('다음 주에 빗나가면 예치한 NC를 잃어요. 질문 미집계나 전체 응답 수 변경 시 전액 반환해요. 집계한 질문에 없는 후보는 0회예요.') :
          hint('연습에서는 패스의 NC를 쓰거나 받지 않아요.')}
        ${button(blocked || (!side ? '방향을 골라요' : live ? `${directions[side]}에 ${stake} NC 예치` :
          history ? '다음 측정 결과 공개' : '가상 결과 공개'), live ? 'predict' : 'simulate', '', 'primary', !blocked && side && (!live || stake <= ctx.pass.nc))}
        `}
      </section>
      ${live ? `<details class="panel" open><summary>다른 종목 보기</summary>
        <label class="mx-search">이름이나 초성으로 검색
          <input type="search" maxlength="48" data-mx-query placeholder="영화, 게임, 여행지…"></label>
        <div class="mx-scroll" data-results>${marketFinder(data, select)}</div>
      </details>` : ''}`}
    </div>`
  }
  watchWallet(ctx, () => {
    if (tab === 'live' && !root.querySelector('[data-mx-query]')?.value) draw()
  })
  root.addEventListener('input', (e) => {
    if (e.target.matches('[data-mx-query]'))
      root.querySelector('[data-results]').innerHTML = marketFinder(data, select, e.target.value)
  })
  onMove(ctx, async (move, value) => {
    ctx.finish(null)
    opened = false
    if (move === 'tab') {
      tab = value
      side = ''
      resetPractice()
    }
    if (move === 'asset') {
      const [id, q] = value.split('|')
      current = data.signal(id, q)
      side = ''
    }
    if (move === 'side') side = value
    if (move === 'stake') stake = Number(value)
    if (move === 'predict') {
      const result = await ctx.act('predict', { id: current.id, q: current.q, side, stake })
      positions = result.positions
      opened = true
      tab = 'history'
      tradeTicket(ctx, result.position)
    }
    if (move === 'ticket') {
      tradeTicket(ctx, positions[Number(value)])
      root.nextElementSibling?.scrollIntoView({ block: 'nearest' })
      return
    }
    if (move === 'simulate') outcome = forecast({ ...practice, stake: 100, side }, practice.next)
    if (move === 'newPractice') {
      if (history) history = (await ctx.act('practice')).history
      side = ''
      resetPractice()
    }
    draw()
    if (['asset', 'predict'].includes(move)) root.scrollIntoView({ block: 'start' })
  })
  draw()
}

const kinds = { gap: '질문 차이', solo: '단독 추천', early: '초기 신호' }

function arbitrage(ctx) {
  const { data, root } = ctx
  const groups = opportunities(data)
  const list = new URL(location.href)
  const saved = ctx.pass.market?.portfolio
  const incoming = list.searchParams.getAll('pick').slice(0, 5).map((item) => {
    const [kind, q, id] = item.split('|')
    return { kind, q, id }
  })
  const source = incoming.length ? incoming : saved?.week === data.week ? saved.picks : []
  const picks = []
  for (const { kind, q, id } of source) {
    const s = Object.hasOwn(groups, kind) && groups[kind].find((row) => row.q === q && row.id === id)
    if (s && !picks.some((p) => p.id === id)) picks.push({ ...s, kind })
  }
  const explain = {
    solo: '한 AI가 네 번 중 적어도 세 번 추천했지만 다른 AI는 한 번도 고르지 않았어요.',
    gap: '두 질문에서 같은 후보의 언급률이 얼마나 달라질까요? 앞 질문과 뒤 질문의 차이가 큰 순서예요.',
    early: '2~4회 등장한 후보 중 단독 집중 추천을 뺀 목록이에요. 여럿이 조금씩 주목한 후보부터 살펴보세요.',
  }
  let kind = groups.gap.length ? 'gap' : 'solo', page = 0
  const pageSize = 8
  const summary = (s) => s.other ? `+${(s.gap * 100).toFixed(1)}%p` :
    s.kind === 'solo' ? `${shortAI(s.by[0][0])} ${s.by[0][1]}/${s.by[0][2]}` : `AI ${s.by.length}곳 · ${s.n}/${s.d}`
  function renderItem(s, index, readOnly = false) {
    const selected = picks.findIndex((p) => p.id === s.id)
    return `<article class="mx-list-row">
      <div>
        <div class="between"><strong>${h(s.name)}</strong><b class="mono gold">${h(summary(s))}</b></div>
        ${hint(`${h(topics[s.topic])} · ${question(data, s)} ${s.n}/${s.d}${s.other ? ` → ${question(data, s.other)} ${s.other.n}/${s.other.d}` : ''}`)}
        <div class="mx-proof">${sourceLinks(s)}${s.other ? `<a href="https://www.genrank.com/ko-kr/q/${encodeURIComponent(s.other.q)}" target="_blank" rel="noopener noreferrer">비교 질문</a>` : ''}</div>
      </div>
      ${readOnly ? '' : selected >= 0 ? button('빼기', 'remove', selected, 'ghost') :
        button('+ 담기', 'add', index, 'secondary', picks.length < 5)}
    </article>`
  }
  function draw() {
    const list = groups[kind]
    const start = page * pageSize
    const end = Math.min(list.length, start + pageSize)
    root.innerHTML = `<div class="stack">
      ${tabStrip(kinds, kind)}
      <section class="panel">
        <div class="between"><h2>${kinds[kind]} ${amount(list.length)}건</h2>
          <small class="mono">${list.length ? start + 1 : 0}~${end}</small></div>
        ${hint(explain[kind] + ' 세 탭에서 마음에 드는 다섯 장을 담으세요.')}
        ${list.slice(start, end).map((s, i) => renderItem({ ...s, kind }, start + i)).join('')}
        <div class="between mx-pager">
          ${button('이전', 'prev', '', 'ghost', page > 0)}
          <span class="mono">${page + 1} / ${Math.max(1, Math.ceil(list.length / pageSize))}</span>
          ${button('다음', 'next', '', 'ghost', end < list.length)}
        </div>
      </section>
      <div class="mx-basket panel">
        <div class="between"><strong>내 선점 목록 ${picks.length} / 5</strong>
          ${button('5선 발행', 'publish', '', 'primary', picks.length === 5)}</div>
        <div class="mx-slots">${Array.from({ length: 5 }, (_, i) => picks[i] ?
          `<button type="button" data-move="remove" data-value="${i}" aria-label="${h(picks[i].name)} 빼기">${h(picks[i].name)} ×</button>` :
          `<span>${shortNumber(i + 1)}</span>`).join('')}</div>
      </div>
    </div>`
  }
  function publish(shared, award) {
    const title = shared ? '공유받은 선점 5선' : '내 선점 포트폴리오 5선'
    root.innerHTML = `<section class="panel stack mx-reveal">
      <h2>${title}</h2><p>${h(data.week)} 측정 주 · 질문에 따라 달라지는 AI의 관심</p>
      ${award?.nc ? `<strong class="bright">첫 발행 +${award.nc} NC</strong>` : ''}
      <div>${picks.map((s, i) => renderItem(s, i, true)).join('')}</div>
      ${button(shared ? '내 목록으로 편집' : '목록 수정', 'edit')}
    </section>`
    const url = new URL(location.pathname, location.origin)
    url.searchParams.set('w', data.week)
    for (const p of picks) url.searchParams.append('pick', [p.kind, p.q, p.id].join('|'))
    const lines = picks.map((s, i) => {
      const comparison = s.other ? `${questionName(data, s)} ${s.n}/${s.d} → ${questionName(data, s.other)} ${s.other.n}/${s.other.d}` :
        `${questionName(data, s)} · ${summary(s)}`
      return `${i + 1}. ${s.name} · ${comparison}`
    })
    ctx.finish({ title, subtitle: 'AI가 다르게 본 후보들', lines, url: url.href,
      text: `${title} · ${data.week} 측정 주\n${lines.join('\n')}` })
  }
  onMove(ctx, async (move, value) => {
    if (move === 'publish') {
      const { award } = await ctx.act('publish', { picks: picks.map(({ id, q, kind }) => ({ id, q, kind })) })
      publish(false, award)
      root.scrollIntoView({ block: 'start' })
      return
    }
    if (move === 'tab') {
      kind = value
      page = 0
    }
    if (move === 'prev') page--
    if (move === 'next') page++
    if (move === 'add' && picks.length < 5) picks.push({ ...groups[kind][Number(value)], kind })
    if (move === 'remove') picks.splice(Number(value), 1)
    if (move === 'edit') {
      ctx.finish(null)
      history.replaceState(null, '', location.pathname)
    }
    draw()
    if (['prev', 'next', 'edit'].includes(move)) root.scrollIntoView({ block: 'start' })
  })
  if (incoming.length && picks.length === 5 && list.searchParams.get('w') === data.week) publish(true)
  else {
    if (incoming.length) ctx.notify('측정 주가 달라졌어요. 이번 주에도 남은 항목만 담았어요.')
    draw()
  }
}

export function mount(ctx) {
  return { toto, auction, futures, arbitrage }[ctx.game](ctx)
}
