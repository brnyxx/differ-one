import { icon } from './art.js'
import { billContents, escapeHtml as h, source, ext, reasonName } from './ui.js'
import { calendarFile, localValue, download, durations, slotTime } from './appointment.js'

import { matchOrder, selectBill, sameProgram, setSelection, countPairs, planPath, strongestMiss } from './bill.js'

const storeKey = 'igyeon:programs:1'
const topics = ['game', 'outing', 'movie', 'trip']
const progress = ['첫 번째 약속', '다음 약속', '둘 다 완료']
const filmOrder = ['극한직업', '기생충']

export function currentBill(root) {
  return selectBill(JSON.parse(root.dataset.bill), JSON.parse(root.dataset.selection || '{}'))
}
export function redrawBill(root, selection) {
  const state = selectBill(JSON.parse(root.dataset.bill), selection)
  const { keep, reversed, skipped, pin, bill } = state
  root.dataset.selection = JSON.stringify({ keep, reversed, skipped, pin })
  root.innerHTML = billContents(state)
  const change = root.parentElement.querySelector('.change-ours')
  if (change) change.href = setSelection(new URL(change.href), state).href
  if (bill.featured) {
    const demo = root.closest('[data-film-order]')
    if (demo) filmPreview(demo, state)
    const jump = document.querySelector('.vote-jump')
    const voting = state.dates.length === 2
    if (jump) {
      const label = voting ? '순서 투표' : state.total ? '다른 조건 고르기' : '본 영화 다시 넣기'
      jump.innerHTML = label + ' ' + icon('down', 15)
      if (!voting) {
        const alternative = [...root.querySelectorAll('[data-keep]')].find(
          (button) => selectBill(bill, { keep: button.dataset.keep, skipped }).remaining
        )
        const target = alternative || root.querySelector('[data-bill-act=undo-seen]')
        if (target) target.id = 'offer-order'
      }
    }
    const remaining = document.querySelector('#available-count')
    if (remaining)
      remaining.textContent = skipped.length
        ? '본 영화 ' + skipped.length + '편을 빼면 ' + state.total + '쌍이 남아요.'
        : ''
  }
  return state
}

export function remember({ bill, dates, remaining, total, skipped }) {
  const { topic, size, step, plans, receipt, schedule, decided } = bill
  const questions = topic.questions.map((q) => q.slug)
  const discovery = bill.discovery || strongestMiss(questions, plans)
  return {
    key: topic.key,
    // Keep the week signed in the receipt separate from refreshed evidence.
    week: bill.originalWeek || topic.week,
    measurementWeek: topic.week,
    size,
    questions,
    dates: dates.map(({ name, slug, evidence }) => ({
      name,
      slug,
      reasons: evidence.map(({ q }) => reasonName(topic, q)),
      evidence: evidence.map(({ q, n, d }) => ({ q, n, d })),
    })),
    ...(discovery ? { discovery: { ...discovery, label: reasonName(topic, discovery.missing) } } : {}),
    ...(decided ? { decided: true, receipt } : {}),
    ...(schedule
      ? { schedule: { start: schedule.start, nextStart: schedule.nextStart, minutes: schedule.minutes } }
      : {}),
    step: step || 0,
    ...(topic.key === 'movie' && countPairs(plans)
      ? {
          remaining,
          total,
          skipped: skipped?.length || 0,
          keptReason: dates[0].evidence
            .filter((e) => dates[1].evidence.some((x) => x.q === e.q))
            .map((e) => reasonName(topic, e.q))
            .join(' · '),
        }
      : {}),
    id: crypto.randomUUID(),
  }
}

export function programUrl(p, origin) {
  return p.questions?.length ? new URL(planPath(p), origin).href : origin
}

function read() {
  try {
    const data = JSON.parse(localStorage.getItem(storeKey) || '[]')
    return data.filter(
      (p) =>
        topics.includes(p.key) &&
        /^[a-f0-9-]{36}$/.test(p.id) &&
        /^\d{4}-\d\d-\d\d$/.test(p.week) &&
        [0, 1, 2].includes(p.step) &&
        Number.isInteger(p.size) &&
        p.size >= 2 &&
        p.size <= 6 &&
        (!p.schedule ||
          ((p.schedule.start === null || Number.isSafeInteger(p.schedule.start)) &&
            Number.isSafeInteger(p.schedule.nextStart) &&
            durations.has(p.schedule.minutes))) &&
        Array.isArray(p.questions) &&
        p.questions.every((q) => typeof q === 'string') &&
        p.dates.length === 2 &&
        p.dates.every(
          (d) =>
            typeof d.name === 'string' &&
            typeof d.slug === 'string' &&
            Array.isArray(d.reasons) &&
            d.reasons.every((r) => typeof r === 'string')
        )
    )
  } catch {
    return []
  }
}
function write(list) {
  try {
    localStorage.setItem(storeKey, JSON.stringify(list))
    showPrograms()
  } catch {
    throw new Error('기기에 저장하지 못했어요. 브라우저에 여유 공간이 있는지 확인하거나 약속 링크를 공유해 주세요.')
  }
}

export const measuredWeek = (p) => p.measurementWeek || p.week
const timeFor = (p, i) => slotTime(p.schedule, i)
export function textFor(p) {
  const lines = p.dates.map(
    (d, i) =>
      (i < p.step ? '완료 · ' : i === p.step ? (i ? '남은 약속 · ' : '첫 약속 · ') : '다음 약속 · ') +
      d.name +
      ' · ' +
      d.reasons.join(' + ') +
      (p.schedule ? '\n' + timeFor(p, i) : '')
  )
  const finding =
    p.total > 0 && !p.step
      ? [
          (p.skipped ? '본 영화 ' + p.skipped + '편을 빼면 ' : '') +
            '세 가지 질문의 답변에서 찾은 영화 조합은 ' +
            p.total +
            '쌍이에요. 그중 ' +
            (p.keptReason ? '‘' + p.keptReason + '’ 조건에 두 편 다 맞는 ' : '고른 조건에 맞는 ') +
            p.remaining +
            '쌍에서 하나를 골랐어요.',
        ]
      : []
  const miss = p.discovery
  if (miss && !p.step)
    finding.push(
      miss.name +
        ' · 두 질문의 AI 답변 ' +
        miss.d +
        '개 중 ' +
        miss.n +
        '회, ‘' +
        miss.label +
        '’ 질문엔 0회.'
    )
  const urls = [...new Set([...p.dates.map((d) => d.slug), ...(miss ? [miss.slug] : [])])]
  return [
    p.size +
      '명의 ' +
      (p.key === 'movie' ? '상영표' : '두 약속') +
      (p.receipt ? ' · 순서까지 전원 동의' : p.decided ? ' · 함께 정한 순서' : ''),
    ...lines,
    ...finding,
    p.step === 2
      ? '두 번 다 함께했어요.'
      : p.step
        ? '다음 약속을 확인해 주세요.'
        : p.decided
          ? '이 순서로 정했어요.'
          : 'THE ONE에서 이 순서로 정할까요?',
    '출처: GenRank.com · ' + measuredWeek(p) + ' 기준',
    ...urls.map((slug) => source('e', slug)),
    ...p.questions.map((q) => source('q', q)),
  ].join('\n')
}

function savedLine(p) {
  const current = p.dates[p.step === 1 ? 1 : 0]
  const done = p.step === 2
  return `<article class="saved-line" data-saved="${p.id}"><div>
    <span class="small-date">${progress[p.step]} · ${p.size}명 · ${h(measuredWeek(p))} 기준</span>
    <h3>${done ? '두 약속을 모두 마쳤어요' : `<a href="${source('e', current.slug)}" ${ext}>${h(current.name)} ${icon('open', 15)}</a>`}</h3>
    ${p.schedule ? `<p class="slot-time">${p.dates.map((d, i) => h(d.name) + ' · ' + h(timeFor(p, i))).join('<br>')}</p>` : ''}
    <p>${p.dates.map((d, i) => `<a href="${source('e', d.slug)}" ${ext}>${i < p.step ? icon('check', 14) : ''}${h(d.name)} ${icon('open', 12)}</a>`).join(' · ')}</p>
    <p class="hint">${done ? '새로운 조건으로 다음 모임을 열어 보세요.' : h(current.reasons.join(' · '))}</p></div>
    <div class="saved-actions">
      ${!done ? `<button class="btn solid" data-saved-act="next">${icon('check', 16)} ${p.key === 'movie' ? '봤어요' : p.key === 'game' ? '플레이했어요' : '다녀왔어요'}</button>` : ''}
      ${p.step ? `<button class="text-link" data-saved-act="undo">되돌리기</button>` : ''}
      ${!done && p.schedule && !p.receipt ? `<button class="text-link" data-saved-act="edit-calendar">날짜 바꾸기</button>` : ''}
      ${!done ? `<button class="text-link" data-saved-act="calendar">${icon('calendar', 16)} ${p.schedule ? (p.step || p.schedule.start ? '일정 파일 받기' : '둘째 일정 받기') : p.receipt ? '내 달력에 담기' : '날짜 정하고 일정 받기'}</button>` : ''}
      <button class="text-link" data-saved-act="share">${p.schedule ? '시간도 공유하기' : '약속 공유하기'}</button>
      ${p.decided ? '<button class="text-link" data-saved-act="card">약속 카드 받기</button>' : ''}
      <button class="quiet" data-saved-act="remove">지우기</button></div></article>`
}

function filmPreview(demo, { bill, dates }) {
  const intro = demo.querySelector('[data-film-week]')
  const week = intro.dataset.filmWeek
  demo.querySelector('[data-film-calendar]').hidden = !dates.length
  if (demo.dataset.filmOrder === 'unavailable') {
    const alternative = bill.family ? '같은 조건으로 다른 두 편을 골랐어요.' : '다른 세 조건으로 상영표를 짰어요.'
    intro.textContent = `영상은 ${week} 자료로 만들었어요. ${bill.topic.week} 자료에는 같은 조합이 없어 ${alternative}`
    return
  }
  const original = filmOrder.every((slug, i) => dates[i]?.slug === slug)
  demo.querySelector('[data-restore-film]').hidden = original
  if (!dates.length) {
    intro.textContent = '이 조건으로 묶을 수 있는 두 편이 없어요. 조건을 바꾸거나 영상 속 순서로 되돌려 보세요.'
    return
  }
  const hint = week === bill.topic.week
    ? '순서를 바꾸거나 이미 본 영화를 빼 보세요.'
    : `추천 횟수는 ${h(bill.topic.week)} 자료를 기준으로 표시해요.`
  intro.innerHTML = `${original ? '영상 속 순서' : '내가 고른 순서'} · <strong>${dates.map((d) => h(d.name)).join(' → ')}</strong><br>${hint}`
}

// The video QR code and the film page share a fragment. Only pin a pair
// that still satisfies the three original questions in the live catalogue.
function openFilmOrder(demo, root) {
  const state = currentBill(root)
  const { bill } = state
  demo.querySelector('.why-link').innerHTML = `왜 ${countPairs(bill.plans)}쌍? ${icon('down', 15)}`
  if (!bill.family || !matchOrder(bill.plans, filmOrder)) {
    demo.dataset.filmOrder = 'unavailable'
    return filmPreview(demo, state)
  }
  demo.dataset.filmOrder = 'available'
  const restore = () => {
    const skipped = currentBill(root).skipped.filter((slug) => !filmOrder.includes(slug))
    redrawBill(root, { pin: filmOrder, skipped })
  }
  demo.querySelector('[data-restore-film]').onclick = () => {
    restore()
    root.querySelector('[data-keep][aria-pressed=true]')?.focus()
  }
  restore()
}

export function showPrograms() {
  const target = document.querySelector('#programs')
  if (!target) return
  const all = read()
  target.hidden = !all.length
  const home = target.hasAttribute('data-latest')
  const list = home ? [all.find((p) => p.step < 2)].filter(Boolean) : all
  target.hidden = !list.length
  if (home) {
    const demo = document.querySelector('.movie-night')
    const open = document.querySelector('#new-example')
    if (open && demo) {
      const agreed = document.querySelector('#resume')?.dataset.agreed
      open.hidden = !list.length && !agreed
      demo.hidden = !open.hidden && open.getAttribute('aria-expanded') !== 'true'
      const watched = all
        .filter((p) => p.key === 'movie' && p.step)
        .flatMap((p) => p.dates.slice(0, p.step).map((d) => d.slug))
      const signature = JSON.stringify([...new Set(watched)].sort())
      const root = demo.querySelector('[data-bill]')
      if (root && root.dataset.watched !== signature) {
        const prior = currentBill(root)
        if (watched.length || root.dataset.watched)
          redrawBill(root, {
            keep: prior.keep, reversed: prior.reversed, skipped: watched,
            pin: prior.pin?.some((slug) => watched.includes(slug)) ? null : prior.pin,
          })
        root.dataset.watched = signature
      }
      if (root && location.hash === '#movie-night' && !demo.dataset.filmOrder) openFilmOrder(demo, root)
      open.onclick = () => {
        demo.hidden = !demo.hidden
        open.setAttribute('aria-expanded', String(!demo.hidden))
        open.textContent = demo.hidden ? '새 상영표 짜기' : '새 상영표 접기'
      }
      if (demo.hidden && ['#night-title', '#offer-order', '#movie-night'].includes(location.hash))
        open.click()
    }
  }
  target.innerHTML = list.length
    ? `<div class="shelf-head"><h2>저장한 약속</h2>
    ${home ? `<a href="/mine">전체 ${all.length}개 ${icon('right', 15)}</a>` : '<span>이 기기에서만 보여요.</span>'}</div>
    ${list.map(savedLine).join('')}`
    : ''
}

export function calendar(p, dialog, toast, shared = null, { downloadOnly = false } = {}) {
  const first = new Date()
  first.setHours(20, 0, 0, 0)
  first.setDate(first.getDate() + ((6 - first.getDay() + 7) % 7))
  if (first.getTime() <= Date.now()) first.setDate(first.getDate() + 7)
  const items = p.dates.slice(p.step)
  const previous = shared?.saved || p.schedule
  // A completed first date is no longer in the form. Preserve its duration
  // without making the only remaining input read-only.
  const fixedDuration = !!previous?.start && (p.step > 0 || previous.start <= Date.now())
  const freezeFirst = fixedDuration && !p.step
  const personalOnly = !shared && (downloadOnly || !!p.receipt)
  const hint = shared
    ? shared.local
      ? '이 탭에서만 두 약속의 날짜와 시간을 확인할 수 있어요.'
      : '약속 시간은 각자의 현지 시간으로 보여요. 약속을 정한 날부터 21일간 모임을 볼 수 있어요. 둘째 약속이 더 늦으면 그 약속이 끝난 다음 날까지 연장돼요.'
    : personalOnly
      ? '받은 파일을 열어 내 달력에 추가해 주세요. 모임과 저장한 약속은 바뀌지 않아요.'
      : '이 기기에 날짜와 시간을 저장해요. 받은 파일을 열어 달력에 추가하거나 약속 링크를 공유할 수 있어요.'
  const earliest = localValue(Date.now() + 60000)
  const labels = items.map((item, i) => {
    const d = new Date(first)
    d.setDate(d.getDate() + i * 7)
    const known = i + p.step ? previous?.nextStart : previous?.start
    if (known) d.setTime(known)
    return `<label>${h(item.name)}<input required type="datetime-local" name="day" ${freezeFirst && !i ? 'readonly' : `min="${earliest}"`} value="${localValue(d)}"></label>`
  })
  dialog(
    downloadOnly ? '두 편을 볼 날짜 정하기' : '날짜 잡기',
    `<form class="plan-dates"><p class="hint">이 기기의 시간대를 사용해요. ${hint}</p>
    ${fixedDuration ? '<p class="hint">둘째 약속의 날짜와 시작 시간만 바꿀 수 있어요. 두 약속에 걸리는 시간은 그대로예요.</p>' : ''}
    ${labels.join('')}<label>약속 한 번에 걸리는 시간<select name="minutes" ${fixedDuration ? 'disabled' : ''}>${[
      ...durations,
    ]
      .map(
        ([n, title]) =>
          `<option value="${n}" ${n === (previous?.minutes || 120) ? 'selected' : ''}>${title}</option>`
      )
      .join('')}</select></label>
    <button class="btn solid" type="submit">${shared ? icon('calendar', 17) + (shared.local ? ' 두 날짜 저장하기' : ' 두 날짜 공유하기') : icon('download', 17) + (personalOnly ? ' 일정 ' : ' 저장하고 일정 ') + items.length + '개 받기'}</button>
      ${shared?.saved ? '<button type="button" class="quiet" data-action="unschedule">두 약속 시간 지우기</button>' : ''}</form>`
  )
  const form = document.querySelector('dialog .plan-dates')
  form.addEventListener('submit', async (e) => {
    e.preventDefault()
    const fields = new FormData(form)
    const times = fields.getAll('day').map((s) => new Date(s).getTime())
    if (freezeFirst) times[0] = previous.start
    const minutes = fixedDuration ? previous.minutes : Number(fields.get('minutes'))
    if (
      times.some(
        (start, i) => !Number.isFinite(start) || (!(freezeFirst && i === 0) && start <= Date.now())
      )
    )
      return toast('지금보다 늦은 시간을 골라 주세요.')
    if (times.length > 1 && times[1] < times[0] + minutes * 60000)
      return toast('둘째 약속은 첫 약속이 끝난 뒤로 정해 주세요.')
    if (shared) {
      const submit = form.querySelector('button[type=submit]')
      if (submit.disabled) return
      submit.disabled = true
      try {
        await shared.save({ start: times[0], nextStart: times[1], minutes })
        form.closest('dialog').close()
        toast(shared.local ? '두 약속의 날짜와 시간을 저장했어요.' : '모임에 두 약속의 일정을 공유했어요.')
      } catch (error) {
        toast(error.message)
      } finally {
        submit.disabled = false
      }
      return
    }
    if (p.id && !personalOnly && !e.submitter?.hasAttribute('data-export-only')) {
      try {
        const all = read()
        const saved = all.find((v) => v.id === p.id)
        if (!saved || JSON.stringify(saved) !== JSON.stringify(p)) {
          return toast('저장한 약속이 바뀌었어요. 창을 닫고 ‘내 모임’에서 확인해 주세요.')
        }
        saved.schedule = {
          start: p.step ? (previous?.start ?? null) : times[0],
          nextStart: times.at(-1),
          minutes,
        }
        if (saved.schedule.start && saved.schedule.nextStart < saved.schedule.start + minutes * 60000)
          return toast('둘째 약속은 첫 약속이 끝난 뒤로 정해 주세요.')
        write(all)
      } catch (error) {
        let exportOnly = form.querySelector('[data-export-only]')
        if (!exportOnly) {
          exportOnly = document.createElement('button')
          exportOnly.type = 'submit'
          exportOnly.className = 'btn line'
          exportOnly.dataset.exportOnly = ''
          exportOnly.textContent = '일정 파일만 받기'
          form.append(exportOnly)
        }
        return toast(error.message + ' 다시 시도하거나 일정 파일만 받으세요.')
      }
    }
    downloadPlan(p, times, minutes)
    form.closest('dialog').close()
  })
}

export function downloadPlan(p, times, minutes, version = Math.floor(Date.now() / 1000)) {
  const events = p.dates.slice(p.step).map((item, i) => ({
    start: times[i],
    minutes,
    uid: p.id + '-' + (i + p.step),
    version,
    title: item.name + ' · THE ONE',
    description:
      item.reasons.join(' · ') +
      '\n출처: GenRank.com · ' +
      measuredWeek(p) +
      ' 기준\n' +
      [
        source('e', item.slug),
        ...(item.evidence?.map((e) => e.q) || p.questions || []).map((q) => source('q', q)),
      ].join('\n'),
  }))
  download(
    new Blob([calendarFile(events.filter((event) => event.start))], {
      type: 'text/calendar;charset=utf-8',
    }),
    'THE ONE-약속.ics'
  )
}

async function saveCard(p, toast) {
  const { decisionCard } = await import('./card.js')
  const file = await decisionCard(
    { key: p.key, week: measuredWeek(p), name: p.key === 'movie' ? '두 주 상영표' : '두 약속' },
    { size: p.size, local: !p.receipt, program: p }
  )
  download(file, 'THE ONE-두약속.png')
  toast('약속 카드를 만들었어요.')
}
function downloadSaved(p) {
  const { start, nextStart, minutes } = p.schedule
  downloadPlan(p, [start, nextStart].slice(p.step), minutes)
}
// Earlier versions stored both orders separately. Only replace the one
// whose schedule and progress the user was shown.
export function savedMatch(all, saved) {
  const matches = all.filter((p) => sameProgram(p, saved))
  return matches.find((p) => p.dates[0].slug === saved.dates[0].slug) || matches[0]
}

// Re-saving the same selection is lossless. Replacing a time or a confirmed
// order is a separate user decision, even for two otherwise identical bills.
export function prepareSave(incoming, prior) {
  if (!prior) return { entry: incoming }
  const entry = { ...incoming, id: prior.id }
  const reverse = prior.dates[0].slug !== entry.dates[0].slug
  const restart = !reverse && prior.step === 2 && !entry.step
  if (!reverse && !restart) entry.step = Math.max(prior.step, entry.step)
  const losingConfirmation = prior.decided && !entry.decided
  const replacingReceipt = prior.receipt && prior.receipt !== entry.receipt
  if (
    !reverse &&
    !restart &&
    !losingConfirmation &&
    !entry.receipt &&
    !prior.receipt &&
    prior.schedule &&
    !entry.schedule
  ) {
    entry.schedule = prior.schedule
  }
  const changes = []
  if (reverse) changes.push('두 약속의 순서가 바뀌어요.')
  if (entry.step < prior.step)
    changes.push(
      entry.step ? '첫 약속의 완료 기록만 남아요.' : '완료 기록을 지우고 첫 약속부터 시작해요.'
    )
  if (prior.schedule && JSON.stringify(prior.schedule) !== JSON.stringify(entry.schedule)) {
    changes.push(
      entry.schedule ? '이 기기에 저장한 날짜와 시간을 새 일정으로 바꿔요.' : '기존 약속 시간은 지워져요.'
    )
  }
  if (replacingReceipt)
    changes.push(entry.receipt ? '이전 전원 동의 기록을 새 기록으로 바꿔요.' : '기존의 전원 동의 기록이 사라져요.')
  else if (losingConfirmation) changes.push('정해 둔 순서가 새 제안으로 바뀌어요.')
  return { entry, reason: changes.join(' ') }
}
export function enablePrograms({ share, toast, dialog, confirmAction, announce }) {
  // The server renders initial dates with its own time zone label.
  // Reformat them in the receiving browser before interaction.
  for (const root of document.querySelectorAll('[data-bill]')) {
    const { bill } = currentBill(root)
    for (const time of root.querySelectorAll('[data-time]'))
      time.textContent = timeFor(bill, Number(time.dataset.time))
  }
  window.addEventListener('hashchange', () => {
    if (['#night-title', '#offer-order', '#movie-night'].includes(location.hash)) {
      showPrograms()
      document.querySelector(location.hash)?.scrollIntoView({ block: 'center' })
    }
  })
  showPrograms()
  window.addEventListener('storage', (e) => {
    if (e.key === storeKey || e.key === null) showPrograms()
  })
  window.addEventListener('pageshow', showPrograms)
  document.addEventListener('click', async (e) => {
    const button = e.target.closest('[data-keep],[data-bill-act],[data-saved-act],[data-film-calendar]')
    if (!button) return
    const all = read()
    const act = button.dataset.savedAct || button.dataset.billAct
    try {
      if (button.hasAttribute('data-film-calendar')) {
        const state = currentBill(button.closest('.movie-night').querySelector('[data-bill]'))
        if (state.dates.length === 2) calendar(remember(state), dialog, toast, null, { downloadOnly: true })
        return
      }
      if (button.dataset.savedAct) {
        const id = button.closest('[data-saved]').dataset.saved
        const entry = all.find((p) => p.id === id)
        if (!entry) return showPrograms()
        if (act === 'share') return await share(textFor(entry), programUrl(entry, location.origin))
        if (act === 'card') return await saveCard(entry, toast)
        if (act === 'edit-calendar' && !entry.receipt) return calendar(entry, dialog, toast)
        if (act === 'calendar')
          return entry.schedule ? downloadSaved(entry) : calendar(entry, dialog, toast)
        if (act === 'remove') {
          if (
            await confirmAction(
              '저장한 약속을 지울까요?',
              '이 기기에서만 지워요. 다른 사람의 약속은 그대로 남아요.',
              '지우기',
              true
            )
          )
            write(read().filter((p) => p.id !== id))
          return
        }
        entry.step = Math.max(0, Math.min(2, entry.step + (act === 'next' ? 1 : -1)))
        write([entry, ...all.filter((p) => p.id !== id)])
        const next = document.querySelector(`[data-saved="${id}"] button`)
        next?.focus({ preventScroll: true })
        toast(
          entry.step === 2
            ? '두 약속을 모두 마쳤어요. ‘내 모임’에서 되돌릴 수 있어요.'
            : '약속 기록을 바꿨어요.'
        )
        return
      }
      const root = button.closest('[data-bill]')
      const state = currentBill(root)
      if (act === 'download') return downloadSaved(remember(state))
      if (act === 'card') return await saveCard(remember(state), toast)
      if (act === 'save' || act === 'share') {
        if (!state.dates.length) return
        const saved = remember(state)
        if (act === 'share') return await share(textFor(saved), programUrl(saved, location.origin))
        const prior = savedMatch(all, saved)
        const { entry, reason } = prepareSave(saved, prior)
        if (reason && !(await confirmAction('저장한 약속을 바꿀까요?', reason, '바꾸기'))) return
        const latest = read()
        if (JSON.stringify(prior) !== JSON.stringify(savedMatch(latest, saved)))
          return toast('다른 탭에서 약속을 바꿨어요. ‘내 모임’에서 확인해 주세요.')
        write([entry, ...latest.filter((p) => p.id !== entry.id)])
        root.querySelector('.bill-hint').innerHTML =
          '이 기기에 저장했어요. <a href="/mine">내 모임에서 확인하기</a>'
        if (root.closest('[hidden]')) document.querySelector('#programs .saved-line h3 a')?.focus()
        toast('내 모임에 저장했어요.')
        return
      }
      const apply = (next, focus) => {
        const updated = redrawBill(root, next)
        if (document.querySelector('[data-page="try"]') && !history.state?.decision)
          history.replaceState(history.state, '', setSelection(new URL(location.href), updated))
        const target = focus
          ? root.querySelector(focus)
          : [...root.querySelectorAll('[data-keep]')].find((b) => b.dataset.keep === updated.keep)
        ;(target || root.querySelector('[data-bill-act=undo-seen]'))?.focus({ preventScroll: true })
        announce(
          updated.dates.length
            ? updated.dates.map((row) => row.name).join(', ') +
                (updated.total ? ' · 남은 조합 ' + updated.remaining + '쌍' : '')
            : '이 조건의 조합이 없어요.'
        )
      }
      if (button.hasAttribute('data-keep')) return apply({ ...state, pin: null, keep: button.dataset.keep })
      if (act === 'reverse')
        return apply({ ...state, reversed: !state.reversed }, '[data-bill-act=reverse]')
      if (act === 'undo-seen')
        return apply({ ...state, skipped: state.skipped.slice(0, -1) }, '[data-bill-act=seen]')
      if (act === 'seen') {
        dialog(
          '이미 본 영화가 있나요?',
          `<p>뺄 영화를 골라 주세요. 같은 조건으로 다른 조합을 찾아요. 다른 사람의 표는 그대로예요.</p>
          <div class="seen-list">${state.dates.map((d, i) => `<button class="btn line" type="button" data-skip="${i}">${h(d.name)} 빼기</button>`).join('')}</div>`
        )
        document.querySelectorAll('[data-skip]').forEach((b) =>
          b.addEventListener('click', () => {
            const next = {
              ...state,
              pin: null,
              skipped: [...state.skipped, state.dates[Number(b.dataset.skip)].slug],
            }
            b.closest('dialog').close()
            apply(next, '[data-bill-act=seen]')
          })
        )
      }
    } catch (err) {
      toast(err.message || '오류가 생겼어요. 잠시 후 다시 시도해 주세요.')
    }
  })
}
