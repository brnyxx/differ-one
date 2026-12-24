import { h, sourceLinks, action, sprite } from './common.js'
import { illustration, topicFrame } from '../art.js'
import { grades, kstDay, obsessed, searchCards, shortAI, shuffle, topics, unique } from './data.js'
import {
  attackToWin, attributes, chipTargets, drawRates, drawWeight, fandomReport, fight, floors, hands,
  packPrice, power, scoreHand, shards, watchWallet,
} from './market.js'

const count = (n) => n.toLocaleString('ko-KR')
const yes = (ok) => ok ? '' : ' disabled'
const fraction = (s) => `${s.n}/${s.d}`
const sub = (text) => `<p class="tiny muted">${text}</p>`
const q = (data, s) => h(data.bySlug.get(s.q)?.label || '')
const button = (label, move, value = '', kind = 'secondary', ok = true) =>
  action(label, `data-tcg="${move}" data-value="${h(value)}"${yes(ok)}`, kind)
const proof = (s) => `<span class="mx-proof">${sourceLinks(s)}</span>`
const activate = (ctx, callback) => {
  ctx.root.addEventListener('click', (e) => {
    const btn = e.target.closest('button[data-tcg]')
    if (btn && !btn.disabled) void ctx.busy(() => callback(btn.dataset.tcg, btn.dataset.value, btn))
  })
}
const oddsText = (pct) => pct > 0 && pct < 0.01 ? '<0.01%' : Number(pct.toFixed(2)) + '%'
const affinity = (c) => h(shortAI(c.ai))
const topicSign = { game: '✜', movie: '▶', outing: '✦', trip: '✈' }
const withPick = (game, id) => `/arcade/${game}?pick=${encodeURIComponent(id)}`

function collectorCard(c, attr, footer, selected = false) {
  return `<button type="button" class="tcg-card tcg-${c.grade}" ${attr} aria-pressed="${selected}">
    <span class="tcg-head"><b>${c.grade}</b><small>${h(topics[c.topic])}</small></span>
    <span class="tcg-mark" aria-hidden="true">${illustration(c.topic)}</span>
    <strong>${h(c.name)}</strong>
    <span class="tcg-foot">${footer}</span></button>`
}
function recorded(data, s) {
  return `<div class="tcg-source">
    <div class="between"><strong>${q(data, s)}</strong><b class="mono">${fraction(s)}회</b></div>
    ${sub(s.by.map(([name, n, d]) => `${h(shortAI(name))} ${n}/${d}`).join(' · '))}${proof(s)}
  </div>`
}
const overview = (data, card) => `<div class="stack">
  <div class="between"><h3>${h(card.name)}</h3><strong class="gold">${card.grade} · ${h(topics[card.topic])}</strong></div>
  ${sub(`${card.signals.length}개 질문에서 총 ${card.total}회 추천 · 가장 많이 고른 AI ${affinity(card)}`)}
  ${card.signals.map((s) => recorded(data, s)).join('')}</div>`

function cardArt(card) {
  return async (pen) => {
    const image = new Image()
    image.src = '/arcade/topics.webp'
    const decoded = await image.decode().then(() => true, () => false)
    const foil = pen.createLinearGradient(250, 500, 800, 1140)
    const colors = card.grade === 'UR' ? ['#9efcee', '#f5bcff', '#ffe796', '#a7e8ff'] :
      ['#ab91ff', '#cdceff', '#86ffd9']
    colors.forEach((color, i) => foil.addColorStop(i / (colors.length - 1), color))
    const line = (text, y, size, color = '#201e39') => {
      pen.fillStyle = color
      pen.font = `850 ${size}px "One", "Differ UI", sans-serif`
      pen.fillText(text, 540, y, 600)
    }
    pen.save()
    pen.textAlign = 'center'
    pen.fillStyle = foil
    pen.fillRect(200, 482, 680, 668)
    pen.fillStyle = '#191639'
    pen.fillRect(214, 496, 652, 640)
    pen.fillStyle = foil
    pen.fillRect(228, 510, 624, 452)
    line(card.grade, 616, 100)
    if (decoded) {
      const { x, y } = topicFrame(card.topic)
      pen.imageSmoothingEnabled = false
      pen.drawImage(image, x, y, 627, 627, 431, 630, 218, 218)
    } else line(topicSign[card.topic], 810, 154)
    line(card.name, 921, 54)
    line(`${topics[card.topic]}   /   ${shortAI(card.ai)}   /   ${fraction(card)}회`, 1030, 36, '#f0ebff')
    line(`공격 ${power(card).attack}     체력 ${power(card).hp}`, 1100, 37, '#99ffd6')
    pen.restore()
  }
}

function gacha(ctx) {
  const { data, root } = ctx
  let tab = new URLSearchParams(location.search).has('dex') || location.hash === '#dex' ? 'dex' : 'pack'
  let filter = '', topic = '', query = '', page = 0, latest = null, focus
  const packRates = [drawRates(data.cards, false), drawRates(data.cards, true)]
  let openings
  const owned = () => ctx.pass.cards.map((id) => data.byId.get(id)).filter(Boolean)
  const status = () => {
    const daily = ctx.pass.market?.daily
    const free = daily?.day === kstDay() ? 3 - daily.opened : 3
    return { free, booster: ctx.pass.boosters, shards: ctx.pass.shards }
  }
  const packTile = (red) => {
    const { free, booster } = status()
    const cost = red ? booster ? 0 : packPrice.red : free ? 0 : packPrice.normal
    const ur = packRates[red ? 1 : 0].find((r) => r.grade === 'UR')
    return `<button type="button" class="tcg-sealed ${red ? 'tcg-red' : ''}" data-tcg="open" data-cost="${cost}" data-value="${red ? 'red' : 'normal'}"${yes(ctx.pass.nc >= cost)}>
      <span class="tcg-wrapper">
        <b>${red ? 'BOOST' : 'BASIC'}</b>
        ${sprite('gacha', 82)}
        <span>${red ? '빨간 약 팩' : '일반 팩'}</span>
        <small>${red ? '흔한 N 제외' : '모든 등급'}<br>UR 확률 ${h(oddsText(ur.pct))}</small>
      </span>
      <strong>${cost ? cost + ' NC로 열기' : red ? '부스터권 1개로 열기' : '무료로 열기'}</strong>
      <small>${ctx.pass.nc < cost ? `${cost - ctx.pass.nc} NC 부족` : red ? `보유 부스터권 ${booster}개` : `오늘 무료 ${free}팩 남음`}</small>
    </button>`
  }
  const tabs = () => `<div class="mx-tabs">
    ${[['pack', '팩 열기'], ['dex', '내 도감 ' + count(owned().length)], ['trade', '파편 교환']].map(([id, label]) =>
      `<button class="choice" type="button" data-tcg="tab" data-value="${id}" aria-pressed="${id === tab}">${label}</button>`).join('')}</div>`
  function packPanel() {
    const last = ctx.pass.market?.latest
    return `<section class="panel stack">
      <div class="between"><h2>한 팩에 다섯 장</h2><span>게임 포인트 <b class="gold mono">${count(ctx.pass.nc)} NC</b></span></div>
      <p>등장한 질문마다 AI 답변 24개 중 딱 한 번씩만 나온 카드가 최고 등급 <strong class="gold">UR</strong>이에요. 두 질문에서 각각 <strong class="gold">1/24</strong>씩 나와도 UR이에요.</p>
      ${sub('팩을 누르면 바로 열려요. UR 확률은 카드 한 장 기준이에요.')}
      <div class="grid2 tcg-packs">${packTile(false)}${packTile(true)}</div>
      ${sub(`일반 팩은 매일 3팩까지 무료, 이후 한 팩에 ${packPrice.normal} NC예요. 한국 시간 자정에 다시 채워져요.`)}
      ${sub(`같은 카드를 또 뽑으면 파편이 돼요. 파편 ${packPrice.redeem}개로 새 UR 한 장을 받을 수 있어요.`)}
      <details class="tcg-info"><summary>등급과 한 장당 뽑기 확률</summary>
        <table><thead><tr><th>등급</th><th>일반</th><th>빨간 약</th><th>중복 파편</th></tr></thead>
          <tbody>${grades.map((g, i) => `<tr><th>${g}</th>${packRates.map((r) =>
            `<td>${h(oddsText(r[i].pct))}</td>`).join('')}<td>+${shards[g]}</td></tr>`).join('')}</tbody>
        </table>
        ${sub('어떤 질문에서 한 AI가 3회 이상, 나머지 AI가 0회 추천한 카드는 SSR이에요. 그 외에는 가장 많이 나온 질문을 기준으로 1회는 UR, 2~3회는 SR, 4~11회는 R, 12회 이상은 N이에요.')}
        ${sub('일반 팩은 여러 질문의 추천 횟수 합이 클수록 잘 나와요. 빨간 약 팩은 N을 빼고, 가장 많이 나온 질문의 추천 횟수가 작을수록 잘 나와요. 같은 팩에서도 같은 카드가 나올 수 있어요.')}
        ${sub(`빨간 약 팩은 부스터권 한 개를 먼저 써요. 부스터권이 없으면 한 팩에 ${packPrice.red} NC예요.`)}
      </details>
      ${last?.week === data.week && last.pulls.every((p) => data.byId.has(p.id))
        ? button('최근에 뽑은 카드 다시 보기', 'latest', '', 'ghost') : ''}
    </section>`
  }
  function exchange() {
    const { shards: dust } = status()
    const have = new Set(ctx.pass.cards)
    return `<section class="panel stack">
      <h2>파편 ${packPrice.redeem}개로 새 UR 받기</h2>
      <p>중복 카드에서 모은 파편을 써요. 주제를 누르면 아직 없는 UR 카드 한 장을 무작위로 받아요.</p>
      <progress value="${Math.min(packPrice.redeem, dust)}" max="${packPrice.redeem}" aria-label="교환 파편"></progress>
      <strong class="bright">파편 ${count(dust)}개 · ${dust < packPrice.redeem ? `${packPrice.redeem - dust}개 더 모으면 교환할 수 있어요` : '교환할 주제를 골라요'}</strong>
      <div class="grid2">${Object.entries(topics).map(([id, label]) => {
        const n = data.cards.filter((c) => c.topic === id && c.grade === 'UR' && !have.has(c.id)).length
        return button(`${label} ${n ? 'UR 받기' : '· 수집 완료'}`, 'redeem', id, 'secondary', n && dust >= packPrice.redeem)
      }).join('')}</div>
    </section>`
  }
  function matches(have) {
    const pool = have.filter((c) => (!filter || c.grade === filter) && (!topic || c.topic === topic))
    const rows = searchCards(pool.reverse(), query, pool.length)
    const pages = Math.max(1, Math.ceil(rows.length / 15))
    page = Math.min(page, pages - 1)
    return `<div class="between tcg-count" tabindex="-1">
      <strong role="status">${rows.length ? `${filter || '보유 카드'} ${count(rows.length)}장` : '조건에 맞는 카드가 없어요.'}</strong>
      ${filter || query || topic ? button('조건 지우기', 'clear', '', 'ghost') : ''}
    </div>
    ${rows.length ? `<div class="tcg-grid">${rows.slice(page * 15, page * 15 + 15)
      .map((c) => collectorCard(c, `data-tcg="card" data-value="${h(c.id)}"`, fraction(c), c.id === focus)).join('')}</div>` :
      sub('다른 이름을 찾거나 주제와 등급을 바꿔 보세요.')}
    ${pages > 1 ? `<div class="between">${button('이전', 'page', -1, 'ghost', page > 0)}
      ${page + 1} / ${pages}${button('다음', 'page', 1, 'ghost', page + 1 < pages)}</div>` : ''}`
  }
  function collection() {
    const have = owned()
    return `<section class="panel stack">
      <div class="between"><h2>내 도감</h2><strong class="mono bright">${count(have.length)} / ${count(data.cards.length)}</strong></div>
      <div class="tcg-progress">
        ${grades.map((g) => {
          const current = have.filter((c) => c.grade === g).length
          const total = data.cards.filter((c) => c.grade === g).length
          return `<button type="button" data-tcg="filter" data-value="${g}" class="tcg-${g}" aria-pressed="${filter === g}">
            <b>${g}</b><meter value="${current}" min="0" max="${Math.max(1, total)}" aria-label="${g} 수집 수"></meter>
            <small>${current}/${total}</small></button>`
        }).join('')}
      </div>
      ${have.length ? `
      ${sub('등급을 누르면 해당 등급만 보여요. 카드 속 숫자는 가장 자주 추천된 질문에서 나온 횟수예요. 카드를 눌러 질문별 기록을 확인하세요.')}
      <div class="tcg-find" role="search" aria-label="내 도감">
        <input id="dex-name" type="search" autocomplete="off" value="${h(query)}" maxlength="80"
          placeholder="이름·초성 찾기" aria-label="보유 카드 이름 또는 초성" aria-controls="dex-results">
        <select id="dex-topic" aria-label="보유 카드 주제" aria-controls="dex-results">
          <option value="">모든 주제</option>
          ${Object.entries(topics).map(([k, name]) => `<option value="${k}"${k === topic ? ' selected' : ''}>${name}</option>`).join('')}
        </select>
      </div>
      <div class="stack" id="dex-results">${matches(have)}</div>
      ${sub('이번 주 목록에 없는 카드도 보유 기록에는 남아요.')}` : `<p>이번 주 도감에 카드가 없어요. 한 팩을 열면 다섯 장을 뽑아요.</p>
        ${button('카드 팩 고르기', 'tab', 'pack', 'primary')}`}
    </section>`
  }
  // Replacing the search input during composition breaks Hangul input.
  function findCards(event) {
    if (event.target.id === 'dex-name') query = event.target.value
    else if (event.target.id === 'dex-topic') topic = event.target.value
    else return
    focus = null
    page = 0
    root.querySelector('#dex-results').innerHTML = matches(owned())
    root.querySelector('[data-tcg-focus]')?.remove()
    ctx.finish(null)
  }
  root.addEventListener('input', findCards)
  function reveal() {
    const { pulls, kind, cost, free, voucher } = latest
    const all = pulls.map(({ id }) => data.byId.get(id))
    const caption = kind === 'redeem' ? `파편 ${packPrice.redeem}개로 UR 교환` :
      free ? '일반 팩 · 무료' : voucher ? '빨간 약 팩 · 부스터권 사용' : `${cost} NC 사용`
    const newCards = pulls.filter((p) => !p.dust).length
    const dust = pulls.reduce((n, p) => n + p.dust, 0)
    return `<section class="panel stack">
      <div class="between"><h2>새 카드 ${newCards}장${dust ? ` · 파편 +${dust}` : ''}</h2>
        <small>${caption}</small></div>
      <div class="tcg-grid ${kind === 'redeem' ? 'tcg-single' : ''}" data-flips>${all.map((c, i) =>
        collectorCard(c, `data-tcg="card" data-value="${h(c.id)}"`, pulls[i].dust ? '파편 +' + pulls[i].dust : '새 카드',
          c.id === focus)).join('')}</div>
      ${dust ? sub(`중복 ${pulls.length - newCards}장이 파편으로 바뀌었어요. 지금까지 모은 파편은 ${count(ctx.pass.shards)}개예요.`) : ''}
      ${sub('카드를 누르면 아래에 질문별 추천 기록이 나와요.')}
      <div class="grid2"><a class="secondary" href="/arcade/gacha?dex=1">내 도감 보기</a>
        <a class="primary" href="${withPick('battle', focus)}">이 카드로 배틀 →</a></div>
    </section>`
  }
  function draw(flip = false) {
    openings = ctx.pass.market?.openings || 0
    const card = data.byId.get(focus)
    root.innerHTML = `<div class="stack">${tabs()}${latest ? reveal() :
      tab === 'pack' ? packPanel() : tab === 'dex' ? collection() : exchange()}
      ${card ? `<section class="panel stack" data-tcg-focus tabindex="-1">
        ${!latest ? `<div class="between">${button('← 도감으로', 'return', '', 'ghost')}
          <a class="primary" href="${withPick('battle', card.id)}">이 카드로 배틀 →</a></div>` : ''}
        ${overview(data, card)}</section>` : ''}
    </div>`
    if (flip) root.querySelector('[data-flips]')?.classList.add('tcg-flip')
    if (!card) return ctx.finish(null)
    const red = latest?.kind === 'red'
    const total = data.cards.reduce((t, c) => t + drawWeight(c, red), 0)
    const prob = latest && latest.kind !== 'redeem' && total ?
      ` · 한 장당 ${(100 * drawWeight(card, red) / total).toFixed(4)}%` : ''
    const title = `${card.grade} · ${card.name}`
    const subtitle = `${data.bySlug.get(card.q).label} ${fraction(card)}회${prob}`
    ctx.finish({ title, subtitle, draw: cardArt(card), nextUrl: withPick('battle', card.id),
      text: `역전 도감에 ${title} 수집! ${subtitle}` })
  }
  watchWallet(ctx, () => { if (!latest) draw() })
  activate(ctx, async (move, value, btn) => {
    if (move === 'return') {
      const selected = root.querySelector('.tcg-card[aria-pressed=true]')
      selected?.focus({ preventScroll: true })
      selected?.scrollIntoView({ block: 'center' })
      return
    }
    if (move === 'tab' || move === 'clear') {
      if (move === 'tab') tab = value
      latest = null
      page = 0
      filter = topic = query = ''
      focus = null
    }
    if (move === 'open' || move === 'redeem' || move === 'latest') {
      if (move === 'latest') latest = ctx.pass.market.latest
      else {
        btn.classList.add('tcg-tearing')
        try {
          const offer = move === 'redeem' ? { kind: 'redeem', topic: value } :
            { kind: value, expectedCost: Number(btn.dataset.cost) }
          const tear = move === 'open' && matchMedia('(prefers-reduced-motion: no-preference)').matches
          const [result] = await Promise.all([
            ctx.act('open', { ...offer, openings }), tear && new Promise((resolve) => setTimeout(resolve, 310)),
          ])
          latest = result
        } finally {
          btn.classList.remove('tcg-tearing')
        }
      }
      const best = latest.pulls.slice().sort((a, b) =>
        grades.indexOf(data.byId.get(b.id).grade) - grades.indexOf(data.byId.get(a.id).grade))
      focus = best[0].id
      draw(true)
      return
    }
    if (move === 'card') focus = value
    if (move === 'filter') {
      filter = value === filter ? '' : value
      page = 0
      focus = null
    }
    if (move === 'page') {
      page += Number(value)
      focus = null
    }
    draw()
    if (move === 'card') {
      const info = root.querySelector('[data-tcg-focus]')
      info?.focus({ preventScroll: true })
      info?.scrollIntoView({ block: 'nearest' })
    }
    if (move === 'clear') root.querySelector('#dex-name')?.focus()
    if (move === 'filter') root.querySelector(`[data-tcg="filter"][data-value="${value}"]`)?.focus({ preventScroll: true })
    if (move === 'page') {
      const heading = root.querySelector('.tcg-count')
      heading?.focus({ preventScroll: true })
      heading?.scrollIntoView({ block: 'start' })
    }
  })
  draw()
}

const fighter = (c) => {
  const { attack, hp } = power(c)
  return `${affinity(c)}<span class="tcg-power"><span>공격 ${attack}</span><span>체력 ${hp}</span></span>`
}
function battleCard(c, attr, selected = false) {
  return collectorCard(c, attr, fighter(c), selected)
}
const battleLine = (data, f) =>
  `${f.floor + 1}층 ${f.won ? '승' : '패'} · ${data.byId.get(f.id).name} vs ${data.byId.get(f.opponent).name}`
const combatRules = () => `<details class="tcg-info"><summary>어떤 카드가 유리할까요?</summary>
  <p>추천이 드물수록 공격이 세요. 25에서 이 카드가 나온 질문 중 가장 적은 추천 횟수를 빼요. 1회면 공격력은 24예요.</p>
  <p>여러 질문에 나온 카드는 오래 버텨요. 기본 체력 6에 질문 하나마다 4씩 더해요.</p>
  <p>카드에 적힌 AI는 이 카드를 가장 많이 추천한 AI예요. 화살표 바로 다음 AI를 상대할 때 공격력이 1.3배가 돼요.</p>
  <p class="bright">${attributes.join(' → ')} → ${attributes[0]}</p>
  <p>양쪽이 동시에 공격해요. 상대 체력을 먼저 0으로 만들면 이겨요. 동시에 쓰러지면 공격력이 높은 쪽, 공격력도 같으면 시작 체력이 낮은 쪽이 이겨요. 둘 다 같으면 내 승리예요.</p>
</details>`

async function battle(ctx) {
  const { data, root } = ctx
  let run = await ctx.act('inspect')
  const home = ctx.pass.cards.map((id) => data.byId.get(id)).filter(Boolean)
  const borrowed = run.rentals.map((id) => data.byId.get(id))
  const team = unique(home.length < 5 ? [...borrowed, ...home] : [...home, ...borrowed])
  const strength = (c) => power(c).hp + power(c).attack
  const auto = (home.length >= 5 ? home : team).slice().sort((a, b) => strength(b) - strength(a)).slice(0, 5).map((c) => c.id)
  const pick = new URLSearchParams(location.search).get('pick')
  const invited = home.find((c) => c.id === pick)
  if (invited) team.unshift(...team.splice(team.indexOf(invited), 1))
  const best = invited ? [invited.id, ...auto.filter((id) => id !== invited.id).slice(0, 4)] : auto
  let draft = best.slice(), page = 0
  function buildTeam() {
    const start = page * 10
    const pages = Math.max(1, Math.ceil(team.length / 10))
    return `<div class="panel stack">
      <div class="between"><h2>출전 카드 ${draft.length}/5장</h2><strong class="bright">무료 도전</strong></div>
      <p>층마다 보스보다 먼저 <strong>두 번</strong> 이기세요. 1층부터 차례로 ${floors.map((floor) => floor.prize).join(' → ')} NC를 받아요.</p>
      <div class="row tcg-team">${draft.map((id) => {
        const name = h(data.byId.get(id).name)
        return `<button type="button" class="ghost" data-tcg="draft" data-value="${h(id)}" aria-label="${name} 출전 카드에서 빼기">${name} ×</button>`
      }).join('')}</div>
      ${button(draft.length === 5 ? '이 다섯 장으로 1층 도전' : `아래에서 ${5 - draft.length}장 더 고르세요`, 'start', '', 'primary', draft.length === 5)}
      <div class="between"><h3>출전 카드 바꾸기</h3><div class="row">${button('자동 선택', 'best', '', 'ghost')}
      ${borrowed.length === 5 && home.length >= 5 ? button('대여 5장 선택', 'borrow', '', 'ghost') : ''}</div></div>
      ${sub(invited && draft.includes(invited.id) ? `‘${h(invited.name)}’ 카드가 들어 있어요. ×로 빼고 다른 카드를 고를 수 있어요.` :
        '위에서 ×를 눌러 빼고 아래에서 새 카드를 고르세요. 대여 카드도 무료예요.')}
      <div class="tcg-grid tcg-draft">
        ${team.slice(start, start + 10).map((c) => battleCard(c,
          `data-tcg="draft" data-value="${h(c.id)}" ${run.rentals.includes(c.id) ? 'data-rental' : ''}${yes(draft.includes(c.id) || draft.length < 5)}`,
          draft.includes(c.id))).join('')}
      </div>
      ${pages > 1 ? `<div class="between">${button('이전', 'page', -1, 'ghost', page > 0)}
        ${page + 1} / ${pages}${button('다음', 'page', 1, 'ghost', page + 1 < pages)}</div>` : ''}
      ${combatRules()}
    </div>`
  }
  function lossHint(f) {
    const used = new Set(run.fights.filter((r) => r.floor === f.floor).map((r) => r.id))
    const boss = data.byId.get(f.opponent)
    const spare = run.cards.filter((id) => !used.has(id)).map((id) => data.byId.get(id))
      .find((c) => fight(c, boss).won)
    const need = attackToWin(f.fighters)
    const advice = spare ? `남겨 둔 ‘${h(spare.name)}’이라면 이 상대를 이길 수 있었어요.` :
      '다음에는 공격력 보너스를 받거나 체력이 높은 카드를 골라 보세요.'
    return `<p class="tiny" data-loss-hint>${f.tied ? '동시에 쓰러졌어요! ' : ''}${h(boss.name)}의 남은 체력 ${f.remaining[1]}/${f.fighters[1].hp} ·
      내 공격 ${f.fighters[0].attack}.
      ${need <= 31 ? `내 체력과 상대 공격력이 그대로라면 공격 ${need} 이상이 필요했어요.` : '이번 상대는 공격력만 높여서는 이기기 어려워요.'}
      ${advice}</p>`
  }
  function duelLog(f) {
    return `<section class="panel stack tcg-clash">
      <div class="between"><h3>${f.floor + 1}층 · ${f.turns}턴 ${f.won ? '승리!' : '패배'}</h3>
        ${f.floor < run.floor || (run.done && run.wins === 2) ? `<strong class="gold">+${floors[f.floor].prize} NC</strong>` : ''}
      </div>
      ${f.tied && f.won ? sub('동시에 쓰러져서 공격력과 시작 체력으로 승패를 가렸어요.') : ''}
      ${!f.won && !run.done ? lossHint(f) : ''}
      <div class="grid2">
        ${[f.id, f.opponent].map((id, i) => {
          const c = data.byId.get(id)
          const s = f.fighters[i]
          return `<div class="mx-ticket"><strong>${i ? '보스' : '나'} · ${h(c.name)}</strong>
            ${sub(`공격 ${s.attack}${s.boost ? ' (1.3배 적용)' : ''} · 남은 체력 ${f.remaining[i]}/${s.hp}`)}
            <meter min="0" max="${s.hp}" value="${f.remaining[i]}" aria-label="${h(c.name)}의 남은 체력"></meter>
            ${proof(c.low)}</div>`
        }).join('')}
      </div>
    </section>`
  }
  function draw() {
    if (!run.cards) {
      root.innerHTML = buildTeam()
      return
    }
    const { floor, wins, losses, total, stampBonus, fights, done } = run
    const available = run.cards.filter((id) => !fights.some((f) => f.floor === floor && f.id === id))
    const boss = data.byId.get(run.opponent)
    const rival = boss ? attributes.indexOf(shortAI(boss.ai)) : -1
    const counter = rival >= 0 && attributes[(rival + attributes.length - 1) % attributes.length]
    const title = done ? wins === 2 ? '3층 보스 격파!' : `${floor + 1}층 도전 종료` :
      `${floor + 1}층 · ${floors[floor].title}`
    root.innerHTML = `<div class="stack">
      <section class="panel stack tcg-arena">
        <div class="between"><h2>${title}</h2><strong class="gold">${wins}승 ${losses}패</strong></div>
        <div class="tcg-steps">${floors.map((level, i) =>
          `<div class="${i === floor ? 'tcg-here' : ''}">${i + 1}층 · ${level.prize} NC</div>`).join('')}</div>
        ${done ? `<p class="center big bright">총 획득 +${total + stampBonus} NC</p>
          ${stampBonus ? sub(`층 보상 +${total} · 도장 보너스 +${stampBonus} NC`) : ''}
          ${wins === 2 ? '<p>세 층을 모두 통과했어요! <a href="/arcade/gacha?dex=1">내 도감 보기</a></p>' : lossHint(fights.at(-1))}` :
          `<div class="tcg-boss"><div>${sprite('battle', 62)}</div>
            <div><h3>보스 카드 · ${h(boss.name)}</h3><span>${fighter(boss)}</span>
              <meter value="${power(boss).hp}" min="0" max="${power(boss).hp}" aria-label="보스 체력"></meter></div>
            ${proof(boss.low)}</div>
          <p><strong>내 카드 한 장을 누르면 바로 싸워요.</strong> 한 번 쓴 카드는 다음 층에서 다시 쓸 수 있어요.</p>
          ${counter ? sub(`이번 상대에게는 <strong class="bright">${counter} 카드</strong>의 공격력이 1.3배가 돼요.`) : ''}
          <div class="tcg-grid tcg-hand">${available.map((id) => {
            const card = data.byId.get(id)
            return battleCard(card, `data-tcg="duel" data-value="${h(id)}"${shortAI(card.ai) === counter ? ' data-boost' : ''}`)
          }).join('')}</div>
          ${combatRules()}`}
      </section>
      ${!done && fights.length ? duelLog(fights.at(-1)) : ''}
      ${fights.length > 1 ? `<details class="panel tcg-info"><summary>전체 전투 기록 · ${fights.length}전</summary>
        ${done ? duelLog(fights.at(-1)) : ''}
        ${fights.map((f) => `<div class="tcg-source">
          <p>${h(battleLine(data, f))}</p>${proof(data.byId.get(f.id).low)}</div>`).join('')}</details>` : ''}
    </div>`
    if (done) {
      const lines = fights.map((f) => battleLine(data, f)).slice(-8)
      ctx.finish({ title, subtitle: `층 보상 ${total} NC`, lines, retryLabel: '출전 카드 다시 고르기',
        text: `1/24 카드 배틀 · ${title}\n${lines.join('\n')}` })
    }
  }
  activate(ctx, async (move, value) => {
    if (move === 'best') draft = best.slice()
    if (move === 'borrow') {
      draft = run.rentals.slice()
      page = Math.floor(home.length / 10)
    }
    if (move === 'draft') draft = draft.includes(value) ? draft.filter((id) => id !== value) : [...draft, value]
    if (move === 'page') page += Number(value)
    if (move === 'start') run = await ctx.act('start', { cards: draft, ticket: run.ticket })
    if (move === 'duel') run = await ctx.act('duel', { id: value, ticket: run.ticket })
    draw()
    if (move === 'start' || run.done || (move === 'draft' && draft.length === 5)) root.scrollIntoView({ block: 'start' })
    else if (move === 'duel') root.querySelector('.tcg-clash')?.scrollIntoView({ block: 'nearest' })
  })
  draw()
}

const pokerGuide = () => `<details class="tcg-info"><summary>카드 조합(족보)과 점수 계산법</summary>
  <p>한 장의 기본 점수는 25에서 추천 횟수를 뺀 값이에요. 고른 카드의 기본 점수를 모두 더하고 아래 보너스를 더한 뒤 배수를 곱해요.</p>
  ${sub('카드에 AI 이름이 적혀 있으면 그 AI만 추천했다는 뜻이에요. 같은 AI 이름이 두 장이면 숫자가 달라도 한 쌍이에요.')}
  ${hands.map(([title, bonus, mult, rule]) => `<div class="tcg-source">
    <div class="between"><strong>${title}</strong><span class="mono gold">+${bonus}칩 · ${mult}배</span></div>${sub(rule)}
  </div>`).join('')}
  ${sub('차집합 표시는 같은 주제의 기준 질문에는 등장하지 않은 후보예요. 예를 들어 한국 명작에는 들었지만 천만 관객 목록에서는 빠진 영화예요.')}
</details>`

async function poker(ctx) {
  const { data, root } = ctx
  let run = await ctx.act('inspect'), chosen = []
  function draw() {
    if (!run.ticket && !run.done) {
      root.innerHTML = `<section class="panel stack">
        <div class="between"><h2>같은 숫자 두 장부터 찾아요</h2>${sprite('poker', 62)}</div>
        <p>카드 숫자는 AI가 추천한 횟수예요. <strong>숫자가 작을수록</strong> 기본 점수가 커요. 8장 중 2~5장을 골라 목표 점수를 채우세요.</p>
        <div class="tcg-demo"><span>1회</span><span>1회</span><strong>한 쌍이면 30칩 더하고 2배<br>(24 + 24 + 30) × 2 = 156칩</strong></div>
        <p>목표는 ${chipTargets.join(' → ')}칩이에요. 라운드마다 세 번까지 카드를 바꿀 수 있어요.</p>
        ${sub('세 라운드를 모두 통과하면 150 NC를 받아요. 입장료를 빼면 130 NC가 늘어요. 통과할 때 누적 5,000칩 이상이면 50 NC를 더 받아요.')}
        ${button(ctx.pass.nc >= 20 ? '20 NC로 여덟 장 받기' : `${20 - ctx.pass.nc} NC 부족`, 'start', '', 'primary', ctx.pass.nc >= 20)}
        ${pokerGuide()}
      </section>`
      return
    }
    const { hand, round, total, records, done, discards } = run
    const target = chipTargets[round]
    const selected = chosen.map((i) => hand[i])
    const preview = scoreHand(selected)
    const enough = chosen.length >= 2 && preview.score >= target
    const title = done && (records.at(-1).clear ? '3라운드 돌파!' : `${round + 1}라운드에서 종료`)
    const submit = chosen.length < 2 ? '두 장부터 제출' : enough ? '목표 달성 · 제출' : '목표 미달 · 종료'
    const bonus = run.award?.bonus || 0
    const net = done ? run.reward + bonus - 20 : 0
    root.innerHTML = `<div class="stack">
      <section class="panel stack tcg-felt">
        <div class="between">
          <h2>${done ? title : `${round + 1}라운드 · 목표 ${target}칩`}</h2>
          <strong class="gold mono">누적 ${count(total)}칩</strong>
        </div>
        ${done ? `<div>
          <h3 class="gold">${records.at(-1).title} · ${records.at(-1).clear ? '목표 달성' : (target - records.at(-1).score) + '칩 부족'}</h3>
          <p>${run.best ? '내 주간 최고 기록! ' : ''}순변화 ${net > 0 ? '+' : ''}${net} NC</p>
          ${sub(`입장료 20 NC · 총 지급 ${run.reward + bonus} NC${bonus ? ' (도장 보너스 ' + bonus + ' NC 포함)' : ''}`)}
          </div>
          <div data-tcg-board></div>` :
          `<div aria-live="polite" class="tcg-preview">
            <div class="tcg-slots">${Array.from({ length: 5 }, (_, i) =>
              `<span>${selected[i] ? selected[i].n + '회' : '·'}</span>`).join('')}</div>
            <strong class="${enough ? 'bright' : ''}">${!chosen.length ? '2~5장을 골라요. 숫자나 AI 이름이 같으면 한 쌍!' : chosen.length === 1 ? `기본 ${preview.base}칩 · 한 장 더 골라 보세요.` :
              `${preview.title} · (${preview.base} + ${preview.bonus}) × ${preview.multiplier} = ${count(preview.score)}칩`}</strong>
          </div>
          <div class="tcg-poker">${hand.map((s, i) => {
            const on = chosen.includes(i)
            return `<button type="button" class="tcg-pip" data-tcg="select" data-value="${i}" aria-pressed="${on}"${yes(on || chosen.length < 5)}>
              <span>${h(topics[s.topic])}${s.corner && s.n > 3 ? ' · 차집합' : ''}</span>
              <b>${s.n}<small>회</small></b><strong>${h(s.name)}</strong>
              <small>${s.by.length === 1 ? h(shortAI(s.by[0][0])) : 'AI ' + s.by.length + '곳'}</small></button>`
          }).join('')}</div>
          <div class="grid2">${button(discards ? `${chosen.length ? chosen.length + '장 ' : ''}교체 · ${discards}회 남음` : '교체 기회 소진', 'discard', '', 'secondary', chosen.length && discards)}
            ${button(submit, 'submit', '', enough ? 'primary' : 'danger', chosen.length >= 2)}</div>
          ${chosen.length >= 2 && !enough ? hintRisk(target - preview.score) :
            sub('선택한 카드를 다시 누르면 빠져요. 교체하면 선택한 카드만 새로 받아요.')}
          ${selected.length ? `<div class="tcg-selected">${selected.map((s) =>
            `<span>${h(s.name)} · ${q(data, s)} <b>${fraction(s)}회</b></span>`).join('')}</div>` : ''}
          ${pokerGuide()}`}
      </section>
      ${records.length ? `<details class="panel tcg-info"><summary>제출한 카드 조합과 질문 원문 · ${records.length}회</summary>
      ${records.slice().reverse().map((record) => `<section class="stack">
        <div class="between"><h3>${record.title} · ${record.clear ? '통과' : '미달'}</h3>
          <b>${count(record.score)} / ${record.target}칩</b></div>
        ${sub(`(기본 ${record.base} + 보너스 ${record.bonus}) × ${record.multiplier}`)}
        ${record.cards.map((s) => `<div class="tcg-source">
          <p>${h(s.name)} · ${q(data, s)} ${fraction(s)}회</p>${proof(s)}</div>`).join('')}
      </section>`).join('')}</details>` : ''}
    </div>`
    if (done) {
      const lines = records.map((record, i) =>
        `${i + 1}라운드 ${record.title} ×${record.multiplier} · ${count(record.score)}칩`)
      ctx.finish({ title, subtitle: `추천 숫자 포커 · ${count(total)}칩`, lines,
        text: `추천 숫자 포커 ${count(total)}칩! ${title}\n${lines.join('\n')}` })
      void ctx.board().then((board) => {
        const target = root.querySelector('[data-tcg-board]')
        if (target) target.innerHTML = `<details class="tcg-info"><summary>이번 주 TOP 10</summary>${board.map((row, i) =>
          `<div class="between tcg-source ${row.me ? 'bright' : ''}"><strong>${i + 1}. ${h(row.name)}</strong>
          <span>${count(row.score)}칩</span></div>`).join('')}</details>`
      }).catch(() => ctx.notify('기록을 불러오지 못했어요.'))
    }
  }
  function hintRisk(short) {
    return `<p class="gold tiny">${short}칩 부족해요. 그대로 제출하면 이번 판이 끝나요.</p>`
  }
  watchWallet(ctx, () => { if (!run.ticket && !run.done) draw() })
  activate(ctx, async (move, value) => {
    if (move === 'select') {
      const i = Number(value)
      chosen = chosen.includes(i) ? chosen.filter((index) => index !== i) : [...chosen, i]
    } else {
      run = await ctx.act(move, { ticket: run.ticket, indices: chosen })
      chosen = []
    }
    draw()
    if (move === 'select') root.querySelector(`[data-tcg="select"][data-value="${value}"]`)?.focus({ preventScroll: true })
    if (move === 'submit' || move === 'start') root.scrollIntoView({ block: 'start' })
  })
  draw()
}

function fandom(ctx) {
  const { data, root } = ctx
  const suggestions = unique([
    ...shuffle(data.rows.filter(obsessed), Math.random).slice(0, 4),
    ...shuffle(data.rows.filter((s) => s.n >= 20), Math.random).slice(0, 4),
  ]).map((s) => data.byId.get(s.id))
  const reportUrl = (card) => {
    const url = new URL(location.pathname, location.origin)
    if (card) {
      url.searchParams.set('id', card.id)
      url.searchParams.set('w', data.week)
    }
    return url.href
  }
  function results(query) {
    const needle = query.trim()
    const rows = needle ? searchCards(data.cards, needle) : suggestions
    return rows.length ? `${sub(needle ? '이름을 눌러 AI별 추천 횟수를 확인하세요.' : '아래에서 하나를 골라도 돼요.')}
      <div class="grid2 tcg-search-results">${rows.map((c) =>
        `<button type="button" class="choice" data-tcg="issue" data-value="${h(c.id)}">
          <small>${h(topics[c.topic])}</small><strong>${h(c.name)}</strong></button>`).join('')}</div>` :
      `<p>이번 주 목록에 일치하는 이름이 없어요. 다른 표기나 초성으로 찾거나, 추천 기록 없이 이름만 담은 카드를 만들 수 있어요.</p>
        ${button('내가 쓴 이름으로 카드 만들기', 'unknown', needle, 'primary')}`
  }
  function search() {
    ctx.finish(null)
    root.innerHTML = `<div class="panel stack">
      <h2>내 최애를 가장 많이 추천한 AI는?</h2>
      <p>좋아하는 영화, 게임, 나들이 장소나 여행지를 골라 성적표를 만들어 보세요.${ctx.pass.stamps.includes('fandom') ? '' : ' 처음 만들면 40 NC를 받아요.'}</p>
      <label class="mx-search">${count(data.cards.length)}장 중 이름이나 초성으로 찾기
        <input type="search" maxlength="48" data-tcg-search placeholder="예) 기생충 또는 ㄱㅅㅊ" autocomplete="off"></label>
      <div data-results class="stack">${results('')}</div>
    </div>`
  }
  function issue(card, name, award) {
    const title = card ? '내 최애 성적표' : '나만의 최애 카드'
    const report = card && fandomReport(data, card)
    const nextUrl = card ? withPick('fingerprint', card.id) : undefined
    const leaders = report && report.leaders.map((ai) => shortAI(ai.name)).join(' · ')
    const tied = report && report.leaders.length > 1
    const headline = !card ? '이번 주 측정 목록 밖에서 발견한 나만의 취향' :
      report.guardian ? `${leaders}만 추천했어요 · ${card.total}회` :
      `${tied ? '공동 ' : ''}최다 추천 · ${leaders} ${tied ? '각 ' : ''}${report.totals[0].total}회`
    const rank = report && `${topics[card.topic]} ${count(report.size)}장 중 추천이 적은 순으로 ${report.tied > 1 ? '공동 ' : ''}${count(report.rank)}위${report.tied > 1 ? ' · 같은 순위 ' + count(report.tied) + '장' : ''}`
    root.innerHTML = `<div class="stack">
      <section class="tcg-certificate panel stack">
        <div class="between"><span class="mx-kicker">${title}</span>${sprite('fandom', 56)}</div>
        <h2>${h(name)}</h2><p class="bright" data-tcg-leaders>${h(headline)}</p>
        ${report ? `<div class="between">
          <strong class="gold">${card.signals.length}개 질문에서 총 ${card.total}회 추천</strong>
          <span>${report.ignored ? `AI ${report.ignored}곳은 0회` : '모든 AI가 추천'}</span></div>
          ${sub(h(rank))}
          <div class="tcg-ais">${report.totals.map((ai) => `<div>
            <div class="between"><strong>${h(ai.name)}</strong><b class="${ai.total ? 'bright' : 'muted'}">
              ${report.leaders.includes(ai) ? (tied ? '공동 최다 · ' : '최다 · ') : ''}${ai.total}회</b></div>
            <meter min="0" max="${Math.max(1, report.totals[0].total)}" value="${ai.total}" aria-label="${h(ai.name)} 언급 수"></meter>
          </div>`).join('')}</div>
          ${sub('막대 길이는 가장 많이 추천한 AI를 기준으로 비교해요.')}
          <a href="${nextUrl}" class="primary" data-fingerprint>두 장 더 골라 취향 지문 만들기 →</a>` :
          sub('이번 측정 자료로는 AI의 추천 횟수를 확인할 수 없어요. 공유 주소에는 검색어가 들어가지 않아요.')}
        ${award?.nc ? `<strong class="bright">첫 카드 완성 +${award.nc} NC</strong>` : ''}
        ${button('다른 최애 찾기', 'search')}
      </section>
      ${card ? `<section class="panel stack"><h3>어떤 질문에 나왔을까?</h3>
        ${card.signals.map((s) => recorded(data, s)).join('')}</section>` : ''}
    </div>`
    const lines = report ? [headline, ...report.totals.map((ai) => `${ai.name}   ${ai.total}회`),
      rank] : [headline, data.week + ' 측정 주']
    ctx.finish({ title, subtitle: name, lines, nextUrl, shareLabel: card ? '성적표 공유' : '최애 카드 공유',
      text: `내 최애 ‘${name}’ · ${headline}`, url: reportUrl(card) })
  }
  root.addEventListener('input', (e) => {
    if (e.target.matches('[data-tcg-search]')) root.querySelector('[data-results]').innerHTML = results(e.target.value)
  })
  activate(ctx, async (move, value) => {
    if (move === 'search') {
      history.replaceState(null, '', location.pathname)
      search()
      root.querySelector('input').focus()
      return
    }
    const card = move === 'issue' && data.byId.get(value)
    const { award } = await ctx.act('issue', card ? { id: value } : { query: value })
    issue(card, card ? card.name : value, award)
    root.scrollIntoView({ block: 'start' })
  })
  const params = new URLSearchParams(location.search)
  const shared = data.byId.get(params.get('id'))
  if (params.has('id') && !shared) ctx.notify('이번 주 목록에 없는 최애예요. 다른 이름을 찾아보세요.')
  else if (shared && params.has('w') && params.get('w') !== data.week)
    ctx.notify('새 측정 자료가 도착했어요. 이번 주 결과를 보여드려요.')
  if (shared) issue(shared, shared.name)
  else search()
}

export function mount(ctx) {
  return { gacha, battle, poker, fandom }[ctx.game](ctx)
}
