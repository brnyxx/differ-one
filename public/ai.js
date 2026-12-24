// GenRank reports model versions. Games also use short names for card attributes.
// Match only known services and keep unknown names as plain text.
const services = [
  [/^(?:ChatGPT|GPT)(?:[-\s]|$)/i, 'ChatGPT', 'chatgpt.svg'],
  [/^Claude(?:[-\s]|$)/i, 'Claude', 'claude.svg'],
  [/^Gemini(?:[-\s]|$)/i, 'Gemini', 'gemini.svg'],
  [/^(?:Google(?: AI Overviews?)?|구글 AI 개요)$/i, '구글 AI 개요', 'google.svg'],
  [/^(?:Naver (?:AI )?Briefing|네이버 AI 브리핑)$/i, '네이버 AI 브리핑', 'naver-briefing.png'],
  [/^(?:Naver (?:AI )?Tab|네이버 AI탭)$/i, '네이버 AI탭', 'naver-tab.svg'],
]

const service = (name) => services.find(([match]) => match.test(name))

export const aiServices = services.map(([, label]) => label)

export const aiName = (name) => service(name)?.[1] || name

export function aiIcon(name) {
  const file = service(name)?.[2]
  return file ? '/ai/' + file : ''
}

export function aiMark(name, size = 18) {
  const path = aiIcon(name)
  if (!path) return ''
  const side = Number.isInteger(size) && size > 0 && size <= 128 ? size : 18
  return `<img class="ai-mark" src="${path}" width="${side}" height="${side}" alt="" aria-hidden="true">`
}
