export const normalize = (s) =>
  s
    .normalize('NFKC')
    .toLowerCase()
    .replace(/[\s\p{P}\p{S}]+/gu, '')
export const initial = (s) =>
  s.replace(
    /[가-힣]/g,
    (c) => 'ㄱㄲㄴㄷㄸㄹㅁㅂㅃㅅㅆㅇㅈㅉㅊㅋㅌㅍㅎ'[Math.floor((c.charCodeAt(0) - 0xac00) / 588)]
  )
export function searchForms(name, slug) {
  return [name, slug, aliases[slug] || '', initial(name)].filter(Boolean).map(normalize)
}
const aliases = {
  'stardew-valley-2': '스타듀밸리',
  'terraria-2': '테라리아',
  '잇-테이크-투': 'It Takes Two',
  'overcooked-2': '오버쿡드2',
  '포털-2': 'portal2',
  '리썰-컴퍼니': 'lethalcompany',
  마인크래프트: 'minecraft',
  'path-of-exile-2': '패스 오브 엑자일 2',
  배틀그라운드: '배그 pubg',
  '파이널-판타지-14': '파판14 ff14 ffxiv',
  '월드-오브-워크래프트': '와우 wow',
  로스트아크: '로아 lostark',
  '리그-오브-레전드': '롤 lol',
  'valorant-2': '발로란트',
  'vampire-survivors-2': '뱀파이어 서바이버즈 뱀서',
  'baldur-s-gate-3-2': '발더스 게이트 3',
  'helldivers-2-2': '헬다이버즈 2',
}

export function exactName(name, slug, normalized) {
  return [name, slug, aliases[slug], ...(aliases[slug]?.split(' ') || [])]
    .filter(Boolean)
    .some((s) => normalize(s) === normalized)
}
