import { filmHome } from './film-pages.js'
import { scorePreview, scoreGuide } from './score-pages.js'
import { games, byGame, parties, zones } from './public/arcade/games.js'
import { shortNumber, topics } from './public/arcade/data.js'
import { cover, mascot, portrait, sprite, tokenIcon, wordmark } from './public/arcade/art.js'
import { aiBadge, h, sourceLinks, candidateActions } from './public/arcade/common.js'
import { aiMark, aiName, aiServices } from './public/ai.js'
import { ext, source, entityUrl } from './public/ui.js'
import { icon, illustration } from './public/art.js'
import {
  catalogReport, buildWeeklyQuiz, publicQuiz, TYPE_MAP, TYPES, tiers,
  scoreBitmask, typePrescriptions, exploreItems, closestCodes, canPropose,
} from './diagnosis.js'

const state = (id, value) =>
  `<script type="application/json" id="${id}">${JSON.stringify(value).replaceAll('<', '\\u003c')}</script>`
const count = (n) => n.toLocaleString('ko-KR')
const tag = (url, label) => `<a href="${url}">${label} ${icon('right', 15)}</a>`
const link = (item, label) => `<a href="${item.href}" class="primary">${label} ${icon('arrow', 17)}</a>`
const shortZones = ['취향', '퀴즈', '퍼즐', '예측', '카드', '친구']
const zoneCss = ['puzzles', 'puzzles', 'puzzles', 'market', 'market', 'party']

// Keep navigation within thumb reach on long, browsable pages. Game controls need the full viewport.
function mobileNav({ path }) {
  if (!['/arcade', '/types', '/explore'].includes(path)) return ''
  return `<nav class="mobile-nav du-dock" aria-label="오락실 바로 가기">
    <a href="/arcade" data-tab="home" ${path === '/arcade' ? 'aria-current="page"' : ''}>${icon('house', 21)}홈</a>
    <a href="/arcade#games" data-tab="games">${icon('grid', 21)}게임 찾기</a>
    <a href="/arcade?zone=6#games" data-tab="party">${icon('users', 22)}친구 게임</a>
    <a href="/explore" ${path === '/explore' ? 'aria-current="page"' : ''}>${icon('calendar', 21)}약속</a>
    <a href="/types" ${path === '/types' ? 'aria-current="page"' : ''}>${icon('pass', 22)}캐릭터</a>
  </nav>`
}

function saveGame(game, label = false) {
  return `<button type="button" data-save-game="${game.slug}" title="게임 저장" aria-label="${game.name} 저장" aria-pressed="false">
    ${icon('bookmark', 18)}${label ? '<span>저장</span>' : ''}</button>`
}

function guideButton(game, compact = false) {
  return `<button type="button" class="guide-trigger" data-guide="${game.slug}" aria-haspopup="dialog"
    aria-label="${game.name} 게임 방법" title="게임 방법">${compact ? icon('info', 18) : '게임 방법'}</button>`
}

export function arcadeHeader(page) {
  const home = page.path === '/arcade'
  const friends = parties.some((slug) => page.path?.startsWith('/arcade/' + slug))
  const calendar = ['/weekend', '/explore', '/new'].includes(page.path) || page.path?.startsWith('/new/')
  return `<header class="arcade-bar"><div class="arcade-wrap">
    <a href="/arcade" class="one-logo" aria-label="THE ONE 게임 홈">${mascot(1, 38)}${wordmark}</a>
    <nav aria-label="주요 메뉴">
      <a href="/arcade" data-nav="home" ${home ? 'aria-current="page"' : ''}>홈</a>
      <a href="/film" ${page.path?.startsWith('/film') ? 'aria-current="page"' : ''}>영화 퀴즈</a>
      <a href="/arcade#games" data-nav="games" ${(page.script === 'play' && !friends) || page.path === '/quiz' ? 'aria-current="location"' : ''}>게임 찾기</a>
      <a href="/arcade?zone=6#games" data-nav="party" ${friends ? 'aria-current="location"' : ''}>친구 게임</a>
      <a href="/types" ${page.path === '/types' || page.path?.startsWith('/type/') ? 'aria-current="location"' : ''}>캐릭터 도감</a>
      <a href="/explore" ${calendar ? 'aria-current="location"' : ''}>주말 약속</a>
      <a href="/mine"${page.path === '/mine' ? ' aria-current="page"' : ''}>내 모임<span id="mine-count" hidden></span></a>
    </nav>
    <div class="account-tools">
      ${home ? `<a class="head-invite" data-join href="/arcade?zone=6#friend-guide">${icon('join', 18)} 초대 코드</a>` : ''}
      <a class="search-jump" href="/arcade#find-game" aria-label="게임 검색">${icon('search', 22)}<span>게임 검색</span></a>
      <button type="button" class="pass-summary" data-open-pass aria-label="내 기록과 보상 보기" aria-haspopup="dialog">
        ${!home && page.zoneStyle !== 'film' ? `<span class="wallet">${tokenIcon('coin', 18)} <b><span data-balance>500</span> NC</b></span>` : ''}
        ${icon('profile', 23)}<span>내 기록</span>
      </button>
    </div>
  </div></header>${mobileNav(page)}
  <dialog id="player-pass" class="du-modal" aria-labelledby="player-title">
    <div class="du-modal-box stack"><div class="between"><h2 id="player-title">내 기록</h2>
    <button type="button" aria-label="내 기록 닫기" data-close-pass>${icon('close', 22)}</button></div>
    <div id="pass-body" class="stack"></div><div id="pass-status" role="status"></div></div>
  </dialog>
  ${home || page.path === '/quiz' || page.path === '/explore' || page.script === 'play'
    ? '<dialog id="game-guide" class="du-modal" aria-labelledby="guide-title"></dialog><script type="module" src="/arcade/guide.js"></script>' : ''}
  <div id="storage-notice" role="status" hidden>저장이 꺼져 있어요. 이 페이지를 떠나면 진행 기록이 사라질 수 있어요.</div>
  <div id="player-rescue" role="status" hidden></div>`
}
export function arcadeFooter(week) {
  return `<footer class="one-footer"><div class="arcade-wrap">
    <div class="foot-index">
      <a href="/arcade" class="one-logo" aria-label="THE ONE 게임 홈">${mascot(1, 32)}${wordmark}</a>
      <nav aria-label="게임"><b>게임</b><a href="/arcade#games">모든 게임</a><a href="/arcade?zone=6#games">친구 게임</a><a href="/types">캐릭터 도감</a></nav>
      <nav aria-label="친구와 약속"><b>친구와 약속</b><a href="/ticket">영화 편지 쓰기</a><a href="/duo/start">둘이 할 PC 게임 고르기</a><a href="/join">초대 코드 입력</a><a href="/mine">내 모임</a><a href="/explore">주말에 할 일 찾기</a><a href="/weekend">주말 상영표</a></nav>
      <nav aria-label="서비스 안내"><b>더 알아보기</b><a href="/">남은 한 편</a><a href="/about">이용 방법</a><a href="/demo">소개 영상</a><a href="/discover">이번 주 추천 분석</a><a href="/topics">질문과 답변</a></nav>
    </div>
    <div class="foot-data"><a href="${source()}" ${ext}>출처: GenRank.com ${icon('open', 12)}</a> <span data-measured-week>${week ? h(week) + ' 기준' : ''}</span><span>NC는 게임 포인트예요. 현금으로 바꿀 수 없어요.</span></div>
  </div></footer>`
}

function quickPlay(game, label, note, detail, short) {
  return `<a class="quick quick-${game.slug}" data-cleared="${game.slug}" href="${game.href}">
    ${cover(game, true)}
    <div><strong>${label}</strong><strong class="quick-small">${short}</strong><p>${note}</p></div>
    <span ${game.slug === 'gacha' ? 'data-today-packs' : `data-special="${game.slug}"`}>${detail}</span>
    ${icon('right', 17)}
  </a>`
}

function gamePicker() {
  return `<dialog id="game-picker" class="du-modal" aria-labelledby="picker-title">
    <div class="du-modal-box">
      <div class="picker-heading">
        <img src="/arcade/aIdea.webp" alt="" width="65" height="65" loading="lazy">
        <div><h2 id="picker-title">뭐 하고 놀까요?</h2>
          <p>아직 도장을 못 받은 게임부터 골라 드려요.</p></div>
        <button type="button" data-picker-close aria-label="게임 추천 닫기">${icon('close', 23)}</button>
      </div>
      <div role="group" aria-label="시간과 인원" class="picker-modes">
        <button type="button" data-mode="short" aria-pressed="false">혼자 30초</button>
        <button type="button" data-mode="minute" aria-pressed="true">혼자 1분</button>
        <button type="button" data-mode="duo" aria-pressed="false">둘이</button>
        <button type="button" data-mode="group" aria-pressed="false">3~6명</button>
      </div>
      <div id="recommendation" aria-live="polite" aria-atomic="true"></div>
      <div class="picker-actions">
        <button type="button" class="secondary" data-redraw>${icon('reset', 18)} 다른 게임</button>
        <a href="/quiz" class="primary" id="picker-start">시작하기 ${icon('arrow', 19)}</a>
      </div>
    </div>
  </dialog>`
}

const friendsArt = `<div class="together-art" aria-hidden="true">
  ${['aGame', 'heart', 'bGame'].map((name) => `<img src="/arcade/${name}.webp" alt="" width="200" height="200" loading="lazy">`).join('')}
</div>`
function tile(game) {
  const { name, slug, id, zone, href, tip, price, time, people } = game
  return `<li data-tile="${slug}" data-zone="${zone + 1}" data-cleared="${slug}" class="tile z${zone}">
    <a href="${href}">
      ${cover(game, id < 3, true)}
      ${slug === 'telepathy' ? friendsArt : ''}
      <div class="tile-info">
        <h3>${name}</h3><p>${tip}</p>
        ${slug === 'telepathy' ? `<span class="play-friends">친구와 시작하기 ${icon('arrow', 17)}</span>` : ''}
        <div class="tile-meta"><span>${people}</span><span>${time}</span>${price === '무료' ? '' : `<span>${price.replace(' NC', '&nbsp;NC')}</span>`}
          <span class="tile-check">${icon('check', 14)} 완료</span>
        </div>
      </div>
    </a>
    <div class="tile-actions">${guideButton(game, true)}${saveGame(game)}</div>
  </li>`
}

export const aiList = (names = aiServices) =>
  `<ul class="ai-list" aria-label="답변을 비교한 AI">${names.map((name) => `<li>${aiBadge(name, 21)}</li>`).join('')}</ul>`

function firstModels(options, models) {
  const names = models.map((m) => m.name)
    .sort((a, b) => aiServices.indexOf(aiName(a)) - aiServices.indexOf(aiName(b)))
  return `<details class="first-models">
    <summary><span>${names.map((name) => aiMark(name, 17)).join('')}</span>AI별 추천 횟수 ${icon('down', 15)}</summary>
    <table aria-label="AI가 두 여행지를 각각 추천한 횟수">
      <thead><tr><th scope="col">AI</th>${options.map((o) => `<th scope="col">${h(o.name)}</th>`).join('')}</tr></thead>
      <tbody>${names.map((name) => `<tr><th scope="row">${aiBadge(name, 17)}</th>${options.map((o) => {
        const count = o.by.find(([model]) => model === name)?.[1] || 0
        return `<td>${count ? `<b>${count}번</b>` : '0번'}</td>`
      }).join('')}</tr>`).join('')}</tbody>
    </table>
  </details>`
}

function repeatRecommendation(options) {
  const only = options.find((o) => o.by?.length === 1 && o.n === 4 && o.by[0][1] === 4 && o.by[0][2] === 4)
  return only ? `<p class="first-finding">‘${h(only.name)}’ 추천 네 번, 모두 ${aiBadge(only.by[0][0])}의 답변이었어요.</p>` : ''
}

// Use the same two choices and order as the quiz. The first response is local
// until the player explicitly carries it into the remaining questions.
function firstGame(catalog, report) {
  const quiz = publicQuiz(catalog)
  const question = quiz.rounds[0]
  const round = buildWeeklyQuiz(catalog)[0]
  if (!question || !round) return link(games[0], '내 취향 테스트 시작하기')
  const [a, b] = round.options
  const comparable = a.q === b.q && a.d === b.d
  const questions = [...new Set(round.options.map((o) => o.q))]
  const sources = questions.map((q, i) => {
    const label = questions.length === 1 ? '출처: GenRank.com' : '질문 ' + (i + 1)
    return `<a href="${source('q', q)}" ${ext}>${label} ${icon('open', 12)}</a>`
  }).join(' ')
  const explanation = comparable
    ? `“${h(a.qText || a.qLabel)}”<br>AI 서비스 ${report.totalModels}개에 매주 한 번씩, 4주 동안 물어봤어요. 한 번에 여러 나라를 추천하기도 해요.`
    : '두 나라를 각각 몇 번 추천했는지 세었어요. AI에 물어본 질문은 서로 달라요.'
  return `<section class="hero-game" aria-label="내 취향 테스트 첫 문제">
    <img src="/arcade/travel.webp" srcset="/arcade/travel-sm.webp 990w, /arcade/travel.webp 1983w"
      sizes="(max-width: 980px) 94vw, (max-width: 1280px) 60vw, 762px" alt="" width="1983" height="793" loading="lazy">
    <div class="hero-question">
      <span class="quiz-start">내 취향 테스트 <b>1 / ${quiz.totalRounds}</b></span>
      <h2>${h(question.prompt).replace(', ', ',<br>')}</h2>
      <p>열두 번 고르면 나를 닮은 고양이가 나와요.</p>
      <div class="first-move">${question.options.map((o, i) =>
        `<a class="opening-pick du-btn" data-first="${i}" href="/quiz?first=${i}&amp;week=${report.week}"><b>${i ? 'B' : 'A'}</b>${h(o.name)}${icon('right', 17)}</a>`).join('')}</div>
    </div>
    <div class="first-result" hidden>
      <h2 tabindex="-1" id="first-title"></h2>
      <p>${explanation}</p>
      <div class="first-chart">${round.options.map((o, i) => `<div data-answer="${i}">
        <a href="${source('e', o.slug)}" ${ext}><span>${h(question.options[i].name)}${comparable ? '' : ` · ${h(o.qLabel)}`}</span> ${icon('open', 11)}</a>
        <meter min="0" max="${o.d}" value="${o.n}" aria-label="${h(question.options[i].name)} 추천 횟수"></meter>
        <b>${o.n}${comparable ? '번' : '/' + o.d + '번'}</b>
      </div>`).join('')}</div>
      ${comparable ? repeatRecommendation(round.options) + firstModels(round.options, report.models) : ''}
      <div class="first-actions"><a class="du-btn du-btn-primary" data-continue href="/quiz">취향 테스트 계속하기 ${icon('arrow', 17)}</a>
        <button type="button" data-change-pick>다시 고르기</button></div>
      <small>앞으로 ${quiz.totalRounds - 1}번 더 고르면 내 고양이를 만나요.</small>
      <div class="first-source">${questions.length > 1 ? '출처: GenRank.com ' : ''}${sources}
        <span>${h(report.week)} 기준</span></div>
    </div>
    <div class="quiz-resume" data-total="${quiz.totalRounds}" hidden>
      <span class="quiz-start">내 취향 테스트 <b data-progress></b></span>
      <h2>이어서 풀까요?</h2>
      <p></p>
      <progress max="${quiz.totalRounds}" value="0" aria-label="고른 답"></progress>
      <div class="first-actions"><a href="/quiz#resume" class="du-btn du-btn-primary">이어서 풀기 ${icon('arrow', 17)}</a>
        <button type="button" data-start-over>처음부터</button></div>
    </div>
    <div class="hero-return" hidden></div>
  </section>`
}

// A frequency is comparable only within one question. Prefer complete
// samples, then the clearest contrast, and skip topics without a single hit.
function measuredExample(topic, expected) {
  let best
  for (const q of topic.questions) {
    const rows = topic.byQuestion.get(q.slug)
    const signal = (item) => item.signals.get(q.slug)
    const single = rows.find((item) => signal(item).n === 1)
    if (!single) continue
    const frequent = rows.reduce((a, b) => signal(a).n >= signal(b).n ? a : b)
    const { n, d } = signal(frequent)
    if (n <= 1 || d !== signal(single).d) continue
    const rank = Number(d === expected) + n / d
    if (best && (rank < best.rank || (rank === best.rank &&
      (!q.text.includes('추천') || best.q.text.includes('추천'))))) continue
    best = { rank, q, pair: [frequent, single].map((item) =>
      ({ name: item.name, slug: item.slug, ...signal(item) })) }
  }
  return best
}

function answerBars({ key, q, pair }, index) {
  const only = pair[1].by[0]?.[0]
  return `<article id="sample-${key}" ${index ? 'hidden' : ''}>
    <h3><a href="${source('q', q.slug)}" ${ext}>${h(q.text)} ${icon('open', 15)}</a></h3>
    ${pair.map(({ name, slug, n, d }) => `<div class="proof-example">
      <a href="${source('e', slug)}" ${ext}>${h(name)} ${icon('open', 13)}</a>
      <b>${n}<span> / ${d}회</span></b>
      ${d <= 30 ? `<span class="bits" aria-hidden="true">${Array.from({ length: d }, (_, i) =>
        `<i${i < n ? ' class="lit"' : ''}></i>`).join('')}</span>` : ''}
    </div>`).join('')}
    <p class="proof-note">한 번만 나온 답 · <strong>${h(pair[1].name)}</strong>${only ? ` ${aiBadge(only, 18)}` : ''}</p>
  </article>`
}

function reality(catalog, report) {
  const samples = []
  for (const key of Object.keys(topics)) {
    const example = catalog[key] && measuredExample(catalog[key], report.totalModels * 4)
    if (example) samples.push({ key, ...example })
  }
  return `<div id="measure-slot">
    <section class="measure" id="evidence" aria-labelledby="measure-title">
      <div class="measure-intro">
        <div class="measure-byline">GenRank API <span>${h(report.week)} 기준</span></div>
        <h2 id="measure-title">AI가 딱 한 번만 추천한 건 뭘까요?</h2>
        <p>AI 서비스 ${report.totalModels}개에 4주 동안 같은 질문을 했어요. <strong>1/24</strong>는 답변 24개 중 딱 한 번 나왔다는 뜻이에요.</p>
        ${aiList(report.models.map((m) => m.name))}
        <p class="tiny">AI는 한 번에 여러 가지를 추천하기도 해요. 추천 횟수가 많아도 실제로 인기가 더 높다는 뜻은 아니에요. <a href="${source()}" ${ext}>출처: GenRank.com ${icon('open', 13)}</a></p>
      </div>
      ${samples.length ? `<div class="proof-demo">
        <div class="sample-choices" role="group" aria-label="비교할 주제" hidden>
          ${samples.map(({ key }, i) => `<button type="button" aria-pressed="${i === 0}"
            aria-controls="sample-${key}">${topics[key]}</button>`).join('')}
        </div>
        <div aria-live="polite" aria-atomic="true">${samples.map(answerBars).join('')}</div>
        ${link(byGame.get('sniper'), '45초 도전 · 드문 답 찾기')}
      </div>` : ''}
    </section>
  </div>
  <dialog class="du-modal" id="measure-dialog" aria-labelledby="measure-title">
    <div class="du-modal-box">
      <button type="button" data-close-measure aria-label="AI 답변 비교 닫기">${icon('close', 22)}</button>
    </div>
  </dialog>`
}

export function lobby(catalog) {
  const report = catalogReport(catalog)
  const marks = `<span aria-hidden="true">${report.models.map(({ name }) => aiMark(name, 16)).join('')}</span>`
  return {
    home: true, coverFile: 'film-start', arcade: true, script: 'hub', path: '/arcade', zoneStyle: 'home',
    title: `THE ONE · 친구에게 내는 영화 퀴즈와 미니게임 24개 · ${report.week} 기준`,
    desc: '한 문제를 풀고 친구와 답을 비교해 보세요. 같은 세 편으로 문제를 주고받다 보면 내 오답이 다음 문제의 정답이 돼요. GenRank API로 모은 AI 답변에서 직접 단서를 찾을 수 있어요.',
    body: `<div class="arcade-wrap lobby">
      ${filmHome(catalog.movie)}
      <div class="lobby-title" id="arcade">
        <h2>AI 답변으로 즐기는 <strong>미니게임 24개</strong></h2>
        <a class="watch-demo" href="/demo" aria-label="46초 소개 영상 보기">${icon('play', 19)} 46초 소개</a>
      </div>
      <div class="featured">
        ${firstGame(catalog, report)}
        <section class="quick-games" aria-label="바로 시작하기">
          <h2>바로 한 판</h2>
          ${quickPlay(games[4], '드문 답 찾기', 'AI가 한두 번 추천한 답을 찾아요', '매일 3문제', '드문 답 찾기')}
          ${quickPlay(games[21], '친구와 같은 카드 고르기', '서로 말하지 않고 같은 카드를 골라요', '2~6인', '같은 카드 고르기')}
          ${quickPlay(games[16], '희귀 카드 뽑기', '다섯 장씩 뽑아 도감을 채워요', '오늘 3팩 무료', '카드 뽑기')}
          <button class="pick-game" type="button" data-picker aria-haspopup="dialog" aria-controls="game-picker" hidden>
            <svg class="picker-die" aria-hidden="true" viewBox="0 0 32 32" width="46" height="46" shape-rendering="crispEdges">
              <path fill="#583bef" d="M0 0H32V32H0z"/>
              <path fill="#9b74ff" d="M0 0h6v4h6v5h4v5H9V9H3V6H0zM20 25h8v4h4v3H20zM27 0h5v5h-5zM0 24h5v8H0z"/>
              <path fill="#17194c" d="M13 4h7v2h4v2h3v2h2v13h-3v2h-4v2h-4v2h-6v-2H9v-2H6v-2H3V10h2V8h4V6h4z"/>
              <path fill="#ffdd63" d="M13 6h7v2h4v2h2v1h-4v2h-4v2h-4v-2h-4v-2H6v-1h3V8h4z"/>
              <path fill="#fff" d="M13 6h6v2h-6v2H9V8h4zM5 13h4v2h4v2h2v10h-2v-2h-3v-2H7v-2H5z"/>
              <path fill="#ff856a" d="M25 13h2v9h-3v2h-4v2h-3v-9h2v-2h4v-2z"/>
              <path fill="#151848" d="M14 9h5v3h-5zM7 16h3v3H7zM11 21h2v3h-2zM19 18h2v2h-2zM23 16h2v2h-2zM19 22h2v2h-2zM23 20h2v2h-2z"/>
              <path fill="#fff" d="M4 2h1v2h2v1H5v2H4V5H2V4h2zM28 24h1v2h2v1h-2v2h-1v-2h-2v-1h2z"/>
            </svg>
            <strong>골라줘</strong><span>게임 추천</span></button>
        </section>
      </div>
      ${scorePreview(catalog)}
      ${gamePicker()}
      <nav class="resume-play" id="resume-play" aria-label="내 진행 기록" hidden></nav>
      <div class="lobby-links">
        <a class="measure-link" href="#evidence" aria-label="GenRank API로 모은 AI 서비스 ${report.totalModels}개의 답변 보기">
          ${marks}<b>GenRank API</b><span>AI별 추천 횟수 보기</span>${icon('right', 16)}
        </a>
        <a class="invite-jump" data-join href="/arcade?zone=6#friend-guide">${icon('join', 18)} 초대 코드 입력 ${icon('right', 16)}</a>
      </div>
      <section class="library" id="games" aria-label="게임 찾기">
        <div class="library-head">
        <div class="browse-line">
          <nav class="zone-tabs du-tabs du-tabs-border" aria-label="게임 종류">
            <a href="/arcade#games" class="du-tab du-tab-active" data-filter="0" aria-current="true">전체</a>
            ${zones.map((zone, i) => `<a href="/arcade?zone=${i + 1}#games" class="du-tab" data-filter="${i + 1}" aria-label="${zone}"><span>${zone}</span><span>${shortZones[i]}</span></a>`).join('')}
          </nav>
          <div class="game-search" id="library-search">
            <label for="find-game">${icon('search', 19)}</label>
            <input type="search" class="du-input" id="find-game" aria-label="게임 검색" placeholder="게임 이름이나 초성" maxlength="40" autocomplete="off" aria-controls="game-hints games-list">
            <div id="game-hints" role="group" aria-label="추천 검색어" hidden>
              ${['심테', '마피아', '초성'].map((word) => `<button type="button" data-hint="${word}">${word}</button>`).join('')}
            </div>
          </div>
        </div>
        <div class="library-tools">
          <button type="button" class="toggle-search" aria-expanded="false" aria-controls="library-search" aria-label="게임 검색">${icon('search', 19)}</button>
          <span class="game-total" aria-live="polite"><span>게임 </span><b id="game-count">24</b>개</span>
          <button type="button" data-filter="7" aria-pressed="false">${icon('clock', 17)} 1분 이내</button>
          <button type="button" class="unplayed" aria-pressed="false" id="unplayed">${icon('check', 16)} 미완료</button>
          <button type="button" class="saved-filter" aria-pressed="false" id="saved-filter">${icon('bookmark', 17)} 저장<span data-saved-total>0</span></button>
        </div>
        </div>
        <p id="zone-note" hidden></p>
        <div id="friend-guide" hidden>
          <div class="join-heading">${icon('join', 22)}<h2>초대받았나요?</h2>
            <p>친구가 보낸 코드나 링크를 넣어 보세요.</p></div>
          <form id="join-game">
            <label class="sr-only" for="invite-code">친구가 보낸 초대 코드나 링크</label>
            <div><input type="text" id="invite-code" class="du-input" name="invite" placeholder="초대 코드 9자리 또는 링크" required
              autocomplete="off" autocapitalize="characters" spellcheck="false" maxlength="600" aria-describedby="invite-error">
              <button class="du-btn du-btn-primary">방 찾기</button></div>
            <p id="invite-error" role="alert" hidden></p>
          </form>
        </div>
        <div id="games-list">${zones.map((label, i) =>
          `<section class="shelf" data-shelf="${i + 1}" aria-label="${label}">
            <div class="shelf-title"><h2>${[
              '내 취향 알아보기', '힌트 보고 맞히기', '머리 쓰는 퍼즐', '예측과 경매', '카드 모으고 대결하기', '친구와 함께',
            ][i]}</h2>
            ${i === 0 ? `<a class="measure-link" href="#evidence">${marks} AI 답변 보기 ${icon('right', 14)}</a>` : ''}
            ${i === 5 ? `<a href="/arcade?zone=6#friend-guide" data-join>초대 코드 입력 ${icon('right', 16)}</a>` : ''}</div>
            <ul class="cartridges">${games.filter((g) => g.zone === i)
              .sort((a, b) => Number(b.slug === 'telepathy') - Number(a.slug === 'telepathy')).map(tile).join('')}</ul>
          </section>`).join('')}</div>
        <div class="nothing" id="no-games" hidden>${mascot(5, 70)}
          <p id="empty-games" role="status">조건에 맞는 게임이 없어요.</p>
          <div class="empty-actions">
            <button type="button" class="primary" id="undo-saved" hidden>방금 뺀 게임 다시 저장하기</button>
            <button type="button" class="du-btn du-btn-primary" id="undo-quick" hidden>‘1분 이내’ 해제</button>
            <button type="button" class="secondary" id="show-all">전체 24개 보기</button>
          </div>
        </div>
      </section>
      <section class="go-out">
        <div class="play-together">
          ${friendsArt}
          <div><h2>마음이 통했다면,<br>이번 주말에 만날까요?</h2>
            <p>같이 갈 곳이나 볼 영화를 골라 링크를 보내세요.<br>친구들과 투표하고 만날 시간도 정할 수 있어요.</p>
            <div class="row"><a href="/new" class="primary">약속 만들기 ${icon('arrow', 18)}</a><a href="/demo" class="watch-story">${icon('play', 19)} 영상으로 보기</a></div>
          </div>
        </div>
        <nav aria-label="한 기기로 돌아가며 고르기">한 기기로 돌아가며 고르기 ${Object.entries(topics).map(([k, label]) => tag('/try/' + k, label)).join('')}</nav>
      </section>
      ${reality(catalog, report)}
    </div>`,
  }
}

function gameCover(game, title = game.name) {
  return { slug: game.slug, title, subtitle: game.tip, topic: `${game.people} · ${game.time}` }
}

function gameInfo(catalog, game) {
  const week = catalog.movie.week
  const info = `${game.people} · ${game.time} · ${game.price}`
  return {
    path: '/arcade/' + game.slug, arcade: true, title: game.name + ' · ' + zones[game.zone],
    gameCover: gameCover(game),
    desc: `${game.tip}. ${info}. GenRank API로 모은 AI 답변을 게임으로 만나 보세요. (${week} 기준)`,
    info,
  }
}
export function gamePage(catalog, slug, code, scores) {
  const game = byGame.get(slug)
  if (!game || (code && (!parties.includes(slug) || !/^[23456789ABCDEFGHJKMNPQRSTUVWXYZ]{9}$/.test(code)))) return null
  const meta = gameInfo(catalog, game)
  const teaser = slug === 'quiz' || slug === 'escape'
  return {
    ...meta, private: !!code, path: meta.path + (code ? '/' + code : ''),
    script: teaser ? '' : 'play', zoneStyle: teaser ? '' : zoneCss[game.zone],
    body: `<div class="play-shell">
      <div class="game-trail between"><a class="back-lobby" href="/arcade?zone=${game.zone + 1}#games">${icon('back', 17)} ${zones[game.zone]}</a>
        <div class="row">${teaser ? '' : guideButton(game)}${saveGame(game, true)}</div></div>
      <div class="game-banner">
        ${cover(game, true)}
        <div><h1>${game.name}</h1><p>${game.tip}</p><small>${meta.info}</small></div>
      </div>
      ${(game.id === 9 || (game.id >= 12 && game.id <= 19)) ? `<aside class="point-info">${tokenIcon('coin', 15)} NC는 게임 포인트예요. 50 NC보다 적게 남으면 하루 한 번 300 NC를 받을 수 있어요.</aside>` : ''}
      ${teaser ? `<section class="panel stack"><p>${slug === 'quiz' ? '12번 고르면 나를 닮은 고양이가 나와요.' : '같이 볼 영화나 놀러 갈 곳을 골라 친구에게 제안해 보세요.'}</p>${link(game, slug === 'quiz' ? '첫 질문 보기' : '주말에 할 일 찾기')}</section>` :
        `<div id="game-play" data-game="${slug}" data-code="${code || ''}">
          <div class="boot" role="status">${mascot(1, 52)} 게임을 여는 중…</div>
          <noscript>이 게임에는 자바스크립트가 필요해요.</noscript>
        </div>
        <div id="game-end" hidden></div>`}
      ${slug === 'telepathy' && !code ? scoreGuide(catalog, scores) : ''}
      <div class="game-origin">${catalog.movie.week} 기준<br>
        <a href="${source()}" ${ext}>출처: GenRank.com ${icon('open', 13)}</a>
        <a href="/topics">AI 답변 보기</a>
        <a href="/about#method">추천 횟수 보는 법</a></div>
    </div>`,
  }
}

export function quizPage(catalog, params) {
  const data = publicQuiz(catalog)
  const index = params.get('first')
  if ((index === '0' || index === '1') && params.get('week') === data.week) data.first = Number(index)
  return {
    path: '/quiz', arcade: true, script: 'quiz', zoneStyle: 'taste',
    gameCover: gameCover(games[0], '나를 닮은 고양이는?'),
    private: params.has('crew') || params.has('first'),
    title: `내 취향, AI와 얼마나 다를까? · 내 취향 테스트 · ${data.week} 기준`,
    desc: `여행지부터 영화까지 12번 고르면 나를 닮은 취향 고양이가 나와요. 친구와 같은 답이 몇 개인지, AI도 내가 고른 답을 자주 추천했는지 확인해 보세요. (${data.week} 기준)`,
    body: `<div class="play-shell quiz-shell">
      ${state('quiz-data', data)}
      <div id="quiz-app"><h1>내 취향 테스트</h1><p class="muted">12번 고르면 나를 닮은 고양이와 내가 고른 답을 가장 자주 추천한 AI를 알려 드려요.</p>
      <noscript>테스트를 하려면 자바스크립트를 켜 주세요.</noscript></div>
      <p class="quiz-fine">${tokenIcon('coin', 16)} 처음 완료하면 200 NC, 그다음부터는 80 NC</p>
    </div>`,
  }
}

const families = [
  ['익숙한 즐거움', '여러 AI가 자주 추천한 곳과 작품이 눈에 들어와요.'],
  ['가끔은 새롭게', '좋아하는 분야에선 낯선 선택도 해 봐요.'],
  ['취향이 뚜렷하게', '익숙한 답 사이에서 드물게 나온 답을 찾아내요.'],
  ['나만의 발견', 'AI의 추천 목록에 좀처럼 등장하지 않는 쪽에 끌려요.'],
]

export function typesPage(catalog, stats) {
  const { week } = catalog.movie
  const total = TYPES.reduce((n, t) => n + (stats.byType[t.slug] || 0), 0)
  return {
    path: '/types', arcade: true, zoneStyle: 'taste', title: '취향 고양이 24마리 · ' + week + ' 기준',
    desc: 'AI가 자주 추천하는 곳을 좋아하나요? 새로운 곳에 가는 걸 좋아하나요? 취향이 다른 고양이 24마리를 만나 보세요.',
    body: `<div class="arcade-wrap sub-page" id="type-directory">
      <div class="between"><div><h1>취향 캐릭터 도감</h1>
        <p class="muted">고양이 24마리 중 나와 닮은 고양이를 골라 보세요. 어떤 영화와 여행지를 좋아하는지 알려 드려요.</p></div>
        <a class="primary" id="my-result" href="/quiz">내 캐릭터 찾기 ${icon('arrow', 17)}</a></div>
      <nav class="code-index" aria-label="취향별로 이동">${families.map(([label], i) =>
        `<a class="tier-${i}" href="#codes-${i + 1}">${portrait(i * 6 + 1, 48)}
          <span><small>${shortNumber(6 * i + 1)}–${shortNumber(i * 6 + 6)}</small>${label}</span>${icon('down', 15)}</a>`).join('')}</nav>
      ${tiers.map((tier, index) => `<section class="code-family tier-${index}" id="codes-${index + 1}" tabindex="-1">
        <h2>${families[index][0]} <small>${h(tier)}</small></h2>
        <p class="muted">${families[index][1]}</p>
        <div class="codes">${TYPES.filter((t) => t.tier === index).map((t) =>
          `<a href="/type/${t.slug}" class="code-tile tier-${index}">
            ${portrait(t.code, 88)}<div><span>CODE ${shortNumber(t.code)}</span>
            <h3>${h(t.name)}</h3><p>${h(t.headline)}</p>
            ${stats.byType[t.slug] ? `<small>이번 주 ${count(stats.byType[t.slug])}회 나왔어요</small>` : ''}</div>${icon('right', 17)}
          </a>`).join('')}</div></section>`).join('')}
      <div class="directory-foot between"><p>${week} 기준${total ? ' · 테스트 ' + count(total) + '회' : ''}</p>
        <a class="secondary" href="/quiz">테스트 시작하기 ${icon('arrow', 17)}</a></div>
    </div>`,
  }
}

function mentions(item) {
  return `<strong class="rx-count"><small>AI 추천</small>${item.n}/${item.d}</strong>`
}

function recommendationBreakdown(by) {
  return `<ul class="ai-counts">${by.map(([name, n, d]) =>
    `<li>${aiBadge(name)} <b class="mono">${n}/${d}</b></li>`).join('')}</ul>`
}

const rxCard = (item, reactions, week, paired) => {
  const rc = reactions[item.topic + ':' + item.slug] || { keep: 0, pass: 0 }
  const other = paired && `<div class="other-route">
    <small>같은 질문에서 ${paired.n >= 20 ? '자주 나온 답' : '드물게 나온 답'}</small>
    <div class="between"><a href="${source('e', paired.slug)}" ${ext}>${h(paired.name)} ${icon('open', 12)}</a>
      ${mentions(paired)}</div>
    ${candidateActions(paired)}
    </div>`
  return `<article class="panel escape-item">
    <small class="rx-topic">${illustration(item.topic)}${h(item.topicName)} · ${h(item.qLabel)}</small>
    <div class="between"><h3><a href="${entityUrl({ key: item.topic }, item)}?week=${week}">${h(item.name)} ${icon('right', 16)}</a></h3>
      ${mentions(item)}</div>
    ${item.anchor ? `<p class="rx-anchor">${item.fromChoice ? shortNumber(item.anchorRound) + '번에서 고른 답' : '이 고양이가 고른 답'} · ${h(item.anchor)} <b class="mono">${item.anchorN}/${item.anchorD}</b></p>` : ''}
    <details class="rx-sources"><summary>${item.by.length === 1 ? aiBadge(item.by[0][0]) + '만 추천' : 'AI ' + item.by.length + '곳이 추천'} ${icon('down', 15)}</summary>
      <p>${h(item.qText || item.qLabel)}</p>${recommendationBreakdown(item.by)}${sourceLinks(item)}
    </details>
    ${candidateActions(item)}${other || ''}
    <div class="rx-votes">
      <small>${paired ? '‘' + h(item.name) + '’에 ' : ''}이번 주 한 표</small>
      <div class="grid2">${[['keep', '끌려요'], ['pass', '안 끌려요']].map(([vote, label]) =>
        `<button class="secondary" type="button" data-react-btn data-topic="${h(item.topic)}" data-slug="${h(item.slug)}" data-vote="${vote}" aria-pressed="false">${label} <b data-count="${vote}">${count(rc[vote])}</b></button>`).join('')}</div>
    </div>
  </article>`
}

function comparison(o) {
  return `<article class="choice-record">
    <h3><span>${shortNumber(o.round)}</span> ${h(o.prompt)}</h3>
    <div class="choice-pair">
      <div><small>고른 답 · ${h(o.qLabel)}</small>
        <div class="between"><strong>${h(o.name)}</strong><b class="mono">${o.n}/${o.d}</b></div>${sourceLinks(o)}</div>
      <div><small>다른 답 · ${h(o.otherLabel)}</small>
        <div class="between"><strong>${h(o.otherName)}</strong><b class="mono">${o.otherN}/${o.otherD}</b></div>
        ${sourceLinks({ q: o.otherQ, slug: o.otherSlug })}</div>
    </div>
    <p>‘${h(o.name)}’ 추천 횟수</p>${recommendationBreakdown(o.by)}
  </article>`
}

function pickHighlight(o) {
  const row = (name, n, d, picked) => `<div class="pick-row">
    <span>${picked ? '고른 답' : '다른 답'}</span><b>${h(name)}</b>
    <strong>${n}/${d}</strong>
    <meter min="0" max="${d}" value="${n}" aria-label="${h(name)} 추천 횟수"></meter>
  </div>`
  return `<article class="ticket-pick">
    <small>${shortNumber(o.round)}번째 질문 · ${h(o.qLabel)}</small>
    <h3>${h(o.prompt)}</h3>
    ${row(o.name, o.n, o.d, true)}
    ${row(o.otherName, o.otherN, o.otherD, false)}
    <p>내가 고른 답은 AI 답변 ${o.d}개 중 ${o.n}개에 나왔어요.</p>
    ${sourceLinks(o)}
  </article>`
}

function describeChoices(total, rarer, tied) {
  if (tied === total) return `질문 ${total}개 모두 두 답의 추천 비율이 같았어요.`
  if (rarer === total) return `${total}번 모두 AI가 덜 추천한 쪽을 골랐어요.`
  if (!rarer && !tied) return `${total}번 모두 AI가 더 자주 추천한 쪽을 골랐어요.`
  if (!rarer) return `추천 비율이 같았던 ${tied}번을 빼면 모두 AI가 자주 추천한 쪽을 골랐어요.`
  return `${total}번 중 ${rarer}번은 AI가 덜 추천한 쪽을 골랐어요.`
}

export function codePage(catalog, slug, params, stats, reactions) {
  const type = TYPE_MAP.get(slug)
  const { week } = catalog.movie
  const own = params.has('r')
  const score = own && /^\d{1,4}$/.test(params.get('r')) && (!params.get('w') || params.get('w') === week)
    ? scoreBitmask(catalog, Number(params.get('r'))) : null
  const result = score?.type.slug === slug ? score : null
  const rarer = result?.report.filter((o) => o.n * o.otherD < o.otherN * o.d).length
  const tied = result?.report.filter((o) => o.n * o.otherD === o.otherN * o.d).length
  const choiceSummary = result && describeChoices(result.totalRounds, rarer, tied)
  const code = 'CODE ' + shortNumber(type.code)
  const rx = result?.prescriptions || typePrescriptions(catalog, slug)
  const reaction = reactions(rx)
  const total = TYPES.reduce((n, t) => n + (stats.byType[t.slug] || 0), 0)
  const number = stats.byType[slug] || 0
  const shared = result && result.report.filter((row) => row.q === row.otherQ)
    .sort((a, b) => Math.abs(b.otherN - b.n) - Math.abs(a.otherN - a.n))[0]
  const alias = result && Object.entries(result.domainBias).sort((a, b) => b[1] - a[1])[0]
  const related = closestCodes(catalog, type.code, result?.mask)
  const heading = type.name
  const fullTitle = code + ' · ' + heading
  const cert = {
    slug, name: heading, week, mask: result?.mask ?? null, number: type.code,
    headline: type.headline, score: result?.deviation, topAi: result?.doctorAi?.name,
    niche: rarer, choiceSummary, highlight: shared ? `${shared.qLabel} · ${shared.name}  ${shared.n}/${shared.d}` : '',
    picks: rx.map((o) => o.name),
    suggestions: rx.map((o) => ({ name: o.name, topic: topics[o.topic] })),
    // A shared result can be compared locally, without submitting the other
    // player's answers or needing an invitation to a group.
    pairs: result?.report.map((o) => ({
      prompt: o.prompt, choice: o.name, opposite: o.otherName, n: o.n, d: o.d,
      propose: canPropose(o) && (o.topic !== 'game' || catalog.game.people.get(o.id)?.game?.max >= 2)
        ? '/new/' + o.topic + '?' + new URLSearchParams({ id: o.id, q: o.q, size: 2 }) : undefined,
    })),
  }
  const saved = result ? `?r=${result.mask}&w=${week}` : ''
  return {
    path: '/type/' + slug + saved, private: own || params.has('crew'), arcade: true, script: 'quiz', zoneStyle: 'taste',
    preview: own ? { path: '/type/' + slug, title: fullTitle + ' · ' + type.stageLabel } : null,
    title: fullTitle + (result ? ' · AI와 다르게 고른 정도 ' + result.deviation + '%' : ' · ' + type.stageLabel),
    desc: type.headline + ' 이 고양이와 어울리는 주말 계획 네 가지를 확인해 보세요. (' + week + ' 기준)',
    body: `<div id="diagnosis-page" class="play-shell report-shell tier-${type.tier}">
      ${state('cert-data', cert)}
      ${own && !result ? '<p class="panel">이 링크에서는 고른 답을 확인할 수 없어요. 대신 어떤 고양이인지 알려 드릴게요. <a href="/quiz">이번 주 테스트하기</a></p>' : ''}
      <div id="crew-invite-slot"></div>
      <div class="report-top">
        <article class="identity-ticket">
          <div class="between"><b data-ticket-owner>THE ONE</b><small>${week} 기준</small></div>
          <div class="ticket-face">${portrait(type.code, 148)}</div>
          <strong class="id-number">${code}</strong>
          <h1>${h(heading)}</h1>
          <p>${h(type.headline)}</p>
          ${result ? `<div class="escape-rate">
            <div class="between"><span>AI와 다르게 고른 정도</span><strong>${result.deviation}%</strong></div>
            <progress aria-label="AI와 다르게 고른 정도" max="100" value="${result.deviation}"></progress>
            <p>${choiceSummary}${rarer && tied ? ' 추천 비율이 같은 질문은 ' + tied + '개예요.' : ''}</p>
            <small>두 답의 추천 비율이 비슷하면 어느 쪽을 골라도 점수 차이가 작아요.</small>
          </div>` : `<p class="id-range">${h(type.stageLabel)} · ${h(type.range)}</p>`}
          ${total >= 10 && number ? `<small>이번 주 테스트 ${count(total)}회 중 ${count(number)}회 나온 캐릭터예요.</small>` : ''}
        </article>
        <div class="report-actions stack">
          ${result ? `${result.doctorAi ? `<a href="#ai-detail" data-jump class="best-match">
              <span>내가 고른 답을 가장 자주 추천한 AI</span>
              <b>${aiBadge(result.doctorAi.name, 25)}</b>
              <strong>${Math.round(result.doctorAi.trials)}번 중 ${result.doctorAi.mentions}번 ${icon('right', 16)}</strong>
            </a>` : ''}
            <button type="button" class="primary" data-cert-share aria-describedby="link-note" disabled>${icon('share', 19)} 친구에게 내 답 보내기</button>
            <p class="tiny muted" id="link-note" data-link-note>이 링크로 내 답 12개를 공유해요. 친구도 테스트를 마치면 몇 개나 같았는지 볼 수 있어요.</p>
            <div class="report-tools">
              <button type="button" class="secondary" data-cert-save aria-describedby="image-note">${icon('download', 17)} 카드 저장</button>
              <button type="button" class="secondary" data-crew-toggle aria-expanded="false" aria-controls="crew-create-form" disabled>${icon('users', 19)} 비교방 만들기</button>
            </div>
            <small class="muted" id="image-note">카드의 QR 코드를 찍으면 고양이 소개만 보여요.</small>
            <form id="crew-create-form" class="stack panel" hidden>
              <h2>친구들과 한눈에 비교하기</h2>
              <label>방에서 쓸 이름<input name="nickname" autocomplete="nickname" maxlength="12" required placeholder="우주냥"></label>
              <label>방 이름 (선택)<input name="title" maxlength="30" placeholder="친구와 취향 비교"></label>
              <p class="tiny muted">21일 동안 링크를 가진 사람이 이름과 캐릭터, 선택 기록을 볼 수 있어요.</p>
              <button class="primary">방 만들고 초대하기</button>
            </form>` : `<h2>나랑 닮은 고양이는?</h2>
              <p class="muted">여행지, 영화, 게임 중 더 끌리는 쪽을 골라 보세요. 내가 고른 답을 AI도 추천했는지 알 수 있어요.</p>
              ${link(games[0], '내 캐릭터 찾기')}`}
          <a class="weekend-jump" href="#weekend-picks" data-jump>${icon('calendar', 18)} 주말에 할 일 ${rx.length}가지 보기 ${icon('down', 16)}</a>
        </div>
      </div>
      ${result ? `<section class="report-block" id="ai-detail" tabindex="-1">
        <h2>내가 고른 답을 가장 자주 추천한 AI는?</h2>
        <p class="muted">내가 고른 답 ${result.totalRounds}개가 각 AI의 답변에 몇 번 나왔는지 세었어요. GenRank API로 최근 4주간 받은 답변을 비교했어요.</p>
        <div class="result-evidence">
          ${shared ? pickHighlight(shared) : ''}
          <div class="affinity">${result.aiAffinity.map((m) => `<div>
            <div class="between"><b>${aiBadge(m.name, 20)}</b><span>${m.mentions}/${Math.round(m.trials)}회 <strong>${m.syncPct}%</strong></span></div>
            <meter min="0" max="100" value="${m.syncPct}" aria-label="${h(m.name)} 답변에 내 선택이 나온 비율"></meter></div>`).join('')}</div>
        </div>
        <details class="explanation"><summary>내가 고른 답 ${result.totalRounds}개 다시 보기 ${icon('down', 17)}</summary>
          <p>내가 고른 답과 다른 답을 AI가 각각 몇 번 추천했는지 비교해 보세요. 두 보기를 서로 다른 질문에서 가져온 경우도 있어요.</p>
          ${result.report.map(comparison).join('')}</details>
        <details class="explanation"><summary>점수와 캐릭터는 어떻게 정하나요? ${icon('down', 17)}</summary>
          <p>매번 AI가 더 자주 추천한 쪽을 고르면 0%, 더 드물게 추천한 쪽을 고르면 100%예요. 두 보기의 추천 비율 차이가 클수록 점수에 더 많이 반영해요.</p>
          <p>내가 고른 답을 AI가 추천한 비율은 평균 ${result.avgRatePct}%예요. ${alias[1] > 0 ? '‘' + topics[alias[0]] + '’에서 내 취향과 AI 추천이 특히 많이 갈렸어요.' : '네 분야 모두 AI가 자주 추천한 쪽을 골랐어요.'}</p>
          <p>캐릭터를 정할 때는 어느 분야에서 드문 답을 골랐는지, 어떤 AI가 그 답을 추천했는지도 봐요. 실제 성격을 판단하는 검사가 아니니 재미로 봐 주세요.</p>
        </details>
      </section>` : ''}
      <section class="report-block" id="weekend-picks" tabindex="-1">
        <div class="between"><h2>${result ? '내 취향에 맞는 주말 계획' : '이 고양이와 어울리는 주말 계획'}</h2>
          <a class="saved-link" href="/explore#shortlist">${icon('bookmark', 17)} 저장 목록 ${icon('right', 15)}</a></div>
        <p class="muted" data-weekend-source>${rx.some((o) => o.fromChoice)
          ? '내가 고른 답과 함께 AI가 추천한 것들이에요. '
          : rx.some((o) => o.anchor) ? '이 고양이와 취향이 비슷하다면 여기서 골라 보세요. ' : ''}마음에 들면 저장하거나 친구에게 같이 하자고 제안해 보세요.</p>
        <div class="rx-grid">${rx.map((o) => rxCard(o, reaction, week)).join('')}</div>
        <a href="/explore" class="secondary full">다른 영화와 여행지 찾기 ${icon('right', 16)}</a>
        <details class="explanation"><summary>이렇게 추천한 이유가 뭔가요? ${icon('down', 17)}</summary>
          <p>${result ? '내가 고른 답을' : '이 고양이가 자주 고르는 답을'} AI가 얼마나 자주 추천했는지 주제별로 살펴봤어요. 같은 질문에 나온 다른 답 중 추천 비율이 비슷한 것부터 골랐어요.${result ? ' 다른 답이 부족할 때는 이 고양이의 추천 목록에서 골라요.' : ''}</p>
        </details>
      </section>
      <section class="report-block">
        ${related.length ? `<h2>어떤 고양이와 답이 겹칠까요?</h2>
          <p class="muted">${result ? '내가 고른 답 12개와' : '이 고양이가 나오는 답 조합과'} 다른 고양이가 나오는 답 조합을 비교했어요.</p>
          <div class="grid2">${related.map(({ type: other, matches }, i) =>
            `<a href="/type/${other.slug}" class="panel duo tier-${other.tier}"><small>${i ? '가장 적게 겹쳐요' : '가장 많이 겹쳐요'}</small>
              ${portrait(other.code, 76)}<strong>${h(other.name)}</strong>
              <b class="mono">평균 ${matches.toFixed(1)} / 12</b></a>`).join('')}</div>
          <details class="explanation"><summary>어떻게 비교했나요? ${icon('down', 17)}</summary>
            <p>이번 주 12문항에서 가능한 4,096가지 조합을 캐릭터별로 나눴어요. ${result ? '이 결과와 다른 캐릭터의 모든 조합을' : '두 캐릭터의 가능한 모든 조합을'} 대조해 같은 답의 개수를 평균 냈어요. 친구와 비교하려면 친구에게 결과 링크를 보내세요.</p>
          </details>` : ''}
        <div class="grid2"><a class="secondary" href="/quiz">${icon('reset', 16)} 다시 테스트하기</a><a class="secondary" href="/types">캐릭터 도감</a></div>
        <a class="play-next" href="/arcade/sniper">${sprite('sniper', 54)}<span><small>다음 게임 · 1인 · 45초 · 무료</small><b>드문 답 찾기</b>AI가 가장 드물게 추천한 답을 찾아보세요.</span>${icon('right')}</a>
      </section>
    </div>`,
  }
}

// Source records include related services. Avoid volunteering those as a destination.
export function explorePage(catalog, params, getReactions) {
  const topic = params.get('topic')
  const tier = params.get('tier') || 'alert'
  const selected = params.get('model')
  const model = catalogReport(catalog).models.some((m) => m.name === selected) ? selected : 'all'
  const requested = Math.max(1, Number.parseInt(params.get('page'), 10) || 1)
  const data = exploreItems(catalog, { tier, topic: Object.hasOwn(topics, topic) ? topic : 'all', model, limit: requested * 24 })
  const page = Math.min(requested, Math.ceil(data.total / 24) || 1)
  const items = data.items.slice((page - 1) * 24)
  const reactions = getReactions(items)
  const url = (params) => '/explore?' + new URLSearchParams({ topic: data.topic, model, tier: data.tier, ...params })
  const cutoff = Math.min(5, data.models.length)
  const filters = {
    alert: ['추천 20회 이상', 'AI가 20번 이상 추천한 답과 가끔 추천한 답을 함께 볼 수 있어요.'],
    shelter: ['추천 1~4회', '20번 이상 추천한 답이 있는 질문에서 1~4번만 나온 답을 골랐어요.'],
    deep: ['딱 한 번', '이 질문에서 AI가 딱 한 번 추천한 답이에요.'],
    mainstream: ['AI ' + cutoff + '종 이상', '같은 질문에서 AI ' + cutoff + '종 이상이 공통으로 추천한 답이에요.'],
    obsess: ['한 AI만 3회 이상', '다른 AI는 한 번도 추천하지 않았는데, 한 AI만 3번 이상 추천했어요.'],
    diff: ['겹친 답 빼기', '두 질문에 모두 나온 답을 뺐어요. 예를 들어 한국 명작 중에서 천만 관객을 넘긴 영화로도 추천받은 작품은 빠져요.'],
  }
  const options = (rows, current, label) => `<option value="all">${label}</option>` +
    rows.map(([k, v]) => `<option value="${h(k)}" ${k === current ? 'selected' : ''}>${h(v)}</option>`).join('')
  return {
    path: '/explore', arcade: true, script: 'quiz', zoneStyle: 'taste', private: params.size > 0,
    gameCover: gameCover(games[23], '주말에 어디 갈까?'),
    title: '주말 약속 찾기 · ' + data.week + ' 기준',
    desc: 'AI가 자주 추천한 곳부터 한 번만 추천한 곳까지 둘러보세요. 같이 볼 영화나 가고 싶은 곳을 골라 친구에게 제안할 수 있어요.',
    body: `<div class="arcade-wrap sub-page" id="explore-page" data-week="${data.week}">
      <div class="between"><div><h1>주말에 뭐 할까요?</h1>
        <p class="muted">같이 볼 영화나 놀러 갈 곳을 골라 친구에게 제안해 보세요.</p></div>
        <div class="row">${guideButton(games[23])}<a href="/new" class="primary">약속 만들기 ${icon('arrow', 18)}</a>
        <a href="/weekend" class="secondary">주말 상영표</a></div></div>
      <div class="candidate-tools">
        <div class="game-search">
          ${icon('search', 17)}
          <input type="search" id="find-candidate" class="du-input" autocomplete="off" maxlength="60" placeholder="이름, 초성 검색 · ㄱㅅㅊ"
            aria-label="영화, 장소, 게임 이름이나 초성으로 검색" aria-controls="found-candidates" aria-describedby="found-count">
        </div>
        <details id="shortlist" class="explanation">
          <summary>${icon('bookmark', 17)} <span>저장<span> 목록</span></span> <b data-pick-count>0</b> ${icon('down', 16)}</summary>
          <div id="shortlist-items"></div>
        </details>
      </div>
      <p id="found-count" class="muted tiny" role="status"></p>
      <div id="found-candidates" class="rx-grid" hidden></div>
      <button type="button" class="secondary" data-more-candidates aria-controls="found-candidates" hidden>더 보기</button>
      <div id="candidate-list">
      <nav class="outing-topics" aria-label="주제 고르기">
        ${Object.entries({ all: '전체', ...topics }).map(([key, title]) =>
          `<a href="${h(url({ topic: key }))}" ${data.topic === key ? 'aria-current="page"' : ''}>${title}</a>`).join('')}
      </nav>
      <details id="candidate-filters">
      <summary>${icon('filter', 17)} <b>추천 조건</b>
        <span>${filters[data.tier][0]} · ${data.model === 'all' ? '모든 AI' : h(aiName(data.model))}</span>
        ${icon('down', 17)}</summary>
      <nav class="zone-tabs" aria-label="AI 추천 방식별로 보기">${Object.entries(filters).map(([k, [label]]) =>
        `<a href="${h(url({ tier: k }))}" ${data.tier === k ? 'aria-current="true"' : ''}>${label} <span>${count(data.counts[k])}</span></a>`).join('')}</nav>
      <p class="tier-note">${filters[data.tier][1]}</p>
      <form method="get" action="/explore" class="filter-form">
        <input type="hidden" name="tier" value="${data.tier}">
        <select name="topic" aria-label="주제">${options(Object.entries(topics), data.topic, '모든 주제')}</select>
        <select name="model" aria-label="AI">${options(data.models.map((m) => [m, aiName(m)]), data.model, '모든 AI')}</select>
        <button class="secondary">필터 적용</button>
        ${data.topic !== 'all' || data.model !== 'all' ? `<a class="filter-reset" href="/explore?tier=${data.tier}">${icon('reset', 14)} 필터 지우기</a>` : ''}
      </form>
      </details>
      <div class="between candidate-count"><strong>${count(data.total)}건${data.total > 24 ? ' · ' + page + '/' + Math.ceil(data.total / 24) + '쪽' : ''}</strong>
        <p class="tiny muted">${data.week} 기준 · 추천 횟수 / AI 답변 수</p></div>
      <div class="rx-grid" id="browse-candidates">${items.map((o) => {
        const t = catalog[o.topic]
        const alternatives = t.byQuestion.get(o.q).filter((e) => e.id !== o.id)
          .map((e) => ({ ...e.signals.get(o.q), id: e.id, topic: o.topic, q: o.q, name: e.name, slug: e.slug }))
          .sort((a, b) => a.n - b.n)
        const other = o.n >= 20 ? alternatives.find((s) => s.n <= 4 && canPropose(s)) :
          o.n <= 4 && alternatives.at(-1)?.n >= 20 ? alternatives.at(-1) : null
        return rxCard(o, reactions, data.week, other)
      }).join('')}</div>
      ${items.length ? '' : '<p class="nothing">이 조건에 맞는 추천이 없어요. <a href="/explore">전체로 돌아가기</a></p>'}
      <button class="secondary" type="button" data-more-browse aria-controls="browse-candidates" hidden></button>
      <div class="row pager">
        ${page > 1 ? `<a class="secondary" href="${h(url({ page: page - 1 }))}">이전 24개</a>` : ''}
        ${page * 24 < data.total ? `<a class="secondary" rel="next" href="${h(url({ page: page + 1 }))}">다음 24개</a>` : ''}
        ${items.length > 6 ? `<a href="#find-candidate" class="ghost">다시 찾기 ${icon('search', 16)}</a>` : ''}
        <button class="secondary" data-list-share>${icon('share', 16)} 목록 공유</button>
      </div></div>
    </div>`,
  }
}

export function crewPage(catalog, code) {
  return {
    path: '/crew/' + code, private: true, arcade: true, script: 'quiz', zoneStyle: 'taste',
    title: '친구들과 취향 비교방', desc: '친구와 답이 몇 개나 같을까요? 각자 고른 답을 비교하고 같이 할 일을 정해요.',
    body: `<div class="play-shell" id="crew-page" data-code="${code}" data-week="${catalog.movie.week}">
      <a href="/arcade" class="back-lobby">${icon('back', 17)} 오락실</a>
      <div id="crew-body" class="stack"><p role="status">취향 비교방을 불러오고 있어요.</p></div></div>`,
  }
}
