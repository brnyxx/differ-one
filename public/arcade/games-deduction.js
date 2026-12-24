import { icon, illustration } from '../art.js'
import { aiMark, aiName } from '../ai.js'
import { mascot } from './art.js'
import { action, aiBadge, h, modelBadges, sourceLinks } from './common.js'
import { initialsOf, solo, topics } from './data.js'
import { cases, comboMultiplier, evidence, shotPoints } from './puzzles.js'
import {
  count, gameName, label, lead, leaderboard, onPlay, proof, receipt, roundLead, scrollToBoard, waitMotion,
} from './puzzle-ui.js'

const mark = (s) => s.n === 1 ? '🎯' : s.n === 0 ? '💥' : s.n <= 2 ? '🟢' : '🟡'
const strongest = (options) => options.find((s) => s.n && s.n <= 2)

// The number on each choice is also its shortcut. Use the existing click path
// so a key cannot bypass a disabled clue, a pending turn or the IME.
function choiceKeys(root) {
  document.addEventListener('keydown', (event) => {
    if (event.defaultPrevented || event.repeat || event.isComposing || event.keyCode === 229 ||
        event.ctrlKey || event.altKey || event.metaKey || event.shiftKey || root.hasAttribute('aria-busy') ||
        document.querySelector('dialog[open]') || event.target.closest?.('input, textarea, select, [contenteditable]')) return
    if (event.target !== document.body && !root.contains(event.target)) return
    if (event.key === 'Enter') {
      if (!event.target.matches?.('[role=status], h2, .pz-lead')) return
    } else if (!/^[1-6]$/.test(event.key) && !['ArrowUp', 'ArrowDown'].includes(event.key)) return
    const button = root.querySelector(`button[aria-keyshortcuts~="${event.key}"]:enabled`)
    if (!button) return
    const bounds = button.getBoundingClientRect()
    if (bounds.bottom <= 0 || bounds.top >= innerHeight) return
    event.preventDefault()
    button.click()
  })
}
const keyCap = (i) => `<kbd class="pz-key" aria-hidden="true">${i + 1}</kbd>`

function nextButton(text) {
  return `<button type="button" class="primary pz-next" data-play="next" aria-keyshortcuts="Enter">${text} ${icon('arrow', 18)}</button>`
}

// A daily result is a challenge for friends, so only share marks, date and points.
function drawShots(targets, score, maxScore, daily) {
  return (c) => {
    c.save()
    c.textAlign = 'center'
    targets.forEach((s, i) => {
      const x = 238 + 302 * i
      c.fillStyle = s.n === 0 ? '#46253b' : s.n <= 2 ? '#163d3b' : '#40324c'
      c.beginPath()
      c.roundRect(x - 136, 508, 272, 282, 25)
      c.fill()
      c.fillStyle = '#fff'
      c.font = '130px "Apple Color Emoji", "Noto Color Emoji", "Segoe UI Emoji", sans-serif'
      c.fillText(mark(s), x, 693)
    })
    c.fillStyle = '#8dffd0'
    c.font = '900 124px One, sans-serif'
    c.fillText(score + ' / ' + maxScore + '점', 540, 982)
    c.fillStyle = '#e9e3ff'
    c.font = '700 38px One, sans-serif'
    c.fillText(daily ? '오늘 자정까지 같은 세 문제로 내 기록에 도전해 봐!' : '연습할 때마다 세 문제가 새로 나와요.', 540, 1092, 920)
    c.restore()
  }
}

async function sniper(ctx) {
  const { root, data } = ctx
  const params = new URLSearchParams(location.search)
  const invite = params.get('vs')?.slice(0, 17)
  const hintText = '오답 두 장을 알려 줘요. 점수는 깎이지 않아요.'
  let state
  function challenge() {
    const { opponent, score, expired, round, day } = state
    if (expired) return `<p class="tiny center gold">도전장이 만료됐어요. ${h(day)} 문제로 다시 도전해 보세요.</p>`
    if (opponent === undefined) return ''
    const diff = score - opponent
    const outcome = !diff ? '무승부!' : (diff > 0 ? '승리!' : '패배') + '　' + Math.abs(diff) + '점 차'
    return `<div class="pz-challenge" role="status">
      <b>${round ? '친구의 도전장' : outcome}</b><span>친구 ${opponent}점 · 나 ${score}점</span>
    </div>`
  }
  function start() {
    const { round, history, score, daily, maxScore } = state
    if (!round) return recap()
    const question = data.bySlug.get(round.q)
    root.innerHTML = `<div class="stack pz-sniper">
      <div class="between">
        <div class="pz-tabs">
          ${action('오늘의 3문제', 'data-play="daily" aria-pressed="' + daily + '"', daily ? 'primary' : 'secondary')}
          ${action('무한 연습', 'data-play="practice" aria-pressed="' + !daily + '"', !daily ? 'primary' : 'secondary')}
        </div>
        <div class="pz-shots">${[0, 1, 2].map((i) =>
          `<i aria-hidden="true" class="${i < history.length ? 'spent' : i === history.length ? 'live' : ''}"></i>`).join('')}
          <b><span class="sr-only">누적 </span>${score}점</b></div>
      </div>
      ${challenge()}
      <div class="pz-mission">
        <div><small>${h(topics[question.topic])} · ${history.length + 1} / 3</small>
          <h2>${h(question.text)}</h2>
          <p>AI가 ${data.byQuestion.get(round.q)[0].d}번 중 <b>딱 ${round.goal}번</b> 추천한 답을 고르세요.</p></div>
        <div class="pz-bullseye" aria-hidden="true">${illustration(question.topic)}<b>${round.goal}번</b></div>
      </div>
      <div class="pz-hint">${action('힌트 보기', 'data-play="scan" aria-pressed="false"', 'secondary')}
        <p aria-live="polite">${hintText}</p></div>
      <div class="pz-targets" role="group" aria-label="여섯 장 중 한 장 선택">${round.targets.map((s, i) =>
        `<button type="button" class="choice pz-target" data-play="shoot" data-i="${i}" aria-keyshortcuts="${i + 1}">
          ${keyCap(i)}<strong>${h(s.name)}</strong><small></small>
        </button>`).join('')}</div>
      <p class="tiny muted center">정답 ${shotPoints(round.goal)}점 · 한 번도 안 나온 두 장은 0점<br>
        ${daily ? `세 문제 합계 ${maxScore}점 만점 · ${state.eligible ? '최대 ' + Math.round(maxScore * .6) + ' NC' : '오늘 보상은 이미 받았어요'}` : '연습은 몇 번이든 할 수 있어요. NC는 받지 않아요.'}</p>
    </div>`
  }
  function scan(button) {
    const { targets, q, excluded, otherCount, aiCount } = state.round
    const appearances = targets.map(({ id }) => data.byId.get(id).signals.filter((s) => s.q !== q).length)
    const tied = appearances.filter((n, i) => n === otherCount && !excluded.includes(i)).length > 1
    const level = (Number(button.dataset.level || 0) + 1) % (tied ? 3 : 2)
    button.dataset.level = level
    button.setAttribute('aria-pressed', String(level > 0))
    button.textContent = !level ? '힌트 보기' : tied && level === 1 ? 'AI 수 비교하기' : '힌트 닫기'
    const clue = otherCount ? `정답은 다른 질문 ${otherCount}개에도 나왔어요.` : '정답은 이 질문에만 나왔어요.'
    root.querySelector('.pz-hint p').textContent = level === 2
      ? `${clue} 이 질문에선 AI ${aiCount}곳이 추천했어요.` : level ? clue : hintText
    targets.forEach(({ voters }, i) => {
      const target = root.querySelector(`[data-play="shoot"][data-i="${i}"] small`)
      target.textContent = level ? `다른 질문 ${appearances[i]}개${level === 2 ? ' · AI ' + voters + '곳' : ''}` : ''
    })
    excluded.forEach((i, type) => {
      const target = root.querySelector(`[data-play="shoot"][data-i="${i}"]`)
      target.classList.toggle('pz-detected', level > 0)
      target.querySelector('small').textContent = level
        ? (type ? '오답 · 18번 이상 추천' : '함정 · 0번 추천') : ''
    })
  }
  function shot() {
    const { history, score, round } = state
    const { q, options, index, points } = history.at(-1)
    const chosen = options[index], rare = strongest(options)
    const previous = chosen.original && data.signal(chosen.id, chosen.original)
    const verdict = chosen.n === 0 ? '함정이에요' : chosen === rare ? '정답!' : '부분 점수!'
    const reason = chosen.n === 0
      ? `<p>이 질문에선 한 번도 안 나왔어요. ‘${h(label(data, previous))}’에선 ${previous.n}번 나왔어요.</p>${sourceLinks(previous)}`
      : `<p>AI가 ${chosen.d}번 중 ${chosen.n}번 추천했어요.</p>
         <div class="pz-by">${modelBadges(chosen)}</div>${sourceLinks(chosen)}`
    root.innerHTML = `<div class="stack pz-sniper">
      ${lead(`${history.length}/3　${label(data, { q })}`, '누적 ' + score + '점')}
      <div class="pz-shot ${chosen === rare ? 'hit' : chosen.n ? 'partial' : 'miss'}" role="status">
        <div class="between"><h2>${verdict} <b>+${points}점</b></h2>${mascot(chosen === rare ? 3 : 2, 39)}</div>
        <strong>내 선택 · ${h(chosen.name)}</strong>${reason}
        ${chosen === rare ? '' : `<div class="pz-correct"><b>정답 · ${h(rare.name)}</b>
          <p>AI가 딱 ${rare.n}번 추천했어요. ${modelBadges(rare)}</p>${sourceLinks(rare)}</div>`}
      </div>
      ${nextButton(round ? '다음 문제' : '세 문제 결과 보기')}
      <div class="pz-targets">${options.map((s, i) =>
        `<div class="pz-target pz-revealed ${s.n ? s.n <= 2 ? 'pz-rare' : '' : 'pz-blank'} ${i === index ? 'pz-hit' : ''}">
          <small>${i === index ? '내 선택 · ' : ''}${!s.n ? '함정' : s === rare ? '정답' : s.n >= 18 ? '자주 나온 답' : '다른 답'}</small>
          <strong>${h(s.name)}</strong><b>${count(s)} · +${shotPoints(s.n)}점</b>
          <small>${s.by.length ? s.by.map(([ai]) => aiMark(ai, 16) + `<span class="sr-only">${h(aiName(ai))} </span>`).join('') : '다른 질문에만 나옴'}</small></div>`).join('')}</div>
      ${proof(data, options, '카드 여섯 장의 추천 기록')}
    </div>`
    scrollToBoard(root)
  }
  function recap() {
    const { daily, day, history, score, maxScore } = state
    const targets = history.map((s) => s.options[s.index])
    const glyphs = targets.map(mark).join('')
    const title = score + ' / ' + maxScore + '점'
    const subtitle = daily ? '오늘의 3문제 · ' + day : '무한 연습'
    const url = new URL(location.pathname, location.origin)
    if (daily) url.searchParams.set('vs', state.invite)
    else url.searchParams.set('practice', '1')
    root.innerHTML = `<div class="stack pz-sniper">
      ${receipt(subtitle, title, `정답 ${targets.filter((s) => s.n && s.n <= 2).length}개 · ${daily ? '오늘 보상 ' + state.reward + ' NC' : '연습 기록'}`, `<div class="pz-marks">${history.map((row, i) =>
        `<span class="${targets[i].n === 0 ? 'miss' : targets[i].n <= 2 ? 'correct' : ''}"><small>${i + 1}번 · ${targets[i].n === 0 ? '함정' : targets[i].n <= 2 ? '정답' : '부분 점수'}</small><b>${row.points}점</b></span>`).join('')}</div>${challenge()}`)}
      ${daily ? '<p class="muted tiny center">결과를 공유해도 정답은 안 보여요. 오늘 자정까지 같은 문제로 겨뤄 보세요.</p>' : ''}
      ${action('새 문제로 연습하기', 'data-play="practice"')}
      ${daily ? '' : action('오늘의 3문제로 돌아가기', 'data-play="daily"', 'secondary')}
      <details class="pz-archive"><summary>내가 고른 카드와 정답 보기</summary>
        <ol>${history.map((shot, i) => `<li class="pz-proof"><div><b>${h(targets[i].name)}　${count(targets[i])}</b>
          <small>${h(label(data, targets[i]))} · 정답은 ${h(strongest(shot.options).name)}</small></div>
          <strong>+${shot.points}점</strong>${sourceLinks(targets[i])}</li>`).join('')}</ol>
      </details>
    </div>`
    scrollToBoard(root)
    ctx.finish({ title: gameName(ctx), subtitle, url: url.href, draw: drawShots(targets, score, maxScore, daily),
      shareLabel: daily ? `오늘 ${score}점, 이겨 봐!` : '연습 결과 공유',
      text: `${gameName(ctx)} ${daily ? day : '무한 연습'} / ${glyphs} ${score}/${maxScore}점 ${daily ? '오늘 자정까지 같은 문제로 겨뤄 볼래?' : '새 문제로 연습해 봐!'}` })
  }
  onPlay(ctx, async (play, i, button) => {
    if (play === 'scan') return scan(button)
    if (play === 'next') {
      start()
      scrollToBoard(root)
      return
    }
    if (play === 'practice' || play === 'daily') {
      if (state.round && (play === 'daily') === state.daily) return
      state = await ctx.act('start', { practice: play === 'practice', invite })
      ctx.finish(null)
      start()
      scrollToBoard(root)
      return
    }
    button.classList.add('pz-fire')
    try {
      ;[state] = await Promise.all([
        ctx.act('shoot', { ticket: state.ticket, step: state.history.length, practice: !state.daily, index: i, invite }),
        waitMotion(330),
      ])
      shot()
    } catch (error) {
      if (error.status !== 409 || !state.daily) throw error
      state = await ctx.act('start', { invite })
      start()
      ctx.notify('오늘 기록을 다시 불러왔어요.')
    } finally {
      button.classList.remove('pz-fire')
    }
  })
  state = await ctx.act('start', { invite, practice: params.get('practice') === '1' && !invite })
  start()
}

async function updown(ctx) {
  const { root, data } = ctx
  let state
  const versus = (s, second, hidden = false) => `<article class="pz-side${hidden ? ' pz-mystery' : ''}">
    ${illustration(data.bySlug.get(s.q).topic)}
    <div class="pz-side-name"><small><b>${second ? '다음 카드' : '기준 카드'}</b> · ${h(label(data, s))}</small>
      <h3>${h(s.name)}</h3>${hidden ? '' : sourceLinks(s)}</div>
    <div class="pz-frequency"><small>${s.d}번 중</small><strong>${hidden ? '?' : s.n}<small>번</small></strong>
      <span class="pz-tally" aria-hidden="true">${Array.from({ length: s.d }, (_, i) =>
        `<i class="${!hidden && i < s.n ? 'filled' : ''}"></i>`).join('')}</span>
    </div></article>`
  function render(guess) {
    const { left, right, wins, done, record } = state
    const level = Math.min(4, Math.floor(wins / 5) + 1)
    const title = wins + '연승'
    const subtitle = record ? '이번 주 내 최고 기록!' : wins ? title + '에서 끝났어요' : '첫 문제에서 끝났어요. 한 판 더 할까요?'
    const higher = done && right.n > left.n
    root.innerHTML = `<div class="stack pz-versus">
      ${lead('난이도 ' + level + ' / 4', title)}
      ${done ? '' : `<h2 class="center">AI가 다음 카드를 더 자주 추천했을까요?</h2>
        ${state.previous ? `<p class="pz-streak" role="status">${icon('check', 17)} 정답! ${state.previous.n}번 → ${left.n}번 · 이제 ${left.n}번이 기준이에요.</p>` : ''}`}
      <div class="pz-vs ${done ? 'is-done' : ''}">
        ${versus(left, false)}<span>VS</span>${versus(right, true, !done)}
      </div>
      ${done ? `<div class="pz-end-duel center stack" role="status">
        <h2>${subtitle}</h2>
        <p>‘${guess === 'up' ? '더 많다' : '더 적다'}’를 골랐어요. 다음 카드는 기준보다
          <b>${Math.abs(left.n - right.n)}번 더 ${higher ? '많이' : '적게'}</b> 나왔어요.</p>
        <small>${wins}연승 × 15 NC${record ? ' + 신기록 100 NC' : ''} · 게임 보상 ${state.reward} NC</small>
        ${action('새 카드로 한 판 더', 'data-play="retry"')}</div>
        ${proof(data, [left, right], '두 카드의 AI별 추천 기록')}` :
        `<div class="grid2 pz-updown">
          <button type="button" class="primary" data-play="up" aria-keyshortcuts="ArrowUp">
            ${icon('arrow', 22)} ${left.n}번보다 많다</button>
          <button type="button" class="secondary" data-play="down" aria-keyshortcuts="ArrowDown">
            ${icon('arrow', 22)} ${left.n}번보다 적다</button>
        </div>
        <p class="tiny muted center">횟수가 같으면 둘 다 정답이에요. 틀리면 게임이 끝나요.<br>맞힐 때마다 15 NC · 다음 카드가 새 기준이 돼요.</p>`}
      <div data-pz-board></div>
    </div>`
    if (done || !wins) void leaderboard(ctx, '연승')
    if (done) ctx.finish({
      title: gameName(ctx) + ' ' + title, subtitle: record ? '이번 주 내 신기록!' : '마지막 대결',
      text: `${gameName(ctx)} ${title}! ${left.name} vs ${right.name}, AI가 더 자주 추천한 쪽은?`,
      lines: [left, right].map((s) => label(data, s) + ' · ' + s.name + '　' + count(s)),
    })
  }
  onPlay(ctx, async (guess) => {
    if (guess === 'retry') {
      state = await ctx.act('start')
      ctx.finish(null)
      render()
      scrollToBoard(root)
      return
    }
    state = await ctx.act('guess', { ticket: state.ticket, step: state.wins, guess })
    if (!state.done) {
      const row = root.querySelector('.pz-vs')
      row.lastElementChild.outerHTML = versus(state.left, true)
      row.classList.add('pz-win')
      row.querySelector(':scope > span').textContent = '✓'
      await waitMotion(560)
    }
    render(guess)
    if (state.done) scrollToBoard(root)
  })
  state = await ctx.act('start')
  render()
}

async function profiler(ctx) {
  const { root, data } = ctx
  const { ticket } = await ctx.act('start')
  const deck = cases(data, ticket)
  const answers = []
  let investigate = false
  const hit = (n) => deck[n].by[0][0] === answers[n]
  function render(revealed = false) {
    const i = answers.length - Number(revealed)
    const item = deck[i]
    const [ai, n, d] = item.by[0]
    const solved = answers.filter((v, j) => hit(j)).length
    const example = (name) => {
      const others = evidence(data, name).filter((s) => s.id !== item.id)
      return others.find((s) => s.topic === item.topic) || others[0]
    }
    const samples = data.models.map(example)
    const wrong = revealed && !hit(i) && samples[data.models.indexOf(answers[i])]
    const suspects = new Set(data.byQuestion.get(item.q)
      .filter((s) => solo(s) && s.by[0][1] === n && s.by[0][2] === d).map((s) => s.by[0][0]))
    root.innerHTML = `<div class="stack pz-profiler">
      ${roundLead(i, deck.length, '정답 ' + solved + '개')}
      <article class="pz-case">
        <div>${mascot(1, 39)}<p>${h(data.bySlug.get(item.q).text)}</p></div>
        <h2>${h(item.name)}</h2>
        <small>한 AI가 <b>${d}번 중 ${n}번</b> 이 답을 추천했어요. 다른 AI는 한 번도 추천하지 않았어요.</small>
      </article>
      ${revealed ? `<div class="pz-verdict stack ${hit(i) ? 'hit' : 'miss'}" role="status">
          <b>${hit(i) ? '맞혔어요!' : '아쉬워요!'} 정답은 ${aiBadge(ai, 20)}</b>
          <p>${h(ai)} · ${d}번 중 ${n}번 추천　${sourceLinks(item)}</p>
          ${wrong ? `<p>내가 고른 ${aiBadge(answers[i])}만 추천한 답은 이거예요.<br>
            ‘${h(label(data, wrong))}’에서 <b>${h(wrong.name)}</b> · ${wrong.by[0][1]}번 추천　${sourceLinks(wrong)}</p>` : ''}
        </div>
        ${nextButton(i === deck.length - 1 ? '최종 결과 보기' : '다음 문제')}` :
        `<div class="pz-hint">
          <h3>어느 AI가 추천했을까요?</h3>
          ${action(investigate ? '모두 보기' : '후보 좁히기', 'data-play="investigate" aria-pressed="' + investigate + '"', 'secondary')}
        </div>
        <p class="tiny muted" role="status">${investigate ? `이 질문에서 다른 AI와 겹치지 않는 답을 ${n}번 추천한 AI는 ${suspects.size}곳이에요.` :
          'AI 이름 아래에 그 AI만 추천한 다른 답이 있어요. 참고해서 골라 보세요.'}</p>`}
      <div class="pz-suspects" role="group" aria-label="AI별 단독 추천 예시">
        ${data.models.map((name, j) => {
          const answer = revealed && ai === name
          const mine = revealed && answers[i] === name
          const out = investigate && !suspects.has(name)
          const tag = answer ? (mine ? '내 선택 · 정답' : '정답') : mine ? '내 선택' : out ? '보기에서 제외' : ''
          return `<button type="button" class="choice ${answer ? 'selected' : mine ? 'pz-wrong' : out ? 'pz-alibi' : ''}"
            data-play="accuse" data-i="${j}" ${revealed || out ? 'disabled' : `aria-keyshortcuts="${j + 1}"`}>
            <span class="pz-service">${aiMark(name, 26)}${h(aiName(name))}${revealed || out ? '' : keyCap(j)}</span>
            <span class="pz-witness">${h(samples[j]?.name || '다른 예시 없음')}</span>
            ${tag ? `<b>${tag}</b>` : ''}</button>`
        }).join('')}
      </div>
      ${revealed ? '' :
        `<details class="pz-archive"><summary>AI별 추천 예시 더 보기</summary>
          <ul>${data.models.map((name, j) => {
            const s = samples[j]
            return `<li class="pz-proof"><b>${aiBadge(name)}</b>
              ${s ? `<div>${h(s.name)}<small>${h(label(data, s))} · ${s.by[0][2]}번 중 ${s.by[0][1]}번</small></div>${sourceLinks(s)}` : '다른 예시 없음'}</li>`
          }).join('')}</ul></details>
          <p class="tiny muted center">한 문제 맞힐 때마다 25 NC · 다섯 문제 모두 맞히면 50 NC 추가</p>`}
    </div>`
  }
  onPlay(ctx, async (play, i) => {
    if (play === 'investigate') {
      investigate = !investigate
      render()
      root.querySelector('[data-play="investigate"]').focus({ preventScroll: true })
      return
    }
    if (play === 'accuse') {
      answers.push(data.models[i])
      investigate = false
      render(true)
      scrollToBoard(root)
      return
    }
    if (answers.length < deck.length) {
      render()
      scrollToBoard(root)
      return
    }
    const { hits, reward } = await ctx.act('finish', { ticket, answers })
    const title = `5문제 중 ${hits}개 정답`
    const prefix = (s, i) => `${hit(i) ? '○' : '×'}　${s.name} · `
    const lines = deck.map((s, i) => prefix(s, i) + aiName(s.by[0][0]))
    root.innerHTML = `<div class="stack pz-profiler">${receipt(gameName(ctx), title,
      hits === 5 ? `모두 맞혔어요! 보너스 50 NC를 더해 총 ${reward} NC예요.` : `${hits}개 × 25 NC · 총 ${reward} NC`,
      `<ol>${deck.map((s, i) => `<li class="pz-proof"><div>${h(prefix(s, i))}${aiBadge(s.by[0][0])}
        ${hit(i) ? '' : `<small>내 선택 · ${aiBadge(answers[i])}</small>`}</div></li>`).join('')}</ol>`)}
      ${proof(data, deck, '문제별 추천 기록')}</div>`
    scrollToBoard(root)
    ctx.finish({ title, subtitle: gameName(ctx), lines, retryLabel: '새 문제 5개 풀기', text: gameName(ctx) + ' ' + title + '! ' +
      deck.filter((s, i) => hit(i)).map((s) => aiName(s.by[0][0])).join(' · ') })
  })
  render()
}

function chosung(ctx) {
  const { root, data } = ctx
  let state, timer, deadline, mode, pending, prior = []
  function stopTimer() {
    clearInterval(timer)
    timer = null
  }
  function lobby() {
    root.innerHTML = `<div class="stack pz-speed">
      <div class="pz-spelling center">
        <div class="pz-example" role="img" aria-label="예시. 기역, 비읍, 기역. 경복궁">
          ${[...'ㄱㅂㄱ'].map((letter, i) => `<span aria-hidden="true"><b>${letter}</b>${'경복궁'[i]}</span>`).join('')}
        </div>
        <h2>60초 동안 몇 문제나 맞힐 수 있을까요?</h2>
        <p>주제와 초성을 보고 이름을 맞혀 보세요.<br>아래에서 푸는 방법을 고르면 바로 시작해요.</p>
      </div>
      <div class="grid2 pz-mode">
        <button class="primary" type="button" data-play="easy">${icon('grid', 22)} 보기에서 고르기 <small>기본 100점</small></button>
        <button class="secondary" type="button" data-play="hard">${icon('edit', 22)} 직접 입력하기 <small>기본 200점</small></button>
      </div>
      <p class="tiny center muted">AI가 딱 한 번 추천한 답은 1.5배 · 연속 정답은 최대 2배<br>
        건너뛰면 3초가 줄어요. 게임 방법을 읽는 동안에도 시간은 흘러요.</p>
      <div data-pz-board></div>
    </div>`
    void leaderboard(ctx, '점')
  }
  function result() {
    stopTimer()
    const { step, hits, points, expired } = state
    const title = hits + '개 정답 · ' + points + '점'
    const rows = prior.map((p) => p.answer)
    if (expired) rows.push(expired)
    const lines = prior.filter((p) => p.correct).sort((a, b) => b.points - a.points).slice(0, 6)
      .map((p) => `${p.answer.name}　${count(p.answer)}　+${p.points}점`)
    if (!lines.length) lines.push(...rows.slice(0, 3).map((s) => `${initialsOf(s)}　→　${s.name}`))
    root.innerHTML = `<div class="stack pz-speed">
      ${receipt(gameName(ctx), title, step + '문제 도전 · 건너뜀 ' + prior.filter((p) => p.passed).length + '개 · 게임 보상 ' + state.reward + ' NC')}
      ${expired ? `<p class="tiny center">시간 종료　${h(initialsOf(expired))}의 정답은 <b>${h(expired.name)}</b>　${sourceLinks(expired)}</p>` : ''}
      ${action((mode === 'hard' ? '직접 입력으로' : '보기 선택으로') + ' 한 판 더', 'data-play="' + mode + '"')}
      ${proof(data, rows, '문제별 정답과 AI 추천 기록')}
      <div data-pz-board></div></div>`
    scrollToBoard(root)
    void leaderboard(ctx, '점')
    ctx.finish({ title, subtitle: gameName(ctx), lines, retryLabel: '푸는 방법 바꾸기', text: `${gameName(ctx)} ${title}!` })
  }
  function render() {
    const { previous, hard, q, grade, hint, combo, points, step } = state
    if (previous) prior.push(previous)
    if (state.done) return result()
    const question = data.bySlug.get(q)
    deadline = performance.now() + state.remaining
    // Keep the text field mounted between answers so the mobile keyboard stays up.
    if (!hard || !root.querySelector('.pz-answer')) {
      root.innerHTML = `<div class="stack pz-speed">
        <div class="stack" data-pz-question></div>
        ${hard ? `<form class="pz-answer"><input type="text" aria-label="정답" aria-describedby="pz-hint" placeholder="정답 입력" maxlength="128" enterkeyhint="send" required autocomplete="off" spellcheck="false" autocapitalize="off">
          <button class="primary" type="submit">제출</button></form>` :
          `<div class="grid2">${state.options.map((s, i) => `<button type="button" class="choice pz-word" data-play="answer" data-i="${i}" aria-keyshortcuts="${i + 1}">${keyCap(i)}${h(s)}</button>`).join('')}</div>`}
        <div class="stack" data-pz-controls></div>
      </div>`
    }
    root.querySelector('[data-pz-question]').innerHTML = `
      <div class="between pz-timer"><strong id="pz-clock" role="timer" aria-label="남은 시간"></strong>
        <progress max="60000" value="${state.remaining}" aria-label="남은 시간"></progress>
        <b>${points}점</b></div>
      <div class="pz-chosung center stack">
        ${lead(topics[question.topic] + ' · ' + question.label, '카드 등급 ' + grade)}
        <h2 class="pz-letters" id="pz-hint" aria-label="${step + 1}번 문제 초성 ${h([...hint].join(' '))}">${h(hint)}</h2>
        <p class="tiny muted">${combo ? `<b>${combo}개 연속 정답!</b> 이번에 맞히면 ${comboMultiplier(combo + 1)}배` :
          `${step + 1}번 문제 · ${hard ? '초성에 맞는 이름을 입력하세요' : '초성에 맞는 이름을 고르세요'}`}</p>
      </div>`
    root.querySelector('[data-pz-controls]').innerHTML = `
      <div class="between">
        ${action('건너뛰기 −3초', 'data-play="skip"', 'secondary')}
        ${step ? action('여기서 끝내기', 'data-play="stop"', 'ghost') : ''}
      </div>
      ${previous ? `<div class="pz-history ${previous.correct ? 'hit' : previous.passed ? 'pass' : 'miss'}" role="status">
          <b>${previous.passed ? '건너뜀 −3초' : previous.correct ? '정답! +' + previous.points + '점' : '오답'}</b>
          <span>${h(initialsOf(previous.answer))} → ${h(previous.answer.name)}</span>
          <small>AI 추천 ${count(previous.answer)}회</small>${sourceLinks(previous.answer)}</div>` : ''}`
    if (hard) {
      const input = root.querySelector('.pz-answer input')
      input.value = ''
      input.focus({ preventScroll: true })
    }
    if (!step || hard) scrollToBoard(root)
    const clock = root.querySelector('#pz-clock'), bar = root.querySelector('progress')
    function tick() {
      const left = Math.max(0, deadline - performance.now())
      clock.textContent = Math.ceil(left / 1000) + '초'
      clock.classList.toggle('pz-urgent', left <= 10000)
      bar.value = left
      if (!left && timer) {
        stopTimer()
        void ctx.busy(() => submit('stop'))
      }
    }
    stopTimer()
    timer = setInterval(tick, 200)
    tick()
  }
  async function submit(actionName, value) {
    stopTimer()
    try {
      state = await ctx.act(actionName, { ticket: state.ticket, step: state.step, value })
    } catch (error) {
      const changed = error.status === 409
      pending = changed ? null : { actionName, value }
      root.innerHTML = `<div class="panel stack pz-speed" role="alert">
        <h2>${changed ? '이번 판은 계속할 수 없어요.' : '결과를 확인하지 못했어요.'}</h2>
        <p>${changed ? h(error.message) : '다시 시도하는 동안에도 시간은 흘러요.'}</p>
        ${changed ? '' : action(actionName === 'stop' ? '결과 다시 확인하기' : '같은 답 다시 보내기', 'data-play="resend"')}
        ${!changed && state.step && actionName !== 'stop' ? action('여기서 끝내기', 'data-play="stop"', 'secondary') : ''}
        <a class="${changed ? 'primary' : 'ghost'}" href="/arcade/chosung">처음으로 돌아가기</a></div>`
      throw error
    }
    pending = null
    render()
  }
  // Enter may finish an IME syllable and also try to submit the form.
  let composing = false, imeEnter = false
  root.addEventListener('compositionstart', () => { composing = true })
  root.addEventListener('compositionend', () => { composing = false })
  root.addEventListener('keydown', (event) => {
    if (event.key !== 'Enter') return
    imeEnter = composing || event.isComposing || event.keyCode === 229
    if (imeEnter) setTimeout(() => { imeEnter = false }, 0)
  })
  root.addEventListener('submit', (event) => {
    event.preventDefault()
    if (composing || imeEnter) return
    const value = event.target.querySelector('input').value.trim()
    if (!value) return ctx.notify('답을 입력하거나 ‘건너뛰기’를 눌러 주세요.')
    void ctx.busy(() => submit('answer', value))
  })
  onPlay(ctx, async (play, i) => {
    if (play === 'resend') return submit(pending.actionName, pending.value)
    if (play === 'easy' || play === 'hard') {
      state = await ctx.act('start', { hard: play === 'hard' })
      mode = play
      prior = []
      ctx.finish(null)
      render()
      return
    }
    return submit(play === 'stop' ? 'stop' : 'answer', play === 'answer' ? i : null)
  })
  window.addEventListener('pagehide', (e) => { if (!e.persisted) stopTimer() })
  lobby()
}

export function mount(ctx) {
  choiceKeys(ctx.root)
  return { sniper, updown, profiler, chosung }[ctx.game](ctx)
}
