import { feature, short } from './demo.js'
import { topics } from './topics.js'
import { rank, validatePick, topicView } from './match.js'
import { icon, logo, underline, spark, illustration, face } from './public/art.js'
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
} from './public/ui.js'

const brand = `<a href="/" class="brand" aria-label="이견일치 홈">${logo}이견일치</a>`
const homeDesc =
  '친구와 주말에 어디 갈지, 뭘 볼지 의견이 갈릴 때. 각자 원하는 이유를 모아 모두에게 맞는 후보를 찾고 함께 결정해요.'
export const assetVersion = '6'
function stateFor(id, value) {
  return `<script type="application/json" id="${id}">${JSON.stringify(value).replaceAll('<', '\\u003c')}</script>`
}
export function frame(page, origin) {
  const title = page.home ? '이견일치 — 의견은 달라도, 결정은 같이' : page.title + ' · 이견일치'
  const desc = page.desc || homeDesc
  const video = page.video
  const share = '/share/' + (page.art || 'home') + '.png' + (video ? '?v=' + assetVersion : '')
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
<meta name="twitter:card" content="summary_large_image">
<link rel="icon" type="image/svg+xml" href="/icon.svg">
<link rel="preload" href="/differ-ui.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="/style.css?v=${assetVersion}">
<script type="module" src="/client.js?v=${assetVersion}"></script>
</head><body>
<a class="skip" href="#main">본문으로</a>
<header class="site-header"><div class="shell">${brand}
<nav><a href="/about">이용 방법</a><a class="mine" href="/mine">${icon('users', 19)} 내 모임<span id="mine-count" hidden></span></a></nav>
</div></header>
${page.delayed ? `<aside class="delayed" role="status">최신 자료를 확인하지 못해 ${h(page.week)} 측정 주의 저장된 자료를 사용해요. 진행 중인 모임은 시작할 때의 자료를 유지해요.</aside>` : ''}
<main id="main" class="${page.home ? 'home' : 'inside'}">${page.body}</main>
<footer class="site-footer"><div class="shell"><div class="credit"><a href="${source()}" ${ext}>출처: GenRank.com ${icon('open', 13)}</a><span>${h(page.week || '')}${page.week ? ' 측정 주' : ''}</span></div>
<div><a href="/topics">주제 둘러보기</a><a href="/about#method">추천 원리</a><a href="/about#privacy">개인정보</a></div></div></footer>
<dialog id="modal" aria-labelledby="dialog-title"></dialog>
<div id="toast" role="status" aria-live="polite"></div><div id="room-status" class="sr-only" role="status"></div>
</body></html>`
}
function home(catalog) {
  return {
    home: true,
    path: '/',
    desc: homeDesc,
    body: `
    <div class="shell">
      <section class="hero">
        <div class="hero-copy">
          <h1>의견은 달라도,<br>결정은 <span>같이${underline}</span>.</h1>
          <p>주말에 어디 갈지, 오늘 뭘 볼지 고민될 때.<br>각자의 조건이 겹치는 후보를 찾아요.</p>
          <div class="hero-actions"><a class="btn solid large" href="/new">${icon('plus', 22)} 모임 만들기</a>
          <a class="btn line large" href="/join">${icon('join', 21)} 초대 코드 입력</a></div>
          <div class="hero-note">가입 없이 2~6명 <span></span><a href="/demo" class="watch-link">${icon('play', 17)} ${feature.duration}초 시연</a></div>
        </div>
        <div class="hero-art"><img src="/friends.webp" width="1536" height="1024" fetchpriority="high" alt="주황색, 노란색, 파란색 실뭉치 친구들이 서로의 실을 모아 매듭을 묶어요."></div>
      </section>
      <div id="resume" hidden></div>
      <section class="examples" aria-labelledby="try-label">
        <div class="examples-heading"><h2 id="try-label">혼자 먼저 해보기${spark}</h2>
          <span>세 사람의 의견을 바꾸면 후보도 달라져요.</span></div>
        ${topicCards(topics)}
      </section>
      ${nightStory(catalog.outing)}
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
      <div>${face(0)}<span>난 야경 보고 싶어!</span></div>
      <div><span>박물관은 어때?</span>${face(2)}</div>
    </div>
    <div><h2 id="story-title">둘 다 원하는 곳이 없다면?</h2>
      <p>‘<a href="${source('q', from.slug)}" ${ext}>${h(from.label)}</a>’ 대신 ‘<a href="${source('q', to.slug)}" ${ext}>${h(to.label)}</a>’도 괜찮다면
      <b>두 사람의 조건이 겹치는 곳이 ${alt.total}곳</b> 생겨요.</p>
      <a class="text-link" href="/try/outing?case=night">어디인지 확인하기 ${icon('arrow', 18)}</a>
      ${sourceLine(t, 'q', to.slug)}
    </div>
  </section>`
}
function demonstration(video) {
  const portrait = video === short
  const { file, duration, width, height, transcript } = video
  const title = portrait ? '게임을 바꾸면 되지!' : '셋이서 2인용 게임을?'
  const version = portrait ? '세로 광고' : '시연 영상'
  const other = portrait
    ? ['/demo', `본편 ${feature.duration}초 보기`]
    : ['/demo/short', `세로 ${short.duration}초 보기`]
  const poster = `/share/${file}.png?v=${assetVersion}`
  return {
    path: portrait ? '/demo/short' : '/demo',
    title: title + ' · ' + version,
    video,
    art: file,
    desc: `“그럼… 나 빠질게.” 첫 제안은 2인용 게임, 모인 친구는 셋. 모두 함께할 게임을 찾는 이견일치의 ${duration}초 ${version}입니다.`,
    body: `<div class="demo-wrap${portrait ? ' portrait' : ''}">
      <div class="demo-title"><h1>${title}</h1>
        <p>${duration}초 · 한국어 음성 및 자막</p>
        <a class="watch-link" href="${other[0]}">${icon('play', 16)} ${other[1]}</a>
      </div>
      <div class="demo-player">
        <video controls playsinline preload="metadata" poster="${poster}" width="${width}" height="${height}" aria-label="세 친구가 함께할 PC 게임을 정하는 이견일치 ${version}" aria-describedby="demo-description">
          <source src="/${file}.mp4?v=${assetVersion}" type="video/mp4">
          <source src="/${file}.webm?v=${assetVersion}" type="video/webm">
          <track kind="captions" label="한국어" srclang="ko" src="/${file}.ko.vtt?v=${assetVersion}">
          <a href="/${file}.mp4">${version} 열기</a>
        </video>
        <button type="button" class="play-cover" data-action="play-film" aria-label="${duration}초 ${version} 재생" hidden><span></span></button>
      </div>
      <div class="demo-meta"><a href="${source('q', 'gaming-pc-best-general-2')}" ${ext}>출처: GenRank.com · 2026-12-20 측정 주 ${icon('open', 13)}</a>
        <span class="demo-downloads">MP4 내려받기
          <a href="/demo.mp4?v=${assetVersion}" download="이견일치-시연.mp4">가로 ${feature.duration}초</a>
          <a href="/demo-short.mp4?v=${assetVersion}" download="이견일치-세로.mp4">세로 ${short.duration}초</a>
        </span>
      </div>
      <div class="actions"><a class="btn solid" href="/try/game">직접 해보기 ${icon('arrow', 17)}</a><a class="btn line" href="/new">모임 만들기</a></div>
      <p class="hint center film-note">촬영 후 플레이 인원을 확인한 게임이 늘었어요. 지금 찾으면 후보 수가 달라질 수 있어요.</p>
      <details class="extra" id="script"><summary>영상 대본과 장면 설명 ${icon('down', 17)}</summary>
        <p id="demo-description">세 친구가 함께할 게임을 정합니다. 각 장면의 시간을 누르면 그 부분부터 재생돼요.</p>
        ${transcript}
        <p>실제 서비스에서 서로 다른 브라우저로 참여한 화면에 대화와 그림, 터치 표시를 더했습니다. 촬영용 모임은 종료됐어요. 측정 주에 따라 실제 결과는 달라질 수 있어요.</p>
        <p><a href="/${file}.ko.vtt?v=${assetVersion}" download="이견일치-${portrait ? '세로' : '본편'}.ko.vtt">한국어 자막 내려받기</a> · <a href="/about#credits">제작 도구와 데이터</a></p>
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
    <div class="actions"><a href="/new" class="btn solid">모임 만들기 ${icon('arrow')}</a><a href="/demo" class="btn line">${icon('play', 17)} ${feature.duration}초 시연 보기</a></div></section>
    <section id="method"><h2>누구의 이유도 빠지지 않도록</h2>
    <p>GenRank.com은 여러 AI 서비스에 같은 질문을 매주 묻습니다. 이견일치는 API에서 한국어 전국 측정이 끝난 최신 주를 확인하고, 그 주에 참여한 AI의 최근 4주 답변을 모아요. 제안 이름을 검색하면 그 후보가 실제로 언급된 질문만 이유로 연결해요.</p>
    <p>같은 질문은 한 번만 세요. 세 사람이 영화를 볼 때 두 사람이 같은 취향이어도 나머지 한 사람의 이유는 그대로 남아요. 각 질문의 언급 비율을 낮은 순서부터 비교해요. 가령 두 이유에서 각각 90%와 10%인 후보보다 40%와 40%인 후보가 앞서요. 동률이면 모든 질문에서 이 후보를 언급한 AI의 수, 다음은 이름순이에요.</p>
    <p>모든 이유에서 언급된 후보가 없으면 빠진 이유가 가장 적은 후보를 보여줘요. 한 사람의 이유를 바꿔도 괜찮다면, 다른 사람의 의견을 그대로 두고 공통 후보가 생기는 질문을 찾아요. 처음 제안한 이름이 있으면 그 이름이 나온 질문만 남겨요. 두 질문에서 겹치는 후보의 언급 비율이 비슷할수록 먼저 제시해요. 적용은 본인이 결정합니다.</p><p>언급은 추천의 단서예요. 상영 여부, 영업시간, 요금, 접근성은 방문 전에 확인해 주세요. AI 답변에 섞인 일부 플랫폼과 결제 수단은 제외합니다.</p>
    <a class="text-link" href="/try/outing?case=night">야경과 박물관, 두 의견을 맞춰 보기 ${icon('right', 16)}</a>
    <p>PC 게임은 별도 확인한 함께 플레이할 수 있는 최대 인원을 적용해요. 각 게임에 표시한 모드와 서버를 기준으로 해요. 다른 모드의 한도는 다를 수 있어요. 인원 정보가 없는 게임은 공통 후보에서 보류해요.</p>
    <a class="text-link" href="https://www.genrank.com/methodology?hl=ko" ${ext}>GenRank.com 측정 방법 ${icon('open', 15)}</a></section>
    <section id="privacy"><h2>누가 무엇을 볼 수 있나요?</h2>
    <p>회원 가입과 실명 입력은 없어요. 초대 링크를 아는 사람은 모임 이름과 주제, 인원, 참여 현황을 보고 빈자리에 참여할 수 있어요. 링크는 함께 정할 사람에게만 보내세요. 모두 모이면 참여자에게 이유 목록과 후보별 동의 수를 보여 줘요. 소수의 모임에서는 선택을 추측할 수 있어요.</p>
    <p>모임 이름은 선택 사항이에요. 연락처나 민감한 정보는 적지 마세요. 정한 약속 시간은 참여자만 볼 수 있어요.</p>
    <p>브라우저에 모임 코드와 참여 권한을 저장해요. 시크릿 모드 종료, 저장소 삭제, 다른 브라우저로 이동 시 기존 권한을 되찾을 수 없어요. 한자리에 있다면 ‘한 기기로 돌아가며 고르기’를 사용해 보세요. 이때는 별도의 모임을 만들지 않아요. 함께 고른 의견은 주소에, 결정과 약속 시간은 이 탭의 방문 기록에 남습니다.</p>
    <p>모임은 생성 7일 후 만료돼요. 모임 이름, 의견, 제외, 동의, 약속 시간과 참여 권한은 서버에서 만료 후 한 시간 안에 정리해요. 만든 사람은 언제든 모임을 삭제할 수 있어요. 개인 의견과 검색어를 GenRank에 보내지 않아요. 공개 예시 링크에 담은 의견은 링크를 가진 사람이 볼 수 있어요.</p></section>
    <section id="credits"><h2>만든 도구와 데이터</h2>
    <p>출처: <a href="https://www.genrank.com/data/api" ${ext}>GenRank.com</a>. 이견일치의 질문별 교차 결과는 이 서비스가 계산합니다. 게임 인원 정보는 각 후보에 연결한 제작사와 스토어 안내를 참고했어요.</p>
    <p>ChatGPT와 Codex로 기획을 다듬고 화면, 데이터 처리, 서버, 테스트와 문서를 개발했습니다. OpenAI 이미지 생성 도구로 실뭉치 일러스트를 만들었습니다.</p>
    <p><a href="/demo#script">시연 영상</a>은 실제 서비스에서 촬영했습니다. ChatGPT와 Codex로 대본을 쓰고 캐릭터 애니메이션과 자막을 제작해 화면과 소리를 편집했습니다. ElevenLabs로 내레이션(Eunji), 세 친구의 대사(주황 Yongkwang, 노랑 Yeonmi, 파랑 Jay), 배경 음악과 효과음을 만들었습니다.</p>
    <p>화면 글꼴은 <a href="/pretendard-license.txt">Pretendard의 글자를 추려 만든 Differ UI</a>입니다.</p></section>
  </div>`,
  }
}
function topicPage(t) {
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
    <div class="list">${qs
      .map(
        (
          q
        ) => `<article><a href="/q/${q.slug}"><small>${h(q.label)}</small><b>${h(q.text)} ${icon('right', 16)}</b></a>
    ${sourceLine(t, 'q', q.slug)}</article>`
      )
      .join('')}</div>${sourceLine(t, 'c', qs[0].category)}</div>`,
  }
}
function questionPage(t, q) {
  const examples = [...t.people.values()]
    .filter((e) => e.signals.has(q.slug))
    .sort((a, b) => b.signals.get(q.slug).n - a.signals.get(q.slug).n)
    .slice(0, 10)
  return {
    path: '/q/' + q.slug,
    art: t.key,
    title: q.text,
    desc: `${q.label} 조건으로 ${examples
      .slice(0, 3)
      .map((e) => e.name)
      .join(', ')} 등이 나온 이유를 보고 다른 사람의 의견과 겹치는지 확인해 보세요.`,
    body: `<div class="narrow">
    ${secondaryHeader(t, q.text, '‘' + q.label + '’에 연결된 질문이에요.', '/topic/' + t.key)}
    ${sourceLine(t, 'q', q.slug)}<div class="actions"><a class="btn solid" href="/new/${t.key}?q=${q.slug}">이 이유로 모임 만들기 ${icon('arrow', 16)}</a>
    <a class="btn line" href="/try/${t.key}?q=${q.slug}">다른 의견과 합쳐 보기</a></div>
    <h2>이 질문에 나왔던 ${h(t.unit)}</h2><p class="hint">최근 4주 답변의 언급 횟수예요. 이름을 누르면 함께 나온 다른 질문을 볼 수 있어요.</p>
    <div class="list">${examples
      .map((e) => {
        const s = e.signals.get(q.slug)
        return `<article><a href="${entityUrl(t, e)}"><b>${h(e.name)} ${icon('right', 15)}</b><small>${s.n} / ${s.d}회</small></a>${sourceLine(t, 'e', e.slug)}</article>`
      })
      .join('')}</div></div>`,
  }
}
function entityPage(t, e) {
  const reasons = t.questions.filter((q) => e.signals.has(q.slug))
  return {
    path: entityUrl(t, e),
    art: t.key,
    title: e.name + ' · 고른 이유',
    desc: `${e.name} 관련 ${t.name} 질문 ${reasons.length}개와 최근 4주간의 언급 근거예요. ${reasons
      .slice(0, 3)
      .map((q) => q.label)
      .join(', ')} 중 내 의견을 골라 보세요.`,
    body: `<div class="narrow">
    ${secondaryHeader(t, e.name, `${reasons.length}개 질문의 최근 4주 답변에서 언급됐어요.`, '/topic/' + t.key)}
    ${sourceLine(t, 'e', e.slug)}<div class="actions">${actionLink(t, e)}</div>
    <h2>어떤 점이 마음에 드나요?</h2><div class="list">${reasons
      .map((q) => {
        const s = e.signals.get(q.slug)
        return `<article><a href="/q/${q.slug}"><b>${h(q.label)} ${icon('right', 16)}</b><small>${s.n} / ${s.d}회</small></a>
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
  const data = {
    topic: topicView(
      t,
      picks.map((p) => p.id)
    ),
    picks,
    matches: m,
  }
  return {
    path: '/try/' + t.key,
    art: t.key,
    title: local
      ? t.name + ' 함께 고른 결과'
      : !params.has('p') && t.key === 'outing' && params.get('case') === 'night'
        ? '야경과 박물관, 두 의견 맞춰 보기'
        : t.name + ' 의견 합쳐 보기',
    desc: `${picks.map((p) => p.name || t.questions.find((q) => q.slug === p.q).label).join(', ')}. 서로 다른 제안에서 출발한 ${picks.length}명에게 맞는 ${t.unit} 후보를 찾아보세요.`,
    private: params.has('p'),
    body: `<div class="narrow sample" data-page="try" data-local="${local}">
      ${stateFor('sample-data', data)}
      <div id="sample">${samplePanel(t, picks, m, [], local)}</div></div>`,
  }
}
export function pageFor(catalog, url) {
  const { pathname: path, searchParams: params } = url
  const parts = path.split('/').slice(1)
  const [route, key, slug] = parts
  const t = Object.hasOwn(catalog, key) ? catalog[key] : null
  if (path === '/') return home(catalog)
  if (path === '/about') return about()
  if (path === '/demo') return demonstration(feature)
  if (path === '/demo/short') return demonstration(short)
  if (path === '/new' || path === '/topics') {
    const creating = path === '/new'
    return {
      path,
      title: creating ? '모임 만들기' : '주제 둘러보기',
      desc: '나들이, 영화, PC 게임, 해외여행 중 지금 함께 정할 주제를 고르세요.',
      body: `<div class="narrow start">${creating ? steps(1) : ''}${secondaryHeader(null, creating ? '무엇을 정할까요?' : '주제 둘러보기', creating ? '모임에서 함께 결정할 주제를 하나 골라 주세요.' : '각 주제에 연결된 질문과 후보를 살펴보세요.')}${topicCards(topics, creating ? '/new/' : '/topic/')}</div>`,
    }
  }
  if (route === 'topic' && t && parts.length === 2) return topicPage(t)
  if (route === 'try' && t && parts.length === 2) return example(t, params)
  if (route === 'q' && parts.length === 2) {
    for (const topic of Object.values(catalog)) {
      const q = topic.questions.find((q) => q.slug === key)
      if (q) return questionPage(topic, q)
    }
  }
  if (route === 'e' && t && parts.length === 3) {
    const item = [...t.people.values()].find((v) => v.slug === decodeURIComponent(slug))
    if (item) return entityPage(t, item)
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
      body: `<div class="narrow" id="flow" data-page="${route}" data-topic="${t?.key || ''}">${secondaryHeader(t, name, desc)}
      ${route === 'new' && t ? stateFor('new-data', topicView(t, [params.get('id')])) : ''}
      <noscript>모임 참여를 위해 자바스크립트를 켜주세요.</noscript><div class="loader" role="status">불러오는 중…</div></div>`,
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
  const paths = new Set(['/', '/demo', '/demo/short', '/about', '/new', '/topics', '/join'])
  for (const t of Object.values(catalog)) {
    paths.add('/topic/' + t.key)
    paths.add('/try/' + t.key)
    for (const q of t.questions) paths.add('/q/' + q.slug)
    for (const e of t.people.values()) if (e.signals.size >= 2) paths.add(entityUrl(t, e))
  }
  return `<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${[...paths].map((p) => `<url><loc>${h(origin + p)}</loc></url>`).join('')}</urlset>`
}
