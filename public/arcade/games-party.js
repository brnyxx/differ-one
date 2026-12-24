import { inviteCode } from '../invite.js'
import { action, h, sourceLinks, sprite } from './common.js'
import { indexPack, packUrl, randomFor, ratio, searchCards, shuffle, shortNumber, topics } from './data.js'
import { alternatives, linkPoints, pairTitle, partyCode, pitchCards, readPartyCode } from './party.js'

const urlFor = (game, code = '') => '/arcade/' + game + (code ? '/' + code : '')
const button = (label, cmd, kind = 'primary', attrs = '') =>
  action(label, `data-party="${cmd}" ${attrs}`, kind)
const winnerNames = (pair) => pair.left + ' × ' + pair.right
const option = (key, label, match) => `<option value="${h(key)}"${match === key ? ' selected' : ''}>${h(label)}</option>`
const tag = (text) => `<span class="pt-tag">${h(text)}</span>`
const instructions = {
  liar: ['친구들 사이에 AI 한 표', '친구들이 안 낸 카드 중 AI가 가장 자주 추천한 한 장이 섞여요. 그 한 장을 찾아보세요.'],
  telepathy: ['한마디 없이, 같은 한 장', '열두 장 중 마음이 가는 한 장을 동시에 골라요. 둘이 같은 카드를 고르면 득점! AI가 드물게 추천했을수록 점수가 높아요.'],
  pitch: ['두 조건으로 방어막 만들기', '두 조건을 모두 만족하는 후보 한 장으로 친구가 영업해요. AI 추천 횟수는 판정 뒤에만 공개됩니다.'],
}
const prompts = {
  outing: '오늘 다 같이 가고 싶은 곳은?',
  movie: '지금 같이 볼 영화는?',
  game: '지금 가장 켜고 싶은 게임은?',
  trip: '서로 말없이 고른 여행지는?',
}
const inputName = (name) => `<label class="pt-field">이 방에서 쓸 별명
  <input name="party-name" autocomplete="off" maxlength="12" value="${h(name)}" required></label>`
const notice = (text) => `<p class="pt-wait" role="status">${h(text)}</p>`
const practiceText = '연습 상대는 무작위로 골라요. 연습에는 NC와 스탬프가 없어요.'

function rememberRoom({ code, key, topic, expires, title }) {
  const store = 'igyeon:rooms:1'
  try {
    const rooms = JSON.parse(localStorage.getItem(store) || '{}')
    localStorage.setItem(store, JSON.stringify({ ...rooms, [code]: { key, topic, expires, title } }))
  } catch {
    throw new Error('이 기기에서 브라우저 저장을 허용한 후 약속을 다시 열어 주세요.')
  }
  location.assign('/r/' + code)
}

function historyList(ctx) {
  const items = (ctx.pass.party || []).filter((v) => v.game === ctx.game && v.expires > Date.now() && partyCode.test(v.code))
  return items.length ? `<details class="pt-log"><summary>최근 방 이어하기 · ${items.length}개</summary>
    ${items.map((v) => `<a href="${urlFor(ctx.game, v.code)}">${v.practice ? '혼자 연습' : '친구와 함께'} <b class="mono">${v.code}</b> →</a>`).join('')}
    </details>` : ''
}

function invite(room, link) {
  if (room.practice) return ''
  return `<section class="pt-invite">
    <div><p>초대 코드 <strong class="mono">${room.code}</strong></p>
      <div class="row">${button('링크 복사', 'copy', 'secondary')}${button('친구 초대', 'share')}</div>
      <p class="tiny muted">링크나 코드는 함께할 친구에게만 알려 주세요.</p>
      <input aria-label="초대 주소" value="${h(link)}" readonly hidden></div>
    <div>${inviteCode(link)}</div>
  </section>`
}

function roster(room) {
  if (room.practice) return `<p class="pt-tip">${practiceText}</p>`
  if (!room.member) return ''
  const count = room.members.filter((m) => m.ready).length
  const state = { vote: '투표', submit: '제출', choose: '선택' }[room.phase]
  return `<div class="pt-roster" aria-live="polite">
    <b>${room.joined < room.size || !state ? `입장 ${room.joined} / ${room.size}${state ? ' · ' + state + ' ' + count : ''}` : `${state} ${count} / ${room.size}`}</b>
    ${room.members.map((m) => `<span class="${m.ready ? 'pt-ready' : ''}">${m.ready ? '✓ ' : ''}${h(m.name)}${m.name === room.name ? ' (나)' : ''}</span>`).join('')}
    </div>`
}

function evidence(data, s) {
  return `<div class="pt-evidence">
    <span>${h(data.bySlug.get(s.q).label)} · <b>${s.n}/${s.d}</b></span> ${sourceLinks(s)}</div>`
}

function resultLiar(ctx, room, data) {
  const clone = room.result.find((x) => x.clone)
  const s = data.signal(clone.id, room.q)
  const higher = data.byQuestion.get(room.q).filter((row) => row.n > s.n).length
  const reason = higher ? `앞선 ${higher}개는 친구들이 먼저 냈어요. 남은 후보 중 가장 많이 나온 답이에요.` :
    '이 질문에서 AI가 가장 자주 추천한 답이에요.'
  const caught = clone.id === room.vote
  const headline = caught ? 'AI 검거 성공!' : room.vote ? 'AI가 빠져나갔어요' : '투표가 마감됐어요'
  const text = '역 튜링 라이어 · ' + headline + ' AI가 낸 후보는 ‘' + s.name + '’ (' + s.n + '/' + s.d + ')'
  ctx.finish({
    title: headline, subtitle: '역 튜링 라이어 · ' + s.name + ' ' + s.n + '/' + s.d,
    lines: room.result.map((r) => `${r.clone ? 'AI' : '친구'} · ${data.byId.get(r.id).name} · ${r.voters.length}표`),
    text: (room.practice ? '[연습] ' : '') + text, url: location.origin + urlFor('liar'),
  })
  return `<section class="pt-prize">
      ${sprite('liar', 64)}
      <div>${tag('AI의 한 장')}<h2>${h(headline)}</h2>
      <strong class="bright">${h(s.name)} · ${s.n}/${s.d}</strong>
      <p>${reason}</p>
      <p>${clone.voters.length}명이 AI를 알아봤어요.${room.practice ? '' : ' 내 보상 +' + room.reward + ' NC'}</p></div>
    </section>
    ${room.practice ? `<a class="primary full pt-link" href="/arcade/liar">친구와 새 판 열기</a>` :
      `<div class="stack">${button(room.hasPromise ? '우리 약속 투표 열기' : '친구들이 낸 후보로 약속 잡기', 'promise')}
      <p class="muted tiny">이 방의 참여자만 같은 투표에 들어갑니다. AI 후보를 뺀 뒤 모두 동의하면 일정을 달력에 담을 수 있어요.</p></div>`}
    <section class="stack"><h3>누가 누구를 의심했을까?</h3>
    ${room.result.map((r) => {
      const item = data.signal(r.id, room.q)
      return `<article class="pt-file${r.clone ? ' is-clone' : ''}">
        <div class="between"><strong>${h(item.name)}</strong><b>${r.voters.length}표</b></div>
        <p class="tiny">낸 사람 · ${r.clone ? 'AI' : h(r.owners.join(', '))} / 지목 · ${h(r.voters.join(', ') || '없음')}</p>
        ${evidence(data, item)}</article>`
    }).join('')}</section>`
}

// The game may be using a previous week's deck. The appointment picker takes
// a current raw entity ID and a question that actually contains that answer.
function propose(current, candidates, label, size) {
  const s = candidates.find((row) => current.signal(row.id, row.q))
  if (!s) return `<p class="pt-tip">이번 주에는 같은 질문에 이 후보가 없어요.</p>
    <a class="secondary full pt-link" href="/new/${candidates[0].topic}?size=${size}">다른 후보로 약속 잡기</a>`
  const { topic, raw, maxPlayers } = current.byId.get(s.id)
  const condition = `q=${encodeURIComponent(s.q)}&size=${size}`
  if (topic === 'game' && !(maxPlayers >= size)) return `
    <p class="pt-tip">이 게임은 ${size}명이 함께할 수 있는지 확인되지 않았어요.</p>
    <a class="secondary full pt-link" href="/new/game?${h(condition)}">같은 조건에서 ${size}인 게임 찾기</a>`
  const url = `/new/${topic}?id=${encodeURIComponent(raw)}&${condition}`
  return `<a class="primary full pt-link" data-proposal href="${h(url)}">${label}</a>`
}

// Pairs are ordered by score. In a larger room my best partner may differ
// from the room's winners, including when every one of my own picks missed.
const myPair = (room) => room.pairs.find((p) => p.left === room.name || p.right === room.name)

function sharedPick(ctx, room, data) {
  const pair = myPair(room)
  if (room.practice || !pair.score) return ''
  const matches = room.results.flatMap((plays, i) => {
    if (!pair.hits[i]) return []
    const mine = plays.find((p) => p.name === room.name)
    return [data.signal(mine.id, mine.q)]
  })
  const card = matches.sort((a, b) => ratio(a) - ratio(b))[0]
  const question = data.bySlug.get(card.q)
  return `<section class="pt-match">
    <div class="between">${tag(matches.length > 1 ? '둘이 맞힌 가장 희귀한 한 장' : '둘이 고른 한 장')}
      <b class="gold">${pair.score}점</b></div>
    <p class="pt-tip">${h(winnerNames(pair))} · 세 판 중 ${matches.length}판 일치</p>
    <h3>${h(card.name)}</h3>
    <p data-measurement>두 사람 모두 이 카드를 골랐어요. ‘${h(question.label)}’에 대한
      AI 답변 <strong>${card.d}회 중 ${card.n}회</strong> 등장했어요.</p>
    ${sourceLinks(card)}
    ${propose(ctx.data, [card], '이 카드로 주말 약속 잡기', room.joined)}
  </section>`
}

function missedPicks(room, data) {
  const partner = myPair(room)
  if (partner.score) return []
  const other = partner.left === room.name ? partner.right : partner.left
  return room.results.map((plays) => {
    const item = (name) => {
      const pick = plays.find((p) => p.name === name)
      return data.signal(pick.id, pick.q)
    }
    return { mine: item(room.name), theirs: item(other), other }
  })
}

function comparePicks(rows) {
  const side = (card, other) => `<span>
    <b>${h(card.name)}</b>
    <small>${card.n}/${card.d} ${card.n < other.n ? '<em>더 드문 픽</em>' : card.n === other.n ? '· 동률' : ''}</small>
  </span>`
  return `<section class="pt-differences">
    <h3>어디서 엇갈렸을까?</h3>
    <p class="muted tiny">질문별 AI 언급 횟수예요. 한 줄로 영업할 내 카드를 골라 보세요.</p>
    <div class="pt-column-labels"><b>내 픽</b><b>${h(rows[0].other)}의 픽</b></div>
    ${rows.map(({ mine, theirs }, i) => `<button type="button" class="pt-versus" data-party="compare"
      aria-pressed="${i === 0}" data-value="${i}">
      ${side(mine, theirs)}${side(theirs, mine)}
    </button>`).join('')}
    <label class="pt-field" for="pt-message">내 픽 · <strong data-pick-name>${h(rows[0].mine.name)}</strong></label>
    <input id="pt-message" autocomplete="off" maxlength="90" placeholder="이 카드의 매력을 한 줄로 적어 보세요.">
    ${button('엇갈린 카드로 한 줄 영업하기', 'recommend')}
    <p class="tiny muted">고른 카드와 한 줄만 공유해요. 방 코드와 별명은 빠져요.</p>
  </section>`
}

function resultPairs(ctx, room, data) {
  const best = room.pairs[0]
  const ties = room.pairs.filter((p) => p.score === best.score)
  const misses = missedPicks(room, data)
  const title = best.score ? pairTitle(best.score) : '세 번 다 다른 선택!'
  const lines = room.results.map((plays, i) => {
    if (best.score === 0) return misses[i].mine.name + ' ↔ ' + misses[i].theirs.name
    const card = data.byId.get(plays.find((p) => p.name === best.left).id)
    return 'ROUND ' + (i + 1) + ' · ' + (best.hits[i] ? card.name + ' +' + best.hits[i] : '엇갈림')
  })
  const text = `소울메이트 텔레파시 · ${title} · 우리 방 최고 ${best.score}/300점! ${lines.join(' / ')}`
  ctx.finish({
    title, subtitle: pairTitle(best.score) + ' · 최고 ' + best.score + '점', lines, week: room.week,
    text: (room.practice ? '[연습] ' : '') + text, url: location.origin + urlFor('telepathy'),
  })
  return `<div class="pt-prize"><div class="pt-trophy">${sprite('telepathy', 58)}</div><div>
    <span class="gold">${best.score === 0 ? pairTitle(0) : ties.length > 1 ? '공동 1위' : '최고의 짝꿍'} · ${best.score}/300점</span>
    <h2>${title}</h2>
    ${ties.length === 1 ? `<p>${h(winnerNames(best))}</p>` : ''}
    ${room.practice ? '' : `<p>내 최고 조합 기준 +${room.reward} NC</p>`}</div></div>
    ${misses.length ? comparePicks(misses) : sharedPick(ctx, room, data)}
    ${room.pairs.length > 1 ? `<section><h3>전체 조합</h3>${room.pairs.map((p) =>
      `<div class="pt-pair"><span>${p.score === best.score ? '★ ' : ''}${h(winnerNames(p))}</span><b>${p.score}점</b></div>`).join('')}</section>` : ''}
    ${room.results.map((plays, i) => `<details class="pt-log" ${i === 2 && !misses.length ? 'open' : ''}>
        <summary>${h(lines[i])}</summary>${playsList(data, plays)}</details>`).join('')}
    ${room.practice ? '<a href="/arcade/telepathy" class="primary full pt-link">친구와 새 판 열기</a>' : ''}`
}

function playsList(data, plays) {
  const groups = new Map()
  for (const p of plays) {
    if (!groups.has(p.id)) groups.set(p.id, { ...p, names: [] })
    groups.get(p.id).names.push(p.name)
  }
  return [...groups.values()].map(({ id, q, names }) => {
    const s = data.signal(id, q)
    return `<div class="pt-file"><div class="between"><strong>${h(s.name)}</strong>
      <b class="bright">${names.length > 1 ? '+' + linkPoints(s) + '점' : '0점'}</b></div>
      <p class="tiny">${h(names.join(' · '))}</p>${evidence(data, s)}</div>`
  }).join('')
}

function resultPitch(ctx, room, data) {
  const { id, text } = room.offer
  const a = data.signal(id, room.a)
  const b = data.signal(id, room.b)
  const headline = room.accept ? '영업 성공!' : '방어 성공!'
  const score = room.accept ? '희귀도 ' + room.score + '점' : '영업 점수 0점'
  const lines = [a, b].map((s) => data.bySlug.get(s.q).label + ' · ' + s.n + '/' + s.d)
  ctx.finish({ title: headline, subtitle: a.name + ' · ' + score, lines,
    text: '취향 방어전 ' + headline + ' ‘' + a.name + '’ · ' + score,
    url: location.origin + urlFor('pitch') })
  return `<div class="pt-prize">${sprite('pitch', 64)}<div><p class="bright">${h(room.members[room.accept ? 1 : 0].name)} 승리</p>
    <h2>${headline}</h2><p>${score} · 내 보상 +${room.reward} NC</p></div></div>
    <section class="pt-file"><h3>${h(a.name)}</h3><blockquote>“${h(text)}”</blockquote>
      ${evidence(data, a)}${evidence(data, b)}</section>
    ${room.accept ? propose(ctx.data, [a, b], '이 카드로 주말 약속 제안하기', room.joined) : ''}
    <p class="muted tiny">솔깃하면 100점에서 두 조건의 평균 언급률 × 90을 뺀 점수를 받아요.</p>`
}

export function mount(ctx) {
  const { game, root, code } = ctx
  let data = ctx.data
  let room
  let working = false
  let polling = false
  let lastSeen = 0
  let waitForPromiseUntil = 0
  let timer
  let hearing
  let selected = ''
  let query = ''
  let shown = 12
  let memo = ''
  let nickname = ctx.pass.name
  let size = 2
  let pocket = []
  let topic = data.byQuestion.size ? (data.questions.some((q) => q.topic === 'movie') ? 'movie' : data.questions[0].topic) : ''
  let first, second
  const $ = (selector) => root.querySelector(selector)
  const link = location.origin + urlFor(game, code)
  const choices = () => data.questions.filter((q) => q.topic === topic)
  const setQuestions = () => {
    const rows = choices()
    first = (rows.find((q) => q.slug === 'korean-films-all-time-ko' || q.slug === 'gaming-pc-best-general-2') || rows[0])?.slug
    second = alternatives(data, first, '')[0]?.q.slug || rows.find((q) => q.slug !== first)?.slug
  }
  setQuestions()

  function screen(markup) {
    root.innerHTML = `<div class="pt-screen stack">${markup}</div>`
  }
  const tabs = (active) => game === 'pitch' ? `<div class="grid2 pt-tabs">
      ${button('영업 방어전', 'pitch-mode', 'secondary', `aria-pressed="${active === 'pitch'}"`)}
      ${button('AI 변호사 30초', 'lawyer-mode', 'secondary', `aria-pressed="${active === 'lawyer'}"`)}
    </div>` : ''
  function field(label, id, options) {
    return `<label class="pt-field">${label}<select name="${id}">${options}</select></label>`
  }
  function home() {
    clearInterval(timer)
    ctx.finish(null)
    const [heading, body] = instructions[game]
    const common = game === 'pitch' ? pitchCards(data, first, second).length : 0
    const selectTopic = field('주제', 'topic', Object.entries(topics)
      .filter(([key]) => data.questions.some((q) => q.topic === key))
      .map(([key, label]) => option(key, label, topic)).join(''))
    const count = field('함께할 인원', 'size', [2, 3, 4, 5, 6].map((v) => option(v, v + '명', size)).join(''))
    const selectQ = field(game === 'pitch' ? '첫 번째 조건' : '우리의 질문', 'first',
      choices().map((q) => option(q.slug, q.label, first)).join(''))
    const selectB = field('두 번째 조건', 'second',
      choices().filter((q) => q.slug !== first).map((q) => option(q.slug, q.label, second)).join(''))
    screen(`${tabs('pitch')}<div class="pt-prize">${sprite(game, 60)}<div>
      <h2>${heading}</h2><p>${body}</p></div></div>
      <div class="panel stack">
        <div class="grid2">
          ${game === 'telepathy' ? '' : selectTopic}
          ${game === 'pitch' ? inputName(nickname) : count}
          ${game === 'liar' ? '' : game === 'pitch' ? selectQ + selectB : inputName(nickname)}
        </div>
        ${game === 'liar' ? `${selectQ}${inputName(nickname)}
          <p class="tiny muted">${topic === 'game' ? '게임은 전원이 같이 플레이할 수 있는 후보로 참여해요. ' : ''}투표가 끝나면 낸 카드와 지목한 카드가 별명과 함께 공개돼요.</p>` : ''}
        ${game === 'pitch' ? `<div class="pt-conditions"><b>${h(data.bySlug.get(first)?.label)}</b><b>${h(data.bySlug.get(second)?.label)}</b></div>` : ''}
        ${game === 'pitch' ? (common ? `<p class="pt-tip">두 조건을 모두 통과한 후보가 ${common}개 있어요.</p>` :
          `<div class="stack"><p class="pt-tip">두 조건이 겹치지 않아요. 두 번째 조건을 바꿔 보세요.</p>
          <div class="row">${alternatives(data, first, second).map(({ q, count }) =>
            button(`${q.label} · ${count}개`, 'change', 'secondary', `data-value="${h(q.slug)}"`)).join('')}</div></div>`) : ''}
        ${button(game === 'pitch' ? '방어막 링크 만들기' : '초대방 만들기', 'create', 'primary',
          game === 'pitch' && !common ? 'disabled' : '')}
        ${game === 'pitch' ? '' : button('혼자 연습하기 · 보상 없음', 'practice', 'ghost')}
      </div>
      <p class="tiny muted center">친구와의 초대방은 7일간 이어 할 수 있어요.</p>
      <details class="pt-log"><summary>받은 코드로 입장하기</summary>
        <div class="pt-enter"><input name="invite" aria-label="초대 코드 9자리 또는 링크"
          placeholder="초대 코드 또는 링크" autocomplete="off" autocapitalize="characters" maxlength="256">
          ${button('입장', 'enter', 'secondary')}</div>
      </details>
      ${historyList(ctx)}`)
  }

  function chooseFromDeck() {
    const normalized = searchCards(pocket, query.trim(), pocket.length)
    const options = normalized.slice(0, shown)
    return `<div class="grid2">${options.map((c) => `<button type="button" class="choice pt-card"
        data-party="card" data-value="${h(c.id)}" aria-pressed="${c.id === selected}">
        <strong>${h(c.name)}</strong>${game === 'pitch' ?
          `<small>${c.pitch.a.n}/${c.pitch.a.d} · ${c.pitch.b.n}/${c.pitch.b.d}${c.pitch.mean === pocket[0].pitch.mean ? ' · 최저' : ''}</small>` : ''}
        </button>`).join('')}</div>
      ${!options.length ? '<p class="pt-tip">조건에 맞는 이름이 없어요. 다른 이름이나 초성으로 검색해 보세요.</p>' :
        normalized.length > options.length ? button(`후보 더 보기 · ${options.length}/${normalized.length}`, 'more', 'ghost') : ''}`
  }
  function choiceBar() {
    const row = data.byId.get(selected)
    return `<b>${row ? h(row.name) : '한 장을 선택해 주세요.'}</b>
      ${button(game === 'pitch' ? '영업 보내기' : '가리고 제출', 'submit', 'primary', row ? '' : 'disabled')}`
  }
  function selector() {
    if (game === 'liar') {
      const allowed = room.eligible && new Set(room.eligible)
      const rows = data.byQuestion.get(room.q).filter((s) => !allowed || allowed.has(s.id))
      const rng = randomFor(room.code + '/' + room.name)
      // Keep well-known suggestions within reach without exposing their ranks.
      const common = rows.slice(0, 4)
      const rest = shuffle(rows.slice(4), rng)
      pocket = [...shuffle([...common, ...rest.slice(0, 8)], rng), ...rest.slice(8)]
        .map((s) => data.byId.get(s.id))
    } else {
      pocket = pitchCards(data, room.a, room.b).map((p) => ({ ...data.byId.get(p.id), pitch: p }))
    }
    return `<div class="stack">
      ${game === 'pitch' ? `<h3>친구에게 영업할 한 장</h3>
        <p class="muted tiny">두 조건을 통과한 ${pocket.length}장. 위쪽일수록 드물어요. 친구에게는 숫자를 가립니다.</p>
        <label class="pt-field">한 줄 영업 멘트
          <textarea name="memo" rows="2" maxlength="90" placeholder="친구가 솔깃할 한마디" required>${h(memo)}</textarea></label>` : '<h3>내가 진짜 고르고 싶은 한 장</h3><p class="tiny muted">투표가 끝나면 누가 냈고 누구를 지목했는지 공개돼요.</p>'}
      <input type="search" name="query" aria-label="후보 이름 또는 초성 검색" autocomplete="off" placeholder="이름이나 초성으로 검색" value="${h(query)}">
      <div class="pt-pocket">${chooseFromDeck()}</div>
      <div class="pt-submit">${choiceBar()}</div>
      </div>`
  }

  function liarStage() {
    if (room.phase === 'submit') {
      const ready = room.members.filter((m) => m.ready).length
      return `${room.pick ? notice('‘' + data.byId.get(room.pick).name + '’ 제출 완료. 다른 친구를 기다려요.') : selector()}
        ${room.owner && room.pick && ready >= 2 ? button('지금 마감하고 투표 열기 · ' + ready + '명', 'open', 'secondary') : ''}`
    }
    return `<div class="stack"><h2>AI가 낸 한 장은?</h2>
      <p class="muted">친구들이 내지 않은 후보 중 가장 자주 추천된 한 장이 숨어 있어요. 토론 후 한 표를 던져요.${room.ballot.length <= room.size ? ' 겹친 후보는 한 장으로 합쳤어요.' : ''}</p>
      <div class="grid2">${room.ballot.map((id, i) => `<button type="button" class="choice pt-target"
          data-party="vote" data-value="${h(id)}"${room.vote || id === room.pick ? ' disabled' : ''}
          aria-pressed="${id === room.vote}">
          <span class="mono">${shortNumber(i + 1)} ${room.pick === id ? '· 내가 제출' : room.vote === id ? '· 내 지목' : ''}</span>
          <strong>${h(data.byId.get(id).name)}</strong></button>`).join('')}</div>
      ${room.vote ? notice('투표 완료! 모두 지목하면 함께 공개해요.') : ''}
      ${room.vote && room.owner ? button('남은 표 없이 마감하고 공개', 'reveal', 'ghost') : ''}</div>`
  }

  function telepathyStage() {
    if (room.phase === 'waiting') {
      return `${notice('모두 입장하면 첫 번째 보드가 열립니다.')}
        ${room.owner && room.joined >= 2 ? button('모인 인원으로 시작 · ' + room.joined + '명', 'start') : ''}`
    }
    if (room.round > lastSeen) {
      const best = room.pairs[0]
      const hit = room.pairs.some((p) => p.hits.at(-1))
      return `<article class="stack"><div class="pt-prize">${sprite(game, 56)}
        <div>${tag('ROUND ' + room.round)}<h2>${hit ? '통했어요!' : '엇갈렸어요'}</h2>
        <p>현재 최고 조합 · ${best.score}점</p></div></div>
        ${playsList(data, room.results.at(-1))}
        ${button('다음 라운드 열기 →', 'next')}</article>`
    }
    const locked = Number.isInteger(room.pos)
    return `<div class="stack">
      <div class="between">${tag('ROUND ' + (room.round + 1) + ' / 3')}<b>${topics[room.board.topic]}</b></div>
      <h2>${h(prompts[room.board.topic])}</h2>
      ${locked ? notice('선택을 잠갔어요. 친구가 고를 때까지 비밀!') : '<p class="muted tiny">한 번 누르면 확정 · 24/24는 5점, 1/24는 특별 보너스로 100점</p>'}
      <div class="grid2 pt-twelve">
        ${room.board.cards.map(({ id }, i) => `<button type="button" data-party="choose" data-value="${i}"
          class="choice pt-card" aria-pressed="${i === room.pos}"${locked ? ' disabled' : ''}>
          <small class="mono">${shortNumber(i + 1)}</small><strong>${h(data.byId.get(id).name)}</strong>
        </button>`).join('')}
      </div></div>`
  }

  function pitchStage() {
    if (room.phase === 'offer') {
      return room.owner ? notice('초대한 친구가 한 줄을 보내면 도착해요. 나중에 이 링크로 돌아와도 돼요.') : selector()
    }
    const item = data.byId.get(room.offer.id)
    return `<article class="pt-file pt-quote">
      ${tag(room.owner ? '친구의 영업' : '보낸 한 줄')}
      <h2>${h(item.name)}</h2>
      <blockquote>“${h(room.offer.text)}”</blockquote>
      ${room.owner ? `<p class="muted tiny">판정하면 두 조건의 실제 언급 수가 공개돼요.</p>
        <div class="grid2">${button('솔깃함!', 'accept')}${button('안 끌려요', 'decline', 'secondary')}</div>` :
        notice('영업 완료. 이 링크로 돌아오면 친구의 판정을 볼 수 있어요.')}
      </article>`
  }

  function showRoom() {
    const qs = [room.q, room.a, room.b].filter(Boolean).map((q) => data.bySlug.get(q)?.label)
    const prompt = qs.length ? `<div class="pt-question"><b>${topics[room.topic]}</b> ${h(qs.join(' ＋ '))}</div>` : ''
    if (!room.member) {
      const joinable = room.joined < room.size && ['submit', 'waiting', 'offer'].includes(room.phase)
      screen(`${prompt}<section class="panel stack"><h2>${joinable ? '친구의 초대장이 도착했어요' : '이미 시작한 방이에요'}</h2>
        ${joinable ? `<p class="muted">${h(instructions[game][1])}</p>${inputName(nickname)}
          ${button(`입장하기 · ${room.joined}/${room.size}명`, 'join')}` :
          `<p class="muted">참여했던 브라우저에서 링크를 다시 열어 주세요.</p><a class="primary full pt-link" href="${urlFor(game)}">새 판 열기</a>`}
        </section>`)
      return
    }
    const banner = room.week !== ctx.data.week ? `<p class="pt-tip">방을 만든 ${h(room.week)} 측정 주로 플레이 중이에요.</p>` : ''
    if (room.phase === 'done') {
      if (game === 'liar' && !room.practice && !room.hasPromise && !waitForPromiseUntil)
        waitForPromiseUntil = Date.now() + 10 * 60000
      const results = { liar: resultLiar, telepathy: resultPairs, pitch: resultPitch }
      screen(`${banner}${prompt}${room.practice ? roster(room) : ''}${results[game](ctx, room, data)}`)
      return
    }
    const stage = { liar: liarStage, telepathy: telepathyStage, pitch: pitchStage }[game]
    screen(`${banner}${prompt}<div class="pt-status">${roster(room)}</div>
      ${room.joined < room.size ? invite(room, link) : ''}
      ${stage()}<div class="pt-network" role="status"></div>`)
  }

  async function update(next) {
    if (next.week !== data.week) {
      const response = await fetch(packUrl(next.week))
      if (!response.ok) throw new Error('이 방의 주차 자료를 열 수 없어요.')
      data = indexPack(await response.json())
      if (data.week !== next.week) throw new Error('초대된 방의 데이터와 측정 주가 달라요.')
    }
    const previous = room
    room = next
    if (room.phase === 'done' && previous?.phase === 'done' && room.hasPromise && $('[data-party="promise"]')) {
      $('[data-party="promise"]').textContent = '우리 약속 투표 열기'
      return
    }
    if (previous && previous.member && room.member && previous.phase === room.phase &&
        previous.round === room.round && previous.pick === room.pick && previous.vote === room.vote &&
        previous.pos === room.pos && room.phase !== 'done' && room.phase !== 'waiting' &&
        game !== 'pitch' && (!room.owner || !room.pick)) {
      // Do not interrupt composing Korean in the search field when another person submits.
      $('.pt-status').innerHTML = roster(room)
      if (room.joined === room.size) $('.pt-invite')?.remove()
      return
    }
    showRoom()
    if (previous && (previous.phase !== room.phase || previous.round !== room.round || previous.member !== room.member))
      root.scrollIntoView({ block: 'start' })
  }

  const waiting = () => room?.phase !== 'done' || (!room.hasPromise && waitForPromiseUntil > Date.now())
  function schedulePoll() {
    if (room?.member && waiting() && !document.hidden) {
      clearTimeout(timer)
      const interval = room.phase === 'done' ? 6000 : game === 'pitch' ? 3000 : room.size >= 4 ? 2400 : 1600
      timer = setTimeout(() => poll(), interval)
    }
  }
  async function poll(force = false) {
    if (polling || working || document.hidden) return
    polling = true
    try {
      const res = await ctx.act('poll', { code, version: force ? undefined : room?.version })
      if (working) return
      if (res.room && (!room || res.room.version >= room.version)) await update(res.room)
      if ($('.pt-network')) $('.pt-network').textContent = ''
    } catch (error) {
      if (room?.phase === 'done') {
        if ([403, 404, 410].includes(error.status)) waitForPromiseUntil = 0
        return
      }
      const box = $('.pt-network')
      if (box && ![403, 404, 410].includes(error.status)) box.textContent = '연결을 다시 시도하고 있어요.'
      else {
        room = null
        screen(`<p class="pt-tip" role="alert">${h(error.message)}</p>${button('다시 연결', 'refresh', 'secondary')}
          <a class="primary pt-link" href="${urlFor(game)}">새 판 열기</a>`)
      }
    } finally {
      polling = false
      schedulePoll()
    }
  }

  function lawyer() {
    clearInterval(timer)
    ctx.finish(null)
    const event = ctx.pass.hearing
    const active = event?.week === data.week && event.ends > Date.now() - 600000
    if (active) return showHearing(event)
    screen(`${tabs('lawyer')}
      <section class="pt-prize">${sprite('pitch', 68)}<div><h2>AI를 변호해 주세요</h2>
      <p>다른 AI가 아무도 추천하지 않은 한 장. 30초 안에 왜 이걸 유독 좋아했을지 친구에게 설명하세요.</p></div></section>
      <p class="muted tiny">한 기기에서 같이 해요. 시간이 끝나면 친구에게 화면을 건네 판결을 받아요.</p>
      ${button('사건 뽑고 30초 시작', 'defend')}`)
  }
  function showHearing(event, remaining = event.ends - Date.now(), accepted) {
    hearing = event
    const s = data.signal(event.id, event.q)
    const [[model, n, total]] = s.by
    const label = data.bySlug.get(s.q).label
    const done = typeof accepted === 'boolean'
    const title = accepted ? '무죄! 설득 성공' : '기각! 과대 추천'
    screen(`${tabs('lawyer')}<section class="pt-trial">
        <article class="pt-file stack">${tag('사건 기록 · ' + label)}
        <h2>${h(s.name)}</h2>
        <p>${h(model)} 혼자 ${n}/${total}회 추천했어요.</p>
        <p class="tiny muted">나머지 ${data.models.length - 1}곳의 추천은 0회</p>${evidence(data, s)}</article>
        ${done ? `<div class="pt-prize">${sprite('pitch', 56)}<h2>${title}</h2></div>` :
          `<div class="pt-clock">
            <svg viewBox="0 0 120 120" aria-hidden="true"><circle cx="60" cy="60" r="50" />
              <circle cx="60" cy="60" r="50" pathLength="100" stroke-dasharray="100" stroke-dashoffset="0"/></svg>
            <b class="mono" role="timer">30</b>
          </div>`}
      </section>
      ${done ? button('다른 사건 맡기', 'defend') :
        `<p class="center" role="status" id="pt-judge-text">당신이 이 후보를 추천한 AI라면? 지금 변론하세요.</p>
        <div class="grid2">${button('인정 · 무죄', 'acquit', 'primary', 'disabled')}
          ${button('기각 · 과대 추천', 'reject', 'secondary', 'disabled')}</div>`}`)
    if (done) {
      const text = `AI 변호사 30초 · ${title} · ${label}에 ‘${s.name}’ 추천한 ${model} 변호 완료!`
      ctx.finish({ title, subtitle: 'AI 변호사 30초', lines: [label, s.name, model + ' ' + n + '/' + total], text })
      return
    }
    const target = Date.now() + remaining
    function tick() {
      const left = Math.max(0, target - Date.now())
      const clock = $('.pt-clock')
      if (!clock) return clearInterval(timer)
      $('b[role="timer"]').textContent = Math.ceil(left / 1000)
      $('.pt-clock circle:last-child').setAttribute('stroke-dashoffset', 100 - left / 300)
      if (left) return
      clearInterval(timer)
      $('#pt-judge-text').textContent = '변론 종료! 친구에게 화면을 넘겨 판결을 받아요.'
      $('[data-party="acquit"]').disabled = false
      $('[data-party="reject"]').disabled = false
    }
    clearInterval(timer)
    timer = setInterval(tick, 200)
    tick()
  }

  async function copy() {
    try {
      await navigator.clipboard.writeText(link)
      ctx.notify('초대 링크를 복사했어요.')
    } catch {
      const field = $('.pt-invite input')
      if (field) {
        field.hidden = false
        field.select()
      }
      ctx.notify('선택한 초대 주소를 복사해 주세요.')
    }
  }

  async function perform(cmd, value) {
    if (cmd === 'create' || cmd === 'practice') {
      const res = await ctx.act('create', {
        q: first, a: first, b: second, name: nickname.trim() || ctx.pass.name, size, practice: cmd === 'practice',
      })
      location.assign(urlFor(game, res.room.code))
      return
    }
    if (cmd === 'defend') {
      const res = await ctx.act('defend')
      ctx.finish(null)
      return showHearing(res.hearing, res.remaining)
    }
    if (cmd === 'acquit' || cmd === 'reject') {
      const res = await ctx.act('verdict', { accept: cmd === 'acquit', code: hearing.code })
      return showHearing(res.hearing, 0, res.accept)
    }
    if (cmd === 'join') nickname = nickname.trim() || ctx.pass.name
    let payload = {}
    if (cmd === 'join') payload = { name: nickname }
    if (cmd === 'submit') {
      payload = { id: selected }
      if (game === 'pitch') {
        if (!memo.trim()) {
          $('textarea').focus()
          return ctx.notify('친구에게 건넬 한마디를 적어 주세요.')
        }
        payload.text = memo.trim()
        cmd = 'offer'
      }
    }
    if (cmd === 'vote') payload = { id: value }
    if (cmd === 'choose') payload = { round: room.round, pos: Number(value) }
    if (cmd === 'accept' || cmd === 'decline') {
      payload = { accept: cmd === 'accept' }
      cmd = 'judge'
    }
    const res = await ctx.act(cmd, { ...payload, code, version: room.version })
    if (res.appointment) return rememberRoom(res.appointment)
    await update(res.room)
  }

  root.addEventListener('input', (ev) => {
    const { name, value } = ev.target
    if (name === 'party-name') nickname = value
    if (name === 'query') {
      query = value
      shown = 12
      $('.pt-pocket').innerHTML = chooseFromDeck()
      $('.pt-pocket').scrollTop = 0
    }
    if (name === 'memo') memo = value
  })
  root.addEventListener('change', (ev) => {
    const { name, value } = ev.target
    if (name === 'size') size = Number(value)
    if (name === 'topic') {
      topic = value
      setQuestions()
      home()
    }
    if (name === 'first') {
      first = value
      if (first === second) second = alternatives(data, first, '')[0]?.q.slug || choices().find((q) => q.slug !== first)?.slug
      if (game === 'pitch') home()
    }
    if (name === 'second') {
      second = value
      home()
    }
  })
  root.addEventListener('click', (ev) => {
    const target = ev.target.closest('[data-party]')
    if (!target || target.disabled || working) return
    const { party: cmd, value } = target.dataset
    if (cmd === 'copy') return copy()
    if (cmd === 'enter') {
      const id = readPartyCode($('input[name="invite"]').value)
      if (!id) return ctx.notify('친구가 보낸 아홉 자리 코드나 초대 링크를 확인해 주세요.')
      return ctx.busy(() => ctx.openInvite(id))
    }
    if (cmd === 'more') {
      const previous = $('.pt-pocket').scrollTop
      shown += 12
      $('.pt-pocket').innerHTML = chooseFromDeck()
      $('.pt-pocket').scrollTop = previous
      return
    }
    if (cmd === 'share') return ctx.share('함께 한 판 할래요? 초대 코드 ' + code, link)
    if (cmd === 'compare') {
      const card = missedPicks(room, data)[Number(value)].mine
      for (const row of root.querySelectorAll('[data-party="compare"]'))
        row.setAttribute('aria-pressed', String(row === target))
      $('[data-pick-name]').textContent = card.name
      return
    }
    if (cmd === 'recommend') {
      const message = $('#pt-message').value.trim()
      if (!message) {
        $('#pt-message').focus()
        return ctx.notify('이 후보를 고른 이유를 한 줄로 적어 주세요.')
      }
      const index = Number($('[data-party="compare"][aria-pressed="true"]').dataset.value)
      const card = missedPicks(room, data)[index].mine
      const url = location.origin + '/e/' + card.topic + '/' + encodeURIComponent(card.slug) + '?week=' + room.week
      return ctx.share(`내 픽은 ‘${card.name}’! ${message}`, url)
    }
    if (cmd === 'refresh') return poll(true)
    if (cmd === 'change') {
      second = value
      return home()
    }
    if (cmd === 'lawyer-mode') return lawyer()
    if (cmd === 'pitch-mode') return home()
    if (cmd === 'next') {
      lastSeen = room.round
      showRoom()
      return
    }
    if (cmd === 'card') {
      selected = value
      for (const card of root.querySelectorAll('[data-party="card"]'))
        card.setAttribute('aria-pressed', String(card.dataset.value === selected))
      $('.pt-submit').innerHTML = choiceBar()
      return
    }
    void ctx.busy(async () => {
      working = true
      clearTimeout(timer)
      try {
        await perform(cmd, value)
      } catch (error) {
        if (code) {
          working = false
          await poll(true)
        }
        throw error
      } finally {
        working = false
        schedulePoll()
      }
    })
  })
  if (!code) return home()
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) clearTimeout(timer)
    else if (!working && waiting()) void poll(true)
  })
  window.addEventListener('pageshow', (ev) => { if (ev.persisted) void poll(true) })
  screen(notice('초대방을 여는 중이에요.'))
  return poll(true)
}
