export const zones = ['취향 테스트', '추리·스피드', '퍼즐·탈출', '예측 시장', '카드·수집', '친구와 함께']
export const modules = ['identity', 'deduction', 'puzzle', 'market', 'tcg', 'party']
export const stampBonuses = [
  [6, '균열 목격자', 150], [12, '빨간 약 복용자', 0],
  [18, '아노말리 설계자', 400], [24, '아키텍트 해방자', 1000],
]

// The first line on a cartridge describes the player's move, not a statistic.
const shelf = [
  ['quiz', 'CODE 24 판독기', '둘 중 끌리는 쪽을 12번 골라 내 취향 코드 찾기', 35, 5],
  ['universe', '6개의 평행우주', '토요일 계획만 보고 나와 통하는 AI 찾기', 25, 7],
  ['fingerprint', '세 장의 취향 지문', '내 최애 세 개와 똑같은 조합이 또 있을까?', 40, 20],
  ['bingo', '내 인생 경험 빙고', '가 본 곳, 본 영화, 해 본 게임에 도장 찍기', 60, 12],
  ['sniper', '1/24 스나이퍼', '두 개의 함정을 피해 가장 드문 답 맞히기', 45, 17],
  ['updown', '업 앤 다운', '두 번째 후보가 AI 추천에 더 자주 나왔을까?', 30, 8],
  ['profiler', '범인 AI 프로파일러', '남몰래 같은 답을 고집한 AI 잡기', 60, 2],
  ['chosung', '심해 초성 타임어택', '60초 안에 초성으로 숨은 작품과 장소 맞히기', 60, 6],
  ['mines', '클론 지뢰밭', '세 개의 지뢰를 피해 한 칸 더 열까, 멈출까?', 30, 5, '연습 무료 · 실전 20 NC'],
  ['bridge', '취향의 징검다리', '접점 없는 두 후보를 이어 주는 한 장 찾기', 90, 11],
  ['alchemy', '차집합 연금술', '질문 하나를 빼서 목표 후보를 3위 안에 올리기', 90, 16],
  ['roulette', '랜덤 데이 룰렛', '오늘 갈 곳과 저녁 영화, 밤에 할 게임 뽑기', 20, 24, '첫 회 무료'],
  ['toto', '역배당 토토', '진짜 추천과 가짜 보기를 구분해 배당 맞히기', 30, 9, '하루 1판 · 10~200 NC'],
  ['auction', '블라인드 경매', '다섯 번 입찰해 희귀 점수 1위 되기', 60, 18, '30 NC'],
  ['futures', '다음 주 예측 거래소', '다음 주에 더 자주 추천될 후보 예측하기', 45, 16, '연습 무료 · 예치 20~300 NC'],
  ['arbitrage', '취향 차익 스캐너', '질문에 따라 추천이 갈리는 다섯 장 찾기', 60, 15],
  ['gacha', '역전 UR 카드 뽑기', '질문마다 한 번씩만 나온 UR 카드 모으기', 10, 18, '하루 3팩 무료'],
  ['battle', '1/24 카드 배틀', '모은 카드나 대여 카드로 AI 보스 세 명 격파하기', 60, 19],
  ['poker', '통계 포커', '숫자와 주제를 맞춰 한 번에 높은 점수 내기', 90, 17, '20 NC'],
  ['fandom', '내 최애 성적표', '내가 좋아하는 이름을 제일 많이 부른 AI 찾기', 20, 3],
  ['liar', '역 튜링 라이어', '친구들 사이에 몰래 끼어든 AI의 답 찾기', 180, 24, '', '2~6인'],
  ['telepathy', '소울메이트 텔레파시', '말하지 않고 친구와 같은 카드 고르기', 120, 21, '', '2~6인'],
  ['pitch', '친구 영업 방어전', '상대 취향을 뚫는 한 줄 영업 또는 30초 변론', 30, 22, '', '2인 이상'],
  ['escape', '클론 대피 내비', '뻔한 추천을 피하고 이번 주 약속 정하기', 60, 22, '', '1~6인'],
]
export const games = shelf.map(([slug, name, tip, seconds, next, price, people], i) => ({
  id: i + 1, slug, name, tip, seconds, next, price: price || '무료', people: people || '1인',
  zone: Math.floor(i / 4), href: i === 0 ? '/quiz' : i === 23 ? '/explore' : '/arcade/' + slug,
  time: slug === 'pitch' ? '링크 대결 · 변론 30초' : slug === 'updown' ? '무제한' : seconds >= 60 && seconds % 60 === 0 ? seconds / 60 + '분' : seconds + '초',
}))
export const byGame = new Map(games.map((game) => [game.slug, game]))
export const ranked = ['updown', 'chosung', 'poker']
export const parties = ['liar', 'telepathy', 'pitch']
