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

// A guest's choice comes first. Only the owner sees the most popular wrong
// answer as the default, and only when there is a single leader.
export function replyPlan(face, view) {
  const { replies, pick, counts, owner, answer } = view
  const available = replies?.findIndex(Boolean) ?? -1
  if (available < 0) return null
  let index = available
  let label = '오답을 골라 새 문제 내기'
  let note = '보기는 그대로 두고 문제 속 영화만 바꿔요.'
  if (owner) {
    const wrong = counts.map((n, i) => i === answer.correct ? 0 : n)
    const most = Math.max(...wrong)
    if (!most) return null
    const leader = wrong.indexOf(most)
    if (leader !== wrong.lastIndexOf(most)) {
      note = '두 오답이 ' + most + '표씩 받았어요.'
    } else if (replies[leader]) {
      index = leader
      label = '이 오답으로 다시 문제 내기'
      note = '가장 많이 고른 오답은 ' + quoted(face.choices[index]) + ' · ' + most + '표'
    } else {
      note = '가장 많이 고른 오답으로는 새 문제를 만들 수 없어요. 다른 오답을 써 볼까요?'
    }
  } else if (pick !== answer.correct) {
    if (replies[pick]) {
      index = pick
      label = '내 답이 맞는 새 문제 보기'
      note = quoted(face.anchor) + ' 대신 ' + quoted(replies[pick].anchor) + (endsInConsonant(replies[pick].anchor) ? '이라면?' : '라면?')
    } else {
      note = '내가 고른 답으로는 새 문제가 없어요. 다른 오답을 써 볼까요?'
    }
  }
  return { index, label, note }
}

export function replyTable(face, before, after) {
  const { anchor, answer } = after
  const chosen = face.choices[answer.correct]
  const once = answer.hits[answer.correct][0]
  const score = (a, i) => `<td${a.correct === i ? ' class="is-correct"' : ''}>${a.hits[i].length}번${a.correct === i ? '<small>정답</small>' : ''}</td>`
  return `<h3>${h(filmQuestion(anchor))}</h3>
    <p>이번엔 <b>${h(quoted(chosen))}</b>${endsInConsonant(chosen) ? '이' : '가'} 정답이에요.</p>
    <table>
      <caption>보기 세 편이 문제 속 영화와 함께 나온 횟수</caption>
      <thead><tr><th scope="col">보기</th><th scope="col"><small>푼 문제</small>${filmLink(face.anchor)}</th>
        <th scope="col"><small>새 문제</small>${filmLink(anchor)}</th></tr></thead>
      <tbody>${face.choices.map((m, i) => `<tr><th scope="row">${filmLink(m)}</th>${score(before, i)}${score(answer, i)}</tr>`).join('')}</tbody>
    </table>
    <p class="fq-reason">${Number(once.week.slice(5, 7))}월 ${Number(once.week.slice(8))}일 ${aiBadge(once.ai, 16)} 답변에서만 ${h(quoted(anchor))}${joiner(anchor)} ${h(quoted(chosen))}${endsInConsonant(chosen) ? '이' : '가'} 함께 나왔어요.</p>`
}
