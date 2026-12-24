export const zones = ['취향 테스트', '추리·스피드', '퍼즐·탈출', '예측 시장', '카드·수집', '친구와 함께']
export const modules = ['identity', 'deduction', 'puzzle', 'market', 'tcg', 'party']
export const stampBonuses = [
  [6, '균열 목격자', 150], [12, '빨간 약 복용자', 0],
  [18, '아노말리 설계자', 400], [24, '아키텍트 해방자', 1000],
]

// The first line on a cartridge describes the player's move, not a statistic.
const shelf = [
  ['quiz', '내 취향 코드 테스트', '둘 중 하나씩 12번 골라 내 캐릭터를 찾아요', 35, 5],
  ['universe', '나와 통하는 AI', '끌리는 토요일 코스를 골라 추천한 AI를 확인해요', 25, 7],
  ['fingerprint', '세 장의 취향 지문', '세 장을 고르고 친구와 몇 장이 겹치는지 봐요', 40, 20],
  ['bingo', '해 봤어? 빙고', '가 본 곳, 본 영화, 해 본 게임으로 한 줄을 채워요', 60, 12],
  ['sniper', '1/24 스나이퍼', '보기 6개 중 AI가 드물게 고른 답을 맞혀요', 45, 17],
  ['updown', '추천 횟수 업다운', '다음 카드가 더 자주 추천됐을지 맞혀요', 30, 8],
  ['profiler', '이 답을 고른 AI는?', '이 답을 여러 번 고른 단 하나의 AI를 찾아요', 60, 2],
  ['chosung', '60초 초성 퀴즈', '영화·장소의 초성을 보고 이름을 맞혀요', 60, 6],
  ['mines', '아홉 칸 지뢰밭', '지뢰 3개를 피해 칸을 열고 멈출 때를 정해요', 30, 5, '연습 무료 · 실전 20 NC'],
  ['bridge', '두 질문의 징검다리', '두 질문에 모두 나온 답 하나를 찾아요', 90, 11],
  ['alchemy', '추천 순위 뒤집기', '겹친 답을 빼서 목표 카드를 3위 안에 올려요', 90, 16],
  ['roulette', '하루 코스 룰렛', '나들이 장소와 영화, 게임을 한 번에 뽑아요', 20, 24, '첫 회 무료'],
  ['toto', '진짜 추천을 찾아라', '네 장 중 가짜 한 장을 피하고 드문 답을 찾아요', 30, 9, '하루 1판 · 10~200 NC'],
  ['auction', '희귀 카드 경매', '봇 셋과 겨뤄 점수 높은 카드를 사 모아요', 60, 18, '30 NC'],
  ['futures', '다음 주 추천 예측', 'AI 추천 횟수가 늘지 줄지 미리 맞혀요', 45, 16, '연습 무료 · 예치 20~300 NC'],
  ['arbitrage', '숨은 추천 모으기', 'AI의 추천이 엇갈린 답 중 끌리는 다섯 장을 담아요', 60, 15],
  ['gacha', '희귀 카드 뽑기', '한 팩에 다섯 장! 뽑은 카드로 도감을 채워요', 10, 18, '하루 3팩 무료'],
  ['battle', '1/24 카드 배틀', 'AI 보스에게 한 장씩 내고 층마다 두 번 이겨요', 60, 19],
  ['poker', '추천 숫자 포커', '숫자나 주제가 맞는 카드로 목표 점수를 넘겨요', 90, 17, '20 NC'],
  ['fandom', '내 최애 성적표', '내가 좋아하는 걸 가장 많이 추천한 AI를 찾아요', 20, 3],
  ['liar', 'AI 라이어 찾기', '친구들이 낸 카드에 섞인 AI의 답을 찾아요', 180, 24, '', '2~6인'],
  ['telepathy', '소울메이트 텔레파시', '말없이 친구와 같은 카드를 고르면 득점해요', 120, 21, '', '2~6인'],
  ['pitch', '친구 설득 대결', '친구가 건 두 조건에 맞춰 딱 한 줄로 설득해요', 30, 22, '', '2인 이상'],
  ['escape', '주말 약속 찾기', '흔한 답과 숨은 답을 비교해 친구에게 제안해요', 60, 22, '', '1~6인'],
]
export const games = shelf.map(([slug, name, tip, seconds, next, price, people], i) => ({
  id: i + 1, slug, name, tip, seconds, next, price: price || '무료', people: people || '1인',
  zone: Math.floor(i / 4), href: i === 0 ? '/quiz' : i === 23 ? '/explore' : '/arcade/' + slug,
  time: slug === 'pitch' ? '링크 대결 · 변론 30초' : slug === 'updown' ? '무제한' : seconds >= 60 && seconds % 60 === 0 ? seconds / 60 + '분' : seconds + '초',
}))
export const byGame = new Map(games.map((game) => [game.slug, game]))
export const ranked = ['updown', 'chosung', 'poker']
export const parties = ['liar', 'telepathy', 'pitch']
