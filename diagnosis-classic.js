// Previous 10-question test. Keep the original slugs and scoring for saved links.
// Zero hardcoded entity names: questions, scoring, AI affinity, prescriptions,
// and crew recommendations are all computed live from the active catalog snapshot.

const TOPIC_ORDER = ['outing', 'movie', 'game', 'trip']
const STAGE_LABELS = {
  mainstream: 'AI가 자주 추천한 쪽',
  mid: '두 쪽을 골고루',
  terminal: 'AI가 드물게 추천한 쪽',
}
const STAGE_RANGES = {
  mainstream: '0~37%',
  mid: '38~69%',
  terminal: '70~100%',
}

const isNaver = (model) => typeof model === 'string' && model.startsWith('Naver')
const isClaude = (model) => typeof model === 'string' && model.startsWith('Claude')
const isNaverTab = (model) => model === 'Naver AI Tab'
const isNaverBriefing = (model) => model === 'Naver AI Briefing'

export const TYPES = [
  {
    slug: 'seongsu-syndrome',
    name: '소문난 곳 단골',
    shortName: '소문난 곳 단골',
    stage: 'mainstream',
    stageLabel: STAGE_LABELS.mainstream,
    range: STAGE_RANGES.mainstream,
    defaultScore: 16,
    art: 'outing',
    ally: 'peace-treasurer',
    rival: 'global-hongdae',
    tags: ['#익숙한이름', '#첫방문', '#친구추천'],
    headline: '“다들 한 번씩은 가 보는 데는 이유가 있지.”',
    findings: [
      '약속을 잡을 땐 한 번쯤 들어 본 곳이 먼저 떠올라요.',
      '친구가 부모님을 모시고 갈 곳을 물으면 전에 가 본 곳부터 알려 줘요.',
      '새로 생긴 전시가 궁금하면 다녀온 사람들의 사진부터 찾아봐요.',
      '이번엔 좋아하는 동네에서 처음 가 보는 골목으로 한 번 꺾어 볼까요?',
    ],
    defaultQuestion: {
      outing: 'places-best-general-2',
      movie: 'film-korean-best-general',
      game: 'gaming-pc-best-general-2',
      trip: 'travel-countries-best-general-2',
    },
  },
  {
    slug: 'classic-stamp',
    name: '명작 수집가',
    shortName: '명작 수집가',
    stage: 'mainstream',
    stageLabel: STAGE_LABELS.mainstream,
    range: STAGE_RANGES.mainstream,
    defaultScore: 23,
    art: 'movie',
    ally: 'non-10m-cinephile',
    rival: 'deep-diver',
    tags: ['#명작목록', '#한편씩', '#다시보기'],
    headline: '“그거 아직 못 봤어. 이번 주말에 보자!”',
    findings: [
      '보고 싶은 영화 목록에 오래된 명작이 한두 편쯤 있어요.',
      '새로 나올 때마다 화제가 되는 게임도 첫 편부터 해 보고 싶어요.',
      '친구가 인생 영화로 꼽은 작품이라면 두 시간도 아깝지 않아요.',
      '이번 주엔 서로 아직 못 본 명작을 한 편씩 골라 볼까요?',
    ],
    defaultQuestion: {
      outing: 'cultural-best-general-8',
      movie: 'greatest-films-all-time-ko',
      game: 'pc-games-all-time-ko',
      trip: 'travel-countries-best-general',
    },
  },
  {
    slug: 'peace-treasurer',
    name: '약속 잡는 총무',
    shortName: '모임 총무',
    stage: 'mainstream',
    stageLabel: STAGE_LABELS.mainstream,
    range: STAGE_RANGES.mainstream,
    defaultScore: 31,
    art: 'home',
    ally: 'seongsu-syndrome',
    rival: 'monochrome-monk',
    tags: ['#단톡방', '#일정정리', '#모두좋은곳'],
    headline: '“아무 데나 좋아”라는 말에 갈 만한 곳 세 군데를 바로 찾아와요.',
    findings: [
      '친구들과 영화를 보려면 누가 어떤 장르를 좋아하는지부터 떠올려요.',
      '전시를 보자는 친구와 산책하자는 친구가 있다면 공원 옆 미술관을 찾아요.',
      '갈 곳이 정해지면 문 닫는 날과 만날 시간까지 챙겨요.',
      '이번 모임에선 내가 제일 가 보고 싶은 곳부터 말해 볼까요?',
    ],
    defaultQuestion: {
      outing: 'places-best-general',
      movie: 'film-best-general',
      game: 'pc-games-newcomers-ko',
      trip: 'travel-countries-best-general-3',
    },
  },
  {
    slug: 'anti-hotplace',
    name: '느긋한 산책가',
    shortName: '산책가',
    stage: 'mid',
    stageLabel: STAGE_LABELS.mid,
    range: STAGE_RANGES.mid,
    defaultScore: 47,
    art: 'outing',
    ally: 'local-alley',
    rival: 'seongsu-syndrome',
    tags: ['#한적한길', '#산책', '#골목구경'],
    headline: '“여기서 줄 서는 동안 저 길 끝까지 걸어 볼까?”',
    findings: [
      '오래 기다려야 하는 곳에선 다른 데로 눈이 가요.',
      '사진 한 장 찍고 나오기 아쉬워서 좀 더 걸을 수 있는 곳을 찾아요.',
      '친구와 나란히 걸으며 밀린 이야기를 나누는 시간이 좋아요.',
      '이번 주말엔 집에서 가까운 산책로의 반대쪽 끝에서 출발해 보세요.',
    ],
    defaultQuestion: {
      outing: 'travel-attractions-best-general-2',
      movie: 'film-japanese-best-general',
      game: 'indie-games-casual-players-ko',
      trip: 'travel-countries-best-general-5',
    },
  },
  {
    slug: 'non-10m-cinephile',
    name: '숨은 영화 찾는 사람',
    shortName: '숨은 영화 팬',
    stage: 'mid',
    stageLabel: STAGE_LABELS.mid,
    range: STAGE_RANGES.mid,
    defaultScore: 54,
    art: 'movie',
    ally: 'monochrome-monk',
    rival: 'seongsu-syndrome',
    tags: ['#작은극장', '#영화추천', '#숨은명작'],
    headline: '“그 감독이 전에 찍은 영화도 봤어?”',
    findings: [
      '좋아하는 감독이 생기면 처음 만든 작품까지 찾아봐요.',
      '상영 시간이 하루에 한 번뿐인 영화도 궁금하면 시간을 맞춰요.',
      '친구에게 영화를 권할 땐 결말을 들키지 않게 한 장면만 살짝 얘기해요.',
      '이번엔 각자 제목도 처음 들어 보는 영화 한 편씩 골라 볼까요?',
    ],
    defaultQuestion: {
      outing: 'cultural-best-general-6',
      movie: 'korean-films-all-time-ko',
      game: 'gaming-pc-best-general-4',
      trip: 'travel-countries-best-general',
    },
  },
  {
    slug: 'steam-corner',
    name: '인디 게임 탐험가',
    shortName: '인디 게임 팬',
    stage: 'mid',
    stageLabel: STAGE_LABELS.mid,
    range: STAGE_RANGES.mid,
    defaultScore: 59,
    art: 'game',
    ally: 'global-hongdae',
    rival: 'peace-treasurer',
    tags: ['#인디게임', '#찜목록', '#같이한판'],
    headline: '“이건 둘이 해야 더 재밌겠다.”',
    findings: [
      '게임을 고를 땐 어떻게 해야 이기는지부터 살펴봐요.',
      '처음 보는 조작법이나 뜻밖의 규칙에 마음이 가요.',
      '친구가 놀러 오면 같이 해 보고 싶어서 찜해 둔 게임이 있어요.',
      '오늘은 친구가 고른 게임과 내가 고른 게임을 한 판씩 해 보세요.',
    ],
    defaultQuestion: {
      outing: 'cultural-best-general-9',
      movie: 'film-hollywood-best-general-2',
      game: 'indie-games-innovative-ko',
      trip: 'travel-countries-best-general-4',
    },
  },
  {
    slug: 'local-alley',
    name: '골목길 안내자',
    shortName: '골목길 안내자',
    stage: 'mid',
    stageLabel: STAGE_LABELS.mid,
    range: STAGE_RANGES.mid,
    defaultScore: 64,
    art: 'outing',
    ally: 'anti-hotplace',
    rival: 'global-hongdae',
    tags: ['#동네산책', '#골목길', '#단골집'],
    headline: '“우리 동네에도 여기랑 비슷한 데가 있어.”',
    findings: [
      '처음 가는 동네에선 시장이나 오래된 가게부터 눈에 들어와요.',
      '목적지까지 걸어가는 길에 우연히 찾은 곳이 더 기억에 남기도 해요.',
      '아끼는 동네를 친구에게 소개할 때는 어느 길로 걷는지도 중요해요.',
      '이번엔 서로 사는 동네를 번갈아 구경해 볼까요?',
    ],
    defaultQuestion: {
      outing: 'travel-attractions-best-general',
      movie: 'film-korean-best-general-6',
      game: 'gaming-pc-best-general-5',
      trip: 'countries-visit-ko',
    },
  },
  {
    slug: 'global-hongdae',
    name: '남다른 여행가',
    shortName: '여행가',
    stage: 'terminal',
    stageLabel: STAGE_LABELS.terminal,
    range: STAGE_RANGES.terminal,
    defaultScore: 79,
    art: 'trip',
    ally: 'steam-corner',
    rival: 'seongsu-syndrome',
    tags: ['#낯선이름', '#여행지도', '#새길찾기'],
    headline: '“여긴 처음 듣는데, 어디쯤이야?”',
    findings: [
      '여행지 목록을 넘기다 낯선 지명이 나오면 지도부터 열어요.',
      '다들 지나치는 작은 도시에도 하루쯤 묵어 보고 싶어요.',
      '가 보고 싶은 곳을 저장하다 보면 처음 생각했던 경로가 바뀌곤 해요.',
      '어느 나라로 갈지 함께 정한 다음 하루씩 번갈아 여행 계획을 짜 보세요.',
    ],
    defaultQuestion: {
      outing: 'cultural-landmarks-must-see-destinations-ko',
      movie: 'korean-movies-internationally-acclaimed-ko',
      game: 'indie-games-ever-made-ko',
      trip: 'travel-countries-best-general-4',
    },
  },
  {
    slug: 'nostalgia-rebel',
    name: '추억을 꺼내는 친구',
    shortName: '추억 수집가',
    stage: 'terminal',
    stageLabel: STAGE_LABELS.terminal,
    range: STAGE_RANGES.terminal,
    defaultScore: 82,
    art: 'game',
    ally: 'quirky-date-artisan',
    rival: 'classic-stamp',
    tags: ['#그때그게임', '#추억여행', '#다시만나기'],
    headline: '“우리 예전에 이거 밤새워 했잖아.”',
    findings: [
      '잊고 지내던 게임 이름 하나에 같이 놀던 친구 얼굴까지 떠올라요.',
      '추억이 담긴 동네를 다시 찾아가 지금은 어떻게 달라졌는지 보고 싶어요.',
      '오래된 영화 한 편에서 그때 입었던 옷과 유행하던 말이 눈에 띄어요.',
      '이번 주엔 옛날에 같이 했던 게임이 아직 있는지 친구와 찾아보세요.',
    ],
    defaultQuestion: {
      outing: 'attractions-families-ko',
      movie: 'film-korean-best-general-3',
      game: 'gaming-pc-best-general-3',
      trip: 'travel-countries-best-general-5',
    },
  },
  {
    slug: 'quirky-date-artisan',
    name: '색다른 데이트 기획자',
    shortName: '데이트 기획자',
    stage: 'terminal',
    stageLabel: STAGE_LABELS.terminal,
    range: STAGE_RANGES.terminal,
    defaultScore: 85,
    art: 'outing',
    ally: 'nostalgia-rebel',
    rival: 'seongsu-syndrome',
    tags: ['#이색체험', '#깜짝제안', '#같이도전'],
    headline: '“둘 다 안 해 본 걸로 하나 골라 보자.”',
    findings: [
      '처음 보는 체험 전시를 발견하면 같이 가고 싶은 사람이 떠올라요.',
      '영화를 고를 때도 다 보고 나서 한참 이야기할 거리가 있는 작품이 좋아요.',
      '예상과 조금 달랐던 날도 두고두고 꺼낼 이야기가 생겨서 좋아요.',
      '각자 궁금했던 일을 하나씩 적은 뒤, 이번 주와 다음 주에 나눠 해 볼까요?',
    ],
    defaultQuestion: {
      outing: 'travel-attractions-best-general-4',
      movie: 'film-best-general',
      game: 'indie-games-innovative-ko',
      trip: 'travel-countries-best-general-6',
    },
  },
  {
    slug: 'monochrome-monk',
    name: '흑백 영화 애호가',
    shortName: '고전 영화 팬',
    stage: 'terminal',
    stageLabel: STAGE_LABELS.terminal,
    range: STAGE_RANGES.terminal,
    defaultScore: 89,
    art: 'movie',
    ally: 'non-10m-cinephile',
    rival: 'peace-treasurer',
    tags: ['#고전영화', '#작은박물관', '#천천히보기'],
    headline: '“이 영화, 큰 화면으로 다시 볼 수 있대.”',
    findings: [
      '오래전에 나온 영화도 극장에서 볼 기회가 생기면 반가워요.',
      '박물관에선 한 가지 주제를 깊이 다룬 전시 앞에 오래 머물러요.',
      '좋아하는 작품은 만든 사람의 이야기까지 찾아보는 재미가 있어요.',
      '친구와 고전 영화 한 편을 보고 기억에 남는 장면을 나눠 보세요.',
    ],
    defaultQuestion: {
      outing: 'cultural-best-general-8',
      movie: 'film-japanese-best-general-2',
      game: 'gaming-pc-best-general-4',
      trip: 'travel-countries-best-general',
    },
  },
  {
    slug: 'deep-diver',
    name: '숨은 보물 탐험가',
    shortName: '보물 탐험가',
    stage: 'terminal',
    stageLabel: STAGE_LABELS.terminal,
    range: STAGE_RANGES.terminal,
    defaultScore: 95,
    art: 'trip',
    ally: 'quirky-date-artisan',
    rival: 'classic-stamp',
    tags: ['#처음듣는곳', '#드문추천', '#보물찾기'],
    headline: '“딱 한 번 나왔다고? 그게 더 궁금한데.”',
    findings: [
      '추천 목록을 보다 낯선 이름을 발견하면 일단 검색해 봐요.',
      '후기가 적은 곳이라도 궁금하면 직접 가 보고 싶어요.',
      '아무도 말하지 않았던 장소를 찾아서 친구들에게 처음 알려 주는 순간이 좋아요.',
      'AI 답변 24개 중 한 번만 나온 곳을 골라 친구와 함께 갈 수 있는지 살펴보세요.',
    ],
    defaultQuestion: {
      outing: 'places-best-general',
      movie: 'film-animated-best-general-2',
      game: 'indie-games-casual-players-ko',
      trip: 'travel-countries-best-general-4',
    },
  },
]

export const TYPE_MAP = new Map(TYPES.map((t) => [t.slug, t]))
export const getType = (slug) => TYPE_MAP.get(slug) || null

const reportCache = new WeakMap()
const quizCache = new WeakMap()
const rxCache = new WeakMap()
const signalCache = new WeakMap()
const byName = new Intl.Collator('ko').compare

function allSignals(catalog) {
  if (signalCache.has(catalog)) return signalCache.get(catalog)
  const out = []
  for (const key of TOPIC_ORDER) {
    const t = catalog[key]
    if (!t) continue
    for (const e of t.people.values()) {
      for (const [qSlug, sig] of e.signals) {
        const q = t.questions.find((x) => x.slug === qSlug)
        if (!q) continue
        out.push({ topic: key, topicName: t.name, e, q, s: sig })
      }
    }
  }
  signalCache.set(catalog, out)
  return out
}

function setDiff(t, aSlug, bSlug) {
  if (!t || !t.byQuestion.has(aSlug) || !t.byQuestion.has(bSlug)) return { count: 0, top: [] }
  const rows = []
  for (const e of t.people.values()) {
    if (e.signals.has(aSlug) && !e.signals.has(bSlug)) {
      const s = e.signals.get(aSlug)
      rows.push({ name: e.name, slug: e.slug, n: s.n, d: s.d, models: s.by.length })
    }
  }
  rows.sort((x, y) => y.n - x.n || x.name.localeCompare(y.name, 'ko'))
  return { a: aSlug, b: bSlug, count: rows.length, top: rows.slice(0, 5) }
}

export function catalogReport(catalog) {
  if (reportCache.has(catalog)) return reportCache.get(catalog)
  const list = allSignals(catalog)
  const modelSet = new Set()
  for (const x of list) for (const [m] of x.s.by) modelSet.add(m)
  const totalModels = modelSet.size
  const mainstreamThreshold = totalModels >= 5 ? 5 : Math.max(1, totalModels)

  let totalEntities = 0
  for (const key of TOPIC_ORDER) totalEntities += catalog[key]?.people.size || 0

  let mainstreamCount = 0
  let soloCount = 0
  let obsessCount = 0
  let deepCount = 0
  const byModel = new Map()
  for (const m of modelSet) {
    byModel.set(m, { name: m, totalSignals: 0, soloCount: 0, obsessCount: 0, sample: null })
  }

  for (const x of list) {
    const rate = x.s.n / x.s.d
    const isMain =
      totalModels >= 5 ? x.s.by.length >= mainstreamThreshold : x.s.by.length >= mainstreamThreshold && rate >= 0.75
    if (isMain) mainstreamCount++
    if (x.s.n === 1) deepCount++
    if (x.s.by.length === 1) {
      soloCount++
      const [mName, mN, mD] = x.s.by[0]
      const stat = byModel.get(mName)
      if (stat) {
        stat.soloCount++
        if (mN >= 3) {
          obsessCount++
          stat.obsessCount++
        }
        if (
          !stat.sample ||
          mN > stat.sample.n ||
          (mN === stat.sample.n && x.topic !== 'outing' && stat.sample.topic === 'outing')
        ) {
          stat.sample = {
            topic: x.topic,
            name: x.e.name,
            slug: x.e.slug,
            q: x.q.slug,
            qLabel: x.q.label,
            n: mN,
            d: mD,
          }
        }
      }
    }
    for (const [mName] of x.s.by) {
      const stat = byModel.get(mName)
      if (stat) stat.totalSignals++
    }
  }

  const totalSignals = list.length
  const pct = (v) => (totalSignals ? ((v / totalSignals) * 100).toFixed(1) : '0.0')
  const models = [...byModel.values()].sort(
    (a, b) => b.obsessCount - a.obsessCount || b.soloCount - a.soloCount || a.name.localeCompare(b.name, 'ko')
  )
  const week = Object.values(catalog).find((t) => t?.week)?.week || ''
  const result = {
    week,
    totalModels,
    totalEntities,
    totalSignals,
    mainstreamCount,
    mainstreamPct: pct(mainstreamCount),
    soloCount,
    soloPct: pct(soloCount),
    obsessCount,
    obsessPct: pct(obsessCount),
    deepCount,
    deepPct: pct(deepCount),
    models,
    diffs: {
      outing: setDiff(catalog.outing, 'places-best-general', 'places-best-general-2'),
      movie: setDiff(catalog.movie, 'korean-films-all-time-ko', 'film-korean-best-general'),
      game: setDiff(catalog.game, 'gaming-pc-best-general-2', 'gaming-pc-best-general'),
    },
  }
  reportCache.set(catalog, result)
  return result
}

export function signalBadge(s, qLabel) {
  if (s.by.length === 1 && s.by[0][1] >= 3) {
    return `${s.by[0][0]}만 추천 · ${s.by[0][2]}번 중 ${s.by[0][1]}번`
  }
  if (s.n === 1 && s.by.length === 1) {
    return `${s.d}번 중 딱 1번 · ${s.by[0][0]}`
  }
  if (s.by.length === 1) {
    return `${s.by[0][0]}만 추천 · ${s.d}번 중 ${s.n}번`
  }
  if (s.by.length >= 5) {
    return `AI ${s.by.length}종이 추천 · ${s.d}번 중 ${s.n}번`
  }
  return `${qLabel} · ${s.d}번 중 ${s.n}번 추천`
}

function pickFromQuestion(t, qSlug, preds, used, sortFn) {
  const q = t?.questions.find((x) => x.slug === qSlug)
  if (!q) return null
  const entities = (t.byQuestion.get(qSlug) || [])
    .filter((e) => !used.has(e.id))
    .map((e) => ({ topic: t.key, topicName: t.name, e, q, s: e.signals.get(qSlug) }))
    .filter((x) => x.s)
  for (const pred of preds) {
    const matched = entities.filter(pred)
    if (matched.length) {
      matched.sort(sortFn)
      return matched[0]
    }
  }
  return null
}

const byHigh = (x, y) => y.s.n / y.s.d - x.s.n / x.s.d || y.s.by.length - x.s.by.length || x.e.name.localeCompare(y.e.name, 'ko')
const byHighThenAlpha = (x, y) => y.s.n - x.s.n || x.e.name.localeCompare(y.e.name, 'ko')
const byLowThenAlpha = (x, y) => x.s.n / x.s.d - y.s.n / y.s.d || x.s.by.length - y.s.by.length || x.e.name.localeCompare(y.e.name, 'ko')

export const QUIZ_SPECS = [
  {
    round: 1,
    topic: 'trip',
    aQ: 'travel-countries-best-general-4',
    bQ: 'travel-countries-best-general-4',
    tag: 'global',
    prompt: '오랜만에 연차 5일! 물가 싼 해외여행지, 딱 한 곳만 고른다면?',
    bPreds: [
      (x) => x.s.by.length === 1 && !isNaver(x.s.by[0][0]) && x.s.by[0][1] >= 3,
      (x) => x.s.by.length === 1 && x.s.by[0][1] >= 2,
      (x) => x.s.by.length === 1,
      () => true,
    ],
    bSort: byHighThenAlpha,
  },
  {
    round: 2,
    topic: 'outing',
    aQ: 'travel-attractions-best-general-2',
    bQ: 'places-best-general',
    tag: 'deep',
    prompt: '비 오는 토요일 오후, 실내로 피신해야 한다면?',
    bPreds: [
      (x) => x.s.n <= 2 && x.e.signals.has('places-best-general-2') && x.s.by.length === 1,
      (x) => x.s.n <= 2 && x.s.by.length === 1 && x.e.signals.size >= 2,
      (x) => x.s.n <= 2 && x.s.by.length === 1,
      () => true,
    ],
    bSort: byHighThenAlpha,
  },
  {
    round: 3,
    topic: 'outing',
    aQ: 'travel-attractions-best-general-4',
    bQ: 'travel-attractions-best-general-4',
    tag: 'quirky',
    prompt: '썸 타는 사람과 첫 데이트! 은근히 제안해보고 싶은 곳은?',
    bPreds: [
      (x) => x.s.by.length === 1 && isNaver(x.s.by[0][0]) && x.s.by[0][1] >= 3,
      (x) => x.s.by.length === 1 && x.s.by[0][1] >= 3,
      (x) => x.s.by.length === 1,
      () => true,
    ],
    bSort: byHighThenAlpha,
  },
  {
    round: 4,
    topic: 'movie',
    aQ: 'korean-films-all-time-ko',
    bQ: 'film-best-general',
    tag: 'quirky',
    prompt: '토요일 밤 11시, 불 끄고 혼자 틀어놓을 영화는?',
    bPreds: [
      (x) => x.s.by.length === 1 && x.s.by[0][1] >= 3,
      (x) => x.s.by.length === 1 && x.s.by[0][1] >= 2,
      (x) => x.s.by.length === 1,
      () => true,
    ],
    bSort: byHighThenAlpha,
  },
  {
    round: 5,
    topic: 'outing',
    aQ: 'places-best-general-2',
    bQ: 'places-best-general',
    tag: 'antiHot',
    prompt: '주말에 바람 쐬러 나갈 때 솔직한 내 속마음은?',
    bPreds: [
      (x) => !x.e.signals.has('places-best-general-2') && x.s.n >= 4 && x.s.by.length <= 3,
      (x) => !x.e.signals.has('places-best-general-2') && x.s.by.length <= 3,
      (x) => !x.e.signals.has('places-best-general-2'),
      () => true,
    ],
    bSort: byHighThenAlpha,
  },
  {
    round: 6,
    topic: 'game',
    aQ: 'gaming-pc-best-general-3',
    bQ: 'gaming-pc-best-general-3',
    tag: 'nostalgia',
    prompt: '친구가 오늘 밤 PC 온라인 게임 같이 시작하자고 불렀다!',
    bPreds: [
      (x) => x.s.by.length === 1 && isNaver(x.s.by[0][0]) && x.s.by[0][1] >= 3,
      (x) => x.s.by.length === 1 && x.s.by[0][1] >= 3,
      (x) => x.s.by.length === 1,
      () => true,
    ],
    bSort: byHighThenAlpha,
  },
  {
    round: 7,
    topic: 'movie',
    aQ: 'film-japanese-best-general-2',
    bQ: 'film-japanese-best-general-2',
    tag: 'classic',
    prompt: '잔잔한 일본 멜로 영화가 당기는 밤, 내 손이 가는 쪽은?',
    bPreds: [
      (x) => x.s.by.length === 1 && !isNaver(x.s.by[0][0]) && x.s.by[0][1] >= 3,
      (x) => x.s.by.length === 1 && x.s.by[0][1] >= 2,
      (x) => x.s.by.length === 1,
      () => true,
    ],
    bSort: byHighThenAlpha,
  },
  {
    round: 8,
    topic: 'outing',
    aQ: 'cultural-best-general-8',
    bQ: 'cultural-best-general-8',
    tag: 'classic',
    prompt: '지방 여행 중 박물관 하나를 들른다면 더 끌리는 곳은?',
    bPreds: [
      (x) => x.s.by.length === 1 && x.s.by[0][1] >= 3,
      (x) => x.s.by.length === 1 && x.s.by[0][1] >= 2,
      (x) => x.s.by.length === 1,
      () => true,
    ],
    bSort: byHighThenAlpha,
  },
  {
    round: 9,
    topic: 'movie',
    aQ: 'film-korean-best-general',
    bQ: 'korean-films-all-time-ko',
    tag: 'cine',
    prompt: '한국 영화 명작 한 편을 추천해 달라고 하면?',
    bPreds: [
      (x) => !x.e.signals.has('film-korean-best-general') && x.s.n >= 5 && x.s.n <= 12,
      (x) => !x.e.signals.has('film-korean-best-general'),
      (x) => x.s.by.length <= 3,
      () => true,
    ],
    bSort: byHighThenAlpha,
  },
  {
    round: 10,
    topic: 'game',
    aQ: 'indie-games-casual-players-ko',
    bQ: 'indie-games-casual-players-ko',
    tag: 'indie',
    prompt: '마지막! 주말 오후 가볍게 켤 인디 게임, 어느 쪽이 더 끌려?',
    bPreds: [
      (x) => x.s.n === 1 && x.s.by.length === 1,
      (x) => x.s.by.length === 1,
      () => true,
    ],
    bSort: byLowThenAlpha,
  },
]

function fallbackPool(catalog) {
  const out = []
  for (const key of TOPIC_ORDER) {
    const t = catalog[key]
    if (!t) continue
    for (const q of t.questions) {
      const items = t.byQuestion.get(q.slug) || []
      if (items.length >= 2) out.push({ t, q, items })
    }
  }
  return out
}

function toOption(pick, role) {
  return {
    role,
    topic: pick.topic,
    topicName: pick.topicName,
    id: pick.e.id,
    name: pick.e.name,
    slug: pick.e.slug,
    q: pick.q.slug,
    qLabel: pick.q.label,
    qText: pick.q.text,
    n: pick.s.n,
    d: pick.s.d,
    by: pick.s.by,
    badge: signalBadge(pick.s, pick.q.label),
  }
}

export function buildWeeklyQuiz(catalog) {
  if (quizCache.has(catalog)) return quizCache.get(catalog)
  const rounds = assembleQuiz(catalog, QUIZ_SPECS)
  quizCache.set(catalog, rounds)
  return rounds
}

export function assembleQuiz(catalog, specs) {
  const used = new Set()
  const fallbacks = fallbackPool(catalog)
  const rounds = []

  for (const spec of specs) {
    const t = catalog[spec.topic]
    let a = pickFromQuestion(t, spec.aQ, [(x) => x.s.by.length >= 4, () => true], used, byHigh)
    if (a) used.add(a.e.id)
    let b = pickFromQuestion(t, spec.bQ, spec.bPreds, used, spec.bSort)
    if (b) used.add(b.e.id)

    if ((!a || !b) && fallbacks.length) {
      const fb = fallbacks[(spec.round - 1) % fallbacks.length]
      const ranked = fb.items
        .map((e) => ({ topic: fb.t.key, topicName: fb.t.name, e, q: fb.q, s: e.signals.get(fb.q.slug) }))
        .sort(byHigh)
      if (!a) a = ranked.find((x) => !b || x.e.id !== b.e.id) || ranked[0]
      if (!b) b = [...ranked].reverse().find((x) => x.e.id !== a.e.id) || ranked.at(-1)
    }
    if (!a || !b) continue

    const optA = toOption(a, 'A')
    const optB = toOption(b, 'B')
    // Deterministically alternate order on even rounds to prevent bottom-tap bias
    const swapped = spec.round % 2 === 0
    rounds.push({
      round: spec.round,
      tag: spec.tag,
      topic: optA.topic,
      topicName: optA.topicName,
      prompt: spec.prompt,
      swapped,
      options: swapped ? [optB, optA] : [optA, optB],
    })
  }

  return rounds
}

export function publicQuiz(catalog, quiz = buildWeeklyQuiz(catalog)) {
  const report = catalogReport(catalog)
  const rounds = quiz.map((r) => ({
    round: r.round,
    topic: r.topic,
    topicName: r.topicName,
    prompt: r.prompt,
    options: r.options.map((o, idx) => ({
      index: idx,
      name: o.name,
      sub: o.qLabel,
    })),
  }))
  return { week: report.week, totalRounds: rounds.length, rounds }
}

export function choicesToMask(rounds, choices) {
  let mask = 0
  for (let i = 0; i < rounds.length; i++) {
    const idx = choices[i]
    if (idx !== 0 && idx !== 1) return null
    const picked = rounds[i].options[idx]
    if (picked.role === 'B') mask |= 1 << i
  }
  return mask
}

function classifyFromB(bSet, bCount, score, soloCount, roundCount) {
  if (roundCount < 10) {
    if (score < 38) return 'seongsu-syndrome'
    if (score < 70) return 'anti-hotplace'
    return 'global-hongdae'
  }
  if (bCount <= 2) {
    const trendMain = (!bSet.has(3) ? 1 : 0) + (!bSet.has(5) ? 1 : 0) + (!bSet.has(1) ? 1 : 0)
    const classicMain = (!bSet.has(4) ? 1 : 0) + (!bSet.has(7) ? 1 : 0) + (!bSet.has(8) ? 1 : 0) + (!bSet.has(9) ? 1 : 0)
    if (bCount === 0 || (trendMain === 3 && bSet.has(7))) return 'seongsu-syndrome'
    if (classicMain === 4 && (bSet.has(5) || bSet.has(3) || bSet.has(6))) return 'classic-stamp'
    if (!bSet.has(5) && !bSet.has(3)) return 'seongsu-syndrome'
    if (!bSet.has(4) && !bSet.has(7) && !bSet.has(9)) return 'classic-stamp'
    return 'peace-treasurer'
  }
  if (bCount <= 6) {
    const outScore = (bSet.has(5) ? 2 : 0) + (bSet.has(2) ? 1.2 : 0) + (bSet.has(8) ? 1 : 0)
    const filmScore = (bSet.has(9) ? 2 : 0) + (bSet.has(4) ? 1.3 : 0) + (bSet.has(7) ? 1.2 : 0)
    const gameScore = (bSet.has(6) ? 1.8 : 0) + (bSet.has(10) ? 2 : 0)
    const localScore = (bSet.has(3) ? 1.8 : 0) + (bSet.has(2) ? 1.3 : 0) + (bSet.has(6) ? 1.1 : 0)
    return [
      ['anti-hotplace', outScore],
      ['non-10m-cinephile', filmScore],
      ['steam-corner', gameScore],
      ['local-alley', localScore],
    ].sort((x, y) => y[1] - x[1])[0][0]
  }
  if (bCount >= 9 && bSet.has(2) && bSet.has(10)) return 'deep-diver'
  if (score >= 92 && soloCount >= 7) return 'deep-diver'
  const sGlobal = (bSet.has(1) ? 2.2 : 0) + (bSet.has(8) ? 1 : 0) + (bSet.has(10) ? 0.9 : 0)
  const sNost = (bSet.has(6) ? 2.2 : 0) + (bSet.has(2) ? 1.1 : 0) + (bSet.has(5) ? 0.8 : 0)
  const sQuirk = (bSet.has(3) ? 2.1 : 0) + (bSet.has(4) ? 1.8 : 0)
  const sMonk = (bSet.has(7) ? 2.1 : 0) + (bSet.has(8) ? 1.4 : 0) + (bSet.has(9) ? 1.2 : 0)
  return [
    ['global-hongdae', sGlobal],
    ['nostalgia-rebel', sNost],
    ['quirky-date-artisan', sQuirk],
    ['monochrome-monk', sMonk],
  ].sort((x, y) => y[1] - x[1])[0][0]
}

export function scoreBitmask(catalog, mask) {
  const rounds = buildWeeklyQuiz(catalog)
  if (!rounds.length) return null
  const maxMask = (1 << rounds.length) - 1
  if (!Number.isSafeInteger(mask) || mask < 0 || mask > maxMask) return null

  const summary = catalogReport(catalog)
  const modelTotals = new Map(
    summary.models.map((m) => [m.name, { name: m.name, mentions: 0, soloHits: 0, trials: 0 }])
  )

  const chosen = []
  const bSet = new Set()
  let rateSum = 0
  let maxRateSum = 0
  let minRateSum = 0
  let soloCount = 0
  let deepCount = 0

  for (let i = 0; i < rounds.length; i++) {
    const r = rounds[i]
    const wantB = Boolean((mask >> i) & 1)
    const picked = r.options.find((o) => o.role === (wantB ? 'B' : 'A')) || r.options[0]
    const other = r.options.find((o) => o !== picked) || r.options[0]
    const optA = r.options.find((o) => o.role === 'A') || r.options[0]
    const optB = r.options.find((o) => o.role === 'B') || r.options[1] || r.options[0]
    maxRateSum += Math.max(optA.n / optA.d, optB.n / optB.d)
    minRateSum += Math.min(optA.n / optA.d, optB.n / optB.d)

    const rate = picked.n / picked.d
    rateSum += rate
    if (wantB) bSet.add(r.round)
    if (picked.by.length === 1) soloCount++
    if (picked.n <= 2) deepCount++

    for (const [mName, mN, mD] of picked.by) {
      if (!modelTotals.has(mName)) modelTotals.set(mName, { name: mName, mentions: 0, soloHits: 0, trials: 0 })
      const entry = modelTotals.get(mName)
      entry.mentions += mN
      entry.trials += mD
      if (picked.by.length === 1) entry.soloHits++
    }

    chosen.push({
      round: r.round,
      prompt: r.prompt,
      topic: picked.topic,
      topicName: picked.topicName,
      name: picked.name,
      slug: picked.slug,
      q: picked.q,
      qLabel: picked.qLabel,
      qText: picked.qText,
      n: picked.n,
      d: picked.d,
      by: picked.by,
      isNiche: picked.role === 'B',
      badge: picked.badge,
      otherName: other.name,
      otherSlug: other.slug,
      otherQ: other.q,
      otherN: other.n,
      otherD: other.d,
    })
  }

  const avgRate = rateSum / rounds.length
  const maxAvg = maxRateSum / rounds.length
  const minAvg = minRateSum / rounds.length
  const span = Math.max(0.1, maxAvg - minAvg)
  const rawScore = ((maxAvg - avgRate) / span) * 90 + 6
  const hongdaeScore = Math.max(4, Math.min(99, Math.round(rawScore)))

  const typeSlug = classifyFromB(bSet, bSet.size, hongdaeScore, soloCount, rounds.length)
  const type = TYPE_MAP.get(typeSlug) || TYPES[0]

  const aiList = [...modelTotals.values()].sort(
    (a, b) => b.mentions - a.mentions || b.soloHits - a.soloHits || a.name.localeCompare(b.name, 'ko')
  )
  const topMentions = Math.max(1, aiList[0]?.mentions || 1)
  const aiAffinity = aiList.map((m) => ({
    ...m,
    syncPct: Math.round((m.mentions / topMentions) * 100),
  }))

  const doctorAi = aiAffinity[0] || null
  const antidoteAi = aiAffinity.at(-1) || null

  return {
    week: summary.week,
    mask,
    hongdaeScore,
    avgRatePct: Math.round(avgRate * 100),
    nichePicks: bSet.size,
    totalRounds: rounds.length,
    soloCount,
    deepCount,
    type,
    doctorAi,
    antidoteAi,
    aiAffinity,
    report: chosen,
    prescriptions: typePrescriptions(catalog, type.slug),
  }
}

export function scoreQuiz(catalog, choices) {
  const rounds = buildWeeklyQuiz(catalog)
  if (!Array.isArray(choices) || choices.length !== rounds.length) return null
  const mask = choicesToMask(rounds, choices)
  if (mask === null) return null
  return scoreBitmask(catalog, mask)
}

function rxForTopic(t, typeSlug) {
  if (!t || !t.people.size) return null
  const candidates = []
  for (const e of t.people.values()) {
    for (const [qSlug, s] of e.signals) {
      const q = t.questions.find((x) => x.slug === qSlug)
      if (!q) continue
      candidates.push({ topic: t.key, topicName: t.name, e, q, s })
    }
  }
  if (!candidates.length) return null

  const rankers = {
    'seongsu-syndrome': (a, b) => b.s.by.length - a.s.by.length || b.s.n - a.s.n,
    'classic-stamp': (a, b) =>
      Number(/명작|역대|박물관|역사|문화/.test(b.q.label)) - Number(/명작|역대|박물관|역사|문화/.test(a.q.label)) ||
      b.s.by.length - a.s.by.length ||
      b.s.n - a.s.n,
    'peace-treasurer': (a, b) => b.e.signals.size - a.e.signals.size || b.s.by.length - a.s.by.length || b.s.n - a.s.n,
    'anti-hotplace': (a, b) => {
      const diffA =
        (a.topic === 'outing' && a.q.slug === 'places-best-general' && !a.e.signals.has('places-best-general-2')) ||
        (a.s.by.length >= 2 && a.s.by.length <= 4)
      const diffB =
        (b.topic === 'outing' && b.q.slug === 'places-best-general' && !b.e.signals.has('places-best-general-2')) ||
        (b.s.by.length >= 2 && b.s.by.length <= 4)
      return Number(diffB) - Number(diffA) || b.s.n - a.s.n
    },
    'non-10m-cinephile': (a, b) => {
      const diffA =
        (a.topic === 'movie' && a.q.slug === 'korean-films-all-time-ko' && !a.e.signals.has('film-korean-best-general')) ||
        (a.s.by.length >= 2 && a.s.by.length <= 3)
      const diffB =
        (b.topic === 'movie' && b.q.slug === 'korean-films-all-time-ko' && !b.e.signals.has('film-korean-best-general')) ||
        (b.s.by.length >= 2 && b.s.by.length <= 3)
      return Number(diffB) - Number(diffA) || b.s.n - a.s.n
    },
    'steam-corner': (a, b) => {
      const diffA =
        (a.topic === 'game' && a.q.slug === 'gaming-pc-best-general-2' && !a.e.signals.has('gaming-pc-best-general')) ||
        /인디|스토리/.test(a.q.label)
      const diffB =
        (b.topic === 'game' && b.q.slug === 'gaming-pc-best-general-2' && !b.e.signals.has('gaming-pc-best-general')) ||
        /인디|스토리/.test(b.q.label)
      return Number(diffB) - Number(diffA) || Math.abs(a.s.by.length - 2.5) - Math.abs(b.s.by.length - 2.5) || b.s.n - a.s.n
    },
    'local-alley': (a, b) => {
      const navA = a.s.by.some(([m]) => isNaver(m)) && a.s.by.length <= 3
      const navB = b.s.by.some(([m]) => isNaver(m)) && b.s.by.length <= 3
      return Number(navB) - Number(navA) || b.s.n - a.s.n
    },
    'global-hongdae': (a, b) => {
      const claudeA = a.s.by.length === 1 && isClaude(a.s.by[0][0]) ? a.s.by[0][1] : 0
      const claudeB = b.s.by.length === 1 && isClaude(b.s.by[0][0]) ? b.s.by[0][1] : 0
      return claudeB - claudeA || a.s.by.length - b.s.by.length || b.s.n - a.s.n
    },
    'nostalgia-rebel': (a, b) => {
      const tabA = a.s.by.length === 1 && isNaverTab(a.s.by[0][0]) ? a.s.by[0][1] : 0
      const tabB = b.s.by.length === 1 && isNaverTab(b.s.by[0][0]) ? b.s.by[0][1] : 0
      return tabB - tabA || a.s.by.length - b.s.by.length || b.s.n - a.s.n
    },
    'quirky-date-artisan': (a, b) => {
      const brA = a.s.by.length === 1 && isNaverBriefing(a.s.by[0][0]) ? a.s.by[0][1] : 0
      const brB = b.s.by.length === 1 && isNaverBriefing(b.s.by[0][0]) ? b.s.by[0][1] : 0
      return brB - brA || a.s.by.length - b.s.by.length || b.s.n - a.s.n
    },
    'monochrome-monk': (a, b) => {
      const classicA = /명작|박물관|멜로|역사|문화/.test(a.q.label) && a.s.by.length === 1 ? a.s.n : 0
      const classicB = /명작|박물관|멜로|역사|문화/.test(b.q.label) && b.s.by.length === 1 ? b.s.n : 0
      return classicB - classicA || a.s.by.length - b.s.by.length || b.s.n - a.s.n
    },
    'deep-diver': (a, b) => {
      const deepA = a.s.n === 1 ? 2 + a.e.signals.size : 0
      const deepB = b.s.n === 1 ? 2 + b.e.signals.size : 0
      return deepB - deepA || a.s.n - b.s.n || a.s.by.length - b.s.by.length
    },
  }

  candidates.sort((a, b) => {
    const cmp = (rankers[typeSlug] || rankers['seongsu-syndrome'])(a, b)
    if (cmp !== 0) return cmp
    return a.e.name.localeCompare(b.e.name, 'ko')
  })

  const chosen = candidates[0]
  return {
    topic: chosen.topic,
    topicName: chosen.topicName,
    id: chosen.e.id,
    name: chosen.e.name,
    slug: chosen.e.slug,
    q: chosen.q.slug,
    qLabel: chosen.q.label,
    qText: chosen.q.text,
    n: chosen.s.n,
    d: chosen.s.d,
    by: chosen.s.by,
    badge: signalBadge(chosen.s, chosen.q.label),
  }
}

export function typePrescriptions(catalog, typeSlug) {
  let cache = rxCache.get(catalog)
  if (!cache) {
    cache = new Map()
    rxCache.set(catalog, cache)
  }
  if (cache.has(typeSlug)) return cache.get(typeSlug)
  const items = TOPIC_ORDER.map((key) => rxForTopic(catalog[key], typeSlug)).filter(Boolean)
  cache.set(typeSlug, items)
  return items
}

export function flagshipFor(catalog, typeSlug) {
  const rx = typePrescriptions(catalog, typeSlug)
  if (!rx.length) return null
  const t = TYPE_MAP.get(typeSlug)
  return rx.find((x) => x.topic === t?.art) || rx[0]
}

export function exploreItems(catalog, { tier = 'obsess', topic = 'all', model = 'all', limit = 36 } = {}) {
  const report = catalogReport(catalog)
  const all = allSignals(catalog)
  const diffSpecs = [
    ['outing', 'places-best-general', 'places-best-general-2'],
    ['movie', 'korean-films-all-time-ko', 'film-korean-best-general'],
    ['game', 'gaming-pc-best-general-2', 'gaming-pc-best-general'],
  ]
  const diffKeys = new Set()
  for (const [k, a, b] of diffSpecs) {
    const t = catalog[k]
    if (!t) continue
    for (const e of t.people.values()) {
      if (e.signals.has(a) && !e.signals.has(b)) diffKeys.add(`${k}:${a}:${e.id}`)
    }
  }

  const popular = new Set(all.filter((x) => x.s.n >= 20).map((x) => x.q))
  const byTier = {
    obsess: (x) => x.s.by.length === 1 && x.s.by[0][1] >= 3,
    diff: (x) => diffKeys.has(`${x.topic}:${x.q.slug}:${x.e.id}`),
    deep: (x) => x.s.n === 1,
    alert: (x) => x.s.n >= 20,
    shelter: (x) => x.s.n >= 1 && x.s.n <= 4 && popular.has(x.q),
    mainstream: (x) => x.s.by.length >= (report.totalModels >= 5 ? 5 : report.totalModels),
  }
  const activeTier = Object.hasOwn(byTier, tier) ? tier : 'obsess'
  const pred = byTier[activeTier]

  const scope = all.filter((x) => {
    if (topic !== 'all' && x.topic !== topic) return false
    if (model !== 'all' && !x.s.by.some(([m]) => m === model)) return false
    return true
  })
  const counts = Object.fromEntries(Object.entries(byTier).map(([key, filter]) => [key, scope.filter(filter).length]))
  const filtered = scope.filter(pred)

  filtered.sort((a, b) => {
    if (activeTier === 'shelter') return a.s.n - b.s.n || byName(a.e.name, b.e.name)
    if (activeTier === 'deep') return b.e.signals.size - a.e.signals.size || byName(a.e.name, b.e.name)
    return b.s.n - a.s.n || a.s.by.length - b.s.by.length || byName(a.e.name, b.e.name)
  })

  // Preserve every question and its original count. Within a tie, show a
  // candidate once before repeating it under another question.
  const seen = new Map()
  const occurrence = new Map()
  for (const item of filtered) {
    const rank = seen.get(item.e) || 0
    occurrence.set(item, rank)
    seen.set(item.e, rank + 1)
  }
  filtered.sort((a, b) => (activeTier === 'shelter' ? a.s.n - b.s.n : b.s.n - a.s.n) ||
    occurrence.get(a) - occurrence.get(b))

  return {
    week: report.week,
    tier: activeTier,
    topic,
    model,
    total: filtered.length,
    counts,
    models: report.models.map((m) => m.name),
    items: filtered.slice(0, limit).map((x) => ({
      topic: x.topic,
      topicName: x.topicName,
      id: x.e.id,
      name: x.e.name,
      slug: x.e.slug,
      q: x.q.slug,
      qLabel: x.q.label,
      qText: x.q.text,
      n: x.s.n,
      d: x.s.d,
      by: x.s.by,
      badge: signalBadge(x.s, x.q.label),
    })),
  }
}

export function crewReport(members = [], types = TYPE_MAP) {
  if (!members.length) {
    return {
      count: 0,
      avgScore: 0,
      verdict: '첫 번째로 취향 테스트 결과를 올려 보세요.',
      stageCounts: { mainstream: 0, mid: 0, terminal: 0 },
      mostMainstream: null,
      mostTerminal: null,
      bestPair: null,
      worstPair: null,
    }
  }
  const enriched = members.map((m) => ({
    ...m,
    type: types.get(m.typeSlug) || TYPES[0],
  }))
  const avgScore = Math.round(enriched.reduce((sum, m) => sum + m.score, 0) / enriched.length)
  const stageCounts = { mainstream: 0, mid: 0, terminal: 0 }
  for (const m of enriched) stageCounts[m.type.stage]++
  const sorted = [...enriched].sort((a, b) => a.score - b.score)
  const mostMainstream = sorted[0]
  const mostTerminal = sorted.at(-1)

  let bestPair = null
  let worstPair = null
  if (enriched.length >= 2) {
    for (let i = 0; i < enriched.length; i++) {
      for (let j = i + 1; j < enriched.length; j++) {
        const a = enriched[i]
        const b = enriched[j]
        const diff = Math.abs(a.score - b.score)
        if (!bestPair || diff < bestPair.diff) bestPair = { a: a.nickname, b: b.nickname, diff, sync: Math.max(10, 100 - diff) }
        if (!worstPair || diff > worstPair.diff) worstPair = { a: a.nickname, b: b.nickname, diff, gap: diff }
      }
    }
  }

  let verdict
  if (enriched.length === 1) {
    verdict = '친구를 초대해서 주말에 함께 할 일을 골라 보세요.'
  } else if (stageCounts.mainstream > 0 && stageCounts.terminal > 0) {
    verdict = 'AI가 자주 추천한 답을 고른 친구도, 드문 답을 고른 친구도 있어요. 이번 주와 다음 주에 번갈아 골라 볼까요?'
  } else if (avgScore >= 72) {
    verdict = 'AI가 드물게 추천한 답을 많이 골랐어요. 딱 한 번 나온 답부터 볼까요?'
  } else if (avgScore >= 40) {
    verdict = 'AI가 자주 추천한 답과 드물게 추천한 답을 두루 골랐어요. 둘 중 어떤 쪽이 끌리는지 투표해 보세요.'
  } else {
    verdict = 'AI가 자주 추천한 답을 많이 골랐어요. 여러 AI가 공통으로 추천한 것부터 볼까요?'
  }

  return {
    count: enriched.length,
    avgScore,
    verdict,
    stageCounts,
    mostMainstream: { nickname: mostMainstream.nickname, typeName: mostMainstream.type.name, score: mostMainstream.score },
    mostTerminal: { nickname: mostTerminal.nickname, typeName: mostTerminal.type.name, score: mostTerminal.score },
    bestPair,
    worstPair,
  }
}

export function crewPromiseSpec(catalog, members, topicKey, types = TYPE_MAP) {
  const t = catalog[topicKey]
  if (!t || !t.questions.length) return null
  const size = Math.min(6, Math.max(2, members.length || 2))
  const validQs = new Set(t.questions.map((q) => q.slug))
  const chosen = []
  for (const m of members.slice(0, size)) {
    const type = types.get(m.typeSlug) || TYPES[0]
    const preferred = type.defaultQuestion?.[topicKey]
    const q = validQs.has(preferred)
      ? preferred
      : t.questions.find((x) => !chosen.includes(x.slug))?.slug || t.questions[0].slug
    chosen.push(q)
  }
  while (chosen.length < size) {
    chosen.push(t.questions.find((x) => !chosen.includes(x.slug))?.slug || t.questions[0].slug)
  }
  const title = `우리 ${size}명의 ${t.name} 약속`
  return {
    topic: topicKey,
    size,
    title: title.slice(0, 30),
    firstPick: { q: chosen[0], id: null },
    qs: chosen,
  }
}
