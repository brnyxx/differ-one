import { town } from './public/arcade/town.js'
import { aiServices } from './public/ai.js'
import { icon } from './public/art.js'
import { aiBadge, h } from './public/arcade/common.js'
import { duoMission } from './public/arcade/duo-missions.js'
import { entityUrl, ext, source } from './public/text.js'
import { changedOverlap, chooseDuo, duoPair, duoPath, duoSpec, duoStudy } from './duo.js'

const words = {
  'gaming-pc-best-general-2': '친구랑 같이 하고 싶어',
  'gaming-pc-best-general-5': '내 노트북은 사양이 낮아',
  'pc-games-newcomers-ko': '나 게임 처음 해 봐',
  'indie-games-casual-players-ko': '가볍게 인디 게임 한 판 어때?',
  'gaming-pc-best-general-4': '난 이야기가 재밌었으면 좋겠어',
  'pc-games-all-time-ko': '다들 명작이라는 걸 해 보자',
  'indie-games-ever-made-ko': '인디 게임 중에 명작 없을까?',
  'indie-games-innovative-ko': '색다른 인디 게임이 좋아',
  'gaming-pc-best-general-3': '온라인 RPG가 끌려',
  'gaming-pc-best-general': '요즘 PC방에서 뭐가 인기야?',
}
const remark = (q) => words[q.slug] || q.label
const label = (e) => e.name === 'Stardew Valley' ? '스타듀 밸리' : e.name
const titleOf = (pair) => h(label(pair.first)) + ' <span class="duo-vs">vs</span> ' + h(label(pair.second))
const external = (type, slug, text, full) => `<a href="${source(type, slug)}" ${ext} title="${h(full || text)} · GenRank.com">${h(text)} ${icon('open', 12)}</a>`
const question = (q) => external('q', q.slug, q.label, q.text)
const entity = (e) => external('e', e.slug, label(e), e.name)
const local = (e) => `<a href="${entityUrl({ key: 'game' }, e)}">${h(label(e))}</a>`
const rate = (n) => `<b>${n}</b>회`
const date = (week) => `<time datetime="${h(week)}">${h(week)} 기준</time>`
const solo = (row) => row.gap > 0 ? row.a : row.b
const selected = (yes) => yes ? ' selected' : ''
const compactGame = (pair) => `${label(pair.first)} · ${label(pair.second)}`
const startOf = (pair) => pair.story.after.gap || !pair.story.before.gap ? pair.story.after : pair.story.before
const resume = '<nav data-duo-resume hidden aria-label="내 2인 미션"></nav>'

function situation(pair, current, id) {
  const choices = [current, ...pair.rows.filter((r) => r !== current)]
  return `<label class="duo-speech" for="${id}">
    <img src="/arcade/bGame.webp" width="54" height="54" alt="">
    <span>친구의 한마디</span>
    <select name="q" id="${id}">${choices.map(({ q }) =>
      `<option value="${h(q.slug)}">${h(remark(q))}</option>`).join('')}</select>${icon('down', 20)}
  </label>`
}

function difference(pair) {
  const { before, after, unanimous, reversed } = pair.story
  const count = before.gaps.filter((n, i) => n * after.gaps[i] < 0).length
  return unanimous ? '여섯 AI의 추천이 모두 뒤집힌 한마디' : reversed ?
    `질문을 바꾸자 더 자주 나온 게임이 달라졌어요` :
    count ? `AI ${count}곳은 질문에 따라 다른 게임을 더 자주 추천했어요` : '어떤 질문에서 더 자주 나왔을까요?'
}

function countLine(pair, row) {
  return `<li>${question(row.q)}
    <span${row.gap > 0 ? ' class="duo-most"' : ''}>${entity(pair.first)} ${rate(row.a.n)}</span>
    <span${row.gap < 0 ? ' class="duo-most"' : ''}>${entity(pair.second)} ${rate(row.b.n)}</span></li>`
}

export function duoIntro(t) {
  const study = duoStudy(t)
  const pair = study.pairs[0]
  if (!pair) return `<section class="duo-empty"><h1>토요일 밤, 친구와 뭐 할까요?</h1>
    <p>이번 주에는 둘이 할 PC 게임을 비교할 기록이 부족해요. 대신 같은 카드를 고를 수 있을지 도전해 보세요.</p>
    <a href="/arcade/telepathy" class="primary">친구와 카드 고르기 ${icon('arrow', 18)}</a></section>`
  const { before, after, unanimous } = pair.story
  return `${resume}
    <section class="duo-start" aria-labelledby="duo-title">
      <div class="duo-photo"><img src="/arcade/duo.webp" srcset="/arcade/duo-sm.webp 720w, /arcade/duo.webp 1536w"
        sizes="(max-width: 740px) 96vw, (max-width:1280px) 47vw, 590px" fetchpriority="high"
        width="1536" height="1024" alt="민트색 고양이와 분홍색 고양이가 함께 집에 지붕을 올려요."></div>
      <div class="duo-prompt">
        <h1 id="duo-title">토요일 밤, 둘이<br>무슨 게임 할까?</h1>
        <p>친구의 말에 맞춰 PC 게임을 고르고, 둘이 미션을 나눠요.</p>
        <form action="${duoPath(pair)}" method="get">
          <div class="duo-proposal"><strong>${titleOf(pair)}</strong>
            <a href="/duo" aria-label="비교할 게임 두 개 바꾸기">바꾸기 ${icon('edit', 14)}</a></div>
          ${situation(pair, startOf(pair), 'duo-quote')}
          <button class="duo-cta" data-duo-start>둘이 할 게임과 미션 보기 ${icon('arrow', 21)}</button>
        </form>
      </div>
    </section>
    <section class="duo-lead" aria-label="이번 주 게임 추천 기록">
      <div><h2>${h(difference(pair))}</h2>
        <p>${unanimous ? `‘${h(before.q.label)}’ 대신 ‘${h(after.q.label)}’ 질문을 하니 더 자주 나온 게임이 달라졌어요. ${study.pairs.length}쌍 중 여섯 곳 모두 바뀐 건 <b>${study.unanimous}쌍</b>뿐이에요.` :
          `질문 하나에 AI 여섯 곳이 4주 동안 답했어요.`}
          <a href="${duoPath(pair)}#why">AI별 기록 보기 ${icon('right', 14)}</a>
          <a href="/duo#pairs">다른 조합 보기 ${icon('right', 14)}</a></p>
      </div>
      <div class="duo-evidence"><ul>${countLine(pair, before)}${countLine(pair, after)}</ul>
        <small>${external('c', before.q.category, 'GenRank API')} · 질문마다 답변 24개 · ${date(t.week)}</small></div>
    </section>
    ${practice(pair, t.week)}`
}

// This is a local, reversible tryout. No room opens and no progress is
// recorded. Every option is derived from the measured pair on this page.
function practice(pair, week) {
  const options = pair.rows.map((row) => {
    const winner = row.gap > 0 ? pair.first : pair.second
    return { q: row.q.slug, questionLabel: row.q.label, tie: !row.gap,
      slug: winner.slug, name: label(winner), ...duoMission(winner.slug), ...solo(row) }
  })
  const first = options.find((o) => o.q === startOf(pair).q.slug)
  if (first.tie) return ''
  const current = startOf(pair)
  const game = current.gap > 0 ? pair.first : pair.second
  return `<section class="duo-practice" id="light-up" data-duo-practice="${h(JSON.stringify(options))}">
    <div class="duo-teaser">
      <h2>둘이 밝히는 마을 <small>미리 해 보기</small></h2>
      <p><span data-trial-task>${h(first.title)}</span> <a data-trial-game href="${source('e', game.slug)}" ${ext}>${h(first.name)}</a></p>
      <p data-trial-help>두 역할을 하나씩 눌러 보세요. 집 한 채는 AI 한 곳, 창문 한 칸은 답변 하나예요.</p>
      <div class="duo-actions" hidden>${first.roles.map((role, i) => `<button type="button" aria-pressed="false">
        <img src="/arcade/${i ? 'b' : 'a'}Game.webp" width="33" height="33" alt=""><span>${h(role)}</span>${icon('check', 17)}</button>`).join('')}</div>
      <noscript><p>이 화면에서 체험하려면 자바스크립트를 켜 주세요.</p></noscript>
      <a href="/demo">${icon('play', 16)} 46초 영상 보기</a>
      <a href="/about#duo-guide">초대 방법 ${icon('right', 15)}</a>
    </div>
    <figure>${town(first.counts, [false, false])}
      <figcaption><output aria-live="polite">창문 0칸에 불이 켜졌어요.</output>
      <span>GenRank API · ${date(week)} · <a data-trial-question href="${source('q', first.q)}" ${ext}>${h(first.questionLabel)}</a></span></figcaption>
    </figure>
  </section>`
}

function evidence(pair, selection, week) {
  const { row, other, turns, reversed } = selection
  const { first, second } = pair
  const headline = reversed && turns === aiServices.length ? 'AI 여섯 곳 모두, 더 자주 추천한 게임이 바뀌었어요' :
    reversed ? '질문 하나로 두 게임의 순서가 바뀌었어요' : '친구의 말에 따라 추천은 어떻게 달라질까요?'
  const cell = (n, m) => `<td${n > m ? ' class="duo-most"' : ''}>${n}</td>`
  return `<section class="duo-story" id="why">
    <h2>${headline}</h2>
    <p class="duo-dateline">GenRank API · ${date(week)} · 최근 4주</p>
    <p>${entity(first)}${label(first) !== first.name ? ' (' + h(first.name) + ')' : ''} · ${entity(second)}${label(second) !== second.name ? ' (' + h(second.name) + ')' : ''}</p>
    <p>${question(other.q)} 질문에선 ${other.a.n}회 대 ${other.b.n}회, <br>${question(row.q)} 질문에선 <b>${row.a.n}회 대 ${row.b.n}회</b>였어요.</p>
    <table class="duo-table">
      <caption>AI 한 곳당 질문별 답변 4개에 나온 횟수</caption>
      <thead><tr><th scope="col" rowspan="2">AI 서비스</th>
        ${[other, row].map(({ q }) => `<th scope="colgroup" colspan="2">${h(q.label)}</th>`).join('')}</tr>
        <tr>${[other, row].map(() => `<th scope="col">${h(label(first)).replace('마인크래프트', '마인<wbr>크래프트')}</th><th scope="col">${h(label(second)).replace('마인크래프트', '마인<wbr>크래프트')}</th>`).join('')}</tr></thead>
      <tbody>${aiServices.map((service, i) => `<tr><th scope="row">${aiBadge(service, 16)}</th>
        ${[other, row].map(({ a, b }) => cell(a.counts[i], b.counts[i]) + cell(b.counts[i], a.counts[i])).join('')}</tr>`).join('')}</tbody>
      <tfoot><tr><th scope="row">총 24개</th>${[other, row].map(({ a, b }) => cell(a.n, b.n) + cell(b.n, a.n)).join('')}</tr></tfoot>
    </table>
    <p class="duo-fine">한 답변에 두 게임이 모두 나올 수 있어요. 진하게 표시한 수는 각 질문에서 더 많이 나온 쪽이에요. 추천 횟수는 실제 이용자 수나 성능을 뜻하지 않아요.</p>
    <details><summary>실제로 어떤 질문을 했나요? ${icon('down', 17)}</summary>
      ${[other, row].map(({ q }) => `<p>${external('q', q.slug, q.text || q.label)} <a href="/q/${h(q.slug)}">전체 게임 보기</a></p>`).join('')}
      <p>게임별 추천 기록 · ${local(first)} · ${local(second)}</p></details>
    <a href="/duo#weekly" class="duo-more">이번 주에 달라진 추천 보기 ${icon('right', 16)}</a>
  </section>`
}

function roleChoice(role, i) {
  return `<label class="duo-role"><input type="radio" name="role" value="${i}"${i ? '' : ' checked'}>
    <img src="/arcade/${i ? 'b' : 'a'}Game.webp" width="52" height="52" alt="">
    <span>${h(role)}</span>${icon('check', 18)}</label>`
}

function previewTown(choice, row, left, week) {
  const { counts, n } = left ? row.a : row.b
  return `<section class="duo-sample" data-duo-sample data-lights="${counts.join(',')}">
    <h2>두 사람이 밝히는 마을</h2>
    <p>집 한 채가 AI 한 곳이에요. ${entity(choice)} 추천 ${n}번이 창문 ${n}칸으로 바뀌어요. 각자 미션을 마치면 세 집씩 불을 켜고, 완성한 마을을 엽서로 저장할 수 있어요.</p>
    <figure>${town(counts, [true, true])}
      <figcaption>${counts.map((n, i) => `<span>${aiBadge(aiServices[i], 15)}<b>${n}칸</b></span>`).join('')}</figcaption></figure>
    <div class="duo-try" hidden><button type="button" aria-pressed="true">왼쪽 세 집</button>
      <button type="button" aria-pressed="true">오른쪽 세 집</button>
      <output aria-live="polite">${n} / 24칸</output></div>
    <p class="duo-fine">엽서 미리 보기 · ${date(week)} · ${question(row.q)}</p>
  </section>`
}

function missionForm(t, pair, selection, game, archive, fromPostcard) {
  const { first, second } = pair
  const { row, winner, reversed, turns } = selection
  const again = duoPath(pair) + '?q=' + encodeURIComponent(row.q.slug) + (archive ? '&amp;week=' + encodeURIComponent(t.week) : '')
  const toggle = winner ? '' : `<div class="duo-tie"><p>추천 횟수가 같아요. 둘 중 더 끌리는 게임을 골라 보세요.</p>
    ${[first, second].map((e) => `<a href="${again}&amp;pick=${encodeURIComponent(e.slug)}" ${game === e ? 'aria-current="true"' : ''}>${h(label(e))}</a>`).join('')}</div>`
  if (!winner && !game) return `<div class="duo-ticket"><p class="duo-said">“${h(remark(row.q))}” <a href="#condition">조건 바꾸기</a></p>
    <h1>두 게임 모두 ${row.a.n}회</h1>${toggle}
    <p class="duo-fine">GenRank API · ${question(row.q)} · ${date(t.week)} · <a href="#why">AI별 기록</a></p></div>`
  const mission = duoMission(game.slug)
  const replay = archive || fromPostcard ? duoSpec(t, {
    first: first.slug, second: second.slug, question: row.q.slug, game: game.slug,
  }).replay : ''
  return `<div class="duo-ticket">
    <p class="duo-said">“${h(remark(row.q))}” <a href="#condition">조건 바꾸기</a></p>
    <h1>${h(label(game))}</h1>
    ${toggle}
    <p class="duo-reason">${question(row.q)} · 답변 24개 중 ${entity(game)} <b>${solo(row).n}회</b>, ${entity(game === first ? second : first)} ${Math.min(row.a.n, row.b.n)}회</p>
    <p class="duo-fine">${date(t.week)} · <a href="#why">${reversed && turns === 6 ? 'AI 여섯 곳의 추천이 바뀐 이유' : 'GenRank 추천 근거'} ${icon('down', 13)}</a></p>
    ${archive && !fromPostcard ? `<h2>${h(mission.title)}</h2><p>${mission.roles.map(h).join(' · ')}</p>
      <a class="duo-cta" href="${replay}">이때의 미션으로 초대하기</a>
      <a class="duo-more" href="/duo">이번 주 게임 고르기</a>` : `<form data-duo-form${replay ? ` data-replay="${replay}"` : ''} data-first-game="${h(first.slug)}" data-second-game="${h(second.slug)}" data-game="${h(game.slug)}" data-question="${h(row.q.slug)}" data-name="${h(game.name)}" data-week="${t.week}" hidden>
      <h2>${h(mission.title)}</h2>
      <fieldset><legend>내가 맡을 일을 고르세요. 나머지는 친구 몫이에요.</legend>
        ${mission.roles.map(roleChoice).join('')}</fieldset>
      <details class="duo-time"><summary>${icon('calendar', 19)}<span data-duo-time></span> <b>변경</b></summary>
        <div><label>시작 시간<input type="datetime-local" name="when" required></label>
          <label>플레이 시간<select name="minutes">
            <option value="30">30분</option><option value="60" selected>1시간</option><option value="90">1시간 30분</option><option value="120">2시간</option>
          </select></label></div>
      </details>
      <label class="duo-note">친구에게 한마디 <span>선택</span>
        <input name="note" maxlength="50" autocomplete="off" placeholder="지난번에 어디까지 했나요?"></label>
      <button class="duo-cta" type="submit">친구 초대장 만들기 ${icon('arrow', 20)}</button>
      <p role="status" class="duo-status" aria-live="polite"></p>
      <p class="duo-fine">링크를 받은 사람은 21일 동안 시간과 메모를 볼 수 있어요. 초대를 수락한 한 명만 함께할 수 있어요.</p>
    </form>
    <noscript><h2>${h(mission.title)}</h2><p>${mission.roles.map(h).join(' · ')}</p>초대장을 만들려면 자바스크립트를 켜 주세요.</noscript>`}
    <p class="duo-fine">미션은 THE ONE이 제안해요. 구매 전 <a href="${h(game.game.shop)}" ${ext}>지원 기기와 이용 조건 ${icon('open', 12)}</a>을 확인하세요.</p>
  </div>`
}

const base = { arcade: true, zoneStyle: 'duo', script: 'duo', art: 'game' }
export function duoResultPage(t, first, second, params, archive = '') {
  const pair = duoPair(t, first, second)
  if (!pair) return null
  const path = duoPath(pair)
  const requested = params.get('q')
  const selection = chooseDuo(pair, requested || startOf(pair).q.slug)
  const choice = selection?.winner || [pair.first, pair.second].find((e) => e.slug === params.get('pick'))
  const fromPostcard = requested && params.get('week') === t.week && choice?.slug === params.get('pick')
  const title = compactGame(pair) + ' 중 둘이 할 게임과 미션'
  return {
    ...base, path, title,
    desc: `${t.week} 기준. ${compactGame(pair)} 두 게임이 모두 나온 질문 ${pair.rows.length}개에서 친구의 말에 맞춰 게임을 정하고 각자 맡을 일을 골라요.`,
    body: `<div class="arcade-wrap duo-page">
      <a class="duo-back" href="/duo">${icon('back', 17)} 다른 게임 고르기</a>
      ${resume}
      ${selection ? `<div class="duo-order">
        <div class="duo-mission">${missionForm(t, pair, selection, choice, archive, fromPostcard)}
        ${choice ? previewTown(choice, selection.row, choice === pair.first, t.week) : ''}</div>
        <div class="duo-record">
          <form class="duo-change" id="condition" method="get" action="${path}">
            ${archive ? `<input type="hidden" name="week" value="${h(t.week)}">` : ''}
            ${situation(pair, selection.row, 'duo-quote')}
            <button class="secondary">다른 조건으로 보기</button>
          </form>
          ${evidence(pair, selection, t.week)}
        </div>
      </div>` : `<section class="duo-empty"><h1>이 질문으로는 두 게임을 비교할 수 없어요.</h1><p>두 게임이 모두 나온 다른 질문을 골라 보세요.</p>
        <a class="primary" href="${path}">이번 주 미션 보기</a></section>`}
    </div>`,
  }
}

function weekly(t, previous) {
  const story = changedOverlap(t, previous)
  if (!story) return ''
  const { game, a, b, lost } = story
  const names = (counts) => aiServices.filter((_, i) => counts[i] > 0)
    .map((name) => aiBadge(name, 15)).join(' · ')
  return `<section class="duo-week" id="weekly">
    <h2>추천 횟수가 같아도, 추천한 AI까지 같을까요?</h2>
    <p>${entity(game)} 추천 횟수는 지난주도 이번 주도 ${question(a.q)} ${rate(a.n)}, ${question(b.q)} ${rate(b.n)}로 같아요.
    그런데 지난주에는 ${lost.map((name) => aiBadge(name)).join(' · ')}에서 두 질문에 모두 이 게임을 추천했어요. 이번 주에는 두 질문에 모두 추천한 AI가 <b>한 곳도 없어요.</b></p>
    <div class="duo-weeks">${[['before', previous], ['after', t]].map(([key, when]) => `<div>
      <h3>${date(when.week)}</h3>
      ${[a, b].map((row) => `<div><a href="/q/${h(row.q.slug)}?week=${when.week}">${h(row.q.label)} · ${row.n}회</a>
        <span>${names(row[key])}</span></div>`).join('')}
      <a href="${entityUrl(when, game)}?week=${when.week}">이때의 전체 기록 ${icon('right', 14)}</a>
    </div>`).join('')}</div>
    <p class="duo-fine">GenRank API · 4주씩 모은 두 기록에서 3주는 겹쳐요. 두 질문에서 모두 이 게임을 한 번 이상 언급한 AI 서비스가 있는지 확인했어요.</p>
  </section>`
}

export function duoIndex(t, params, previous) {
  const { week, pairs, unanimous, reversed } = duoStudy(t)
  const entries = [...new Set(pairs.flatMap((pair) => [pair.first, pair.second]))]
    .sort((a, b) => label(a).localeCompare(label(b), 'ko'))
  const game = entries.find((e) => e.slug === params.get('game'))
  const available = game ? pairs.filter((p) => p.first === game || p.second === game) : []
  const history = weekly(t, previous)
  return {
    ...base, path: '/duo', coverFile: 'duo-pick', title: '토요일에 둘이 할 PC 게임 고르기 · ' + week,
    desc: `둘이 할 PC 게임 ${pairs.length}쌍을 살펴봤어요. 질문이 바뀌면 AI 여섯 곳이 모두 다른 쪽을 더 추천한 조합은 ${unanimous}쌍이에요. 두 게임을 고르고 친구와 미션을 나눠 보세요.`,
    body: `<div class="arcade-wrap duo-page duo-index">
      <a class="duo-back" href="/">${icon('back', 17)} 홈으로</a>${resume}
      <section id="choose"><h1>${game ? '어떤 게임과 비교할까요?' : '둘이 하고 싶은 게임을 골라요'}</h1>
        ${game ? `<p>첫 번째 게임은 <b>${h(label(game))}</b>입니다. <a href="/duo">다시 고르기</a></p>` :
          '<p>각자 하고 싶은 게임을 하나씩 고르세요. 친구의 한마디로 이번 토요일에 할 미션을 정해요.</p>'}
        ${params.has('game') && !game ? '<p role="status">이 게임과 비교할 기록이 이번 주에는 부족해요. 다른 게임을 골라 보세요.</p>' : ''}
        <div class="duo-options">${game ? available.map((p) =>
          `<a href="${duoPath(p)}">${h(label(p.first === game ? p.second : p.first))} ${icon('right', 16)}</a>`).join('') :
          entries.map((e) => `<a href="/duo?game=${encodeURIComponent(e.slug)}#choose">${h(label(e))} ${icon('right', 16)}</a>`).join('')}</div>
        <p class="duo-fine">${pairs.length ? '두 게임이 모두 나온 질문이 두 개 이상일 때만 비교할 수 있어요.' :
          '이번 주에는 두 게임을 함께 비교할 질문이 부족해요.'}
          <a href="/topic/game">PC 게임 전체 기록</a> · ${date(week)}</p>
      </section>
      ${pairs.length ? `<section class="duo-feature-list" id="pairs"><h2>${unanimous ? '질문을 바꾸니 여섯 AI의 추천이 뒤집혔어요' : '이번 주의 두 게임'}</h2>
        <p>함께할 수 있는 게임 ${pairs.length}쌍 중 ${reversed}쌍은 질문에 따라 더 많이 나온 게임이 달랐어요.
        ${unanimous ? `여섯 AI 모두 추천이 뒤집힌 건 <b>${unanimous}쌍</b>뿐이에요.` : ''}</p>
        <p class="duo-dateline">${external('c', pairs[0].rows[0].q.category || 'content-gaming-pc', 'GenRank.com PC 게임')} · ${date(week)}</p>
        ${(unanimous ? pairs.filter((p) => p.story.unanimous) : pairs.slice(0, 3)).map((p) => `<article>
          <a href="${duoPath(p)}">${titleOf(p)} ${icon('arrow', 19)}</a>
          <div class="duo-evidence"><ul>${countLine(p, p.story.before)}${countLine(p, p.story.after)}</ul></div></article>`).join('')}
        <details class="duo-method"><summary>어떻게 셌나요? ${icon('down', 16)}</summary>
          <p>공식 자료에서 함께 플레이할 수 있는 인원을 확인한 PC 게임만 골랐어요. 두 게임이 모두 나온 질문 중 AI 여섯 곳이 각 4번씩 답한 질문이 두 개 이상 있어야 한 쌍으로 셌어요.</p>
          <p>질문 두 개를 비교할 때 한 질문에서 전부 A를 더 많이, 다른 질문에서 전부 B를 더 많이 언급해야 여섯 곳 모두 뒤집힌 것으로 봤어요. 한 곳이라도 동률이면 제외하고, 여러 질문에서 같은 현상이 반복돼도 한 쌍으로 세요.</p>
          <p>홈에는 이 조건을 만족하는 쌍 중 두 게임의 추천 횟수 차이가 가장 크게 바뀐 조합을 먼저 보여 줘요. 새 기록이 들어올 때마다 다시 계산해요.</p>
        </details></section>` : ''}
      ${history || '<section id="weekly"><h2>다음 주에도 비교해 보세요</h2><p>이번 주에는 지난주와 추천 횟수가 같은 게임 중에서 두 질문의 답이 이렇게 달라진 사례를 찾지 못했어요. <a href="/topic/game">현재 질문 보기</a></p></section>'}
    </div>`,
  }
}

export function duoInvite(code) {
  return {
    ...base, path: '/duo/' + code, private: true,
    title: '친구가 보낸 2인 미션', desc: '친구와 할 게임과 각자 맡을 일을 확인하고 시간을 달력에 담으세요.',
    body: `<div class="arcade-wrap duo-page duo-join">
      <a href="/" class="duo-back">${icon('back', 17)} 홈으로</a>
      <div data-duo-room="${code}" aria-busy="true"><h1>둘이 할 미션을 불러오고 있어요.</h1></div>
      <p class="duo-status" role="status" aria-live="polite"></p>
      <noscript>친구의 초대를 확인하려면 자바스크립트를 켜 주세요.</noscript>
    </div>`,
  }
}
