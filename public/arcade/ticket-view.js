import { icon } from '../art.js'
import { endsInConsonant } from './film-view.js'
import { aiServices, aiMark } from '../ai.js'
import { escapeHtml as h, ext, source } from '../text.js'

const svg = (d, w = 20) => `<svg aria-hidden="true" width="${w}" height="${w}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">${d}</svg>`
export const pen = svg('<path d="m3 21 5-1L21 7a2.4 2.4 0 0 0 0-3.5l-.5-.5A2.5 2.5 0 0 0 17 3L4 16zM15 5l4 4M3 21h18"/>')
export const letter = svg('<rect x="2" y="4.5" width="20" height="15" rx="2"/><path d="m2 6 9 7a2 2 0 0 0 2 0l9-7"/>')
export const swap = svg('<path d="M3 8h18l-5-5M21 16H3l5 5"/>', 17)

export const shortDate = (week) => week.replaceAll('-', '.')
export const ask = (q) => q.slug === 'film-japanese-best-general' ? '잔잔하고 따뜻한 일본 영화' : q.label
const external = (type, item, text) => `<a href="${source(type, item.slug)}" ${ext}>${h(text)}${icon('open', 13)}</a>`
const marks = (n) => `<span class="mt-marks" aria-hidden="true">${Array.from({ length: 24 }, (_, i) =>
  `<i${i < n ? ' class="on"' : ''}></i>`).join('')}</span>`

export function filmStrip(pair, turn) {
  const q = pair.questions[turn]
  return `<div class="mt-rows" data-side="${turn}">
    ${[turn, 1 - turn].map((index) => {
      const m = pair.movies[index]
      const n = q.counts[index]
      return `<div class="mt-film">
        <div><h3 class="${m.name.length > 13 ? 'mt-long' : ''}">${h(m.name)}</h3>${marks(n)}</div>
        <strong><span class="sr-only">답변 24개 중 </span>${n}<small>번</small></strong>
      </div>`
    }).join('')}
  </div>`
}

export function whyThis(pair) {
  const proof = pair.proof
  if (!proof) return '질문에 따라 더 자주 나온 영화가 달라요.'
  const { flips } = proof
  if (flips === 6) return '질문을 바꾸니 여섯 곳 모두 다른 영화를 더 자주 꼽았어요.'
  if (flips === 0) return '합계에서만 순서가 뒤집힌 이유는 뭘까요?'
  return 'AI 여섯 곳 중 ' + flips + '곳에서 더 자주 나온 영화가 달라졌어요.'
}

export function writeLabel(movie) {
  const name = movie.name
  if (name.length > 12) return '이 영화로 편지 쓰기'
  const by = endsInConsonant(movie)
  return '〈' + name + '〉' + (by && by !== 8 ? '으로' : '로') + ' 편지 쓰기'
}

// Recount only if removing services that named neither title on the first
// question actually restores the first lead on the second question.
function recount(pair) {
  const { rows, flips } = pair.proof
  if (flips) return
  const absent = rows.filter(({ cells: [[a, b]] }) => a === 0 && b === 0)
  if (!absent.length) return
  const rest = rows.filter((row) => !absent.includes(row))
  const counts = [0, 1].map((q) => [0, 1].map((m) => rest.reduce((n, row) => n + row.cells[q][m], 0)))
  if (counts[1][0] <= counts[1][1]) return
  return { absent, counts, size: rest.length }
}

function evidenceCells(cells) {
  return cells.map(([a, b]) => `<td>${a > b ? '<b>' + a + '</b>' : a} / ${b > a ? '<b>' + b + '</b>' : b}</td>`).join('')
}

function method(pair) {
  const { proof, movies, questions } = pair
  if (!proof) return ''
  const { flips, similar, comparable, rows } = proof
  const result = flips === 6 ? '여섯 곳 모두 두 질문에서 더 자주 나온 영화가 달랐어요.' :
    !flips ? '합계와 달리, 두 영화의 순서가 뒤집힌 곳은 없어요.' :
    '여섯 곳 중 ' + flips + '곳은 두 질문에서 더 자주 나온 영화가 달랐어요.'
  const comparison = similar === 1 ? '편지로 고른 ' + comparable + '쌍 중 이런 경우는 이 두 편뿐이에요.' :
    '편지로 고른 ' + comparable + '쌍 중 ' + similar + '쌍이 그랬어요.'
  const neutral = rows.filter(({ cells }) => cells.some(([a, b]) => a === b)).length
  const check = recount(pair)
  const group = check && ['', '한', '두', '세', '네', '다섯'][check.absent.length] + ' 곳'
  const toggle = check ? `<p>첫 질문에선 ${h(check.absent.map((r) => r.name).join(', '))}${endsInConsonant(check.absent.at(-1)) ? '이' : '가'} 두 영화 모두 언급하지 않았어요. 이 ${group}을 빼면 두 번째 질문에서도 〈${h(movies[0].name)}〉${endsInConsonant(movies[0]) ? '이' : '가'} 앞서요.</p>
    <input type="checkbox" id="mt-subtotal" aria-controls="mt-by-service"><label for="mt-subtotal">표에서 이 ${group} 빼고 보기</label>` : ''
  return `<h3 id="mt-detail" tabindex="-1">AI 한 곳씩 따로 보면 어땠을까요?</h3>
    <p>${result} ${comparison}</p>
    ${toggle}
    <table id="mt-by-service" class="mt-evidence">
      <caption>한 칸에 ${h(movies[0].name)} / ${h(movies[1].name)} 순으로 적었어요. 질문마다 한 곳당 4번씩 물었어요.</caption>
      <thead><tr><th scope="col">AI</th>${questions.map((q) => `<th scope="col">${external('q', q, ask(q))}</th>`).join('')}</tr></thead>
      ${check ? `<tbody class="mt-sums" aria-live="polite" aria-atomic="true">
        <tr><th scope="row">전체 ${rows.length}곳</th>${evidenceCells(questions.map((q) => q.counts))}</tr>
        <tr><th scope="row">나머지 ${check.size}곳</th>${evidenceCells(check.counts)}</tr>
      </tbody>` : ''}
      <tbody>${rows.map((row) => `<tr${check?.absent.includes(row) ? ' class="mt-zero"' : ''}><th scope="row">${aiMark(row.name, 15)}${h(row.name)}${row.reversed ? '<small>순서 바뀜</small>' : ''}</th>
        ${evidenceCells(row.cells)}</tr>`).join('')}</tbody>
    </table>
    <p>${neutral ? '여섯 곳 중 ' + neutral + '곳은 한 질문에서 동률이라 순서가 뒤집힌 것으로 세지 않았어요. ' : ''}4주 합계를 비교했어요. 같은 주에 답이 바뀌었다는 뜻은 아니에요.</p>`
}

export function responseLine({ pair, choice, reaction }, reader = false) {
  if (reaction !== 0 && reaction !== 1) return ''
  const q = pair.questions[reaction]
  const name = ask(q)
  if (!reader) return choice === reaction ? '두 사람 모두 ‘' + name + '’ 쪽을 골랐어요.' :
    '보낸 사람은 ‘' + ask(pair.questions[choice]) + '’, 받은 사람은 ‘' + name + '’ 쪽을 골랐어요.'
  return choice === reaction ?
    '친구도 ‘' + name + '’ 쪽을 골랐어요. 둘의 마음이 통했네요.' :
    '내가 고른 ‘' + name + '’에선 〈' + pair.movies[reaction].name + '〉 ' + q.counts[reaction] +
    '번, 친구가 보낸 〈' + pair.movies[choice].name + '〉 ' + q.counts[choice] + '번이었어요.'
}

// A printed stub also works on the back of the ticket. Each number links
// to its question column and its film row through the source table.
export function record(pair, week, stats) {
  const { movies, questions } = pair
  return `<details class="mt-record" id="sources">
    <summary><span>GenRank API · ${week} 기준 4주</span><b>출처 보기 ${icon('down', 15)}</b></summary>
    <div>
      <h2>어떤 질문에 몇 번 나왔을까요?</h2>
      <p>${questions[0].from}부터 ${week}까지, 매주 AI 여섯 곳이 같은 질문에 한 답변을 모았어요. 한 답변에서 같은 영화가 여러 번 나와도 한 번으로 셉니다.</p>
      <ul class="mt-logos">${aiServices.map((name) => `<li>${aiMark(name, 15)}${h(name)}</li>`).join('')}</ul>
      <table>
        <caption>질문마다 답변 24개 중 해당 제목이 나온 횟수</caption>
        <thead><tr><th scope="col">영화</th>${questions.map((q) => `<th scope="col">${external('q', q, ask(q))}</th>`).join('')}</tr></thead>
        <tbody>${movies.map((m, i) => `<tr><th scope="row">${external('e', m, m.original)}</th>${questions.map((q) => `<td>${q.counts[i]}번</td>`).join('')}</tr>`).join('')}</tbody>
      </table>
      ${method(pair)}
      <h3>GenRank에서 질문 원문 보기</h3>
      ${questions.map((q) => `<p>${external('q', q, q.text)}</p>`).join('')}
      <p>${external('c', { slug: questions[0].category }, '같은 분류의 다른 질문')}</p>
      ${stats ? `<h3>왜 이 두 편인가요?</h3>
      <p>영화 질문 ${stats.questions}개에서 두 제목이 함께 집계된 질문만 골랐어요. 질문에 따라 더 자주 나온 쪽이 바뀐 조합은 ${stats.turns}쌍이었어요.</p>
      <p>두 질문에서 각각 ${stats.minGap}번 이상 차이가 난 ${stats.strong}쌍 중 같은 분류에서 비교할 수 있고 제목을 구별할 수 있는 ${stats.total}쌍을 편지에 담았어요. 제목이 비슷해도 횟수를 합치지 않았습니다.</p>` : ''}
      <p>각각 다른 질문에 대한 기록이에요. 두 영화가 한 답변에 같이 나왔다는 뜻은 아니에요. 원문은 새 측정 주가 되면 달라질 수 있어요.</p>
      <button type="button" data-mail="hide-source">접기 ${icon('close', 15)}</button>
    </div>
  </details>`
}

export function seal(date) {
  return `<svg class="mt-stamp" aria-hidden="true" viewBox="0 0 128 94" stroke="currentColor" fill="none">
    <g transform="rotate(-12 80 47)">
      <circle cx="80" cy="47" r="42" stroke-width="1.8"/><circle cx="80" cy="47" r="38" stroke-width=".9"/>
      <path d="M46 30h68M46 64h68M65 24l5-4 4 4 8-8 8 8M88 24l4-3 4 3"/>
      <g text-anchor="middle" fill="currentColor" stroke="none" font-family="serif" font-weight="700">
        <text x="80" y="46" font-size="13">THE ONE</text>
        <text x="80" y="58" font-size="10">${h(date)}</text>
        <text x="80" y="76" font-size="10" letter-spacing="2">CINE</text>
      </g>
    </g>
    <path d="M1 48q10 5 25-3t25-3M1 54q10 5 25-3t25-3M1 60q10 5 25-3t25-3M1 66q10 5 25-3t25-3" stroke-width="1.2"/>
  </svg>`
}

export function writtenOn(expires) {
  const ms = expires ? expires - 14 * 86400000 : Date.now()
  return shortDate(new Date(ms + 9 * 3600000).toISOString().slice(0, 10))
}

export function opening(pair, choice) {
  const [a, b] = [pair.questions[choice], pair.questions[1 - choice]]
  const object = (q) => '‘' + ask(q) + '’' + (endsInConsonant({ name: ask(q) }) ? '을' : '를')
  return `AI에게 ${object(a)} 물었을 땐 24번 중 ${a.counts[choice]}번, ${object(b)} 물었을 땐 ${b.counts[choice]}번 나왔어요.`
}

export function letterBody({ pair, week, choice, note, reply, reaction, expires }) {
  const sent = writtenOn(expires)
  return `<article class="mt-card mt-paper">
    <div class="mt-cap"><b>영화 편지</b><span>THE ONE &nbsp; / &nbsp; ${sent}</span></div>
    <div class="mt-written">
      <div class="mt-salute"><div><p>${reply ? h(ask(pair.questions[choice])) : '권하고 싶은 영화'}</p>
        <h2>${h(pair.movies[choice].name)}</h2></div>${seal(sent.slice(2))}</div>
      ${reply ? '' : `<div class="mt-opener">${h(opening(pair, choice))}</div>`}
      <div class="mt-mail-line"><p>보낸 한 줄</p><blockquote>${h(note)}</blockquote></div>
      ${reply ? `<div class="mt-mail-line mt-reply"><p>답장</p><blockquote>${h(reply)}</blockquote>${Number.isInteger(reaction) ? `<div class="mt-reaction">${h(responseLine({ pair, choice, reaction }))}</div>` : ''}</div>` : ''}
    </div>
    <div class="mt-stub">
      <table><caption>질문마다 답변 24개 중 나온 횟수</caption>
        <thead><tr><th scope="col">AI에 물은 말</th>${[choice, 1 - choice].map((i) => `<th scope="col">${h(pair.movies[i].name)}</th>`).join('')}</tr></thead>
        <tbody>${[choice, 1 - choice].map((i) => {
          const q = pair.questions[i]
          return `<tr><th scope="row">${h(ask(q))}</th>${[choice, 1 - choice].map((j) =>
            `<td>${q.counts[j]}번${marks(q.counts[j])}</td>`).join('')}</tr>`
        }).join('')}</tbody>
      </table>
    </div>
    <div class="mt-credit">${reply ? '' : `<span>${h(whyThis(pair))}</span>`}GenRank API · ${week} 기준 4주</div>
  </article>`
}
