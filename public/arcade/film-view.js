import { aiBadge, h } from './common.js'
import { icon } from '../art.js'
import { ext, source } from '../text.js'

const date = (week) => week.slice(5).replace('-', '.')
const letter = (n) => 'ABC'[n]
export const filmLink = (movie) => `<a href="${source('e', movie.slug)}" ${ext}>${h(movie.name)}</a>`
export const filmSource = (face) => `<a href="${source('q', face.slug)}" ${ext}>GenRank 질문 원문 ${icon('right', 13)}</a>
  <time datetime="${face.week}">${face.week} 기준 4주</time>`
export const quoted = (movie) => '〈' + movie.name + '〉'
export function endsInConsonant(anchor) {
  const c = anchor.name.at(-1)
  return /[가-힣]/.test(c) ? (c.charCodeAt(0) - 44032) % 28 : /[013678lmnrLMNR]/.test(c)
}

export const joiner = (movie) => endsInConsonant(movie) ? '과' : '와'
export function filmQuestion(anchor) {
  return quoted(anchor) + joiner(anchor) + ' 딱 한 번만 함께 추천된 영화는?'
}

export function clueRows(face, clue) {
  return `<p>${h(quoted(face.anchor))}${endsInConsonant(face.anchor) ? '이' : '가'} 나온 답변 ${clue.length}개예요. 보기 중 딱 한 번 나오는 제목을 찾아보세요.</p>
    <ul>${clue.map(({ week, ai, also }) => `<li>
      <span><time datetime="${week}">${date(week)}</time> ${aiBadge(ai, 15)}</span>
      <b>${also.length ? also.map((i) => h(face.choices[i].name)).join(' · ') : '보기 중 없음'}</b>
    </li>`).join('')}</ul><div class="fq-cite">${filmSource(face)}</div>`
}

export function resultRows(face, answer, pick, counts) {
  const { hits, correct } = answer
  const only = hits[correct][0]
  const first = face.choices[0].n
  const same = face.choices.every((m) => m.n === first)
  return `<h2 class="fq-verdict" tabindex="-1">${pick == null ? '' : pick === correct ? '맞혔어요!' : '아쉬워요!'} <span>정답은 ${h(quoted(face.choices[correct]))}</span></h2>
    <p class="fq-reason">${only.week.slice(5,7).replace(/^0/, '')}월 ${Number(only.week.slice(8))}일, ${aiBadge(only.ai, 17)} 답변에만 두 영화가 함께 나왔어요.</p>
    <div class="fq-tally">
      <div><span>${same ? '세 편 모두 ' + first + '번씩 추천' : '영화별 추천 횟수'}</span><strong>${counts ? '득표 · ' : ''}${filmLink(face.anchor)}${joiner(face.anchor)} 함께</strong></div>
      ${face.choices.map((m, i) => `<div ${i === correct ? 'class="fq-right"' : ''}>
        <span><b>${letter(i)}</b>${filmLink(m)} ${i === pick ? '<em>내 답</em>' : ''}${same ? '' : ' · ' + m.n + '번'}</span>
        <strong>${counts ? `<span data-votes="${i}">${counts[i]}표</span>` : ''}${hits[i].length}번</strong>
      </div>`).join('')}
    </div>`
}

export function recordDetail(face, answer) {
  return `<details class="fq-proof"><summary>누가 언제 함께 추천했나요?</summary>
    <p>“${h(face.question)}”이라는 질문에 AI 여섯 곳이 4주 동안 답했어요. ${filmLink(face.anchor)}${endsInConsonant(face.anchor) ? '은' : '는'} 전체 답변 24개 중 ${face.anchor.n}개에 나왔어요.</p>
    ${face.choices.map((m, i) => `<section><b>${filmLink(m)} · 함께 나온 답변 ${answer.hits[i].length}개</b>
      ${answer.hits[i].length ? `<ul>${answer.hits[i].map(({ week, ai }) => `<li><time datetime="${week}">${date(week)}</time>${aiBadge(ai, 15)}</li>`).join('')}</ul>` : ''}</section>`).join('')}
    <div class="fq-cite">${filmSource(face)}</div></details>`
}
