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
  if (!['/', '/types', '/explore'].includes(path)) return ''
  return `<nav class="mobile-nav du-dock" aria-label="오락실 바로가기">
    <a href="/" data-tab="home" ${path === '/' ? 'aria-current="page"' : ''}>${icon('house', 21)}홈</a>
    <a href="/#games" data-tab="games">${icon('grid', 21)}게임 찾기</a>
    <a href="/?zone=6#games" data-tab="party">${icon('users', 22)}친구 게임</a>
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
  const home = page.path === '/'
  return `<header class="arcade-bar"><div class="arcade-wrap">
    <a href="/" class="one-logo" aria-label="THE ONE 게임 홈">${mascot(1, 38)}${wordmark}</a>
    <nav aria-label="주요 메뉴">
      <a href="/" ${home ? 'aria-current="page"' : ''}>홈</a>
      <a href="/#games" ${page.script === 'play' ? 'aria-current="page"' : ''}>게임 찾기</a>
      <a href="/?zone=6#games">친구와 함께</a>
      <a href="/types" ${page.path === '/types' ? 'aria-current="page"' : ''}>캐릭터 도감</a>
      <a href="/weekend"${page.path === '/weekend' ? ' aria-current="page"' : ''}>주말 약속</a>
      <a href="/mine"${page.path === '/mine' ? ' aria-current="page"' : ''}>내 모임<span id="mine-count" hidden></span></a>
    </nav>
    <div class="account-tools">
      <a class="search-jump" href="/#find-game" aria-label="게임 검색">${icon('search', 22)}<span>게임 검색</span></a>
      <button type="button" class="pass-summary" data-open-pass aria-label="내 기록과 보상 보기" aria-haspopup="dialog">
        ${!home ? `<span class="wallet">${tokenIcon('coin', 18)} <b><span data-balance>500</span> NC</b></span>` : ''}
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
  <div id="player-rescue" role="status" hidden></div>`
}
export function arcadeFooter(week) {
  return `<footer class="one-footer"><div class="arcade-wrap">
    <div class="foot-index"><a href="/#games">모든 게임</a><a href="/types">캐릭터 도감</a>
    <a href="/explore">약속 후보 찾기</a><a href="/weekend">두 주 상영표</a><a href="/mine">내 모임</a>
    <a href="/discover">이번 주 발견</a><a href="/topics">질문과 후보</a><a href="/demo">홍보 영상</a><a href="/about">이용 방법</a></div>
    <div class="foot-data"><a href="${source()}" ${ext}>출처: GenRank.com ${icon('open', 12)}</a> <span data-measured-week>${week ? h(week) + ' 측정 주' : ''}</span> · NC는 게임 안에서만 쓰는 포인트예요. 현금으로 바꿀 수 없어요.</div>
  </div></footer>`
}

function quickPlay(game, label, note, detail) {
  return `<a class="quick quick-${game.slug}" data-cleared="${game.slug}" href="${game.href}">
    ${cover(game, true)}
    <div><strong>${label}</strong><p>${note}</p></div>
    <span ${game.slug === 'gacha' ? 'data-today-packs' : `data-special="${game.slug}"`}>${detail}</span>
    ${icon('right', 17)}
  </a>`
}

function tile(game) {
  const { name, slug, id, zone, href, tip, price, time, people } = game
  return `<li data-tile="${slug}" data-zone="${zone + 1}" data-cleared="${slug}" class="tile z${zone}">
    <a href="${href}">
      ${cover(game, id < 5)}
      <div class="tile-info">
        <h3>${name}</h3><p>${tip}</p>
        <div class="tile-meta"><span>${people}</span><span>${time}</span>${price === '무료' ? '' : `<span>${price}</span>`}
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
    <table aria-label="두 여행지를 AI별로 추천한 횟수">
      <thead><tr><th scope="col">AI</th>${options.map((o) => `<th scope="col">${h(o.name)}</th>`).join('')}</tr></thead>
      <tbody>${names.map((name) => `<tr><th scope="row">${aiBadge(name, 17)}</th>${options.map((o) => {
        const count = o.by.find(([model]) => model === name)?.[1] || 0
        return `<td>${count ? `<b>${count}번</b>` : '0번'}</td>`
      }).join('')}</tr>`).join('')}</tbody>
    </table>
  </details>`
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
    ? `“${h(a.qText || a.qLabel)}”<br>AI ${report.totalModels}곳에 4주 동안 매주 물었어요. 한 답에 여러 곳이 나올 수 있어요.`
    : '질문별 AI 답변 중 각 선택지가 나온 횟수예요.'
  return `<section class="hero-game" aria-label="내 취향 테스트 첫 문제">
    <img src="/arcade/travel.webp" alt="" width="1983" height="793" fetchpriority="high">
    <div class="hero-question">
      <span class="quiz-start">내 취향 테스트 · 1/${quiz.totalRounds}</span>
      <h2>${h(question.prompt).replace(', ', ',<br>')}</h2>
      <p>내가 고른 곳, AI도 추천했을까요?</p>
      <div class="first-move">${question.options.map((o, i) =>
        `<a class="opening-pick du-btn" data-first="${i}" href="/quiz?first=${i}&amp;week=${report.week}"><b>${i ? 'B' : 'A'}</b>${h(o.name)}${icon('right', 17)}</a>`).join('')}</div>
    </div>
    <div class="first-result" hidden>
      <h2 tabindex="-1" id="first-title"></h2>
      <p>${explanation}</p>
      <div class="first-chart">${round.options.map((o, i) => `<div data-answer="${i}">
        <span>${h(question.options[i].name)}${comparable ? '' : ` · ${h(o.qLabel)}`}</span>
        <meter min="0" max="${o.d}" value="${o.n}" aria-label="${h(question.options[i].name)} 추천 횟수"></meter>
        <b>${o.n}${comparable ? '번' : '/' + o.d + '번'}</b>
      </div>`).join('')}</div>
      ${comparable ? firstModels(round.options, report.models) : ''}
      <div class="first-actions"><a class="du-btn du-btn-primary" data-continue href="/quiz">취향 테스트 계속하기 ${icon('arrow', 17)}</a>
        <button type="button" data-change-pick>다시 고르기</button></div>
      <small>${quiz.totalRounds - 1}번 더 고르면 내 캐릭터를 알 수 있어요.</small>
      <div class="first-source">${questions.length > 1 ? '출처: GenRank.com ' : ''}${sources}
        <span>${h(report.week)} 측정 주</span></div>
    </div>
    <div class="quiz-resume" data-total="${quiz.totalRounds}" hidden>
      <span class="quiz-start">내 취향 테스트</span>
      <h2>이어서 풀까요?</h2>
      <p></p>
      <div class="first-actions"><a href="/quiz#resume" class="du-btn du-btn-primary">이어서 풀기 ${icon('arrow', 17)}</a>
        <button type="button" data-start-over>처음부터</button></div>
    </div>
  </section>`
}

function reality(catalog) {
  const report = catalogReport(catalog)
  const example = []
  // Show a genuine 1/24 next to a frequent answer to that exact question.
  for (const t of Object.values(catalog)) {
    for (const q of t.questions) {
      const items = t.byQuestion.get(q.slug)
      const rare = items.find((e) => e.signals.get(q.slug).n === 1)
      if (!rare) continue
      const main = items.reduce((a, b) => a.signals.get(q.slug).n > b.signals.get(q.slug).n ? a : b)
      if (main === rare || main.signals.get(q.slug).n <= (example[0]?.n ?? 1)) continue
      example.length = 0
      for (const item of [main, rare]) example.push({
        name: item.name, slug: item.slug, q: q.slug, qText: q.text, ...item.signals.get(q.slug),
      })
    }
  }
  return `<section class="measure" id="evidence">
    <div><h2>1/24가 무슨 뜻인가요?</h2>
    <p>GenRank API로 AI ${report.totalModels}곳이 같은 질문에 4주 동안 내놓은 답을 모았어요. 답변 24개 중 한 번만 등장했다면 <strong>1/24</strong>예요.</p>
    ${aiList(report.models.map((m) => m.name))}
    <p class="tiny">${report.week} 측정 주 · 주제별 카드 ${count(Object.values(catalog).reduce((n, t) => n + t.people.size, 0))}장<br>질문별 기록 ${count(report.totalSignals)}개 중 ${count(report.deepCount)}개가 한 번만 나왔어요. 실제 인기도와는 달라요.</p>
    <a href="${source()}" ${ext}>출처: GenRank.com ${icon('open', 14)}</a></div>
    ${example.length ? `<div class="proof-demo">
      <a href="${source('q', example[0].q)}" ${ext}>${h(example[0].qText)} ${icon('open', 15)}</a>
      ${example.map((o) => `<div class="proof-example"><a href="${source('e', o.slug)}" ${ext}>${h(o.name)}</a>
        <span class="bits" aria-hidden="true">${Array.from({ length: Math.min(o.d, 30) }, (_, i) =>
          `<i class="${i < o.n ? 'lit' : ''}"></i>`).join('')}</span><b>${o.n}/${o.d}</b></div>`).join('')}
    </div>` : ''}
  </section>`
}

export function lobby(catalog) {
  const report = catalogReport(catalog)
  return {
    home: true, arcade: true, script: 'hub', path: '/',
    title: `THE ONE · AI 답변으로 즐기는 미니게임 24개 · ${report.week} 측정 주`,
    desc: '내가 고른 여행지를 AI도 추천했을까요? 6개 AI의 추천 기록으로 취향 테스트, 퀴즈, 친구와 카드 맞히기 등 24가지 게임을 즐겨 보세요.',
    body: `<div class="arcade-wrap lobby">
      <div class="lobby-title">
        <h1>AI 답변으로 즐기는 <strong>미니게임 24개</strong></h1>
        <a class="watch-demo" href="/demo" aria-label="1분 소개 영상 보기">${icon('play', 18)} 1분 소개</a>
      </div>
      <div class="featured">
        ${firstGame(catalog, report)}
        <section class="quick-games" aria-label="바로 시작하기">
          <h2>바로 한 판</h2>
          ${quickPlay(games[4], '드문 답 찾기', '힌트를 보고 세 문제를 풀어요', '45초')}
          ${quickPlay(games[21], '같은 카드 고르기', '말없이 친구와 답을 맞춰요', '2~6인')}
          ${quickPlay(games[16], '카드 팩 열기', '한 팩에 다섯 장씩 뽑아요', '오늘 3팩 무료')}
        </section>
      </div>
      <nav class="resume-play" id="resume-play" aria-label="내 진행 기록" hidden></nav>
      <section class="library" id="games" aria-label="게임 찾기">
        <div class="browse-line">
          <nav class="zone-tabs du-tabs du-tabs-border" aria-label="게임 종류">
            <a href="/#games" class="du-tab du-tab-active" data-filter="0" aria-current="true">전체</a>
            ${zones.map((zone, i) => `<a href="/?zone=${i + 1}#games" class="du-tab" data-filter="${i + 1}" aria-label="${zone}"><span>${zone}</span><span>${shortZones[i]}</span></a>`).join('')}
          </nav>
          <div class="game-search" id="library-search">
            <label for="find-game">${icon('search', 19)}</label>
            <input type="search" class="du-input" id="find-game" aria-label="게임 검색" placeholder="게임 이름, 초성 검색" maxlength="40" autocomplete="off" aria-controls="game-hints games-list">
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
        <p id="zone-note" hidden></p>
        <div id="friend-guide" hidden>
          <form id="join-game">
            <label for="invite-code">${icon('users', 18)} 친구가 보낸 게임 초대</label>
            <div><input type="text" id="invite-code" class="du-input" name="invite" placeholder="초대 코드 9자리 또는 링크" required
              autocomplete="off" autocapitalize="characters" maxlength="256" aria-describedby="invite-error">
              <button class="du-btn du-btn-primary">방 찾기</button></div>
            <p id="invite-error" role="alert" hidden></p>
          </form>
          <nav aria-label="약속 바로가기"><a href="/join">${icon('calendar', 16)} 약속 코드 입력</a>
            <a href="/mine">내 모임 ${icon('right', 14)}</a></nav>
        </div>
        <div id="games-list">${zones.map((label, i) =>
          `<section class="shelf" data-shelf="${i + 1}" aria-label="${label}">
            <div class="shelf-title"><h2>${[
              '내 취향 알아보기', '힌트 보고 맞히기', '머리 쓰는 퍼즐', '예측과 경매', '카드 모으고 대결하기', '친구와 함께',
            ][i]}</h2>${i === 5 ? `<a href="/?zone=6#games" data-join>초대 코드 입력 ${icon('right', 16)}</a>` : ''}</div>
            <ul class="cartridges">${games.filter((g) => g.zone === i).map(tile).join('')}</ul>
          </section>`).join('')}</div>
        <div class="nothing" id="no-games" hidden>${mascot(5, 70)}
          <p id="empty-games" role="status">조건에 맞는 게임이 없어요.</p>
          <div class="empty-actions">
            <button type="button" class="primary" id="undo-saved" hidden>방금 뺀 게임 다시 저장</button>
            <button type="button" class="du-btn du-btn-primary" id="undo-quick" hidden>시간 제한 풀기</button>
            <button type="button" class="secondary" id="show-all">전체 24개 보기</button>
          </div>
        </div>
      </section>
      <section class="go-out">
        <div>${sprite('escape', 76)}<div><h2>같이 놀 날짜도 정해 볼까요?</h2><p>후보를 고르고 링크를 보내면 친구들이 투표할 수 있어요.</p></div></div>
        <div class="row"><a href="/new" class="primary">약속 만들기 ${icon('arrow', 18)}</a><a href="/join" class="secondary">초대 코드 입력</a></div>
        <nav aria-label="한 기기로 미리 해보기">한 기기로 정하기 ${Object.entries(topics).map(([k, label]) => tag('/try/' + k, label)).join('')}</nav>
      </section>
      ${reality(catalog)}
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
    desc: `${game.tip}. ${info}. ${week} 측정 주 GenRank 실측 자료로 즐기는 THE ONE 오락실 ${shortNumber(game.id)}번 게임.`,
    info,
  }
}
export function gamePage(catalog, slug, code) {
  const game = byGame.get(slug)
  if (!game || (code && (!parties.includes(slug) || !/^[23456789ABCDEFGHJKMNPQRSTUVWXYZ]{9}$/.test(code)))) return null
  const meta = gameInfo(catalog, game)
  const teaser = slug === 'quiz' || slug === 'escape'
  return {
    ...meta, private: !!code, path: meta.path + (code ? '/' + code : ''),
    script: teaser ? '' : 'play', zoneStyle: teaser ? '' : zoneCss[game.zone],
    body: `<div class="play-shell">
      <div class="game-trail between"><a class="back-lobby" href="/?zone=${game.zone + 1}#games">${icon('back', 17)} ${zones[game.zone]}</a>
        <div class="row">${teaser ? '' : guideButton(game)}${saveGame(game, true)}</div></div>
      <div class="game-banner">
        ${cover(game, true)}
        <div><h1>${game.name}</h1><p>${game.tip}</p><small>${meta.info}</small></div>
      </div>
      ${(game.id === 9 || (game.id >= 12 && game.id <= 19)) ? `<aside class="point-info">${tokenIcon('coin', 15)} NC는 게임 포인트예요. 50 NC보다 적게 남으면 하루 한 번 300 NC를 받을 수 있어요.</aside>` : ''}
      ${teaser ? `<section class="panel stack"><p>${slug === 'quiz' ? '12번 고르면 나를 닮은 캐릭터가 나와요.' : '같은 질문에서 덜 알려진 후보를 골라 친구에게 제안해요.'}</p>${link(game, slug === 'quiz' ? '첫 질문 보기' : '주말 후보 보기')}</section>` :
        `<div id="game-play" data-game="${slug}" data-code="${code || ''}">
          <div class="boot" role="status">${mascot(1, 52)} 게임을 여는 중…</div>
          <noscript>이 게임에는 자바스크립트가 필요해요.</noscript>
        </div>
        <div id="game-end" hidden></div>`}
      <div class="game-origin">${catalog.movie.week} 측정 주<br>
        <a href="${source()}" ${ext}>출처: GenRank.com ${icon('open', 13)}</a>
        <a href="/topics">질문별 기록</a>
        <a href="/about#method">추천 횟수 보는 법</a></div>
    </div>`,
  }
}

export function quizPage(catalog, params) {
  const data = publicQuiz(catalog)
  const index = params.get('first')
  if ((index === '0' || index === '1') && params.get('week') === data.week) data.first = Number(index)
  return {
    path: '/quiz', arcade: true, script: 'quiz',
    gameCover: gameCover(games[0], '나를 닮은 캐릭터는?'),
    private: params.has('crew') || params.has('first'),
    title: `내 취향, AI와 얼마나 다를까? · 내 취향 테스트 · ${data.week} 측정 주`,
    desc: `12번의 선택으로 알게 되는 나를 닮은 취향 캐릭터. ${data.week} 측정 주 AI 추천과 나를 비교하고 친구와 궁합을 봐요.`,
    body: `<div class="play-shell quiz-shell">
      ${state('quiz-data', data)}
      <div id="quiz-app"><h1>내 취향 테스트</h1><p class="muted">취향을 고르면 AI 추천과 비교해요.</p>
      <noscript>테스트를 하려면 자바스크립트를 켜 주세요.</noscript></div>
      <p class="quiz-fine">정답은 없어요. 더 끌리는 쪽으로 고르세요.<br>처음 끝내면 200 NC, 다시 끝내면 80 NC를 받아요.</p>
    </div>`,
  }
}

export function typesPage(catalog, stats) {
  const { week } = catalog.movie
  const total = TYPES.reduce((n, t) => n + (stats.byType[t.slug] || 0), 0)
  return {
    path: '/types', arcade: true, title: '24가지 취향 캐릭터 도감 · ' + week + ' 측정 주',
    desc: '아키텍트의 모범 답안부터 유일한 그까지, 내 취향을 설명하는 스물네 가지 코드와 이번 주 어울리는 후보를 확인하세요.',
    body: `<div class="arcade-wrap sub-page">
      <div class="between"><div><h1>취향 캐릭터 24종</h1><p class="muted">${week} 측정 주 · ${total ? '테스트 ' + count(total) + '회' : '12번 고르면 내 캐릭터를 알 수 있어요.'}</p></div>
        <a class="primary" id="my-result" href="/quiz">내 캐릭터 찾기 ${icon('arrow', 17)}</a></div>
      <nav class="code-index" aria-label="코드 번호로 이동">${tiers.map((name, i) =>
        `<a class="tier-${i}" href="#codes-${i + 1}">${portrait(i * 6 + 1, 31)} ${shortNumber(6 * i + 1)}~${shortNumber(i * 6 + 6)}</a>`).join('')}</nav>
      ${tiers.map((tier, index) => `<section class="code-family" id="codes-${index + 1}">
        <h2>${tier}</h2>
        <div class="codes">${TYPES.filter((t) => t.tier === index).map((t) =>
          `<a href="/type/${t.slug}" class="code-tile tier-${index}">
            ${portrait(t.code, 75)}<div><span>CODE ${shortNumber(t.code)}</span>
            <h3>${h(t.name)}</h3><p>${t.headline}</p>
            ${stats.byType[t.slug] ? `<small>이번 주 ${count(stats.byType[t.slug])}회 나왔어요</small>` : ''}</div>
          </a>`).join('')}</div></section>`).join('')}
    </div>`,
  }
}

const rxCard = (item, reactions, week, paired) => {
  const rc = reactions[item.topic + ':' + item.slug] || { keep: 0, pass: 0 }
  const other = paired && `<div class="other-route">
    <small>같은 질문 · ${paired.n >= 20 ? 'AI가 자주 고른 답' : '덜 나온 답'}</small>
    <div class="between"><a href="${source('e', paired.slug)}" ${ext}>${h(paired.name)} ${icon('open', 12)}</a>
      <strong class="bright mono">${paired.n}/${paired.d}</strong></div>
    ${candidateActions(paired)}
    </div>`
  return `<article class="panel escape-item">
    <small class="rx-topic">${item.anchor ? illustration(item.topic) : ''}${h(item.topicName)} · ${h(item.qLabel)}</small>
    <div class="between"><h3><a href="${entityUrl({ key: item.topic }, item)}?week=${week}">${h(item.name)} ${icon('right', 16)}</a></h3>
      <strong class="bright mono">${item.n}/${item.d}</strong></div>
    ${item.anchor ? `<p class="rx-anchor">${item.fromChoice ? shortNumber(item.anchorRound) + '번에서 고른 답' : '코드 대표 보기'} · ${h(item.anchor)} <b class="mono">${item.anchorN}/${item.anchorD}</b></p>` : ''}
    <div class="between"><span class="tiny muted">${item.by?.length === 1 ? aiBadge(item.by[0][0]) + '만 추천' : 'AI ' + item.by.length + '곳이 추천'}</span>${sourceLinks(item)}</div>
    ${candidateActions(item)}${other || ''}
    <div class="rx-votes">
    ${paired ? `<small>‘${h(item.name)}’에 한 표</small>` : ''}
    <div class="grid2">${[['keep', '나만 알기'], ['pass', '이건 좀']].map(([vote, label]) =>
      `<button class="secondary" type="button" data-react-btn data-topic="${h(item.topic)}" data-slug="${h(item.slug)}" data-vote="${vote}" aria-pressed="false">${label} <b data-count="${vote}">${count(rc[vote])}</b></button>`).join('')}</div></div>
  </article>`
}

function comparison(o) {
  return `<article class="choice-record"><div><small>${shortNumber(o.round)} · ${h(o.qLabel)}</small>
    <div class="between"><strong>${h(o.name)}</strong><b class="mono bright">${o.n}/${o.d}</b></div>
    <p>${o.by.map(([m, n, d]) => aiBadge(m, 16, aiName(m) + ' ' + n + '/' + d)).join(' · ')}</p>${sourceLinks(o)}
    <p>다른 선택 · ${h(o.otherName)} ${o.otherN}/${o.otherD}</p>
    ${o.otherQ !== o.q ? `<small>${h(o.otherLabel)}</small> ` : ''}${sourceLinks({ q: o.otherQ, slug: o.otherSlug })}
    </div></article>`
}

export function codePage(catalog, slug, params, stats, reactions) {
  const type = TYPE_MAP.get(slug)
  const { week } = catalog.movie
  const own = params.has('r')
  const score = own && /^\d{1,4}$/.test(params.get('r')) && (!params.get('w') || params.get('w') === week)
    ? scoreBitmask(catalog, Number(params.get('r'))) : null
  const result = score?.type.slug === slug ? score : null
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
    niche: result?.nichePicks, highlight: shared ? `${shared.qLabel} · ${shared.name}  ${shared.n}/${shared.d}` : '',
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
    path: '/type/' + slug + saved, private: own || params.has('crew'), arcade: true, script: 'quiz',
    preview: own ? { path: '/type/' + slug, title: fullTitle + ' · ' + type.stageLabel } : null,
    title: fullTitle + (result ? ' · AI와 다른 정도 ' + result.deviation + '%' : ' · ' + type.stageLabel),
    desc: type.headline + ' ' + week + ' 측정 주 AI 추천을 바탕으로 한 취향 코드와 어울리는 네 가지 후보를 만나요.',
    body: `<div id="diagnosis-page" class="play-shell report-shell tier-${type.tier}">
      ${state('cert-data', cert)}
      ${own && !result ? '<p class="panel">해당 주차의 선택 기록을 확인할 수 없어 코드 설명을 보여드려요. <a href="/quiz">이번 주 다시 테스트하기</a></p>' : ''}
      <div id="crew-invite-slot"></div>
      <article class="identity-ticket">
        <div class="between"><b data-ticket-owner>THE ONE</b><small>${week} 측정 주</small></div>
        <div class="ticket-face">${portrait(type.code, 132)}</div>
        <strong class="id-number">${code}</strong>
        <h1>${h(heading)}</h1>
        <p>${h(type.headline)}</p>
        ${result ? `<div class="escape-rate">
            <div class="between"><span>AI와 다르게 고른 정도</span><strong>${result.deviation}%</strong></div>
            <progress aria-label="AI와 다르게 고른 정도" max="100" value="${result.deviation}"></progress>
            <span>${result.nichePicks ? `${result.totalRounds}번 중 ${result.nichePicks}번, 덜 나온 쪽을 골랐어요.` : `${result.totalRounds}번 모두 더 자주 나온 쪽을 골랐어요.`}</span>
            <small>두 보기의 추천 횟수 차이가 클수록 결과에 더 큰 영향을 줘요.</small>
          </div>
          ${shared ? `<div class="ticket-pick">
            <span>기억에 남는 선택 · ${h(shared.qLabel)}</span><b>${h(shared.name)}　${shared.n}/${shared.d}</b>
            <small>다른 쪽은 ${h(shared.otherName)}　${shared.otherN}/${shared.otherD}</small>
            ${sourceLinks(shared)}
          </div>` : ''}` : `<p class="id-range">${type.stageLabel} · ${type.range}</p>`}
        ${total >= 10 && number ? `<small>이번 주 테스트 ${count(total)}회 중 ${count(number)}회가 이 코드예요.</small>` : ''}
      </article>
      <div class="report-actions stack">
        ${result ? `<button type="button" class="primary" data-crew-toggle aria-expanded="false" aria-controls="crew-create-form" disabled>${icon('users', 20)} 친구와 취향 비교하기</button>
          <form id="crew-create-form" class="stack panel" hidden>
            <label>단톡방에 표시할 이름<input name="nickname" maxlength="12" required placeholder="예: 우주냥"></label>
            <label>방 이름 (선택)<input name="title" maxlength="30" placeholder="이번 주 취향 모임"></label>
            <p class="tiny muted">링크를 가진 사람이 이름, 코드, 선택 기록을 볼 수 있어요. 보드는 21일 동안 열려요.</p>
            <button class="primary">우리 방 초대 링크 만들기</button>
          </form>
          <div class="grid2">
            <button type="button" class="secondary" data-cert-save>${icon('download', 17)} 카드 저장</button>
            <button type="button" class="secondary" data-cert-share disabled>${icon('share', 17)} 12개 선택 공유</button>
          </div>
          <p class="tiny muted center" data-link-note>저장 카드의 QR은 코드 소개만 열어요. 공유 링크에는 12개 선택이 포함돼요.</p>` : link(games[0], '내 취향도 확인하기')}
        <a class="play-next" href="/arcade/sniper">${sprite('sniper', 54)}<span><small>다음 게임 · 1인 · 45초 · 무료</small><b>드문 답 찾기</b>이제 AI가 가장 드물게 고른 답을 맞혀 볼까요?</span>${icon('right')}</a>
      </div>
      ${result ? `<section class="report-block">
        <h2>선택이 가장 많이 겹친 AI</h2>
        <p class="muted">고른 답을 각 AI가 얼마나 자주 추천했는지 세었어요.</p>
        <div class="affinity">${result.aiAffinity.map((m) => `<div>
          <div class="between"><b>${aiBadge(m.name, 20, m.name)}</b><span>${m.mentions}/${Math.round(m.trials)}회 · ${m.syncPct}%</span></div>
          <meter min="0" max="100" value="${m.syncPct}" aria-label="${h(m.name)} 일치율"></meter></div>`).join('')}</div>
        <details class="explanation"><summary>점수와 캐릭터는 어떻게 정하나요?</summary>
          <p>매번 더 자주 나온 답을 택하면 0%, 매번 덜 나온 답을 택하면 100%예요. 두 답의 언급률 차이가 클수록 점수에 더 크게 반영돼요.</p>
          <p>선택한 답의 평균 언급률은 ${result.avgRatePct}%, 표준편차는 ${(result.variance * 100).toFixed(1)}%p예요. ${alias[1] > 0 ? 'AI와 가장 다르게 고른 분야는 ' + topics[alias[0]] + '예요.' : '모든 분야에서 대세를 골랐어요.'} 이 수치와 AI별 언급 분포를 함께 봤어요.</p>
          <p>재미로 보는 점수예요. 실제 성격이나 사람들 사이의 희귀도를 재는 검사는 아니에요.</p>
        </details>
        <details class="explanation"><summary>검사 기록지 · ${result.totalRounds}개 선택 비교</summary>
          ${result.report.map(comparison).join('')}</details>
      </section>` : ''}
      <section class="report-block"><h2>${result ? '고른 답으로 짜 본 주말' : '이 코드에 어울리는 주말'}</h2>
        <p class="muted" data-weekend-source>${week} 측정 주 · ${rx.some((o) => o.fromChoice)
          ? '고른 답과 같은 질문에서 새 후보를 찾았어요. '
          : rx.some((o) => o.anchor) ? '같은 캐릭터가 나오는 선택을 바탕으로 골랐어요. ' : ''}저장한 후보는 내 기록에서 다시 볼 수 있어요.</p>
        <div class="rx-grid">${rx.map((o) => rxCard(o, reaction, week)).join('')}</div></section>
      <section class="report-block">
        ${related.length ? `<h2>어떤 코드와 답이 겹칠까?</h2>
          <p class="muted">${result ? '이 결과의 12개 답' : '이 코드가 나오는 답 조합'}과 다른 코드의 답 조합을 비교했어요.</p>
          <div class="grid2">${related.map(({ type: other, matches }, i) =>
            `<a href="/type/${other.slug}" class="panel duo"><small>${i ? '가장 적게 겹쳐요' : '가장 많이 겹쳐요'}</small>
              ${portrait(other.code, 65)}<strong>${h(other.name)}</strong>
              <b class="mono">평균 ${matches.toFixed(1)} / 12</b></a>`).join('')}</div>
          <details class="explanation"><summary>어떻게 비교했나요?</summary>
            <p>이번 주 12문항에서 가능한 4,096가지 조합을 코드별로 나눴어요. ${result ? '이 결과와 다른 코드의 모든 조합을' : '두 코드의 가능한 모든 조합을'} 대조해 같은 답의 개수를 평균 냈어요. 실제 참여자 통계나 친구와의 궁합 점수와는 달라요.</p>
            <p>주말 후보는 ${result ? '고른 답' : '이 코드'}의 분야별 평균 언급률과 가까운 답부터 찾았어요. ${result ? '같은 질문에 맞는 새 후보가 부족하면 이 코드의 대표 후보로 채워요.' : '보기와 같은 질문의 다른 답을 우선해요.'}</p>
          </details>` : ''}
        <div class="grid2"><a class="secondary" href="/quiz">다시 테스트하기</a><a class="secondary" href="/types">캐릭터 도감</a></div></section>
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
  const names = { alert: '20회 이상', shelter: '추천 1~4회', diff: '겹친 답 빼기', deep: '한 번만 등장', obsess: '한 AI만 반복 추천', mainstream: 'AI 5곳 이상 추천' }
  const options = (rows, current, label) => `<option value="all">${label}</option>` +
    rows.map(([k, v]) => `<option value="${h(k)}" ${k === current ? 'selected' : ''}>${h(v)}</option>`).join('')
  return {
    path: '/explore', arcade: true, script: 'quiz', private: params.size > 0,
    gameCover: gameCover(games[23], '주말에 어디 갈까?'),
    title: '주말 약속 찾기 · ' + data.week + ' 측정 주',
    desc: '같은 질문에서 20번 이상 나온 대세와 1~4번 나온 덜 알려진 답을 비교하고, 마음에 드는 장소와 작품을 약속으로 제안해요.',
    body: `<div class="arcade-wrap sub-page" id="explore-page" data-week="${data.week}">
      <div class="between"><div><h1>주말에 뭐 할까요?</h1>
        <p class="muted">갈 곳이나 볼 작품을 찾아 저장하거나 친구와 투표해 보세요.</p></div>
        <div class="row">${guideButton(games[23])}<a href="/new" class="primary">약속 만들기 ${icon('arrow', 18)}</a>
        <a href="/weekend" class="secondary">두 주로 나누기</a></div></div>
      <div class="candidate-tools">
        <details id="shortlist" class="explanation">
          <summary>${icon('bookmark', 17)} 저장한 후보 <b data-pick-count>0</b></summary>
          <div id="shortlist-items"></div>
        </details>
        <div class="game-search">
          ${icon('search', 17)}
          <input type="search" id="find-candidate" class="du-input" autocomplete="off" maxlength="60" placeholder="이름·초성 찾기"
            aria-label="전체 후보에서 이름이나 초성 찾기" aria-controls="found-candidates" aria-describedby="found-count">
        </div>
      </div>
      <p id="found-count" class="muted tiny" role="status"></p>
      <div id="found-candidates" class="rx-grid" hidden></div>
      <div id="candidate-list">
      <nav class="zone-tabs" aria-label="통계 필터">${Object.entries(names).map(([k, v]) =>
        `<a href="${h(url({ tier: k }))}" ${data.tier === k ? 'aria-current="true"' : ''}>${v} ${data.counts[k]}</a>`).join('')}</nav>
      <form method="get" action="/explore" class="filter-form">
        <input type="hidden" name="tier" value="${data.tier}">
        <select name="topic" aria-label="주제">${options(Object.entries(topics), data.topic, '모든 주제')}</select>
        <select name="model" aria-label="AI">${options(data.models.map((m) => [m, m]), data.model, '모든 AI')}</select>
        <button class="secondary">필터 적용</button>
      </form>
      <p class="tiny muted">${data.week} 측정 주 · ${count(data.total)}건${data.total > 24 ? ' 중 ' + page + '/' + Math.ceil(data.total / 24) + '쪽' : ''} · ${data.tier === 'diff' ?
        '주말 나들이에서 핫플을, 한국 명작에서 천만 영화를, 협동 게임에서 PC방 인기작을 뺐어요.' :
        '숫자는 AI 답변에 등장한 횟수예요. 실제 혼잡도와는 달라요.'}</p>
      <div class="rx-grid">${items.map((o) => {
        const t = catalog[o.topic]
        const alternatives = t.byQuestion.get(o.q).filter((e) => e.id !== o.id)
          .map((e) => ({ ...e.signals.get(o.q), id: e.id, topic: o.topic, q: o.q, name: e.name, slug: e.slug }))
          .sort((a, b) => a.n - b.n)
        const other = o.n >= 20 ? alternatives.find((s) => s.n <= 4 && canPropose(s)) :
          o.n <= 4 && alternatives.at(-1)?.n >= 20 ? alternatives.at(-1) : null
        return rxCard(o, reactions, data.week, other)
      }).join('')}</div>
      ${items.length ? '' : '<p class="nothing">조건을 만족하는 후보가 없어요. <a href="/explore">전체로 돌아가기</a></p>'}
      <div class="row pager">
        ${page > 1 ? `<a class="secondary" href="${h(url({ page: page - 1 }))}">이전 24개</a>` : ''}
        ${page * 24 < data.total ? `<a class="secondary" href="${h(url({ page: page + 1 }))}">다음 24개</a>` : ''}
        <button class="secondary" data-list-share>${icon('share', 16)} 목록 공유</button>
      </div></div>
    </div>`,
  }
}

export function crewPage(catalog, code) {
  return {
    path: '/crew/' + code, private: true, arcade: true, script: 'quiz',
    title: '단톡방 취향 보드', desc: '친구와 답이 몇 개나 같을까요? 각자 고른 답을 비교하고 같이 할 일을 정해요.',
    body: `<div class="play-shell" id="crew-page" data-code="${code}" data-week="${catalog.movie.week}">
      <a href="/" class="back-lobby">${icon('back', 17)} 오락실</a>
      <div id="crew-body" class="stack"><p>취향 보드를 불러오는 중…</p></div></div>`,
  }
}
