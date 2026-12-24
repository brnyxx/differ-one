// 100% GenRank-driven Hongdae-syndrome clinical diagnosis engine.
// Zero hardcoded entity names: questions, scoring, AI affinity, prescriptions,
// and crew recommendations are all computed live from the active catalog snapshot.

const TOPIC_ORDER = ['outing', 'movie', 'game', 'trip']
const STAGE_LABELS = {
  mainstream: '음성 · 성수병 구역',
  mid: '초기 · 중기 홍대병',
  terminal: '말기 · 중증 홍대병',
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
    name: '성수병 1기',
    shortName: '성수병 1기',
    stage: 'mainstream',
    stageLabel: STAGE_LABELS.mainstream,
    range: STAGE_RANGES.mainstream,
    defaultScore: 16,
    art: 'outing',
    ally: 'peace-treasurer',
    rival: 'global-hongdae',
    tags: ['#성수동교과서', '#만장일치', '#GPT영혼'],
    headline: '실패 확률 0%, AI 6곳이 만장일치로 보장한 길만 걷는 안전주의자.',
    findings: [
      '약속 잡을 때 일단 검증된 핫플·국민템부터 열어봐야 마음이 편해집니다.',
      'AI 6곳이 다 같이 추천한 상위 6.8% 구역에서 가장 높은 만족도를 보입니다.',
      '“굳이 모험할 필요 있나? 다들 가는 데는 이유가 있지”가 좌우명입니다.',
      '단톡방 총무 맡기면 욕은 절대 안 먹지만, 가끔 뻔하다는 말을 들을 수 있습니다.',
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
    name: '명작 도장깨기 대장',
    shortName: '명작 도장깨기',
    stage: 'mainstream',
    stageLabel: STAGE_LABELS.mainstream,
    range: STAGE_RANGES.mainstream,
    defaultScore: 23,
    art: 'movie',
    ally: 'non-10m-cinephile',
    rival: 'deep-diver',
    tags: ['#검증된근본', '#시간아까움', '#평점신봉'],
    headline: '내 소중한 2시간을 이름 모를 취향에 베팅하지 않는 근본 수집가.',
    findings: [
      '영화·박물관·게임 모두 ‘역대 명작’ 딱지가 붙어 있어야 일단 안심합니다.',
      '유행이 잠깐 스치고 간 것보다 오랜 시간 검증된 클래식에 손이 갑니다.',
      '남들이 다 봤다던 인생작 리스트에 빈칸이 있는 걸 은근히 신경 씁니다.',
      '실패하지 않는 눈썰미는 최강이지만, 가끔은 엉뚱한 모험도 처방이 필요합니다.',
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
    name: '만능 총무 인간',
    shortName: '만능 총무',
    stage: 'mainstream',
    stageLabel: STAGE_LABELS.mainstream,
    range: STAGE_RANGES.mainstream,
    defaultScore: 31,
    art: 'home',
    ally: 'seongsu-syndrome',
    rival: 'monochrome-monk',
    tags: ['#욕안먹는선택', '#교집합장인', '#가끔지루'],
    headline: '누구랑 붙여도 교집합을 뽑아내는 단톡방 최고의 평화 유지군.',
    findings: [
      '성수병 친구와 홍대병 친구 사이에서 양쪽 모두 설득하는 재주가 있습니다.',
      '한 가지 조건보다 여러 질문에 동시에 걸치는 안정적인 카드를 본능적으로 찾습니다.',
      '“아무거나 괜찮아”라는 말에 제일 먼저 구체적인 후보 3개를 정리해 올립니다.',
      '단, 너무 모두에게 맞추려다 정작 내 진짜 구석 취향은 가려질 때가 있습니다.',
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
    name: '핫플 혐오 산책가',
    shortName: '핫플 혐오가',
    stage: 'mid',
    stageLabel: STAGE_LABELS.mid,
    range: STAGE_RANGES.mid,
    defaultScore: 47,
    art: 'outing',
    ally: 'local-alley',
    rival: 'seongsu-syndrome',
    tags: ['#성수동극혐', '#차집합인간', '#조용한구석'],
    headline: '웨이팅 40분 줄 서는 순간 기력 방전. 핫플만 쏙 빼고 걷는 차집합 체질.',
    findings: [
      '“주말에 갈 곳”은 좋지만 “요즘 뜨는 핫플”은 정중하게 제외합니다.',
      'SNS에 백 번 올라온 포토존보다 한적하게 걸을 수 있는 대안 코스에 끌립니다.',
      '다들 같은 동네로 몰릴 때 반대로 조용한 외곽이나 전시관을 고릅니다.',
      '초기 홍대병 양성이지만, 동행자들에게 의외로 만족도가 가장 높은 유형입니다.',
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
    name: '천만 비껴간 시네필',
    shortName: '천만 비껴간',
    stage: 'mid',
    stageLabel: STAGE_LABELS.mid,
    range: STAGE_RANGES.mid,
    defaultScore: 54,
    art: 'movie',
    ally: 'monochrome-monk',
    rival: 'seongsu-syndrome',
    tags: ['#천만패스', '#아는사람만', '#숨은명작'],
    headline: '포스터에 ‘천만 관객 돌파’ 적혀 있으면 오히려 반 발짝 물러서는 감식안.',
    findings: [
      '다들 아는 대표작보다 2~3개 AI만 슬쩍 언급하는 수록곡 같은 작품을 선호합니다.',
      '“이건 안 봤어?” 소리를 들으면 묘하게 뿌듯해지는 초기~중기 홍대병 증세가 있습니다.',
      '대중성과 작가주의 사이의 황금 비율을 귀신같이 골라냅니다.',
      '친구에게 영화 추천할 때 “취향 좀 탈 수 있는데...”를 꼭 먼저 붙입니다.',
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
    name: '스팀 구석 인디 디거',
    shortName: '인디 디거',
    stage: 'mid',
    stageLabel: STAGE_LABELS.mid,
    range: STAGE_RANGES.mid,
    defaultScore: 59,
    art: 'game',
    ally: 'global-hongdae',
    rival: 'peace-treasurer',
    tags: ['#롤배그패스', '#인디보석', '#소파협동'],
    headline: 'PC방 점유율 상위권 대신 구석에 묻힌 참신한 명작을 캐내는 디거.',
    findings: [
      '남들 다 하는 대작보다 “이건 아이디어가 미쳤다” 싶은 소규모 작품에 눈이 갑니다.',
      '친구랑 같이 놀 때도 PC방 인기작만 빼면 훨씬 재밌는 세계가 열린다고 믿습니다.',
      '주말에 찜 목록만 40개 쌓아두고 결국 1개에 밤새 빠지는 타입입니다.',
      '홍대병 농도 중기 진입: 본인 취향이 워낙 확고해 영업 성공률이 높습니다.',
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
    name: '로컬 골목 낭만가',
    shortName: '골목 낭만가',
    stage: 'mid',
    stageLabel: STAGE_LABELS.mid,
    range: STAGE_RANGES.mid,
    defaultScore: 64,
    art: 'outing',
    ally: 'anti-hotplace',
    rival: 'global-hongdae',
    tags: ['#탈서울감성', '#국밥디깅', '#네이버픽'],
    headline: '번쩍이는 글로벌 트렌드보다 구수한 로컬 골목과 숨은 동네에 약한 낭만파.',
    findings: [
      '해외 AI가 모르는 우리 동네·지방 로컬 명소에서 진짜 취향을 찾습니다.',
      '너무 과한 광기는 부담스럽지만, 뻔한 서울 중심 코스만 도는 건 더 싫습니다.',
      'Naver 계열 AI와 궁합이 좋아서 발품 판 듯한 실전 코스를 잘 건져 올립니다.',
      '가자고 하면 “거기가 어디야?” 소리 듣다가 다녀오면 제일 기억에 남는 타입입니다.',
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
    name: '단독집착 홍대병 말기',
    shortName: '홍대병 말기',
    stage: 'terminal',
    stageLabel: STAGE_LABELS.terminal,
    range: STAGE_RANGES.terminal,
    defaultScore: 79,
    art: 'trip',
    ally: 'steam-corner',
    rival: 'seongsu-syndrome',
    tags: ['#뜨면탈덕', '#클로드영혼', '#단독집착'],
    headline: '남들이 아는 순간 정 떨어지는 진성 반골. 딱 1개 AI만 미는 픽에 꽂힙니다.',
    findings: [
      '6개 AI 중 5곳이 침묵하고 Claude 혼자 집요하게 민 후보에 본능적으로 반응합니다.',
      '“거기 이제 사람 많아졌대” 소식을 들으면 곧바로 다음 목적지를 물색합니다.',
      '대세 여행지·국민템 목록을 보면 이상하게 맨 아랫줄부터 눈이 갑니다.',
      '성수병 1기와 같이 여행을 짜면 첫날 오전부터 일정표가 찢어질 위험이 높습니다.',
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
    name: '로컬 추억 반골',
    shortName: '추억 반골',
    stage: 'terminal',
    stageLabel: STAGE_LABELS.terminal,
    range: STAGE_RANGES.terminal,
    defaultScore: 82,
    art: 'game',
    ally: 'quirky-date-artisan',
    rival: 'classic-stamp',
    tags: ['#유행무시', '#구수한낭만', '#네이버탭영혼'],
    headline: '최신 트렌드? 그런 건 모르고, 한 시절 심장을 뛰게 한 구수한 반골 취향.',
    findings: [
      '요즘 다들 하는 신작보다 Naver AI Tab이 혼자 집착하는 추억의 이름에 설렙니다.',
      '남들 눈치 안 보고 자기만의 고집으로 판을 끌고 가는 뚝심이 있습니다.',
      '단톡방에 후보 하나 던지면 갑자기 2000년대 감성 토론이 시작됩니다.',
      '중증 홍대병이지만 특유의 구수함 덕분에 싫어하는 사람이 거의 없는 유형입니다.',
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
    name: '엉뚱한 데이트 낭만장인',
    shortName: '엉뚱 낭만장인',
    stage: 'terminal',
    stageLabel: STAGE_LABELS.terminal,
    range: STAGE_RANGES.terminal,
    defaultScore: 85,
    art: 'outing',
    ally: 'nostalgia-rebel',
    rival: 'seongsu-syndrome',
    tags: ['#거길왜가', '#심야감성', '#브리핑영혼'],
    headline: '“거길 왜 가?”라는 반응이 나올수록 눈빛이 반짝이는 예측불가 로맨티스트.',
    findings: [
      '예쁜 카페 데이트 대신 기상천외한 체험관이나 찝찝한 심야 스릴러를 골라옵니다.',
      'Naver AI Briefing이 혼자 3주 연속 꽂힌 의외의 픽과 주파수가 정확히 맞습니다.',
      '평범한 데이트 코스는 10분 만에 잊혀지지만, 당신의 코스는 10년 뒤에도 안줏거립니다.',
      '상대가 취향을 타긴 하지만, 통하는 공범을 만나면 미친 듯이 재밌어지는 타입입니다.',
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
    name: '고인물 흑백 수도승',
    shortName: '흑백 수도승',
    stage: 'terminal',
    stageLabel: STAGE_LABELS.terminal,
    range: STAGE_RANGES.terminal,
    defaultScore: 89,
    art: 'movie',
    ally: 'non-10m-cinephile',
    rival: 'peace-treasurer',
    tags: ['#고전외길', '#혼자서도잘놈', '#진입장벽'],
    headline: '수십 년 전 흑백 명작과 특수 박물관에서 홀로 득도한 극한의 취향 수도승.',
    findings: [
      '멜로 영화를 고르라고 해도 뻔한 최신작 대신 묵직한 고전을 꺼내 옵니다.',
      '여행 가도 남들 다 가는 전망대 대신 주제가 뾰족한 소수 박물관부터 찍습니다.',
      '당신의 추천은 진입장벽이 높지만, 따라가 본 사람은 깊은 내공에 감탄합니다.',
      '다수결 모임에서는 혼자 남을 확률이 높으니 두 주 분할 약속 처방이 필수입니다.',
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
    name: '심해 1/24 유물 발굴단장',
    shortName: '1/24 발굴단장',
    stage: 'terminal',
    stageLabel: STAGE_LABELS.terminal,
    range: STAGE_RANGES.terminal,
    defaultScore: 95,
    art: 'trip',
    ally: 'quirky-date-artisan',
    rival: 'classic-stamp',
    tags: ['#1대24확률', '#인간레이더', '#심해디거'],
    headline: 'AI 24번 답변 중 딱 1번 스친 심해 유물만 골라 줍는 최중증 홍대병.',
    findings: [
      '당신의 레이더는 전체 추천의 55.5%가 잠든 1/24 심해 구역에만 맞춰져 있습니다.',
      '대세(6.8%)가 보이면 반사적으로 반대쪽 버튼을 누르는 고도의 면역 반응이 있습니다.',
      '검색창에 쳐도 후기가 3개밖에 없는 곳에서 가장 큰 도파민을 얻습니다.',
      '단톡방에 이런 사람이 한 명 있으면 모임이 매번 예상 못 한 대모험이 됩니다.',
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
    return `${s.by[0][0]} 혼자 ${s.by[0][1]}/${s.by[0][2]}`
  }
  if (s.n === 1 && s.by.length === 1) {
    return `심해 ${s.n}/${s.d} · ${s.by[0][0]}`
  }
  if (s.by.length === 1) {
    return `${s.by[0][0]} 단독 ${s.n}/${s.d}`
  }
  if (s.by.length >= 5) {
    return `AI ${s.by.length}곳 합의 ${s.n}/${s.d}`
  }
  return `${qLabel} · ${s.by.length}개 AI ${s.n}/${s.d}`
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
    verdict = 'AI가 드물게 추천한 답을 많이 골랐어요. 딱 한 번 나온 후보부터 볼까요?'
  } else if (avgScore >= 40) {
    verdict = 'AI가 자주 추천한 답과 드물게 추천한 답을 두루 골랐어요. 둘 중 어떤 쪽이 끌리는지 투표해 보세요.'
  } else {
    verdict = 'AI가 자주 추천한 답을 많이 골랐어요. 여러 AI가 함께 추천한 후보부터 볼까요?'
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
  const rep = crewReport(members, types)
  const title = `이탈률 ${rep.avgScore}% 단톡방 ${t.name}`
  return {
    topic: topicKey,
    size,
    title: title.slice(0, 30),
    firstPick: { q: chosen[0], id: null },
    qs: chosen,
  }
}
