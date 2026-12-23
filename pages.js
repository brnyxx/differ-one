import { topics } from './topics.js'
import { rank, validatePick } from './match.js'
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
  sampleHeader,
  results,
} from './public/ui.js'

const brand = `<a href="/" class="brand" aria-label="이견일치 홈">${logo}이견일치</a>`
const homeDesc =
  '친구와 주말에 어디 갈지, 뭘 볼지 의견이 갈릴 때. 각자 원하는 이유를 모아 모두에게 맞는 후보를 찾고 함께 결정해요.'
export const assetVersion = '1'
export function frame(page, origin) {
  const title = page.home ? '이견일치 — 의견은 달라도, 결정은 같이' : page.title + ' · 이견일치'
  const desc = page.desc || homeDesc
  const share = '/share/' + (page.art || 'home') + '.png'
  const path = h(origin + page.path)
  return `<!DOCTYPE html>
<html lang="ko"><head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<title>${h(title)}</title><meta name="description" content="${h(desc)}">
<meta name="theme-color" content="#fffaf0">
${page.private ? '<meta name="robots" content="noindex,nofollow">' : `<link rel="canonical" href="${path}">`}
<meta property="og:locale" content="ko_KR"><meta property="og:site_name" content="이견일치">
${page.path === '/demo' ? `<meta property="og:type" content="video.other"><meta property="og:video" content="${h(origin)}/demo.mp4"><meta property="og:video:type" content="video/mp4">` : '<meta property="og:type" content="website">'}<meta property="og:title" content="${h(title)}">
<meta property="og:description" content="${h(desc)}"><meta property="og:url" content="${path}">
<meta property="og:image" content="${h(origin + share)}"><meta property="og:image:width" content="1200"><meta property="og:image:height" content="630">
<meta name="twitter:card" content="summary_large_image">
<link rel="icon" type="image/svg+xml" href="/icon.svg">
<link rel="preload" href="/pretendard.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="/style.css?v=${assetVersion}">
<script type="module" src="/client.js?v=${assetVersion}"></script>
</head><body>
<a class="skip" href="#main">본문으로</a>
<header class="site-header"><div class="shell">${brand}
<nav><a href="/about">이용 방법</a><a class="mine" href="/mine">${icon('users', 19)} 내 모임<span id="mine-count" hidden></span></a></nav>
</div></header>
<main id="main" class="${page.home ? 'home' : 'inside'}">${page.body}</main>
<footer class="site-footer"><div class="shell"><div class="credit"><a href="${source()}" ${ext}>출처: GenRank.com ${icon('open', 13)}</a><span>${h(page.week || '')}${page.week ? ' 측정 주' : ''}</span></div>
<div><a href="/topics">주제 둘러보기</a><a href="/about#method">추천 원리</a><a href="/about#privacy">개인정보</a></div></div></footer>
<dialog id="modal" aria-labelledby="dialog-title"></dialog>
<div id="toast" role="status" aria-live="polite"></div>
</body></html>`
}
function home() {
  return {
    home: true,
    path: '/',
    desc: homeDesc,
    body: `
    <div class="shell">
      <section class="hero">
        <div class="hero-copy">
          <h1>의견은 달라도,<br>결정은 <span>같이${underline}</span>.</h1>
          <p>각자 원하는 걸 하나씩 고르면,<br>모두의 취향이 겹치는 후보를 찾아드려요.</p>
          <div class="hero-actions"><a class="btn solid large" href="/new">${icon('plus', 22)} 모임 만들기</a>
          <a class="btn line large" href="/join">${icon('join', 21)} 초대 코드 입력</a></div>
        </div>
        <div class="hero-art"><img src="/friends.webp" width="1536" height="1024" fetchpriority="high" alt="주황색, 노란색, 파란색 실뭉치 친구들이 서로의 실을 모아 매듭을 묶어요."></div>
      </section>
      <section class="examples" aria-labelledby="try-label">
        <div class="examples-heading"><h2 id="try-label">혼자 먼저 해보기${spark}</h2>
          <span>세 사람의 의견을 바꿔보며 결과를 확인해요.</span><a href="/demo" class="watch-link">${icon('play', 16)} 41초 시연</a></div>
        ${topicCards(topics)}
      </section>
    </div>`,
  }
}
function demonstration() {
  return {
    path: '/demo',
    title: '시연 영상 · 셋이서 2인용 게임을?',
    art: 'demo',
    desc: '세 명이 서로 다른 기기에서 의견을 내고, GenRank.com 질문의 교집합과 게임 인원 정보를 바탕으로 모두 동의하는 PC 게임을 정하는 41초 시연입니다.',
    body: `<div class="demo-wrap">
      <div class="demo-title"><h1>셋이서 2인용 게임을?</h1><p>이견일치 시연 영상 · 41초 · 무음 자막</p></div>
      <video controls playsinline preload="metadata" poster="/share/demo.png" width="1600" height="900" aria-label="세 사람이 PC 게임을 결정하는 과정" aria-describedby="demo-description">
      <source src="/demo.mp4" type="video/mp4"><source src="/demo.webm" type="video/webm">
      <a href="/demo.mp4">시연 영상 열기</a></video>
      <div class="demo-meta"><a href="${source('q', 'gaming-pc-best-general-2')}" ${ext}>출처: GenRank.com · 2026-12-20 측정 주 ${icon('open', 13)}</a><a href="/demo.mp4" download="이견일치-시연.mp4">MP4 내려받기</a></div>
      <div class="actions"><a class="btn solid" href="/try/game">직접 해보기 ${icon('arrow', 17)}</a><a class="btn line" href="/new">모임 만들기</a></div>
      <details class="extra" id="demo-description"><summary>영상 내용을 글로 보기 ${icon('down', 17)}</summary>
      <p>세 명이 게임을 하려는데 첫 제안은 두 명이 하는 잇 테이크 투입니다. 첫 사람은 친구와 함께 즐길 게임을 원합니다. 링크로 들어온 두 번째 친구는 저사양 노트북에서 돌아가야 한다고 말하고, 세 번째 친구는 처음 하는 사람도 즐길 수 있기를 원합니다.</p>
      <p>세 질문의 최근 4주 답변을 교차하고 플레이 인원을 확인하니 후보가 네 개 남습니다. 첫 후보 Stardew Valley는 세 질문에 각각 24회 중 15회, 22회, 22회 언급됐습니다. 세 명이 모두 동의한 뒤 약속을 캘린더에 넣습니다.</p>
      <p>실제 서비스의 시연용 모임에서 진행한 화면에 설명과 터치 표시를 넣어 편집했습니다. 영상 속 초대 코드는 종료됐습니다. 현재 측정 주가 달라지면 결과도 바뀔 수 있습니다.</p></details>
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
    <div class="actions"><a href="/new" class="btn solid">모임 만들기 ${icon('arrow')}</a><a href="/demo" class="btn line">${icon('play', 17)} 41초 시연 보기</a></div></section>
    <section id="method"><h2>누구의 이유도 빠지지 않도록</h2>
    <p>GenRank.com은 여러 AI 서비스에 같은 질문을 매주 묻습니다. 이견일치는 API에서 한국어 전국 측정이 끝난 최신 주를 확인하고, 그 주에 참여한 AI의 최근 4주 답변을 모아요. 제안 이름을 검색하면 그 후보가 실제로 언급된 질문만 이유로 연결해요.</p>
    <p>같은 질문은 한 번만 세요. 세 사람이 영화를 볼 때 두 사람이 같은 취향이어도 나머지 한 사람의 이유는 그대로 남아요. 각 질문의 언급 비율을 낮은 순서부터 비교해요. 가령 두 이유에서 각각 90%와 10%인 후보보다 40%와 40%인 후보가 앞서요. 동률이면 모든 질문에서 이 후보를 언급한 AI의 수, 다음은 이름순이에요.</p>
    <p>모든 이유에서 언급된 후보가 없으면 빠진 이유가 가장 적은 후보를 보여줘요. 한 사람의 이유를 바꿔도 괜찮다면, 다른 사람의 의견을 그대로 두고 공통 후보가 생기는 질문을 찾아요. 처음 제안한 이름이 있으면 그 이름이 나온 질문만 남겨요. 두 질문에서 겹치는 후보의 언급 비율이 비슷할수록 먼저 제시해요. 적용은 본인이 결정합니다.</p><p> 언급은 추천의 단서예요. 상영 여부, 영업시간, 요금, 접근성은 방문 전에 확인해 주세요. AI 답변에 섞인 일부 플랫폼과 결제 수단은 제외합니다.</p>
    <a class="text-link" href="/try/outing?case=night">야경과 박물관, 두 의견을 맞춰 보기 ${icon('right', 16)}</a>
    <p>PC 게임은 별도 확인한 함께 플레이할 수 있는 최대 인원을 적용해요. 일반 온라인 협동 기준이며 예외는 각 결과에 적었어요. 인원 정보가 없는 게임은 공통 후보에서 보류해요.</p>
    <a class="text-link" href="https://www.genrank.com/methodology?hl=ko" ${ext}>GenRank.com 측정 방법 ${icon('open', 15)}</a></section>
    <section id="privacy"><h2>누가 무엇을 볼 수 있나요?</h2>
    <p>회원 가입과 실명 입력은 없어요. 초대 링크를 아는 사람은 주제와 인원, 참여 현황을 보고 빈자리에 참여할 수 있어요. 링크는 함께 정할 사람에게만 보내세요. 모두 모이면 참여자에게 이유 목록과 후보별 동의 수를 보여 줘요. 소수의 모임에서는 선택을 추측할 수 있어요.</p>
    <p>브라우저에 모임 코드와 참여 권한을 저장해요. 시크릿 모드 종료, 저장소 삭제, 다른 브라우저로 이동 시 기존 권한을 되찾을 수 없어요. 같은 기기에서는 ‘혼자 먼저 해보기’를 이용해 보세요.</p>
    <p>모임은 생성 7일 후 만료돼요. 의견, 제외, 동의 및 참여 권한은 서버에서 만료 후 한 시간 안에 정리해요. 만든 사람은 언제든 모임을 삭제할 수 있어요. 개인 의견과 검색어를 GenRank에 보내지 않아요. 공개 예시 링크에 담은 의견은 링크를 가진 사람이 볼 수 있어요.</p></section>
    <section id="credits"><h2>만든 도구와 데이터</h2>
    <p>출처: <a href="https://www.genrank.com/data/api" ${ext}>GenRank.com</a>. 이견일치의 질문별 교차 결과는 이 서비스가 계산합니다. 게임 인원 정보는 각 후보에 연결한 제작사와 스토어 안내를 참고했어요.</p>
    <p>ChatGPT와 Codex로 기획을 다듬고 화면, 데이터 처리, 서버, 테스트와 문서를 개발하고 실제 시연 화면과 자막을 영상으로 편집했습니다. OpenAI 이미지 생성 도구로 실뭉치 일러스트를 만들었습니다. 글꼴은 <a href="/pretendard-license.txt">Pretendard</a>를 사용합니다.</p></section>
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
  if (t.key === 'outing' && params.get('case') === 'night') {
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
  if (shared.length >= 2 && shared.length <= 6) {
    const picks = shared.map((x) => {
      const [q, id] = x.split('~')
      return { q, id: id || null, name: t.people.get(id)?.name }
    })
    if (picks.every((p) => validatePick(t, p))) return picks
  }
  const q = params.get('q')
  if (q && validatePick(t, { q })) return [{ q }, ...t.samples.filter((p) => p.q !== q).slice(0, 2)]
  return t.samples
}
export function example(t, params) {
  const picks = samplePicks(t, params)
  const qs = [...new Set(picks.map((p) => p.q))]
  const m = rank(t, picks)
  return {
    path: '/try/' + t.key,
    art: t.key,
    title:
      t.key === 'outing' && params.get('case') === 'night'
        ? '야경과 박물관, 두 의견 맞춰 보기'
        : t.name + ' 의견 합쳐 보기',
    desc: `${picks.map((p) => p.name || t.questions.find((q) => q.slug === p.q).label).join(', ')}. 서로 다른 제안에서 출발한 ${picks.length}명에게 맞는 ${t.unit} 후보를 찾아보세요.`,
    body: `<div class="narrow sample" data-page="try" data-picks="${h(JSON.stringify(picks))}" data-topic="${t.key}">${secondaryHeader(t, t.title, '한 기기에서 2~6명의 의견을 모아 볼 수 있어요.')}
      <div id="sample">${sampleHeader(t, picks)}${results(t, m, { qs, named: picks.some((p) => p.id) })}</div>
      <div class="end-actions"><button class="btn line" data-action="share">${icon('link', 17)} 의견 링크 복사</button>
      <button class="btn solid" data-action="convert">${icon('users', 18)} 친구와 결정하기</button></div>
      <a class="bottom-link" href="/topics">다른 주제도 보기 ${icon('right', 16)}</a></div>`,
  }
}
export function pageFor(catalog, url) {
  const { pathname: path, searchParams: params } = url
  const parts = path.split('/').slice(1)
  const [route, key, slug] = parts
  const t = Object.hasOwn(catalog, key) ? catalog[key] : null
  if (path === '/') return home()
  if (path === '/about') return about()
  if (path === '/demo') return demonstration()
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
      new: '모임 인원 고르기',
      mine: '내 모임',
      join: '초대 코드로 참여하기',
      r: '우리 모임에 초대합니다',
    }[route]
    const desc = {
      new: '나를 포함해 몇 명이 함께 결정할까요?',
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
  const paths = new Set(['/', '/demo', '/about', '/new', '/topics', '/join'])
  for (const t of Object.values(catalog)) {
    paths.add('/topic/' + t.key)
    paths.add('/try/' + t.key)
    for (const q of t.questions) paths.add('/q/' + q.slug)
    for (const e of t.people.values()) if (e.signals.size >= 2) paths.add(entityUrl(t, e))
  }
  return `<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${[...paths].map((p) => `<url><loc>${h(origin + p)}</loc></url>`).join('')}</urlset>`
}
