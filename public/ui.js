import { slotTime } from './appointment.js'
import { icon, illustration, face, logo } from './art.js'
import { selectBill, countPairs, orderId } from './bill.js'

import { escapeHtml, encoded, ext, source, entityUrl } from './text.js'
export { escapeHtml, encoded, ext, source, entityUrl }
const h = escapeHtml
export const qFor = (t, slug) => t.questions.find((q) => q.slug === slug)
export const label = (t, slug) => qFor(t, slug)?.label || '선택 이유'
export const sourceLine = (t, kind, slug) =>
  `<p class="source"><a href="${source(kind, slug)}" ${ext}>출처: GenRank.com ${icon('open', 13)}</a><span>${h(t.week)} 기준</span></p>`
export const entitySource = ({ name, slug }) =>
  `<a href="${source('e', slug)}" ${ext}>${h(name)} ${icon('open', 12)}</a>`
export const questionLink = (t, q) =>
  `<a class="note-link" href="/q/${encoded(q.slug)}?week=${t.week}">${h(q.label)} ${icon('right', 14)}</a>`
export function actionLink(t, e) {
  const term = encoded(e.name)
  const [copy, url] = {
    outing: ['지도에서 보기', 'https://map.naver.com/p/search/' + term],
    movie: ['볼 수 있는 곳 찾기', 'https://www.justwatch.com/kr/검색?q=' + term],
    game: ['게임 정보 보기', e.game?.shop || 'https://store.steampowered.com/search/?term=' + term],
    trip: ['여행 정보 찾기', 'https://search.naver.com/search.naver?query=' + term + '%20여행'],
  }[t.key]
  return `<a class="text-link" href="${h(url)}" ${ext}>${copy} ${icon('open', 15)}</a>`
}
export function topicCards(all, href = '/try/') {
  return `<div class="topics">${Object.entries(all)
    .map(
      ([key, t]) => `<a href="${href}${key}" class="topic-item ${key}">
    ${illustration(key)}<span><strong>${h(t.name)}</strong><small>${h(key === 'trip' ? '어느 나라로 떠날까?' : t.title)}</small></span>${icon('arrow', 19)}</a>`
    )
    .join('')}</div>`
}
export function steps(number) {
  return `<div class="steps" aria-label="3단계 중 ${number}단계">${['주제', '인원', '내 의견'].map((x, i) => `<span ${i + 1 === number ? 'aria-current="step"' : ''} class="${i + 1 === number ? 'current' : i < number ? 'done' : ''}"><b>${i + 1 < number ? icon('check', 14) : i + 1}</b>${x}</span>`).join('')}</div>`
}
export function secondaryHeader(t, title, subtitle, back = '/arcade') {
  return `<div class="inner-title"><a class="go-back" href="${back}" aria-label="이전으로">${icon('back', 24)}</a>
  <div>${t ? `<a class="overline" href="/topic/${t.key}${t.week ? '?week=' + encoded(t.week) : ''}">${h(t.name)} ${icon('right', 14)}</a>` : ''}
  <h1>${h(title)}</h1>${subtitle ? `<p>${h(subtitle)}</p>` : ''}</div>${t ? illustration(t.key) : ''}</div>`
}
export function pickButton(t, p, i, edit = true) {
  const name = p.name || i + 1 + '번째 의견'
  return `<button type="button" class="opinion" data-action="edit" data-index="${i}" ${edit ? '' : 'disabled'} aria-label="${i + 1}번째 의견 ${p.name ? h(p.name) + ' ' : ''}${h(label(t, p.q))}${edit ? ' 바꾸기' : ''}">
    ${face(i)}<span><small>${h(name)}</small><strong>${h(label(t, p.q))}</strong></span>${edit ? icon('edit', 16) : ''}</button>`
}
export function sampleHeader(t, picks) {
  return `<section class="inputs"><div class="section-head"><h2>각자 고른 조건</h2><div class="counter">
    <button type="button" aria-label="한 명 줄이기" data-action="less" ${picks.length <= 2 ? 'disabled' : ''}>${icon('minus', 16)}</button><b>${picks.length}명</b>
    <button type="button" aria-label="한 명 더하기" data-action="more" ${picks.length >= 6 ? 'disabled' : ''}>${icon('plus', 16)}</button></div></div>
    <div class="opinions">${picks.map((p, i) => pickButton(t, p, i)).join('')}</div>
    <p class="hint center">의견을 누르면 고른 ${h(t.unit)} 이름이나 조건을 바꿀 수 있어요.</p></section>`
}
export function detailsFor(t, row) {
  return `<details class="evidence"><summary>어떤 AI가 추천했나요? ${icon('down', 16)}</summary>
    <p class="hint">${h(t.questions[0]?.from)}부터 4주간 AI의 답변을 모았어요. 앞 숫자는 이 이름이 나온 횟수, 뒤 숫자는 전체 답변 수예요.</p>
    ${row.evidence
      .map(
        ({ q, n, d, by }) => `<div class="proof"><strong>${h(qFor(t, q).text)}</strong>
    <span class="measure">${n}/${d}회</span>
    <ul>${by.map(([m, v, trials]) => `<li>${h(m)} <b>${v}/${trials}</b></li>`).join('')}</ul>
    <div class="proof-links">${questionLink(t, qFor(t, q))}<a href="${source('q', q)}" ${ext}>GenRank 질문 보기 ${icon('open', 14)}</a></div></div>`
      )
      .join('')}
    <a class="text-link" href="/about#method">추천 순서는 어떻게 정하나요? ${icon('right', 14)}</a></details>`
}
function recap(t, row, qs) {
  return `<div class="measures">${qs
    .map((q, i) => {
      const cell = row.evidence.find((e) => e.q === q)
      return `<a class="support ${!cell ? 'missing' : ''}" href="${source('q', q)}" ${ext}>
       <span><i class="dot f${i}"></i>${h(label(t, q))} ${icon('open', 12)}</span>
       <span class="track" aria-hidden="true">${cell ? `<meter class="f${i}" min="0" max="${cell.d}" value="${cell.n}"></meter>` : ''}</span>
       <b>${cell ? `${cell.n}<small> / ${cell.d}회</small>` : '언급 없음'}</b></a>`
    })
    .join('')}</div>`
}
function resultCard(t, row, index, state) {
  const { qs, room, final, tally = {}, vote, size } = state
  const myVote = vote === row.id
  const partial = row.missing.length > 0
  const badge = final
    ? size + (state.local ? '명 함께 선택' : '명 전원 동의')
    : partial
      ? '일부 조건에서만 나왔어요'
      : row.proposed
        ? room
          ? '내가 직접 제안했어요'
          : '직접 제안했어요'
        : state.named
          ? '새로 찾았어요'
          : '모든 조건에서 나왔어요'
  const body = `<div class="decision-heading"><div>
    <div class="result-kicker">${icon(partial ? 'info' : final ? 'check' : 'spark', 16)} ${badge}</div>
    <h3><a href="${entityUrl(t, row)}?week=${t.week}">${h(row.name)} ${icon('right', 21)}</a></h3>
    </div>${actionLink(t, row)}</div>
    ${row.game ? `<p class="capacity"><a href="${h(row.game.source)}" ${ext}>${icon('users', 16)} ${h(row.game.mode)} 최대 ${row.game.max}명 ${icon('open', 13)}</a></p>` : ''}
    ${partial ? `<p class="notice">‘${row.missing.map((q) => h(label(t, q))).join('’, ‘')}’ 질문에 대한 AI 답변에는 나오지 않았어요. 실제로 이 조건에 맞는지 확인해 주세요.</p>` : ''}
    ${recap(t, row, qs)}
    <div class="meta-strip">${sourceLine(t, 'e', row.slug)}<span>최근 4주간 AI가 언급한 횟수</span></div>
    ${detailsFor(t, row)}
    ${
      final
        ? ''
        : `<div class="row-actions">
      <button type="button" class="quiet" aria-label="${h(row.name)} 목록에서 빼기" data-action="exclude" data-id="${h(row.id)}">${icon('ban', 16)} 목록에서 빼기</button>
      ${
        room
          ? `<button type="button" data-action="vote" data-id="${h(row.id)}" aria-label="${h(row.name)} ${myVote ? '내 표 취소하기' : partial ? '확인하고 투표하기' : '여기에 투표하기'}, ${size}명 중 ${tally[row.id] || 0}명 투표" class="btn ${myVote ? 'agreed' : 'solid'}" aria-pressed="${!!myVote}">${icon('check', 18)} ${myVote ? '내 표 취소하기' : partial ? '확인하고 투표하기' : '여기에 투표하기'} <b>${tally[row.id] || 0}/${size}</b></button>`
          : state.local
            ? `<button type="button" class="btn solid" data-action="decide" data-id="${h(row.id)}">${icon('check', 18)} 이걸로 정하기</button>`
            : `<button type="button" class="btn soft" data-action="share-pick" data-id="${h(row.id)}">${icon('share', 17)} 친구에게 제안하기</button>`
      }
    </div>`
    }`
  if (index === 0 || final)
    return `<article class="candidate first" data-row="${h(row.id)}">${body}</article>`
  return `<details class="candidate" data-row="${h(row.id)}" ${myVote ? 'open' : ''}><summary><span class="ordinal">${row.position || index + 1}</span>
    <strong>${h(row.name)}</strong><small>${room ? '득표 ' + (tally[row.id] || 0) + '/' + size : partial ? '일부 일치' : row.proposed ? '직접 제안' : '공통 후보'}</small>${icon('down', 20)}</summary><div>${body}</div></details>`
}
function changingReasons(t, m, state) {
  if (!m.options?.length) return ''
  const changes = m.changes || []
  const suggestions = changes
    .map((change) => {
      const current = label(t, change.from)
      const subject = change.name ? `<strong>${entitySource(change)}</strong> 제안은 그대로 둬요. ` : ''
      return `<div class="suggestion">
    <p>${subject}<a href="${source('q', change.from)}" ${ext}>‘${h(current)}’</a> 대신 아래 조건은 어때요?</p>
    ${change.alternatives
      .map(
        (a) => `<div class="new-reason">
      <div><a href="${source('q', a.q)}" ${ext}><b>${h(label(t, a.q))}</b> ${icon('open', 13)}</a>
      <small>${a.examples
        .slice(0, 2)
        .map((name, i) => entitySource({ name, slug: a.exampleSlugs[i] }))
        .join(' · ')}${a.total > 2 ? ' 외 ' + (a.total - 2) + '개' : ''}</small></div>
      <button data-action="swap" data-old="${h(change.from)}" data-q="${h(a.q)}">조건 바꾸기 · ${a.total}개 ${icon('arrow', 14)}</button>
    </div>`
      )
      .join('')}</div>`
    })
    .join('')
  const missing = m.options
    .map(
      (o) =>
        `<p>‘<b>${o.change.map((q) => originalQuestion(t, q)).join(' · ')}</b>’ 조건을 빼면 나머지 질문에 공통으로 나온 답이 있어요. ${entitySource(o)}${o.total > 1 ? ` 외 ${o.total - 1}개` : ''}</p>`
    )
    .join('')
  return `<div class="alternatives">
    ${
      changes.length
        ? `<h3>${state.room ? '내 조건을 바꿔 볼까요?' : '한 명만 조건을 바꾼다면?'}</h3>
    ${suggestions}<details><summary>어떤 조건이 빠졌는지 보기 ${icon('down', 16)}</summary>${missing}</details>`
        : `<h3>어떤 조건이 빠졌을까요?</h3>${missing}`
    }
    ${sourceLine(t, 'q', changes[0]?.from || m.options[0].change[0])}
    </div>`
}
function firstChoices(t, m, state) {
  const proposals = m.comparisons || []
  if (!proposals.length || state.final) return ''
  const gap = (c) => c.excluded || c.unknown || c.tooSmall || c.missing.length > 0
  const allMissing = proposals.every(gap)
  const title = state.room
    ? '내가 제안한 후보는요?'
    : m.count && allMissing && proposals.length > 1
      ? '처음 제안한 후보는 왜 빠졌을까요?'
      : '처음 제안과 비교하기'
  const rows = proposals
    .map((c) => {
      let reason = '고른 조건마다 AI 답변에 나왔어요.'
      if (c.excluded) reason = '목록에서 뺐어요.'
      else if (c.unknown) reason = '몇 명까지 함께 즐길 수 있는지 확인하지 못했어요.'
      else if (c.tooSmall)
        reason = `<a href="${h(c.game.source)}" ${ext}>최대 ${c.game.max}명까지 함께할 수 있어요. ${icon('open', 12)}</a>`
      else if (c.missing.length)
        reason =
          c.missing.map((q) => `<a href="${source('q', q)}" ${ext}>‘${h(label(t, q))}’</a>`).join(', ') +
          ' 질문에는 나오지 않았어요.'
      return `<li><a href="${source('e', c.slug)}" ${ext}>${h(c.name)} ${icon('open', 13)}</a><span>${reason}</span></li>`
    })
    .join('')
  return `<details class="before"><summary>${title} ${icon('down', 16)}</summary><ul>${rows}</ul>
    <p class="hint">AI가 추천하지 않았어도 실제로는 조건에 맞을 수 있어요.</p>${sourceLine(t, 'e', proposals[0].slug)}</details>`
}

function impact(t, m, qs) {
  if (!m.count || qs.length < 2 || !m.changedBy?.length) return ''
  const rows = qs.map((q) => m.changedBy.find((item) => item.q === q)).filter(Boolean)
  if (!rows.some((x) => x.alternative || x.extra)) return ''
  return `<details class="extra impact"><summary>어느 조건이 결과를 바꿨나요? ${icon('down', 17)}</summary>
    <p>인원과 목록에서 뺀 항목은 그대로 두고, 조건을 하나씩 빼 봤어요.</p>
    ${rows
      .map(
        ({ q, extra, alternative: a }, i) => `<div>
      <a href="${source('q', q)}" ${ext}><i class="dot f${i}"></i><b>${h(label(t, q))}</b> ${icon('open', 13)}</a>
      <p>이 조건을 빼면 ${a ? `<a href="${source('e', a.slug)}" ${ext}><b>${h(a.name)}</b></a> 추천 순위가 1위로 바뀌어요.` : '첫 번째 추천은 그대로예요.'}
      ${extra ? `후보가 ${extra}개 늘어요.` : '후보 수도 그대로예요.'}</p>
    </div>`
      )
      .join('')}
    ${sourceLine(t, 'q', qs[0])}
  </details>`
}

function removedChoices(state) {
  const items = state.removedItems || []
  if (!state.removed || state.final) return ''
  if (items.length <= 1)
    return `<button class="quiet restore" data-action="restore">${icon('reset', 15)} ${items.length ? h(items[0].name) : '내가 뺀 후보 ' + state.removed + '개'} 다시 넣기</button>`
  return `<details class="extra removed"><summary>내가 뺀 후보 ${state.removed}개 ${icon('down', 17)}</summary>
    ${items.map(({ id, name }) => `<div><strong>${h(name)}</strong><button class="quiet" data-action="restore" data-id="${h(id)}">${icon('reset', 15)} 다시 넣기</button></div>`).join('')}
    <button class="quiet restore" data-action="restore">모두 다시 넣기</button></details>`
}

function contextLine(t, m, state) {
  const changes = m.changedBy || []
  const change = state.room
    ? changes.find((v) => v.q === state.pick?.q)
    : [...changes].sort((a, b) => b.extra - a.extra)[0]
  if (change?.extra) {
    const reason = `<a href="${source('q', change.q)}" ${ext}>‘${h(label(t, change.q))}’</a>`
    return `${reason}까지 반영해 ${m.count + change.extra}개에서 ${m.count}개로 좁혔어요.`
  }
  if (state.room) return '모두 같은 후보를 고르면 약속이 확정돼요.'
  return state.qs.length > 1
    ? '여러 조건에서 고르게 추천받은 순서로 보여 드려요.'
    : '이 질문에 AI가 자주 추천한 순서로 보여 드려요.'
}
export function results(t, m, state) {
  const { qs, final } = state
  const title = m.count
    ? qs.length === 1
      ? '같은 조건으로 찾은 후보 ' + m.count + '개'
      : '모든 조건에서 나온 후보 ' + m.count + '개'
    : !m.top.length
      ? '남은 후보가 없어요'
      : '공통 후보가 없어요'
  const desc = !m.top.length
    ? t.key === 'game'
      ? '모두 함께할 수 있는 게임을 찾지 못했어요. 다른 조건으로 찾아보세요.'
      : '목록에서 뺀 항목을 다시 넣거나 조건을 바꿔 보세요.'
    : !m.count
      ? m.plans?.length
        ? '두 번에 나눠 만나면 각자 원하는 조건을 한 번씩은 반영할 수 있어요.'
        : '가장 많은 조건에서 나온 후보부터 보여 드려요. 바꿔도 괜찮은 조건이 있나요?'
      : contextLine(t, m, state)
  const more = !final && m.closest > m.top.length
  const proposal = state.room && !final && m.top.find((row, i) => i > 0 && row.proposed && !state.tally?.[row.id])
  return `<section id="results" class="results" aria-label="의견을 모은 결과">
    ${
      final
        ? '<h2 class="sr-only">최종 결정</h2>'
        : `<div class="meeting">${logo}</div>
    <div class="result-heading"><h2 tabindex="-1">${title}</h2><p>${desc}</p></div>`
    }
    ${
      !final && m.top.length > 1
        ? `<div class="result-tools"><button class="text-link" type="button" data-action="compare">${icon('compare', 17)} ${m.plans?.length ? '후보별로 비교하기' : '두 후보 비교하기'}</button>
      ${firstChoices(t, m, state)}</div>`
        : firstChoices(t, m, state)
    }
    ${!final ? twoDatePanel(t, qs, m.plans, false, state.size, { mode: state.room ? 'vote' : state.local ? 'local' : 'example', vote: state.vote, tally: state.tally, selection: state.selection, discovery: state.discovery }) : ''}
    ${changingReasons(t, m, state)}
    ${proposal ? `<button type="button" class="btn soft" data-action="open-candidate" data-id="${h(proposal.id)}">내가 제안한 ‘${h(proposal.name)}’ 보기 ${icon('down', 16)}</button>` : ''}
    ${m.top.map((r, i) => resultCard(t, r, i, state)).join('')}
    ${more ? `<button type="button" data-action="show-more" class="more-results btn line">${icon('plus', 17)} 후보 더 보기 <small>${m.top.length} / ${m.closest}</small></button>` : ''}
    ${removedChoices(state)}
    ${!final ? impact(t, m, qs) : ''}
    ${
      t.key === 'game' && !final
        ? `<details class="extra limits"><summary>몇 명까지 함께 즐길 수 있나요? ${icon('down', 17)}</summary>${
            m.tooSmall.length
              ? `<strong>모두 함께할 수 없는 게임이에요</strong>
          <p>${m.tooSmall.map((g) => `${entitySource(g)} <a href="${h(g.source)}" ${ext}>최대 ${g.max}명 ${icon('open', 12)}</a>`).join('　')}</p>`
              : ''
          }
        <p>다 같이 즐길 수 있는 게임만 골랐어요. ${m.unknown ? '몇 명까지 가능한지 확인하지 못한 게임 ' + m.unknown + '개는 뺐어요. ' : ''}모드나 서버에 따라 조건이 달라질 수 있어요. 구매 전 기기 사양과 이용 조건을 확인해 주세요.</p>${sourceLine(t, 'q', qs[0])}</details>`
        : ''
    }
    ${!m.top.length ? sourceLine(t, 'q', qs[0]) : ''}</section>`
}

// Start with the decision people are actually split on, even below the first five.
export function comparisonPair(rows, tally = {}, vote) {
  const votes = rows
    .map((row, i) => ({ i, n: tally[row.id] || 0, own: row.id === vote }))
    .filter((v) => v.n > 0)
    .sort((a, b) => Number(b.own) - Number(a.own) || b.n - a.n)
  const left = votes[0]?.i ?? 0
  const other = rows.findIndex((row, i) => i !== left && row.missing.join() !== rows[left].missing.join())
  const right = votes[1]?.i ?? (other >= 0 ? other : left ? 0 : 1)
  return [left, right]
}
export function comparison(t, rows, qs, left = 0, right = 1) {
  const pair = [rows[left], rows[right]]
  const pick = (at, i) => `<label><span>${i ? '두 번째' : '첫 번째'} 후보</span>
    <select data-compare="${i}">${rows.map((r, k) => `<option value="${k}" ${k === at ? 'selected' : ''}>${r.position || k + 1}. ${h(r.name)}</option>`).join('')}</select></label>`
  const evidence = (row, q) => row.evidence.find((e) => e.q === q)
  return `<div class="compare-picks">${pick(left, 0)}${pick(right, 1)}</div>
    <p class="hint">최근 4주간 AI 답변에 나온 횟수를 비교해요. 전체 답변 중에서 더 자주 나온 쪽을 색으로 표시했어요.</p>
    <table class="compare-table"><caption class="sr-only">후보별 조건 비교</caption><thead><tr><th scope="col">조건</th>
      ${pair.map((row) => `<th scope="col"><a href="${source('e', row.slug)}" ${ext}>${h(row.name)} ${icon('open', 12)}</a></th>`).join('')}</tr></thead>
      <tbody>${qs
        .map((q, i) => {
          const values = pair.map((row) => evidence(row, q))
          return `<tr><th scope="row"><a href="${source('q', q)}" ${ext}><i class="dot f${i}"></i>${h(label(t, q))} ${icon('open', 12)}</a></th>
        ${values
          .map((v, k) => {
            const other = values[1 - k]
            const higher = v && (!other || v.n / v.d > other.n / other.d)
            return `<td>${v ? `<span class="${higher ? 'higher' : ''}">${higher ? '<span class="sr-only">더 자주 언급됨 </span>' : ''}<b>${v.n}</b> / ${v.d}</span>` : '언급 없음'}</td>`
          })
          .join('')}</tr>`
        })
        .join('')}
    ${t.key === 'game' ? `<tr><th scope="row">함께할 인원</th>${pair.map((r) => `<td><a href="${h(r.game.source)}" ${ext}>최대 ${r.game.max}명 ${icon('open', 12)}</a></td>`).join('')}</tr>` : ''}
    </tbody></table>
    ${sourceLine(t, 'e', pair[0].slug)}
    <div class="compare-actions">${pair.map((row) => `<button type="button" data-action="open-candidate" data-id="${h(row.id)}" class="btn line">${h(row.name)} 보기 ${icon('right', 15)}</button>`).join('')}</div>`
}

export function samplePanel(t, picks, m, removedItems = [], local = false, selection) {
  const qs = [...new Set(picks.map((p) => p.q))]
  return `<div class="decision-board">
    <div class="decision-context">
      ${secondaryHeader(t, t.title, local ? '한 기기에서 모은 의견이에요. 각자 고른 조건을 확인해 보세요.' : '바꾸고 싶은 의견을 누르고 원하는 조건을 골라 보세요.')}
      ${sampleHeader(t, picks)}
      <button class="quiet fresh-round" data-action="fresh">${icon('phone', 17)} 한 기기로 처음부터 고르기</button>
    </div>
    <div class="decision-content">${results(t, m, { qs, local, selection, size: picks.length, named: picks.some((p) => p.id), removed: removedItems.length, removedItems })}</div>
    <div class="decision-bottom">
      <div class="end-actions"><button class="btn line" data-action="share">${icon('link', 17)} 의견 링크 복사하기</button>
        <button class="btn ${local ? 'line' : 'solid'}" data-action="convert">${icon('users', 18)} ${local ? '친구와 투표하기' : '친구 초대하기'}</button></div>
      <a class="bottom-link" href="/topics">다른 주제도 보기 ${icon('right', 16)}</a>
    </div>
  </div>`
}

const shortReasons = {
  'film-korean-best-general-6': '가족과 함께',
  'korean-films-all-time-ko': '한국 명작',
  'korean-movies-internationally-acclaimed-ko': '해외 인정',
}
export const reasonName = (t, q) => shortReasons[q] || label(t, q)
export const originalQuestion = (t, q, content = h(label(t, q))) =>
  `<a class="original" href="${source('q', q)}" ${ext} title="${h(qFor(t, q)?.text || label(t, q))} · GenRank 원문">${content} ${icon('open', 12)}</a>`

export function billSlot(bill, row, index) {
  const t = bill.topic
  const when =
    bill.step === 2
      ? ['완료 1', '완료 2']
      : bill.step === 1
        ? ['완료', '남은 약속']
        : bill.mode !== 'featured' || bill.schedule || bill.decided
          ? ['첫 약속', '둘째 약속']
          : t.key === 'movie'
            ? ['이번 주', '다음 주']
            : ['이번에', '다음에']
  const supported = t.questions.filter(({ slug }) => row.evidence.some((s) => s.q === slug))
  const absent = t.questions.filter((q) => !supported.includes(q))
  return `<article class="show-slot">
    <div class="when">${when[index]}</div>
    <div><h3><a href="${entityUrl(t, row)}?week=${t.week}">${h(row.name)} ${icon('right', 17)}</a></h3>
      ${bill.schedule ? `<p class="slot-time" data-time="${index}">${h(slotTime(bill.schedule, index))}</p>` : ''}
      <div class="show-counts">${supported
        .map(({ slug }) => {
          const { n, d } = row.evidence.find((s) => s.q === slug)
          return originalQuestion(t, slug, `<span>${h(reasonName(t, slug))}</span> <b>${n}/${d}</b>`)
        })
        .join('')}</div>
      ${row.game ? `<a class="game-limit" href="${h(row.game.source)}" ${ext}>${h(row.game.mode)} 최대 ${row.game.max}명 ${icon('open', 12)}</a>` : ''}
      <p class="left-out">${absent.length ? absent.map(({ slug }) => originalQuestion(t, slug, h(reasonName(t, slug)))).join(' · ') + ' 질문에는 언급 없음' : '모든 질문에 언급됨'}</p>
    </div>
    <a class="show-source" href="${source('e', row.slug)}" ${ext} aria-label="${h(row.name)} GenRank 원문">GenRank ${icon('open', 13)}</a>
  </article>`
}

// Render the same plan on first paint, after changing a preference and after a room update.
export function twoDatePanel(t, qs, plans, featured = false, size = qs.length, options = {}) {
  if (!plans?.length) return ''
  const { mode = featured ? 'featured' : 'example', step = 0, vote, tally, selection, restart } = options
  const bill = {
    topic: {
      key: t.key,
      name: t.name,
      unit: t.unit,
      week: t.week,
      questions: qs.map((q) => qFor(t, q)).filter(Boolean),
    },
    plans,
    featured,
    size,
    mode,
    step,
    vote,
    tally,
    restart,
    family: options.family,
    discovery: options.discovery,
    originalWeek: options.originalWeek,
    decided: mode === 'final' || !!options.decided,
    receipt: options.receipt,
    schedule: options.schedule,
    fixed: ['shared', 'final', 'preview'].includes(mode),
  }
  const chosen = selectBill(bill, selection)
  const title = t.key === 'movie' ? '두 편의 영화' : '두 번의 약속'
  return `<section class="double-bill${featured ? ' featured' : ''}" data-bill="${h(JSON.stringify(bill))}" data-selection="${h(JSON.stringify({ keep: chosen.keep, reversed: chosen.reversed, skipped: chosen.skipped, pin: chosen.pin }))}" aria-label="${title}">
    ${billContents(chosen)}</section>`
}

export function billContents({ bill, dates, keep, reversed, skipped, remaining, total }) {
  const { topic: t, plans, featured, size, mode, step, tally, vote, fixed } = bill
  const movie = t.key === 'movie'
  const shared = mode === 'shared',
    voting = mode === 'vote',
    final = mode === 'final'
  const interactive = !fixed && plans.length > 1
  const available = t.questions.filter(({ slug }) => plans.some((p) => p.both.includes(slug)))
  const name = movie ? '두 편' : '두 번'
  const action = movie ? '두 편 저장하기' : '약속 저장하기'
  const showCount = movie && countPairs(plans) > 0
  const possible = dates.length === 2
  const id = possible && orderId(dates.map((d) => d.slug))
  const mine = vote === id
  const caption =
    mode === 'preview'
      ? '투표할 순서'
      : bill.decided
        ? '함께 정한 순서'
        : step
          ? '친구가 보낸 기록'
          : shared
            ? '제안받은 순서'
            : movie
              ? featured && bill.family
                ? '우리 집 상영표'
                : '두 주 상영표'
              : '우리의 약속'
  const firstOnly = possible && dates[1].evidence.filter((s) => !dates[0].evidence.some((o) => o.q === s.q))
  const firstMiss = firstOnly?.length ? firstOnly.map(({ q }) => reasonName(t, q)).join(' · ') : ''
  const labelKeep = available.map(({ slug }) => h(reasonName(t, slug))).join(' · ')
  return `${
    !featured && !fixed
      ? `<h3>${name}으로 나눠 볼까요?</h3>
    <p class="hint">각자 고른 조건을 적어도 한 번씩 반영했어요.${!available.length ? ' 두 번 다 맞는 조건은 없으니 꼭 필요한 조건은 따로 확인해 주세요.' : ''}</p>`
      : ''
  }
    ${
      interactive && available.length > 1
        ? `<fieldset class="keep"><legend>두 번 다 지킬 조건${showCount ? ` <span>${total}쌍 중 <b>${remaining}쌍</b></span>` : ''}</legend>
    <div>${available.map(({ slug: q }) => `<button type="button" data-keep="${h(q)}" aria-pressed="${q === keep}">${icon('check', 15)}${h(reasonName(t, q))}</button>`).join('')}</div></fieldset>`
        : labelKeep
          ? `<p class="both-reasons">두 번 다 맞는 조건 <b>${labelKeep}</b></p>`
          : ''
    }
    <div class="programme">
      <div class="programme-head"><span>${caption}${showCount && !interactive ? ` <small>가능한 조합 ${remaining}쌍</small>` : ''}</span>
      ${!fixed && possible ? `<button type="button" data-bill-act="reverse">${icon('reset', 15)} 순서 바꾸기</button>` : `<span>${size}명</span>`}</div>
      <div class="slots" aria-live="polite" aria-atomic="true">${
        possible
          ? dates.map((row, i) => billSlot(bill, row, i)).join('')
          : `<p class="empty-state">이 조건으로 남은 조합이 없어요. ${total ? '다른 조건을 고르거나 본 영화를 다시 넣어 보세요.' : '본 영화를 다시 넣어 주세요.'}</p>`
      }</div>
      <div class="programme-foot"><span>최근 4주 · 언급 횟수 / 답변 수</span>${sourceLine(t, 'q', keep || t.questions[0]?.slug)}</div>
    </div>
    ${
      showCount
        ? `<div class="seen-tools">
    ${possible ? `<button type="button" data-bill-act="seen">${icon('ban', 15)} 본 영화 빼기</button>` : ''}
    ${skipped.length ? `<button type="button" data-bill-act="undo-seen">${icon('reset', 15)} ${skipped.length}편 제외 · 되돌리기</button>` : `<span>${voting ? '순서가 다르면 표를 따로 세요.' : '순서만 바뀌면 같은 조합이에요.'}</span>`}
    </div>`
        : ''
    }
    ${
      !possible || mode === 'preview'
        ? ''
        : `
    ${voting ? `<button class="btn ${mine ? 'agreed' : 'solid'} order-vote" data-action="vote-order" aria-pressed="${mine}">${icon('check', 18)} ${mine ? '내 표 취소하기' : '이 순서에 투표하기'} <b>${tally?.[id] || 0}/${size}명</b></button>` : ''}
    ${mode === 'local' ? `<button class="btn solid order-vote" data-action="decide-order">${icon('check', 18)} 이 순서로 정하기</button>` : ''}
    ${voting ? '<p class="hint order-privacy">모두 같은 순서를 고른 날부터 21일간 모임을 볼 수 있어요. 둘째 약속이 더 늦으면 그 약속이 끝난 다음 날까지 연장돼요.</p>' : ''}
    ${!step && !bill.decided && !voting && mode !== 'local' && !bill.restart ? `<button class="btn solid order-open" id="offer-order" data-action="start-order">${icon('users', 18)} 순서 투표 열기 · ${size}명 ${icon('right', 16)}</button>` : ''}
    <div class="programme-actions">
      <button class="btn ${voting || mode === 'local' || featured ? 'line' : 'solid'}" type="button" data-bill-act="save">${icon('bookmark', 18)} ${step ? '기록 저장하기' : action}</button>
      <button class="btn line" type="button" data-bill-act="share">${icon('share', 17)} ${bill.schedule ? '시간도 공유하기' : bill.decided ? '약속 공유하기' : '친구에게 보내기'}</button>
    </div>
    ${bill.schedule ? '<p class="hint share-note">공유한 링크를 열면 정해 둔 시간이 보여요. 모임 이름과 초대 코드는 빠져요.</p>' : ''}
    ${shared && bill.schedule && step < 2 ? `<button class="text-link order-open" data-bill-act="download">${icon('download', 16)} ${step ? '남은 일정 받기' : bill.schedule.start ? '일정 2개 받기' : '둘째 일정 받기'}</button>` : ''}
    ${bill.decided ? `<button class="text-link card-link" data-bill-act="card">${icon('download', 16)} 약속 카드 받기</button>` : ''}
    <p class="bill-hint" role="status">${step === 2 ? '두 약속을 모두 마쳤어요.' : step ? '저장하면 ‘내 모임’에서 남은 약속을 볼 수 있어요.' : voting ? '모두 같은 조합을 같은 순서로 고르면 약속이 확정돼요.' : final ? '이 기기에 저장하면 모임이 끝난 뒤에도 약속을 볼 수 있어요.' : firstMiss ? `‘${h(firstMiss)}’ 조건은 둘째 약속에 반영했어요.` : '저장한 약속은 이 기기의 ‘내 모임’에서 볼 수 있어요.'}</p>
    `
    }`
}

export const formHeader = (t, n, title, subtitle) =>
  `${steps(n)}<div class="inner-title"><button type="button" data-action="back" class="go-back" aria-label="이전으로">${icon('back', 24)}</button><div><span class="overline">${h(t.name)}</span><h1>${h(title)}</h1><p>${h(subtitle)}</p></div>${illustration(t.key)}</div>`
export const faces = (count, joined = count) =>
  `<div class="faces">${Array.from({ length: count }, (_, i) => face(i, i >= joined)).join('')}</div>`
export function partyCounter(value, minimum = 2) {
  return `<div class="counter">
    <button type="button" data-action="less" aria-label="한 명 줄이기" ${value === minimum ? 'disabled' : ''}>${icon('minus', 22)}</button>
    <b aria-live="polite">${value}명</b>
    <button type="button" data-action="more" aria-label="한 명 더하기" ${value === 6 ? 'disabled' : ''}>${icon('plus', 22)}</button></div>`
}
export function sizeForm(t, people, draftTitle = '', params) {
  const id = params?.get('id')
  const question = params && qFor(t, params.get('q'))
  const picked = id && question && t.picks?.find((item) => item.id === id && item.reasons.includes(question.slug))
  const preset = picked ? `<aside class="preset-choice">
    ${icon('bookmark', 19)}<div><span>내가 제안할 ${h(t.unit)} · ${h(question.label)}</span>
      <strong>${h(picked.name)}</strong><small>${t.key === 'game' ?
        (picked.maxPlayers ? '최대 ' + picked.maxPlayers + '명까지 할 수 있어요. 인원이 더 많으면 같은 조건으로 다른 게임을 찾아요.' :
          '몇 명까지 할 수 있는지 확인하기 어려워요. 같은 조건으로 다 같이 할 수 있는 다른 게임을 찾아요.') :
        '다음 화면에서 바꿀 수 있어요.'}</small></div></aside>`
    : id ? '<p class="preset-choice">이번 주 목록에는 이 제안과 같은 조합이 없어요. 다음 화면에서 다시 골라 주세요.</p>' : ''
  return `${formHeader(t, 2, '몇 명이 함께 정하나요?', '나를 포함한 인원을 골라 주세요. 나중에 바꿀 수 있어요.')}
    ${preset}<div class="paper size-select">${faces(people)}${partyCounter(people)}
    <p class="hint">한 사람씩 조건을 고르면 함께 투표할 수 있어요.</p>
    <div class="name-field"><label for="room-title">모임 이름 <small>선택</small></label>
      <input type="text" maxlength="30" id="room-title" value="${h(draftTitle)}" autocomplete="off" placeholder="예) 금요일 퇴근 모임" aria-describedby="title-note">
      <p id="title-note" class="hint">초대장과 약속을 공유할 때 모임 이름이 보일 수 있어요. 개인 정보는 적지 마세요.</p></div>
    </div>
    <div class="continue"><button type="button" data-action="next" class="btn solid large">${picked ? '내 제안 확인하기' : '내 조건 고르기'} ${icon('arrow')}</button>
    <button type="button" data-action="together" class="quiet">${icon('phone', 17)} 한 기기로 돌아가며 고르기</button></div>`
}
export function joinForm() {
  return `${secondaryHeader(null, '초대 코드 입력', '게임이나 취향 테스트, 약속 투표에 초대받았다면 코드를 입력해 주세요.')}
  <form id="join-form" class="paper code-form"><label for="room-code">친구가 보낸 코드 9자리</label>
  <input id="room-code" required autocapitalize="characters" autocomplete="off" spellcheck="false" placeholder="ABC DEF 234" maxlength="600" aria-describedby="join-error">
  <p class="hint" id="join-error" role="alert">초대 링크를 그대로 붙여 넣어도 돼요.</p>
  <button class="btn solid large">초대 확인하기 ${icon('arrow')}</button></form>`
}
