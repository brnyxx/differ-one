import { icon } from './public/art.js'
import { escapeHtml as h, ext, source } from './public/ui.js'

// Keep the recorded week independent of the weekly live data refresh.
export const filmWeek = '2026-12-20'
const timestamp = (time) => new Date(Math.round(time * 1000)).toISOString().slice(11, 23)
const clock = (time) => timestamp(Math.floor(time)).slice(3, 8)

// A cue ends when the next one starts. The chapter controls, transcript and
// WebVTT track all use the same edit points, including fractional seconds.
function film({ file, title, desc, duration, vertical = false, scenes }) {
  const proof = scenes.find((scene) => scene.finding)
  const questions = proof.links.filter(([type]) => type === 'q').map(([, slug, label]) => ({ slug, label }))
  const chapters = scenes.map(({ title, cues }) => ({ title, start: cues[0][0] }))
  const all = scenes.flatMap(({ cues }) => cues)
  // The top margin stays clear of the cards, AI logos and native playback controls.
  const captions =
    'WEBVTT\n\n' +
    all.map(([start, line], i) =>
      `${timestamp(start)} --> ${timestamp(all[i + 1]?.[0] ?? duration)} line:2%\n${line}\n`
    ).join('\n')
  const transcript = scenes.map(({ title, text, cues, links }, index) => {
    const { start } = chapters[index]
    const evidence = links?.map(([type, slug, label]) =>
      `<a href="${source(type, slug)}" ${ext}>${h(label)} ${icon('open', 12)}</a>`
    ).join('')
    const lines = cues.map(([at, line]) =>
      `<div><dt>${clock(at)}</dt><dd>${h(line)}</dd></div>`
    ).join('')
    return `<section><h2><button data-action="play-scene" data-start="${start}" type="button" aria-controls="demo-video" aria-label="${clock(start)} ${h(title)} 장면부터 재생">
      ${icon('play', 18)} ${clock(start)} · ${h(title)}</button></h2>
      <p>${h(text)}</p>
      ${evidence ? `<div class="source-links">출처: GenRank.com · ${filmWeek} 기준 ${evidence}</div>` : ''}
      <dl>${lines}</dl></section>`
  }).join('')
  return {
    file, title, desc, duration, chapters, captions, transcript,
    finding: proof.finding, questions,
    entity: proof.links.find(([kind]) => kind === 'e')?.[1],
    audio: '한국어 음성·자막',
    width: vertical ? 1080 : 1920,
    height: vertical ? 1920 : 1080,
  }
}

const laptop = [
  ['q', 'gaming-pc-best-general-5', '저사양 노트북용 게임'],
  ['e', '마인크래프트', '마인크래프트'],
]

export const feature = film({
  file: 'demo',
  title: '우리 언제 한번 놀자',
  desc: '“이번 토요일에 뭐 할까?” 두 친구가 GenRank API로 만든 카드 게임을 시작해요. 열두 장 중에 마음에 드는 한 장을 몰래 고르는 거예요. 둘의 선택이 같을까요?',
  duration: 60,
  scenes: [
    {
      title: '말만 벌써 석 달째',
      text: '놀자고 말만 하다 달력이 석 장이나 넘어갔어요. 이번엔 별이가 날짜부터 콕 집어요. “이번 주 토요일!”',
      cues: [
        [0, '[별이] 야, 우리 언제 한번 놀자!'],
        [2.322, '[하늘] 그 말만 벌써 석 달째야.'],
        [4.512, '[별이] 그럼 이번 주 토요일!'],
        [5.956, '[하늘] 좋지! 뭐 할까?'],
      ],
    },
    {
      title: '게임에 친구 초대하기',
      text: '별이가 ‘친구와 같은 카드 고르기’에서 2인용 방을 만들어요. 하늘이 초대 링크를 열자 영화, 여행지, 게임 카드가 차례로 나타나요.',
      cues: [
        [7.351, '[별이] 음… 일단 이거 눌러 봐.'],
        [9.817, '[해설] AI가 4주 동안 추천한'],
        [11.893, '(카드 넘기는 소리) 영화, 여행지, 게임.'],
      ],
    },
    {
      title: 'GenRank API로 카드 만들기',
      text: 'GenRank.com은 매주 AI 6곳에 같은 질문을 해요. 4주면 질문 하나에 답변이 24개 쌓여요. 더 원은 GenRank API로 어떤 영화, 여행지, 게임이 몇 번씩 추천됐는지 확인해요. 추천 목록으로 카드를 만들고, 추천 횟수로 점수를 정해요.',
      cues: [
        [13.714, '[해설] GenRank API로 모아 카드로 만들었어요.'],
      ],
    },
    {
      title: '같은 카드 한 장 고르기',
      text: '둘 다 고를 때까지 서로의 선택은 비밀이에요. 별이는 〈패밀리 어페어〉, 하늘은 〈플리〉를 골랐어요. 여행지도 포르투갈과 모리셔스로 엇갈려 두 판 연속 0점이에요.',
      links: [
        ['q', 'film-hollywood-best-general-3', '할리우드 로맨틱 코미디'],
        ['e', '패밀리-어페어', '패밀리 어페어'],
        ['q', 'film-animated-best-general', '어른도 감동할 애니메이션'],
        ['e', '플리', '플리'],
        ['q', 'travel-countries-best-general-5', '겨울에도 따뜻한 여행지'],
        ['e', '포르투갈', '포르투갈'],
        ['q', 'travel-countries-best-general-6', '신혼여행지'],
        ['e', '모리셔스', '모리셔스'],
      ],
      cues: [
        [16.808, '[별이] 열두 장 중에 한 장만 골라.'],
        [18.756, '우리 둘이 같은 걸 고르면 점수 따는 거야.'],
        [21.289, '[하늘] 아, 영화는 이거지!'],
        [23.225, '(오답음) [별이] 뭐야, 너 이거 좋아했잖아!'],
        [25.486, '[하늘] 그게 언제 적인데!'],
        [27.628, '(오답음) [별이] 여행지도 꽝?'],
        [28.958, '[하늘] 야, 우리 진짜 안 맞는다.'],
      ],
    },
    {
      title: '이번엔 통할까?',
      text: '마지막 질문은 지금 같이 하고 싶은 게임이에요. 별이가 먼저 고르고 하늘을 기다려요. 둘이 카드를 공개하기 직전, 음악이 잠깐 멈춰요.',
      cues: [
        [31.665, '[별이] 자, 마지막!'],
        [32.528, '지금 제일 하고 싶은 게임은?'],
        [34.936, '(두근두근) [별이] 난 골랐어.'],
        [36.079, '[하늘] 잠깐만…'],
        [37.124, '됐다!'],
      ],
    },
    {
      title: '둘이 고른 한 장',
      text: '두 친구가 동시에 외쳐요. “마인크래프트!” 저사양 노트북으로 할 만한 게임을 물었을 때 구글 AI 개요만 딱 한 번 추천한 게임이에요. 두 친구는 한 판에서 받을 수 있는 최고점, 100점을 얻어요.',
      finding: ['같은 카드를 고르면 몇 점일까요?', '서로 다른 카드를 고르면 0점이에요. 같은 카드를 골랐다면, AI가 드물게 추천한 카드일수록 점수가 높아요. 답변 24개에 모두 나왔다면 5점, 딱 한 번 나왔다면 100점이에요.'],
      links: laptop,
      cues: [
        [38.111, '(팡!) [함께] 마인크래프트!'],
        [39.418, '[별이] 어? 너도?'],
        [40.427, '[해설] AI가 딱 한 번 추천한 카드.'],
        [42.822, '둘 다 골랐으니, 백 점!'],
      ],
    },
    {
      title: '둘이 짓다 만 집',
      text: '결과 화면에서 ‘이 카드로 주말 약속 잡기’를 눌러요. 하늘은 둘이 게임에서 짓던 집을 떠올려요. 지붕만 올리면 완성인데 누가 맡기로 했더라?',
      cues: [
        [44.711, '[하늘] 야, 우리 짓다 만 집 기억나?'],
        [46.558, '[별이] 야, 지붕은 네가 올린다며!'],
      ],
    },
    {
      title: '토요일 저녁 7시에 만나!',
      text: '12월 26일 토요일 저녁 7시, 둘이 집을 마저 짓기로 해요. 하늘이 달력에 추가할 일정 파일을 받자 집에 빨간 지붕이 올라가요. 마지막 QR 코드를 찍으면 친구를 초대할 수 있는 게임 화면이 열려요.',
      cues: [
        [49.068, '[하늘] 그럼 토요일에 마저 짓자.'],
        [50.715, '[별이] 좋아. 저녁 일곱 시 어때?'],
        [52.849, '[하늘] 오케이. 나 달력에 넣었다.'],
        [54.755, '(지붕이 착 붙고 알림음이 울린다)'],
        [56.618, '[해설] 이번 토요일, 누구랑 놀래요?'],
        [58.889, '더 원.'],
      ],
    },
  ],
})

export const short = film({
  file: 'demo-short',
  title: '과학관으로 어떻게 이겨?',
  desc: '서울하수도과학관이 영화 〈밀양〉을 한 방에 이긴다고요? GenRank API로 AI의 추천 횟수를 확인해 보세요. 적게 추천받은 카드일수록 공격력이 세요.',
  duration: 15,
  vertical: true,
  scenes: [
    {
      title: '무료 팩 열기',
      text: '일반 팩을 뜯자 카드 다섯 장이 펼쳐져요. 그중 하늘의 눈에 띈 건 최고 등급인 UR 카드, 서울하수도과학관이에요.',
      cues: [
        [0, '[별이] 무슨 카드 나왔어?'],
        [1.456, '(촤르륵) [하늘] 나? 서울하수도과학관!'],
        [3.447, '[별이] 뭐? 과학관으로 어떻게 이겨?'],
      ],
    },
    {
      title: 'AI가 한 번 추천한 카드',
      finding: ['과학관 카드의 공격력이 왜 24일까요?', '비 오는 날 실내에서 놀 곳을 물었어요. AI 답변 24개 중 서울하수도과학관이 나온 건 딱 한 번. 기본 공격력 25에서 추천 횟수 1을 빼면 24가 돼요.'],
      text: '추천 기록을 열어 보니 네이버 AI탭만 딱 한 번 서울하수도과학관을 추천했어요. 하늘이 ‘이 카드로 대결’을 눌러요.',
      links: [
        ['q', 'travel-attractions-best-general-2', '비 와도 좋은 실내'],
        ['e', '서울하수도과학관', '서울하수도과학관'],
      ],
      cues: [
        [6.033, '[하늘] AI가 딱 한 번 추천했거든.'],
      ],
    },
    {
      title: '과학관 대 밀양',
      text: '공격력 24, 체력 10인 과학관 카드를 내요. 상대는 체력이 10인 영화 〈밀양〉 카드예요.',
      links: [
        ['q', 'korean-movies-internationally-acclaimed-ko', '해외에서 인정받은 한국 영화'],
        ['e', '밀양', '밀양'],
      ],
      cues: [
        [8.397, '[하늘] 드물수록 세지!'],
      ],
    },
    {
      title: '한 턴 만에 승리',
      text: '과학관은 체력이 2 남고 밀양은 0이 됐어요. 첫 대결을 이긴 두 친구가 손을 흔들어요. 일반 팩은 하루에 세 팩까지 무료예요.',
      cues: [
        [10.66, '(쾅!) [별이] 와, 진짜 이겼어!'],
        [12.712, '[해설] 더 원에서 무료로 뽑아 봐요!'],
      ],
    },
  ],
})

export const weekend = film({
  file: 'demo-night',
  title: '한 편만 골라야 해?',
  desc: '“난 가족 다 같이 볼 만한 거!” “난 한국 명작!” “엄마는 해외에서도 유명한 걸로!” 세 사람 마음에 쏙 드는 영화가 있을까요? GenRank API로 세 가지 추천 목록을 비교해 봤어요.',
  duration: 36,
  scenes: [
    {
      title: '세 식구, 세 가지 취향',
      text: '영화관에 별이, 하늘, 엄마가 차례로 앉아요. 함께 볼 영화를 고르려는데, 셋이 원하는 게 조금씩 달라요.',
      cues: [
        [0, '[별이] 우리 이번 주말에 무슨 영화 볼까?'],
        [2.326, '난 가족 다 같이 볼 만한 거!'],
        [4.208, '[하늘] 난 한국 명작!'],
        [5.395, '[엄마] 엄마는 해외에서도 유명한 걸로!'],
        [8.004, '[하늘] 그걸 한 편에 다?'],
      ],
    },
    {
      title: 'GenRank API로 영화 비교하기',
      finding: ['두 편씩 고르면 왜 62가지일까요?', '두 조건에 맞는 영화만 추렸어요. 가족과 볼 한국 명작 4편, 해외에서 인정받은 가족 영화 2편, 해외에서 인정받은 한국 명작 9편이에요. 〈극한직업〉과 〈기생충〉처럼 서로 다른 두 묶음에서 한 편씩 고르면 세 조건을 모두 채워요. 순서를 빼고 세면 4×2 + 4×9 + 2×9 = 62쌍이에요.'],
      text: 'AI 6곳이 4주 동안 추천한 영화를 조건별로 비교해요. 〈기생충〉은 한국 명작을 묻는 답변 24개 중 23개, 해외에서 인정받은 한국 영화를 묻는 답변 24개 모두에 나왔어요. 가족과 볼 영화를 물었을 때는 한 번도 나오지 않았어요.',
      links: [
        ['q', 'film-korean-best-general-6', '가족과 볼 영화'],
        ['q', 'korean-films-all-time-ko', '역대 한국 명작'],
        ['q', 'korean-movies-internationally-acclaimed-ko', '해외에서 인정받은 한국 영화'],
        ['e', '기생충', '기생충'],
      ],
      cues: [
        [9.247, '[해설] GenRank API로'],
        [10.523, 'AI가 추천한 영화를 비교해 봤어요.'],
        [13.275, '그런데, 세 목록에 모두 나온 영화는…'],
        [16.414, '(오답음) 한 편도 없었죠.'],
      ],
    },
    {
      title: '두 주에 나눠 보면?',
      text: '두 편을 묶으면 세 사람의 취향을 다 담을 수 있어요. 62가지 조합 중 두 편 다 한국 명작인 경우는 36가지예요. 세 식구는 그중 〈극한직업〉과 〈기생충〉을 골라요.',
      links: [
        ['e', '극한직업', '극한직업'],
        ['e', '기생충', '기생충'],
      ],
      cues: [
        [17.838, '[하늘] 그럼 두 편 보면 되지!'],
        [19.474, '[별이] 와, 이렇게 고르면 예순두 가지나 돼!'],
      ],
    },
    {
      title: '뭐부터 볼까?',
      text: '두 명은 〈극한직업〉, 한 명은 〈기생충〉을 먼저 보고 싶어 해요. 이번 주에는 웃고 싶다는 별이의 말에 다들 〈극한직업〉부터 보기로 해요.',
      cues: [
        [22.346, '[하늘] 기생충부터 볼까?'],
        [23.441, '[별이] 난 이번 주엔 좀 웃고 싶은데!'],
        [25.824, '[엄마] 그래, 극한직업 먼저 보고,'],
        [28.061, '다음 주엔 기생충!'],
      ],
    },
    {
      title: '두 약속 한 번에 저장하기',
      text: '2026년 12월 26일에는 〈극한직업〉, 2027년 1월 2일에는 〈기생충〉. 둘 다 토요일 저녁 8시예요. 두 약속이 담긴 일정 파일을 한 번에 받아요. 마지막 QR 코드를 찍으면 두 주 상영표를 만들 수 있어요.',
      cues: [
        [29.747, '[하늘] 토요일 저녁 여덟 시?'],
        [30.953, '[별이] 응, 두 번 다 달력에 넣었어.'],
        [33.361, '[해설] 우리 집 상영표, 더 원에서 짜 보세요.'],
      ],
    },
  ],
})
