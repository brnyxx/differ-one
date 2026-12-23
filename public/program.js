import { icon } from './art.js'
import { billSlot, entityUrl, escapeHtml as h, source, ext, reasonName } from './ui.js'
import { calendarFile, localValue, download, durations } from './appointment.js'

const storeKey = 'igyeon:programs:1'
const topics = ['game', 'outing', 'movie', 'trip']
const progress = ['첫 번째 약속', '다음 약속', '둘 다 완료']

export function currentBill(root) {
  const bill = JSON.parse(root.dataset.bill)
  const keep = root.querySelector('[data-keep][aria-pressed=true]')?.dataset.keep
  const plan = bill.plans.find((p) => p.both.includes(keep)) || bill.plans[0]
  const dates = plan.dates.slice()
  if (root.dataset.reversed === 'yes') dates.reverse()
  return { bill, dates, keep }
}

function remember({ bill: { topic, size }, dates }) {
  return {
    key: topic.key,
    week: topic.week,
    size,
    questions: topic.questions.map((q) => q.slug),
    dates: dates.map(({ name, slug, evidence }) => ({
      name,
      slug,
      reasons: evidence.map(({ q }) => reasonName(topic, q)),
    })),
    step: 0,
    id: crypto.randomUUID(),
  }
}

export function programUrl(p, origin) {
  if (!p.questions?.length) return origin
  const url = new URL('/plan/' + p.key, origin)
  url.searchParams.set('week', p.week)
  url.searchParams.set('size', p.size)
  for (const q of p.questions) url.searchParams.append('q', q)
  for (const d of p.dates) url.searchParams.append('pick', d.slug)
  return url.href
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
    throw new Error('기기에 저장하지 못했어요. 브라우저 저장 공간을 확인하거나 공유해 주세요.')
  }
}

function textFor(p) {
  const lines = p.dates.map(
    (d, i) => (i ? '다음에는 ' : '이번에는 ') + d.name + ' · ' + d.reasons.join(' + ')
  )
  return [...lines, '출처: GenRank.com · ' + p.week + ' 측정 주', '이견일치에서 같이 정해요.'].join('\n')
}

function savedLine(p) {
  const current = p.dates[p.step === 1 ? 1 : 0]
  const done = p.step === 2
  return `<article class="saved-line" data-saved="${p.id}"><div>
    <span class="small-date">${progress[p.step]} · ${h(p.week)} 측정 주</span>
    <h3>${done ? '두 번의 약속을 마쳤어요' : `<a href="${entityUrl(p, current)}">${h(current.name)} ${icon('right', 15)}</a>`}</h3>
    <p>${p.dates.map((d, i) => `<a href="${source('e', d.slug)}" ${ext}>${i < p.step ? icon('check', 14) : ''}${h(d.name)} ${icon('open', 12)}</a>`).join(' · ')}</p>
    <p class="hint">${done ? '새로운 조건으로 다음 모임을 열어 보세요.' : h(current.reasons.join(' · '))}</p></div>
    <div class="saved-actions">
      ${!done ? `<button class="btn solid" data-saved-act="next">${icon('check', 16)} ${p.key === 'movie' ? '봤어요' : '다녀왔어요'}</button>` : ''}
      ${p.step ? `<button class="text-link" data-saved-act="undo">되돌리기</button>` : ''}
      ${!done ? `<button class="text-link" data-saved-act="calendar">${icon('calendar', 16)} 날짜 잡기</button>` : ''}
      <button class="text-link" data-saved-act="share">공유</button>
      <button class="quiet" data-saved-act="remove">삭제</button></div></article>`
}

export function showPrograms() {
  const target = document.querySelector('#programs')
  if (!target) return
  const all = read()
  target.hidden = !all.length
  const home = target.hasAttribute('data-latest')
  const list = home ? [all.find((p) => p.step < 2)].filter(Boolean) : all
  target.hidden = !list.length
  target.innerHTML = list.length
    ? `<div class="shelf-head"><h2>저장한 약속</h2>
    ${home ? `<a href="/mine">전체 ${all.length}개 ${icon('right', 15)}</a>` : '<span>이 기기에서만 보여요.</span>'}</div>
    ${list.map(savedLine).join('')}`
    : ''
}

function calendar(p, dialog, toast) {
  const first = new Date()
  first.setHours(20, 0, 0, 0)
  first.setDate(first.getDate() + ((6 - first.getDay() + 7) % 7))
  if (first.getTime() <= Date.now()) first.setDate(first.getDate() + 7)
  const items = p.dates.slice(p.step)
  const labels = items.map((item, i) => {
    const d = new Date(first)
    d.setDate(d.getDate() + i * 7)
    return `<label>${h(item.name)}<input required type="datetime-local" name="day" min="${localValue(Date.now())}" value="${localValue(d)}"></label>`
  })
  dialog(
    '날짜 잡기',
    `<form class="plan-dates"><p class="hint">이 기기의 시간대를 사용해요. 남은 약속을 한 파일로 받아 캘린더에 추가하세요.</p>
    ${labels.join('')}<label>한 번에 쓸 시간<select name="minutes">${[...durations]
      .map(([n, title]) => `<option value="${n}" ${n === 120 ? 'selected' : ''}>${title}</option>`)
      .join('')}</select></label>
    <button class="btn solid" type="submit">${icon('download', 17)} 일정 ${items.length}개 받기</button></form>`
  )
  const form = document.querySelector('dialog .plan-dates')
  form.addEventListener('submit', (e) => {
    e.preventDefault()
    const fields = new FormData(form)
    const times = fields.getAll('day').map((s) => new Date(s).getTime())
    const minutes = Number(fields.get('minutes'))
    if (times.some((start) => !Number.isFinite(start) || start < Date.now()))
      return toast('앞으로 만날 시간을 골라 주세요.')
    if (times.length > 1 && times[1] < times[0] + minutes * 60000)
      return toast('첫 약속이 끝난 뒤로 다음 시간을 골라 주세요.')
    const events = items.map((item, i) => ({
      start: times[i],
      minutes,
      uid: p.id + '-' + (i + p.step),
      version: Math.floor(Date.now() / 1000),
      title: item.name + ' · 이견일치',
      description:
        item.reasons.join(' · ') + '\n출처: GenRank.com · ' + p.week + ' 측정 주\n' + source('e', item.slug),
    }))
    download(new Blob([calendarFile(events)], { type: 'text/calendar;charset=utf-8' }), '이견일치-약속.ics')
    form.closest('dialog').close()
  })
}

export function enablePrograms({ share, toast, dialog, confirmAction, announce }) {
  showPrograms()
  window.addEventListener('storage', (e) => {
    if (e.key === storeKey || e.key === null) showPrograms()
  })
  window.addEventListener('pageshow', showPrograms)
  document.addEventListener('click', async (e) => {
    const button = e.target.closest('[data-keep],[data-bill-act],[data-saved-act]')
    if (!button) return
    const all = read()
    const act = button.dataset.savedAct || button.dataset.billAct
    try {
      if (button.dataset.savedAct) {
        const id = button.closest('[data-saved]').dataset.saved
        const entry = all.find((p) => p.id === id)
        if (!entry) return showPrograms()
        if (act === 'share') return await share(textFor(entry), programUrl(entry, location.origin))
        if (act === 'calendar') return calendar(entry, dialog, toast)
        if (act === 'remove') {
          if (
            await confirmAction(
              '저장한 약속을 지울까요?',
              '이 기기에서만 삭제돼요. 모임에는 영향을 주지 않아요.',
              '삭제',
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
            ? '두 번의 약속을 마쳤어요. 내 모임에서 되돌릴 수 있어요.'
            : '남은 약속을 기억해 뒀어요.'
        )
        return
      }
      const root = button.closest('[data-bill]')
      if (button.hasAttribute('data-keep')) {
        for (const b of root.querySelectorAll('[data-keep]'))
          b.setAttribute('aria-pressed', String(b === button))
      } else if (act === 'reverse') {
        root.dataset.reversed = root.dataset.reversed === 'yes' ? 'no' : 'yes'
      }
      const state = currentBill(root)
      if (act === 'save' || act === 'share') {
        const saved = remember(state)
        if (act === 'share') return await share(textFor(saved), programUrl(saved, location.origin))
        const prior = all.find(
          (p) =>
            p.key === saved.key &&
            p.week === saved.week &&
            JSON.stringify(p.dates) === JSON.stringify(saved.dates)
        )
        if (prior?.step === 2) prior.step = 0
        write([prior || saved, ...all.filter((p) => p !== prior)])
        root.querySelector('.bill-hint').innerHTML =
          '이 기기에 저장했어요. <a href="/mine">내 모임에서 날짜 잡기</a>'
        toast('내 모임에 저장했어요.')
        return
      }
      const { bill, dates, keep } = state
      const slots = root.querySelector('.slots')
      slots.innerHTML = dates.map((row, i) => billSlot(bill, row, i)).join('')
      root.querySelector('.programme-foot a').href = source('q', keep || bill.topic.questions[0].slug)
      root.querySelector('.bill-hint').textContent = '두 번에 걸쳐 모든 조건이 적어도 한 번씩 나와요.'
      announce(dates.map((row) => row.name).join(', '))
    } catch (err) {
      toast(err.message || '약속을 처리하지 못했어요. 다시 시도해 주세요.')
    }
  })
}
