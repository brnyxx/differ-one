export const durations = new Map([
  [30, '30분'],
  [60, '1시간'],
  [90, '1시간 30분'],
  [120, '2시간'],
  [180, '3시간'],
  [240, '4시간'],
  [480, '8시간'],
])
export function localValue(ms) {
  const d = new Date(ms)
  return new Date(ms - d.getTimezoneOffset() * 60000).toISOString().slice(0, 16)
}
export function timeParts({ start, minutes }) {
  const d = new Date(start)
  const weekday = d.toLocaleDateString('ko-KR', { weekday: 'short' })
  const zone = Intl.DateTimeFormat().resolvedOptions().timeZone
  const offset =
    zone === 'Asia/Seoul'
      ? '한국 시간'
      : new Intl.DateTimeFormat('ko-KR', { timeZoneName: 'short' })
          .formatToParts(d)
          .find((p) => p.type === 'timeZoneName')?.value
  const hour = d.getHours()
  const date = `${d.getFullYear()}. ${d.getMonth() + 1}. ${d.getDate()}. (${weekday})`
  const time = `${hour < 12 ? '오전' : '오후'} ${hour % 12 || 12}시${d.getMinutes() ? ' ' + d.getMinutes() + '분' : ''}`
  return [date + ' ' + time, durations.get(minutes), offset]
}
export function timeLabel(event) {
  return timeParts(event).filter(Boolean).join(' · ')
}
// A date picked after the first event has no invented start for that event.
export function slotTime(schedule, index) {
  if (!schedule) return ''
  const start = index ? schedule.nextStart : schedule.start
  return start ? timeLabel({ ...schedule, start }) : '저장한 날짜가 없어요'
}
// iCalendar folds physical lines at 75 octets, including the continuation space.
function fold(line) {
  let bytes = 0,
    out = ''
  const encoder = new TextEncoder()
  for (const char of line) {
    const size = encoder.encode(char).length
    if (bytes + size > 75) {
      out += '\r\n '
      bytes = 1
    }
    bytes += size
    out += char
  }
  return out
}
function stamp(ms) {
  return new Date(ms)
    .toISOString()
    .replace(/[-:]/g, '')
    .replace(/\.\d{3}Z$/, 'Z')
}
const clean = (s) =>
  s
    .replace(/\\/g, '\\\\')
    .replace(/\r\n?|\n/g, '\\n')
    .replace(/[,;]/g, (v) => '\\' + v)
function calendarEvent({ start, minutes, uid, version = 0, title, location, description }) {
  return [
    'BEGIN:VEVENT',
    'UID:' + uid + '@differ.brian-dev.cloud',
    'SEQUENCE:' + version,
    'DTSTAMP:' + stamp(Date.now()),
    'DTSTART:' + stamp(start),
    'DTEND:' + stamp(start + minutes * 60000),
    'SUMMARY:' + clean(title),
    'DESCRIPTION:' + clean(description),
    ...(location ? ['LOCATION:' + clean(location)] : []),
    'END:VEVENT',
  ]
}
export function calendarFile(appointment) {
  const events = Array.isArray(appointment) ? appointment : [appointment]
  return [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Differ One//KO',
    'CALSCALE:GREGORIAN',
    ...events.flatMap(calendarEvent),
    'END:VCALENDAR',
    '',
  ]
    .map(fold)
    .join('\r\n')
}
export function download(blob, name) {
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = name
  document.body.append(link)
  link.click()
  link.remove()
  setTimeout(() => URL.revokeObjectURL(url), 30000)
}
