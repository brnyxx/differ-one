import { reelFrame, reelPage } from './reel-pages.js'
import { programmeFor } from './reel.js'
import { duoPath, duoStudy } from './duo.js'
import { filmBook, filmPath } from './film-quiz.js'
import { ticketDeck, ticketPath } from './ticket-pairs.js'
import { ticketPage, mailPage, ticketFrame, ticketHeader, ticketFooter, ticketStyles } from './ticket-pages.js'
import { appearanceNote, filmMaker, filmPage } from './film-pages.js'
import { endsInConsonant } from './public/arcade/film-view.js'
import { duoIndex, duoIntro, duoInvite, duoResultPage } from './duo-pages.js'
import { quizFilm, ticketFilm, duoFilm, feature, filmWeek, short, weekend } from './demo.js'
import { createHash } from 'node:crypto'
import { topics } from './topics.js'
import { rank, validatePick, topicView, measuredPair } from './match.js'
import { scoreGuideUrl } from './score-pages.js'
import { linkPoints } from './public/arcade/party.js'
import { movieStudy, movieNight, pairStudy, scoreComparison } from './findings.js'
import { TYPES, getType, catalogReport, scoreBitmask, typePrescriptions, flagshipFor } from './diagnosis-classic.js'
import { TYPES as codes } from './diagnosis.js'
import { aiBadge } from './public/arcade/common.js'
import { games, byGame, stampBonuses } from './public/arcade/games.js'
import { cover } from './public/arcade/art.js'
import {
  aiList, arcadeHeader, arcadeFooter, lobby, gamePage, quizPage, typesPage, codePage, explorePage, crewPage,
} from './arcade-pages.js'
import { countPairs, selectionFrom, planPath, strongestMiss } from './public/bill.js'
import { durations } from './public/appointment.js'
import { icon, underline, spark, illustration, face, typeStamp } from './public/art.js'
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

const homeDesc = '한 문제를 풀고 친구와 답을 비교해 보세요. 영화 세 편을 그대로 두고 서로 다른 정답을 찾는 퀴즈예요. GenRank API로 모은 AI 답변에서 직접 단서를 찾을 수 있어요.'
export const assetVersion = '48'
function stateFor(id, value) {
  return `<script type="application/json" id="${id}">${JSON.stringify(value).replaceAll('<', '\\u003c')}</script>`
}
export function pageMeta(page) {
  const title = page.home
    ? page.title || 'THE ONE · AI 통계 오락실'
    : page.title + ' · THE ONE'
  const desc = page.desc || homeDesc
  const art = page.art || 'home'
  // Private links may show a public code or two public titles, never member names or choices.
  const fixed = page.video || page.private || page.status || page.coverFile
  // A game's instructions can change without a new title. Keep old shared links intact.
  const cover = page.gameCover ? '\narcade-2\n' + JSON.stringify(page.gameCover)
    : page.ticket ? '\nmovie-letter\n' + desc : ''
  const hash = fixed
    ? ''
    : createHash('sha256')
        .update(page.path + '\n' + title + cover)
        .digest('hex')
        .slice(0, 24)
  const share =
    (page.coverFile && '/share/' + page.coverFile + '.png?v=' + assetVersion) ||
    page.planImage || (page.preview && pageMeta(page.preview).share) ||
    (fixed
      ? '/share/' + art + '.png' + (page.video ? '?v=' + assetVersion : '')
      : '/social/' + art + '/' + hash + '.png')
  return { title, desc, share, art, hash }
}
export function frame(page, origin) {
  const { title, desc, share } = pageMeta(page)
  const video = page.video
  const letterFilm = video === ticketFilm
  const path = h(origin + page.path)
  // Without a first measurement even the header's player pass would make another failed request.
  const waiting = page.status === 503 && !page.week
  const head = `<!DOCTYPE html>
<html lang="ko"><head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<title>${h(title)}</title><meta name="description" content="${h(desc)}">
<meta name="theme-color" content="${page.reel ? '#f5f2e9' : page.ticket || letterFilm ? '#f4eee2' : '#ffffff'}">
${page.private ? '<meta name="robots" content="noindex,nofollow">' : `<link rel="canonical" href="${path}">`}
<meta property="og:locale" content="ko_KR"><meta property="og:site_name" content="THE ONE">
${video ? `<meta property="og:type" content="video.other"><meta property="og:video" content="${h(origin)}/${video.file}.mp4?v=${assetVersion}"><meta property="og:video:type" content="video/mp4"><meta property="og:video:width" content="${video.width}"><meta property="og:video:height" content="${video.height}">` : '<meta property="og:type" content="website">'}<meta property="og:title" content="${h(title)}">
<meta property="og:description" content="${h(desc)}"><meta property="og:url" content="${path}">
<meta property="og:image" content="${h(origin + share)}"><meta property="og:image:width" content="${video?.width ?? 1200}"><meta property="og:image:height" content="${video?.height ?? 630}">
<meta property="og:image:alt" content="${h(title)}">
<meta name="twitter:card" content="summary_large_image"><meta name="twitter:title" content="${h(title)}">
<meta name="twitter:description" content="${h(desc)}"><meta name="twitter:image" content="${h(origin + share)}">
<link rel="icon" type="image/svg+xml" href="/icon.svg">
<link rel="preload" href="/differ-ui.woff2?v=24" as="font" type="font/woff2" crossorigin>`
  if (page.reel) return reelFrame(head, page, assetVersion)
  if (page.ticket) return ticketFrame(head, page, assetVersion)
  return `${head}
${page.arcade ? '' : `
<link rel="stylesheet" href="/style.css?v=${assetVersion}">
${video ? '' : page.path.startsWith('/type/')
  ? `<link rel="stylesheet" href="/quiz.css?v=${assetVersion}">`
  : `<link rel="stylesheet" href="/weekend.css?v=${assetVersion}">`}
${waiting ? '' : `<script type="module" src="/client.js?v=${assetVersion}"></script>`}`}
<link rel="stylesheet" href="/vendor/daisyui.css?v=5.8.3">
<link rel="stylesheet" href="/arcade.css?v=${assetVersion}">
${page.home ? `<link rel="stylesheet" href="/arcade/film.css?v=${assetVersion}"><script type="module" src="/arcade/film.js"></script>` : ''}
${page.zoneStyle ? `<link rel="stylesheet" href="/arcade/${page.zoneStyle}.css?v=${assetVersion}">` : ''}
${letterFilm ? ticketStyles(assetVersion) : waiting ? '' : '<script type="module" src="/arcade/pass.js"></script>'}
${page.script === 'quiz' || (!page.arcade && page.path.startsWith('/type/')) ?
  `<script type="module" src="/quiz.js?v=${assetVersion}"></script>` : page.script ?
  `<script type="module" src="/arcade/${page.script}.js"></script>` : ''}
</head><body class="${page.arcade || video ? 'arcade' : 'legacy'}${letterFilm ? ' letter-screening' : ''}" data-week="${h(page.week || '')}" data-live-week="${h(page.liveWeek || page.week || '')}">
<a class="skip" href="#main">본문으로</a>
${letterFilm ? ticketHeader : waiting ? '' : arcadeHeader(page)}
${page.delayed ? `<aside class="delayed" role="status">
  <strong>${page.retryNotice ? 'GenRank API에서 새 추천 기록을 불러오는 중 오류가 났어요.' : 'GenRank API에서 새 추천 기록을 확인하고 있어요.'}</strong>
  저장된 자료(${h(page.liveWeek || page.week)} 기준)로 게임을 계속할 수 있어요. ${h(page.retryNotice || '')}
</aside>` : ''}
<main id="main" class="${page.home ? 'home' : video ? 'screening' : 'inside'}">${page.body}</main>
${letterFilm ? ticketFooter(true) : waiting ? '' : arcadeFooter(video?.week || page.week)}
<dialog id="modal" aria-labelledby="dialog-title"></dialog>
<div id="connection-status" role="status" hidden></div>
<div id="toast" role="status" aria-live="polite"></div><div id="room-status" class="sr-only" role="status"></div>
</body></html>`
}
function weekendHome(catalog) {
  const t = catalog.movie
  const night = movieNight(t)
  const study = movieStudy(t)
  return {
    path: '/weekend',
    art: 'movie',
    title: night
      ? '주말 상영표 · 세 사람의 취향을 담은 영화 두 편 · ' + t.week + ' 기준'
      : '주말 두 편 상영표 · ' + t.week + ' 기준',
    desc: night
      ? `세 사람의 취향에 꼭 맞는 영화가 없다면 두 편을 골라 보세요. ${t.week} 기준으로 AI가 추천한 영화 ${night.total}편에서 이번 주와 다음 주에 볼 영화를 찾아요.`
      : '친구나 가족과 영화 취향이 한 번에 겹치지 않을 때 두 주의 상영표로 나누어 합의하는 페이지입니다.',
    body: `
    <div class="shell">
      <div id="resume" hidden></div>
      <section id="programs" data-latest hidden></section>
      <button type="button" class="btn line" hidden aria-controls="movie-night" aria-expanded="false" id="new-example">새 상영표 짜기</button>
      ${
        night
          ? firstNight(t, night)
          : `<section class="hero" id="movie-night">
        <div class="hero-copy">
          <h1>셋이 볼 영화,<br><span>같이 골라요${underline}</span></h1>
          <p>${t.week} 측정 자료에는 영상과 같은 조건의 상영표가 없어요. 각자 보고 싶은 영화를 제안하고 투표해 보세요.</p>
          <div class="hero-actions"><a class="btn solid large" href="/new/movie?size=3">${icon('plus', 22)} 영화 모임 만들기</a>
          <a class="btn line large" href="/join">${icon('join', 21)} 초대 코드 입력</a></div>
          <div class="hero-note">가입 없이 2~6명 <span></span><a href="/arcade?zone=6#games" class="watch-link">친구와 한 판 ${icon('right', 17)}</a></div>
        </div>
        <div class="hero-art"><img src="/arcade/movie-night.webp" width="1536" height="1024" fetchpriority="high" alt="소파에 나란히 앉은 고양이 셋이 팝콘을 나눠 먹어요."></div>
      </section>`
      }
      <section class="examples" aria-labelledby="try-label">
        <div class="examples-heading"><h2 id="try-label">혼자 먼저 해 보기${spark}</h2>
          <span>세 사람의 의견을 바꾸면 후보도 달라져요.</span></div>
        ${topicCards(topics)}
      </section>
      ${night ? storyProof(t, night, study) : ''}
      ${nightStory(catalog.outing)}
      ${routesFor(catalog)}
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
            <a href="${source('e', item.slug)}" ${ext}>추천 기록 ${icon('open', 11)}</a>
            <span>${h(item.n)}/${h(item.d)}회 · ${h(week)} 기준</span>
          </div>
          <div class="rx-react">
            <button type="button" class="react-btn" data-react-btn data-topic="${h(item.topic)}" data-slug="${h(item.slug)}" data-vote="keep" aria-pressed="false">끌려요 <b data-count="keep">${rc.keep}</b></button>
            <button type="button" class="react-btn" data-react-btn data-topic="${h(item.topic)}" data-slug="${h(item.slug)}" data-vote="pass" aria-pressed="false">안 끌려요 <b data-count="pass">${rc.pass}</b></button>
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
  const total = TYPES.reduce((n, t) => n + (stats.byType?.[t.slug] || 0), 0)
  const shareText = total
    ? `이전 테스트 결과 ${total}건 중 ${typeCount}건이 이 유형이에요.`
    : `이 유형의 점수는 ${type.range} 사이예요.`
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
    title: `${type.name} · 이전 취향 테스트 10문항`,
    desc: `${type.headline} 이전 테스트 10문항의 결과예요. ${week} 기준으로 이 유형에 어울리는 주말 계획 네 가지를 골랐어요.`,
    body: `<div class="diag-shell" id="diagnosis-page">
      ${stateFor('cert-data', certData)}
      <div id="crew-invite-slot"></div>
      <aside class="old-result">
        <div><strong>이전 취향 테스트 · 10문항</strong>
          <p>친구와 답을 비교하려면 둘 다 이번 주의 12문항을 풀어야 해요.</p></div>
        <a href="/quiz">새 테스트 시작 ${icon('right', 16)}</a>
      </aside>
      <article class="cert-card">
        <div class="cert-top">
          <div>
            <span class="cert-kicker">AI 추천과 비교한 내 취향</span>
            <span class="cert-week">${h(week)} 기준 · <a href="${source()}" ${ext}>출처: GenRank.com ${icon('open', 10)}</a></span>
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
                <div><span>이 유형에 어울리는 주말 계획</span><br><strong>${h(flagship.name)}</strong> <small>(${h(flagship.badge)})</small></div>
                <a href="${source('e', flagship.slug)}" ${ext}>원문 ${icon('open', 11)}</a>
              </div>`
              : ''
          }
        </div>
        <div class="cert-gauge">
          <div class="cert-gauge-head">
            <span>${isPersonal ? 'AI와 다르게 고른 정도' : '이 유형의 예시 점수'}</span>
            <strong class="${type.stage}">${score}%</strong>
          </div>
          <meter class="diag-meter ${type.stage === 'mainstream' ? 'blue' : type.stage === 'mid' ? 'gold' : ''}" min="0" max="100" value="${score}" aria-label="이전 테스트 점수 ${score}%"></meter>
          <p class="cert-share-stat">${h(shareText)}</p>
        </div>
      </article>

      <section class="diag-block">
        <h2>이 유형의 특징</h2>
        <p class="block-sub">내가 고른 답을 바탕으로 상상해 본 주말이에요. 나와 닮은 점이 있는지 찾아보세요.</p>
        <ul class="findings-list">
          ${type.findings.map((f) => `<li>${h(f)}</li>`).join('')}
        </ul>
      </section>

      ${
        personal
          ? `<section class="diag-block">
              <h2>내가 고른 답을 가장 자주 추천한 AI는?</h2>
              <p class="block-sub">각 AI가 4주 동안 내가 고른 답을 몇 번 추천했는지 세었어요. 가장 많이 추천한 AI의 막대가 가장 길어요.</p>
              <div class="ai-board">
                ${personal.aiAffinity
                  .map(
                    (m) => `<div class="ai-row">
                    <div class="ai-row-top"><strong>${aiBadge(m.name, 19)}</strong><span>${m.mentions}회 추천</span></div>
                    <meter class="diag-meter ${m.name === personal.doctorAi?.name ? '' : 'blue'}" min="0" max="${Math.max(1, personal.doctorAi?.mentions || 0)}" value="${m.mentions}" aria-label="${h(m.name)} 추천 ${m.mentions}회"></meter>
                  </div>`
                  )
                  .join('')}
              </div>
            </section>
            <section class="diag-block">
              <h2>내가 고른 답 ${personal.totalRounds}개 다시 보기</h2>
              <p class="block-sub">각 문제에서 고른 답과 다른 보기를 AI가 몇 번 추천했는지 비교해 보세요.</p>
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
                      <a href="${source('e', row.slug)}" ${ext}>추천 기록 ${icon('open', 10)}</a>
                    </div>
                  </article>`
                  )
                  .join('')}
              </div>
            </section>`
          : ''
      }

      <section class="diag-block">
        <h2>이 유형에 어울리는 주말 계획</h2>
        <p class="block-sub">AI가 추천한 답에서 주제별로 하나씩 골랐어요. (${h(week)} 기준)</p>
        ${rxCardsHtml(prescriptions, reactionsMap, week)}
      </section>

      <section class="diag-block">
        <h2>다른 유형과 비교하기</h2>
        <div class="match-grid">
          ${
            ally
              ? `<a class="match-card ally" href="/type/${ally.slug}">
                <span class="match-label">비슷한 취향</span>
                ${typeStamp(ally.slug)}
                <strong>${h(ally.name)}</strong>
              </a>`
              : ''
          }
          ${
            rival
              ? `<a class="match-card rival" href="/type/${rival.slug}">
                <span class="match-label">다른 취향</span>
                ${typeStamp(rival.slug)}
                <strong>${h(rival.name)}</strong>
              </a>`
              : ''
          }
        </div>
      </section>

      <div class="cert-actions">
        <button type="button" class="btn solid" data-cert-save>${icon('download', 18)} 결과 카드 저장</button>
        <button type="button" class="btn line" data-cert-share>${icon('share', 18)} 결과 링크 공유</button>
        <button type="button" class="diag-cta orange" data-crew-toggle aria-controls="crew-create-form" aria-expanded="false" ${isPersonal ? '' : 'hidden'}>${icon('users', 20)} 친구와 주말 계획 세우기</button>
        <form id="crew-create-form" class="crew-inline-form" hidden>
          <label>비교방에서 쓸 이름
            <input name="nickname" maxlength="12" placeholder="예: 철수" required>
          </label>
          <label>비교방 이름 (선택)
            <input name="title" maxlength="30" placeholder="예: 토요일 영화 모임">
          </label>
          <p>링크를 받은 사람이 이름과 결과를 볼 수 있어요. 답을 하나씩 비교하려면 모두 이번 주 12문항을 풀어야 해요.</p>
          <button type="submit" class="btn solid">비교방 만들기</button>
        </form>
        <div class="bridge-links">
          <a class="btn soft" href="/quiz">새 취향 테스트</a>
          <a class="btn soft" href="/types">취향 고양이 24마리 보기</a>
        </div>
      </div>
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
const films = [
  {
    video: quizFilm, path: '/demo', label: '영화 퀴즈',
    actions: [['/film/' + encodeURIComponent('기적') + '?week=' + quizFilm.week, '영상 속 문제 풀기'], ['/film', '친구에게 문제 내기']],
  },
  {
    video: ticketFilm, path: '/demo/ticket', label: '영화 편지',
    actions: [['/ticket', '친구에게 영화 편지 쓰기']],
  },
  {
    video: duoFilm, path: '/demo/duo', label: '2인 미션',
    actions: [['/play/2026-12-27/1797fc98b0f33c04', '영상 속 미션 해 보기'], ['/duo/start#light-up', '역할 완료 예시 보기']],
  },
  {
    video: feature, path: '/demo/arcade', label: '친구 게임',
    actions: [['/arcade/telepathy', '친구와 카드 고르기'], ['/arcade#games', '게임 24개 보기']],
  },
  {
    video: short, path: '/demo/short', label: '카드 대결',
    actions: [['/arcade/gacha', '카드 팩 열기'], ['/arcade/battle', 'AI와 대결하기']],
  },
  {
    video: weekend, path: '/demo/night', label: '가족 영화',
    actions: [['/weekend#movie-night', '영상 속 상영표 보기'], ['/new/movie?size=3', '셋이 새로 고르기']],
  },
]

function demonstration(selected) {
  const { video, path, actions } = selected
  const { file, week, duration, width, height, transcript, title, desc, audio, chapters, questions, finding } = video
  const tabs = films.map((film) => `<a href="${film.path}"${film === selected ? ' aria-current="page"' : ''}>
    ${film.label}<span>${film.video === short ? '세로 · ' : ''}${film.video.duration}초</span></a>`).join('')
  const menu = `<nav class="demo-films" aria-label="홍보 영상 선택">${tabs}</nav>`
  const isLetter = video === ticketFilm
  const scenes = chapters.map(({ start, title }, i) => {
    const time = Math.floor(start / 60) + ':' + String(Math.floor(start % 60)).padStart(2, '0')
    return `<button type="button" data-action="play-chapter" data-start="${start}" aria-controls="demo-video"${i ? '' : ' aria-current="step"'}>
      <span>${time}</span>${h(title)}<span class="sr-only">부터 재생</span></button>`
  }).join('')
  const downloads = [selected, ...films.filter((film) => film !== selected)].map(({ video, label }) =>
    `<li><b>${label} <span>${video.duration}초</span></b>
      <div>${[['mp4', 'MP4'], ['webm', 'WebM'], ['ko.vtt', '자막 VTT']].map(([type, name]) =>
        `<a href="/${video.file}.${type}?v=${assetVersion}" download="THE-ONE-${label}.${type}" aria-label="${label} ${name} 내려받기">${name}</a>`
      ).join('')}</div></li>`
  ).join('')
  return {
    path,
    title: title + ' · 홍보 영상',
    video,
    art: file,
    desc,
    body: `<div class="arcade-wrap demo-wrap${height > width ? ' demo-vertical' : ''}${isLetter ? ' demo-letter' : ''}">
      ${isLetter ? '' : menu}
      <div class="demo-stage">
        <header class="demo-title">
          <h1>${h(title)}</h1>
          <div class="between">
            <p>${duration}초 · ${h(audio)}</p>
            <button type="button" id="film-captions" aria-label="한국어 자막" aria-controls="demo-video"
              aria-pressed="false" hidden>자막 켜기</button>
          </div>
          <p class="demo-cc-error" role="status" hidden>자막을 불러오지 못했어요. <a href="#script">대본 보기</a></p>
        </header>
        <div class="demo-media">
          <div class="demo-player">
            <video controls playsinline preload="metadata" poster="/share/${file}.png?v=${assetVersion}" width="${width}" height="${height}" id="demo-video" aria-label="${h(title)} 홍보 영상" aria-describedby="demo-description">
              <source src="/${file}.mp4?v=${assetVersion}" type="video/mp4">
              <source src="/${file}.webm?v=${assetVersion}" type="video/webm">
              <track kind="captions" label="한국어" srclang="ko" src="/${file}.ko.vtt?v=${assetVersion}">
              <a href="/${file}.mp4?v=${assetVersion}">MP4 영상 열기</a>
            </video>
            <button type="button" class="play-cover" data-action="play-film" aria-label="${duration}초 홍보 영상 재생" hidden><span>재생</span></button>
          </div>
          <p class="demo-error" role="status" hidden>영상을 재생할 수 없어요. 아래에서 영상 파일을 내려받거나 대본을 펼쳐 보세요.</p>
          <div class="demo-meta">
            <a href="https://www.genrank.com/data/api" ${ext}>출처: GenRank.com · ${week} 기준 ${icon('open', 13)}</a>
            <a href="#downloads">내려받기 ${icon('download', 15)}</a>
          </div>
        </div>
        <section class="demo-finding">
          <h2>${h(finding[0])}</h2>
          <p>${h(finding[1])}</p>
          ${aiList()}
          <div>${questions.map(({ slug, label }) =>
            `<a href="${source('q', slug)}" ${ext}>${questions.length > 1 ? h(label) : 'GenRank에서 질문과 답변 보기'} ${icon('open', 14)}</a>`
          ).join('')}
          ${video === duoFilm ? `<a href="/duo#pairs">게임별 추천이 어떻게 달라졌나요? ${icon('right', 14)}</a>` : ''}
          ${video === feature ? `<a href="/arcade/telepathy?scoreWeek=${week}#score-guide">촬영 당시 점수 비교 ${icon('right', 14)}</a><a href="/duo">둘이 할 게임 고르고 미션 나누기 ${icon('right', 14)}</a>` : ''}</div>
        </section>
        <div class="demo-copy">
          <p id="demo-description">${h(desc)}</p>
          <div class="demo-actions">${actions.map(([url, label], i) =>
            `<a class="${i ? 'secondary' : 'primary'}" href="${url}">${label}${i ? '' : ' ' + icon('arrow', 17)}</a>`
          ).join('')}</div>
        </div>
        ${scenes ? `<nav class="demo-chapters" aria-label="장면 바로 가기"><h2>장면 바로 가기</h2>${scenes}</nav>` : ''}
      </div>
      <details id="script">
        <summary>대본과 장면 설명 ${icon('down', 17)}</summary>
        <p>장면 제목을 누르면 그 장면부터 재생돼요. ${isLetter ? '친구의 답장은 화면에 글로만 나와요.' : '대괄호 안에는 말하는 사람의 이름이 나와요.'}${video === quizFilm ? '' : ' 괄호 안에는 효과음과 음악을 적었어요.'}</p>
        <p>촬영에는 GenRank API로 받은 ${week} 기준 자료를 썼어요. 원문을 열면 지금은 다른 결과가 보일 수 있어요.${video !== feature && video !== short ? '' : ' 촬영할 때는 이전 판에 나온 카드를 다시 불러왔어요. 직접 플레이하면 다른 카드가 나올 수 있어요.'}</p>
        ${transcript}
      </details>
      ${isLetter ? menu : ''}
      <section class="demo-downloads" id="downloads">
        <h2>영상과 한국어 자막 내려받기</h2>
        ${video === quizFilm ? `<p><a href="/share/film-quiz.png?v=${assetVersion}" download="THE-ONE-영화퀴즈-기적.png">정답을 가린 〈기적〉 문제 이미지 저장 ${icon('download', 15)}</a><br>이미지의 QR을 찍으면 영상 속 문제를 풀 수 있어요. 누가 어떤 답을 골랐는지는 집계하지 않아요.</p>` : ''}
        <ul>${downloads}</ul>
        <p>${isLetter ? '실제 서비스 화면을 촬영했어요. 편지와 답장은 시연을 위해 썼어요. 매주 답변이 갱신되면 영화가 달라질 수 있어요.' : '촬영용 브라우저에서 실제로 플레이한 화면이에요. AI의 추천이 달라지면 게임 결과도 달라질 수 있어요.'} <a href="/about#credits">제작 정보</a></p>
      </section>
    </div>`,
  }
}

function about(catalog) {
  const shortcuts = [
    ['quiz', '내 고양이 찾기', '12번 고르고 친구와 취향을 비교해요.'],
    ['telepathy', '친구와 카드 맞히기', '둘이서도 여섯 명이서도, 같은 카드를 고르면 득점!'],
    ['sniper', '45초 동안 드문 답 찾기', 'AI가 딱 한 번 추천한 이름을 찾아보세요.'],
  ]
  return {
    path: '/about', arcade: true, zoneStyle: 'help',
    title: '친구에게 영화 퀴즈 내는 법과 미니게임 이용 방법',
    desc: '좋아하는 영화로 친구에게 문제를 내고 답을 확인하는 과정을 휴대폰 화면으로 보여 드려요. GenRank API 추천 기록을 쓰는 방법과 초대 링크의 공개 범위도 알아보세요.',
    body: `<div class="help-page arcade-wrap">
      <aside>
        <a href="/arcade" class="back-lobby">${icon('back', 16)} 오락실</a>
        <h1>이용 방법</h1>
        <nav aria-label="도움말 목차">
          <a href="#film-guide">친구에게 영화 퀴즈 내기</a><a href="#letter-guide">영화 편지 쓰기</a><a href="#duo-guide">둘이 할 PC 게임</a><a href="#start">미니게임 24개</a><a href="#method">AI 추천 횟수</a>
          <a href="#points">도장과 포인트</a><a href="#plan">약속 잡기</a>
          <a href="#privacy">저장과 공유</a><a href="#credits">제작 정보</a>
        </nav>
      </aside>
      <div class="help-content">
        <section id="film-guide">
          <h2>같은 영화 세 편으로 친구와 문제 주고받기</h2>
          <p>단체 대화방에서 친구와 영화를 얘기하다 “이건 너도 틀릴걸?” 싶을 때, 오늘의 문제를 보내 보세요. 친구가 답을 고르면 서로 어떤 영화를 골랐는지 비교할 수 있어요.</p>
          <a class="text-link" href="/film">친구에게 낼 영화 고르기 ${icon('arrow', 16)}</a>
          <a class="text-link" href="/demo">${icon('play', 17)} 46초 소개 영상 보기</a>
          <div class="help-phones">${[
            ['film', '영화 한 편 고르기', '오늘의 문제에서 먼저 한 편을 골라 보세요. ‘단서 보기’를 누르면 어떤 영화가 함께 나왔는지 읽을 수 있어요.'],
            ['proof', '친구와 답 비교하기', '답을 고른 뒤 ‘친구와 답 비교하기’를 누르고 링크를 보내세요. 친구가 풀면 두 사람이 고른 영화가 친구 화면에 나란히 나와요.'],
            ['votes', '새 문제로 답장하기', '〈기적〉 대신 〈말모이〉를 물으면 정답은 〈수상한 그녀〉예요. 세 편이 한 번씩 정답이 되면 주고받은 문제를 한 장으로 저장할 수 있어요.'],
          ].map(([id, title, text], i) => `<figure>
            <a href="/arcade/guide-${id}.webp?v=${assetVersion}" target="_blank" rel="noopener" aria-label="${title} 화면 크게 보기">
              <img width="390" height="844" src="/arcade/guide-${id}.webp?v=${assetVersion}" alt="${title} · 휴대폰 화면"></a>
            <figcaption><b>${i + 1}. ${title}</b>${text}</figcaption>
          </figure>`).join('')}</div>
          <p class="help-source">2026-12-27 기준 · 390px 브라우저에서 직접 풀어 본 화면 · 그림을 누르면 크게 볼 수 있어요.</p>
          <p><a href="${source('q', 'film-korean-best-general-6')}" ${ext}>가족과 볼 한국 영화</a>를 물은 답변 24개 중
            <a href="${source('e', '기적')}" ${ext}>기적</a>은 다섯 번 나왔어요. 이 중 <a href="${source('e', '7번방의-선물')}" ${ext}>7번방의 선물</a>은 한 번도 나오지 않았어요. <a href="${source('e', '수상한-그녀')}" ${ext}>수상한 그녀</a>는 세 번,
            <a href="${source('e', '리틀-포레스트')}" ${ext}>리틀 포레스트</a>는 한 번 함께 나왔어요.</p>
          <a class="text-link" href="/film/${encodeURIComponent('기적')}?week=2026-12-27">이 문제 풀어 보기 ${icon('right', 16)}</a>
          <details><summary>바로 옆 친구에게 정답을 가리고 보여 주려면요?</summary>
            <p>문제를 낸 뒤 ‘QR 초대장’을 누르세요. 정답과 득표수는 가리고 문제와 보기 세 개만 보여 줘요. 친구가 휴대폰 카메라로 QR을 찍으면 자기 휴대폰에서 답을 고를 수 있어요.</p>
            <p>‘초대장 저장’을 누르면 QR과 참여 기한이 담긴 이미지가 저장돼요. 함께 풀 사람에게만 보내세요. QR을 받은 사람은 누구나 참여할 수 있어요.</p>
          </details>
          <details><summary>내 오답이 정답이 될 수도 있나요?</summary>
            <p>〈기적〉과 함께 추천된 횟수를 물었을 때 〈7번방의 선물〉을 골랐다면 오답이에요. 그런데 <a href="${source('e', '담보')}" ${ext}>담보</a>와 함께 추천된 횟수는 딱 한 번이에요. 12월 27일 네이버 AI 브리핑 답변에만 두 영화가 함께 나왔어요.</p>
            <p>질문과 보기, 측정 기간은 고정하고 함께 나온 영화를 바꿔 봐요. 새 정답이 하나로 좁혀질 때만 문제로 만들어요. 처음 푼 문제의 결과는 그대로 남아요.</p>
          </details>
          <details><summary>친구가 보낸 문제는 어디에서 푸나요?</summary>
            <p>홈 위쪽 ‘내가 낸 문제’에서 ‘답장 풀기’를 누르세요. 문제를 냈던 브라우저에서만 볼 수 있어요. 같은 보기로 아직 정답이 된 적 없는 영화를 찾으면 새 문제로 답장할 수 있어요. 문제마다 한 번씩, 세 문제까지 주고받을 수 있어요.</p>
          </details>
          <details><summary>친구가 고른 답은 어디에서 보나요?</summary>
            <p>문제를 만든 브라우저로 홈에 돌아오면 ‘내가 낸 문제’에서 응답 수를 볼 수 있어요. 제목을 누르면 보기마다 몇 표를 받았는지 알려 드려요. 같은 브라우저에서는 한 번만 답할 수 있어요. 혼자 풀 때 누른 ‘다시 풀기’는 투표에 포함되지 않아요.</p>
          </details>
          <details><summary>정답은 어떻게 정하나요?</summary>
            <p>AI 여섯 곳이 4주 동안 같은 질문에 답했어요. 한 답변에 두 영화가 모두 나올 때만 함께 추천한 것으로 세요. 같은 답변에 제목이 여러 번 나와도 한 번만 셉니다. GenRank API의 AI별 추천 횟수와 대조한 뒤 정답이 하나뿐인 문제를 냅니다.</p>
          </details>
          <details><summary>누가 어떤 답을 골랐는지도 알 수 있나요?</summary>
            <p>이름은 받지 않아요. ‘친구와 답 비교하기’로 만든 링크에서는 참여자가 답을 보낸 뒤 내가 골랐던 영화도 보여요. 내가 고른 영화는 득표수에 포함하지 않아요. ‘다른 영화로 문제 내기’에서 만든 링크에는 내 답이 없어요. 답장을 눌러 보낸 새 문제는 출제자에게만 도착해요.</p>
            <p>홈에서 ‘내가 낸 문제’를 누르면 이 브라우저에서 만든 링크를 다시 열 수 있어요. 브라우저의 사이트 데이터를 지우면 내 기록과 퀴즈를 닫을 권한도 사라져요. 링크와 답은 14일간 남고, 문제를 낸 사람이 종료하면 바로 지워져요. 이미 보낸 답장은 별도 문제로 남고 이전 문제와 연결은 끊어져요.</p>
          </details>
        </section>
        <section id="letter-guide">
          <h2>친구에게 영화 한 편과 짧은 편지 보내기</h2>
          <p>“요즘 잠을 잘 못 자.” 그렇게 말한 친구에게 어떤 영화를 권할까요? 영화 편지에서 친구에게 어울리는 질문을 골라 보세요. 그 질문에 대한 AI 답변에 더 자주 나온 영화가 편지에 실려요.</p>
          <p>‘출처 보기’를 열면 질문마다 두 영화가 몇 번씩 나왔는지 알 수 있어요. 표에서 몇 곳을 빼고 봐도 편지에 실리는 영화는 언제나 여섯 곳 전체의 기록으로 정해요.</p>
          <p>왜 이 영화를 권하고 싶은지 72자 안으로 적고 ‘편지 링크 만들기’를 누르세요. ‘보낼 링크 복사’를 누른 뒤 친구와의 대화창에 붙여 넣거나, 휴대폰에서 ‘친구에게 보내기’로 공유하세요.</p>
          <p>친구는 제목을 보기 전에 자신이 보고 싶은 쪽을 고르거나 곧바로 편지를 읽을 수 있어요. 어느 쪽을 골랐는지는 답장할 때만 전달돼요. ‘선택 빼기’를 누르면 답장만 보내요.</p>
          <p>링크를 아는 사람은 누구나 편지를 읽을 수 있고, 처음 한 명만 답장할 수 있어요. 답장은 편지를 쓴 사람과 답장한 사람이 각자 쓰던 브라우저에서만 볼 수 있어요. 링크를 만든 지 14일이 지나면 편지가 닫혀요. 그전에 두 문장을 사진으로 저장해 보세요.</p>
          <a class="text-link" href="/ticket">영화 편지 쓰기 ${icon('arrow', 16)}</a>
          <a class="text-link" href="/demo/ticket">${icon('play', 17)} 영화 편지 30초 영상 보기</a>
        </section>
        <section id="duo-guide">
          <h2>친구와 할 PC 게임을 고르고 역할을 나눠요</h2>
          <p>토요일에 둘이 할 PC 게임을 못 정했다면, <a href="/duo/start">게임 고르기</a>에서 친구가 한 말과 가장 가까운 문장을 골라 보세요. 친구가 아직 접속하지 않았다면 <a href="/duo/start#light-up">역할 완료 예시</a>부터 혼자 해 볼 수 있어요.</p>
          <a class="text-link" href="/demo/duo">${icon('play', 17)} 친구에게 게임을 제안하는 과정 보기 · 46초</a>
          <div class="help-phones">${[
            ['start', '친구의 말 고르기', '“내 노트북은 사양이 낮아.” 친구가 한 말에 맞는 질문에서 두 게임이 몇 번씩 나왔는지 확인해요.'],
            ['choose', '두 사람이 할 일 나누기', '나는 씨앗을 심고 친구는 물을 주기로 했어요. 시간을 정하고 초대장을 보내요. 수락하면 각자 할 일을 달력에 담을 수 있어요.'],
            ['complete', '엽서 저장하기', '게임에서 맡은 일을 마치고 두 사람 모두 완료를 누르면, 추천 횟수만큼 창문이 켜진 엽서를 받을 수 있어요.'],
          ].map(([id, title, text], i) => `<figure>
            <a href="/arcade/guide-${id}.webp?v=${assetVersion}" target="_blank" rel="noopener" aria-label="${title} 화면 크게 보기">
              <img width="390" height="844" src="/arcade/guide-${id}.webp?v=${assetVersion}" alt="${title} · 휴대폰 화면"></a>
            <figcaption><b>${i + 1}. ${title}</b>${text}</figcaption>
          </figure>`).join('')}</div>
          <p class="help-source">2026-12-27 기준 · 390px 브라우저에서 직접 진행한 화면 · 그림을 누르면 크게 볼 수 있어요.</p>
          <p><a href="${source('q', 'gaming-pc-best-general-5')}" ${ext}>저사양 노트북 질문</a>에 대한 답변 24개 중
            <a href="${source('e', 'stardew-valley-2')}" ${ext}>스타듀 밸리</a>는 22개에, <a href="${source('e','마인크래프트')}" ${ext}>마인크래프트</a>는 1개에 나왔어요.
            집 한 채는 AI 한 곳, 창문 한 칸은 답변 하나예요. 새 측정 결과가 나오면 같은 질문에서도 다른 게임이 더 많이 나올 수 있어요.</p>
          <a class="text-link" href="/duo">비교할 게임 고르기 ${icon('arrow', 16)}</a>
          <details><summary>두 게임 중 하나를 어떻게 고르나요?</summary>
            <p>두 사람이 함께할 수 있는 PC 게임 중, 두 질문 이상에 모두 등장한 게임끼리 비교해요. 말풍선의 문장은 상황에 맞춰 쓴 표현이에요. 실제 질문은 결과에서 ‘실제로 어떤 질문을 했나요?’를 누르면 보여요.</p>
            <p>친구가 한 말에 해당하는 질문에서 더 자주 나온 게임을 골라요. 횟수가 같으면 두 사람이 직접 정할 수 있어요. 미션은 THE ONE에서 제안해요. 게임 구매나 기기 사양 확인, 미션 완료 처리는 직접 해 주세요.</p>
            <a href="/duo#pairs" class="text-link">이번 주에 추천이 뒤집힌 경우 ${icon('right',16)}</a>
          </details>
          <details><summary>친구가 초대를 수락했는지 어떻게 아나요?</summary>
            <p>초대장에 두 사람이 모였다는 안내가 뜨면 ‘달력에 저장’을 누르세요. 내가 맡은 일과 친구가 맡은 일, 약속 시간과 메모, 초대 링크를 담은 일정 파일을 내려받을 수 있어요. 같은 브라우저에서 홈을 열면 약속이 맨 위에 남아 있어요.</p>
          </details>
        </section>
        <section id="start">
          <div class="help-welcome">
            <div><h2>어떤 게임부터 해 볼까요?</h2><p>AI가 추천한 영화, 여행지, 게임이 문제로 나와요. 가입 없이 바로 시작할 수 있어요.</p>
              <a href="/demo/arcade">${icon('play',19)} 1분 영상으로 보기</a></div>
            <img src="/arcade/aIdea.webp" width="144" height="144" alt="">
          </div>
          ${shortcuts.map(([slug, title, tip]) => `<a href="${byGame.get(slug).href}" class="help-route">
            ${cover(byGame.get(slug), true)}<span><b>${title}</b><small>${tip}</small></span>${icon('right', 18)}</a>`).join('')}
          <details><summary>친구가 코드를 보냈어요. 어디에 넣나요?</summary>
            <p><a href="/join">초대 코드 입력</a>에서 9자리 코드나 링크를 붙여 넣으세요. 2인 미션, 게임방, 취향 비교방, 약속 투표방을 모두 찾을 수 있어요. 방을 확인한 다음 참여할 수 있어요.</p>
          </details>
          <details><summary>친구를 초대하려면요?</summary>
            <p><a href="/arcade/telepathy">친구와 같은 카드 고르기</a>에서 나를 포함한 인원과 별명을 정하고 ‘초대방 만들기’를 누르세요. 링크를 보내거나 옆에 있는 친구에게 QR을 보여 주세요. 다 모이면 게임이 시작돼요.</p>
            <p>방을 나와도 화면 위쪽의 ‘내 기록’에서 다시 들어갈 수 있어요. 휴대폰에서 게임을 하다가 ‘내 기록’을 찾을 때는 사람 모양 아이콘을 누르세요.</p>
          </details>
          <details><summary>풀던 테스트나 저장한 게임은 어디 있나요?</summary>
            <p>혼자 풀던 테스트는 같은 탭에서 <a href="/arcade">오락실</a>을 열고 ‘이어서 풀기’를 누르면 돼요. 다 풀었다면 이번 주 결과와 내 고양이가 보여요.</p>
            <p>또 하고 싶은 게임은 책갈피를 누르세요. <a href="/arcade#games">게임 찾기</a>에서 ‘저장’을 켜면 모아 볼 수 있어요.</p>
          </details>
        </section>
        <section id="method">
          <h2>AI 추천 1/24는 무슨 뜻인가요?</h2>
          <p>GenRank.com은 매주 AI 서비스 6개에 같은 질문을 해요. THE ONE은 GenRank API로 최근 4주간의 답변을 모아요. 그래서 질문 하나에 답변이 24개씩 있어요.</p>
          ${aiList(catalogReport(catalog).models.map((m) => m.name))}
          <p>영화 한 편이 답변 24개 중 한 번만 나왔다면 <strong>1/24</strong>예요. 한 답변에 여러 영화가 나올 수 있고, 같은 영화도 질문에 따라 횟수가 달라져요. 영화의 관객 수나 평점과는 관계가 없어요.</p><p>화면에 적힌 기준일은 답변을 모은 4주 중 마지막 주가 시작된 날이에요.</p>
          <a class="text-link" href="/arcade#evidence">실제 질문과 답변 비교하기 ${icon('right', 16)}</a>
          <details><summary>취향 테스트 점수는 어떻게 정하나요?</summary>
            <p>두 보기 중 AI가 덜 추천한 쪽을 고르면 점수가 올라가요. 두 보기의 추천 비율 차이가 클수록 점수에 더 크게 반영돼요. 이 점수와 어떤 주제에서 무엇을 골랐는지에 따라 24종 중 한 마리가 나와요. 결과에서 내가 고른 답과 AI별 추천 횟수를 다시 볼 수 있어요.</p>
            <a href="/types" class="text-link">고양이 24종 보기 ${icon('right',16)}</a>
          </details>
        </section>
        <section id="points"><h2>도장과 포인트</h2>
          <p>처음 오면 게임에서 쓸 수 있는 포인트 500 NC를 받아요. 돈으로 사거나 팔 수 없고 다른 사람에게 줄 수도 없어요. 잔액이 50 NC보다 적으면 하루 한 번 300 NC를 받을 수 있어요. 날짜는 한국 시간 기준이에요.</p>
          <p>게임마다 첫판을 끝내면 도장을 하나씩 받아요. 지금까지 모은 도장과 다음에 받을 선물은 ‘내 기록’에서 볼 수 있어요.</p>
          <dl class="help-rewards">${stampBonuses.map(([n, badge, nc]) => `<div><dt>도장 ${n}개</dt><dd>${badge}</dd><dd>${nc ? nc.toLocaleString('ko-KR') + ' NC' : '희귀 팩 1개'}</dd></div>`).join('')}</dl>
          <button class="secondary" type="button" data-open-pass aria-haspopup="dialog">${icon('pass',17)} 내 기록 보기</button>
        </section>
        <section id="plan"><h2>친구와 약속 잡기</h2><ol class="help-steps">
          <li>${face(0)}<div><h3>무엇을 하고 싶은지 골라요.</h3><p>수족관에 가고 싶다면 그 이유도 골라 보세요. 실내여서일 수도, 아이와 가기 좋아서일 수도 있죠. 떠오르는 장소가 없다면 이유만 골라도 돼요.</p></div></li>
          <li>${face(1)}<div><h3>초대 링크를 보내요.</h3><p>다 모이면 각자 고른 조건에서 AI가 공통으로 추천한 장소를 보여 줘요. 아무도 먼저 말하지 않은 곳도 찾을 수 있어요.</p></div></li>
          <li>${face(2)}<div><h3>모두가 동의하면 약속이 정해져요.</h3><p>가기 어려운 곳은 빼고 원하는 곳에 투표하세요. 한 곳으로 정하기 어렵다면 두 번에 걸쳐 갈 곳을 고를 수도 있어요.</p></div></li>
        </ol>
        <div class="row"><a href="/new" class="primary">약속 만들기 ${icon('arrow',17)}</a><a href="/explore" class="secondary">후보 둘러보기</a></div>
        <details><summary>어떤 후보가 먼저 나오나요?</summary>
        <p>GenRank API에서 한국어로 수집한 전국 자료 중 가장 최근에 집계가 끝난 주를 찾아요. 그 주에 답한 AI의 최근 4주간 답변을 모아요. 예를 들어 ‘수족관’을 검색하면 AI가 수족관을 추천했던 질문만 고를 수 있어요.</p>
        <p>두 사람이 같은 조건을 골라도 그 조건은 한 번만 세요. 누구의 조건도 묻히지 않도록 추천 비율이 가장 낮은 조건부터 비교해요.</p><p>예를 들어 두 조건에서 각각 40%씩 추천받은 영화가 90%와 10%를 받은 영화보다 앞에 나와요. 비율이 모두 같으면 모든 조건에서 그 영화를 추천한 AI가 많은 순으로, 그마저 같으면 이름순으로 보여 드려요.</p>
        </details>
        <details><summary>조건이 다르면 어떻게 두 번으로 나누나요?</summary>
        <p>각자 고른 조건이 두 번 중 적어도 한 번은 맞도록 짝을 지어요. 두 번 다 맞는 조건이 많은 조합부터 보여 드려요. 개수가 같으면 추천 비율이 낮은 조건부터 비교해요. 누군가 뺀 후보나 인원 제한 때문에 함께 할 수 없는 게임은 두 번 다 제외해요.</p>
        <p>‘두 번 다 지킬 조건’을 바꿔 보면 이번에 빠진 이유가 다음번에 어떻게 들어가는지 알 수 있어요. 모임에서 두 후보와 순서까지 모두 동의하면 두 약속이 함께 확정돼요. 관람 등급이나 접근성처럼 꼭 지켜야 하는 조건은 직접 확인해 주세요.</p>
        <a class="text-link" href="/discover">이번 주 조건별 결과와 계산 근거 보기 ${icon('right', 16)}</a>
        </details>
        <details><summary>공통 후보가 없을 때는요?</summary><p>모든 이유에서 언급된 후보가 없으면 빠진 이유가 가장 적은 후보를 보여줘요. 한 사람의 이유를 바꿔도 괜찮다면, 다른 사람의 의견을 그대로 두고 공통 후보가 생기는 질문을 찾아요. 처음 제안한 이름이 있으면 그 이름이 나온 질문만 남겨요. 두 질문에서 겹치는 후보의 언급 비율이 비슷할수록 먼저 제시해요. 적용은 본인이 결정합니다.</p><p>언급은 추천의 단서예요. 상영 여부, 영업시간, 요금, 접근성은 방문 전에 확인해 주세요. AI 답변에 섞인 일부 플랫폼과 결제 수단은 제외합니다.</p>
        <a class="text-link" href="/try/outing?case=night">야경과 박물관, 두 의견을 맞춰 보기 ${icon('right', 16)}</a>
        </details>
        <details><summary>PC 게임은 인원에 맞춰 보여 주나요?</summary><p>PC 게임은 별도 확인한 함께 플레이할 수 있는 최대 인원을 적용해요. 각 게임에 표시한 모드와 서버를 기준으로 해요. 다른 모드의 한도는 다를 수 있어요. 인원 정보가 없는 게임은 공통 후보에서 보류해요.</p>
        <a class="text-link" href="https://www.genrank.com/methodology?hl=ko" ${ext}>GenRank.com 측정 방법 ${icon('open', 15)}</a></details></section>
        <section id="privacy"><h2>저장과 공유 범위</h2>
        <details><summary>이름과 게임 기록은 어디에 남나요?</summary>
        <p>가입하지 않아도 기록을 다시 볼 수 있도록 이 브라우저에 무작위로 만든 번호를 남겨요. 서버에는 이 번호와 함께 별명, 취향 테스트 결과, 도장, 포인트와 모은 카드를 저장해요. 사이트 데이터를 지우면 기록을 다시 찾을 수 없어요.</p><p>별명과 점수는 주간 순위표에 공개될 수 있어요. 실명이나 연락처는 쓰지 마세요.</p>
        <p>게임 책갈피는 이 브라우저에만 남아요. 약속을 잡으려고 저장한 장소나 작품은 고른 질문과 함께 서버에 남아요. <a href="/explore#shortlist">저장 목록</a>에서 뺄 수 있어요. 주말 약속 찾기에서 이름이나 초성을 입력하면 이 브라우저에서만 검색해요.</p>
        </details>
        <details><summary>2인 미션 초대장과 엽서의 QR은 어떻게 다른가요?</summary>
          <p>초대 링크와 초대장의 QR을 받은 사람은 시간과 메모, 두 사람의 역할과 완료 표시를 볼 수 있어요. 먼저 수락한 한 명만 함께할 수 있어요. 초대를 보낸 사람이 ‘초대와 기록 삭제’를 누르거나 초대한 지 21일이 지나면 더 이상 열리지 않아요. 연락처나 비밀번호는 메모에 적지 마세요.</p>
          <p>엽서의 QR은 누구나 다시 해 볼 수 있는 공개 질문으로 이어져요. 두 게임과 질문, 측정 주는 같아도 기존 약속과 메모, 참여 기록은 열리지 않아요. 측정 자료가 보관 기간을 지나면 이번 주 게임을 새로 고를 수 있어요.</p>
        </details>
        <details><summary>취향 테스트를 공유하면 무엇이 보이나요?</summary><p>풀던 답은 이 탭에 남아요. 페이지를 새로 열거나 홈으로 돌아가도 같은 탭에서 이어서 풀 수 있어요. 결과 링크를 보내면 받은 사람이 내가 고른 답 12개를 모두 볼 수 있어요. 이미지로 저장한 카드의 QR 코드를 찍으면 캐릭터 소개만 나와요.</p>
        <p>같은 주에 푼 결과끼리만 비교할 수 있어요. 친구가 보낸 결과를 열어 비교해도 친구에게 내 답이 전송되지는 않아요. 공유하려면 ‘친구에게 내 답 보내기’를 누르세요.</p><p>취향 비교방은 21일 동안 열려요. 링크를 아는 사람은 방에 올린 별명과 테스트 결과를 볼 수 있어요.</p>
        </details>
        <details><summary>초대 링크로 들어오면 무엇을 볼 수 있나요?</summary><p>게임 초대방은 7일간 열려요. 친구와 쓸 이름은 서로 알아볼 수 있는 별명으로 정해 주세요.</p><p>회원 가입과 실명 입력은 없어요. 초대 링크를 아는 사람은 모임 이름과 주제, 인원, 참여 현황을 보고 빈자리에 참여할 수 있어요. 링크는 함께 정할 사람에게만 보내세요. 모두 모이면 참여자에게 이유 목록과 후보별 동의 수를 보여 줘요. 소수의 모임에서는 선택을 추측할 수 있어요.</p>
        <p>모임 이름은 선택 사항이에요. 연락처나 민감한 정보는 적지 마세요. 모임 안에서는 참여자만 정한 약속 시간을 볼 수 있어요.</p>
        </details>
        <details><summary>다른 기기에서도 모임에 들어갈 수 있나요?</summary><p>브라우저에 모임 코드와 참여 권한을 저장해요. 시크릿 모드 종료, 저장소 삭제, 다른 브라우저로 이동 시 기존 권한을 되찾을 수 없어요. 한자리에 있다면 ‘한 기기로 돌아가며 고르기’를 사용해 보세요. 이때는 모임을 따로 만들지 않아요. 각자 고른 조건은 주소에, 정한 장소와 시간은 이 탭의 방문 기록에 남아요.</p>
        </details>
        <details><summary>저장한 약속과 날짜도 공유되나요?</summary><p>두 번의 약속을 저장하면 당시 두 후보와 조건, 인원, 기준일, 모두 동의했는지와 약속 시간, 실제로 만났는지가 이 브라우저에 남아요. 약속 시간을 바꾸면 다시 저장해 주세요. 모임 만료와 별개로 유지되고 <a href="/mine">내 모임</a>에서 삭제할 수 있어요. 공유 링크를 받으면 두 후보의 순서, 인원, 조건, 기준일, 약속을 정했는지와 만났는지를 볼 수 있어요. ‘시간 포함 공유’를 누르면 정해 둔 약속 시간도 볼 수 있어요. 링크는 모임이 끝나도 열릴 수 있으니 함께할 사람에게만 보내세요.</p>
        </details>
        <details><summary>약속 투표방은 언제 사라지나요?</summary><p>모임은 기본 7일간 유지돼요. 두 약속을 확정한 새 모임은 합의한 날부터 21일간 유지돼요. 둘째 약속이 더 늦으면 끝난 다음 날까지 연장해요. 연장된 날짜를 당기거나 지워도 최소 하루 동안은 확인할 수 있어요. 모임 이름, 의견, 제외, 동의, 약속 시간과 참여 권한은 서버에서 만료 후 한 시간 안에 정리해요. 만든 사람은 언제든 모임을 삭제할 수 있어요. 개인 의견과 검색어를 GenRank에 보내지 않아요. 공개 예시 링크에 담은 의견은 링크를 가진 사람이 볼 수 있어요.</p></details></section>
        <section id="credits"><h2>데이터와 제작 도구</h2>
        <p><a href="https://www.genrank.com/data/api" ${ext}>GenRank API</a>로 AI가 추천한 항목과 횟수를 받았어요. 같은 답변에 두 영화가 함께 등장한 횟수는 THE ONE에서 셌어요. 게임에 몇 명이 함께할 수 있는지는 제작사와 스토어 안내에서 확인했어요.</p>
        <p>ChatGPT와 Codex로 기획을 다듬고 화면, 데이터 처리, 서버, 테스트와 문서를 개발했습니다. OpenAI 이미지 생성 도구로 영화 퀴즈의 고양이 세 마리, 2인 미션의 두 고양이와 마을, 오락실의 밤하늘, 게임 표지 24장, 취향 캐릭터 24종, 질문별 고양이 12종, 주제별 아이콘과 영화관 일러스트를 만들었습니다. 영화 편지의 기획과 화면 구성, 영화 퀴즈에서 친구가 답을 보낸 뒤의 흐름을 다듬을 때 Claude Fable 5.2의 의견을 참고했습니다. 이전 버전 이견일치의 코드와 화면 검토에는 Claude Code의 Claude Opus 5.6을 사용했습니다.</p>
        <p><a href="/demo/ticket">영화 편지</a>는 ${ticketFilm.week} 기준 4주간의 GenRank API 자료를 바탕으로 만들었습니다. 실제 화면에 코드로 그린 바닷가 풍경을 더했고, 편지와 답장은 촬영을 위해 썼습니다. 해설에는 ElevenLabs의 Yoori 음성을, 음악과 파도 소리, 종이 효과음에는 OpenAI Sound를 사용했습니다.</p>
        <p><a href="/demo">영화 퀴즈</a>와 <a href="/demo/duo">2인 미션</a>은 ${quizFilm.week} 기준 추천 기록과 실제 서비스 화면으로 제작했습니다. 퀴즈의 두 표는 촬영용입니다. 한국어 대화와 해설에는 ElevenLabs의 Yoori 음성을 썼습니다.</p>
        <p>기존 영상 <a href="/demo/arcade">우리 언제 한번 놀자</a>, <a href="/demo/short">과학관으로 어떻게 이겨?</a>, <a href="/demo/night">한 편만 골라야 해?</a>는 실제 게임과 약속 잡기 화면을 녹화하고, 영상에 맞춰 만든 3D 고양이와 소품을 더해 편집했습니다. 참여자 이름과 선택은 시연용입니다. AI 추천 횟수는 <a href="${source()}" ${ext}>GenRank.com</a>의 ${filmWeek} 기준 자료입니다.</p>
        <p>영화 편지에는 고운바탕을 썼어요. <a href="/arcade/cinema-license.txt">고운바탕 저작권과 이용 조건</a></p>
        <p>화면 구성에는 daisyUI, 아이콘에는 Lucide와 Lobe Icons를 사용했어요. AI 로고는 답변의 출처를 구별하기 위한 표시예요. 각 상표의 권리는 해당 회사에 있어요. <a href="/vendor/licenses.txt">오픈소스 라이선스</a></p>
        <p>한국어 대화와 해설은 ElevenLabs 합성 음성입니다. 기존 영상에서 별이는 Yooni, 하늘은 Taek, 엄마는 Silver, 해설은 Eunji의 목소리를 사용했습니다. 효과음과 배경 음악은 OpenAI Sound로 제작했습니다. 각 영상에서 한국어 자막을 켜거나 대본과 장면 설명을 볼 수 있습니다.</p>
        <p>화면 글꼴은 Pretendard와 <a href="/pretendard-license.txt">Pretendard의 글자를 추려 만든 Differ UI</a>입니다.</p></section>
      </div>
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
    <div class="actions"><a href="/new/${t.key}" class="btn solid">${icon('plus', 18)} 모임 만들기</a><a class="btn line" href="/try/${t.key}">혼자 먼저 해 보기</a></div>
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
function movieChallenge(quiz, suffix, create = false) {
  const { name, slug } = quiz.anchor
  return `<a class="btn solid" href="${filmPath(slug)}${suffix}">〈${h(name)}〉 퀴즈 풀기 ${icon('arrow', 16)}</a>
    ${create && !suffix ? `<a class="btn line" href="/film?title=${encodeURIComponent(slug)}">이 영화로 문제 내기</a>` : ''}`
}
function letterLink(topic, suffix, field, slug) {
  if (suffix || topic.key !== 'movie') return ''
  const pair = ticketDeck(topic).pairs.find((p) => p[field].some((row) => row.slug === slug))
  return pair ? `<a class="btn line" href="${ticketPath(pair)}">${field === 'movies' ? '이 영화로' : '이 질문으로'} 편지 쓰기 ${icon('arrow', 16)}</a>` : ''
}
function questionPage(t, q, suffix = '') {
  const quiz = t.key === 'movie' && filmBook(t).list.find((p) => p.sheet.q.slug === q.slug)
  const observation = quiz && appearanceNote(t, quiz.sheet)
  const duo = !suffix && t.key === 'game' && duoStudy(t).pairs.find((p) => p.rows.some((r) => r.q.slug === q.slug))
  const examples = [...t.people.values()]
    .filter((e) => e.signals.has(q.slug))
    .sort((a, b) => b.signals.get(q.slug).n - a.signals.get(q.slug).n)
  return {
    path: '/q/' + q.slug,
    ...(observation ? { zoneStyle: 'film' } : {}),
    art: t.key,
    title: q.text,
    desc: quiz ? `${t.week} 기준으로 AI 여섯 곳의 답변 24개를 모았어요. 〈${quiz.anchor.name}〉 퀴즈를 풀고 ‘${q.label}’을 물었을 때 함께 추천된 영화와 추천 횟수를 확인해 보세요.`
      : `${q.label} 조건으로 ${examples
      .slice(0, 3)
      .map((e) => e.name)
      .join(', ')} 등이 나온 이유를 보고 다른 사람의 의견과 겹치는지 확인해 보세요.`,
    body: `<div class="narrow">
    ${secondaryHeader(t, q.text, quiz
      ? `AI 여섯 곳의 답변 24개를 모았어요. 그중 ${quiz.anchor.n}개에 〈${quiz.anchor.name}〉${endsInConsonant(quiz.anchor) ? '이' : '가'} 나왔어요.`
      : '‘' + q.label + '’에 연결된 질문이에요.', '/topic/' + t.key + suffix)}
    ${q.category ? categoryLink(q.category, suffix) : ''}${sourceLine(t, 'q', q.slug)}<div class="actions">
    ${quiz ? movieChallenge(quiz, suffix) : ''}
    ${letterLink(t, suffix, 'questions', q.slug)}
    ${duo ? `<a class="btn line" href="${duoPath(duo)}?q=${encodeURIComponent(q.slug)}">이 질문으로 2인 미션 보기 ${icon('arrow',16)}</a>` : ''}
    <a class="btn ${quiz ? 'line' : 'solid'}" href="/new/${t.key}?q=${q.slug}">이 질문으로 모임 만들기 ${icon('arrow', 16)}</a>
    <a class="btn line" href="/try/${t.key}?q=${q.slug}">다른 의견과 합쳐 보기</a></div>
    ${observation || ''}
    <h2>이 질문에 나왔던 ${h(t.unit)}</h2><p class="hint">${quiz ? '지난 4주 동안 이 영화가 나온 답변 수예요. 제목을 누르면 어떤 질문에 이 영화가 나왔는지 볼 수 있어요.' : '최근 4주 답변의 언급 횟수예요. 이름을 누르면 그 후보를 언급한 질문을 볼 수 있어요.'}</p>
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
  const quiz = t.key === 'movie' && filmBook(t).pool.get(e.slug)?.[0]
  const comparison = !suffix && scoreComparison(t, e)
  const scored = comparison?.contrast
  const reasons = t.questions.filter((q) => e.signals.has(q.slug))
  const order = scored ? [comparison.high.q, comparison.low.q, ...reasons.filter((q) =>
    q !== comparison.high.q && q !== comparison.low.q)] : reasons
  return {
    path: entityUrl(t, e),
    art: t.key,
    title: quiz ? e.name + ' · AI 추천 기록과 영화 퀴즈' : e.name + ' · ' + t.name + '에서 고른 이유',
    desc: quiz ? `〈${quiz.anchor.name}〉 추천 기록 · ${t.week} 기준. ‘${quiz.sheet.q.label}’에 대한 AI 답변 24개 중 ${quiz.anchor.n}개에 나왔어요. 함께 나온 영화로 퀴즈를 풀거나 친구에게 문제를 내 보세요.`
      : `${e.name} 관련 ${t.name} 질문 ${reasons.length}개와 최근 4주간의 언급 근거예요. ${reasons
      .slice(0, 3)
      .map((q) => q.label)
      .join(', ')} 중 내 의견을 골라 보세요.`,
    body: `<div class="narrow">
    ${secondaryHeader(t, e.name, quiz
      ? `‘${quiz.sheet.q.label}’을 물었을 때 AI 답변 24개 중 ${quiz.anchor.n}개에 나왔어요.`
      : `최근 4주 동안 질문 ${reasons.length}개에 대한 AI 답변에 나왔어요.`, '/topic/' + t.key + suffix)}
    ${sourceLine(t, 'e', e.slug)}<div class="actions">${quiz ? movieChallenge(quiz, suffix, true) : ''}
      ${letterLink(t, suffix, 'movies', e.slug)}${actionLink(t, e)}
      ${!suffix && t.key === 'game' && duoStudy(t).pairs.some((p) => p.first === e || p.second === e)
        ? `<a class="btn solid" href="/duo?game=${encodeURIComponent(e.slug)}#choose">친구와 할 미션 고르기 ${icon('arrow',16)}</a>` : ''}
      ${scored ? `<a class="text-link" href="${h(scoreGuideUrl(comparison))}">친구와 같은 카드 고르기 ${icon('right', 15)}</a>` : ''}</div>
    ${scored ? `<h2>어떤 질문에서 몇 점일까요?</h2>
      <p>둘 다 이 카드를 골랐을 때 받는 점수예요. AI가 적게 추천할수록 점수가 높아요.</p>` : quiz ? '<h2>어떤 질문에 이 영화가 나왔나요?</h2>' : '<h2>어떤 점이 마음에 드나요?</h2>'}
    <div class="list">${order
      .map((q) => {
        const s = e.signals.get(q.slug)
        return `<article><a href="/q/${q.slug}${suffix}"><b>${h(scored ? q.text || q.label : q.label)} ${icon('right', 16)}</b><small>${scored ? 'AI 추천 ' : ''}${s.n} / ${s.d}회${scored ? ' · 둘이 고르면 ' + linkPoints(s) + '점' : ''}</small></a>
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
  if (path === '/arcade' || (path === '/' && ['zone', 'quick', 'saved', 'day'].some((q) => params.has(q)))) return lobby(catalog)
  if (path === '/' || route === 'reel') {
    const page = reelPage(catalog.movie, path, latest !== catalog.movie.week ? suffix : '')
    if (page) return page
  }
  if (path === '/ticket') return ticketPage(catalog.movie)
  if (path === '/ticket/mail') return mailPage()
  if (route === 'ticket' && parts.length === 2 && /^[a-f0-9]{16}$/.test(key)) return ticketPage(catalog.movie, key)
  if (path === '/film') return filmMaker(catalog.movie, params)
  if (route === 'film' && parts.length === 2) {
    const quiz = filmPage(catalog.movie, decodeURIComponent(key), latest && latest !== catalog.movie.week ? suffix : '')
    if (quiz) return quiz
  }
  if (path === '/duo/start') return {
    path, arcade: true, zoneStyle: 'duo', script: 'duo', coverFile: 'duo-start',
    title: '친구와 할 PC 게임과 역할 정하기 · ' + catalog.game.week,
    desc: '두 가지 게임 중 친구의 조건에 더 잘 맞는 게임을 골라 보세요. 실제로 게임을 할 때 누가 어떤 일을 맡을지도 정할 수 있어요.',
    body: `<div class="arcade-wrap fq-duo">${duoIntro(catalog.game)}</div>`,
  }
  if (path === '/duo') return duoIndex(catalog.game, params, extra.previousGame)
  if (route === 'duo' && parts.length === 2 && /^[23456789ABCDEFGHJKMNPQRSTUVWXYZ]{9}$/.test(key))
    return duoInvite(key)
  if (route === 'duo' && parts.length === 3) {
    const result = duoResultPage(catalog.game, decodeURIComponent(key), decodeURIComponent(slug), params, latest && latest !== catalog.game.week ? suffix : '')
    return result || errorPage()
  }
  if (route === 'arcade' && (parts.length === 2 || (parts.length === 3 && slug)))
    return gamePage(catalog, key, slug, { selection: params.get('card'), archive: extra.scoreArchive }) || errorPage()
  if (path === '/weekend') return weekendHome(catalog)
  if (path === '/quiz') return quizPage(catalog, params)
  if (path === '/types') return typesPage(catalog, stats)
  if (route === 'type' && parts.length === 2)
    return codes.some((t) => t.slug === key)
      ? codePage(catalog, key, params, stats, getReactions)
      : typePage(catalog, key, params, stats, getReactions)
  if (path === '/explore') return explorePage(catalog, params, getReactions)
  if (route === 'crew' && parts.length === 2 && /^[23456789ABCDEFGHJKMNPQRSTUVWXYZ]{9}$/.test(key))
    return crewPage(catalog, key)
  if (path === '/discover') return discoveries(catalog)
  if (path === '/about') return about(catalog)
  const screening = films.find((film) => film.path === path)
  if (screening) return demonstration(screening)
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
      r: '함께할 모임에 초대받았어요',
    }[route]
    const desc = {
      new: (t?.title || '') + ' 2~6명이 초대 링크나 한 기기로 의견을 모아 보세요.',
      mine: '이 브라우저에서 참여한 모임을 이어서 확인하세요.',
      join: '친구에게 받은 아홉 자리 초대 코드를 입력하세요.',
      r: '원하는 걸 하나만 골라주세요. 모두의 의견이 모이면 함께 결정해요.',
    }[route]
    const prepared = route === 'new' && t ? topicView(t, [params.get('id')]) : null
    const size = [2, 3, 4, 5, 6].includes(+params.get('size')) ? +params.get('size') : 3
    return {
      path,
      title: name,
      desc,
      art: route === 'r' ? 'room' : t?.key,
      private: route === 'mine' || route === 'r',
      body: `<div class="narrow" id="flow" data-page="${route}" data-topic="${t?.key || ''}">${route === 'join' ? joinForm() : route === 'new' ? sizeForm(prepared, size, '', params) : secondaryHeader(t, name, desc) + '<div class="loader" role="status">불러오는 중…</div>'}
      ${prepared ? stateFor('new-data', prepared) : ''}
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
    ...programmeFor(catalog.movie).keys(),
    '/arcade',
    '/weekend',
    '/quiz',
    '/types',
    '/explore',
    '/discover',
    ...films.map((film) => film.path),
    '/about',
    '/new',
    '/topics',
    '/join',
  ])
  paths.add('/ticket')
  for (const pair of ticketDeck(catalog.movie).pairs) paths.add(ticketPath(pair))
  paths.add('/film')
  for (const quiz of filmBook(catalog.movie).list) paths.add(filmPath(quiz.anchor.slug))
  paths.add('/duo/start')
  paths.add('/duo')
  for (const pair of duoStudy(catalog.game).pairs) paths.add(duoPath(pair))
  for (const game of games) paths.add('/arcade/' + game.slug)
  for (const tp of [...codes, ...TYPES]) paths.add('/type/' + tp.slug)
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
  const { qs, plans, groups } = night
  const count = countPairs(plans)
  const first = groups[2].rows[0]
  return `<section class="movie-night" id="movie-night" aria-labelledby="night-title">
    <div class="night-copy">
      <h1 id="night-title">취향은 셋,<br>영화는 <span>두 편${underline}</span></h1>
      <p data-film-week="${filmWeek}">세 조건에 모두 추천된 영화는 없었어요.<br>한 주에 한 편씩 보면 <strong>${count}가지 조합</strong>으로 세 사람의 취향을 다 담을 수 있어요.</p>
      <div class="night-fact">${entitySource(first)}의 AI 추천 횟수<br>${[...qs.slice(1), qs[0]].map((q) => {
        const n = first.evidence.find((e) => e.q === q)?.n || 0
        return originalQuestion(t, q, h(reasonName(t, q)) + ' ' + n + '회')
      }).join(' · ')}</div>
      <div class="night-sources">${sourceLine(t, 'q', qs[0])}</div>
      <div class="night-links"><a class="why-link" href="#evidence">왜 두 편인가요? ${icon('down', 15)}</a><a class="vote-jump" href="#offer-order">순서 투표 ${icon('down', 15)}</a>
        <button type="button" class="text-link" data-film-calendar hidden>${icon('calendar', 17)} 일정 파일 받기</button></div>
      <span id="available-count" role="status"></span>
      <img src="/arcade/movie-night.webp" width="1536" height="1024" fetchpriority="high" alt="영화표와 팝콘을 들고 나란히 앉은 고양이 세 친구.">
    </div>
    <div class="bill-wrap">${twoDatePanel(t, qs, plans, true, 3, { family: night.family })}
      <button type="button" class="text-link" data-restore-film hidden>${icon('reset', 16)} 영상 순서로 되돌리기</button>
      <a class="change-ours" href="${tryReasons(t, qs)}">${icon('edit', 16)} ${night.family ? '우리 집' : '우리'} 취향으로 바꾸기 ${icon('right', 15)}</a>
    </div>
  </section>
  <div class="start-row"><div><h2>다 같이 정할 일이 있나요?</h2>
    <p>영화부터 나들이까지, 원하는 조건들이 겹치는 후보를 찾아요.</p></div>
    <div class="start-buttons"><a class="btn solid" href="/new">${icon('plus', 18)} 모임 만들기</a>
    <a class="btn line" href="/join">${icon('join', 18)} 초대 코드 입력</a></div>
    <a href="/explore?topic=movie" class="watch-link">다른 영화 찾기 ${icon('right', 17)}</a>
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
        <summary>‘${h(reasonName(t, unanimous.q))}’에 답한 AI ${unanimous.by.length}종이 모두 추천 ${icon('down', 15)}</summary>
        <p>${originalQuestion(t, unanimous.q, h(t.questions.find((q) => q.slug === unanimous.q).text))}</p>
        <ul>${unanimous.by.map(([name, n, d]) => `<li>${aiBadge(name, 18, name)}<b>${n}/${d}회</b></li>`).join('')}</ul>
        ${sourceLine(t, 'q', unanimous.q)}</details>`
          : ''
      }
      <p class="hint">최근 4주 AI 답변의 언급 기록이에요. 실제 관람 등급이나 ${night.family ? '가족에게' : '우리에게'} 맞는지는 따로 확인해 주세요.</p>
      ${sourceLine(t, 'e', outsider.slug)}
    </div>
    <div class="proof-groups">
      <h3>추천이 겹친 영화, 둘씩은 ${night.total}편, 셋이선 0편</h3>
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
    <p>GenRank.com에서 AI에 물어본 질문 ${count}개예요. 질문을 고르면 최근 4주간 어떤 답이 나왔는지 볼 수 있어요.</p>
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
  return `<div class="study-sources"><div>출처: GenRank.com · ${h(subjects[0].week)} 기준</div>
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
    '둘씩은 맞는데 셋이서는 어긋난 영화 취향 ' + study.triples.length + '가지 · ' + film.week + ' 기준'
  const desc = `${film.week} 기준 · 영화 질문 ${film.questions.length}개를 세 개씩 묶어 ${study.total}가지를 계산했어요. 둘씩 짝지어 보면 세 쌍 모두 영화가 겹친 조합은 ${study.pairwise}가지. 그중 ${study.triples.length}가지는 세 질문에 동시에 나온 영화가 없었어요.`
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
                )} 적용 → ${entitySource({ name: first, slug })}${count > 1 ? ' 외 ' + (count - 1) + '개' : ''} · ${h(t.week)} 기준</p>
                <a href="${tryReasons(t, changed)}">바뀐 결과 보기 ${icon('right', 14)}</a>`
              : `<span>조건을 하나만 바꿔서는 겹치는 답을 찾을 수 없어요 · ${h(t.week)} 기준</span>`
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
    desc: '링크가 중간에 잘렸거나 이번 주에 AI 추천이 달라졌어요.',
    body: `<div class="narrow">${secondaryHeader(t, '두 약속을 다시 확인해 주세요', '링크가 중간에 잘렸거나 이번 주에 AI 추천이 달라졌어요.')}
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
    : '공유한 순서대로 두 가지 제안과 AI의 추천 기록을 볼 수 있어요. 누가 어떤 답에 투표했는지는 공개하지 않아요.'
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
    ${week !== t.week ? `<p class="notice">링크를 공유한 뒤 AI 추천 기록이 바뀌었어요. 두 후보의 순서는 그대로예요. 추천 횟수는 ${h(t.week)} 기준이에요.</p>` : ''}
    ${twoDatePanel(t, qs, [pair], false, size, { mode: 'shared', step, restart, decided, receipt, schedule, originalWeek: week, discovery })}
    ${restart && !decided && !step ? `<p class="notice">투표하기 전에 이번 주에도 같은 조건으로 고를 수 있는지 확인해 주세요.</p>` : ''}
    <a class="bottom-link" href="/new/${t.key}?size=${size}">새 조건으로 ${size}명 모임 만들기 ${icon('right', 16)}</a>
    ${size === qs.length ? `<a class="bottom-link" href="${tryReasons(t, qs)}">다른 조건으로 비교하기 ${icon('right', 16)}</a>` : ''}
    </div>`,
  }
}
