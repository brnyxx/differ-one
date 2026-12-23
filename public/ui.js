import { icon, illustration, face, logo } from './art.js'

export const escapeHtml = (v) =>
  String(v ?? '').replace(
    /[&<>"']/g,
    (x) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[x]
  )
const h = escapeHtml
export const encoded = encodeURIComponent
export const qFor = (t, slug) => t.questions.find((q) => q.slug === slug)
export const label = (t, slug) => qFor(t, slug)?.label || '선택 이유'
export const ext = 'target="_blank" rel="noopener noreferrer"'
export const source = (type = 'q', slug = '') =>
  'https://www.genrank.com/ko-kr/' + (slug ? type + '/' + encoded(slug) : '')
export const sourceLine = (t, kind, slug) =>
  `<p class="source"><a href="${source(kind, slug)}" ${ext}>출처: GenRank.com ${icon('open', 13)}</a><span>${h(t.week)} 측정 주</span></p>`
export const entityUrl = (t, e) => '/e/' + t.key + '/' + encoded(e.slug)
export const questionLink = (t, q) =>
  `<a class="note-link" href="/q/${encoded(q.slug)}">${h(q.label)} ${icon('right', 14)}</a>`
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
export function secondaryHeader(t, title, subtitle, back = '/') {
  return `<div class="inner-title"><a class="go-back" href="${back}" aria-label="이전으로">${icon('back', 24)}</a>
  <div>${t ? `<a class="overline" href="/topic/${t.key}">${h(t.name)} ${icon('right', 14)}</a>` : ''}
  <h1>${h(title)}</h1>${subtitle ? `<p>${h(subtitle)}</p>` : ''}</div>${t ? illustration(t.key) : ''}</div>`
}
export function pickButton(t, p, i, edit = true) {
  const name = p.name || i + 1 + '번째 의견'
  return `<button type="button" class="opinion" data-action="edit" data-index="${i}" ${edit ? '' : 'disabled'} aria-label="${i + 1}번째 의견 ${p.name ? h(p.name) + ' ' : ''}${h(label(t, p.q))}${edit ? ' 바꾸기' : ''}">
    ${face(i)}<span><small>${h(name)}</small><strong>${h(label(t, p.q))}</strong></span>${edit ? icon('edit', 16) : ''}</button>`
}
export function sampleHeader(t, picks) {
  return `<section class="inputs"><div class="section-head"><h2>각자 원하는 것</h2><div class="counter">
    <button type="button" aria-label="한 명 줄이기" data-action="less" ${picks.length <= 2 ? 'disabled' : ''}>${icon('minus', 16)}</button><b>${picks.length}명</b>
    <button type="button" aria-label="한 명 더하기" data-action="more" ${picks.length >= 6 ? 'disabled' : ''}>${icon('plus', 16)}</button></div></div>
    <div class="opinions">${picks.map((p, i) => pickButton(t, p, i)).join('')}</div>
    <p class="hint center">의견을 누르면 제안과 이유를 바꿀 수 있어요.</p></section>`
}
export function detailsFor(t, row) {
  return `<details class="evidence"><summary>어떤 답변에서 나왔나요? ${icon('down', 16)}</summary>
    <p class="hint">숫자는 ${h(t.questions[0]?.from)}부터 4주간, 이 질문의 전체 답변 중 후보가 언급된 횟수예요. 만족도나 평점과는 달라요.</p>
    ${row.evidence
      .map(
        ({ q, n, d, by }) => `<div class="proof"><strong>${h(qFor(t, q).text)}</strong>
    <span class="measure">${n}/${d}회</span>
    <ul>${by.map(([m, v, trials]) => `<li>${h(m)} <b>${v}/${trials}</b></li>`).join('')}</ul>
    <div class="proof-links">${questionLink(t, qFor(t, q))}<a href="${source('q', q)}" ${ext}>GenRank 질문 보기 ${icon('open', 14)}</a></div></div>`
      )
      .join('')}
    <a class="text-link" href="/about#method">후보를 정렬하는 방법 ${icon('right', 14)}</a></details>`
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
      ? '일부 이유만 겹쳐요'
      : row.proposed
        ? room
          ? '내가 제안한 후보'
          : '직접 제안한 후보'
        : state.named
          ? '새로 찾은 후보'
          : '함께 나온 후보'
  const body = `<div class="decision-heading"><div>
    <div class="result-kicker">${icon(partial ? 'info' : final ? 'check' : 'spark', 16)} ${badge}</div>
    <h3><a href="${entityUrl(t, row)}">${h(row.name)} ${icon('right', 21)}</a></h3>
    </div>${actionLink(t, row)}</div>
    ${row.game ? `<p class="capacity"><a href="${h(row.game.source)}" ${ext}>${icon('users', 16)} ${h(row.game.mode)} 최대 ${row.game.max}명 ${icon('open', 13)}</a></p>` : ''}
    ${partial ? `<p class="notice">‘${row.missing.map((q) => h(label(t, q))).join('’, ‘')}’ 질문에서는 이 후보가 나오지 않았어요. 괜찮은지 직접 확인해 주세요.</p>` : ''}
    ${recap(t, row, qs)}
    <div class="meta-strip">${sourceLine(t, 'e', row.slug)}<span>최근 4주 언급 횟수</span></div>
    ${detailsFor(t, row)}
    ${
      final
        ? ''
        : `<div class="row-actions">
      <button type="button" class="quiet" aria-label="${h(row.name)} 후보에서 빼기" data-action="exclude" data-id="${h(row.id)}">${icon('ban', 16)} 후보에서 빼기</button>
      ${
        room
          ? `<button type="button" data-action="vote" data-id="${h(row.id)}" aria-label="${h(row.name)} ${myVote ? '동의 취소' : partial ? '이 조건으로 동의' : '여기에 동의'}, ${size}명 중 ${tally[row.id] || 0}명 동의" class="btn ${myVote ? 'agreed' : 'solid'}" aria-pressed="${!!myVote}">${icon('check', 18)} ${myVote ? '동의 취소' : partial ? '이 조건으로 동의' : '여기에 동의'} <b>${tally[row.id] || 0}/${size}</b></button>`
          : state.local
            ? `<button type="button" class="btn solid" data-action="decide" data-id="${h(row.id)}">${icon('check', 18)} 이걸로 결정</button>`
            : `<button type="button" class="btn soft" data-action="share-pick" data-id="${h(row.id)}">${icon('share', 17)} 제안 공유</button>`
      }
    </div>`
    }`
  if (index === 0 || final)
    return `<article class="candidate first" data-row="${h(row.id)}">${body}</article>`
  return `<details class="candidate" data-row="${h(row.id)}" ${myVote ? 'open' : ''}><summary><span class="ordinal">${row.position || index + 1}</span>
    <strong>${h(row.name)}</strong><small>${room ? '동의 ' + (tally[row.id] || 0) + '/' + size : partial ? '일부 일치' : row.proposed ? '직접 제안' : '공통 후보'}</small>${icon('down', 20)}</summary><div>${body}</div></details>`
}
function changingReasons(t, m, state) {
  if (!m.options?.length) return ''
  const changes = m.changes || []
  const suggestions = changes
    .map((change) => {
      const current = label(t, change.from)
      const subject = change.name ? `<strong>${h(change.name)}</strong> 제안은 유지해요. ` : ''
      return `<div class="suggestion">
    <p>${subject}<a href="${source('q', change.from)}" ${ext}>‘${h(current)}’</a> 대신 다른 이유도 괜찮아요?</p>
    ${change.alternatives
      .map(
        (a) => `<div class="new-reason">
      <div><a href="${source('q', a.q)}" ${ext}><b>${h(label(t, a.q))}</b> ${icon('open', 13)}</a>
      <small>${a.examples.slice(0, 2).map(h).join(' · ')}${a.total > 2 ? ' 외 ' + (a.total - 2) + '개' : ''}</small></div>
      <button data-action="swap" data-old="${h(change.from)}" data-q="${h(a.q)}">공통 후보 ${a.total}개 보기 ${icon('arrow', 14)}</button>
    </div>`
      )
      .join('')}</div>`
    })
    .join('')
  const missing = m.options
    .map(
      (o) =>
        `<p>‘<b>${o.change.map((q) => h(label(t, q))).join(' · ')}</b>’ 조건을 보류하면 <a href="${entityUrl(t, o)}">${h(o.name)}</a>${o.total > 1 ? ` 외 ${o.total - 1}개` : ''}의 근거가 남아요.</p>`
    )
    .join('')
  return `<div class="alternatives">
    ${
      changes.length
        ? `<h3>${state.room ? '내 이유 하나만 바꿔 보면' : '한 사람의 이유만 바꿔 보면'}</h3>
    ${suggestions}<details><summary>현재 후보에서 빠진 근거 보기 ${icon('down', 16)}</summary>${missing}</details>`
        : `<h3>어떤 이유가 안 겹쳤을까요?</h3>${missing}`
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
      ? '처음 제안은 왜 공통 후보에서 빠졌을까요?'
      : '처음 제안과 비교하기'
  const rows = proposals
    .map((c) => {
      let reason = '모든 질문에 언급됐어요.'
      if (c.excluded) reason = '목록에서 제외한 후보예요.'
      else if (c.unknown) reason = '같이 플레이할 수 있는 인원을 확인하지 못했어요.'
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
    <p class="hint">답변에 나오지 않아도 실제로는 조건에 맞을 수 있어요.</p>${sourceLine(t, 'e', proposals[0].slug)}</details>`
}

function impact(t, m, qs) {
  if (!m.count || qs.length < 2 || !m.changedBy?.length) return ''
  const rows = qs.map((q) => m.changedBy.find((item) => item.q === q)).filter(Boolean)
  if (!rows.some((x) => x.alternative || x.extra)) return ''
  return `<details class="extra impact"><summary>어느 조건이 결과를 바꿨나요? ${icon('down', 17)}</summary>
    <p>인원과 제외한 후보는 그대로 두고, 한 번에 한 조건만 빼고 다시 계산했어요.</p>
    ${rows
      .map(
        ({ q, extra, alternative: a }, i) => `<div>
      <a href="${source('q', q)}" ${ext}><i class="dot f${i}"></i><b>${h(label(t, q))}</b> ${icon('open', 13)}</a>
      <p>이 조건을 빼면 ${a ? `<a href="${source('e', a.slug)}" ${ext}><b>${h(a.name)}</b></a> 후보가 맨 앞에 와요.` : '첫 후보는 그대로예요.'}
      ${extra ? `후보가 ${extra}개 늘어요.` : '후보 수도 같아요.'}</p>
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
  if (state.room) return '같은 후보에 모두 동의하면 결정돼요.'
  return state.qs.length > 1
    ? '각 조건에서 고르게 언급된 후보부터 보여드려요.'
    : '이 질문에서 자주 언급된 후보부터 보여드려요.'
}
export function results(t, m, state) {
  const { qs, final } = state
  const title = m.count
    ? qs.length === 1
      ? '같은 이유로 찾은 후보 ' + m.count + '개'
      : '모든 이유가 겹치는 후보 ' + m.count + '개'
    : !m.top.length
      ? '남은 후보가 없어요'
      : '공통 후보가 없어요'
  const desc = !m.top.length
    ? t.key === 'game'
      ? '이 인원이 함께할 수 있다고 확인된 게임이 없어요. 다른 조건으로 찾아보세요.'
      : '제외한 후보를 다시 넣거나 다른 조건으로 찾아보세요.'
    : !m.count
      ? m.plans?.length
        ? '한 번에 다 맞는 후보가 없어요. 두 번으로 나누거나 조건을 바꿔 보세요.'
        : '일부 조건에서만 언급된 후보예요. 바꿔도 괜찮은 조건만 조정해 보세요.'
      : contextLine(t, m, state)
  const more = !final && m.closest > m.top.length
  return `<section id="results" class="results" aria-label="의견을 모은 결과">
    ${
      final
        ? '<h2 class="sr-only">최종 결정</h2>'
        : `<div class="meeting">${logo}</div>
    <div class="result-heading"><h2 tabindex="-1">${title}</h2><p>${desc}</p></div>`
    }
    ${
      !final && m.top.length > 1
        ? `<div class="result-tools"><button class="text-link" type="button" data-action="compare">${icon('compare', 17)} 두 후보 비교</button>
      ${firstChoices(t, m, state)}</div>`
        : firstChoices(t, m, state)
    }
    ${!final ? twoDatePanel(t, qs, m.plans, false, state.size) : ''}
    ${changingReasons(t, m, state)}
    ${m.top.map((r, i) => resultCard(t, r, i, state)).join('')}
    ${more ? `<button type="button" data-action="show-more" class="more-results btn line">${icon('plus', 17)} 후보 더 보기 <small>${m.top.length} / ${m.closest}</small></button>` : ''}
    ${removedChoices(state)}
    ${!final ? impact(t, m, qs) : ''}
    ${
      t.key === 'game' && !final
        ? `<details class="extra limits"><summary>플레이 인원을 확인했어요 ${icon('down', 17)}</summary>${
            m.tooSmall.length
              ? `<strong>함께하기엔 자리가 부족해요</strong>
          <p>${m.tooSmall.map((g) => `<a href="${h(g.source)}" ${ext}>${h(g.name)} · 최대 ${g.max}명 ${icon('open', 12)}</a>`).join('　')}</p>`
              : ''
          }
        <p>인원이 확인된 게임만 남겼어요. ${m.unknown ? '확인하지 못한 ' + m.unknown + '개는 보류했어요. ' : ''}모드나 서버에 따라 조건이 달라질 수 있어요. 구매 전 기기 사양과 이용 조건을 확인해 주세요.</p></details>`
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
    <p class="hint">최근 4주간 AI 답변에서 언급된 횟수예요. 더 자주 나온 쪽에 색을 표시했어요.</p>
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

export function samplePanel(t, picks, m, removedItems = [], local = false) {
  const qs = [...new Set(picks.map((p) => p.q))]
  return `<div class="decision-board">
    <div class="decision-context">
      ${secondaryHeader(t, t.title, local ? '직접 모은 의견이에요. 각자 고른 조건을 확인해 보세요.' : '의견을 눌러 우리 취향으로 바꿔 보세요.')}
      ${sampleHeader(t, picks)}
      <button class="quiet fresh-round" data-action="fresh">${icon('phone', 17)} 한 기기로 처음부터 고르기</button>
    </div>
    <div class="decision-content">${results(t, m, { qs, local, size: picks.length, named: picks.some((p) => p.id), removed: removedItems.length, removedItems })}</div>
    <div class="decision-bottom">
      <div class="end-actions"><button class="btn line" data-action="share">${icon('link', 17)} 의견 링크 복사</button>
        <button class="btn ${local ? 'line' : 'solid'}" data-action="convert">${icon('users', 18)} ${local ? '각자 투표하기' : '친구와 결정하기'}</button></div>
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
  const when = t.key === 'movie' ? ['이번 주', '다음 주'] : ['이번에', '다음에']
  const supported = t.questions.filter(({ slug }) => row.evidence.some((s) => s.q === slug))
  const absent = t.questions.filter((q) => !supported.includes(q))
  return `<article class="show-slot">
    <div class="when">${when[index]}</div>
    <div><h3><a href="${entityUrl(t, row)}">${h(row.name)} ${icon('right', 17)}</a></h3>
      <div class="show-counts">${supported
        .map(({ slug }) => {
          const { n, d } = row.evidence.find((s) => s.q === slug)
          return originalQuestion(t, slug, `<span>${h(reasonName(t, slug))}</span> <b>${n}/${d}</b>`)
        })
        .join('')}</div>
      ${row.game ? `<a class="game-limit" href="${h(row.game.source)}" ${ext}>${h(row.game.mode)} 최대 ${row.game.max}명 ${icon('open', 12)}</a>` : ''}
      <p class="left-out">${absent.map(({ slug }) => originalQuestion(t, slug, h(reasonName(t, slug)))).join(' · ')} 질문에는 언급 없음</p>
    </div>
    <a class="show-source" href="${source('e', row.slug)}" ${ext} aria-label="${h(row.name)} GenRank 원문">GenRank ${icon('open', 13)}</a>
  </article>`
}

// Both the server HTML and subsequent changes use the same evidence and controls.
export function twoDatePanel(t, qs, plans, featured = false, size = qs.length) {
  if (!plans?.length) return ''
  const questions = qs.map((q) => qFor(t, q)).filter(Boolean)
  const keep = qs.filter((q) => plans.some((p) => p.both.includes(q)))
  const active = keep[0]
  const bill = {
    topic: { key: t.key, name: t.name, unit: t.unit, week: t.week, questions },
    plans,
    featured,
    size,
  }
  const start = plans.find((p) => p.both.includes(active)) || plans[0]
  const name = t.key === 'movie' ? '두 편' : '두 번의 약속'
  const action = t.key === 'movie' ? '두 편 저장' : '약속 저장'
  return `<section class="double-bill${featured ? ' featured' : ''}" data-bill="${h(JSON.stringify(bill))}" aria-label="${name}으로 모든 조건 챙기기">
    ${
      featured
        ? ''
        : `<h3>${name}으로 나눠 볼까요?</h3>
      <p class="hint">모든 조건이 적어도 한 번씩 등장해요. ${keep.length ? '두 번 모두 나온 조건을 골라 보세요.' : '두 번 다 언급된 조건은 없어요. 꼭 지킬 조건이 있다면 다시 골라 주세요.'}</p>`
    }
    ${
      keep.length
        ? `<fieldset class="keep"><legend>두 번 다 지킬 조건</legend>
      <div>${keep.map((q) => `<button type="button" data-keep="${h(q)}" aria-pressed="${q === active}">${icon('check', 15)}${h(reasonName(t, q))}</button>`).join('')}</div>
    </fieldset>`
        : ''
    }
    <div class="programme">
      <div class="programme-head">${t.key === 'movie' ? '우리 집 상영표' : '우리의 약속'} <button type="button" data-bill-act="reverse">${icon('reset', 15)} 순서 바꾸기</button></div>
      <div class="slots" aria-live="polite" aria-atomic="true">${start.dates.map((row, i) => billSlot(bill, row, i)).join('')}</div>
      <div class="programme-foot"><span>최근 4주 언급 / 답변</span>${sourceLine(t, 'q', active || qs[0])}</div>
    </div>
    <div class="programme-actions">
      <button class="btn solid" type="button" data-bill-act="save">${icon('bookmark', 18)} ${action}</button>
      <button class="btn line" type="button" data-bill-act="share">${icon('share', 17)} 단톡방 공유</button>
    </div>
    <p class="bill-hint">${featured ? '이 기기에 저장하면 다음 주에도 두 번째 영화를 기억해요.' : '내 기기에만 저장돼요. 모임의 투표와 결정은 그대로예요.'}</p>
  </section>`
}
