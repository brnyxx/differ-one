import { action, h, sourceLinks } from './common.js'
import { initialsOf, shortAI, shortNumber, solo, topics } from './data.js'
import { cases, comboMultiplier, evidence, shotPoints } from './puzzles.js'
import {
  count, label, lead, leaderboard, models, onPlay, proof, receipt, scrollToBoard, waitMotion,
} from './puzzle-ui.js'

const mark = (s) => s.n === 1 ? '🎯' : s.n === 0 ? '💥' : s.n <= 2 ? '🟢' : '🟡'
const strongest = (options) => options.find((s) => s.n && s.n <= 2)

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
    c.fillText(daily ? '같은 표적 세 개, 오늘 자정까지 내 기록에 도전해 봐!' : '연습할 때마다 새로운 세 문제가 나와요.', 540, 1092, 920)
    c.restore()
  }
}

async function sniper(ctx) {
  const { root, data } = ctx
  const params = new URLSearchParams(location.search)
  const invite = params.get('vs')?.slice(0, 17)
  let state
  function challenge() {
    const { opponent, score, expired, round, day } = state
    if (expired) return `<p class="tiny center gold">이 도전장은 만료됐어요. ${h(day)} 새 문제로 도전하세요.</p>`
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
          ${action('오늘의 3발', 'data-play="daily" aria-pressed="' + daily + '"', daily ? 'primary' : 'secondary')}
          ${action('무한 연습', 'data-play="practice" aria-pressed="' + !daily + '"', !daily ? 'primary' : 'secondary')}
        </div>
        <div class="pz-shots" aria-label="${3 - history.length}발 남음">${[0, 1, 2].map((i) =>
          `<i class="${i < history.length ? 'spent' : i === history.length ? 'live' : ''}"></i>`).join('')}
          <b>${score}점</b></div>
      </div>
      ${challenge()}
      <div class="pz-mission">
        <small>${h(topics[question.topic])}　/　${shortNumber(history.length + 1)} of 03</small>
        <h2>${h(question.text)}</h2><p>${round.goal}표짜리 표적을 맞혀요. 두 장은 0표 함정!</p>
      </div>
      <div class="pz-hint">${action('조준 보조 켜기', 'data-play="scan" aria-pressed="false"', 'secondary')}
        <p aria-live="polite">함정 한 장과 대세 한 장을 걸러요. 감점은 없어요.</p></div>
      <div class="pz-targets">${round.targets.map((s, i) =>
        `<button type="button" class="choice pz-target" data-play="shoot" data-i="${i}">
          <span class="pz-reticle" aria-hidden="true"></span><strong>${h(s.name)}</strong><small>${shortNumber(i + 1)}　·　?표</small>
        </button>`).join('')}</div>
      <p class="tiny muted center">${daily ? `오늘의 표적은 누구에게나 같아요. 총 ${maxScore}점 · ${state.eligible ? '최대 ' + Math.round(maxScore * .6) + ' NC' : '오늘 보상 완료'}` : '연습은 횟수 제한과 NC 보상이 없어요.'}</p>
    </div>`
  }
  function scan(button) {
    const { targets, q, excluded, otherCount, aiCount } = state.round
    const appearances = targets.map(({ id }) => data.byId.get(id).signals.filter((s) => s.q !== q).length)
    const tied = appearances.filter((n, i) => n === otherCount && !excluded.includes(i)).length > 1
    const level = (Number(button.dataset.level || 0) + 1) % (tied ? 3 : 2)
    button.dataset.level = level
    button.setAttribute('aria-pressed', String(level > 0))
    button.textContent = !level ? '조준 보조 켜기' : tied && level === 1 ? 'AI 수 비교하기' : '조준 보조 끄기'
    root.querySelector('.pz-hint p').textContent = level === 2
      ? `정답은 다른 질문 ${otherCount}개에 등장하고 여기선 AI ${aiCount}곳이 골랐어요.`
      : level ? `정답은 이 질문 외에 ${otherCount}개 질문에 등장해요.` : '함정 한 장과 대세 한 장을 걸러요. 감점은 없어요.'
    targets.forEach(({ voters }, i) => {
      const target = root.querySelector(`[data-play="shoot"][data-i="${i}"] small`)
      target.textContent = level ? `다른 질문 ${appearances[i]}개${level === 2 ? ' · AI ' + voters + '곳' : ''}` :
        shortNumber(i + 1) + '　·　?표'
    })
    excluded.forEach((i, type) => {
      const target = root.querySelector(`[data-play="shoot"][data-i="${i}"]`)
      target.classList.toggle('pz-detected', level > 0)
      target.querySelector('small').textContent = level
        ? (type ? '대세 · 18표 이상' : '함정 · 0표') : shortNumber(i + 1) + '　·　?표'
    })
  }
  function shot() {
    const { history, score, round } = state
    const { q, options, index, points } = history.at(-1)
    const chosen = options[index], rare = strongest(options)
    const previous = chosen.original && data.signal(chosen.id, chosen.original)
    const verdict = chosen.n === 0 ? '함정을 밟았어요' : chosen.n <= 2 ? '심해 명중!' : chosen.n >= 18 ? '대세를 맞혔어요' : '실존 표적 명중'
    const reason = chosen.n === 0
      ? `‘${h(chosen.name)}’ · 이번 질문에선 0표, ‘${h(label(data, previous))}’에선 ${count(previous)}회 나왔어요. ${sourceLinks(previous)}`
      : `‘${h(chosen.name)}’ · ${h(models(chosen))}에서 총 ${count(chosen)}회 언급됐어요. ${sourceLinks(chosen)}`
    root.innerHTML = `<div class="stack pz-sniper">
      ${lead(`${history.length}/3　${label(data, { q })}`, '누적 ' + score + '점')}
      <div class="panel pz-shot ${chosen.n ? 'hit' : 'miss'}" role="status">
        <h2>${verdict}　<b>+${points}</b></h2><p>${reason}</p>
      </div>
      <div class="pz-targets">${options.map((s, i) =>
        `<div class="pz-target pz-revealed ${s.n ? s.n <= 2 ? 'pz-rare' : '' : 'pz-blank'} ${i === index ? 'pz-hit' : ''}">
          <small>${i === index ? '내 선택　' : ''}${!s.n ? '함정' : s.n <= 2 ? '정답' : s.n >= 18 ? '대세' : '중간'}</small>
          <strong>${h(s.name)}</strong><b>${count(s)}　+${shotPoints(s.n)}점</b>
          <small>${h(models(s)) || '다른 질문에만 등장'}</small></div>`).join('')}</div>
      <p class="tiny center">최고점은 <b class="bright">${h(rare.name)}</b> · ${h(models(rare))}에서 ${count(rare)}회　${sourceLinks(rare)}</p>
      ${action(round ? '다음 표적 조준하기 →' : '세 발의 기록 보기 →', 'data-play="next"')}
      ${proof(data, options, '여섯 표적의 원문')}
    </div>`
    scrollToBoard(root)
  }
  function recap() {
    const { daily, day, history, score, maxScore } = state
    const targets = history.map((s) => s.options[s.index])
    const glyphs = targets.map(mark).join('')
    const title = score + ' / ' + maxScore + '점'
    const subtitle = daily ? '오늘의 세 발 · ' + day : '무한 연습'
    const url = new URL(location.pathname, location.origin)
    if (daily) url.searchParams.set('vs', state.invite)
    else url.searchParams.set('practice', '1')
    root.innerHTML = `<div class="stack">
      ${receipt(subtitle, title, daily ? '오늘의 기록' : '연습 기록', `<div class="pz-marks">${glyphs}</div>${challenge()}`)}
      ${daily ? '<p class="muted tiny center">친구도 같은 세 문제를 풀고 점수를 비교해요. 한국 시간 자정까지 도전할 수 있어요. 공유 카드에 정답은 숨겨요.</p>' : ''}
      ${action('새 표적으로 무한 연습', 'data-play="practice"')}
      ${daily ? '' : action('오늘의 3발로 돌아가기', 'data-play="daily"', 'secondary')}
      <details class="pz-archive"><summary>내 기록 복기 · 정답 포함</summary>
        <ol>${history.map((shot, i) => `<li class="pz-proof"><div><b>${h(targets[i].name)}　${count(targets[i])}</b>
          <small>${h(label(data, targets[i]))} · 정답은 ${h(strongest(shot.options).name)}</small></div>
          <strong>+${shot.points}점</strong>${sourceLinks(targets[i])}</li>`).join('')}</ol>
      </details>
    </div>`
    scrollToBoard(root)
    ctx.finish({ title: '1/24 스나이퍼', subtitle, url: url.href, draw: drawShots(targets, score, maxScore, daily),
      shareLabel: daily ? `오늘 ${score}점, 이겨봐!` : '연습판 공유',
      text: `1/24 스나이퍼 ${daily ? day : '무한 연습'} / ${glyphs} ${score}/${maxScore}점 ${daily ? '오늘 자정까지 같은 표적으로 붙어볼래?' : '새 표적으로 연습해 봐!'}` })
  }
  onPlay(ctx, async (play, i, button) => {
    if (play === 'scan') return scan(button)
    if (play === 'next') return start()
    if (play === 'practice' || play === 'daily') {
      if (state.round && (play === 'daily') === state.daily) return
      state = await ctx.act('start', { practice: play === 'practice', invite })
      ctx.finish(null)
      start()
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
      ctx.notify('오늘의 최신 기록으로 다시 열었어요.')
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
  const versus = (s, hidden) => `<article class="pz-side">
    <div><small>${h(label(data, s))}</small><h3>${h(s.name)}</h3>
      ${hidden ? '' : sourceLinks(s)}</div>
    <strong>${hidden ? '?' : s.n}<small>/${s.d}</small></strong>
  </article>`
  function render() {
    const { left, right, wins, done, record } = state
    const level = Math.min(4, Math.floor(wins / 5) + 1)
    const title = wins + '연승'
    const subtitle = record ? '이번 주 내 최고 기록!' : wins ? '마지막 한 수가 아쉬워요.' : '첫판은 몸풀기! 한 판 더?'
    root.innerHTML = `<div class="stack">
      ${lead('난이도 ' + level + ' / 4', title)}
      <div class="pz-vs ${done ? 'is-done' : ''}">
        ${versus(left, false)}<span>VS</span>${versus(right, !done)}
      </div>
      ${done ? `<div class="panel center stack"><h2>${subtitle}</h2>
        <p>두 번째 카드가 ${Math.abs(left.n - right.n)}표 더 ${right.n > left.n ? '많았어요' : '적었어요'}.</p>
        ${action('바로 재도전', 'data-play="retry"')}</div>` :
        `<p class="center">두 번째 카드의 언급 수가 더 많을까요?</p>
        <div class="grid2 pz-updown">
          ${action('▲ 더 높다', 'data-play="up"')}
          ${action('▼ 더 낮다', 'data-play="down"', 'secondary')}
        </div><p class="tiny muted center">동점이면 둘 다 정답. 5연승마다 더 비슷한 카드를 내요.</p>`}
      <div data-pz-board></div>
    </div>`
    if (done || !wins) void leaderboard(ctx, '연승')
    if (done) ctx.finish({
      title: '업 앤 다운 ' + title, subtitle: record ? '이번 주 내 신기록!' : '마지막 대결',
      text: `업 앤 다운 ${title}! ${left.name} vs ${right.name}, 어느 쪽이 더 많이 언급됐을까?`,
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
      row.lastElementChild.outerHTML = versus(state.left, false)
      row.classList.add('pz-win')
      row.querySelector(':scope > span').textContent = '✓'
      await waitMotion(560)
    }
    render()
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
    const wrong = revealed && !hit(i) && example(answers[i])
    const suspects = new Set(data.byQuestion.get(item.q)
      .filter((s) => solo(s) && s.by[0][1] === n && s.by[0][2] === d).map((s) => s.by[0][0]))
    root.innerHTML = `<div class="stack">
      ${lead('사건 ' + (i + 1) + ' / 5', solved + '건 검거')}
      <article class="pz-case">
        <small>${h(data.bySlug.get(item.q).text)}</small><h2>${h(item.name)}</h2>
        <p>오직 한 AI가 ${d}주 중 ${n}주 추천 · 나머지 AI는 모두 0표</p>
        ${revealed ? `<b class="pz-stamp ${hit(i) ? 'correct' : ''}">${hit(i) ? '검거' : '오판'}</b>` : ''}
      </article>
      ${revealed ? '' : `<div class="pz-hint">
        ${action(investigate ? '단서 닫기' : '실측 단서 보기', 'data-play="investigate" aria-pressed="' + investigate + '"', 'secondary')}
        <p>${investigate ? `이 질문에 단독 추천 ${n}/${d}주 기록이 있는 AI는 ${suspects.size}곳이에요.` :
          '같은 질문에서 추천 횟수가 맞는 AI만 추려요.'}</p></div>`}
      <div class="pz-suspects">
        ${data.models.map((name, j) => `<button type="button" class="choice
          ${revealed && ai === name ? 'selected' : revealed && answers[i] === name ? 'pz-wrong' :
            investigate && !suspects.has(name) ? 'pz-alibi' : ''}"
          data-play="accuse" data-i="${j}" ${revealed || (investigate && !suspects.has(name)) ? 'disabled' : ''}>
          <span class="pz-bot pz-bot-${j % 6}" aria-hidden="true">${['··', '••', '––', '°°', '◡◡', '××'][j % 6]}</span>
          <span class="pz-witness">${h(shortAI(name))}<small>${h(example(name)?.name || '다른 단독 답 없음')}</small></span></button>`).join('')}
      </div>
      ${revealed ? `<div class="panel stack" role="status">
          <b>범인은 ${h(ai)}!　${sourceLinks(item)}</b>
          ${wrong ? `<p>지목한 ${h(shortAI(answers[i]))}의 단독 픽은 ‘${h(wrong.name)}’이에요.
            ${h(label(data, wrong))} · ${wrong.by[0][1]}/${wrong.by[0][2]}회　${sourceLinks(wrong)}</p>` : ''}
          ${action(i === 4 ? '수사 결과 보기' : '다음 사건 →', 'data-play="next"')}
        </div>` :
        `<details class="pz-archive"><summary>이름 아래는 각 AI의 다른 단독 추천이에요</summary>
          <ul>${data.models.map((name) => {
            const s = example(name)
            return `<li class="pz-proof"><b>${h(shortAI(name))}</b>
              ${s ? `<span>${h(s.name)}　${s.by[0][1]}/${s.by[0][2]}주</span>${sourceLinks(s)}` : '다른 사건 없음'}</li>`
          }).join('')}</ul></details>`}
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
      return render(true)
    }
    if (answers.length < 5) return render()
    const { hits } = await ctx.act('finish', { ticket, answers })
    const title = `${hits}/5건 검거`
    const lines = deck.map((s, i) => `${hit(i) ? '○' : '×'}　${s.name} · ${shortAI(s.by[0][0])}`)
    root.innerHTML = `<div class="stack">${receipt('AI 수사 보고서', title,
      hits === 5 ? '다섯 사건을 전부 해결했어요!' : '사건별 수사 결과',
      `<ol>${lines.map((s) => `<li class="pz-proof">${h(s)}</li>`).join('')}</ol>`)}
      ${proof(data, deck, '사건별 질문과 원문')}</div>`
    scrollToBoard(root)
    ctx.finish({ title, subtitle: '범인 AI 프로파일러', lines, text: '범인 AI 프로파일러 ' + title + '! ' +
      deck.filter((s, i) => hit(i)).map((s) => shortAI(s.by[0][0])).join(' · ') })
  })
  render()
}

function chosung(ctx) {
  const { root, data } = ctx
  let state, timer, deadline, prior = []
  function stopTimer() {
    clearInterval(timer)
    timer = null
  }
  function lobby() {
    root.innerHTML = `<div class="stack">
      <div class="panel center stack">
        <div class="pz-letters">ㅅㅁ　ㅊㅅ</div>
        <h2>60초 안에 몇 개나 풀까요?</h2>
        <p class="muted">4지선다 100점 · 직접 입력 200점<br>1표짜리면 기본 점수의 절반을 더 줘요.<br>5연속 정답은 콤보 2배, 패스는 3초 차감</p>
      </div>
      <div class="grid2">
        ${action('보기 4개로 시작', 'data-play="easy"')}
        ${action('직접 입력 ×2', 'data-play="hard"', 'secondary')}
      </div>
      <div data-pz-board></div>
    </div>`
    void leaderboard(ctx, '점')
  }
  function result() {
    stopTimer()
    const { step, hits, points, expired } = state
    const title = hits + '개 해독 · ' + points + '점'
    const rows = prior.map((p) => p.answer)
    if (expired) rows.push(expired)
    const lines = prior.filter((p) => p.correct).sort((a, b) => b.points - a.points).slice(0, 6)
      .map((p) => `${p.answer.name}　${count(p.answer)}　+${p.points}점`)
    if (!lines.length) lines.push(...rows.slice(0, 3).map((s) => `${initialsOf(s)}　→　${s.name}`))
    root.innerHTML = `<div class="stack">
      ${receipt('심해 초성 타임어택', title, step + '문제 도전 · 패스 ' + prior.filter((p) => p.passed).length + '회')}
      ${expired ? `<p class="tiny center">시간 종료　${h(initialsOf(expired))}의 정답은 <b>${h(expired.name)}</b>　${sourceLinks(expired)}</p>` : ''}
      ${proof(data, rows, '문제별 정답과 실측 근거')}
      <div data-pz-board></div></div>`
    scrollToBoard(root)
    void leaderboard(ctx, '점')
    ctx.finish({ title, subtitle: '심해 초성 타임어택', lines, text: `심해 초성 타임어택 ${title}!` })
  }
  function render() {
    const { previous, hard, q, grade, hint, combo, points, step } = state
    if (previous) prior.push(previous)
    if (state.done) return result()
    const question = data.bySlug.get(q)
    deadline = performance.now() + state.remaining
    root.innerHTML = `<div class="stack">
      <div class="between pz-timer"><strong id="pz-clock"></strong>
        <progress max="60000" value="${state.remaining}" aria-label="남은 시간"></progress>
        <b>${points}점</b></div>
      <div class="panel center stack">
        ${lead(topics[question.topic] + ' · ' + question.label, grade + ' 등급')}
        <h2 class="pz-letters">${h(hint)}</h2>
        <p class="tiny muted">${hard ? '직접 입력 ×2' : '4지선다'} · ${combo}콤보 ×${comboMultiplier(combo)}</p>
      </div>
      ${hard ? `<form class="pz-answer"><input type="text" aria-label="정답" placeholder="정답을 입력해요" maxlength="128" required autocomplete="off" spellcheck="false" autocapitalize="off">
        <button class="primary" type="submit">제출</button></form>` :
        `<div class="grid2">${state.options.map((s, i) => `<button type="button" class="choice pz-word" data-play="answer" data-i="${i}">${h(s)}</button>`).join('')}</div>`}
      <div class="between">
        ${action('패스 −3초', 'data-play="skip"', 'secondary')}
        ${step ? action('여기까지 정산', 'data-play="stop"', 'ghost') : ''}
      </div>
      ${previous ? `<p class="pz-history" role="status"><b class="${previous.correct ? 'bright' : 'gold'}">
          ${previous.passed ? '패스' : previous.correct ? '+' + previous.points + '점' : '오답'}</b>　
          ${h(previous.answer.name)} · ${count(previous.answer)}　${sourceLinks(previous.answer)}</p>` : ''}
    </div>`
    if (hard) root.querySelector('input').focus({ preventScroll: true })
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
      render()
    } catch (error) {
      root.innerHTML = `<div class="panel stack">
        <p>서버에 기록된 점수까지 다시 정산할 수 있어요.</p>${action('정산 다시 시도', 'data-play="stop"')}</div>`
      throw error
    }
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
    if (!value) return ctx.notify('답을 입력하거나 패스해 주세요.')
    void ctx.busy(() => submit('answer', value))
  })
  onPlay(ctx, async (play, i) => {
    if (play === 'easy' || play === 'hard') {
      state = await ctx.act('start', { hard: play === 'hard' })
      render()
      return
    }
    return submit(play === 'stop' ? 'stop' : 'answer', play === 'answer' ? i : null)
  })
  window.addEventListener('pagehide', (e) => { if (!e.persisted) stopTimer() })
  lobby()
}

export function mount(ctx) {
  return { sniper, updown, profiler, chosung }[ctx.game](ctx)
}
