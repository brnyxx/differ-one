import { action, h, modelBadges, sourceLinks } from './common.js'
import { aiMark, aiName } from '../ai.js'
import { icon, illustration } from '../art.js'
import { sceneFrame } from './art.js'
import { byGame } from './games.js'
import { obsessed, pick, searchCards, shortNumber, shuffle, topics } from './data.js'
import { forecast, odds, opportunities, watchWallet } from './market.js'

const amount = (n) => n.toLocaleString('ko-KR')
const fmt = (n) => Number(n.toFixed(2))
const yes = (ok) => ok ? '' : ' disabled'
const sign = (n) => n > 0 ? '+' : ''
const balanceText = (net) => `${sign(net)}${amount(net)} NC`
const change = (net) => net === 0 ? '포인트는 그대로예요' : `${amount(Math.abs(net))} NC가 ${net > 0 ? '늘었어요' : '줄었어요'}`
const shortage = (cost, nc) => cost > nc ? `${amount(cost - nc)} NC 부족` : ''
const button = (label, key, value = '', kind = 'secondary', enabled = true) =>
  action(label, `data-move="${key}" data-value="${h(value)}"${yes(enabled)}`, kind)
const choice = (label, key, value, active, enabled = true) =>
  `<button type="button" class="choice mx-choice" data-move="${key}" data-value="${h(value)}" aria-pressed="${active}"${yes(enabled)}>${label}</button>`
const questionName = (data, s) => data.bySlug.get(s.q)?.label || s.label || ''
const question = (data, s) => h(questionName(data, s))
const counts = (s) => `<b class="mono bright">${s.n}/${s.d}회</b>`
const labels = ['A', 'B', 'C', 'D']
const hint = (message) => `<p class="tiny muted">${message}</p>`
const receipt = (spent, payout, bonus = 0) =>
  hint(`쓴 포인트 ${amount(spent)} NC · 받은 포인트 ${amount(payout + bonus)} NC${bonus ? ' (도장 보너스 ' + bonus + ' NC 포함)' : ''}`)
const proof = (s) => `<div class="mx-proof">${sourceLinks(s)}${s.otherQ
  ? `<a href="https://www.genrank.com/ko-kr/q/${encodeURIComponent(s.otherQ)}" target="_blank" rel="noopener noreferrer">이 답이 나온 질문</a>` : ''}</div>`
const slip = (data, s) => `<div class="mx-line">
  <div class="between"><strong>${h(s.name)}</strong>${counts(s)}</div>
  ${hint(`${question(data, s)} · ${s.n ? modelBadges(s) : '이 질문에선 한 번도 추천하지 않았어요.'}`)}${proof(s)}</div>`

function chips(stake, values, available, cap) {
  const max = Math.min(available, cap)
  const options = [...new Set([...values, ...(max >= values[0] ? [max] : [])])].sort((a, b) => a - b)
  return `<div class="mx-chips" role="group" aria-label="사용할 게임 포인트(NC)">
    ${options.map((n) => choice(`${n} NC`, 'stake', n, n === stake, n <= available)).join('')}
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
    const payout = Math.round(stake * rareOdds)
    const label = index < 0 ? '먼저 카드를 한 장 골라요' :
      practice ? `${labels[index]} 선택 · 정답 보기` : shortage(stake, ctx.pass.nc) || `${labels[index]}로 결정 · ${stake} NC 사용`
    root.innerHTML = `<div class="stack">
      <section class="mx-tote panel stack">
        <div class="between"><span class="mx-kicker">${h(topics[q.topic])} · ${mode}</span>
          <small>${streak ? streak + '일 연속 정답' : '네 장 중 한 장 선택'}</small></div>
        <h2>${h(q.text)}</h2>
        <p>${practice ? 'AI가 한두 번만 추천한 답을 찾아보세요.' : 'AI가 실제로 추천한 답을 골라요. 한 장은 다른 질문에서 가져온 함정이에요.'}</p>
        <div class="grid2 mx-targets">${deal.rows.map((s, i) =>
          choice(`<span class="between"><b>${labels[i]}</b>
            ${i === deal.special && boost ? '<b class="gold">★ ×1.2</b>' : ''}${i === index ? icon('check', 19) : ''}</span>
            <strong>${h(s.name)}</strong>`, 'pick', i, index === i)).join('')}
        </div>
        ${hint('카드별 추천 횟수 · 0회(함정), 1~2회, 4~11회, 14회 이상')}
        ${boost ? hint('어제도 맞혔어요! 오늘 ★ 카드로 맞히면 보상이 1.2배로 늘어요. 쓴 포인트의 24배까지 받을 수 있어요.') : ''}
      </section>
      <section class="mx-spend panel stack">
        ${practice ? '' :
          `<div class="between"><h3>사용할 포인트</h3><small>보유 ${amount(ctx.pass.nc)} NC</small></div>
          ${chips(stake, [10, 30, 50, 100], ctx.pass.nc, 200)}
          <p class="mx-example">함정을 고르면 ${stake} NC를 잃어요. AI가 한 번만 추천한 답이면 ${amount(payout)} NC를 받아 <strong>${amount(payout - stake)} NC가 늘어요.</strong></p>`}
        ${button(label, 'bet', '', 'primary', index >= 0 && (practice || stake <= ctx.pass.nc))}
        ${hint(practice ? '연습해도 포인트와 연속 정답 기록은 그대로예요. 한국 시간으로 자정부터 다시 실전이에요.' : '드문 답일수록 보상이 커요. 하루 한 판만 포인트를 써요. 그다음부터는 무료로 연습해요.')}
      </section>
    </div>`
  }
  function reveal(res) {
    const s = res.rows[res.index]
    const trap = res.rows.find((row) => row.otherQ)
    const actual = data.signal(trap.id, trap.otherQ)
    const bonus = res.award?.bonus || 0
    const net = res.payout - res.stake + bonus
    const title = !s.n ? '앗, 함정을 골랐어요' :
      res.practice ? s.n <= 2 ? '연습 · 가장 드문 답을 찾았어요!' : `연습 · AI가 ${s.n}번 추천했어요` :
      `정답! AI가 ${s.n}번 추천했어요`
    const delta = res.practice ? 'NC 변화 없음' : change(net)
    const result = `${s.name} · ${s.n}/${s.d}회 · ${delta}`
    root.innerHTML = `<div class="panel stack mx-reveal">
      <div class="center"><h2>${title}</h2><p class="big ${s.n ? 'bright' : ''}">${delta}</p>
        ${res.practice ? '' : receipt(res.stake, res.payout, bonus)}
        ${res.bonus ? hint('연속 정답 보너스도 포함했어요.') : ''}</div>
      <p>함정은 <strong>${h(trap.name)}</strong>! ‘${question(data, trap)}’엔 없었지만
        ‘${question(data, { q: trap.otherQ })}’엔 ${actual ? actual.n + '회 ' : ''}나왔어요.</p>
      <div class="mx-results">${res.rows.map((row, i) => `<div class="mx-ticket ${i === res.index ? 'mx-highlight' : ''}">
        <div class="between"><strong>${labels[i]}${i === res.index ? ' · 내 선택' : ''}</strong><span class="mono gold">×${fmt(i === res.index ? res.multiplier : odds(row))}</span></div>
        ${slip(data, row)}</div>`).join('')}</div>
      ${hint('한국 시간으로 자정이 지나면 다시 도전할 수 있어요. 연습해도 포인트와 연속 정답 기록은 그대로예요.')}
      ${button('새 카드로 무료 연습하기', 'again')}
    </div>`
    ctx.finish({ title, subtitle: result, lines: res.rows.map((row, i) =>
      `${i === res.index ? '▶ ' : ''}${row.name}  ${row.n}/${row.d}회`), text: `${byGame.get(ctx.game).name} · ${title} · ${result}` })
  }
  watchWallet(ctx, () => {
    if (root.querySelector('[data-move="bet"]')) draw()
  })
  onMove(ctx, async (move, value) => {
    if (move === 'bet') {
      reveal(await ctx.act('bet', { ticket: deal.ticket, index, stake: deal.practice ? 0 : stake }))
      root.scrollIntoView({ block: 'start' })
      return
    }
    if (move === 'again') {
      deal = await ctx.act('start')
      ctx.finish(null)
      index = -1
      stake = 10
    }
    if (move === 'pick') index = Number(value)
    if (move === 'stake') stake = Number(value)
    draw()
    if (move === 'again') root.scrollIntoView({ block: 'start' })
  })
  draw()
}

const bidders = ['나', 'GPT봇', 'Claude봇', '네이버봇']
const saleLine = ({ lot, price, buyer, points }) =>
  `${buyer === null ? '아무도 사지 않음' : bidders[buyer] + ' ' + price + '칩'} · ${lot.name} ${lot.n}/${lot.d}회 · +${points}점`

async function auction(ctx) {
  const { root, data } = ctx
  let run = await ctx.act('inspect')
  function draw() {
    if (!run.ticket && !run.done) {
      const { sheet, x, y } = sceneFrame('auction')
      root.innerHTML = `<div class="panel stack mx-auction">
        <div class="mx-auction-cover">
          <svg viewBox="${x} ${y} 621 412" aria-hidden="true"><image href="/arcade/scenes-${sheet}.webp" width="1254" height="1254"/></svg>
          <div><span class="mx-kicker">카드 5장 · 상대 3명</span>
            <h2>내 예산 <strong>300칩</strong></h2>
            <p>가장 높은 값을 부른 쪽이 카드를 가져가요. AI가 드물게 추천한 카드일수록 점수가 높아요.</p></div>
        </div>
        <div class="mx-values" aria-label="AI 추천 횟수별 점수 예시">
          <span>1회 추천<b>24점</b></span><span>24회 추천<b>1점</b></span><span>0회 함정<b>0점</b></span>
        </div>
        <p>경매가 끝났을 때 총점이 가장 높으면 <strong>120 NC</strong>를 받아요. 입장료를 빼면 90 NC가 늘어요.</p>
        ${button(shortage(30, ctx.pass.nc) || '30 NC로 경매 시작', 'start', '', 'primary', ctx.pass.nc >= 30)}
        <details class="mx-rivals"><summary>상대의 전략과 동점 규칙</summary>
          ${hint('한 장씩 경매가 끝날 때마다 추천 횟수와 점수를 공개해요. 공동 1위여도 120 NC를 받아요. 모두 0점이면 우승자가 없어요.')}
          <div><strong>GPT봇</strong>AI가 자주 추천한 카드라면 비싸도 사요.</div>
          <div><strong>Claude봇</strong>드물게 나온 카드에 높은 값을 불러요.</div>
          <div><strong>네이버봇</strong>한글 이름과 국내 명소를 좋아해요.</div>
        </details>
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
        <p>내 점수 ${scores[0]}점 · 내가 산 카드 ${sales.filter((s) => s.buyer === 0).length}장</p>
        <strong>${change(net)}</strong>
        ${receipt(30, won ? 120 : 0, bonus)}
        ${hint('카드 한 장의 점수는 25에서 추천 횟수를 뺀 값이에요. 단, 추천이 0회인 함정 카드는 0점이에요.')}</section>` :
        `<section class="panel mx-lot stack">
          <div class="between"><span class="mx-kicker">경매 ${sales.length + 1} / 5</span>
            <span>내 예산 ${budgets[0]}칩</span></div>
          <div class="mx-lot-name">${illustration(data.bySlug.get(current.q).topic)}
            <div><small>${question(data, current)}</small><h2>${h(current.name)}</h2></div></div>
          <div class="mx-price">
            <span>${leader ? bidders[leader] + '이 부른 값' : '시작 가격'}</span><strong>${price}칩</strong>
          </div>
          <div class="grid3">
            ${[10, 30].map((n) => button(`${price + n}칩 부르기`, 'bid', n, n === 10 ? 'primary' : 'secondary', price + n <= budgets[0])).join('')}
            ${button('넘기기', 'bid', 0, 'ghost')}
          </div>
          ${hint(price + 10 > budgets[0] ? '칩이 모자라요. ‘넘기기’를 눌러 경매를 이어 가요.' : '상대가 10칩을 더 부르면 다시 값을 부를 수 있어요. 카드를 살 때만 칩을 써요.')}
        </section>`}
      ${sales.length ? `<section class="panel stack">
        <h3>누가 몇 점을 얻었을까요?</h3>
        ${sales.slice().reverse().map(({ lot, buyer, price, points }) => `<div class="mx-sale">
          <div class="between"><strong class="gold">${buyer === null ? '아무도 사지 않음' : bidders[buyer] + ' · ' + price + '칩'}</strong>
          <strong>${lot.n ? '+' + points + '점' : '함정 · 0점'}</strong></div>${slip(data, lot)}</div>`).join('')}
        </section>` : ''}
    </div>`
    if (done) ctx.finish({ title: result, subtitle: `내 경매 점수 ${scores[0]}점`,
      lines: sales.map(saleLine), text: `${byGame.get(ctx.game).name} · ${result}\n${sales.map(saleLine).join('\n')}` })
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
    <span>${counts(s)}<small>AI ${s.by.length}곳</small></span></button>`).join('') || hint('검색한 이름을 찾지 못했어요.')
}
const directions = { long: '늘어난다', short: '줄어든다', breakout: '다른 AI도' }
const prediction = (p, side) => side === 'breakout' ? 'AI 2곳 이상' :
  side === 'long' ? `${p.n + 1}회 이상` : p.n === 1 ? '0회' : `${p.n - 1}회 이하`
const tradeText = (p) => `${p.name} · ${p.n}/${p.d}회 → ${prediction(p, p.side)} 예상 · ${p.stake} NC`
const statusLabel = { open: '결과 기다리는 중', won: '맞혔어요', lost: '빗나갔어요', void: '포인트를 돌려 드렸어요' }
function closingText(p) {
  if (p.status === 'open') return hint(`${p.due} 기준으로 AI 추천 기록이 나오면 여기서 결과를 볼 수 있어요. 맞히면 포인트가 자동으로 들어와요.`)
  if (p.status === 'void') return hint(`다음 주 기록과 비교할 수 없어 ${amount(p.stake)} NC를 모두 돌려 드렸어요.`)
  const same = p.side !== 'breakout' && p.n === p.next.n
  const result = same ? '추천 횟수가 그대로여서 빗나갔어요.' : p.next.n === 0 ? '다음 주에는 AI가 이 답을 한 번도 추천하지 않았어요.' : ''
  return `<strong>${change(p.payout - p.stake)}</strong>
    ${result ? hint(result) : ''}${receipt(p.stake, p.payout)}`
}
const tradeTicket = (ctx, p) => ctx.finish({
  title: '다음 주 예측표', subtitle: tradeText(p),
  lines: [p.label, p.week + ' 기준', `${p.n}/${p.d}회 · AI ${p.ais}곳`, `${p.due} 기준으로 결과 확인`],
  text: `${p.label} · ${tradeText(p)} · ${p.due} 기준으로 결과 확인!`,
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
      pending.some((p) => p.id === s.id && p.q === s.q) ? '이미 예측했어요. 다른 답을 골라요' : ''
    const tabs = { live: '다음 주 예측', practice: '무료 연습', history: '내 기록 ' + positions.length }
    const caption = history ? `지난 기록 · ${history.week} → ${history.due}` : '연습 · 다음 주 기록은 무작위로 만들어요'
    const rule = side === 'breakout' ? '추천한 AI가 한 곳에서 두 곳 이상으로 늘면 쓴 포인트의 4배를 받아요.' :
      '맞히면 기본 1.3배에 추천 횟수 차이만큼 0.25배씩 더해요. 같은 횟수면 빗나가요.'
    const nextCount = s.n + (side === 'long' ? 1 : side === 'short' ? -1 : 0)
    const example = live && side && forecast({ ...s, stake, side }, { n: nextCount, ais: 2 })
    root.innerHTML = `<div class="stack">
      ${tabStrip(tabs, tab)}
      ${tab === 'history' ? `<section class="stack">
        ${opened ? '<h2 class="bright">‘내 기록’에 예측을 저장했어요.</h2>' : ''}
        ${!opened && summary?.week === data.week ? `<div class="panel stack">
          <h2>이번 주 예측 결과 <span class="bright">${balanceText(summary.payout - summary.stake)}</span></h2>
          <p>${summary.count}건 중 ${summary.won}건 정답 · ${summary.voided}건 포인트 반환</p>
          ${hint(`쓴 포인트 ${amount(summary.stake)} NC · 받은 포인트 ${amount(summary.payout)} NC(돌려받은 포인트 포함)`)}
        </div>` : ''}
        ${positions.length ? positions.map((p, i) => `<article class="panel stack mx-position">
          <div class="between"><small>${p.week} → ${p.due}</small><strong data-state="${h(p.status)}">${statusLabel[p.status]}</strong></div>
          <div class="between"><h3>${h(p.name)}</h3><b>${amount(p.stake)} NC</b></div>
          <p>${h(p.label)} · ${p.n}/${p.d}회 · AI ${p.ais}곳</p>
          <p>내 예상 <b>${prediction(p, p.side)}</b>${p.next ? `　실제 <b>${p.next.n}/${p.d}회 · AI ${p.next.ais}곳</b>` : ''}</p>
          ${closingText(p)}
          <div class="between">${proof(p)}${p.status === 'open' ? button('예측표 열기', 'ticket', i, 'ghost') : ''}</div>
        </article>`).join('') : '<p class="panel">아직 예측한 기록이 없어요. 무료 연습에서는 결과를 바로 볼 수 있어요.</p>'}
        ${hint('결과를 기다리는 예측과 최근 4주간 결과를 합쳐 40건까지 볼 수 있어요.')}
      </section>` : `<section class="panel stack mx-exchange">
        <div class="mx-quote">
          <div class="between"><span>${question(data, s)}</span>${live ? button('다른 답 고르기', 'find', '', 'ghost') : ''}</div>
          <div class="between"><h2>${h(s.name)}</h2><span class="mx-count"><b>${s.n}</b> / ${s.d}회</span></div>
          <div class="mx-strip" aria-label="${s.d}회 중 ${s.n}회">
            ${Array.from({ length: Math.min(s.d, 48) }, (_, i) => `<i class="${i < s.n ? 'mx-lit' : ''}"></i>`).join('')}
          </div>
          <div class="between"><small>${live ? data.week + ' 기준' : caption} · AI ${s.ais}곳이 추천</small>${proof(s)}</div>
        </div>
        ${outcome ? `<div class="mx-ticket">
          <h3>${outcome.payout ? '맞혔어요!' : '아깝게 빗나갔어요'}</h3>
          <p>내 예상 ${prediction(s, side)} · ${history ? '실제 기록' : '가상 결과'} ${s.next.n}회, AI ${s.next.ais}곳</p>
          <p>${fmt(outcome.multiplier)}배 · 연습할 때는 포인트가 그대로예요.</p>
        </div>${button('한 번 더 연습하기', 'newPractice', '', 'primary')}` : `<h3>다음 주에는 어떻게 바뀔까요?</h3>
        <div class="grid3 mx-predictions">
          ${Object.entries(directions).map(([id, label], i) =>
            choice(`<b>${['↑', '↓', '↗'][i]} ${label}</b><small>${id === 'long' && s.n === s.d ? '이미 최대' : id === 'breakout' && s.ais > 1 ? '이미 2곳 이상' : prediction(s, id)}</small>`, 'side', id, side === id,
              id === 'long' ? s.n < s.d : id !== 'breakout' || s.ais === 1)).join('')}
        </div>
        ${hint(side ? rule : s.ais === 1 ? '추천 횟수 대신 다른 AI도 추천할지 맞혀 봐도 돼요.' :
          '‘다른 AI도’는 AI 한 곳만 추천한 답일 때 고를 수 있어요.')}
        ${live ? `<div class="between"><h3>사용할 포인트</h3><small>보유 ${amount(ctx.pass.nc)} NC</small></div>
          ${chips(stake, [20, 50, 100, 200], ctx.pass.nc, 300)}
          ${example ? `<p class="mx-example">${side === 'breakout' ? 'AI 2곳 이상이 추천하면' : `예를 들어 ${nextCount}회가 되면`} ${example.payout} NC를 받아 <strong>${example.payout - stake} NC가 늘어요.</strong></p>` : ''}
          ${hint('틀리면 쓴 포인트를 잃어요. 질문이 빠지거나 전체 답변 수가 바뀌면 모두 돌려 드려요.')}` :
          hint('연습에서는 포인트를 쓰거나 받지 않아요.')}
        ${button(blocked || (!side ? '먼저 하나를 골라요' : live ? shortage(stake, ctx.pass.nc) || `${prediction(s, side)} 예상 · ${stake} NC 사용` :
          history ? '다음 주 기록 보기' : '가상 결과 보기'), live ? 'predict' : 'simulate', '', 'primary', !blocked && side && (!live || stake <= ctx.pass.nc))}
        ${hint('추천 횟수는 최근 4주간의 합계예요. 매주 가장 오래된 한 주를 빼고 새 기록을 더해요. 질문은 그대로인데 이 답만 빠지면 0회로 봐요.')}
        `}
      </section>
      ${live ? `<details class="panel mx-finder" open><summary>다른 답 찾기</summary>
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
    if (move === 'find') {
      const search = root.querySelector('[data-mx-query]')
      search.closest('details').open = true
      search.focus()
      search.scrollIntoView({ block: 'center' })
      return
    }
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

const kinds = { gap: '질문별 차이', solo: '한 AI만 추천', early: '2~4회 추천' }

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
    solo: 'AI 한 곳이 네 번 중 세 번 이상 추천한 답이에요. 다른 AI는 한 번도 추천하지 않았어요.',
    gap: '같은 카드라도 질문에 따라 추천 횟수가 달라져요. 두 질문의 추천 비율 차이가 큰 카드부터 볼 수 있어요.',
    early: 'AI가 2~4번 추천한 답 중 여러 AI가 고른 답부터 보여 드려요. ‘한 AI만 추천’에 있는 답은 뺐어요.',
  }
  let kind = groups.gap.length ? 'gap' : 'solo', page = 0
  const pageSize = 8
  function summary(s) {
    if (s.kind === 'solo') return `${aiName(s.by[0][0])}만 ${s.by[0][1]}회`
    if (!s.other) return `AI ${s.by.length}곳 · ${s.n}회`
    if (s.d === s.other.d) return `${s.n - s.other.n}회 차이`
    return `${Math.round(100 * s.n / s.d)}% 대 ${Math.round(100 * s.other.n / s.other.d)}%`
  }
  function renderItem(s, index, readOnly = false) {
    const selected = picks.findIndex((p) => p.id === s.id)
    return `<article class="mx-list-row">
      <span class="mx-rank">${index + 1}</span>
      <div>
        <div class="between"><strong>${h(s.name)}</strong>
          <b>${s.kind === 'solo' ? aiMark(s.by[0][0], 16) : ''}${h(summary(s))}</b></div>
        ${hint(`${h(topics[s.topic])} · ${question(data, s)} ${s.n}/${s.d}${s.other ? ` → ${question(data, s.other)} ${s.other.n}/${s.other.d}` : ''}`)}
        <div class="mx-proof">${sourceLinks(s)}${s.other ? `<a href="https://www.genrank.com/ko-kr/q/${encodeURIComponent(s.other.q)}" target="_blank" rel="noopener noreferrer">두 번째 질문</a>` : ''}</div>
      </div>
      ${readOnly ? '' : `<button type="button" data-move="${selected >= 0 ? 'remove' : 'add'}"
        data-value="${selected >= 0 ? selected : index}" aria-label="${h(s.name)} ${selected >= 0 ? '빼기' : '담기'}"
        aria-pressed="${selected >= 0}"${yes(selected >= 0 || picks.length < 5)}>${icon(selected >= 0 ? 'check' : 'plus', 18)}
        ${selected >= 0 ? '빼기' : '담기'}</button>`}
    </article>`
  }
  function draw() {
    const list = groups[kind]
    const start = page * pageSize
    const end = Math.min(list.length, start + pageSize)
    root.innerHTML = `<div class="stack">
      <div class="between"><h2>내가 발견한 다섯 장</h2>${ctx.pass.stamps.includes('arbitrage') ? '' : '<small class="mx-kicker">첫 저장 +40 NC</small>'}</div>
      <p>세 목록에서 마음에 드는 카드를 다섯 장 골라 담아요.</p>
      ${tabStrip(kinds, kind)}
      <section class="panel mx-list">
        <div class="between"><b>${kinds[kind]} ${amount(list.length)}건</b>
          <small>${list.length ? start + 1 : 0}~${end}</small></div>
        ${hint(explain[kind])}
        ${list.slice(start, end).map((s, i) => renderItem({ ...s, kind }, start + i)).join('')}
        <div class="between mx-pager">
          ${button('이전', 'prev', '', 'ghost', page > 0)}
          <span class="mono">${page + 1} / ${Math.max(1, Math.ceil(list.length / pageSize))}</span>
          ${button('다음', 'next', '', 'ghost', end < list.length)}
        </div>
      </section>
      <div class="mx-basket panel">
        <div class="between"><strong role="status">담은 카드 <b>${picks.length}</b> / 5</strong>
          ${button('다섯 장 저장하기', 'publish', '', 'primary', picks.length === 5)}</div>
        <div class="mx-slots">${Array.from({ length: 5 }, (_, i) => picks[i] ?
          `<button type="button" data-move="remove" data-value="${i}" aria-label="${h(picks[i].name)} 빼기">${h(picks[i].name)} ×</button>` :
          `<span>${shortNumber(i + 1)}</span>`).join('')}</div>
      </div>
    </div>`
  }
  function publish(shared, award) {
    const title = shared ? '친구가 고른 다섯 장' : '내가 고른 다섯 장'
    root.innerHTML = `<section class="panel stack mx-reveal">
      <h2>${title}</h2><p>${h(data.week)} 기준 · ${shared ? '마음에 드는 카드를 남기고 나머지를 바꿔 보세요.' : '목록을 저장했어요. 아래에서 친구에게 보낼 수 있어요.'}</p>
      ${award?.nc ? `<strong class="bright">첫 저장 +${award.nc} NC</strong>` : ''}
      <div>${picks.map((s, i) => renderItem(s, i, true)).join('')}</div>
      ${button(shared ? '내 취향대로 바꾸기' : '다시 고르기', 'edit')}
    </section>`
    const url = new URL(location.pathname, location.origin)
    url.searchParams.set('w', data.week)
    for (const p of picks) url.searchParams.append('pick', [p.kind, p.q, p.id].join('|'))
    const lines = picks.map((s, i) => {
      const comparison = s.other ? `${questionName(data, s)} ${s.n}/${s.d} → ${questionName(data, s.other)} ${s.other.n}/${s.other.d}` :
        `${questionName(data, s)} · ${summary(s)}`
      return `${i + 1}. ${s.name} · ${comparison}`
    })
    ctx.finish({ title, subtitle: '질문별 AI 추천 기록', lines, url: url.href, shareLabel: '다섯 장 공유',
      text: `${title} · ${data.week} 기준\n${lines.join('\n')}` })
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
    if (incoming.length) ctx.notify('AI 추천 목록이 바뀌어서 이번 주에도 있는 카드만 담았어요.')
    draw()
  }
}

export function mount(ctx) {
  return { toto, auction, futures, arbitrage }[ctx.game](ctx)
}
