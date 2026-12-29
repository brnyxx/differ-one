import { escapeHtml as h, ext, source, endsInConsonant } from './text.js'
import { aiMark, aiServices } from './ai.js'
import { contactPlate } from './reel-art.js'
import { art, brand, credit, film, ledger, time, arrow, recordedAnswer } from './reel-view.js'
import { advance, exception, oncePerWeek, openingEvidence, staircase } from './reel-discovery.js'
import { programme } from './reel-programme.js'
import { penLayer } from './reel-cut-model.js'
import { viewing } from './reel-watch.js'

const name = (key) => h(programme[key].title)
const suffix = (key, endings) => endings[endsInConsonant({ name: programme[key].title }) ? 0 : 1]
const titles = (issue, keys) => keys.map((key) => '〈' + film(issue, key) + '〉').join(' ')
const answer = (issue, row) => `<a class="from-answer" href="${source('q', issue.slug)}" ${ext}>${brand(row.ai)} ${time(row.week)} ↗</a>`
const interview = '<a href="https://www.khan.co.kr/article/201905221927001" ' + ext + '>칸 기자회견 ↗</a>'
const intro = '봉준호 감독은 〈기생충〉의 계단 장면을 구상하며 김기영 감독의 〈하녀〉를 다시 봤다고 해요.'

function contacts(issue, gap) {
  const weeks = [...new Set(issue.rows.map((row) => row.week))]
  return `<span class="contact-print" aria-hidden="true">${contactPlate(gap.slug)}
    <span class="contact-row heads"><i></i>${aiServices.map((ai) => `<span title="${h(ai)}">${aiMark(ai, 17)}</span>`).join('')}</span>
    ${weeks.map((week) => `<span class="contact-row">
      <time datetime="${week}">${week.slice(5).replace('-', '.')}</time>
      ${issue.rows.filter((row) => row.week === week).map((row) =>
        row.id === gap.row.id ? '<span class="exception">?</span>' :
          `<span class="repeated"><svg viewBox="0 0 160 120"><use href="#weekly-print"/></svg></span>`).join('')}
    </span>`).join('')}
  </span>`
}

export function featureEntry(issue, gap, custom) {
  const { slug, count, row, run } = gap
  const lead = run.opening.slug
  const note = staircase(issue, gap)
  return `<div class="sheet opening special">
    <div class="brief">
      <p class="edition">집에서 여는 금요 영화제 · 매주 금요일 저녁 8시</p>
      <h1 id="headline" tabindex="-1">본 영화는 빼고,<br>이번엔 뭘 볼까<span class="ink">?</span></h1>
      <p class="dek">AI 추천 목록에서 본 영화를 지워 보세요.<br>금요일마다 볼 영화가 한 편씩 정해져요.</p>
      <div id="returning"></div>
      <div class="colophon">${credit(issue)}<br>GenRank가 AI 여섯 곳에 매주 같은 질문을 했어요.</div>
    </div>
    <div class="playbill contact">
      <div class="stub"><a href="${source('q', issue.slug)}" ${ext}>${h(issue.text)} ↗</a><strong>${issue.rows.length}개 답변</strong></div>
      <h2>${issue.rows.length}번 중 ${count}번 나온 〈${film(issue, slug)}〉.<br><em>나머지 한 번</em>엔 뭘 꼽았을까요?</h2>
      <div class="reveal">
        ${contacts(issue, gap)}
        <button class="premiere primary" data-demo="${h(slug)}" data-pencil aria-label="${name(slug)} 빼고 상영표 만들기">
          <span>〈${name(slug)}〉 지워 보기<small>가로로 줄을 긋거나 눌러 보세요</small></span>
          <svg aria-hidden="true" width="37" height="32" viewBox="0 0 37 32" fill="none" stroke="currentColor" stroke-width="2"><path d="M1 28c19-7 23 3 34-1M27 3l6 6-14 14-9 2 3-8zM22 8l6 6M13 17l6 6"/></svg>
          ${penLayer}
        </button>
      </div>
      ${custom}
      <noscript><p>아래에서 이번 상영표와 날짜별 답변을 열 수 있어요. 영화를 직접 고르려면 자바스크립트를 켜 주세요.</p></noscript>
    </div>
  </div>
  <div class="entry-tail">
    <div class="mobile-credit">${credit(issue)} · AI 여섯 곳</div>
    <details class="origin festival-origin"><summary>〈${name(slug)}〉${suffix(slug, '이가')} 빠진 답변과 상영표 보기</summary>
      <div class="details" id="festival-story">
        <p>${credit(issue)} · 〈${film(issue, slug)}〉${suffix(slug, '이가')} 없는 답변은 ${answer(issue, row)} 하나예요. 여기에 나온 영화는 ${titles(issue, row.titles)} 두 편이에요.</p>
        ${note ? `<p>${intro} ${interview} 〈살인의 추억〉은 봉준호 감독이 직접 만든 영화고요.</p>` : ''}
        <p>${openingText(issue, run.opening)} ${run.steps.length > 1 ? '첫 주에 볼 〈' + name(lead) + '〉도 지우고, 한 편만 남는 답변을 찾아 다음 작품을 정해요.' : '한 편만 남는 다음 답변이 없어 여기까지 편성했어요.'}</p>
        <ol class="origin-runs">${run.steps.map((step, i) => `<li>${i+1}주 차 · 〈${film(issue, step.slug)}〉 ${answer(issue, step)}
          <a href="${h(viewing(step.slug).href)}" ${ext}>${h(viewing(step.slug).caption)} ↗</a></li>`).join('')}</ol>
        ${ledger(issue, openingEvidence(issue, [slug], run.opening))}
      </div>
    </details>
  </div>`
}

export function openingText(issue, row) {
  const label = row.type === 'absent' ? '이 답변' : row.type === 'other' ? '다른 답변' : '본 영화가 함께 나온 답변'
  const titles = row.left.filter((key) => issue.films[key].eligible)
  if (titles.length === 1) return `${label}에 남은 제목 중 작품 정보와 관람처를 확인한 영화는 〈${name(row.slug)}〉 한 편이에요.`
  const n = issue.films[row.slug].count
  const tie = titles.some((key) => key !== row.slug && issue.films[key].count === n)
  if (titles.length === 2 && row.left.length === 2 && !tie) {
    const other = titles.find((key) => key !== row.slug)
    return `4주 동안 〈${name(other)}〉${suffix(other, '은는')} ${issue.films[other].count}번, 〈${name(row.slug)}〉${suffix(row.slug, '은는')} ${n}번. 덜 나온 영화부터 볼게요.`
  }
  return `${label}에서 ${row.left.length === titles.length ? '남은' : '관람처를 확인한'} ${titles.length}편 중 4주 동안 가장 적게 나온 작품이에요(${n}회).${tie ? ' 횟수가 같아서 먼저 적힌 작품을 골랐어요.' : ''}`
}

function doubleBill(issue, gap) {
  const annotated = staircase(issue, gap)
  return `<div class="two-prints">${gap.row.titles.map((key) =>
    `<div>${art(key)}<strong>${film(issue, key)}</strong><span>${annotated ?
      (key === '하녀' ? '봉준호가 다시 본 영화' : '봉준호가 만든 영화') :
      programme[key].director + ' · ' + programme[key].year}</span></div>`).join('')}</div>`
}

export function fourWeeks(issue, note) {
  return `<div class="four-weeks">
    <p>네 주 내내 AI 여섯 곳 중 <strong>딱 한 곳씩만</strong> 〈${film(issue, note.slug)}〉${suffix(note.slug, '을를')} 언급했어요.</p>
    ${note.common.length ? `<p>네 번 모두 ${titles(issue, note.common)}${note.common.length > 1 ? '도 함께' : '도'} 나왔어요.</p>` : ''}
    <div>${note.rows.map((row) => answer(issue, row)).join('')}</div>
    <span>${credit(issue)}</span>
  </div>`
}

export function firstFeature(issue, state, run) {
  const { seeds } = state
  const first = run.steps[0]
  const opening = run.opening
  const gap = opening?.type === 'absent' && exception(issue, seeds[0])
  if (gap && gap.row.titles.length === 2) {
    const story = staircase(issue, gap)
    return `<p class="edition">${answer(issue, gap.row)} · 〈${name(gap.slug)}〉${suffix(gap.slug, '이가')} 빠진 유일한 답변</p>
      <h1 id="headline" tabindex="-1">${story ? '〈기생충〉은 빠졌는데,<br>두 편 다 봉준호와 인연이 있어요' : '이 두 편이 나왔어요'}<span class="ink">.</span></h1>
      ${doubleBill(issue, gap)}
      <span class="measure">${credit(issue)} ${recordedAnswer(issue, gap.row) || '· 답변 ' + issue.rows.length + '개'}</span>
      ${story ? `<p class="editorial"><strong>계단에 얽힌 이야기</strong> ${intro} ${interview}</p>` : ''}
      <p class="opening-rule">${openingText(issue, opening)}</p>`
  }
  const note = oncePerWeek(issue, first.slug)
  const movie = programme[first.slug]
  return `<p class="edition">${time(state.start)} 금요일에 볼 영화</p>
    <h1 id="headline" tabindex="-1">〈${name(first.slug)}〉</h1>
    ${state.advanced ? `<div class="advanced">${state.advanced.add.map((key) => '〈' + name(key) + '〉').join(' ')}도 빼니 ${state.advanced.index}주 차 영화가 첫 주로 앞당겨졌어요. <button data-do="restore">되돌리기</button></div>` : ''}
    <div class="single-print">${art(first.slug)}<div><b>${movie.year} · ${h(movie.director)} 감독${movie.minutes ? ' · ' + movie.minutes + '분' : ''}</b>
      <p>${h(movie.intro)}</p></div></div>
    ${note ? fourWeeks(issue, note) : `<div class="first-list">
      ${answer(issue, first)}<p>${first.titles.map((key) => first.hit.includes(key) ? '<s>' + film(issue, key) + '</s>'
        : key === first.slug ? '<b>' + film(issue, key) + '</b>' : film(issue, key)).join(' · ')}</p>
      <p>${opening ? openingText(issue, opening) : '본 영화를 빼면 이 답변에는 이 작품만 남아요.'}</p>${credit(issue)}
    </div>`}`
}

export function stepShortcut(issue, seeds, steps) {
  const suggestion = advance(issue, seeds, steps)
  if (!suggestion) return ''
  return `<button class="advance" data-do="advance">
    ${suggestion.add.map((key) => `〈${name(key)}〉`).join(' ')}도 봤다면? ${arrow}
  </button>`
}

export function ticketFinding(issue, seeds, run) {
  if (run.opening?.type === 'absent') {
    const row = run.opening
    return { label: `〈${programme[seeds[0]].title}〉${suffix(seeds[0], '이가')} 빠진 단 한 번`,
      note: `${row.week.slice(5).replace('-', '.')} ${row.ai} · ${row.titles.map((key) => programme[key].title).join(' · ')}` }
  }
  const note = oncePerWeek(issue, run.steps[0]?.slug)
  if (note) return { label: '매주 딱 한 곳씩, 네 주 연속', note: `〈${programme[note.slug].title}〉 · 4주간 ${note.rows.length}회` }
}
