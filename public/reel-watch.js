import { programme } from './reel-programme.js'
import { escapeHtml as h, ext } from './text.js'

// Separate editorial information. Neither windowing nor price affects a pick.
// These are observed Korean listings, never a promise that a user has access.
const rental = {
  '시': ['MV_C901_SG0000048496', 1540, '70139517', 'M000373033', 'mQO8oXW'],
  '라디오-스타-영화': ['MV_EN01_EN000000041', 1540, '80230351', 'M000285033', 'mYdE0OX'],
  '헤어질-결심': ['MV_EN01_EN000001014', 2750, '81646755', 'M000368649', 'm5DP0eR'],
  '대부-2': ['MV_CQ01_PT0000011308', 1500, '60011663', '', ''],
  '기생충': ['MV_EN01_EN000000008', 1540, '81221938', 'M000244233', 'mdRL4eL'],
  '살인의-추억': ['MV_EN01_EN000000027', 1540, '70035995', 'M000232835', 'mE5DYeW'],
  '올드보이': ['MV_EN01_EN000000059', 1540, '70024111', 'M000283736', ''],
  '명량': ['MV_EN01_EN000000011', 1540, '80011706', 'M000368664', 'mWzM9D5'],
}
// A title page is not proof that a particular subscription includes it.
const screens = {
  '국제시장': ['넷플릭스', 'https://www.netflix.com/kr/title/80025383', 'https://www.tving.com/contents/M000368655'],
  '웰컴-투-동막골': ['넷플릭스', 'https://www.netflix.com/kr/title/70205148', 'https://www.tving.com/contents/M000276934'],
  '과속스캔들': ['티빙', 'https://www.tving.com/contents/M000333433'],
  '대부': ['넷플릭스', 'https://www.netflix.com/kr/title/60011152'],
  '시민-케인': ['Apple TV', 'https://tv.apple.com/kr/movie/시민-케인/umc.cmc.42bh02qjj9pwomt79n7ci0g6e'],
  '괴물': ['티빙', 'https://www.tving.com/contents/M000292336'],
  '돼지가-우물에-빠진-날': ['티빙', 'https://www.tving.com/contents/M000284438'],
  '서울의-봄': ['넷플릭스', 'https://www.netflix.com/kr/title/81778668'],
  '신세계-2013년-영화': ['넷플릭스', 'https://www.netflix.com/kr/title/70270998'],
  '블레이드-러너': ['Apple TV', 'https://tv.apple.com/kr/movie/블레이드-러너/umc.cmc.31vu3b779lzce3c40rprt9qxx'],
  '쉰들러-리스트': ['Apple TV', 'https://tv.apple.com/kr/movie/쉰들러-리스트/umc.cmc.53hzoo3z0ufjb6wsxgspp2jlf'],
  '데어-윌-비-블러드': ['Apple TV', 'https://tv.apple.com/kr/movie/데어-윌-비-블러드/umc.cmc.45s5e33zqu277lcdym5taili'],
}

// Only these direct links in the programme were confirmed for home viewing.
const direct = new Set([
  '오발탄', '바보들의-행진', '서편제',
  '왕과-사는-남자', '미나문방구', '넘버원', '나만-없어-고양이',
  '가능한-사랑', '20세기-소녀', '남편들-2026-넷플릭스',
])

export function homeScreen(slug) {
  return Object.hasOwn(programme, slug) && (slug === '하녀' || direct.has(slug) ||
    Object.hasOwn(screens, slug) || Object.hasOwn(rental, slug))
}

const arrow = '<span aria-hidden="true">↗</span>'
export function viewing(slug, now = Date.now()) {
  const film = programme[slug]
  if (!film) return
  if (Object.hasOwn(screens, slug)) {
    const [service, href] = screens[slug]
    return { href, label: service + '에서 작품 보기', caption: service,
      note: '작품 페이지에서 지금 이용할 수 있는지 확인하세요.' }
  }
  if (slug === '하녀') {
    return {
      href: 'https://kmdb.or.kr/vod/main?view=list&keyword=' + encodeURIComponent(film.title) + '#vod-catalog',
      label: '한국영상자료원 무료 VOD 찾기',
      caption: '한국영상자료원 · 무료', note: '김기영 감독의 1960년작 〈하녀〉를 고르세요. 위쪽에 〈하녀〉가 보이면 ‘VOD 보기’를 누르세요.',
    }
  }
  if (film.watch.includes('youtube.com')) {
    return { href: film.watch, label: film.watchLabel, caption: '한국영상자료원 · 무료', note: '한국고전영화 채널에서 본편을 볼 수 있어요.' }
  }
  if (film.watch.includes('/db/videos/')) {
    return { href: film.watch, label: film.watchLabel, caption: '상암 영상도서관 · 방문 열람', note: '현장에서 보는 판본이에요. 방문 전에 운영 시간과 자료 상태를 확인하세요.' }
  }
  if (Object.hasOwn(rental, slug)) {
    const [id, amount] = rental[slug]
    const recent = now < Date.parse('2027-01-29T00:00:00+09:00')
    return {
      href: 'https://deep.wavve.com/content/' + id, label: '웨이브에서 대여 정보 보기',
      caption: recent ? '웨이브 · 대여 ' + amount.toLocaleString('ko-KR') + '원' : '웨이브 · 대여 확인',
      note: recent ? '2026. 12. 29. 저스트워치에서 확인한 HD 대여료예요. 실제 가격과 제공 여부는 달라질 수 있어요.' :
        '제공 여부와 현재 대여료를 웨이브에서 확인하세요.',
    }
  }
  return { href: film.watch, label: film.watchLabel, caption: film.watch.includes('netflix.com')
    ? '넷플릭스' : film.watch.includes('tving.com') ? '티빙' : '저스트워치에서 찾기',
    note: '시청 가능한 지역과 요금은 제공처에 따라 달라요.' }
}

function subscriptions(slug) {
  const extra = screens[slug]?.[2]
  if (extra) return `<div class="subscriptions"><a href="${extra}" ${ext}>티빙 ${arrow}</a></div>`
  if (!Object.hasOwn(rental, slug)) return ''
  const [, , netflix, tving, watcha] = rental[slug]
  const links = [
    ['넷플릭스', 'https://www.netflix.com/kr/title/', netflix],
    ['티빙', 'https://www.tving.com/contents/', tving],
    ['왓챠', 'https://watcha.com/contents/', watcha],
  ].filter(([, , id]) => id)
  return `<div class="subscriptions">${links.map(([label, href, id]) =>
    `<a href="${href + id}" ${ext}>${label} ${arrow}</a>`).join('')}</div>
    <p>구독 중이라면 이용권에 포함된 작품인지 먼저 확인하세요.</p>`
}

export function watchLinks(slug) {
  const film = programme[slug]
  const offer = viewing(slug)
  const alternate = slug === '하녀' ? 'KMDb 작품 페이지' :
    film.watch.includes('/db/videos/') ? film.watchLabel : '다른 관람처·가격'
  return `<div class="provider">
    <a class="primary" href="${h(offer.href)}" ${ext}>${h(offer.label)} ${arrow}</a>
    <p>${h(offer.note)}</p>${subscriptions(slug)}
    <div>${offer.href !== film.watch ? `<a href="${h(film.watch)}" ${ext}>${h(alternate)} ${arrow}</a>` : ''}
      <a href="${h(film.source)}" ${ext}>작품 정보 ${arrow}</a>
    </div>
  </div>`
}
