import { randomBytes } from 'node:crypto'
import { authoredFilm, resolveFilm, dailyFilm, nextFilm, filmAnswer, filmBook, filmChallenge, filmClue, filmFace, filmPath } from './film-quiz.js'
import { aiMark, aiServices } from './public/ai.js'
import { icon } from './public/art.js'
import { aiBadge, h } from './public/arcade/common.js'
import { kstDay } from './public/arcade/data.js'
import { endsInConsonant, filmLink, filmQuestion, joiner, filmSource, quoted, recordDetail, resultRows } from './public/arcade/film-view.js'
import { ext, source } from './public/text.js'

const base = { arcade: true, zoneStyle: 'film', script: 'film', art: 'movie' }
const data = (value) => `<script id="film-data" type="application/json">${JSON.stringify(value).replaceAll('<', '\\u003c')}</script>`
const art = '<img class="fq-art" src="/arcade/movie-night.webp" width="1536" height="1024" alt="" fetchpriority="high">'
const recent = '<nav class="fq-recent" aria-label="내가 낸 영화 퀴즈" hidden></nav>'
const make = (slug, variant = 0) => '/film?title=' + encodeURIComponent(slug) + (variant ? '&amp;v=' + variant : '')
const byFilm = (p) => `<a href="${filmPath(p.anchor.slug)}">${h(p.anchor.name)} ${icon('right', 16)}</a>`

function unavailable() {
  return `<section class="fq-empty"><h1>오늘의 영화 퀴즈</h1>
    <p>아직 AI 답변을 다 받지 못했어요. 4주 동안의 답변이 모두 모이면 퀴즈가 열려요.</p>
    <a class="primary" href="/arcade/sniper">드문 답 찾기 ${icon('arrow', 18)}</a>
    <a href="/#games">미니게임 24개 보기</a></section>`
}

function bill(title, lead, small = '') {
  return `<div class="fq-poster"><div class="fq-bill">
    <h1>${title}</h1><p>${lead}</p>${small}
  </div>${art}</div>`
}

function ballot(face, mode) {
  const shared = mode === 'shared'
  const first = face.choices[0].n
  const same = face.choices.every((item) => item.n === first)
  const label = shared ? '친구가 낸 영화 퀴즈' : mode === 'daily' ? '오늘의 영화 퀴즈' : '영화 퀴즈'
  return `<section class="fq-ticket" id="film-quiz" data-film="${mode}">
    ${bill(label, shared ? '답을 고르면 보기마다<br>몇 표를 받았는지 보여요.' : '한 문제 풀고, 좋아하는 영화로<br>친구에게 퀴즈를 내보세요.')}
    <div class="fq-panel">
      <div class="fq-line"><span><small>질문</small> ${h(face.label)}</span><span class="fq-marks">${aiServices.map((name) => `<span title="${name}">${aiMark(name, 17)}</span>`).join('')}<span>답변 24개</span></span></div>
      <div data-fq-play>
        <h2>${h(filmQuestion(face.anchor))}</h2>
        <p class="fq-context">${same ? `세 영화 모두 AI가 ${first}번씩 추천했어요.` : 'AI 여섯 곳이 4주 동안 추천한 영화예요.'} 하나를 골라 보세요.</p>
        <div class="fq-choices">${face.choices.map((m, i) => `<button type="button" data-film-pick="${i}"><b>${'ABC'[i]}</b><span>${h(m.name)}</span>${icon('right', 18)}</button>`).join('')}</div>
        <button type="button" class="fq-hint" data-film-clue aria-expanded="false" aria-controls="film-clue">${icon('search', 17)} 단서 보기 · 답변 ${face.anchor.n}개</button>
        <div class="fq-proof" id="film-clue" hidden></div>
        <noscript>정답을 확인하려면 자바스크립트를 켜 주세요.</noscript>
      </div>
      <div data-fq-result hidden></div>
      <div class="fq-message" role="status"></div>
      <div class="fq-cite">${filmSource(face)}</div>
      <details class="fq-sources">
        <summary>문제에 쓴 영화와 질문</summary>
        <p>“${h(face.question)}”</p><p>${[face.anchor, ...face.choices].map(filmLink).join(' · ')}</p>
        <p>${face.week} 기준 4주간 GenRank에서 수집한 답변이에요.</p>
      </details>
    </div>
  </section>`
}

function evidence(topic) {
  const { example } = filmBook(topic)
  if (!example) return ''
  const { sheet, anchor, all, single } = example
  const only = sheet.records[single.joint[0]]
  const together = anchor.hits.filter((i) => all.joint.includes(i) || single.joint.includes(i))
  return `<article class="fq-story" id="film-story">
    <div><p>${h(sheet.q.label)} · AI 답변 24개</p>
      <h2>〈${h(all.name)}〉도 〈${h(single.name)}〉도 ${all.n}번씩.<br>〈${h(anchor.name)}〉${joiner(anchor)} 함께라면?</h2>
      <a href="/q/${encodeURIComponent(sheet.q.slug)}">영화별 추천 기록 보기 ${icon('right', 15)}</a></div>
    <div class="fq-story-copy">
      <p>${filmLink(all)}${endsInConsonant(all) ? '이' : '가'} 나온 답변 ${all.n}개에 ${filmLink(anchor)}${endsInConsonant(anchor) ? '이' : '가'} <b>모두</b> 나왔어요.
        똑같이 ${all.n}번 추천된 ${filmLink(single)}${joiner(single)} 〈${h(anchor.name)}〉${endsInConsonant(anchor) ? '이' : '가'} 함께 나온 건 <b>딱 한 번</b>이었어요.
        ${Number(only.week.slice(5, 7))}월 ${Number(only.week.slice(8))}일 ${aiBadge(only.ai, 16)} 답변에서요.</p>
      <details class="fq-proof">
        <summary>누가 언제 추천했는지 보기 · 답변 ${together.length}개</summary>
        <p>“${h(sheet.q.text)}”</p>
        <ul>${together.map((i) => {
          const { ai, week } = sheet.records[i]
          return `<li><span><time datetime="${week}">${week.slice(5).replace('-', '.')}</time> ${aiBadge(ai, 15)}</span>
            <b>${[anchor, all, single].filter((e) => e.hits.includes(i)).map(filmLink).join(' · ')}</b></li>`
        }).join('')}</ul>
      </details>
      <div class="fq-cite">${filmSource({ slug: sheet.q.slug, week: topic.week })}</div>
    </div>
  </article>`
}

function publicRound(topic, puzzle, day = '', suffix = '') {
  const face = filmFace(topic, puzzle)
  const pick = nextFilm(topic, puzzle)
  const continuation = pick && puzzle.choices[filmAnswer(puzzle).correct].slug === pick.anchor.slug
  return `${day ? '<a class="fq-new-day" data-film-day hidden>오늘의 새 문제 풀기</a>' : ''}${ballot(face, day ? 'daily' : 'round')}
    ${data({ face, day, archived: !!suffix, clue: filmClue(puzzle), answer: filmAnswer(puzzle), continuation, next: pick ? filmPath(pick.anchor.slug) + suffix : '' })}
    <nav class="fq-next" aria-label="영화 퀴즈">
      <a href="/film">좋아하는 영화로 문제 내기 ${icon('arrow', 17)}</a>
      ${day ? '<span>매일 자정에 새 문제가 나와요.</span>' : '<a href="/">오늘의 문제</a>'}
    </nav>${recent}`
}

export function filmHome(topic) {
  const day = kstDay()
  const puzzle = dailyFilm(topic, day)
  return !puzzle ? unavailable() : `<div class="fq-home">${publicRound(topic, puzzle, day)}${evidence(topic)}</div>`
}

export function filmPage(topic, slug, suffix) {
  const book = filmBook(topic)
  const quiz = book.pool.get(slug)?.[0]
  if (!quiz) return
  const face = filmFace(topic, quiz)
  const similar = book.list.filter((p) => p.sheet === quiz.sheet && p !== quiz).slice(0, 5)
  return { ...base, path: filmPath(slug) + suffix,
    title: `${filmQuestion(face.anchor)} · ${face.week} 영화 퀴즈`,
    desc: `“${face.question}” AI 답변 24개를 살펴보세요. ${face.choices.map((m) => m.name).join(', ')} 중 ${quoted(face.anchor)}${joiner(face.anchor)} 함께 나온 횟수가 한 번인 영화를 찾는 문제예요.`,
    body: `<div class="arcade-wrap fq-wrap">
      ${publicRound(topic, quiz, '', suffix)}
      <div class="fq-explore">
        <h2>이 문제에 쓴 AI 답변</h2>
        <p>“<a href="${source('q', face.slug)}" ${ext}>${h(face.question)}</a>”</p>
        <p>${face.week} 기준 4주 · AI 여섯 곳의 답변 24개</p>
        <p>${[face.anchor, ...face.choices].map(filmLink).join(' · ')}</p>
        <a href="${make(slug)}">이 영화로 친구에게 문제 내기 ${icon('right', 15)}</a>
      </div>
      ${similar.length ? `<section class="fq-related"><h2>${h(face.label)} 문제 더 풀기</h2>${similar.map(byFilm).join('')}</section>` : ''}
    </div>` }
}

function preview(topic, sourceQuiz, variant, count) {
  const requestId = randomBytes(16).toString('hex')
  const quiz = resolveFilm(topic, authoredFilm(topic, sourceQuiz.anchor.slug, variant, requestId))
  const face = filmFace(topic, quiz)
  const answer = filmAnswer(quiz)
  return `<section class="fq-preview fq-standalone">
    <div class="fq-line"><a href="/film">다른 영화 고르기</a>${count > 1 ? `<a href="${make(face.anchor.slug, (variant + 1) % count)}">보기 바꾸기 (${variant + 1}/${count}) ${icon('right', 14)}</a>` : ''}</div>
    <p>친구에게 보낼 문제 · ${h(face.label)}</p>
    <h1>${h(filmQuestion(face.anchor))}</h1>
    ${resultRows(face, answer, null)}
    <button class="fq-cta" data-make-film>친구에게 보낼 링크 만들기 ${icon('arrow', 18)}</button>
    <p class="fq-message" role="status"></p>
    <p>친구들이 답하면 보기마다 몇 표를 받았는지 알려 드려요. 링크는 14일 동안 유효해요.</p>
    ${recordDetail(face, answer)}
    <div class="fq-cite">${filmSource(face)}</div>
    ${data({ face, variant, requestId })}
  </section>`
}

function filmIndex(topic, book) {
  const groups = [...book.sheets.values()].map(({ q }) => q)
  const rendered = book.list.map(({ anchor, sheet }, i) => {
    const variants = book.pool.get(anchor.slug)
    const genres = new Map()
    variants.forEach(({ sheet }, index) => {
      if (!genres.has(sheet.q.slug)) genres.set(sheet.q.slug, index)
    })
    return `<li data-film-title="${h(anchor.slug)}" data-genre="${h(JSON.stringify(Object.fromEntries(genres)))}"${i >= 12 ? ' hidden' : ''}>
      <a href="${make(anchor.slug)}"><b>${h(anchor.name)}</b><span>${h(sheet.q.label)}</span>${icon('right', 18)}</a>
      <a href="${filmPath(anchor.slug)}" aria-label="${h(anchor.name)} 문제 풀기">풀기</a>
    </li>`
  })
  return `<section class="fq-maker">
    <header>${art}<h1>어떤 영화로 문제를 낼까요?</h1>
      <p>영화 제목을 누르면 친구에게 낼 문제와 정답을 미리 볼 수 있어요.</p></header>
    ${recent}
    <div class="fq-find">
      <label>${icon('search', 21)}<input type="search" placeholder="영화 제목이나 초성을 입력하세요" aria-label="영화 제목이나 초성" autocomplete="off" maxlength="120"></label>
      <select aria-label="영화 주제"><option value="">모든 주제</option>${groups.map((q) =>
        `<option value="${h(q.slug)}">${h(q.label)}</option>`).join('')}</select>
    </div>
    <div class="fq-line"><h2 aria-live="polite">영화 ${book.list.length}편</h2><a href="/">오늘의 문제 풀기</a></div>
    <ul>${rendered.join('')}</ul>
    <p data-no-films hidden>조건에 맞는 영화가 없어요. <button type="button">전체 영화 보기</button></p>
    <button type="button" data-more-films ${book.list.length <= 12 ? 'hidden' : ''}>영화 더 보기</button>
    <details class="fq-proof"><summary>어떤 영화가 목록에 나오나요?</summary>
      <p>${topic.week} 기준, AI 여섯 곳이 4주 동안 내놓은 답변을 GenRank API로 모았어요. 같은 답변에 두 영화가 딱 한 번 함께 나오고, 오답으로 쓸 영화도 두 편 이상 있을 때만 문제를 만들어요. 주제는 AI에게 한 질문을 짧게 적은 거예요. 답변에 질문과 잘 맞지 않는 영화가 섞이기도 해요.</p>
      ${book.contrasts ? `<p>세 영화의 전체 추천 횟수가 같아도 문제에 나온 영화와 함께 추천된 횟수는 0번, 1번, 2번 이상으로 갈릴 수 있어요. 영화 ${book.list.length}편으로 만든 문제 ${book.total.toLocaleString('ko-KR')}개 중 ${book.contrasts}개가 이런 경우예요.</p>` : ''}
      <p>${groups.map((q) => `<a href="${source('q', q.slug)}" ${ext}>${h(q.label)}</a>`).join(' · ')}</p>
    </details></section>`
}

export function filmMaker(topic, params) {
  const book = filmBook(topic)
  const title = params.get('title')
  const list = book.pool.get(title)
  const variant = Number(params.get('v') || 0)
  const quiz = Number.isInteger(variant) && list?.[variant]
  const body = quiz ? preview(topic, quiz, variant, list.length) : book.list.length
    ? (title ? '<p class="fq-message">이 문제는 더 이상 낼 수 없어요. 다른 영화를 골라 주세요.</p>' : '') + filmIndex(topic, book)
    : unavailable()
  return { ...base, path: '/film', private: params.size > 0,
    title: quiz ? quoted(quiz.anchor) + ' 퀴즈 미리보기' : '친구에게 낼 영화 퀴즈 만들기 · ' + topic.week,
    desc: '좋아하는 영화 한 편을 고르세요. GenRank API로 모은 AI 답변에서 함께 추천된 영화를 찾아 퀴즈를 만들고 친구에게 링크를 보낼 수 있어요.',
    body: `<div class="arcade-wrap fq-wrap">${body}</div>` }
}

export function sharedFilmPage(topic, quiz, id, expires) {
  const face = quiz && filmFace(topic, quiz)
  return { ...base, path: filmChallenge(id), private: true, coverFile: 'film-start',
    title: face ? filmQuestion(face.anchor) : '종료된 영화 퀴즈',
    desc: '친구가 낸 문제를 풀어 보세요. 답을 고르면 몇 명이 맞혔는지 알 수 있어요.',
    status: face ? 200 : 404,
    body: `<div class="arcade-wrap fq-wrap">${face
      ? ballot(face, 'shared') + data({ face, id, expires }) + recent
      : '<section class="fq-empty"><h1>이 퀴즈는 끝났어요.</h1><p>문제를 낸 사람이 링크를 닫았거나 14일이 지났어요.</p><a href="/film" class="primary">새 퀴즈 만들기</a></section>'}</div>` }
}
