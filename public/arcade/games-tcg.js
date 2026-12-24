import { h, sourceLinks, action, aiBadge } from './common.js'
import { aiIcon, aiMark, aiName } from '../ai.js'
import { icon, illustration } from '../art.js'
import { tokenIcon, wordmark } from './art.js'
import { byGame } from './games.js'
import { loadImage } from './share.js'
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
const affinity = (c) => aiBadge(c.ai)
const topicSign = { game: '✜', movie: '▶', outing: '✦', trip: '✈' }
const withPick = (game, id) => `/arcade/${game}?pick=${encodeURIComponent(id)}`

// One stable illustration per card, shared by the pack, team and exported image.
const suits = { outing: [1, 2, 4, 7], movie: [3, 6, 8], game: [5, 9], trip: [0, 10, 11] }
function cardFigure(card) {
  const options = suits[card.topic]
  let index = 0
  for (const letter of card.id) index = (index * 31 + letter.codePointAt(0)) % options.length
  return options[index]
}
const frame = (index) => ({ x: index % 4 * 362, y: Math.floor(index / 4) * 362 })
function artist(index) {
  const { x, y } = frame(index)
  return `<svg class="tcg-figure" viewBox="${x} ${y} 362 362" width="72" height="72" aria-hidden="true">
    <image href="/arcade/questions.webp" width="1448" height="1086"/></svg>`
}

function collectorCard(c, attr, footer, selected = false) {
  return `<button type="button" class="tcg-card tcg-${c.grade}" ${attr} aria-pressed="${selected}">
    <span class="tcg-head"><b>${c.grade}</b><span class="tcg-mark">${illustration(c.topic)}<small>${h(topics[c.topic])}</small></span></span>
    ${artist(cardFigure(c))}
    <strong>${h(c.name)}</strong>
    <span class="tcg-foot">${footer}</span></button>`
}
function recorded(data, s) {
  return `<div class="tcg-source">
    <div class="between"><strong>${q(data, s)}</strong><b class="mono">${fraction(s)}회</b></div>
    ${sub(s.by.map(([name, n, d]) => aiBadge(name, 16, `${aiName(name)} ${n}/${d}`)).join(' · '))}${proof(s)}
  </div>`
}

const gradeName = { N: '12회 이상', R: '4~11회', SR: '2~3회', SSR: '한 AI 3+', UR: '딱 1회' }
function rarityNote(data, card) {
  const solo = card.signals.find(obsessed)
  if (solo) return `‘${q(data, solo)}’에서 ${aiBadge(solo.by[0][0])}만 ${solo.n}번 추천해서 SSR이에요.`
  if (card.grade === 'UR') return card.signals.length === 1
    ? `‘${q(data, card)}’에 대한 AI 답변 ${card.d}개 중 딱 한 번만 나와서 UR이에요.`
    : `이 카드가 나온 질문은 ${card.signals.length}개예요. 질문마다 AI가 딱 한 번씩만 추천해서 UR이에요.`
  const top = card.signals.find((s) => s.n === card.max)
  return `‘${q(data, top)}’에서 가장 자주 나왔어요. AI가 ${top.d}번 중 ${top.n}번 추천해서 ${card.grade} 등급이에요.`
}

function overview(data, card, probability, fromPack) {
  const { attack, hp } = power(card)
  const index = attributes.indexOf(shortAI(card.ai))
  const target = attributes[(index + 1) % attributes.length]
  return `<div class="tcg-summary tcg-${card.grade}">
      ${artist(cardFigure(card))}
      <div><span>${card.grade} · ${topics[card.topic]}</span>
        <h3 id="tcg-card-name">${h(card.name)}</h3>
        <p>${rarityNote(data, card)}</p></div>
    </div>
    <dl class="tcg-stats">
      <div><dt>공격력</dt><dd>${attack}</dd></div>
      <div><dt>체력</dt><dd>${hp}</dd></div>
      <div><dt>대표 AI</dt><dd>${affinity(card)}</dd></div>
    </dl>
    <div class="grid2 tcg-use">
      ${fromPack ? '<a class="secondary" href="/arcade/gacha?dex=1">내 도감 보기</a>' :
        button('← 도감으로', 'return')}
      <a class="primary" href="${withPick('battle', card.id)}" aria-label="${h(card.name)} 카드로 AI와 대결">이 카드로 대결 ${icon('right', 16)}</a>
    </div>
    <details class="tcg-info"><summary>공격력과 체력은 어떻게 정해지나요?</summary>
      <p><b>공격력 ${attack}</b> · 한 번에 상대의 체력을 ${attack}만큼 깎아요. 이 카드가 나온 질문 중 가장 적은 추천 횟수를 25에서 빼요. <b>25 − ${card.min} = ${attack}</b></p>
      <p><b>체력 ${hp}</b> · 체력이 0이 되면 쓰러져요. 기본 체력 6에 이 카드가 나온 질문 하나당 4씩 더해요. <b>6 + ${card.signals.length} × 4 = ${hp}</b></p>
      <p><b>대표 AI</b> · 이 카드를 가장 많이 추천한 AI예요.${index >= 0 ?
        ` ${aiBadge(target)} 카드와 맞붙으면 공격력이 1.3배로 올라요. <b>${attack} → ${Math.round(attack * 1.3)}</b>` : ''}</p>
    </details>
    <details class="tcg-info tcg-recordings">
      <summary>질문 ${card.signals.length}개에서 총 ${card.total}회 추천</summary>
      ${probability ? sub(probability) : ''}
      ${card.signals.map((s) => recorded(data, s)).join('')}
    </details>`
}

function cardAttribution(pen, card, mark) {
  const topic = topics[card.topic] + '   /   '
  const label = `${aiName(card.ai)}   /   ${fraction(card)}회`
  pen.save()
  pen.fillStyle = '#505b6b'
  pen.font = '850 36px "One", "Differ UI", sans-serif'
  pen.textAlign = 'left'
  const lead = pen.measureText(topic).width
  const space = mark ? 44 : 0
  const width = lead + space + pen.measureText(label).width
  const scale = Math.min(1, 600 / width)
  pen.translate(540, 1010)
  pen.scale(scale, scale)
  pen.fillText(topic, -width / 2, 0)
  if (mark) {
    pen.imageSmoothingEnabled = true
    pen.drawImage(mark, lead - width / 2, -31, 36, 36)
  }
  pen.fillText(label, lead + space - width / 2, 0)
  pen.restore()
}

function cardArt(card) {
  return async (pen) => {
    const logo = aiIcon(card.ai)
    const [image, mark] = await Promise.all([
      loadImage('/arcade/questions.webp').catch(() => null),
      logo && loadImage(logo).catch(() => null),
    ])
    const ink = { N: '#49556c', R: '#2455df', SR: '#037954', SSR: '#6448bb', UR: '#925400' }[card.grade]
    const line = (text, y, size, color = '#171b24') => {
      pen.fillStyle = color
      pen.font = `850 ${size}px "One", "Differ UI", sans-serif`
      pen.fillText(text, 540, y, 600)
    }
    pen.save()
    pen.textAlign = 'center'
    pen.fillStyle = card.grade === 'UR' ? '#fff5d7' : '#f5f7fa'
    pen.beginPath()
    pen.roundRect(200, 482, 680, 668, 30)
    pen.fill()
    line(card.grade, 573, 64, ink)
    if (image) {
      const { x, y } = frame(cardFigure(card))
      pen.imageSmoothingEnabled = false
      pen.drawImage(image, x, y, 362, 362, 399, 592, 282, 282)
    } else line(topicSign[card.topic], 810, 154)
    line(card.name, 944, 54)
    cardAttribution(pen, card, mark)
    line(`공격 ${power(card).attack}     체력 ${power(card).hp}`, 1094, 39, ink)
    pen.restore()
  }
}

function gacha(ctx) {
  const { data, root } = ctx
  let tab = new URLSearchParams(location.search).has('dex') || location.hash === '#dex' ? 'dex' : 'pack'
  let filter = '', topic = '', query = '', page = 0, latest = null, focus
  let selectedSlot = 0, replay = false, refill
  const packRates = [drawRates(data.cards, false), drawRates(data.cards, true)]
  let openings
  const owned = () => ctx.pass.cards.map((id) => data.byId.get(id)).filter(Boolean)
  const status = () => {
    const daily = ctx.pass.market?.daily
    const free = daily?.day === kstDay() ? Math.max(0, 3 - (daily.opened || 0)) : 3
    return { free, booster: ctx.pass.boosters, shards: ctx.pass.shards }
  }
  const dailyLabel = () => `남은 무료 팩 ${status().free}개`
  const price = (red) => {
    const { free, booster } = status()
    if (red) return booster ? 0 : packPrice.red
    return free ? 0 : packPrice.normal
  }
  const urRate = (red) => oddsText(packRates[red ? 1 : 0].find((r) => r.grade === 'UR').pct)
  const packTile = (red) => {
    const cost = price(red)
    const needsReview = cost > 0 || red
    const label = cost ? `${cost} NC로 열기` : red ? '교환권 1개로 열기' : '무료로 5장 뽑기'
    return `<button type="button" class="tcg-sealed ${red ? 'tcg-red' : ''}"
      data-tcg="${needsReview ? 'review' : 'open'}" data-cost="${cost}" data-value="${red ? 'red' : 'normal'}"
      ${needsReview ? 'aria-haspopup="dialog"' : ''}${yes(ctx.pass.nc >= cost)}>
      <span class="tcg-wrapper">
        ${wordmark}
        ${artist(red ? 5 : 9)}
        <span>${red ? '희귀 팩' : '일반 팩'}</span>
        <small>${red ? 'N 등급 제외' : '모든 등급'} · 5장</small>
      </span>
      <span class="tcg-rate">한 장당 UR <b>${h(urRate(red))}</b></span>
      <strong>${label}</strong>
      <small>${ctx.pass.nc < cost ? `${cost - ctx.pass.nc} NC 부족` :
        !red ? '자정에 다시 3팩 무료' : cost ? '열기 전 비용 확인' : `교환권 ${status().booster}개 보유`}</small>
    </button>`
  }
  const tabs = () => `<div class="mx-tabs tcg-tabs" role="group" aria-label="카드 수집">
    ${[['pack', latest ? '팩 고르기' : '팩 열기'], ['dex', '내 도감 ' + count(owned().length)], ['trade', '조각 교환']].map(([id, label]) =>
      `<button class="choice" type="button" data-tcg="tab" data-value="${id}" aria-pressed="${!latest && id === tab}">${label}${id === 'trade' && ctx.pass.shards >= packPrice.redeem ?
        '<span class="tcg-dot"><span class="sr-only">교환 가능</span></span>' : ''}</button>`).join('')}</div>`
  function packPanel() {
    const last = ctx.pass.market?.latest
    return `<section class="panel stack tcg-shop">
      <div>
        <div class="between"><h2>${dailyLabel()}</h2><small>보유 <b>${count(ctx.pass.nc)} NC</b></small></div>
        ${sub(`일반 팩은 하루 3팩까지 무료예요. 그다음부터는 한 팩에 ${packPrice.normal} NC예요.`)}
      </div>
      <div class="grid2 tcg-packs">${packTile(false)}${packTile(true)}</div>
      <p class="tcg-rarity"><strong>UR</strong><span>이 카드가 나온 질문에서는 AI가 딱 한 번씩만 추천했어요. 두 질문에서 각각 24번 중 한 번씩 나와도 UR이에요.</span></p>
      <details class="tcg-info"><summary>등급별 확률과 중복 카드 교환 기준</summary>
        ${sub('한 장을 뽑을 때의 확률이에요. 한 팩에서 같은 카드가 또 나올 수도 있어요. 이미 가진 카드는 조각으로 바뀌어요.')}
        <table aria-label="한 장당 등급별 확률과 중복 카드 조각 수"><thead><tr><th>등급</th><th>일반 팩</th><th>희귀 팩</th><th>조각</th></tr></thead>
          <tbody>${grades.map((g, i) => `<tr><th scope="row" class="tcg-${g}">${g}</th>${packRates.map((r) =>
            `<td>${h(oddsText(r[i].pct))}</td>`).join('')}<td>+${shards[g]}</td></tr>`).join('')}</tbody>
        </table>
        ${sub('한 질문에서 AI 한 곳만 3번 이상 추천하고 나머지는 한 번도 추천하지 않으면 SSR이에요. 그 외에는 가장 자주 나온 질문을 기준으로 등급을 정해요. 1회는 UR, 2~3회는 SR, 4~11회는 R, 12회 이상은 N이에요.')}
        ${sub('일반 팩에서는 전체 추천 횟수가 많은 카드가 잘 나와요. 희귀 팩에서는 가장 자주 나온 질문에서도 추천 횟수가 적은 카드가 잘 나와요. N 등급은 나오지 않아요.')}
        ${sub('한국 시간으로 자정이 되면 일반 팩을 다시 3팩까지 무료로 열 수 있어요.')}
        ${sub(`희귀 팩을 열 때는 교환권 1개를 먼저 써요. 교환권이 없으면 한 팩에 ${packPrice.red} NC예요. 도장을 12개 모으면 교환권 1개를 받아요.`)}
        ${sub(`조각 ${packPrice.redeem}개를 모으면 아직 없는 UR 한 장과 교환할 수 있어요.`)}
      </details>
      ${last?.week === data.week && last.pulls.every((p) => data.byId.has(p.id))
        ? button('최근에 뽑은 카드 다시 보기', 'latest', '', 'ghost') : ''}
    </section>`
  }
  function exchange() {
    const { shards: dust } = status()
    const have = new Set(ctx.pass.cards)
    return `<section class="panel stack tcg-exchange">
      <h2>조각 ${packPrice.redeem}개로 새 UR 카드 받기</h2>
      <p>같은 카드를 또 뽑으면 조각을 받아요. 주제를 골라 조각을 쓰면 내 도감에 없는 UR 카드 한 장을 무작위로 받아요.</p>
      <div class="tcg-bank">
        <div class="between"><strong>내 조각 ${count(dust)}개</strong>
          <small>${dust < packPrice.redeem ? `${packPrice.redeem - dust}개 더 모으면 교환 가능` : '교환 가능'}</small></div>
        <progress value="${Math.min(packPrice.redeem, dust)}" max="${packPrice.redeem}" aria-label="조각 수집 진행률"></progress>
      </div>
      <div class="grid2">${Object.entries(topics).map(([id, label]) => {
        const n = data.cards.filter((c) => c.topic === id && c.grade === 'UR' && !have.has(c.id)).length
        return `<button class="choice" type="button" data-tcg="review" data-value="${id}" aria-haspopup="dialog"
          ${yes(n && dust >= packPrice.redeem)}>${illustration(id)}<span>${label}<small>${n ? `남은 UR ${count(n)}장` : '수집 완료'}</small></span></button>`
      }).join('')}</div>
      ${dust < packPrice.redeem ? button('팩 고르기', 'tab', 'pack') : ''}
    </section>`
  }
  function review(btn, value) {
    const trade = Object.hasOwn(topics, value)
    const red = value === 'red'
    const cost = trade ? packPrice.redeem : Number(btn.dataset.cost)
    const voucher = !trade && !cost
    const balance = trade ? ctx.pass.shards : voucher ? ctx.pass.boosters : ctx.pass.nc
    const amount = (n) => trade ? `조각 ${count(n)}개` : voucher ? `교환권 ${count(n)}개` : `${count(n)} NC`
    const title = trade ? `${topics[value]} UR 카드로 교환할까요?` : `${red ? '희귀' : '일반'} 팩을 열까요?`
    const dialog = document.createElement('dialog')
    dialog.className = 'tcg-confirm'
    dialog.setAttribute('aria-labelledby', 'tcg-confirm-title')
    dialog.setAttribute('aria-describedby', 'tcg-confirm-note tcg-balance')
    dialog.innerHTML = `<h2 id="tcg-confirm-title">${title}</h2>
      <p id="tcg-confirm-note">${trade ? '이 주제의 UR 카드 중 내 도감에 없는 한 장을 무작위로 받아요.' :
        `다섯 장을 뽑아요. 한 장을 뽑을 때 UR이 나올 확률은 ${h(urRate(red))}예요. 중복 카드는 조각으로 바뀌어요.`}</p>
      <div id="tcg-balance"><span><small>보유</small>${amount(balance)}</span> ${icon('arrow', 19)}
        <b><small>사용 후${trade || voucher ? '' : ' · 보상 제외'}</small>${amount(balance - (voucher ? 1 : cost))}</b></div>
      <div class="grid2">
        <button type="button" data-tcg="cancel" class="secondary" autofocus>취소</button>
        <button type="button" class="primary" data-tcg="${trade ? 'redeem' : 'open'}"
          data-value="${value}" data-cost="${cost}">${amount(voucher ? 1 : cost)} 사용</button>
      </div>`
    root.append(dialog)
    dialog.addEventListener('close', () => dialog.remove(), { once: true })
    dialog.showModal()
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
      .map((c) => collectorCard(c, `data-tcg="card" data-value="${h(c.id)}"`,
        `<span class="tcg-attributes"><span>공격 ${power(c).attack}</span><span>체력 ${power(c).hp}</span></span>`, c.id === focus)).join('')}</div>` :
      sub('다른 이름을 찾거나 주제와 등급을 바꿔 보세요.')}
    ${pages > 1 ? `<div class="between">${button('이전', 'page', -1, 'ghost', page > 0)}
      ${page + 1} / ${pages}${button('다음', 'page', 1, 'ghost', page + 1 < pages)}</div>` : ''}`
  }
  function collection() {
    const have = owned()
    const archived = ctx.pass.cards.length - have.length
    return `<section class="panel stack tcg-library">
      <div class="between"><h2>이번 주 내 도감</h2><strong class="mono bright">${count(have.length)} / ${count(data.cards.length)}장</strong></div>
      <div class="tcg-progress" role="group" aria-label="등급별로 모은 카드 보기">
        ${grades.map((g) => {
          const current = have.filter((c) => c.grade === g).length
          const total = data.cards.filter((c) => c.grade === g).length
          return `<button type="button" data-tcg="filter" data-value="${g}" class="tcg-${g}" aria-pressed="${filter === g}"
            aria-label="${g} ${total}장 중 ${current}장 수집. ${g} 카드만 보기"${yes(have.length)}>
            <b>${g}</b><span>${gradeName[g]}</span>
            <meter value="${current}" min="0" max="${Math.max(1, total)}" aria-label="${g} 수집 수"></meter>
            <small>${current}/${total}</small></button>`
        }).join('')}
      </div>
      ${have.length ? `
      ${sub(filter === 'SSR' ? '한 질문에서 AI 한 곳만 3회 이상 추천한 카드예요. 다른 AI의 추천은 0회예요.' :
        filter ? `가장 자주 나온 질문에서 AI가 ${gradeName[filter]} 추천한 카드예요.${filter === 'UR' ? '' : ' SSR은 따로 분류해요.'}` :
          '등급을 누르면 그 등급의 카드만 보여요. 카드를 누르면 공격력과 체력, AI 추천 기록을 볼 수 있어요.')}
      <div class="tcg-find" role="search" aria-label="내 도감">
        <input id="dex-name" type="search" autocomplete="off" value="${h(query)}" maxlength="80"
          placeholder="이름·초성 찾기" aria-label="보유 카드 이름 또는 초성" aria-controls="dex-results">
        <select id="dex-topic" aria-label="보유 카드 주제" aria-controls="dex-results">
          <option value="">모든 주제</option>
          ${Object.entries(topics).map(([k, name]) => `<option value="${k}"${k === topic ? ' selected' : ''}>${name}</option>`).join('')}
        </select>
      </div>
      <div class="stack" id="dex-results">${matches(have)}</div>` :
        `<div class="tcg-empty">${artist(6)}<h3>첫 팩을 열어 볼까요?</h3>
          <p>한 팩에 다섯 장! 모은 카드는 AI와 대결할 때 쓸 수 있어요.</p>
          ${button('카드 팩 고르기', 'tab', 'pack', 'primary')}</div>`}
      ${archived ? sub(`이번 주 목록에서 빠진 카드 ${count(archived)}장도 보유 기록에 남아 있어요.`) : ''}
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
    const caption = kind === 'redeem' ? `조각 ${packPrice.redeem}개 사용` :
      free ? '일반 팩 · 무료' : voucher ? '희귀 팩 · 교환권 사용' : `${kind === 'red' ? '희귀' : '일반'} 팩 · ${cost} NC 사용`
    const newCards = pulls.filter((p) => !p.dust).length
    const dust = pulls.reduce((n, p) => n + p.dust, 0)
    const rare = all.filter((c, i) => !pulls[i].dust && c.grade === 'UR').length
    const title = kind === 'redeem' ? '새 UR 카드 한 장!' : !newCards ? `조각 ${dust}개를 받았어요` :
      rare ? `새 카드 ${newCards}장 · UR ${rare}장 포함` : `새 카드 ${newCards}장을 모았어요`
    return `<section class="panel stack tcg-opened">
      <div class="between"><h2 tabindex="-1">${title}</h2>
        <small>${replay ? '최근 결과 · ' : ''}${caption}</small></div>
      <div class="tcg-grid ${kind === 'redeem' ? 'tcg-single' : ''}" data-flips>${all.map((c, i) =>
        collectorCard(c, `data-tcg="card" data-value="${h(c.id)}" data-slot="${i}"`,
          pulls[i].dust ? '조각 +' + pulls[i].dust : '새 카드', i === selectedSlot)).join('')}</div>
      ${dust ? sub(`이미 가진 카드 ${pulls.length - newCards}장이 조각 ${dust}개로 바뀌었어요. 이제 조각이 ${count(ctx.pass.shards)}개 있어요.`) :
        kind !== 'redeem' ? sub('카드를 누르면 공격력과 체력, AI 추천 기록을 볼 수 있어요.') : ''}
      <div class="between tcg-again">
        <small>${dailyLabel()}</small>
        ${ctx.pass.shards >= packPrice.redeem ? button('UR 카드 교환하기', 'tab', 'trade', 'ghost') :
          button('다른 팩 보기', 'tab', 'pack', 'ghost')}
      </div>
    </section>`
  }
  function draw(flip = false) {
    openings = ctx.pass.market?.openings || 0
    clearTimeout(refill)
    if ((tab === 'pack' || latest) && status().free < 3) {
      const midnight = Date.parse(kstDay() + 'T00:00:00+09:00') + 86400000
      refill = setTimeout(() => {
        const remaining = root.querySelector('.tcg-again small')
        if (remaining) remaining.textContent = dailyLabel()
        else if (!root.hasAttribute('aria-busy')) {
          root.querySelector('dialog[open]')?.close()
          draw()
          ctx.notify('이제 일반 팩을 다시 3팩까지 무료로 열 수 있어요.')
        }
      }, midnight - Date.now() + 100)
    }
    const card = data.byId.get(focus)
    const red = latest?.kind === 'red'
    const total = card && latest && latest.kind !== 'redeem' ? data.cards.reduce((t, c) => t + drawWeight(c, red), 0) : 0
    const prob = total ? (100 * drawWeight(card, red) / total).toFixed(4) + '%' : ''
    const chance = prob ? `${red ? '희귀' : '일반'} 팩에서 이 카드가 나올 확률은 한 장당 ${prob}예요.` : ''
    root.innerHTML = `<div class="stack tcg-collection">${tabs()}${latest ? reveal() :
      tab === 'pack' ? packPanel() : tab === 'dex' ? collection() : exchange()}
      ${card ? `<section class="panel stack" data-tcg-focus tabindex="-1" aria-labelledby="tcg-card-name">
        ${overview(data, card, chance, !!latest)}
      </section>` : ''}
    </div>`
    if (flip) {
      root.querySelector('[data-flips]').classList.add('tcg-flip')
      root.querySelector('.tcg-opened h2').focus({ preventScroll: true })
      root.scrollIntoView({ block: 'start' })
    }
    if (!card) return ctx.finish(null)
    const title = `${card.grade} · ${card.name}`
    const subtitle = `${data.bySlug.get(card.q).label} ${fraction(card)}회${prob ? ' · 한 장당 ' + prob : ''}`
    ctx.finish({ title, subtitle, draw: cardArt(card), nextUrl: withPick('battle', card.id), shareLabel: '이 카드 공유',
      text: `${byGame.get(ctx.game).name} · ${title} 수집! ${subtitle}` })
  }
  watchWallet(ctx, () => {
    const review = root.querySelector('dialog[open]')
    if (review) {
      review.close()
      ctx.notify('가진 포인트나 교환권, 조각 수가 달라졌어요. 다시 확인해 주세요.')
    }
    draw()
  })
  activate(ctx, async (move, value, btn) => {
    if (move === 'review') {
      if (value === 'normal' && !price(false)) {
        draw()
        return ctx.notify('이제 무료로 열 수 있어요. 일반 팩을 다시 골라 주세요.')
      }
      return review(btn, value)
    }
    if (move === 'cancel') return btn.closest('dialog').close()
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
      replay = move === 'latest'
      if (replay) latest = ctx.pass.market.latest
      else {
        const dialog = btn.closest('dialog')
        const tile = dialog ? root.querySelector(`[data-tcg="review"][data-value="${value}"]`) : btn
        dialog?.close()
        const text = tile.querySelector('strong')
        const label = text?.textContent
        if (text) text.textContent = '카드를 뽑고 있어요…'
        tile.classList.add('tcg-tearing')
        tile.setAttribute('aria-busy', 'true')
        try {
          const offer = move === 'redeem' ? { kind: 'redeem', topic: value } :
            { kind: value, expectedCost: Number(btn.dataset.cost) }
          const tear = move === 'open' && matchMedia('(prefers-reduced-motion: no-preference)').matches
          const [result] = await Promise.all([
            ctx.act('open', { ...offer, openings }), tear && new Promise((resolve) => setTimeout(resolve, 310)),
          ])
          latest = result
        } finally {
          tile.classList.remove('tcg-tearing')
          tile.removeAttribute('aria-busy')
          if (text) text.textContent = label
        }
      }
      // A duplicate in the same pack occupies its own slot but only grants pieces.
      const rank = (p) => grades.indexOf(data.byId.get(p.id).grade) + (p.dust ? 0 : grades.length)
      selectedSlot = latest.pulls.reduce((best, pull, i) => rank(pull) > rank(latest.pulls[best]) ? i : best, 0)
      focus = latest.pulls[selectedSlot].id
      draw(true)
      return
    }
    if (move === 'card') {
      focus = value
      if (latest) selectedSlot = Number(btn.dataset.slot)
    }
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
    if (move === 'tab') {
      root.querySelector(`.tcg-tabs [data-value="${tab}"]`)?.focus({ preventScroll: true })
      if (!btn.closest('.tcg-tabs')) root.scrollIntoView({ block: 'start' })
    }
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
  <p>AI가 드물게 추천한 카드일수록 공격이 세요. 두 질문에서 각각 1회, 3회 추천했다면 더 적은 1회를 기준으로 삼아요. 공격력은 25에서 1을 뺀 24예요.</p>
  <p>여러 질문에 나온 카드는 오래 버텨요. 기본 체력 6에 질문 하나당 4씩 더해요.</p>
  <p>카드에 적힌 AI는 이 카드를 가장 많이 추천한 AI예요. 화살표로 이어진 두 AI가 맞붙으면 앞쪽 카드의 공격력이 1.3배로 올라요. 예를 들어 ${aiName(attributes[0])} → ${aiName(attributes[1])}에서는 ${aiName(attributes[0])} 카드가 강해져요.</p>
  <p class="bright">${[...attributes, attributes[0]].map((name) => aiBadge(name)).join(' → ')}</p>
  <p>두 카드가 동시에 공격해요. 상대의 체력을 먼저 0으로 만들면 이겨요. 동시에 쓰러지면 공격력이 높은 쪽, 공격력도 같으면 처음에 체력이 더 낮았던 쪽이 이겨요. 둘 다 같으면 내가 이겨요.</p>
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
    return `<div class="panel stack tcg-roster">
      <div class="between"><h2>내 출전 카드 ${draft.length}/5장</h2><span class="mx-kicker">무료 도전</span></div>
      <p>층마다 보스와 최대 세 번 대결해요. 먼저 <strong>두 번 이기면</strong> 그 층을 통과해요.</p>
      <div class="tcg-team">${Array.from({ length: 5 }, (_, i) => {
        const card = data.byId.get(draft[i])
        if (!card) return `<span>${icon('plus', 18)}빈자리</span>`
        return `<button type="button" data-tcg="draft" data-value="${h(card.id)}" aria-label="${h(card.name)} 출전 카드에서 빼기">
          ${artist(cardFigure(card))}${icon('close', 14)}<span>${h(card.name)}</span></button>`
      }).join('')}</div>
      ${button(draft.length === 5 ? '이 다섯 장으로 1층 도전' : `아래에서 ${5 - draft.length}장 더 골라요`, 'start', '', 'primary', draft.length === 5)}
      ${sub(`한 층씩 통과할 때마다 차례로 ${floors.map((floor) => floor.prize).join(' → ')} NC를 받아요.`)}
      <div class="between tcg-switch"><h3>출전 카드 바꾸기</h3><div class="row">${button('자동 선택', 'best', '', 'ghost')}
      ${borrowed.length === 5 && home.length >= 5 ? button('5장 빌리기', 'borrow', '', 'ghost') : ''}</div></div>
      ${sub(invited && draft.includes(invited.id) ? `‘${h(invited.name)}’ 카드가 들어 있어요. ×를 누르면 빼고 다시 고를 수 있어요.` :
        '위에서 ×를 눌러 카드를 빼고 아래에서 새 카드를 골라요. 카드는 무료로 빌릴 수 있어요.')}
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
    const advice = spare ? `남겨 둔 ‘${h(spare.name)}’ 카드를 냈다면 이길 수 있었어요.` :
      '다음엔 공격력이 1.3배가 되는 카드나 체력이 높은 카드를 골라 보세요.'
    return `<p class="tiny" data-loss-hint>${f.tied ? '동시에 쓰러졌어요! ' : ''}${h(boss.name)}의 남은 체력 ${f.remaining[1]}/${f.fighters[1].hp} ·
      내 공격력 ${f.fighters[0].attack}.
      ${need <= 31 ? `내 체력과 상대의 공격력이 그대로라면 공격력이 ${need} 이상이어야 이겨요.` : '이번 상대는 공격력만 높여서는 이기기 어려워요.'}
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
          `<div class="${i === floor ? 'tcg-here' : ''}">${i < floor || (i === floor && wins === 2) ? icon('check', 15) : ''}${i + 1}층 · ${level.prize} NC</div>`).join('')}</div>
        ${done ? `<p class="center big bright">받은 포인트 ${total + stampBonus} NC</p>
          ${stampBonus ? sub(`대결 보상 +${total} NC · 도장 보너스 +${stampBonus} NC`) : ''}
          ${wins === 2 ? '<p>세 층을 모두 통과했어요! <a href="/arcade/gacha?dex=1">내 도감 보기</a></p>' : lossHint(fights.at(-1))}` :
          `<div class="tcg-boss">${artist(cardFigure(boss))}
            <div><small>상대 카드 · ${affinity(boss)}</small><h3>${h(boss.name)}</h3>
              <div class="tcg-power"><span>공격 ${power(boss).attack}</span><span>체력 ${power(boss).hp}</span></div>
              <meter value="${power(boss).hp}" min="0" max="${power(boss).hp}" aria-label="보스 체력"></meter></div>
            ${proof(boss.low)}</div>
          <div><h3>카드를 누르면 바로 대결해요</h3>
            ${counter ? sub(`이번엔 <strong class="bright">${aiBadge(counter)} 카드</strong>의 공격력이 1.3배가 돼요.`) : ''}</div>
          <div class="tcg-grid tcg-hand">${available.map((id) => {
            const card = data.byId.get(id)
            return battleCard(card, `data-tcg="duel" data-value="${h(id)}"${shortAI(card.ai) === counter ? ' data-boost' : ''}`)
          }).join('')}</div>
          ${sub('한 번 낸 카드는 다음 층부터 다시 쓸 수 있어요.')}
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
      ctx.finish({ title, subtitle: `대결 보상 ${total} NC`, lines, retryLabel: '출전 카드 다시 고르기',
        text: `${byGame.get(ctx.game).name} · ${title}\n${lines.join('\n')}` })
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
  <p>기본 점수는 카드마다 25에서 추천 횟수를 뺀 값이에요. 기본 점수와 보너스를 더한 뒤 조합에 따라 배수를 곱해요.</p>
  ${sub('카드에 AI 이름이 적혀 있으면 그 AI만 추천했다는 뜻이에요. 두 장에 같은 AI 이름이 적혀 있으면 숫자가 달라도 한 쌍이에요.')}
  ${hands.map(([title, bonus, mult, rule]) => `<div class="tcg-source">
    <div class="between"><strong>${title}</strong><span class="mono gold">+${bonus}칩 · ${mult}배</span></div>${sub(rule)}
  </div>`).join('')}
  ${sub('‘차집합’은 비슷한 두 질문 중 한쪽에만 나온 답이에요. 예를 들어 AI가 한국 명작으로는 추천했지만 천만 관객 영화로는 추천하지 않은 경우예요.')}
</details>`

async function poker(ctx) {
  const { data, root } = ctx
  let run = await ctx.act('inspect'), chosen = []
  function draw() {
    if (!run.ticket && !run.done) {
      root.innerHTML = `<section class="panel stack tcg-poker-start">
        <h2>숫자가 같은 카드 두 장을 찾아요</h2>
        <p>카드에 적힌 숫자는 AI가 추천한 횟수예요. 숫자가 작을수록 기본 점수가 높아요. 8장 중 2~5장을 골라 목표를 채워요.</p>
        <div class="tcg-demo">
          <div><span>1<small>회</small></span><span>1<small>회</small></span></div>
          <div><small>1회 카드 두 장으로</small><strong>156칩</strong><span>첫 목표 ${chipTargets[0]}칩 통과!</span></div>
        </div>
        ${sub('1회 카드는 한 장에 24칩이에요. 같은 숫자 한 쌍이라 30칩을 더한 뒤 두 배로 계산해요.')}
        <div class="tcg-steps">${chipTargets.map((n, i) => `<div class="${i === 0 ? 'tcg-here' : ''}">${i + 1}라운드<b>${n}칩</b></div>`).join('')}</div>
        ${button(ctx.pass.nc >= 20 ? '20 NC로 여덟 장 받기' : `${20 - ctx.pass.nc} NC 부족`, 'start', '', 'primary', ctx.pass.nc >= 20)}
        ${sub('세 라운드를 모두 통과하면 150 NC를 받아요. 입장료를 빼면 130 NC가 늘어요. 이때 총점이 5,000칩 이상이면 50 NC를 더 받아요.')}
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
    const submit = chosen.length < 2 ? '두 장 이상 골라요' : enough ? '목표 달성 · 제출' : '목표 미달 · 종료'
    const bonus = run.award?.bonus || 0
    const net = done ? run.reward + bonus - 20 : 0
    root.innerHTML = `<div class="stack">
      <section class="panel stack ${done ? 'tcg-finish' : 'tcg-felt'}">
        <div class="between">
          <h2>${done ? title : `${round + 1}라운드 · 목표 ${target}칩`}</h2>
          <strong class="gold mono">누적 ${count(total)}칩</strong>
        </div>
        ${done ? `<div>
          <h3 class="gold">${records.at(-1).title} · ${records.at(-1).clear ? '목표 달성' : (target - records.at(-1).score) + '칩 부족'}</h3>
          <p>${run.best ? '이번 주 내 최고 기록! ' : ''}입장료를 빼고 나니 ${net ? Math.abs(net) + ' NC가 ' + (net > 0 ? '늘었어요' : '줄었어요') : '잔액은 그대로예요'}.</p>
          ${sub(`입장료 20 NC · 받은 포인트 ${run.reward + bonus} NC${bonus ? ' (도장 보너스 ' + bonus + ' NC 포함)' : ''}`)}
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
              <small>${s.by.length === 1 ? aiBadge(s.by[0][0]) : 'AI ' + s.by.length + '곳'}</small></button>`
          }).join('')}</div>
          <div class="grid2">${button(discards ? `${chosen.length ? chosen.length + '장 ' : ''}교체 · ${discards}회 남음` : '교체 기회 없음', 'discard', '', 'secondary', chosen.length && discards)}
            ${button(submit, 'submit', '', enough ? 'primary' : 'danger', chosen.length >= 2)}</div>
          ${chosen.length >= 2 && !enough ? hintRisk(target - preview.score) :
            sub('다시 누르면 선택이 풀려요. ‘교체’를 누르면 고른 카드만 바뀌어요.')}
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
      const game = byGame.get(ctx.game).name
      ctx.finish({ title, subtitle: `${game} · ${count(total)}칩`, lines,
        text: `${game} ${count(total)}칩! ${title}\n${lines.join('\n')}` })
      void ctx.board().then((board) => {
        const target = root.querySelector('[data-tcg-board]')
        if (target) target.innerHTML = `<details class="tcg-info"><summary>이번 주 TOP 10</summary>${board.map((row, i) =>
          `<div class="between tcg-source ${row.me ? 'bright' : ''}"><strong>${i + 1}. ${h(row.name)}</strong>
          <span>${count(row.score)}칩</span></div>`).join('')}</details>`
      }).catch(() => ctx.notify('기록을 불러오지 못했어요.'))
    }
  }
  function hintRisk(short) {
    return `<p class="gold tiny">${short}칩이 모자라요. 이대로 제출하면 이번 판이 끝나요.</p>`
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
    return rows.length ? `<h3>${needle ? '이름을 누르면 추천 횟수가 보여요' : '이 중에서 골라도 돼요'}</h3>
      <div class="tcg-search-results">${rows.map((c) =>
        `<button type="button" class="choice" data-tcg="issue" data-value="${h(c.id)}">
          ${artist(cardFigure(c))}<span><small>${h(topics[c.topic])}</small><strong>${h(c.name)}</strong></span>${icon('right', 18)}</button>`).join('')}</div>` :
      `<p>이번 주 목록에 이 이름이 없어요. 초성으로 다시 찾거나, 추천 횟수 없이 이름만 담은 카드를 만들 수 있어요.</p>
        ${button('내가 쓴 이름으로 카드 만들기', 'unknown', needle, 'primary')}`
  }
  function search() {
    ctx.finish(null)
    root.innerHTML = `<div class="panel stack tcg-fandom">
      <h2>좋아하는 작품이나 장소를 찾아보세요</h2>
      <label class="tcg-lookup">${icon('search', 22)}
        <input type="search" aria-label="이름이나 초성으로 찾기" maxlength="48" data-tcg-search placeholder="예) 기생충 또는 ㄱㅅㅊ" autocomplete="off"></label>
      ${sub(`영화·게임·나들이·여행 카드가 모두 ${count(data.cards.length)}장 있어요.${ctx.pass.stamps.includes('fandom') ? '' : ' 첫 카드를 만들면 40 NC를 받아요.'}`)}
      <div data-results class="stack">${results('')}</div>
    </div>`
  }
  function issue(card, name, award) {
    const title = card ? '내 최애 성적표' : '나만의 최애 카드'
    const report = card && fandomReport(data, card)
    const nextUrl = card ? withPick('fingerprint', card.id) : undefined
    const leaders = report && report.leaders.map((ai) => aiName(ai.name)).join(' · ')
    const tied = report && report.leaders.length > 1
    const headline = !card ? '이번 주 AI 추천 목록에 없어요' :
      report.guardian ? `${leaders}만 추천했어요 · ${card.total}회` :
      `${tied ? '공동 ' : ''}최다 추천 · ${leaders} ${tied ? '각 ' : ''}${report.totals[0].total}회`
    const rank = report && `${topics[card.topic]} ${count(report.size)}장 중 추천 횟수가 적은 순으로 ${report.tied > 1 ? '공동 ' : ''}${count(report.rank)}위${report.tied > 1 ? ' · 같은 순위 ' + count(report.tied) + '장' : ''}`
    root.innerHTML = `<div class="stack">
      <section class="tcg-certificate panel stack">
        <div class="tcg-profile">${artist(card ? cardFigure(card) : 11)}
          <div><small>${title}</small><h2>${h(name)}</h2><p data-tcg-leaders>${h(headline)}</p></div>
        </div>
        ${report ? `<div class="between">
          <strong>${card.signals.length}개 질문에서 총 ${card.total}회 추천</strong>
          <small>${report.ignored ? `AI ${report.ignored}곳은 0회` : '모든 AI가 추천'}</small></div>
          <div class="tcg-ais">${report.totals.map((ai) => `<div class="${report.leaders.includes(ai) ? 'tcg-leader' : ''}">
            <strong>${aiMark(ai.name, 20)}${h(ai.name)}</strong>
            <meter min="0" max="${Math.max(1, report.totals[0].total)}" value="${ai.total}" aria-label="${h(ai.name)} 추천 횟수"></meter>
            <b>${ai.total}회</b>
          </div>`).join('')}</div>
          ${sub(h(rank))}
          <a href="${nextUrl}" class="primary" data-fingerprint>두 장 더 골라 내 취향 알아보기 ${icon('right', 17)}</a>` :
          sub('AI가 몇 번 추천했는지는 알 수 없어요. 공유 링크에는 검색한 이름이 들어가지 않아요.')}
        ${award?.nc ? `<strong class="bright">첫 카드 완성 +${award.nc} NC</strong>` : ''}
        ${button('다른 최애 찾기', 'search')}
      </section>
      ${card ? `<section class="panel stack"><h3>어떤 질문에 나왔나요?</h3>
        ${card.signals.map((s) => recorded(data, s)).join('')}</section>` : ''}
    </div>`
    const lines = report ? [headline, ...report.totals.map((ai) => `${ai.name}   ${ai.total}회`),
      rank] : [headline, data.week + ' 기준']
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
  if (params.has('id') && !shared) ctx.notify('이번 주 추천 목록에 없는 이름이에요. 다른 이름을 찾아보세요.')
  else if (shared && params.has('w') && params.get('w') !== data.week)
    ctx.notify('AI 추천 목록이 바뀌어서 이번 주 기록으로 보여 드려요.')
  if (shared) issue(shared, shared.name)
  else search()
}

export function mount(ctx) {
  return { gacha, battle, poker, fandom }[ctx.game](ctx)
}
