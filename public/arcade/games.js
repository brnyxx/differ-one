export const zones = ['취향 테스트', '퀴즈·추리', '퍼즐', '예측·경매', '카드 게임', '친구와 함께']
export const modules = ['identity', 'deduction', 'puzzle', 'market', 'tcg', 'party']
export const stampBonuses = [
  [6, '오락실 단골', 150], [12, '도장 수집가', 0],
  [18, '장르 탐험가', 400], [24, '24게임 완주자', 1000],
]

// The first line on a cartridge describes the player's move, not a statistic.
const shelf = [
  ['quiz', '내 취향 테스트', '12번 고르면 나를 닮은 고양이가 나와요', 35, 5],
  ['universe', '내 취향을 맞힌 AI', '하루 코스를 고르면 어느 AI의 추천인지 알려 줘요', 25, 7],
  ['fingerprint', '친구와 취향 비교', '같은 열두 장을 보고 각자 세 장씩 골라요', 40, 20, '', '1~2인'],
  ['bingo', '해 봤어? 빙고', '해 본 일에 표시해서 한 줄을 채워요', 60, 12],
  ['sniper', '드문 답 찾기', 'AI가 딱 한두 번 추천한 답을 찾아요', 45, 17],
  ['updown', '추천 횟수 업다운', '다음 카드가 더 자주 나왔을까요?', 30, 8],
  ['profiler', '어떤 AI가 추천했을까?', '힌트를 보고 어떤 AI가 추천했는지 맞혀요', 60, 2],
  ['chosung', '60초 초성 퀴즈', '초성만 보고 영화나 장소 이름을 맞혀요', 60, 6],
  ['mines', '지뢰 피하기', '아홉 칸에 숨은 지뢰 세 개를 피해요', 30, 5, '연습 무료 · 실전 20 NC'],
  ['bridge', '공통 답 찾기', '두 질문에 모두 나온 답을 고르세요', 90, 11],
  ['alchemy', '추천 순위 뒤집기', '겹친 답을 빼서 내 카드를 3위 안에 올려요', 90, 16],
  ['roulette', '하루 코스 뽑기', '룰렛을 돌려 갈 곳과 영화, 게임을 뽑아요', 20, 24, '첫 회 무료'],
  ['toto', '가짜 추천 피하기', 'AI 답변에 없던 카드 한 장을 피하세요', 30, 9, '하루 1판 · 10~200 NC'],
  ['auction', '희귀 카드 경매', '봇 셋과 겨뤄 좋은 카드를 싸게 사세요', 60, 18, '30 NC'],
  ['futures', '다음 주 추천 예측', '다음 주엔 추천이 늘까요, 줄까요?', 45, 16, '연습 무료 · 예치 20~300 NC'],
  ['arbitrage', '나만의 추천 목록', 'AI 추천 목록에서 마음에 드는 다섯 개를 담아요', 60, 15],
  ['gacha', '희귀 카드 뽑기', '한 팩에 다섯 장씩 뽑아 도감을 채워요', 10, 18, '하루 3팩 무료'],
  ['battle', 'AI와 카드 대결', '한 장씩 내서 먼저 두 번 이기세요', 60, 19],
  ['poker', '숫자 카드 포커', '같은 숫자나 주제로 묶어 점수를 올려요', 90, 17, '20 NC'],
  ['fandom', '내 최애를 추천한 AI', '좋아하는 영화나 게임을 검색해 보세요', 20, 3],
  ['liar', 'AI가 낸 카드 찾기', '친구들이 낸 카드에 섞인 AI의 답을 찾아요', 180, 24, '', '2~6인'],
  ['telepathy', '친구와 같은 카드 고르기', '말없이 같은 카드를 고른 친구끼리 득점!', 120, 21, '', '2~6인'],
  ['pitch', '한 줄 설득 대결', '친구가 고른 두 조건에 맞춰 한 줄로 설득해요', 30, 22, '', '2인 이상'],
  ['escape', '주말 약속 찾기', '갈 곳이나 볼 영화를 골라 친구에게 제안해요', 60, 22, '', '1~6인'],
]
export const games = shelf.map(([slug, name, tip, seconds, next, price, people], i) => ({
  id: i + 1, slug, name, tip, seconds, next, price: price || '무료', people: people || '1인',
  zone: Math.floor(i / 4), href: i === 0 ? '/quiz' : i === 23 ? '/explore' : '/arcade/' + slug,
  time: slug === 'pitch' ? '초대 링크 · 말로 할 땐 30초' : slug === 'updown' ? '무제한' : seconds >= 60 && seconds % 60 === 0 ? seconds / 60 + '분' : seconds + '초',
}))
export const byGame = new Map(games.map((game) => [game.slug, game]))
export const ranked = ['updown', 'chosung', 'poker']
export const parties = ['liar', 'telepathy', 'pitch']

// A timed action (a new bid, a prediction) is not always a complete round.
export const quickRound = (game, seconds = 60) => (game.people === '1인' || game.slug === 'fingerprint') && game.seconds <= seconds &&
  !['updown', 'futures'].includes(game.slug)

export function gamePicks(mode, pass, day) {
  const freePacks = pass && (pass.market?.daily?.day !== day || pass.market.daily.opened < 3)
  const choices = games.filter((game) => {
    if (mode === 'duo') return parties.includes(game.slug) || game.slug === 'fingerprint'
    if (mode === 'group') return ['liar', 'telepathy', 'escape'].includes(game.slug)
    const free = game.price === '무료' || (game.slug === 'gacha' && freePacks)
    return free && quickRound(game, mode === 'short' ? 30 : 60)
  })
  const ordered = choices.sort((a, b) => Number(!!pass?.stamps.includes(a.slug)) - Number(!!pass?.stamps.includes(b.slug)))
  return ordered.map((game) => game.slug === 'fingerprint' && mode === 'minute'
    ? { ...game, people: '1인', href: game.href + '?mode=solo', tip: '나와 같은 세 장을 고른 기록이 있는지 찾아봐요' }
    : game)
}
