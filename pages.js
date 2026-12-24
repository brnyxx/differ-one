import { feature, short, weekend } from './demo.js'
import { createHash } from 'node:crypto'
import { topics } from './topics.js'
import { rank, validatePick, topicView, measuredPair } from './match.js'
import { movieStudy, movieNight, pairStudy } from './findings.js'
import {
  TYPES,
  getType,
  catalogReport,
  buildWeeklyQuiz,
  publicQuiz,
  scoreBitmask,
  typePrescriptions,
  flagshipFor,
  exploreItems,
  crewReport,
} from './diagnosis.js'
import { countPairs, selectionFrom, planPath, strongestMiss } from './public/bill.js'
import { durations } from './public/appointment.js'
import { icon, logo, underline, spark, illustration, face, typeStamp } from './public/art.js'
import {
  escapeHtml as h,
  ext,
  sourceLine,
  source,
  entityUrl,
  actionLink,
  steps,
  secondaryHeader,
  topicCards,
  samplePanel,
  twoDatePanel,
  originalQuestion,
  reasonName,
  entitySource,
  joinForm,
  sizeForm,
} from './public/ui.js'

const brand = `<a href="/" class="brand" aria-label="이견일치 · 홍대병 정밀 진단 홈">${logo}이견일치</a>`
const homeDesc =
  'AI 6곳이 4주간 내놓은 실측 추천으로 대세(성수병)와 단독 비주류(홍대병)를 가르는 30초 정밀 진단과 단톡방 약속 서비스.'
export const assetVersion = '10'
function stateFor(id, value) {
  return `<script type="application/json" id="${id}">${JSON.stringify(value).replaceAll('<', '\\u003c')}</script>`
}
export function pageMeta(page) {
  const title = page.home
    ? page.title || '홍대병 정밀 진단 · 이견일치'
    : page.title + ' · 이견일치'
  const desc = page.desc || homeDesc
  const art = page.art || 'home'
  // Private pages get no public image. A shared plan can preview the two catalog titles.
  const fixed = page.video || page.private || page.status
  const hash = fixed
    ? ''
    : createHash('sha256')
        .update(page.path + '\n' + title)
        .digest('hex')
        .slice(0, 24)
  const share =
    page.planImage ||
    (fixed
      ? '/share/' + art + '.png' + (page.video ? '?v=' + assetVersion : '')
      : '/social/' + art + '/' + hash + '.png')
  return { title, desc, share, art, hash }
}
export function frame(page, origin) {
  const { title, desc, share } = pageMeta(page)
  const video = page.video
  const path = h(origin + page.path)
  return `<!DOCTYPE html>
<html lang="ko"><head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<title>${h(title)}</title><meta name="description" content="${h(desc)}">
<meta name="theme-color" content="#fffaf0">
${page.private ? '<meta name="robots" content="noindex,nofollow">' : `<link rel="canonical" href="${path}">`}
<meta property="og:locale" content="ko_KR"><meta property="og:site_name" content="이견일치">
${video ? `<meta property="og:type" content="video.other"><meta property="og:video" content="${h(origin)}/${video.file}.mp4?v=${assetVersion}"><meta property="og:video:type" content="video/mp4"><meta property="og:video:width" content="${video.width}"><meta property="og:video:height" content="${video.height}">` : '<meta property="og:type" content="website">'}<meta property="og:title" content="${h(title)}">
<meta property="og:description" content="${h(desc)}"><meta property="og:url" content="${path}">
<meta property="og:image" content="${h(origin + share)}"><meta property="og:image:width" content="${video?.width ?? 1200}"><meta property="og:image:height" content="${video?.height ?? 630}">
<meta property="og:image:alt" content="${h(title)}">
<meta name="twitter:card" content="summary_large_image"><meta name="twitter:title" content="${h(title)}">
<meta name="twitter:description" content="${h(desc)}"><meta name="twitter:image" content="${h(origin + share)}">
<link rel="icon" type="image/svg+xml" href="/icon.svg">
<link rel="preload" href="/differ-ui.woff2?v=7" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="/style.css?v=${assetVersion}">
<link rel="stylesheet" href="/weekend.css?v=${assetVersion}">
<link rel="stylesheet" href="/quiz.css?v=${assetVersion}">
<script type="module" src="/client.js?v=${assetVersion}"></script>
<script type="module" src="/quiz.js?v=${assetVersion}"></script>
</head><body>
<a class="skip" href="#main">본문으로</a>
<header class="site-header"><div class="shell">${brand}
<nav><a href="/quiz">30초 진단</a><a href="/types" class="hide-xs">12유형</a><a href="/explore" class="hide-xs">비주류 탐색</a><a href="/new">모임</a><a class="mine" href="/mine">${icon('users', 19)} 내 모임<span id="mine-count" hidden></span></a></nav>
</div></header>
${page.delayed ? `<aside class="delayed" role="status">최신 자료를 확인하지 못해 ${h(page.week)} 측정 주의 저장된 자료를 사용해요. 진행 중인 모임은 시작할 때의 자료를 유지해요.</aside>` : ''}
<main id="main" class="${page.home ? 'home' : 'inside'}">${page.body}</main>
<footer class="site-footer"><div class="shell"><div class="credit"><a href="${source()}" ${ext}>출처: GenRank.com ${icon('open', 13)}</a><span>${h(page.week || '')}${page.week ? ' 측정 주' : ''}</span></div>
<div><a href="/types">12가지 진단명</a><a href="/explore">비주류 탐색기</a><a href="/weekend">주말 상영표</a><a href="/discover">이번 주 발견</a><a href="/topics">주제 둘러보기</a><a href="/about">이용 방법</a></div></div></footer>
<dialog id="modal" aria-labelledby="dialog-title"></dialog>
<div id="connection-status" role="status" hidden></div>
<div id="toast" role="status" aria-live="polite"></div><div id="room-status" class="sr-only" role="status"></div>
</body></html>`
}
function home(catalog, stats = { total: 0, byType: {} }) {
  const report = catalogReport(catalog)
  const rounds = buildWeeklyQuiz(catalog)
  const previews = rounds.slice(0, 3)
  const sampleStages = [
    TYPES.find((x) => x.slug === 'seongsu-syndrome'),
    TYPES.find((x) => x.slug === 'anti-hotplace'),
    TYPES.find((x) => x.slug === 'global-hongdae'),
  ].filter(Boolean)
  const maxObs = Math.max(1, report.models[0]?.obsessCount || 1)
  const maxSolo = Math.max(1, report.models[0]?.soloCount || 1)
  return {
    home: true,
    path: '/',
    title: `홍대병 정밀 진단 — 대세 ${report.mainstreamPct}% 밖 ${report.soloPct}% 구석 취향 검진 · ${report.week} 측정 주`,
    desc: `${report.week} 측정 주 AI ${report.totalModels}곳의 ${report.totalSignals}개 실측 추천 중 대세 합의는 ${report.mainstreamPct}%, 단독 비주류는 ${report.soloPct}%입니다. 30초 10문항 검진으로 나의 홍대병 농도와 12가지 진단명을 확인하세요.`,
    body: `<div class="diag-shell">
      <div id="resume" hidden></div>
      <section class="diag-hero">
        <div class="diag-pills">
          <span class="diag-pill accent">${h(report.week)} 측정 주 · AI ${report.totalModels}곳</span>
          <span class="diag-pill">누적 ${stats.total || 0}명 검진</span>
        </div>
        <h1><span class="hl">홍대병${underline}</span><br>정밀 진단</h1>
        <p class="diag-subtitle">당신은 정상인가, 성수병인가, 진성 홍대병 말기인가?<br>AI ${report.totalModels}곳의 실측 추천 ${report.totalSignals.toLocaleString('ko-KR')}건으로 판별해요.</p>
        <div class="split-meter">
          <div class="split-meter-labels">
            <span class="main">대세 · 성수병 구역 ${report.mainstreamPct}%</span>
            <span class="niche">단독 비주류 · 홍대병 ${report.soloPct}%</span>
          </div>
          <meter class="diag-meter" min="0" max="100" value="${Math.round(Number(report.soloPct))}" aria-label="단독 비주류 비율 ${report.soloPct}%"></meter>
          <div class="diag-meter-note">
            <span>단독 집착 ${report.obsessCount}건 · 심해(1/24) ${report.deepCount}건</span>
            <a href="${source()}" ${ext}>출처: GenRank.com ${icon('open', 11)}</a>
          </div>
        </div>
        <a class="diag-cta orange" href="/quiz">30초 정밀 진단 시작 ${icon('arrow', 20)}</a>
        <div class="diag-subnav">
          <a href="/types">12가지 진단명 도감</a>
          <a href="/explore">비주류 탐색기</a>
          <a href="/weekend">주말 상영표</a>
        </div>
      </section>

      <section class="diag-section" aria-labelledby="vs-preview-title">
        <div class="diag-section-head">
          <h2 id="vs-preview-title">이번 주 실제 출제 미리보기</h2>
          <p>매주 새 측정 주가 열리면 문제지와 선택지도 GenRank 데이터로 자동 교체돼요.</p>
        </div>
        <div class="vs-preview-list">
          ${previews
            .map((r) => {
              const a = r.options.find((o) => o.role === 'A') || r.options[0]
              const b = r.options.find((o) => o.role === 'B') || r.options[1] || r.options[0]
              return `<article class="vs-preview">
                <p class="vs-preview-q">Q${r.round}. ${h(r.prompt)}</p>
                <div class="vs-preview-pair">
                  <div class="vs-chip"><strong>${h(a.name)}</strong><small>${h(a.badge)}</small></div>
                  <span class="vs-badge">VS</span>
                  <div class="vs-chip niche"><strong>${h(b.name)}</strong><small>${h(b.badge)}</small></div>
                </div>
                <div class="vs-preview-src">
                  <span><a href="${source('q', a.q)}" ${ext}>${h(a.qLabel)} 원문 ${icon('open', 10)}</a> · <a href="${source('e', b.slug)}" ${ext}>${h(b.name)} ${icon('open', 10)}</a></span>
                  <span>${h(report.week)} 측정 주</span>
                </div>
              </article>`
            })
            .join('')}
        </div>
      </section>

      <section class="diag-section" aria-labelledby="ai-rank-title">
        <div class="diag-section-head">
          <h2 id="ai-rank-title">AI ${report.totalModels}대장 홍대병 순위표</h2>
          <p>한 모델만 3~4주 연속 집착한 후보와 단독 언급 수를 실측 비교했어요.</p>
        </div>
        <div class="ai-board">
          ${report.models
            .map(
              (m) => `<div class="ai-row">
              <div class="ai-row-top">
                <strong>${h(m.name)}</strong>
                <span>단독 집착 ${m.obsessCount}건 · 단독 ${m.soloCount}건</span>
              </div>
              <meter class="diag-meter ${m.obsessCount === 0 ? 'blue' : m.obsessCount >= maxObs * 0.5 ? '' : 'gold'}" min="0" max="${maxSolo}" value="${m.soloCount}" aria-label="${h(m.name)} 단독 언급 ${m.soloCount}건"></meter>
              <div class="ai-row-meta">
                ${m.sample ? `<span>대표 단독 픽: <a href="${source('e', m.sample.slug)}" ${ext}>${h(m.sample.name)} (${m.sample.n}/${m.sample.d}) ${icon('open', 10)}</a></span>` : '<span>이번 주 단독 픽 집계 중</span>'}
                <span>${h(report.week)} 측정 주</span>
              </div>
            </div>`
            )
            .join('')}
        </div>
      </section>

      <section class="diag-section" aria-labelledby="stage-title">
        <div class="diag-section-head">
          <h2 id="stage-title">12가지 진단명 미리보기</h2>
          <p>음성·성수병부터 초기·중기, 말기 홍대병까지 실측 수치로 판정해요.</p>
        </div>
        <div class="stage-cards">
          ${sampleStages
            .map(
              (t) => `<a class="stage-card" href="/type/${t.slug}">
              ${typeStamp(t.slug)}
              <div>
                <span class="stage-tag ${t.stage}">${h(t.stageLabel)} · ${h(t.range)}</span>
                <strong>${h(t.name)}</strong>
                <small>${h(t.headline)}</small>
              </div>
            </a>`
            )
            .join('')}
        </div>
        <div class="bridge-links">
          <a class="btn line" href="/types">12가지 진단명 전체 도감 ${icon('right', 16)}</a>
          <a class="btn soft" href="/explore">비주류 탐색기 ${icon('arrow', 16)}</a>
        </div>
      </section>

      <section class="bridge-box" aria-labelledby="bridge-title">
        <h2 id="bridge-title">진단이 끝났다면, 이제 약속까지.</h2>
        <p>성수병과 홍대병이 단톡방에서 충돌하면 한 번에 정하지 말고 두 주로 나눠서 합의할 수 있어요. 혼자 먼저 의견을 합쳐 보세요.</p>
        ${topicCards(topics)}
        <div class="bridge-links">
          <a class="btn solid" href="/new">${icon('plus', 18)} 모임 만들기</a>
          <a class="btn line" href="/join">${icon('join', 18)} 초대 코드 입력</a>
          <a class="btn soft" href="/weekend">주말 두 편 상영표</a>
          <a class="btn soft" href="/discover">이번 주 발견</a>
        </div>
      </section>
    </div>`,
  }
}

function weekendHome(catalog) {
  const t = catalog.movie
  const night = movieNight(t)
  const study = movieStudy(t)
  return {
    path: '/weekend',
    art: 'movie',
    title: night
      ? '주말 상영표 — 한 번엔 0편, 두 주엔 ' + countPairs(night.plans) + '쌍 · ' + t.week + ' 측정 주'
      : '주말 두 편 상영표 · ' + t.week + ' 측정 주',
    desc: night
      ? `친구나 가족과 볼 영화를 정할 때 세 조건이 한 번에 겹치지 않으면 두 주로 나눠요. ${t.week} 측정 주에 찾은 ${night.total}편과 상영표를 확인하세요.`
      : '친구나 가족과 영화 취향이 한 번에 겹치지 않을 때 두 주의 상영표로 나누어 합의하는 페이지입니다.',
    body: `
    <div class="shell">
      <div id="resume" hidden></div>
      <section id="programs" data-latest hidden></section>
      <button type="button" class="btn line" hidden aria-controls="movie-night" aria-expanded="false" id="new-example">새 상영표 짜기</button>
      ${
        night
          ? firstNight(t, night)
          : `<section class="hero">
        <div class="hero-copy">
          <h1>의견은 달라도,<br>결정은 <span>같이${underline}</span>.</h1>
          <p>주말에 어디 갈지, 오늘 뭘 볼지 고민될 때.<br>각자의 조건이 겹치는 후보를 찾아요.</p>
          <div class="hero-actions"><a class="btn solid large" href="/new">${icon('plus', 22)} 모임 만들기</a>
          <a class="btn line large" href="/join">${icon('join', 21)} 초대 코드 입력</a></div>
          <div class="hero-note">가입 없이 2~6명 <span></span><a href="/demo" class="watch-link">${icon('play', 17)} ${feature.duration}초 시연</a></div>
        </div>
        <div class="hero-art"><img src="/friends.webp" width="1536" height="1024" fetchpriority="high" alt="주황색, 노란색, 파란색 실뭉치 친구들이 서로의 실을 모아 매듭을 묶어요."></div>
      </section>`
      }
      <section class="examples" aria-labelledby="try-label">
        <div class="examples-heading"><h2 id="try-label">혼자 먼저 해보기${spark}</h2>
          <span>세 사람의 의견을 바꾸면 후보도 달라져요.</span></div>
        ${topicCards(topics)}
      </section>
      ${night ? storyProof(t, night, study) : ''}
      ${nightStory(catalog.outing)}
      ${routesFor(catalog)}
    </div>`,
  }
}

function quizPage(catalog) {
  const data = publicQuiz(catalog)
  return {
    path: '/quiz',
    title: `30초 홍대병 정밀 진단 검진지 · ${data.week} 측정 주`,
    desc: `${data.week} 측정 주 AI 실측 데이터로 자동 출제된 ${data.totalRounds}문항 VS 검진지입니다. 30초 만에 나의 홍대병 농도와 12가지 진단명을 확인해 보세요.`,
    art: 'home',
    body: `<div class="diag-shell">
      ${stateFor('quiz-data', data)}
      <div id="quiz-app">
        <div class="quiz-card">
          <h1>30초 홍대병 정밀 진단</h1>
          <p class="quiz-prompt">${data.totalRounds}문항을 1초 직감으로 고르면 ${h(data.week)} 측정 주 AI 실측 데이터로 농도를 계산해요.</p>
          <noscript>검진을 진행하려면 자바스크립트를 켜주세요.</noscript>
        </div>
      </div>
    </div>`,
  }
}

function typesPage(catalog, stats = { total: 0, byType: {} }) {
  const week = catalog.movie?.week || catalogReport(catalog).week
  const groups = [
    ['mainstream', '음성 · 성수병 구역 (0~37%)'],
    ['mid', '초기 · 중기 홍대병 (38~69%)'],
    ['terminal', '말기 · 중증 홍대병 (70~100%)'],
  ]
  return {
    path: '/types',
    title: `12가지 홍대병 진단명 전체 도감 · ${week} 측정 주`,
    desc: `성수병 1기부터 심해 1/24 유물 발굴단장까지 AI 6곳 실측 데이터로 판별하는 12가지 취향 진단명과 주간 처방전을 모아 보세요.`,
    art: 'home',
    body: `<div class="diag-wide">
      ${secondaryHeader(null, '12가지 진단명 도감', `${week} 측정 주 기준 · 지금까지 ${stats.total || 0}명이 검진을 마쳤어요.`, '/')}
      <div class="bridge-links"><a class="btn solid" href="/quiz">30초 정밀 진단 시작 ${icon('arrow', 16)}</a><a class="btn line" href="/explore">비주류 탐색기</a></div>
      ${groups
        .map(
          ([stage, heading]) => `<section class="types-group">
          <h2><span class="stage-tag ${stage}">${h(heading)}</span></h2>
          <div class="types-grid">
            ${TYPES.filter((t) => t.stage === stage)
              .map((t) => {
                const count = stats.byType?.[t.slug] || 0
                const pct = stats.total ? ((count / stats.total) * 100).toFixed(1) + '%' : t.range
                const flag = flagshipFor(catalog, t.slug)
                return `<a class="type-tile" href="/type/${t.slug}">
                  <div class="type-tile-head">
                    ${typeStamp(t.slug)}
                    <div><h3>${h(t.name)}</h3><small>${stats.total ? `누적 ${pct} (${count}명)` : `농도 ${t.range}`}</small></div>
                  </div>
                  <p>${h(t.headline)}</p>
                  ${flag ? `<small>이번 주 대표 픽: ${h(flag.name)}</small>` : ''}
                </a>`
              })
              .join('')}
          </div>
        </section>`
        )
        .join('')}
      <p class="hint center">출처: <a href="${source()}" ${ext}>GenRank.com ${icon('open', 12)}</a> · ${h(week)} 측정 주</p>
    </div>`,
  }
}

function rxCardsHtml(items, reactionsMap, week) {
  return `<div class="rx-list">
    ${items
      .map((item) => {
        const key = item.topic + ':' + item.slug
        const rc = reactionsMap[key] || { keep: 0, pass: 0 }
        return `<article class="rx-card">
          <div class="rx-head">
            <div><span class="rx-topic">${h(item.topicName)} · ${h(item.qLabel)}</span>
            <h3><a href="${entityUrl({ key: item.topic }, item)}?week=${h(week)}">${h(item.name)}</a></h3></div>
            <span class="rx-badge">${h(item.badge)}</span>
          </div>
          <div class="rx-links">
            <a href="${source('q', item.q)}" ${ext}>질문 원문 ${icon('open', 11)}</a>
            <a href="${source('e', item.slug)}" ${ext}>후보 원문 ${icon('open', 11)}</a>
            <span>${h(item.n)}/${h(item.d)}회 · ${h(week)} 측정 주</span>
          </div>
          <div class="rx-react">
            <button type="button" class="react-btn" data-react-btn data-topic="${h(item.topic)}" data-slug="${h(item.slug)}" data-vote="keep" aria-pressed="false">나만 알기 <b data-count="keep">${rc.keep}</b></button>
            <button type="button" class="react-btn" data-react-btn data-topic="${h(item.topic)}" data-slug="${h(item.slug)}" data-vote="pass" aria-pressed="false">이건 좀 <b data-count="pass">${rc.pass}</b></button>
          </div>
        </article>`
      })
      .join('')}
  </div>`
}

function typePage(catalog, slug, params, stats = { total: 0, byType: {} }, getReactions = () => ({})) {
  const type = getType(slug)
  if (!type) return errorPage()
  const week = catalog.movie?.week || catalogReport(catalog).week
  const hasPersonal = params.has('r') && /^\d{1,4}$/.test(params.get('r'))
  const candidate = hasPersonal ? scoreBitmask(catalog, Number(params.get('r'))) : null
  const personal = candidate?.type.slug === type.slug ? candidate : null
  const isPersonal = Boolean(personal)
  const score = personal ? personal.hongdaeScore : type.defaultScore
  const prescriptions = typePrescriptions(catalog, type.slug)
  const flagship = flagshipFor(catalog, type.slug)
  const ally = getType(type.ally)
  const rival = getType(type.rival)
  const typeCount = stats.byType?.[type.slug] || 0
  const shareText = stats.total
    ? `전체 검진자 ${stats.total}명 중 ${((typeCount / stats.total) * 100).toFixed(1)}%가 이 진단명을 받았어요.`
    : `기준 농도 구간 ${type.range}`
  const reactionsMap = getReactions(prescriptions.map((p) => ({ topic: p.topic, slug: p.slug })))
  const certData = {
    slug: type.slug,
    name: type.name,
    stage: type.stage,
    stageLabel: type.stageLabel,
    week,
    score,
    headline: type.headline,
    tags: type.tags,
    mask: personal?.mask ?? null,
    prescriptions: prescriptions.map((p) => ({
      topicName: p.topicName,
      name: p.name,
      badge: p.badge,
    })),
  }

  return {
    path: isPersonal ? `/type/${type.slug}?r=${personal.mask}&w=${week}` : `/type/${type.slug}`,
    private: isPersonal,
    art: type.art,
    title: `${type.name} — 홍대병 ${type.range} 진단서`,
    desc: `${type.headline} ${week} 측정 주 AI 실측 데이터 기반 맞춤 비주류 처방전 4종과 환상의 공범·상극 유형을 확인해 보세요.`,
    body: `<div class="diag-shell" id="diagnosis-page">
      ${stateFor('cert-data', certData)}
      <div id="crew-invite-slot"></div>
      <article class="cert-card">
        <div class="cert-top">
          <div>
            <span class="cert-kicker">AI 6대장 실측 취향 소견서</span>
            <span class="cert-week">${h(week)} 측정 주 · <a href="${source()}" ${ext}>출처: GenRank.com ${icon('open', 10)}</a></span>
          </div>
          <span class="cert-stamp-pill ${type.stage}">${h(type.stageLabel)}</span>
        </div>
        <div class="cert-identity">
          ${typeStamp(type.slug)}
          <h1>${h(type.name)}</h1>
          <p class="cert-headline">${h(type.headline)}</p>
          <div class="cert-tags">${type.tags.map((tg) => `<span>${h(tg)}</span>`).join('')}</div>
          ${
            flagship
              ? `<div class="cert-flagship">
                <div><span>이번 주 대표 처방 픽</span><br><strong>${h(flagship.name)}</strong> <small>(${h(flagship.badge)})</small></div>
                <a href="${source('e', flagship.slug)}" ${ext}>원문 ${icon('open', 11)}</a>
              </div>`
              : ''
          }
        </div>
        <div class="cert-gauge">
          <div class="cert-gauge-head">
            <span>홍대병 농도</span>
            <strong class="${type.stage}">${score}%</strong>
          </div>
          <meter class="diag-meter ${type.stage === 'mainstream' ? 'blue' : type.stage === 'mid' ? 'gold' : ''}" min="0" max="100" value="${score}" aria-label="홍대병 농도 ${score}%"></meter>
          <p class="cert-share-stat">${h(shareText)}</p>
        </div>
      </article>

      <section class="diag-block">
        <h2>정밀 소견</h2>
        <p class="block-sub">선택 패턴과 실측 언급 분포로 뽑은 특징이에요.</p>
        <ul class="findings-list">
          ${type.findings.map((f) => `<li>${h(f)}</li>`).join('')}
        </ul>
      </section>

      ${
        personal
          ? `<section class="diag-block">
              <h2>주치의 AI & 6대장 싱크로율</h2>
              <p class="block-sub">고른 ${personal.totalRounds}개 후보에서 각 AI가 실제로 언급한 횟수를 합산했어요. 주치의: <strong>${h(personal.doctorAi?.name || '')}</strong></p>
              <div class="ai-board">
                ${personal.aiAffinity
                  .map(
                    (m) => `<div class="ai-row">
                    <div class="ai-row-top"><strong>${h(m.name)}</strong><span>${m.mentions}회 언급 · 싱크로 ${m.syncPct}%</span></div>
                    <meter class="diag-meter ${m.name === personal.doctorAi?.name ? '' : 'blue'}" min="0" max="100" value="${m.syncPct}" aria-label="${h(m.name)} 싱크로율 ${m.syncPct}%"></meter>
                  </div>`
                  )
                  .join('')}
              </div>
            </section>
            <section class="diag-block">
              <h2>검사 기록지 (${personal.totalRounds}문항 실측 폭로)</h2>
              <p class="block-sub">방금 감으로 고른 선택지들의 실제 ${h(week)} 측정 주 AI 언급 수예요.</p>
              <div class="scorecard-list">
                ${personal.report
                  .map(
                    (row) => `<article class="scorecard-item ${row.isNiche ? 'niche' : ''}">
                    <div class="scorecard-top">
                      <strong>Q${row.round}. ${h(row.name)}</strong>
                      <span class="scorecard-badge">${h(row.badge)}</span>
                    </div>
                    <div class="scorecard-meta">
                      <span>${row.n}/${row.d}회 (반대편: ${h(row.otherName)} ${row.otherN}/${row.otherD})</span>
                      <a href="${source('q', row.q)}" ${ext}>질문 원문 ${icon('open', 10)}</a>
                      <a href="${source('e', row.slug)}" ${ext}>후보 원문 ${icon('open', 10)}</a>
                    </div>
                  </article>`
                  )
                  .join('')}
              </div>
            </section>`
          : ''
      }

      <section class="diag-block">
        <h2>이번 주 맞춤 처방전 4종</h2>
        <p class="block-sub">${h(week)} 측정 주 API 데이터에서 이 진단명에 딱 맞게 실시간 추출했어요.</p>
        ${rxCardsHtml(prescriptions, reactionsMap, week)}
      </section>

      <section class="diag-block">
        <h2>궁합 소견</h2>
        <div class="match-grid">
          ${
            ally
              ? `<a class="match-card ally" href="/type/${ally.slug}">
                <span class="match-label">함께 입원할 공범</span>
                ${typeStamp(ally.slug)}
                <strong>${h(ally.name)}</strong>
              </a>`
              : ''
          }
          ${
            rival
              ? `<a class="match-card rival" href="/type/${rival.slug}">
                <span class="match-label">격리 필요 상극</span>
                ${typeStamp(rival.slug)}
                <strong>${h(rival.name)}</strong>
              </a>`
              : ''
          }
        </div>
      </section>

      <div class="cert-actions">
        <button type="button" class="btn solid" data-cert-save>${icon('download', 18)} 진단서 이미지 저장 (PNG)</button>
        <button type="button" class="btn line" data-cert-share>${icon('share', 18)} 진단 링크 복사해서 친구 놀리기</button>
        <button type="button" class="diag-cta orange" data-crew-toggle>${icon('users', 20)} 단톡방 집단 검진 열기</button>
        <form id="crew-create-form" class="crew-inline-form" hidden>
          <label>단톡방에 표시할 내 닉네임
            <input name="nickname" maxlength="12" placeholder="예: 철수" required>
          </label>
          <label>단톡방 이름 (선택)
            <input name="title" maxlength="30" placeholder="예: 토요일 주말팟">
          </label>
          <button type="submit" class="btn solid">집단 검진 보드 만들기</button>
        </form>
        <div class="bridge-links">
          <a class="btn soft" href="/quiz">다시 진단하기</a>
          <a class="btn soft" href="/types">12가지 진단명 도감</a>
        </div>
      </div>
    </div>`,
  }
}

function explorePage(catalog, params, getReactions = () => ({})) {
  const tier = params.get('tier') || 'obsess'
  const topic = params.get('topic') || 'all'
  const model = params.get('model') || 'all'
  const data = exploreItems(catalog, { tier, topic, model, limit: 36 })
  const reactionsMap = getReactions(data.items.map((x) => ({ topic: x.topic, slug: x.slug })))
  const tiers = [
    ['obsess', `단독 집착 (${data.counts.obsess})`],
    ['diff', `차집합 A−B (${data.counts.diff})`],
    ['deep', `심해 1/24 (${data.counts.deep})`],
    ['mainstream', `대세 성수병 (${data.counts.mainstream})`],
  ]
  const filtered = params.has('tier') || params.has('topic') || params.has('model')
  return {
    path: '/explore',
    private: filtered,
    art: topic === 'all' ? 'home' : topic,
    title: `비주류 탐색기 — 단독 집착 ${data.counts.obsess}건 · 심해 ${data.counts.deep}건 · ${data.week} 측정 주`,
    desc: `${data.week} 측정 주 GenRank 실측 추천에서 단독 AI 집착, 차집합(A−B), 심해 1/24 후보를 직접 필터링하고 나만 알기에 투표해 보세요.`,
    body: `<div class="diag-wide" id="explore-page" data-week="${h(data.week)}">
      ${secondaryHeader(null, '비주류 탐색기', `${data.week} 측정 주 · 대세 밖 구석 추천을 깊이·주제·AI별로 직접 파보세요.`, '/')}
      <div class="explore-tabs" role="tablist" aria-label="비주류 깊이">
        ${tiers
          .map(
            ([k, label]) => `<a class="tab-pill ${data.tier === k ? 'active' : ''}" href="/explore?tier=${k}&amp;topic=${encodeURIComponent(data.topic)}&amp;model=${encodeURIComponent(data.model)}">${h(label)}</a>`
          )
          .join('')}
      </div>
      <form class="explore-filters" id="explore-filter-form" method="get" action="/explore">
        <input type="hidden" name="tier" value="${h(data.tier)}">
        <select name="topic" aria-label="주제 필터">
          <option value="all"${data.topic === 'all' ? ' selected' : ''}>모든 주제</option>
          ${Object.entries(topics)
            .map(([k, t]) => `<option value="${k}"${data.topic === k ? ' selected' : ''}>${h(t.name)}</option>`)
            .join('')}
        </select>
        <select name="model" aria-label="AI 모델 필터">
          <option value="all"${data.model === 'all' ? ' selected' : ''}>모든 AI 모델</option>
          ${data.models
            .map((m) => `<option value="${h(m)}"${data.model === m ? ' selected' : ''}>${h(m)}</option>`)
            .join('')}
        </select>
        <button type="submit" class="btn soft">필터 적용</button>
      </form>
      <p class="hint">총 ${data.total}건 중 상위 ${data.items.length}건을 표시해요. · <a href="${source()}" ${ext}>출처: GenRank.com ${icon('open', 11)}</a></p>
      <div class="explore-grid">
        ${data.items
          .map((item) => {
            const key = item.topic + ':' + item.slug
            const rc = reactionsMap[key] || { keep: 0, pass: 0 }
            return `<article class="rx-card">
              <div class="rx-head">
                <div><span class="rx-topic">${h(item.topicName)} · ${h(item.qLabel)}</span>
                <h3><a href="${entityUrl({ key: item.topic }, item)}?week=${h(data.week)}">${h(item.name)}</a></h3></div>
                <span class="rx-badge">${h(item.badge)}</span>
              </div>
              <div class="rx-links">
                <a href="${source('q', item.q)}" ${ext}>질문 원문 ${icon('open', 11)}</a>
                <a href="${source('e', item.slug)}" ${ext}>후보 원문 ${icon('open', 11)}</a>
                <span>${item.n}/${item.d}회</span>
              </div>
              <div class="rx-react">
                <button type="button" class="react-btn" data-react-btn data-topic="${h(item.topic)}" data-slug="${h(item.slug)}" data-vote="keep" aria-pressed="false">나만 알기 <b data-count="keep">${rc.keep}</b></button>
                <button type="button" class="react-btn" data-react-btn data-topic="${h(item.topic)}" data-slug="${h(item.slug)}" data-vote="pass" aria-pressed="false">이건 좀 <b data-count="pass">${rc.pass}</b></button>
              </div>
            </article>`
          })
          .join('')}
      </div>
      ${data.items.length ? '' : '<p class="empty-state">이 조건에 맞는 항목이 없어요. 다른 AI나 깊이를 골라 주세요.</p>'}
    </div>`,
  }
}

function crewPage(catalog, code) {
  const week = catalog.movie?.week || catalogReport(catalog).week
  return {
    path: '/crew/' + code,
    private: true,
    art: 'room',
    title: '단톡방 홍대병 집단 검진',
    desc: '친구들의 진단 결과를 한곳에 모아 평균 홍대병 농도와 궁합을 확인하고, 이번 주 약속까지 바로 잡아요.',
    body: `<div class="diag-shell" id="crew-page" data-code="${h(code)}" data-week="${h(week)}">
      ${secondaryHeader(null, '단톡방 집단 검진', '링크를 공유해 친구들의 홍대병 농도와 궁합을 모아 보세요.', '/')}
      <div id="crew-body"><div class="loader" role="status">단톡방 보드를 불러오는 중…</div></div>
    </div>`,
  }
}
function nightStory(t) {
  if (
    !t?.questions.some((q) => q.slug === 'travel-attractions-best-general-3') ||
    !t.questions.some((q) => q.slug === 'cultural-best-general-8')
  )
    return ''
  const picks = samplePicks(t, new URLSearchParams({ case: 'night' }))
  const m = rank(t, picks)
  if (m.count || !m.changes.length) return ''
  const change = m.changes[0]
  const alt = change.alternatives[0]
  const from = t.questions.find((q) => q.slug === change.from)
  const to = t.questions.find((q) => q.slug === alt.q)
  return `<section class="night-story" aria-labelledby="story-title">
    <div class="voices">
      <div>${face(0)}<span>${originalQuestion(t, 'travel-attractions-best-general-3', '난 야경 보고 싶어!')}</span></div>
      <div><span>${originalQuestion(t, 'cultural-best-general-8', '박물관은 어때?')}</span>${face(2)}</div>
    </div>
    <div><h2 id="story-title">둘 다 원하는 곳이 없다면?</h2>
      <p>‘<a href="${source('q', from.slug)}" ${ext}>${h(from.label)}</a>’ 대신 ‘<a href="${source('q', to.slug)}" ${ext}>${h(to.label)}</a>’도 괜찮다면
      <b>두 사람의 조건이 겹치는 곳이 ${alt.total}곳</b> 생겨요.</p>
      <p>${alt.examples
        .map((name) => {
          const item = [...t.people.values()].find((v) => v.name === name && v.signals.has(alt.q))
          return item
            ? `<a href="${source('e', item.slug)}" ${ext}>${h(name)} ${icon('open', 12)}</a>`
            : h(name)
        })
        .join(
          ' · '
        )}${alt.total > alt.examples.length ? ' 외 ' + (alt.total - alt.examples.length) + '곳' : ''}</p>
      <a class="text-link" href="/try/outing?case=night">조건 바꾸기 전과 비교하기 ${icon('arrow', 18)}</a>
      ${sourceLine(t, 'q', to.slug)}
    </div>
  </section>`
}
function demonstration(video) {
  const family = video === weekend
  const portrait = video === short
  const { file, duration, width, height, transcript } = video
  const title = family
    ? '우리, 다음 주에도 같이 보자'
    : portrait
      ? '게임을 바꾸면 되지!'
      : '셋이서 2인용 게임을?'
  const version = portrait ? '세로 광고' : '시연 영상'
  const other = family
    ? ['/demo', `게임 시연 ${feature.duration}초 보기`]
    : portrait
      ? ['/demo', `본편 ${feature.duration}초 보기`]
      : ['/demo/short', `세로 ${short.duration}초 보기`]
  const poster = `/share/${file}.png?v=${assetVersion}`
  return {
    path: family ? '/demo/night' : portrait ? '/demo/short' : '/demo',
    title: title + ' · ' + version,
    video,
    art: file,
    desc: family
      ? `셋이서 함께 볼 영화가 한 편도 없을 때. 서로 다른 세 가지 취향을 두 토요일에 나눠 보고 62쌍 중 하나를 고르는 ${duration}초 시연입니다.`
      : `“그럼… 나 빠질게.” 첫 제안은 2인용 게임, 모인 친구는 셋. 모두 함께할 게임을 찾는 이견일치의 ${duration}초 ${version}입니다.`,
    body: `<div class="demo-wrap${portrait ? ' portrait' : ''}">
      <div class="demo-title"><h1>${title}</h1>
        <p>${duration}초 · 한국어 음성 및 자막</p>
        <a class="watch-link" href="${other[0]}">${icon('play', 16)} ${other[1]}</a>
      </div>
      <div class="demo-player">
        <video controls playsinline preload="metadata" poster="${poster}" width="${width}" height="${height}" aria-label="${family ? '가족 셋이 두 주에 볼 영화를 정하는' : '세 친구가 함께할 PC 게임을 정하는'} 이견일치 ${version}" aria-describedby="demo-description">
          <source src="/${file}.mp4?v=${assetVersion}" type="video/mp4">
          <source src="/${file}.webm?v=${assetVersion}" type="video/webm">
          <track kind="captions" label="한국어" srclang="ko" src="/${file}.ko.vtt?v=${assetVersion}">
          <a href="/${file}.mp4">${version} 열기</a>
        </video>
        <button type="button" class="play-cover" data-action="play-film" aria-label="${duration}초 ${version} 재생" hidden><span></span></button>
      </div>
      <div class="demo-meta"><a href="${source('q', family ? 'film-korean-best-general-6' : 'gaming-pc-best-general-2')}" ${ext}>출처: GenRank.com · 2026-12-20 측정 주 ${icon('open', 13)}</a>
        <span class="demo-downloads">MP4 내려받기
          ${
            family
              ? `<a href="/demo-night.mp4?v=${assetVersion}" download="이견일치-두토요일.mp4">영화 편 ${duration}초</a>`
              : `<a href="/demo.mp4?v=${assetVersion}" download="이견일치-시연.mp4">가로 ${feature.duration}초</a>
          <a href="/demo-short.mp4?v=${assetVersion}" download="이견일치-세로.mp4">세로 ${short.duration}초</a>`
          }
        </span>
      </div>
      <div class="actions"><a class="btn solid" href="${family ? '/try/movie?p=film-korean-best-general-6&amp;p=korean-films-all-time-ko&amp;p=korean-movies-internationally-acclaimed-ko&amp;keep=korean-films-all-time-ko&amp;reverse=1' : '/try/game'}">직접 해보기 ${icon('arrow', 17)}</a><a class="btn line" href="/new">모임 만들기</a></div>
      ${
        family
          ? `<p class="hint center film-note">영상의 62쌍은 2026-12-20 측정 주의 결과예요. 매주 달라질 수 있어요.</p>
      <p class="hint center film-note">기생충 · <a href="${source('q', 'film-korean-best-general-6')}" ${ext}>가족 질문 0회</a> · <a href="${source('q', 'korean-films-all-time-ko')}" ${ext}>명작 23/24회</a> · <a href="${source('q', 'korean-movies-internationally-acclaimed-ko')}" ${ext}>해외 인정 24/24회</a> · <a href="${source('e', '기생충')}" ${ext}>후보 원문 ${icon('open', 12)}</a></p>`
          : `<p class="hint center film-note">촬영 후 플레이 인원을 확인한 게임이 늘었어요. 지금 찾으면 후보 수가 달라질 수 있어요.</p><p class="hint center film-note"><a href="/demo/night">가족과 두 주에 볼 영화 고르기 · ${weekend.duration}초 시연 ${icon('play', 14)}</a></p>`
      }
      <details class="extra" id="script"><summary>영상 대본과 장면 설명 ${icon('down', 17)}</summary>
        <p id="demo-description">${family ? '가족 셋이 이번 주와 다음 주에 볼 영화를 정합니다.' : '세 친구가 함께할 게임을 정합니다.'} 각 장면의 시간을 누르면 그 부분부터 재생돼요.</p>
        ${transcript}
        <p>실제 서비스에서 서로 다른 브라우저로 참여한 화면에 대화와 그림, 터치 표시를 더했습니다. 촬영용 모임은 종료됐어요. 측정 주에 따라 실제 결과는 달라질 수 있어요.</p>
        <p><a href="/${file}.ko.vtt?v=${assetVersion}" download="이견일치-${family ? '두토요일' : portrait ? '세로' : '본편'}.ko.vtt">한국어 자막 내려받기</a> · <a href="/about#credits">제작 도구와 데이터</a></p>
      </details>
    </div>`,
  }
}

function about() {
  return {
    path: '/about',
    title: '의견을 모으는 방법',
    desc: '초대부터 전원 동의까지. GenRank의 4주 답변에서 공통 후보를 찾는 원리와 모임 정보 보관 기간을 알려드립니다.',
    body: `
  <div class="narrow guide">${secondaryHeader(null, '의견을 모으는 방법', '“아무거나”라고 말하기 전에, 딱 한 가지씩만 정해 봐요.')}
    <section><ol class="instructions">
    <li>${face(0)}<div><h2>각자 제안하거나 이유만 골라요.</h2><p>“난 수족관!”이라고 했다면, 가고 싶은 이유가 실내라서인지, 아이와 함께라서인지 골라요. 떠오르는 장소가 없어도 괜찮아요.</p></div></li>
    <li>${face(1)}<div><h2>서로 다른 질문에 함께 나온 후보를 찾아요.</h2><p>실내 명소, 아이와 배울 거리, 전시를 묻는 세 질문의 답변에서 같은 장소가 나왔다면 모두에게 보여줘요. 아무도 처음에 말하지 않은 장소도요.</p></div></li>
    <li>${face(2)}<div><h2>한 사람도 빠짐없이 동의하면 결정!</h2><p>어려운 후보는 뺄 수 있어요. 근거가 부족한 이유가 있다면 짚어드려요. 그 이유를 바꿀지는 직접 정해요.</p></div></li></ol>
    <div class="actions"><a href="/new" class="btn solid">모임 만들기 ${icon('arrow')}</a><a href="/demo/night" class="btn line">${icon('play', 17)} ${weekend.duration}초 시연 보기</a></div></section>
    <section id="method"><h2>누구의 이유도 빠지지 않도록</h2>
    <p>GenRank.com은 여러 AI 서비스에 같은 질문을 매주 묻습니다. 이견일치는 API에서 한국어 전국 측정이 끝난 최신 주를 확인하고, 그 주에 참여한 AI의 최근 4주 답변을 모아요. 제안 이름을 검색하면 그 후보가 실제로 언급된 질문만 이유로 연결해요.</p>
    <p>같은 질문은 한 번만 세요. 세 사람이 영화를 볼 때 두 사람이 같은 취향이어도 나머지 한 사람의 이유는 그대로 남아요. 각 질문의 언급 비율을 낮은 순서부터 비교해요. 가령 두 이유에서 각각 90%와 10%인 후보보다 40%와 40%인 후보가 앞서요. 동률이면 모든 질문에서 이 후보를 언급한 AI의 수, 다음은 이름순이에요.</p>
    <h3>한 번에 겹치지 않으면 두 번으로 나눠요.</h3>
    <p>원래 조건을 그대로 두고 두 후보를 묶어요. 어느 한쪽에도 나오지 않은 조건이 있으면 그 조합은 보여주지 않아요. 두 번 다 나오는 조건이 많은 조합부터 고르고, 같다면 가장 낮은 언급 비율부터 비교해요. 각자 뺀 후보와 게임 인원 제한은 두 번 모두 지켜요.</p>
    <p>‘두 번 다 지킬 조건’을 바꿔 보면 이번에 빠진 이유가 다음번에 어떻게 들어가는지 알 수 있어요. 모임에서 두 후보와 순서까지 모두 동의하면 두 약속이 함께 확정돼요. 관람 등급이나 접근성처럼 꼭 지켜야 하는 조건은 직접 확인해 주세요.</p>
    <a class="text-link" href="/discover">이번 주 조건별 결과와 계산 근거 보기 ${icon('right', 16)}</a>
    <p>모든 이유에서 언급된 후보가 없으면 빠진 이유가 가장 적은 후보를 보여줘요. 한 사람의 이유를 바꿔도 괜찮다면, 다른 사람의 의견을 그대로 두고 공통 후보가 생기는 질문을 찾아요. 처음 제안한 이름이 있으면 그 이름이 나온 질문만 남겨요. 두 질문에서 겹치는 후보의 언급 비율이 비슷할수록 먼저 제시해요. 적용은 본인이 결정합니다.</p><p>언급은 추천의 단서예요. 상영 여부, 영업시간, 요금, 접근성은 방문 전에 확인해 주세요. AI 답변에 섞인 일부 플랫폼과 결제 수단은 제외합니다.</p>
    <a class="text-link" href="/try/outing?case=night">야경과 박물관, 두 의견을 맞춰 보기 ${icon('right', 16)}</a>
    <p>PC 게임은 별도 확인한 함께 플레이할 수 있는 최대 인원을 적용해요. 각 게임에 표시한 모드와 서버를 기준으로 해요. 다른 모드의 한도는 다를 수 있어요. 인원 정보가 없는 게임은 공통 후보에서 보류해요.</p>
    <a class="text-link" href="https://www.genrank.com/methodology?hl=ko" ${ext}>GenRank.com 측정 방법 ${icon('open', 15)}</a></section>
    <section id="privacy"><h2>누가 무엇을 볼 수 있나요?</h2>
    <p>회원 가입과 실명 입력은 없어요. 초대 링크를 아는 사람은 모임 이름과 주제, 인원, 참여 현황을 보고 빈자리에 참여할 수 있어요. 링크는 함께 정할 사람에게만 보내세요. 모두 모이면 참여자에게 이유 목록과 후보별 동의 수를 보여 줘요. 소수의 모임에서는 선택을 추측할 수 있어요.</p>
    <p>모임 이름은 선택 사항이에요. 연락처나 민감한 정보는 적지 마세요. 모임 안에서는 참여자만 정한 약속 시간을 볼 수 있어요.</p>
    <p>브라우저에 모임 코드와 참여 권한을 저장해요. 시크릿 모드 종료, 저장소 삭제, 다른 브라우저로 이동 시 기존 권한을 되찾을 수 없어요. 한자리에 있다면 ‘한 기기로 돌아가며 고르기’를 사용해 보세요. 이때는 별도의 모임을 만들지 않아요. 함께 고른 의견은 주소에, 결정과 약속 시간은 이 탭의 방문 기록에 남습니다.</p>
    <p>두 번의 약속을 저장하면 당시 두 후보와 조건, 인원, 측정 주, 합의 여부, 약속 시간과 완료 여부가 이 브라우저에 남아요. 약속 시간을 바꾸면 다시 저장해 주세요. 모임 만료와 별개로 유지되고 <a href="/mine">내 모임</a>에서 삭제할 수 있어요. 공유 링크를 받으면 두 후보의 순서, 인원, 조건, 측정 주, 결정과 완료 상태를 볼 수 있어요. ‘시간 포함 공유’를 누르면 정해 둔 약속 시간도 볼 수 있어요. 링크는 모임이 끝나도 열릴 수 있으니 함께할 사람에게만 보내세요.</p>
    <p>모임은 기본 7일간 유지돼요. 두 약속을 확정한 새 모임은 합의한 날부터 21일간 유지돼요. 둘째 약속이 더 늦으면 끝난 다음 날까지 연장해요. 연장된 날짜를 당기거나 지워도 최소 하루 동안은 확인할 수 있어요. 모임 이름, 의견, 제외, 동의, 약속 시간과 참여 권한은 서버에서 만료 후 한 시간 안에 정리해요. 만든 사람은 언제든 모임을 삭제할 수 있어요. 개인 의견과 검색어를 GenRank에 보내지 않아요. 공개 예시 링크에 담은 의견은 링크를 가진 사람이 볼 수 있어요.</p></section>
    <section id="credits"><h2>만든 도구와 데이터</h2>
    <p>출처: <a href="https://www.genrank.com/data/api" ${ext}>GenRank.com</a>. 이견일치의 질문별 교차 결과는 이 서비스가 계산합니다. 게임 인원 정보는 각 후보에 연결한 제작사와 스토어 안내를 참고했어요.</p>
    <p>ChatGPT와 Codex로 기획을 다듬고 화면, 데이터 처리, 서버, 테스트와 문서를 개발했습니다. OpenAI 이미지 생성 도구로 실뭉치 일러스트를 만들었습니다. Claude Code의 Claude Opus 5.6으로 이전 리뷰와 개선된 코드, 화면을 독립 검토했습니다.</p>
    <p><a href="/demo/night#script">가족 영화 편</a>과 <a href="/demo#script">친구들과 게임 편</a>은 실제 앱으로 촬영했습니다. ChatGPT와 Codex로 대본을 쓰고 캐릭터 애니메이션과 자막을 제작해 화면과 소리를 편집했습니다. ElevenLabs에서 영화 편의 한국어 음성(Eunji), 게임 편의 내레이션(Eunji)과 세 친구의 대사(주황 Yongkwang, 노랑 Yeonmi, 파랑 Jay), 두 영상의 음악과 효과음을 만들었습니다.</p>
    <p>화면 글꼴은 <a href="/pretendard-license.txt">Pretendard의 글자를 추려 만든 Differ UI</a>입니다.</p></section>
  </div>`,
  }
}
const categories = {
  places: '국내 명소',
  'places-travel-attractions': '관광지',
  'places-cultural': '문화 공간',
  'events-cultural': '문화 행사',
  'places-sports': '스포츠 명소',
  'content-film': '영화 전반',
  'content-film-korean': '한국 영화',
  'content-film-animated': '애니메이션 영화',
  'content-film-japanese': '일본 영화',
  'content-film-hollywood': '할리우드 영화',
  'content-gaming-pc': 'PC 게임',
  'content-gaming-indie': '인디 게임',
  'places-travel-countries': '해외여행 국가',
}
const categoryTitle = (slug) => (Object.hasOwn(categories, slug) ? categories[slug] : slug)
function categoryLink(slug, suffix = '') {
  return `<a class="text-link" href="/c/${encodeURIComponent(slug)}${suffix}">${h(categoryTitle(slug))} ${icon('right', 14)}</a>`
}
function categoryPage(catalog, category, suffix = '') {
  const rows = Object.values(catalog).flatMap((t) =>
    t.questions.filter((q) => q.category === category).map((q) => ({ t, q }))
  )
  if (!rows.length) return errorPage()
  const t = rows[0].t
  const name = categoryTitle(category)
  const title = name + ' 질문으로 함께 정하기'
  const desc = `${name} 질문 ${rows.length}개에 나온 후보를 살펴보세요. ${rows
    .slice(0, 3)
    .map(({ q }) => q.label)
    .join(' · ')} 조건을 다른 사람의 의견과 합칠 수 있어요.`
  return {
    path: '/c/' + encodeURIComponent(category),
    title,
    desc,
    art: t.key,
    body: `<div class="narrow">${secondaryHeader(t, title, desc, '/topic/' + t.key + suffix)}${sourceLine(t, 'c', category)}
    <div class="list">${rows
      .map(
        ({
          t,
          q,
        }) => `<article><a href="/q/${q.slug}${suffix}"><small>${h(q.label)}</small><b>${h(q.text)} ${icon('right', 16)}</b></a>
    ${sourceLine(t, 'q', q.slug)}</article>`
      )
      .join('')}</div></div>`,
  }
}
function topicPage(t, suffix = '') {
  const qs = t.questions
  return {
    path: '/topic/' + t.key,
    art: t.key,
    title: t.title,
    desc: `${t.name} 고민을 풀어 줄 ${qs.length}가지 질문. ${qs
      .slice(0, 3)
      .map((q) => q.label)
      .join(', ')} 등 원하는 이유를 골라 공통 ${t.unit} 후보를 찾아보세요.`,
    body: `<div class="narrow">${secondaryHeader(t, t.title, `조건을 고르면 실제로 어떤 질문에 연결되는지 볼 수 있어요.`, '/topics')}
    <div class="actions"><a href="/new/${t.key}" class="btn solid">${icon('plus', 18)} 모임 만들기</a><a class="btn line" href="/try/${t.key}">혼자 먼저 해보기</a></div>
    <nav aria-label="세부 카테고리" class="category-list">${[...new Set(qs.map((q) => q.category).filter(Boolean))].map((c) => `<div>${categoryLink(c, suffix)}${sourceLine(t, 'c', c)}</div>`).join('')}</nav>
    <div class="list">${qs
      .map(
        (
          q
        ) => `<article><a href="/q/${q.slug}${suffix}"><small>${h(q.label)}</small><b>${h(q.text)} ${icon('right', 16)}</b></a>
    ${sourceLine(t, 'q', q.slug)}</article>`
      )
      .join(
        ''
      )}</div>${qs.length ? '' : '<p class="empty-state">이번 주에 확인한 질문이 없어요. 다른 주제를 골라 주세요.</p>'}</div>`,
  }
}
function questionPage(t, q, suffix = '') {
  const examples = [...t.people.values()]
    .filter((e) => e.signals.has(q.slug))
    .sort((a, b) => b.signals.get(q.slug).n - a.signals.get(q.slug).n)
  return {
    path: '/q/' + q.slug,
    art: t.key,
    title: q.text,
    desc: `${q.label} 조건으로 ${examples
      .slice(0, 3)
      .map((e) => e.name)
      .join(', ')} 등이 나온 이유를 보고 다른 사람의 의견과 겹치는지 확인해 보세요.`,
    body: `<div class="narrow">
    ${secondaryHeader(t, q.text, '‘' + q.label + '’에 연결된 질문이에요.', '/topic/' + t.key + suffix)}
    ${q.category ? categoryLink(q.category, suffix) : ''}${sourceLine(t, 'q', q.slug)}<div class="actions"><a class="btn solid" href="/new/${t.key}?q=${q.slug}">이 이유로 모임 만들기 ${icon('arrow', 16)}</a>
    <a class="btn line" href="/try/${t.key}?q=${q.slug}">다른 의견과 합쳐 보기</a></div>
    <h2>이 질문에 나왔던 ${h(t.unit)}</h2><p class="hint">최근 4주 답변의 언급 횟수예요. 이름을 누르면 그 후보를 언급한 질문을 볼 수 있어요.</p>
    <div class="list">${
      examples.length
        ? examples
            .map((e, i) => {
              const s = e.signals.get(q.slug)
              return `${i === 10 ? '<details class="extra"><summary>나머지 ' + (examples.length - 10) + '개 보기 ' + icon('down', 16) + '</summary>' : ''}<article><a href="${entityUrl(t, e)}${suffix}"><b>${h(e.name)} ${icon('right', 15)}</b><small>${s.n} / ${s.d}회</small></a>${sourceLine(t, 'e', e.slug)}</article>`
            })
            .join('') + (examples.length > 10 ? '</details>' : '')
        : '<p class="empty-state">이번 주에는 이 조건에 맞는 후보가 없어요. 다른 질문도 확인해 보세요.</p>'
    }</div></div>`,
  }
}
function entityPage(t, e, suffix = '') {
  const reasons = t.questions.filter((q) => e.signals.has(q.slug))
  return {
    path: entityUrl(t, e),
    art: t.key,
    title: e.name + ' · ' + t.name + '에서 고른 이유',
    desc: `${e.name} 관련 ${t.name} 질문 ${reasons.length}개와 최근 4주간의 언급 근거예요. ${reasons
      .slice(0, 3)
      .map((q) => q.label)
      .join(', ')} 중 내 의견을 골라 보세요.`,
    body: `<div class="narrow">
    ${secondaryHeader(t, e.name, `${reasons.length}개 질문의 최근 4주 답변에서 언급됐어요.`, '/topic/' + t.key + suffix)}
    ${sourceLine(t, 'e', e.slug)}<div class="actions">${actionLink(t, e)}</div>
    <h2>어떤 점이 마음에 드나요?</h2><div class="list">${reasons
      .map((q) => {
        const s = e.signals.get(q.slug)
        return `<article><a href="/q/${q.slug}${suffix}"><b>${h(q.label)} ${icon('right', 16)}</b><small>${s.n} / ${s.d}회</small></a>
      ${sourceLine(t, 'q', q.slug)}
      <a class="text-link" href="/new/${t.key}?q=${q.slug}&amp;id=${h(e.id)}">이 제안으로 모임 만들기 ${icon('arrow', 14)}</a></article>`
      })
      .join('')}</div></div>`,
  }
}
export function samplePicks(t, params) {
  if (!params.has('p') && t.key === 'outing' && params.get('case') === 'night') {
    const examples = [
      ['travel-attractions-best-general-3', 'N서울타워'],
      ['cultural-best-general-8', '국립중앙박물관'],
    ]
    const picks = examples.map(([q, name]) => {
      const e = [...t.people.values()].find((v) => v.name === name && v.signals.has(q))
      return { q, id: e?.id || null, name: e?.name }
    })
    if (picks.every((p) => validatePick(t, p))) return picks
  }
  const shared = params.getAll('p')
  if (shared.length) {
    if (
      shared.length < 2 ||
      shared.length > 6 ||
      shared.some((v) => !v || v.endsWith('~') || v.split('~').length > 2)
    )
      return null
    const picks = shared.map((x) => {
      const [q, id] = x.split('~')
      return { q, id: id || null, name: t.people.get(id)?.name }
    })
    return picks.every((p) => validatePick(t, p)) ? picks : null
  }
  if (params.has('together')) return null
  const q = params.get('q')
  if (q && validatePick(t, { q })) return [{ q }, ...t.samples.filter((p) => p.q !== q).slice(0, 2)]
  return t.samples
}
export function example(t, params) {
  const picks = samplePicks(t, params)
  const local = params.get('together') === '1'
  if (!picks) {
    const title = '이 의견을 다시 열 수 없어요'
    const desc =
      '공유 주소가 잘렸거나 최근 측정에서 빠진 조건이나 후보가 있어요. 주소를 확인하거나 다시 골라 주세요.'
    return {
      path: '/try/' + t.key,
      title,
      desc,
      private: true,
      status: 400,
      body: `<div class="narrow">${secondaryHeader(t, title, desc)}
      <div class="actions"><a class="btn line" href="/try/${t.key}">예시 보기</a>
      <a class="btn solid" href="/new/${t.key}${local ? '?mode=together' : ''}">다시 고르기</a></div></div>`,
    }
  }
  const m = rank(t, picks)
  const linked = !params.has('p') && t.questions.find((q) => q.slug === params.get('q'))
  const night = !params.has('p') && t.key === 'outing' && params.get('case') === 'night'
  const data = {
    topic: topicView(
      t,
      picks.map((p) => p.id)
    ),
    picks,
    matches: m,
  }
  return {
    path: '/try/' + t.key + (night ? '?case=night' : linked ? '?q=' + linked.slug : ''),
    art: t.key,
    title: local
      ? t.name + ' 함께 고른 결과'
      : night
        ? '야경과 박물관, 두 의견 맞춰 보기'
        : linked
          ? t.name + ' · ‘' + linked.label + '’에 다른 의견 더하기'
          : t.name + ' 의견 합쳐 보기',
    desc:
      (linked && !night ? '‘' + linked.label + '’부터 시작해요. ' : '') +
      `${picks.map((p) => p.name || t.questions.find((q) => q.slug === p.q).label).join(', ')}. 서로 다른 제안에서 출발한 ${picks.length}명에게 맞는 ${t.unit} 후보를 찾아보세요.`,
    private: params.has('p'),
    body: `<div class="narrow sample" data-page="try" data-local="${local}">
      ${stateFor('sample-data', data)}
      <div id="sample">${samplePanel(t, picks, m, [], local, selectionFrom(params))}</div></div>`,
  }
}
export function pageFor(catalog, url, latest, verifyReceipt, extra = {}) {
  const { pathname: path, searchParams: params } = url
  const parts = path.split('/').slice(1)
  const [route, key, slug] = parts
  const t = Object.hasOwn(catalog, key) ? catalog[key] : null
  const suffix = params.get('week') === catalog.movie?.week ? '?week=' + catalog.movie.week : ''
  const stats = extra.diagnosisStats || { total: 0, byType: {} }
  const getReactions = extra.getReactions || (() => ({}))
  if (path === '/') return home(catalog, stats)
  if (path === '/weekend') return weekendHome(catalog)
  if (path === '/quiz') return quizPage(catalog)
  if (path === '/types') return typesPage(catalog, stats)
  if (route === 'type' && parts.length === 2) return typePage(catalog, key, params, stats, getReactions)
  if (path === '/explore') return explorePage(catalog, params, getReactions)
  if (route === 'crew' && parts.length === 2 && /^[23456789ABCDEFGHJKMNPQRSTUVWXYZ]{9}$/.test(key))
    return crewPage(catalog, key)
  if (path === '/discover') return discoveries(catalog)
  if (path === '/about') return about()
  if (path === '/demo') return demonstration(feature)
  if (path === '/demo/night') return demonstration(weekend)
  if (path === '/demo/short') return demonstration(short)
  if (path === '/new' || path === '/topics') {
    const creating = path === '/new'
    return {
      path,
      title: creating ? '모임 만들기' : '주제 둘러보기',
      desc: creating
        ? '나들이, 영화, PC 게임, 해외여행 중 모임 주제를 고르고 2~6명이 초대 링크나 휴대폰 한 대로 취향을 모아요.'
        : 'GenRank.com의 나들이, 영화, PC 게임, 해외여행 질문을 주제별로 살펴보고 최근 4주간 언급된 후보를 찾아보세요.',
      body: `<div class="narrow start">${creating ? steps(1) : ''}${secondaryHeader(null, creating ? '무엇을 정할까요?' : '주제 둘러보기', creating ? '모임에서 함께 결정할 주제를 하나 골라 주세요.' : '각 주제에 연결된 질문과 후보를 살펴보세요.')}${topicCards(topics, creating ? '/new/' : '/topic/')}</div>`,
    }
  }
  if (route === 'topic' && t && parts.length === 2) return topicPage(t, suffix)
  if (route === 'try' && t && parts.length === 2) return example(t, params)
  if (route === 'plan' && t && parts.length === 2) return sharedProgram(t, params, latest, verifyReceipt)
  if (route === 'c' && parts.length === 2) return categoryPage(catalog, decodeURIComponent(key), suffix)
  if (route === 'q' && parts.length === 2) {
    for (const topic of Object.values(catalog)) {
      const q = topic.questions.find((q) => q.slug === key)
      if (q) return questionPage(topic, q, suffix)
    }
  }
  if (route === 'e' && t && parts.length === 3) {
    const item = [...t.people.values()].find((v) => v.slug === decodeURIComponent(slug))
    if (item) return entityPage(t, item, suffix)
  }
  if (
    (route === 'new' && t && parts.length === 2) ||
    path === '/join' ||
    path === '/mine' ||
    (route === 'r' && parts.length === 2 && /^[23456789ABCDEFGHJKMNPQRSTUVWXYZ]{9}$/.test(key))
  ) {
    const name = {
      new: (t?.name || '') + ' 모임 인원 고르기',
      mine: '내 모임',
      join: '초대 코드로 참여하기',
      r: '우리 모임에 초대합니다',
    }[route]
    const desc = {
      new: (t?.title || '') + ' 2~6명이 초대 링크나 한 기기로 의견을 모아 보세요.',
      mine: '이 브라우저에서 참여한 모임을 이어서 확인하세요.',
      join: '친구에게 받은 아홉 자리 초대 코드를 입력하세요.',
      r: '원하는 걸 하나만 골라주세요. 모두의 의견이 모이면 함께 결정해요.',
    }[route]
    return {
      path,
      title: name,
      desc,
      art: route === 'r' ? 'room' : t?.key,
      private: route === 'mine' || route === 'r',
      body: `<div class="narrow" id="flow" data-page="${route}" data-topic="${t?.key || ''}">${route === 'join' ? joinForm() : route === 'new' ? sizeForm(t, [2, 3, 4, 5, 6].includes(+params.get('size')) ? +params.get('size') : 3) : secondaryHeader(t, name, desc) + '<div class="loader" role="status">불러오는 중…</div>'}
      ${route === 'new' && t ? stateFor('new-data', topicView(t, [params.get('id')])) : ''}
      <noscript>모임 참여를 위해 자바스크립트를 켜주세요.</noscript></div>`,
    }
  }
  return errorPage()
}
export const errorPage = (status = 404) => ({
  status,
  path: '/',
  private: true,
  title: '페이지를 열 수 없어요',
  body: `<div class="narrow">${secondaryHeader(null, status === 503 ? '데이터를 준비하고 있어요.' : '페이지를 찾을 수 없어요.', status === 503 ? '잠시 후 다시 열어 주세요.' : '주소를 확인해 주세요.')}<a href="/" class="btn solid">처음으로 ${icon('arrow')}</a></div>`,
})
export function sitemap(catalog, origin) {
  const paths = new Set([
    '/',
    '/weekend',
    '/quiz',
    '/types',
    '/explore',
    '/discover',
    '/demo',
    '/demo/night',
    '/demo/short',
    '/about',
    '/new',
    '/topics',
    '/join',
  ])
  for (const tp of TYPES) paths.add('/type/' + tp.slug)
  for (const t of Object.values(catalog)) {
    paths.add('/topic/' + t.key)
    paths.add('/try/' + t.key)
    paths.add('/new/' + t.key)
    if (
      t.key === 'outing' &&
      ['travel-attractions-best-general-3', 'cultural-best-general-8'].every((q) => t.byQuestion.has(q))
    )
      paths.add('/try/outing?case=night')
    for (const q of t.questions) {
      if (q.category) paths.add('/c/' + encodeURIComponent(q.category))
      paths.add('/q/' + q.slug)
      if (t.questions.length >= 2) paths.add('/try/' + t.key + '?q=' + q.slug)
    }
    for (const e of t.people.values()) paths.add(entityUrl(t, e))
  }
  return `<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${[...paths].map((p) => `<url><loc>${h(origin + p)}</loc></url>`).join('')}</urlset>`
}

function tryReasons(t, qs) {
  return '/try/' + t.key + '?' + qs.map((q) => 'p=' + encodeURIComponent(q)).join('&amp;')
}
function firstNight(t, night) {
  const { qs, plans, total, groups } = night
  const count = countPairs(plans)
  const first = groups[2].rows[0]
  const add = (key) => first.evidence.reduce((v, e) => v + e[key], 0)
  return `<section class="movie-night" id="movie-night" aria-labelledby="night-title">
    <div class="night-copy">
      <h1 id="night-title">한 번엔 0편,<br>두 주엔 <span>${count}쌍${underline}</span></h1>
      <p>토요일 저녁, ${night.family ? '가족' : '친구'} 셋이 볼 영화를 고를 때.<br><strong>두 주 상영표</strong>를 짜고 순서까지 투표해요.</p>
      <div class="night-fact">${entitySource(first)} · AI 답변에서 ${qs
        .slice(1)
        .map((q) => originalQuestion(t, q, h(reasonName(t, q))))
        .join(
          '·'
        )} ${add('n')}/${add('d')}회, ${originalQuestion(t, qs[0], h(reasonName(t, qs[0])))} 0회</div>
      <div class="night-sources">${sourceLine(t, 'q', qs[0])}</div>
      <div class="night-links"><a class="why-link" href="#evidence">둘씩은 ${total}편, 셋이선 0편인 이유 ${icon('down', 15)}</a><a class="vote-jump" href="#offer-order">순서 투표 ${icon('down', 15)}</a></div>
      <span id="available-count" role="status"></span>
      <img src="/friends.webp" width="1536" height="1024" fetchpriority="high" alt="세 실뭉치 친구가 하나로 모은 실을 함께 묶어요.">
    </div>
    <div class="bill-wrap">${twoDatePanel(t, qs, plans, true, 3, { family: night.family })}
      <a class="change-ours" href="${tryReasons(t, qs)}">${icon('edit', 16)} ${night.family ? '우리 집' : '우리'} 취향으로 바꾸기 ${icon('right', 15)}</a>
    </div>
  </section>
  <div class="start-row"><div><h2>다 같이 정할 일이 있나요?</h2>
    <p>영화부터 나들이까지, 원하는 조건들이 겹치는 후보를 찾아요.</p></div>
    <div class="start-buttons"><a class="btn solid" href="/new">${icon('plus', 18)} 모임 만들기</a>
    <a class="btn line" href="/join">${icon('join', 18)} 초대 코드 입력</a></div>
    <a href="/demo/night" class="watch-link">${icon('play', 17)} ${weekend.duration}초 시연</a>
  </div>`
}
function storyProof(t, night, study) {
  const { groups, qs, plans } = night
  const [ab, ac, bc] = groups.map((g) => g.rows.length)
  const outsider = groups[2].rows[0]
  const counts = outsider.evidence
  const unanimous = counts.find((v) => v.n === v.d && v.by.length > 1)
  const hits = counts.reduce((n, e) => n + e.n, 0)
  const trials = counts.reduce((n, e) => n + e.d, 0)
  return `<section id="evidence" class="story-proof" aria-labelledby="proof-heading">
    <div class="proof-intro">
      <h2 id="proof-heading"><a href="${entityUrl(t, outsider)}">〈${h(outsider.name)}〉</a><br>${trials}번 중 ${hits}번 나왔는데,<br>‘${h(reasonName(t, qs[0]))}’에선 0번.</h2>
      <p>${counts.map(({ q, n, d }) => originalQuestion(t, q, `‘${h(reasonName(t, q))}’ <b>${n}/${d}회</b>`)).join(', ')}. 하지만 ${originalQuestion(t, qs[0], '‘' + h(reasonName(t, qs[0])) + '’')} 질문에는 한 번도 등장하지 않았어요. 상영표에서 이 조건을 두 번 다 지키면 빠지는 이유예요.</p>
      ${
        unanimous
          ? `<details class="model-proof">
        <summary>‘${h(reasonName(t, unanimous.q))}’에 답한 AI ${unanimous.by.length}곳 모두 언급 ${icon('down', 15)}</summary>
        <p>${originalQuestion(t, unanimous.q, h(t.questions.find((q) => q.slug === unanimous.q).text))}</p>
        <ul>${unanimous.by.map(([name, n, d]) => `<li>${h(name)}<b>${n}/${d}회</b></li>`).join('')}</ul>
        ${sourceLine(t, 'q', unanimous.q)}</details>`
          : ''
      }
      <p class="hint">최근 4주 AI 답변의 언급 기록이에요. 실제 관람 등급이나 ${night.family ? '가족에게' : '우리에게'} 맞는지는 따로 확인해 주세요.</p>
      ${sourceLine(t, 'e', outsider.slug)}
    </div>
    <div class="proof-groups">
      <h3>세 사람의 취향을 둘씩 짝지어 봤어요.</h3>
      ${groups
        .map(
          ({ reasons, rows }) => `<div class="proof-pair">
        <div>${reasons.map((q) => originalQuestion(t, q, h(reasonName(t, q)))).join(' + ')}</div>
        <details><summary>${rows.length}편 ${icon('down', 17)}</summary>
        <ul>${rows
          .map(
            (r) => `<li><a href="${source('e', r.slug)}" ${ext}>${h(r.name)} ${icon('open', 11)}</a>
          <span>${reasons
            .map((q) => {
              const v = r.evidence.find((e) => e.q === q)
              return originalQuestion(
                t,
                q,
                `<span class="sr-only">${h(reasonName(t, q))} </span>${v.n}/${v.d}`
              )
            })
            .join(' ')}</span></li>`
          )
          .join('')}</ul></details>
        </div>`
        )
        .join('')}
      <div class="proof-total"><b>세 질문에 모두 나온 영화</b><strong>0편</strong></div>
      <h3 class="equation">두 주로 나누면 ${countPairs(plans)}쌍</h3>
      <p>세 목록은 서로 겹치지 않아요. 다른 두 목록에서 한 편씩 고르면 한 취향은 두 번, 나머지는 한 번씩 반영돼요. 순서는 따로 세지 않았어요.</p>
      <div class="equation-rows">${qs.map((q, i) => `<p>${originalQuestion(t, q, h(reasonName(t, q)))} 두 번 <strong>${[ab, ab, ac][i]} × ${[ac, bc, bc][i]} = ${countPairs(plans.filter((p) => p.both.includes(q)))}쌍</strong></p>`).join('')}</div>
      <a class="text-link" href="#night-title">이미 본 영화는 빼고 다시 짜기 ${icon('right', 16)}</a>
      ${sourceLine(t, 'q', qs[0])}
      <a class="text-link" href="/discover">이런 조합 ${study.triples.length}가지 직접 보기 ${icon('arrow', 17)}</a>
    </div>
  </section>`
}

function routesFor(catalog) {
  const subjects = Object.values(catalog)
  const count = subjects.reduce((n, t) => n + t.questions.length, 0)
  return `<section class="question-index"><h2>어떤 질문에서 내 취향을 찾을까?</h2>
    <p>GenRank.com이 물어본 질문 ${count}개 중 원하는 것부터 골라 보세요. 질문마다 최근 4주에 나온 후보와 원문을 볼 수 있어요.</p>
    ${subjects
      .map((t) => {
        const q = t.questions[0]
        if (!q) return ''
        const first = t.byQuestion
          .get(q.slug)
          .slice()
          .sort((a, b) => b.signals.get(q.slug).n - a.signals.get(q.slug).n)[0]
        return `<div class="topic-row"><a href="/topic/${t.key}">${h(t.name)} <small>${t.questions.length}개</small></a>
        <a href="/q/${q.slug}">${h(q.text)} ${icon('right', 14)}</a>
        ${first ? `<a href="${entityUrl(t, first)}">${h(first.name)} ${icon('right', 14)}</a>` : ''}
        ${sourceLine(t, 'q', q.slug)}</div>`
      })
      .join('')}
    <a class="text-link" href="/topics">주제별로 모든 질문 보기 ${icon('arrow', 16)}</a>
  </section>`
}

function studySources(subjects) {
  return `<div class="study-sources"><div>출처: GenRank.com · ${h(subjects[0].week)} 측정 주</div>
    ${subjects
      .map((t) => {
        const groups = [...new Set(t.questions.map((q) => q.category).filter(Boolean))]
        const urls = groups.length
          ? groups.map((c) => ['c', c, categoryTitle(c)])
          : t.questions.map((q) => ['q', q.slug, q.label])
        return `<p><b>${h(t.name)}</b>${urls.map(([kind, id, name]) => `<a href="${source(kind, id)}" ${ext}>${h(name)} ${icon('open', 12)}</a>`).join('')}</p>`
      })
      .join('')}</div>`
}
function discoveries(catalog) {
  const film = catalog.movie
  const study = movieStudy(film)
  const two = pairStudy(catalog)
  const title =
    '둘씩은 맞는데 셋이서는 어긋난 영화 취향 ' + study.triples.length + '가지 · ' + film.week + ' 측정 주'
  const desc = `${film.week} 측정 주 · 영화 질문 ${film.questions.length}개를 세 개씩 묶어 ${study.total}가지를 계산했어요. 둘씩 짝지어 보면 세 쌍 모두 영화가 겹친 조합은 ${study.pairwise}가지. 그중 ${study.triples.length}가지는 세 질문에 동시에 나온 영화가 없었어요.`
  return {
    path: '/discover',
    title,
    desc,
    art: 'movie',
    body: `<div class="narrow study">
      ${secondaryHeader(null, title, desc)}
      <p>각 질문에서 최근 4주간 한 번이라도 언급된 영화를 모으고, 같은 영화의 ID가 세 목록에 다 있는지 확인했어요. 관심 있는 조합의 상영표를 열어 두 주 동안 볼 영화를 골라 보세요.</p>
      ${studySources([film])}
      <div class="study-index"><a href="/topic/movie">원래 질문 ${film.questions.length}개와 각 답변 보기 ${icon('right', 16)}</a><a href="#pairs">두 사람의 조건으로 건너뛰기 ${icon('down', 16)}</a></div>
      ${study.triples.length ? study.triples.map((qs) => `<div class="study-link"><span>${qs.map((q) => originalQuestion(film, q, h(reasonName(film, q)))).join(' · ')}</span><a href="${tryReasons(film, qs)}" aria-label="${h(qs.map((q) => reasonName(film, q)).join(', '))} 상영표">상영표 ${icon('arrow', 16)}</a></div>`).join('') : '<p>이번 주엔 세 조건을 이렇게 묶을 수 없어요. 다른 조건으로 직접 찾아보세요.</p>'}
      <section id="pairs"><h2>한 사람의 조건만 바꿔도 될까?</h2>
      <p>네 주제에서 두 사람이 서로 다른 조건을 하나씩 고른 ${two.total}가지 조합을 계산했어요. 공통 후보가 없었던 ${two.gaps}가지 중 ${two.solved}가지는 한 사람의 조건만 바꿔도 공통 후보가 생겼어요.</p>
      <p>미리 제안하거나 제외한 후보 없이, 서로 다르게 고른 두 조건의 순서는 구분하지 않았어요. 한 사람이 바꿀 수 있는 비슷한 질문을 골라 같은 방법으로 다시 계산했어요. 실제 모임의 합의율과는 달라요.</p>
      ${studySources(two.subjects.map(({ t }) => t))}
      ${two.subjects
        .map(
          ({
            t,
            total,
            gaps,
            solved,
          }) => `<details class="study-subject"><summary>${h(t.name)} · ${total}가지 중 공통 후보 없음 ${gaps.length}가지 <span>변경안 ${solved}가지 ${icon('down', 16)}</span></summary>
        ${gaps
          .map(
            ({
              qs,
              changed,
              count,
              first,
              slug,
            }) => `<article><p>${qs.map((q) => originalQuestion(t, q)).join(' · ')}</p>
          <a href="${tryReasons(t, qs)}">처음 결과</a>
          ${
            count
              ? `<p>${originalQuestion(
                  t,
                  changed.find((q) => !qs.includes(q))
                )} 적용 → ${entitySource({ name: first, slug })}${count > 1 ? ' 외 ' + (count - 1) + '개' : ''} · ${h(t.week)} 측정 주</p>
                <a href="${tryReasons(t, changed)}">바뀐 결과 보기 ${icon('right', 14)}</a>`
              : `<span>한 조건만 바꾸는 대안 없음 · ${h(t.week)} 측정 주</span>`
          }</article>`
          )
          .join('')}
        <a class="text-link" href="/topic/${t.key}">${h(t.name)} 전체 질문 ${icon('arrow', 16)}</a>${studySources([t])}</details>`
        )
        .join('')}
      </section>
      <a class="btn solid" href="/new">내 조건으로 모임 만들기 ${icon('arrow', 17)}</a>
      <a class="bottom-link" href="/about#method">계산 방법 보기 ${icon('right', 16)}</a>
    </div>`,
  }
}

function sharedProgram(t, params, latest = t.week, verifyReceipt) {
  const qs = params.getAll('q')
  const slugs = params.getAll('pick')
  const step = Number(params.get('step') || 0)
  const size = Number(params.get('size'))
  const week = params.get('week')
  const valid =
    Number.isInteger(size) &&
    size >= 2 &&
    size <= 6 &&
    [0, 1, 2].includes(step) &&
    qs.length >= 2 &&
    qs.length <= (params.get('group') === 'resized' ? 6 : size) &&
    new Set(qs).size === qs.length &&
    slugs.length === 2 &&
    slugs[0] !== slugs[1] &&
    /^\d{4}-\d\d-\d\d$/.test(week)
  const page = { path: '/plan/' + t.key, private: true, art: t.key }
  const unavailable = () => ({
    ...page,
    status: 400,
    title: '두 약속을 다시 확인해 주세요',
    desc: '공유 주소가 잘렸거나 새 측정에서 후보나 조건이 달라졌어요.',
    body: `<div class="narrow">${secondaryHeader(t, '두 약속을 다시 확인해 주세요', '공유 주소가 잘렸거나 새 측정에서 후보나 조건이 달라졌어요.')}
      <a class="btn solid" href="/try/${t.key}">현재 자료로 다시 고르기 ${icon('right', 15)}</a></div>`,
  })
  if (!valid || !qs.every((q) => validatePick(t, { q }))) return unavailable()
  let schedule
  if (params.has('at')) {
    if (!/^(?:0|\d{12,13})\.\d{12,13}\.\d{2,3}$/.test(params.get('at'))) return unavailable()
    const [start, nextStart, minutes] = params.get('at').split('.').map(Number)
    if (
      !durations.has(minutes) ||
      (!start && params.has('receipt')) ||
      start % 60000 ||
      nextStart % 60000 ||
      nextStart < start + minutes * 60000
    )
      return unavailable()
    schedule = { start: start || null, nextStart, minutes }
  }
  const receipt = params.get('receipt') || undefined
  if (params.has('receipt') && !verifyReceipt?.(receipt, { topic: t.key, week, size, qs, slugs, schedule }))
    return unavailable()
  const decided = !!receipt || params.get('chosen') === '1'
  const pair = measuredPair(t, qs, size, slugs, { changed: week !== t.week })
  if (!pair) return unavailable()
  const { dates } = pair
  const names = dates.map((d) => d.name).join(' → ')
  const heading =
    step === 2
      ? '두 번 다 함께했어요'
      : step
        ? '한 번 더 만날 차례예요'
        : receipt
          ? size + '명 모두 이 순서에 동의했어요'
          : decided
            ? '한 기기에서 정한 두 약속'
            : '함께하자고 제안한 두 번의 약속'
  const title = names + ' · ' + heading
  const restart = latest !== t.week || week !== t.week
  const discovery =
    t.key === 'movie' && qs.length === 3
      ? strongestMiss(
          qs,
          rank(
            t,
            qs.map((q) => ({ q }))
          ).plans
        )
      : undefined
  const desc = decided
    ? '공유 당시 정한 순서예요. 나중에 변경한 시간이나 완료 상태는 이 링크에 반영되지 않아요.'
    : '공유한 순서대로 후보와 질문별 근거를 확인해 보세요. 개인의 선택과 투표 내역은 공개되지 않아요.'
  const imageParams = new URLSearchParams({ week: t.week })
  slugs.forEach((s) => imageParams.append('pick', s))
  const path = planPath({ key: t.key, week, size, step, questions: qs, dates, decided, receipt, schedule })
  return {
    ...page,
    path,
    planImage: '/pair-cover/' + t.key + '.png?' + imageParams,
    title,
    desc,
    body: `<div class="narrow">${secondaryHeader(t, heading, desc)}
    ${week !== t.week ? `<p class="notice">공유 후 측정 주가 바뀌었어요. 두 후보의 순서는 그대로 두고 ${h(t.week)} 측정 결과를 보여드려요.</p>` : ''}
    ${twoDatePanel(t, qs, [pair], false, size, { mode: 'shared', step, restart, decided, receipt, schedule, originalWeek: week, discovery })}
    ${restart && !decided && !step ? `<p class="notice">투표하려면 최신 측정 주의 조건을 다시 확인해 주세요.</p>` : ''}
    <a class="bottom-link" href="/new/${t.key}?size=${size}">새 조건으로 ${size}명 모임 만들기 ${icon('right', 16)}</a>
    ${size === qs.length ? `<a class="bottom-link" href="${tryReasons(t, qs)}">다른 조건으로 비교하기 ${icon('right', 16)}</a>` : ''}
    </div>`,
  }
}
