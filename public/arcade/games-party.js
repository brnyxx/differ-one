import { face, icon, illustration } from '../art.js'
import { inviteCode } from '../invite.js'
import { byGame } from './games.js'
import { action, aiBadge, h, sourceLinks, sprite } from './common.js'
import { indexPack, packUrl, randomFor, ratio, searchCards, shuffle, shortNumber, topics } from './data.js'
import { canResumePass } from './pass.js'
import { alternatives, linkPoints, pairTitle, partyCode, pitchCards, readPartyCode } from './party.js'

const urlFor = (game, code = '') => '/arcade/' + game + (code ? '/' + code : '')
const button = (label, cmd, kind = 'primary', attrs = '') =>
  action(label, `data-party="${cmd}" ${attrs}`, kind)
const winnerNames = (pair) => pair.left + ' × ' + pair.right
const rewardText = (amount) => amount ? '내 보상 +' + amount + ' NC' : '내 보상 없음'
const option = (key, label, match) => `<option value="${h(key)}"${match === key ? ' selected' : ''}>${h(label)}</option>`
const tag = (text) => `<span class="pt-tag">${h(text)}</span>`
const instructions = {
  liar: '각자 질문에 맞는 카드를 한 장씩 내요. 그 사이에 숨은 AI의 카드 한 장을 찾아요.',
  telepathy: '12장 중 한 장씩 몰래 골라요. 같은 카드를 고르면 점수를 받아요. AI가 드물게 추천한 카드일수록 점수가 높아요.',
  pitch: '내가 조건 두 가지를 정하면 친구가 카드 한 장을 추천해요. 추천을 받아들이면 친구가, 거절하면 내가 이겨요.',
}
const votePrivacy = '게임이 끝나면 각자 낸 카드와 투표한 카드가 별명과 함께 공개돼요.'
const roomSteps = {
  liar: { submit: '카드 내기', vote: 'AI 카드 투표', done: '정답 공개' },
  pitch: { offer: '한 줄 추천', judge: '수락 또는 거절', done: '결과 공개' },
}

function progress(game, room) {
  if (game === 'telepathy') return ''
  return `<ol class="pt-steps" aria-label="게임 진행">
    ${Object.entries(roomSteps[game]).map(([key, title], i) =>
      `<li${key === room.phase ? ' aria-current="step"' : ''}><b>${i + 1}</b> ${title}</li>`).join('')}
  </ol>`
}
const prompts = {
  outing: '오늘 다 같이 가고 싶은 곳은?',
  movie: '지금 같이 볼 영화는?',
  game: '지금 같이 하고 싶은 게임은?',
  trip: '지금 함께 떠나고 싶은 나라는?',
}
const inputName = (name) => `<div class="pt-field">
  <label for="pt-name">내 별명</label>
  <input id="pt-name" name="party-name" autocomplete="off" maxlength="12" placeholder="12자 이내" value="${h(name)}" required>
  <small class="pt-error tiny" role="alert" id="pt-name-error" hidden></small></div>`
const notice = (text) => `<p class="pt-wait" role="status">${h(text)}</p>`
const canJoin = (room) => !room.member && room.joined < room.size && ['submit', 'waiting', 'offer'].includes(room.phase)
const joinTiming = (room) => room.joined + 1 === room.size ? '들어가면 바로 시작해요.' : '다 모이면 자동으로 시작해요.'
const practiceText = '연습 상대는 무작위로 카드를 골라요. 연습할 때는 포인트와 도장을 받을 수 없어요.'
const storageHelp = `<div class="pt-storage" role="alert" tabindex="-1" hidden>
  <strong>브라우저에서 사이트 데이터 저장을 허용해 주세요</strong>
  <p>이 기기에 참가 기록을 저장해야 방에 다시 들어올 수 있어요. 저장을 허용하고 <a href="">새로고침</a>해 주세요.</p>
</div>`

// An example from the public pack, independent of a room's hidden choices.
function example(data) {
  const film = data.byQuestion.get('korean-films-all-time-ko') || []
  const card = film.find((s) => s.n === 1 && s.d === 24 && s.name.length <= 5) ||
    data.rows.find((s) => s.topic === 'movie' && s.name.length <= 5 && s.n <= 3)
  if (!card) return ''
  const reply = (i) => `<div class="pt-reply"><b>${h(card.name)}</b>${face(i)}</div>`
  return `<figure class="pt-demo">
    <div class="pt-demo-title">${tag('예시')} ${prompts.movie}</div>
    <div class="pt-dialogue" aria-hidden="true">
      ${reply(0)}
      <div>통했다!<strong>+${linkPoints(card)}점</strong></div>
      ${reply(1)}
    </div>
    <figcaption><span class="sr-only">둘 다 ${h(card.name)} 선택, ${linkPoints(card)}점.</span>
      “${h(data.bySlug.get(card.q).text)}”<br>AI가 ${card.d}번 중 ${card.n}번 추천했어요.
      <div>${h(data.week)} 기준 · ${sourceLinks(card)}</div></figcaption>
  </figure>`
}

function deadline(expires) {
  return new Date(expires).toLocaleString('ko-KR', {
    month: 'long', day: 'numeric', hour: 'numeric', minute: '2-digit', hour12: false,
  })
}

function rememberRoom({ code, key, topic, expires, title }) {
  const store = 'igyeon:rooms:1'
  try {
    const rooms = JSON.parse(localStorage.getItem(store) || '{}')
    localStorage.setItem(store, JSON.stringify({ ...rooms, [code]: { key, topic, expires, title } }))
  } catch {
    throw new Error('브라우저에서 사이트 데이터 저장을 허용한 뒤 약속을 다시 열어 주세요.')
  }
  location.assign('/r/' + code)
}

function historyList(ctx) {
  const items = (ctx.pass.party || []).filter((v) => v.game === ctx.game && v.expires > Date.now() && partyCode.test(v.code))
  const turns = items.filter((v) => !v.practice && v.turn === 'play').length
  return items.length ? `<details class="pt-log pt-history"><summary>최근에 참여한 방 · ${items.length}개
    ${turns ? tag('내 차례 ' + turns + '개') : ''}</summary>
    ${items.map((v) => `<a href="${urlFor(ctx.game, v.code)}" data-turn="${h(v.turn || '')}"><span>
        ${v.practice ? '연습 · ' : ''}${h(v.status || '방으로 돌아가기')}
        <small>${deadline(v.expires)}까지</small></span><b class="mono">${v.code}</b> ${icon('right', 16)}</a>`).join('')}
    </details>` : ''
}

function invite(room, link) {
  if (room.practice) return ''
  const qr = inviteCode(link)
  return `<section class="pt-invite" aria-label="친구 초대">
    <div class="pt-code"><span>초대 코드</span><strong class="mono">${room.code}</strong>
      <p class="tiny muted">${deadline(room.expires)}까지</p>
    </div>
    ${qr ? `<button type="button" class="pt-qr" data-party="qr" aria-label="초대 QR 코드 크게 보기" aria-expanded="false">
      ${qr}<span>크게 보기</span></button>` : ''}
    <div class="pt-invite-actions">
      <button type="button" class="primary" data-party="share">${icon('share', 17)} 초대 링크 보내기</button>
      <button type="button" class="secondary" data-party="copy">${icon('copy', 16)} 링크 복사</button>
    </div>
    <input aria-label="초대 주소" value="${h(link)}" readonly hidden>
  </section>`
}

function roster(room, game) {
  if (room.practice) return `<p class="pt-tip">${tag('혼자 연습')} ${practiceText}</p>`
  if (!room.member) return ''
  const count = room.members.filter((m) => m.ready).length
  const state = { vote: '투표', submit: '제출', choose: '선택' }[room.phase]
  const status = room.joined < room.size || !state ? `입장 ${room.joined}/${room.size}명` : `${state} 완료 ${count}/${room.size}명`
  return `<div class="pt-roster">
    <b>${status}</b>
    ${room.members.map((m, i) => {
      const role = game === 'pitch' ? (i ? '추천' : '결정') : i ? '' : '방장'
      return `<span class="pt-person${m.ready ? ' pt-ready' : ''}">
        ${face(i)}<span>${h(m.name)}${m.name === room.name ? ' (나)' : ''}</span>
        ${role ? `<small>${role}</small>` : ''}
        ${m.ready ? icon('check', 15) + '<span class="sr-only">완료</span>' : ''}
      </span>`
    }).join('')}
    ${room.joined < room.size ? `<span class="pt-empty">${icon('users', 15)} 빈자리 ${room.size - room.joined}명</span>` : ''}
  </div>`
}

function evidence(data, s) {
  return `<div class="pt-evidence">
    <span>${h(data.bySlug.get(s.q).label)} · AI 답변 <b>${s.d}회 중 ${s.n}회</b></span> ${sourceLinks(s)}<small>${h(data.week)} 기준</small></div>`
}

function resultLiar(ctx, room, data) {
  const clone = room.result.find((x) => x.clone)
  const s = data.signal(clone.id, room.q)
  const higher = data.byQuestion.get(room.q).filter((row) => row.n > s.n).length
  const reason = higher ? `AI가 더 자주 추천한 카드 ${higher}장은 이미 누군가 냈어요. 남은 카드 중에는 이 카드가 가장 자주 나왔어요.` :
    '이 질문에 AI가 가장 자주 추천한 카드예요.'
  const picked = room.vote && data.byId.get(room.vote).name
  const caught = clone.id === room.vote
  const headline = caught ? 'AI의 카드를 찾았어요!' : room.vote ? '상대가 낸 카드를 골랐어요' : '투표가 마감됐어요'
  const name = byGame.get(ctx.game).name
  const text = name + ' · ' + headline + ' AI가 낸 카드는 ‘' + s.name + '’ (' + s.n + '/' + s.d + ')'
  ctx.finish({
    title: headline, subtitle: name + ' · ' + s.name + ' ' + s.n + '/' + s.d,
    lines: room.result.map((r) => `${r.clone ? 'AI' : '친구'} · ${data.byId.get(r.id).name} · ${r.voters.length}표`),
    text: (room.practice ? '[연습] ' : '') + text, url: location.origin + urlFor('liar'),
  })
  return `<section class="pt-prize">
      ${sprite('liar', 64)}
      <div>${tag('투표 결과')}<h2>${h(headline)}</h2>
      <p>AI가 낸 카드 <strong class="bright">${h(s.name)}</strong> · AI 답변 ${s.d}회 중 ${s.n}회</p>
      <p>${reason}</p>
      <p>${picked && !caught ? '내가 투표한 카드 · ' + h(picked) + '<br>' : ''}${clone.voters.length}명이 맞혔어요.${room.practice ? '' : ' ' + rewardText(room.reward)}</p></div>
    </section>
    ${room.practice ? `<a class="primary full pt-link" href="/arcade/liar">친구와 새 판 열기</a>` :
      `<div class="stack">${button(room.hasPromise ? '우리 약속 투표 열기' : '우리가 낸 카드로 약속 잡기', 'promise')}
      <p class="muted tiny">우리가 낸 카드 중에서 한 번 더 투표해요. 모두가 동의하면 날짜를 정해요.</p></div>`}
    <section><h3>누가 어떤 카드에 투표했을까요?</h3>
    ${room.result.map((r) => {
      const item = data.signal(r.id, room.q)
      return `<article class="pt-file${r.clone ? ' is-clone' : ''}">
        <div class="between"><strong>${h(item.name)}</strong><b>${r.voters.length}표</b></div>
        <p class="tiny">낸 사람 · ${r.clone ? 'AI' : h(r.owners.join(', '))} / 투표한 사람 · ${h(r.voters.join(', ') || '없음')}</p>
        ${evidence(data, item)}</article>`
    }).join('')}</section>`
}

// The game may be using a previous week's deck. The appointment picker takes
// a current raw entity ID and a question that actually contains that answer.
function propose(current, candidates, size) {
  const s = candidates.find((row) => current.signal(row.id, row.q))
  if (!s) return `<p class="pt-tip">이번 주에는 같은 질문에 이 카드가 나오지 않았어요.</p>
    <a class="secondary full pt-link" href="/new/${candidates[0].topic}?size=${size}">다른 카드로 약속 잡기</a>`
  const { topic, raw, maxPlayers } = current.byId.get(s.id)
  const condition = `q=${encodeURIComponent(s.q)}&size=${size}`
  if (topic === 'game' && !(maxPlayers >= size)) return `
    <p class="pt-tip">이 게임은 ${size}명이 같이 할 수 있는지 확인하기 어려워요.</p>
    <a class="secondary full pt-link" href="/new/game?${h(condition)}">${size}명이 할 수 있는 다른 게임 찾기</a>`
  const url = `/new/${topic}?id=${encodeURIComponent(raw)}&${condition}`
  const action = { movie: '같이 보기', game: '같이 하기', outing: '나들이', trip: '여행' }[topic]
  return `<a class="primary full pt-link" data-proposal href="${h(url)}">
      ${icon('calendar', 18)}<span>〈${h(s.name)}〉 ${action} 제안</span></a>
    <p class="tiny muted center">다음 화면에서 약속을 만든 뒤 친구에게 링크를 보내요.</p>`
}

// Pairs are ordered by score. In a larger room my best partner may differ
// from the room's winners, including when every one of my own picks missed.
const myPair = (room) => room.pairs.find((p) => p.left === room.name || p.right === room.name)

// A match in a larger room may be with a different friend each round.
// Keep the question that earned the points, not an item's top question.
function sharedCards(room, data) {
  return room.results.flatMap((plays, round) => {
    const mine = plays.find((p) => p.name === room.name)
    const partners = plays.filter((p) => p.id === mine.id && p.name !== room.name).map((p) => p.name)
    return partners.length ? [{ round, partners, card: data.signal(mine.id, mine.q) }] : []
  })
}

function matchDetail(ctx, room, data, { card, partners, round }) {
  const question = data.bySlug.get(card.q)
  return `<div class="pt-pick-title">
      ${illustration(card.topic)}
      <div>${tag(`${round + 1}판 · ${topics[card.topic]} · +${linkPoints(card)}점`)}<h3>${h(card.name)}</h3></div>
    </div>
    ${room.joined > 2 ? `<p class="pt-tip">함께 고른 친구 · ${h(partners.join(', '))}</p>` : ''}
    <div class="pt-measure">
      <p data-measurement>“${h(question.text || question.label)}”<br>AI가 <strong>${card.d}회 중 ${card.n}회</strong> 추천했어요.</p>
      ${sourceLinks(card)} <small>${h(data.week)} 기준</small>
    </div>
    ${propose(ctx.data, [card], room.joined)}`
}

function sharedPick(ctx, room, data) {
  if (room.practice) return ''
  const matches = sharedCards(room, data)
  const best = [...matches].sort((a, b) => linkPoints(b.card) - linkPoints(a.card) || ratio(a.card) - ratio(b.card))[0]
  return `<section class="pt-match">
    <div class="between"><h2>${matches.length > 1 ? '어떤 약속을 잡을까요?' : '함께 고른 한 장'}</h2>
      ${matches.length > 1 ? `<span class="pt-tip">함께 고른 카드 ${matches.length}장</span>` : ''}</div>
    ${matches.length > 1 ? `<div class="pt-matches" role="group" aria-label="약속으로 제안할 카드 선택">
      ${matches.map(({ card, round }) => `<button type="button" data-party="match" data-value="${round}"
          class="choice" aria-pressed="${round === best.round}" aria-controls="pt-match-detail">
          <span class="pt-radio">${icon('check', 15)}</span>
          <span>${h(card.name)}</span>
          <small>${linkPoints(card) === linkPoints(best.card) ? '<b>최고점</b> ' : ''}+${linkPoints(card)}점</small>
        </button>`).join('')}
    </div>` : ''}
    <div id="pt-match-detail" class="pt-detail" aria-live="polite">
      ${matchDetail(ctx, room, data, best)}
    </div>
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
    <small>${card.n}/${card.d} ${card.n < other.n ? '<em>더 드문 답</em>' : card.n === other.n ? '· 동률' : ''}</small>
  </span>`
  return `<section class="pt-differences">
    <h3>어디서 엇갈렸을까요?</h3>
    <p class="muted tiny">왼쪽에서 내가 고른 카드 하나를 눌러 친구에게 추천해 보세요. 숫자는 ‘추천 횟수/전체 답변 수’예요.</p>
    <div class="pt-column-labels"><b>내 선택</b><b>${h(rows[0].other)}의 선택</b></div>
    ${rows.map(({ mine, theirs }, i) => `<button type="button" class="pt-versus" data-party="compare"
      aria-pressed="${i === 0}" data-value="${i}">
      ${side(mine, theirs)}${side(theirs, mine)}
    </button>`).join('')}
    <label class="pt-field" for="pt-message">추천할 카드 · <strong data-pick-name>${h(rows[0].mine.name)}</strong></label>
    <input id="pt-message" autocomplete="off" maxlength="90" placeholder="이 카드의 매력을 한 줄로 적어 보세요.">
    ${button('한 줄 추천 공유하기', 'recommend')}
    <p class="tiny muted">카드와 추천 글만 보내요. 초대 코드와 별명은 보이지 않아요.</p>
  </section>`
}

function resultPairs(ctx, room, data) {
  const best = myPair(room)
  const hits = best.hits.filter(Boolean).length
  const misses = missedPicks(room, data)
  const title = pairTitle(best.score)
  const lines = room.results.map((plays, i) => {
    if (!hits) return misses[i].mine.name + ' ↔ ' + misses[i].theirs.name
    const card = data.byId.get(plays.find((p) => p.name === room.name).id)
    return `${i + 1}판 · ${best.hits[i] ? card.name + ' +' + best.hits[i] + '점' : '서로 다른 카드'}`
  })
  const summary = ['', '한 번은 같은 카드를 골랐어요', '두 번이나 같은 카드를 골랐어요', '세 판 모두 같은 카드를 골랐어요'][hits]
  const subtitle = [summary, `${best.score}/300점`].filter(Boolean).join(' · ')
  const text = `${byGame.get(ctx.game).name} · ${title} · ${subtitle} · ${lines.join(' / ')}`
  ctx.finish({
    title, subtitle, lines, week: room.week,
    text: (room.practice ? '[연습] ' : '') + text, url: location.origin + urlFor('telepathy'),
  })
  return `<div class="pt-prize pt-pair-result">
    ${sprite('telepathy', 58)}
    <div>${tag(room.joined > 2 && hits ? '나와 가장 잘 맞는 짝' : '세 판 결과')}
      <h2>${title}</h2>
      <p>${h(winnerNames(best))}</p>
    </div>
    <div class="pt-score"><strong>${best.score}점</strong>${summary ? ` <span>${summary}</span>` : ''}
      ${room.practice ? '' : `<small>${best.score < 50 ? '기본 보상' : '내 보상'} +${room.reward} NC</small>`}
    </div>
    </div>
    ${room.practice ? '<a href="/arcade/telepathy" class="primary full pt-link">친구와 새 판 열기</a>' : ''}
    ${misses.length ? comparePicks(misses) : sharedPick(ctx, room, data)}
    ${room.pairs.length > 1 ? `<section><h3>누구랑 가장 잘 통했을까요?</h3>${room.pairs.map((p) =>
      `<div class="pt-pair"><span>${p.score && p.score === room.pairs[0].score ? '★ ' : ''}${h(winnerNames(p))}</span><b>${p.score}점</b></div>`).join('')}</section>` : ''}
    ${room.results.map((plays, i) => `<details class="pt-log" ${i === 2 && !misses.length ? 'open' : ''}>
        <summary>${h(lines[i])}</summary>${playsList(data, plays)}</details>`).join('')}`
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
  const headline = room.owner ? (room.accept ? '추천을 받아들였어요' : '추천을 거절했어요') :
    (room.accept ? '설득 성공!' : '친구가 추천을 거절했어요')
  const score = '추천 점수 ' + room.score + '점'
  const lines = [a, b].map((s) => data.bySlug.get(s.q).label + ' · ' + s.n + '/' + s.d)
  ctx.finish({ title: headline, subtitle: a.name + ' · ' + score, lines,
    text: byGame.get(ctx.game).name + ' · ' + headline + ' ‘' + a.name + '’ · ' + score,
    url: location.origin + urlFor('pitch') })
  return `<div class="pt-prize">${sprite('pitch', 64)}<div>${tag(room.members[room.accept ? 1 : 0].name + ' 승리')}
    <h2>${headline}</h2>
    <div class="pt-score"><strong>${score}</strong><span>${rewardText(room.reward)}</span></div></div></div>
    <section class="pt-file"><h3>${h(a.name)}</h3><blockquote>“${h(text)}”</blockquote>
      ${evidence(data, a)}${evidence(data, b)}</section>
    ${room.accept ? `<div class="pt-detail">${propose(ctx.data, [a, b], room.joined)}</div>` : ''}
    <details class="pt-log"><summary>추천 점수와 보상은 어떻게 달라요?</summary>
      <p class="pt-tip">추천을 거절하면 추천 점수는 0점이에요. 받아들이면 AI가 두 조건에서 드물게 추천한 카드일수록 점수가 높아요. 이긴 사람은 점수와 관계없이 70 NC를 받아요.</p>
      <p class="muted tiny">조건별로 AI가 이 카드를 추천한 비율을 구하고 두 비율의 평균을 내요. 100에서 그 평균의 90배를 뺀 뒤 반올림해요.</p>
    </details>`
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
  let inviteDraft = ''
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
  function focusStage() {
    const title = $('.pt-prize h2') || $('.pt-wait') || $('h2') || $('h3') || $('[role="alert"]')
    if (title) {
      title.tabIndex = -1
      title.focus({ preventScroll: true })
    }
    root.scrollIntoView({ block: 'start' })
  }
  const tabs = (active) => game === 'pitch' ? `<div class="grid2 pt-tabs" role="group" aria-label="대결 방식">
      <button type="button" class="secondary" data-party="pitch-mode" aria-pressed="${active === 'pitch'}">
        한 줄 추천 대결<small>링크로 친구 초대</small></button>
      <button type="button" class="secondary" data-party="lawyer-mode" aria-pressed="${active === 'lawyer'}">
        AI 변호사 30초<small>한 기기로 같이</small></button>
    </div>` : ''
  function field(label, id, options) {
    return `<label class="pt-field">${label}<select name="${id}">${options}</select></label>`
  }
  function preview() {
    if (game === 'liar') return `${tag('친구에게 낼 질문')}<h2>${h(data.bySlug.get(first).text)}</h2>`
    if (game === 'telepathy') return `<h2>친구 ${size - 1}명과 세 판을 함께해요</h2>`
    return `<h2>어떤 추천을 받고 싶나요?</h2>`
  }
  function entry() {
    return `<details class="pt-entry"${$('.pt-entry')?.open ? ' open' : ''}>
      <summary>${icon('join', 18)} 초대받았나요? <strong>코드로 입장</strong>${icon('down', 17)}</summary>
      <div class="pt-enter"><input name="invite" aria-label="초대 코드 9자리 또는 링크"
        placeholder="초대 코드 9자리 또는 링크" autocomplete="off" autocapitalize="characters"
        spellcheck="false" maxlength="256" value="${h(inviteDraft)}" enterkeyhint="go">
        ${button('입장', 'enter')}
        <p class="pt-error tiny" role="alert" id="pt-code-error" hidden></p>
      </div>
    </details>`
  }
  function home() {
    clearInterval(timer)
    ctx.finish(null)
    const focused = $('select:focus')?.name
    const common = game === 'pitch' ? pitchCards(data, first, second).length : 0
    const selectTopic = field('주제', 'topic', Object.entries(topics)
      .filter(([key]) => data.questions.some((q) => q.topic === key))
      .map(([key, label]) => option(key, label, topic)).join(''))
    const count = field('참여 인원(나 포함)', 'size', [2, 3, 4, 5, 6].map((v) => option(v, v + '명', size)).join(''))
    const selectQ = field(game === 'pitch' ? '① 첫 번째 조건' : '질문 바꾸기', 'first',
      choices().map((q) => option(q.slug, q.label, first)).join(''))
    const selectB = field('② 두 번째 조건', 'second',
      choices().filter((q) => q.slug !== first).map((q) => option(q.slug, q.label, second)).join(''))
    screen(`${tabs('pitch')}
      <div class="pt-start">
      ${game === 'telepathy' ? example(data) : ''}
      <section class="stack pt-setup">
        <div>
          <div class="pt-preview" aria-live="polite">${preview()}</div>
          <p class="pt-intro">${instructions[game]}</p>
        </div>
        ${game === 'liar' ? `<div class="pt-fields">${selectTopic}${selectQ}</div>` : ''}
        <div class="grid2">${game === 'pitch' ? selectTopic : count}${inputName(nickname)}</div>
        ${game === 'liar' ? `<p class="tiny muted">${topic === 'game' ? '다 같이 할 수 있는 게임만 나와요. ' : ''}${votePrivacy}</p>` : ''}
        ${game === 'pitch' ? `<div class="pt-options">${selectQ}${selectB}</div>` : ''}
        ${game === 'pitch' ? (common ? `<p class="pt-count" role="status">두 조건에 맞는 카드 <strong>${common}장</strong> 중에서 친구가 한 장을 골라요.</p>` :
          `<div class="stack"><p class="pt-tip pt-error" role="status">두 조건에 다 맞는 카드가 없어요. 두 번째 조건을 바꿔 보세요.</p>
          <div class="row">${alternatives(data, first, second).map(({ q, count }) =>
            button(`${q.label} · ${count}장`, 'change', 'secondary', `data-value="${h(q.slug)}"`)).join('')}</div></div>`) : ''}
        ${storageHelp}
        <div class="pt-modes">
          <button type="button" class="primary" data-party="create"${game === 'pitch' && !common ? ' disabled' : ''}>
            ${game === 'pitch' ? '이 조건으로 ' : ''}초대방 만들기 ${icon('arrow', 17)}</button>
          ${game !== 'pitch' ? button('혼자 연습하기', 'practice', 'secondary') : ''}
        </div>
        <p class="tiny muted center">초대 링크는 7일 동안 쓸 수 있어요.${game === 'pitch' ? '' : ' 혼자 연습할 때는 보상이 없어요.'}</p>
      </section>
      </div>
      ${entry()}
      ${historyList(ctx)}`)
    if (focused) $(`select[name="${focused}"]`)?.focus({ preventScroll: true })
  }

  function chooseFromDeck() {
    const normalized = searchCards(pocket, query.trim(), pocket.length)
    const options = normalized.slice(0, shown)
    return `<div class="grid2">${options.map((c) => `<button type="button" class="choice pt-card"
        data-party="card" data-value="${h(c.id)}" aria-pressed="${c.id === selected}">
        <strong>${h(c.name)}</strong>${game === 'pitch' ?
          `<small>① ${c.pitch.a.n}/${c.pitch.a.d}　② ${c.pitch.b.n}/${c.pitch.b.d}</small>` : ''}
        </button>`).join('')}</div>
      ${!options.length ? '<p class="pt-tip">일치하는 이름이 없어요. 다른 이름이나 초성으로 찾아보세요.</p>' :
        normalized.length > options.length ? button(`카드 더 보기 · ${options.length}/${normalized.length}`, 'more', 'ghost') : ''}`
  }
  function choiceBar() {
    const row = data.byId.get(selected)
    return `<span>${row ? `${tag('내 선택')}<b>${h(row.name)}</b>` : '한 장을 골라 주세요'}</span>
      ${button(game === 'pitch' ? '추천 보내기' : '내 카드 내기', 'submit', 'primary', row ? '' : 'disabled')}`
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
      ${game === 'pitch' ? `<div><h3>어떤 카드로 친구를 설득할까요?</h3>
        <p class="muted tiny">①과 ②는 조건별로 AI가 추천한 횟수예요. 드문 답일수록 점수가 높아요. 친구는 추천을 받아들일지 정한 뒤에만 횟수를 볼 수 있어요.</p></div>` :
        `<div><h3>질문에 맞는 답을 한 장 골라요</h3><p class="tiny muted">${room.practice ? '연습 상대도 한 장을 내요. 그다음 AI의 카드를 찾아요.' : votePrivacy}</p></div>`}
      <input type="search" name="query" aria-label="카드 이름이나 초성으로 검색" autocomplete="off" placeholder="이름이나 초성으로 검색" value="${h(query)}">
      <div class="pt-pocket">${chooseFromDeck()}</div>
      ${game === 'pitch' ? `<label class="pt-field">친구에게 한 줄로 추천하기
        <textarea name="memo" rows="2" maxlength="90" placeholder="이 카드가 친구와 잘 맞는 이유는?" required>${h(memo)}</textarea></label>` : ''}
      <div class="pt-submit" aria-live="polite">${choiceBar()}</div>
      </div>`
  }

  function liarStage() {
    if (room.phase === 'submit') {
      return room.pick ? notice('‘' + data.byId.get(room.pick).name + '’ 카드를 냈어요. 모두 카드를 내면 투표를 시작해요.') : selector()
    }
    return `<div class="stack"><div><h2>AI가 낸 한 장은?</h2>
      <p class="pt-intro">아무도 내지 않은 카드 중 AI가 가장 자주 추천한 한 장을 섞었어요.${room.ballot.length <= room.size ? ' 같은 카드는 한 장으로 합쳤어요.' : ''}</p></div>
      ${room.vote ? notice('투표했어요! 모두 투표하면 정답을 공개해요.') : '<p class="pt-tip">내가 낸 카드는 고를 수 없어요. 누르면 바로 내 표가 확정돼요.</p>'}
      <div class="grid2 pt-ballot">${room.ballot.map((id, i) => `<button type="button" class="choice pt-target"
          data-party="vote" data-value="${h(id)}"${room.vote || id === room.pick ? ' disabled' : ''}
          aria-pressed="${id === room.vote}">
          <span class="mono">${shortNumber(i + 1)} ${room.pick === id ? '· 내가 제출' : room.vote === id ? '· 내가 투표' : ''}</span>
          <strong>${h(data.byId.get(id).name)}</strong></button>`).join('')}</div>
      ${room.vote && room.owner ? button('지금 투표 마감하고 결과 보기', 'reveal', 'ghost') : ''}</div>`
  }

  function startEarly() {
    if (!room.owner) return ''
    if (room.phase === 'waiting' && room.joined >= 2)
      return button('지금 모인 ' + room.joined + '명끼리 시작', 'start', 'secondary')
    if (room.phase === 'submit' && room.pick) {
      const ready = room.members.filter((m) => m.ready).length
      if (ready >= 2) return button('카드를 낸 ' + ready + '명끼리 투표 시작', 'open', 'secondary')
    }
    return ''
  }

  function telepathyStage() {
    const locked = Number.isInteger(room.pos)
    if (room.round > lastSeen && !locked) {
      const matches = room.pairs.filter((p) => (p.left === room.name || p.right === room.name) && p.hits.at(-1))
      const score = matches[0]?.hits.at(-1) || 0
      const partners = matches.map((p) => p.left === room.name ? p.right : p.left)
      const plays = room.results.at(-1)
      const mine = plays.find((p) => p.name === room.name)
      return `<article class="stack"><div class="pt-prize">${illustration(data.byId.get(mine.id).topic)}
        <div>${tag(room.round + '판 결과')}<h2>${score ? '통했어요! +' + score + '점' : '이번엔 엇갈렸어요'}</h2>
        <p>${score ? '같은 답을 고른 친구 · ' + h(partners.join(', ')) : '나와 같은 카드를 고른 사람이 없어요.'}</p></div></div>
        <div>${playsList(data, plays)}</div>
        ${button(room.round === 2 ? '마지막 판으로' : '두 번째 판으로', 'next')}</article>`
    }
    const { topic, cards } = room.board
    const round = (room.round + 1) + '판 / 총 3판'
    return `<section class="stack pt-board">
      <div class="pt-round">
        ${illustration(topic)}
        <div><div class="pt-round-count">${tag(`${topics[topic]} · ${round}`)}
          <span aria-hidden="true">${[0, 1, 2].map((n) => `<i class="${n <= room.round ? 'on' : ''}"></i>`).join('')}</span>
        </div>
        <h2><span class="sr-only">${round}. </span>${h(prompts[topic])}</h2></div>
      </div>
      ${locked ? notice(`‘${data.byId.get(cards[room.pos].id).name}’ 카드를 골랐어요. 모두 고르면 답을 공개해요.`) :
        '<p class="pt-tip">말없이 한 장을 골라요. <b>누르면 바로 확정돼요.</b></p>'}
      <div class="grid2 pt-twelve" role="group" aria-label="카드 12장 중 하나 선택">
        ${room.board.cards.map(({ id }, i) => `<button type="button" data-party="choose" data-value="${i}"
          class="choice pt-card" aria-pressed="${i === room.pos}"${locked ? ' disabled' : ''}>
          <small class="mono" aria-hidden="true">${i === room.pos ? icon('check', 16) : shortNumber(i + 1)}</small><strong>${h(data.byId.get(id).name)}</strong>
        </button>`).join('')}
      </div>
      ${room.round === 0 ? `<div class="pt-scoring">
        <b>같은 카드를 골랐다면? 드문 답일수록 점수가 높아요.</b>
        <span>24회 중 1회 <strong>100점</strong></span><span>24회 중 24회 <strong>5점</strong></span>
      </div>` : ''}
      </section>`
  }

  function pitchStage() {
    if (room.phase === 'offer') {
      return room.owner ? notice(room.joined < room.size ? '링크로 친구 한 명을 초대해요. 추천을 받으면 내가 결정할 차례예요.' :
        '친구가 카드를 고르고 있어요. 추천을 받으면 내가 결정할 차례예요.') : selector()
    }
    const item = data.byId.get(room.offer.id)
    return `<article class="pt-file pt-quote">
      ${tag(room.owner ? '친구의 추천 · 내가 결정할 차례' : '내가 보낸 추천')}
      <h2>${h(item.name)}</h2>
      <blockquote>“${h(room.offer.text)}”</blockquote>
      ${room.owner ? `<p class="muted tiny">추천을 받아들이면 친구가, 거절하면 내가 이겨요.</p>
        <div class="grid2 pt-decision">${button('받아들일게요', 'accept', 'secondary')}${button('거절할게요', 'decline', 'secondary')}</div>` :
        notice('친구가 결정할 차례예요. 나중에 이 링크를 다시 열면 결과를 볼 수 있어요.')}
      </article>`
  }

  function showRoom() {
    const prompt = game === 'liar' ? `<div class="pt-question"><b>${topics[room.topic]}</b> ${h(data.bySlug.get(room.q).text)}</div>` :
      game === 'pitch' ? `<div class="pt-conditions"><b>${h(data.bySlug.get(room.a).label)}</b><b>${h(data.bySlug.get(room.b).label)}</b></div>` : ''
    if (!room.member) {
      const joinable = canJoin(room)
      const closed = room.phase === 'done' ? '이미 끝난 게임이에요' :
        room.joined >= room.size ? '빈자리가 없어요' : '이미 시작한 게임이에요'
      screen(`<div class="pt-start">
        ${joinable && game === 'telepathy' ? example(data) : ''}
        <section class="pt-join stack"><h2>${joinable ? '친구가 초대했어요' : closed}</h2>
        ${joinable ? `${prompt}<p class="pt-intro">${game === 'pitch' ?
          '두 조건에 맞는 카드를 고르고 추천하는 이유를 한 줄로 적어 보세요. 친구가 받아들이면 내가 이겨요.' : instructions[game]}</p>
          ${game === 'liar' ? `<p class="tiny muted">${votePrivacy}</p>` : ''}
          ${inputName(nickname)}
          ${storageHelp}
          <div class="pt-join-actions"><span aria-live="polite">${icon('users', 17)} 현재 ${room.joined}/${room.size}명</span>${button('방에 입장하기', 'join')}</div>
          ${game === 'telepathy' ? `<p class="pt-timing tiny muted center">${joinTiming(room)} 총 세 판이에요.</p>` : ''}` :
          `<p class="muted">이미 참여했다면 처음 들어올 때 쓰던 브라우저에서 링크를 다시 열어 주세요.</p><a class="primary full pt-link" href="${urlFor(game)}">새 판 열기</a>`}
        </section></div>`)
      return
    }
    const banner = room.week !== ctx.data.week ? `<p class="pt-tip">방을 만들 때의 AI 답변(${h(room.week)} 기준)으로 진행해요.</p>` : ''
    if (room.phase === 'done') {
      if (game === 'liar' && !room.practice && !room.hasPromise && !waitForPromiseUntil)
        waitForPromiseUntil = Date.now() + 10 * 60000
      const results = { liar: resultLiar, telepathy: resultPairs, pitch: resultPitch }
      screen(`${banner}${progress(game, room)}${prompt}${room.practice ? roster(room, game) : ''}${results[game](ctx, room, data)}`)
      return
    }
    const stage = { liar: liarStage, telepathy: telepathyStage, pitch: pitchStage }[game]
    const inLobby = room.phase === 'waiting'
    const showPlayers = !(game === 'telepathy' && room.round > lastSeen && !Number.isInteger(room.pos))
    screen(`${banner}<div class="pt-network" role="status"></div>${progress(game, room)}${prompt}
      ${inLobby ? `<div><h2>모두 모이면 자동으로 시작해요</h2>
        <p class="pt-intro">친구에게 링크를 보내거나 QR 코드를 보여 주세요.</p></div>` : ''}
      <div class="pt-status" aria-live="polite" aria-atomic="true"${showPlayers ? '' : ' hidden'}>${roster(room, game)}</div>
      ${room.joined < room.size ? invite(room, link) : ''}
      ${inLobby ? '' : stage()}
      <div class="pt-ready-actions">${startEarly()}</div>`)
  }

  async function update(next) {
    if (next.week !== data.week) {
      const response = await fetch(packUrl(next.week))
      if (!response.ok) throw new Error('방을 만들 때의 AI 답변을 불러오지 못했어요.')
      data = indexPack(await response.json())
      if (data.week !== next.week) throw new Error('방을 만든 주와 AI 답변을 모은 주가 달라요.')
    }
    const previous = room
    room = next
    if (room.phase === 'done' && previous?.phase === 'done') {
      if (room.hasPromise && $('[data-party="promise"]'))
        $('[data-party="promise"]').textContent = '우리 약속 투표 열기'
      return
    }
    if (previous && previous.version === room.version && previous.member === room.member) return
    if (previous && canJoin(previous) && canJoin(room)) {
      $('.pt-join-actions span').innerHTML = `${icon('users', 17)} 현재 ${room.joined}/${room.size}명`
      if ($('.pt-timing')) $('.pt-timing').textContent = joinTiming(room) + ' 총 세 판이에요.'
      return
    }
    const changed = !previous || previous.member !== room.member || previous.phase !== room.phase ||
      previous.round !== room.round || previous.pick !== room.pick || previous.vote !== room.vote ||
      previous.pos !== room.pos || canJoin(previous) !== canJoin(room)
    if (!changed && room.member && game !== 'pitch') {
      // Do not interrupt composing Korean in the search field when another person submits.
      $('.pt-status').innerHTML = roster(room, game)
      const early = $('.pt-ready-actions')
      const focused = early.contains(document.activeElement)
      early.innerHTML = startEarly()
      if (focused) early.querySelector('button')?.focus({ preventScroll: true })
      if (room.joined === room.size) $('.pt-invite')?.remove()
      return
    }
    const wasPlaying = root.contains(document.activeElement) || document.activeElement === document.body
    showRoom()
    if (wasPlaying && previous !== undefined && changed) focusStage()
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
      const closed = [403, 404, 410].includes(error.status)
      if (box && !closed) {
        if (!box.textContent) box.textContent = '연결이 잠시 끊겨서 다시 연결하고 있어요.'
      } else {
        room = null
        screen(`<div role="alert"><h2>${closed ? '이 방에 들어갈 수 없어요' : '방을 열지 못했어요'}</h2>
            <p class="pt-intro">${h(error.message)}</p></div>
          ${closed ? entry() : button('다시 연결', 'refresh')}
          <a class="secondary pt-link" href="${urlFor(game)}">새 판 열기</a>`)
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
      <section class="stack pt-hearing">
        <h2>친구를 30초 안에 설득해 보세요</h2>
        <p>AI 한 곳만 세 번 이상 추천한 카드가 나와요. 그 AI를 대신해 왜 이 카드가 좋은지 말해 보세요.</p>
        <p class="pt-tip">카드를 뽑는 순간부터 30초예요. 시간이 다 되면 친구에게 화면을 보여 주세요. 친구를 설득하면 70 NC를 받아요.</p>
        ${button('카드 뽑고 30초 시작', 'defend')}
      </section>`)
  }
  function showHearing(event, remaining = event.ends - Date.now(), accepted, reward) {
    hearing = event
    const s = data.signal(event.id, event.q)
    const [[model, n, total]] = s.by
    const label = data.bySlug.get(s.q).label
    const done = typeof accepted === 'boolean'
    const title = accepted ? '무죄! 설득 성공' : '아쉽지만 설득 실패'
    screen(`${tabs('lawyer')}<section class="pt-trial">
        <article class="pt-file stack">${tag('사건 기록 · ' + label)}
        <h2>${h(s.name)}</h2>
        <p>${aiBadge(model, 20, model)}만 ${total}번 중 ${n}번 이 카드를 추천했어요.</p>
        <p class="tiny muted">다른 AI ${data.models.length - 1}곳은 한 번도 추천하지 않았어요.</p>${evidence(data, s)}</article>
        ${done ? `<div class="pt-prize">${sprite('pitch', 56)}<div><h2>${title}</h2><p>${rewardText(reward)}</p></div></div>` :
          `<div class="pt-clock">
            <svg viewBox="0 0 120 120" aria-hidden="true"><circle cx="60" cy="60" r="50" />
              <circle cx="60" cy="60" r="50" pathLength="100" stroke-dasharray="100" stroke-dashoffset="0"/></svg>
            <b class="mono" role="timer" aria-label="남은 시간(초)">30</b>
          </div>`}
      </section>
      ${done ? button('다른 카드로 30초 도전', 'defend') :
        `<p class="center" role="status" id="pt-judge-text">내가 설명할 차례예요. 이 카드가 질문에 잘 맞는 이유를 말해 보세요.</p>
        <div class="grid2 pt-decision">${button('인정해요 · 무죄', 'acquit', 'secondary', 'disabled')}
          ${button('설득이 안 돼요', 'reject', 'secondary', 'disabled')}</div>`}`)
    if (done) {
      const text = `${byGame.get(ctx.game).name} · AI 변호사 30초 · ${title} · ${model}의 추천 ‘${s.name}’`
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
      $('#pt-judge-text').textContent = '이제 친구가 판정해요. 이 카드, 추천할 만한가요?'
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
        field.focus()
        field.select()
        ctx.notify('선택한 초대 주소를 복사해 주세요.')
      }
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
      return showHearing(res.hearing, 0, res.accept, res.reward)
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

  root.addEventListener('keydown', (ev) => {
    if (ev.key !== 'Enter' || ev.isComposing) return
    const cmd = { invite: 'enter', 'party-name': code ? 'join' : 'create' }[ev.target.name]
    if (!cmd) return
    ev.preventDefault()
    $(`[data-party="${cmd}"]`)?.click()
  })
  root.addEventListener('input', (ev) => {
    const { name, value } = ev.target
    if (name === 'party-name') {
      nickname = value
      ev.target.removeAttribute('aria-invalid')
      ev.target.removeAttribute('aria-describedby')
      $('#pt-name-error').hidden = true
    }
    if (name === 'invite') {
      inviteDraft = value
      ev.target.removeAttribute('aria-invalid')
      ev.target.removeAttribute('aria-describedby')
      $('#pt-code-error').hidden = true
    }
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
    if (name === 'size') {
      size = Number(value)
      if (game === 'telepathy') $('.pt-preview').innerHTML = preview()
    }
    if (name === 'topic') {
      topic = value
      setQuestions()
      home()
    }
    if (name === 'first') {
      first = value
      if (first === second) second = alternatives(data, first, '')[0]?.q.slug || choices().find((q) => q.slug !== first)?.slug
      if (game === 'pitch') home()
      else $('.pt-preview').innerHTML = preview()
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
    if (cmd === 'qr') {
      const expanded = target.getAttribute('aria-expanded') !== 'true'
      const label = expanded ? '작게 보기' : '크게 보기'
      target.setAttribute('aria-expanded', String(expanded))
      target.setAttribute('aria-label', '초대 QR 코드 ' + label)
      target.querySelector('span').textContent = label
      return
    }
    if (['create', 'practice', 'join'].includes(cmd)) {
      const warning = $('.pt-storage')
      warning.hidden = canResumePass()
      if (!warning.hidden) return warning.focus()
      nickname = $('[name="party-name"]').value.trim() || ctx.pass.name
    }
    if (cmd === 'enter') {
      const field = $('input[name="invite"]')
      const id = readPartyCode(field.value)
      const warn = (text) => {
        const warning = $('#pt-code-error')
        if (!warning) return
        warning.textContent = text
        warning.hidden = false
        field.setAttribute('aria-invalid', 'true')
        field.setAttribute('aria-describedby', warning.id)
        field.focus()
      }
      if (!id) return warn('친구가 보낸 아홉 자리 코드나 초대 링크를 확인해 주세요.')
      return ctx.busy(() => ctx.openInvite(id).catch((error) => warn(error.message || '다시 시도해 주세요.')))
    }
    if (cmd === 'more') {
      const previous = $('.pt-pocket').scrollTop
      const count = shown
      shown += 12
      $('.pt-pocket').innerHTML = chooseFromDeck()
      $('.pt-pocket').scrollTop = previous
      root.querySelectorAll('[data-party="card"]')[count]?.focus()
      return
    }
    if (cmd === 'share') {
      const message = {
        liar: 'AI가 몰래 낸 한 장, 같이 찾아볼래?',
        telepathy: '우리, 말없이도 같은 카드를 고를 수 있을까?',
        pitch: '내가 고른 두 조건에 꼭 맞는 카드 한 장만 추천해 줘!',
      }[game]
      return ctx.share(message + ' 초대 코드 ' + code, link)
    }
    if (cmd === 'match') {
      const pick = sharedCards(room, data).find((m) => m.round === Number(value))
      if (!pick || target.getAttribute('aria-pressed') === 'true') return
      for (const row of root.querySelectorAll('[data-party="match"]'))
        row.setAttribute('aria-pressed', String(row === target))
      $('#pt-match-detail').innerHTML = matchDetail(ctx, room, data, pick)
      return
    }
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
        return ctx.notify('이 카드를 고른 이유를 한 줄로 적어 주세요.')
      }
      const index = Number($('[data-party="compare"][aria-pressed="true"]').dataset.value)
      const card = missedPicks(room, data)[index].mine
      const url = location.origin + '/e/' + card.topic + '/' + encodeURIComponent(card.slug) + '?week=' + room.week
      return ctx.share(`내가 고른 건 ‘${card.name}’! ${message}`, url)
    }
    if (cmd === 'refresh') return poll(true)
    if (cmd === 'change') {
      second = value
      home()
      return $('[name="second"]').focus()
    }
    if (cmd === 'lawyer-mode' || cmd === 'pitch-mode') {
      if (target.getAttribute('aria-pressed') === 'true') return
      if (cmd === 'lawyer-mode') lawyer()
      else home()
      return $(`[data-party="${cmd}"]`)?.focus({ preventScroll: true })
    }
    if (cmd === 'next') {
      lastSeen = room.round
      showRoom()
      return focusStage()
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
        if (['defend', 'acquit', 'reject'].includes(cmd)) focusStage()
      } catch (error) {
        if (code) {
          working = false
          await poll(true)
        }
        if (error.reason === 'party_name' && $('#pt-name')) {
          const input = $('#pt-name')
          const hint = $('#pt-name-error')
          hint.textContent = error.message
          hint.hidden = false
          input.setAttribute('aria-invalid', 'true')
          input.setAttribute('aria-describedby', hint.id)
          input.focus()
          return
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
