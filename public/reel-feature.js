import { escapeHtml as h, ext, source, endsInConsonant } from './text.js'
import { aiMark, aiServices } from './ai.js'
import { contactPlate } from './reel-art.js'
import { art, brand, credit, film, ledger, nFilms, time, arrow, recordedAnswer } from './reel-view.js'
import { advance, alternativeOpening, exception, newOpening, oncePerWeek, openingEvidence, staircase } from './reel-discovery.js'
import { programme } from './reel-programme.js'
import { dateAt } from './reel-model.js'
import { evidence } from './reel-engine.js'
import { penLayer, penPath } from './reel-cut-model.js'
import { defaultLine } from './reel-pencil.js'
import { viewing } from './reel-watch.js'

const name = (key) => h(programme[key].title)
const suffix = (key, endings) => endings[endsInConsonant({ name: programme[key].title }) ? 0 : 1]
const titles = (issue, keys) => keys.map((key) => '〈' + film(issue, key) + '〉').join(' ')
const answer = (issue, row) => `<a class="from-answer" href="${source('q', issue.slug)}" ${ext} aria-label="${h(row.ai)} ${h(row.week)} 측정 · GenRank 최신 질문 열기">${brand(row.ai)} ${time(row.week)} ↗</a>`
const interview = '<a href="https://www.khan.co.kr/article/201905221927001" ' + ext + '>칸 기자회견 ↗</a>'
const intro = '봉준호 감독은 〈기생충〉의 계단 장면을 구상하며 김기영 감독의 〈하녀〉를 다시 봤다고 해요.'

function contacts(issue, gap) {
  const weeks = [...new Set(issue.rows.map((row) => row.week))]
  return `<span class="contact-print">${contactPlate(gap.slug)}
    <span class="contact-row heads" aria-hidden="true"><i></i>${aiServices.map((ai) => `<span title="${h(ai)}">${aiMark(ai, 17)}</span>`).join('')}</span>
    ${weeks.map((week) => `<span class="contact-row">
      <time aria-hidden="true" datetime="${week}">${week.slice(5).replace('-', '.')}</time>
      ${issue.rows.filter((row) => row.week === week).map((row) =>
        row.id === gap.row.id ? `<button type="button" class="exception" data-do="exception" aria-controls="festival-story" aria-label="〈${name(gap.slug)}〉${suffix(gap.slug, '이가')} 빠진 날의 답변 보기">?</button>` :
          `<span class="repeated"><svg aria-hidden="true" viewBox="0 0 160 120"><use href="#weekly-print"/></svg></span>`).join('')}
    </span>`).join('')}
  </span>`
}

export function featureEntry(issue, gap) {
  const { slug, count, row, run } = gap
  const lead = run.opening.slug
  const note = staircase(issue, gap)
  return `<section class="sheet exhibition special" id="special">
    <div class="brief">
      <p class="edition">${Number(issue.week.slice(5, 7))}월 특집 · ${h(issue.week)} 기준 4주</p>
      <h2>〈${name(slug)}〉${suffix(slug, '이가')} <br>빠진 딱 한 번<span class="ink">.</span></h2>
      <p class="dek">AI 여섯 곳에 매주 같은 질문을 했어요. 작은 그림 하나가 답변 하나예요. 물음표가 있는 칸에는 〈${name(slug)}〉${suffix(slug, '이가')} 없었어요.</p>
      ${recordedAnswer(issue, row)}
    </div>
    <div class="playbill contact">
      <div class="stub"><a href="${source('q', issue.slug)}" ${ext}>${h(issue.text)} ↗</a><strong>${issue.rows.length}개 답변</strong></div>
      <p class="contact-clue">${issue.rows.length}번 중 ${count}번 나온 〈${film(issue, slug)}〉.<br><strong>남은 한 번</strong>엔 어떤 영화를 꼽았을까요?</p>
      <div class="reveal">
        ${contacts(issue, gap)}
        <button class="premiere primary" data-demo="${h(slug)}" data-pencil aria-label="${name(slug)} 빼고 상영표 만들기">
          <span>〈${name(slug)}〉 지워 보기<small>가로로 줄을 긋거나 눌러 보세요</small></span>
          <svg aria-hidden="true" width="37" height="32" viewBox="0 0 37 32" fill="none" stroke="currentColor" stroke-width="2"><path d="M1 28c19-7 23 3 34-1M27 3l6 6-14 14-9 2 3-8zM22 8l6 6M13 17l6 6"/></svg>
          ${penLayer}
        </button>
      </div>
      <noscript><p>아래에서 이번 상영표와 날짜별 답변을 열 수 있어요. 영화를 직접 고르려면 자바스크립트를 켜 주세요.</p></noscript>
    </div>
  </section>
  <div class="entry-tail">
    <details class="origin festival-origin"><summary>〈${name(slug)}〉${suffix(slug, '이가')} 빠진 답변과 상영표 보기</summary>
      <div class="details" id="festival-story">
        <p>${credit(issue)} · 〈${film(issue, slug)}〉${suffix(slug, '이가')} 없는 답변은 ${answer(issue, row)} 하나예요. 여기에 나온 영화는 ${titles(issue, row.titles)} 두 편이에요. ${recordedAnswer(issue, row)}</p>
        ${note ? `<p>${intro} ${interview} 〈살인의 추억〉은 봉준호 감독이 직접 만든 영화고요.</p>` : ''}
        <p>${openingText(issue, run.opening)} ${run.steps.length > 1 ? '첫 주에 볼 〈' + name(lead) + '〉도 지우고, 한 편만 남는 답변을 찾아 다음 작품을 정해요.' : '한 편만 남는 다음 답변이 없어 여기까지 편성했어요.'}</p>
        <ol class="origin-runs">${run.steps.map((step, i) => `<li><span>${i+1}주 차 · 〈${film(issue, step.slug)}〉</span> ${answer(issue, step)}
          <a href="${h(viewing(step.slug).href)}" ${ext}>${h(viewing(step.slug).caption)} ↗</a></li>`).join('')}</ol>
        ${ledger(issue, openingEvidence(issue, [slug], run.opening))}
      </div>
    </details>
  </div>`
}

export function openingText(issue, row) {
  if (row.type === 'unique') {
    return `이 답변의 ${nFilms(row.titles.length)} 중 ${nFilms(row.titles.length - 1)}은 다른 답변에도 있어요. 〈${name(row.slug)}〉${suffix(row.slug, '은는')} ${issue.rows.length}개 답변을 통틀어 여기에만 나와요.`
  }
  if (row.type === 'companion') {
    const counts = row.left.map(key => '〈' + name(key) + '〉 ' + issue.films[key].count + '번')
    return `이 답변에 남은 ${nFilms(row.left.length)}을 AI가 4주 동안 몇 번씩 추천했는지 세어 봤어요. ${counts.join(', ')}. 가장 적게 추천한 〈${name(row.slug)}〉${suffix(row.slug, '을를')} 골랐어요.`
  }
  const label = row.type === 'absent' ? '이 답변' : row.type === 'other' ? '다른 답변' : '본 영화가 함께 나온 답변'
  const titles = row.left.filter((key) => issue.films[key].eligible)
  if (titles.length === 1) return `${label}에 남은 제목 중 작품 정보와 관람처를 확인한 영화는 〈${name(row.slug)}〉 한 편이에요.`
  const n = issue.films[row.slug].count
  const tie = titles.some((key) => key !== row.slug && issue.films[key].count === n)
  if (titles.length === 2 && row.left.length === 2 && !tie) {
    const other = titles.find((key) => key !== row.slug)
    return `AI 여섯 곳의 답변 ${issue.rows.length}개에서 〈${name(other)}〉${suffix(other, '은는')} ${issue.films[other].count}번, 〈${name(row.slug)}〉${suffix(row.slug, '은는')} ${n}번 나왔어요. 두 작품 중 덜 나온 쪽을 골랐어요.`
  }
  return `${label}에서 ${row.left.length === titles.length ? '남은' : '관람처를 확인한'} ${titles.length}편 중 4주 동안 가장 적게 나온 작품이에요(${n}회).${tie ? ' 횟수가 같아서 먼저 적힌 작품을 골랐어요.' : ''}`
}

export function fourWeeks(issue, note) {
  const counts = new Map()
  for (const row of note.rows) counts.set(row.ai, (counts.get(row.ai) || 0) + 1)
  const services = [...counts].map(([ai, count]) => `${h(ai)} ${count}번`).join(', ')
  return `<div class="four-weeks">
    <h3>4주 동안 누가 〈${film(issue, note.slug)}〉${suffix(note.slug, '을를')} 꼽았나요?</h3>
    <p>${services}. <strong>답변 ${issue.rows.length}개 중 ${note.rows.length}번</strong>이에요. 매주 여섯 곳 중 딱 한 곳씩 추천했어요.</p>
    ${note.common.length ? `<p>네 답변 모두 ${titles(issue, note.common)}도 함께 추천했어요.</p>` : ''}
    <div>${note.rows.map(row => answer(issue, row)).join('')}</div>
    <span>${credit(issue)}</span>
  </div>`
}

export function firstFeature(issue, state, run, row = run.steps[0]) {
  const movie = programme[row.slug]
  const friday = dateAt(state.start, run.steps.indexOf(row))
  const idea = !state.saved && !state.shared && !state.reply
  const gap = row.type === 'absent' && exception(issue, state.seeds[0])
  const choice = row.type === 'companion' && row.hit.map(key => '〈' + name(key) + '〉').join(' ')
  const headline = `<h1 id="headline" tabindex="-1">〈${name(row.slug)}〉</h1>`
  const origin = `<div class="answer-origin">${answer(issue, row)}<span>${row.type === 'unique' ? '이 답변에만 나왔어요' : '이 답변에서 골랐어요'}</span></div>`
  const writing = row.slug === '시' && row.hit?.includes('올드보이')
  const description = writing ? '〈올드보이〉의 오대수는 기억을 더듬어 ‘악행의 자서전’을 씁니다. 〈시〉의 미자는 낱말을 잊어 가면서도 생애 첫 시를 씁니다.' : movie.intro
  return `<div class="date-line"><p class="edition">${time(friday)} 금요일 저녁 8시${idea ? '에 어때요?' : state.done.length ? ' · 다음 영화' : ''}</p>
    ${!state.reply && !state.done.length ? '<button data-do="date">날짜 바꾸기</button>' : ''}</div>
    ${row.type === 'unique' ? `<div class="only-heading">${headline}<span>4주간 한 번만 추천된 영화</span></div>` : headline}
    ${row.type === 'unique' ? `<div class="top-answer">${origin}${repeatPrint(issue, row, state.line)}</div>` :
      row.hit?.length && row.titles.length <= 6 && (row.type === 'companion' || row.left.length === 1) ? `<div class="top-answer">${origin}${sequence(issue, row, state.line)}</div>` : ''}
    ${staircase(issue, gap) ? `<p class="connection">봉준호 감독이 〈기생충〉의 계단을 구상할 때 다시 본 영화예요. ${interview}</p>` : ''}
    ${choice ? `<p class="connection">이 답변에서 ${choice}${suffix(row.hit.at(-1), '을를')} 빼면 ${nFilms(row.left.length)}이 남아요. 그중 AI가 가장 드물게 추천한 영화가 〈${name(row.slug)}〉예요.</p>` : ''}
    ${row.starter ? `<p class="connection">“${h(issue.text)}”<br>어디서 볼 수 있는지 확인한 영화 중 AI가 가장 자주 추천한 작품이에요. ${credit(issue)}</p>` : ''}
    ${state.advanced ? `<div class="advanced">${state.advanced.add.map(key => '〈' + name(key) + '〉').join(' ')}도 빼니 ${state.advanced.index}번째 영화가 첫 순서로 왔어요. <button data-do="restore">되돌리기</button></div>` : ''}
    <div class="single-print">${art(row.slug)}<div><b>${movie.year} · ${h(movie.director)} 감독${movie.minutes ? ' · ' + movie.minutes + '분' : ''}${movie.age ? ' · ' + h(movie.age) : ''}</b>
      <p>${h(description)}</p></div></div>`
}

export function sequence(issue, row, line) {
  const stroke = `<svg viewBox="0 0 240 56" class="pen-print" preserveAspectRatio="none" aria-hidden="true"><path d="${penPath(line || defaultLine)}"/></svg>`
  return `<div class="answer-strip">${row.titles.map(key => {
    const title = film(issue, key)
    return row.hit?.includes(key) ? '<s>' + title + stroke + '</s>' :
      key === row.slug ? '<b>' + title + '</b>' : `<span>${title}</span>`
  }).join('')}</div>`
}

function repeatPrint(issue, row, line) {
  const stroke = penPath(line || defaultLine)
  const others = row.titles.length - row.hit.length - 1
  return `<div class="repeat-print">
    <div class="answer-strip">${row.titles.map(key => {
      if (key === row.slug) return `<b>${film(issue, key)}</b>`
      const seen = row.hit.includes(key)
      return `<s class="${seen ? 'personal' : 'repeated-title'}">
        <span class="sr">${seen ? '본 영화' : '다른 답변에도 나온 영화'} </span>${film(issue, key)}<svg class="pen-print" viewBox="0 0 240 56" preserveAspectRatio="none" aria-hidden="true"><path d="${stroke}"/></svg></s>`
    }).join('')}</div>
    <div class="line-key"><span>본 영화 ${nFilms(row.hit.length)}</span>${others ? `<span>다른 답변에도 나온 ${nFilms(others)}</span>` : ''}</div>
  </div>`
}

function repeatProof(issue, row, line) {
  const rest = issue.rows.length - 1
  const archive = recordedAnswer(issue, row)
  const proof = row.titles.map(key => {
    const rows = issue.rows.filter(item => item.id !== row.recordId && item.titles.includes(key))
    const witness = rows.at(-1)
    const example = witness && (recordedAnswer(issue, witness, witness.ai + ' ' + witness.week.slice(5).replace('-', '.')) || answer(issue, witness))
    return `<tr${witness ? '' : ' class="sole-film"'}><th scope="row">${film(issue, key)}</th>
      <td>${rows.length}개</td><td>${example || '여기에만'}</td></tr>`
  }).join('')
  return `<section class="playbill why-ticket only-here" aria-label="추천 근거">
    <div class="stub"><span>이 답변에만 나온 한 편</span>${answer(issue, row)}</div>
    ${repeatPrint(issue, row, line)}
    <p>${openingText(issue, row)}</p>
    <div class="proof-links">${credit(issue)} ${archive}</div>
    <details class="repeat-list"><summary>나머지 ${rest}개 답변과 대조하기</summary>
      <p>${time(row.week)} ${h(row.ai)} 답변을 빼고, 같은 영화가 몇 개의 답변에 더 나왔는지 세어 봤어요.</p>
      <table><thead><tr><th scope="col">영화</th><th scope="col">${rest}개 중</th><th scope="col">다른 답변 예시</th></tr></thead>
        <tbody>${proof}</tbody>
      </table>
      ${archive ? `<a href="/demo/reel#recording" ${ext}>12월 답변 ${issue.rows.length}개 모두 보기 ↗</a>` : ''}
    </details>
  </section>`
}

export function starterText(issue, row) {
  return `GenRank가 매주 AI 여섯 곳에 같은 질문을 했어요. 4주 동안 모은 답변 ${issue.rows.length}개 중 ${issue.films[row.slug].count}개에 〈${name(row.slug)}〉${suffix(row.slug, '이가')} 있어요.`
}

export function featureProof(issue, state, run, row) {
  if (!row) return ''
  if (row.type === 'unique') return repeatProof(issue, row, state.line)
  const introLabel = `〈${name(row.slug)}〉${suffix(row.slug, '을를')} 고른 이유`
  const index = run.steps.indexOf(row)
  const note = oncePerWeek(issue, row.slug)
  const gap = row.type === 'absent' && exception(issue, state.seeds[0])
  let reason
  if (gap) {
    reason = `답변 ${issue.rows.length}개 중 딱 한 번, 〈${film(issue, gap.slug)}〉${suffix(gap.slug, '이가')} 빠졌어요. 그때 나온 영화는 이 두 편이에요.`
  } else if (row.type === 'companion') reason = openingText(issue, row)
  else if (row.starter) reason = starterText(issue, row)
  else if (row.manual) reason = '한 편으로 좁혀지지 않아 이 답변에서 직접 고른 영화예요.'
  else if (row.type) reason = openingText(issue, row)
  else if (index > 0) reason = '앞에 나온 영화까지 차례로 지우면 이 답변에는 한 편만 남아요.'
  else {
    const { together, oneMore } = evidence(issue, new Set(state.seeds))
    const unique = together.length > 1 && oneMore.length === 1
    reason = `이 답변에 나온 ${nFilms(row.titles.length)} 중 본 영화 ${nFilms(row.hit.length)}을 지우니 <strong>〈${name(row.slug)}〉만 남았어요.</strong>`
    if (unique && row.hit.length > 1) reason += ` AI 답변 ${issue.rows.length}개 중 ${together.length}개가 이 ${nFilms(row.hit.length)}을 모두 추천했어요. 거기에 딱 한 편만 더 추천한 건 이 답변뿐이에요.`
  }
  return `<section class="playbill why-ticket" aria-label="추천 근거">
    <div class="stub"><span>${introLabel}</span>${answer(issue, row)}</div>
    ${sequence(issue, row, state.line)}
    <p>${reason}</p>
    ${gap ? `<p>${openingText(issue, row)}</p>` : ''}
    ${staircase(issue, gap) ? `<p class="editorial"><strong>두 집의 계단</strong> 〈기생충〉에서는 비를 맞으며 내려가는 계단을, 〈하녀〉에서는 거실 한가운데 놓인 계단을 눈여겨보세요.</p>` : ''}
    ${note ? fourWeeks(issue, note) : ''}
    <div class="proof-links">${note ? '' : credit(issue)} ${recordedAnswer(issue, row)}</div>
    ${index === 0 && !state.reply && !run.first && !state.done.length ? earlierFilm(issue, state.seeds, run.steps) : ''}
    ${row.type === 'companion' && !state.reply && !state.done.length ? uniqueShortcut(issue, state.seeds, row.slug) : ''}
  </section>`
}

export function stepShortcut(issue, seeds, steps) {
  const featured = newOpening(issue, seeds)
  if (featured && seeds.length) {
    return `<button class="advance" data-do="rare">〈${name(featured)}〉부터 보기 ${arrow}</button>`
  }
  return uniqueShortcut(issue, seeds, steps[0]?.slug)
}

function uniqueShortcut(issue, seeds, current) {
  const other = alternativeOpening(issue, seeds, current)
  if (other) return `<button class="advance" data-do="unique" data-pencil>
    <span>4주간 딱 한 번 추천된 영화 보기<small>여러 답변에 나온 영화도 빼고 골라요</small></span> ${arrow}${penLayer}
  </button>`
  return ''
}

function earlierFilm(issue, seeds, steps) {
  const suggestion = advance(issue, seeds, steps)
  if (!suggestion) return ''
  const index = steps.findIndex(row => row.slug === suggestion.slug) + 1
  return `<button class="advance" data-do="advance">
    <span>${suggestion.add.map((key) => `〈${name(key)}〉`).join(' ')}도 봤다면?<small>${index}주 차 영화를 첫 주로 앞당겨 보기</small></span> ${arrow}
  </button>`
}

export function ticketFinding(issue, seeds, run) {
  if (run.opening?.type === 'unique') {
    const row = run.opening
    return { label: `${issue.rows.length}개 답변 중 딱 한 번`,
      note: `${row.week.slice(5).replace('-', '.')} ${row.ai} · ${row.titles.length}편 중 ${row.titles.length - 1}편은 다른 답변에도 등장` }
  }
  if (run.opening?.type === 'absent') {
    const row = run.opening
    return { label: `〈${programme[seeds[0]].title}〉${suffix(seeds[0], '이가')} 빠진 단 한 번`,
      note: `${row.week.slice(5).replace('-', '.')} ${row.ai} · ${row.titles.map((key) => programme[key].title).join(' · ')}` }
  }
  const note = oncePerWeek(issue, run.steps[0]?.slug)
  if (note) return { label: '매주 딱 한 곳씩, 네 주 연속', note: `〈${programme[note.slug].title}〉 · 4주간 ${note.rows.length}회` }
}
