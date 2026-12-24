import { icon } from './public/art.js'
import { escapeHtml as h, ext, source } from './public/ui.js'

// Keep the recorded week independent of the weekly live data refresh.
export const filmWeek = '2026-12-20'
const timestamp = (time) => new Date(Math.round(time * 1000)).toISOString().slice(11, 23)
const clock = (time) => timestamp(Math.floor(time)).slice(3, 8)

// A cue ends when the next one starts. The chapter controls, transcript and
// WebVTT track all use the same edit points, including fractional seconds.
function film({ file, title, desc, duration, vertical = false, scenes }) {
  const chapters = scenes.map(({ title, cues }) => ({ title, start: cues[0][0] }))
  const all = scenes.flatMap(({ cues }) => cues)
  const captions =
    'WEBVTT\n\n' +
    all.map(([start, line], i) =>
      `${timestamp(start)} --> ${timestamp(all[i + 1]?.[0] ?? duration)}\n${line}\n`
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
      ${evidence ? `<div class="source-links">출처: GenRank.com · ${filmWeek} 측정 주 ${evidence}</div>` : ''}
      <dl>${lines}</dl></section>`
  }).join('')
  return {
    file, title, desc, duration, chapters, captions, transcript,
    audio: '배경 음악 · 한국어 자막',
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
  title: '너도 이걸 골랐어?',
  desc: '영화도 여행지도 달랐던 두 친구. 마지막 게임에서 고른 한 장이 토요일 저녁 약속이 됩니다.',
  duration: 60,
  scenes: [
    {
      title: '두 친구가 고른 한 장',
      text: '별이와 하늘의 텔레파시 결과가 먼저 나와요. 두 사람 모두 마인크래프트를 골랐어요. 1/24는 저사양 노트북용 게임을 물은 AI 답변에서 나온 횟수예요.',
      links: laptop,
      cues: [
        [0, '(경쾌한 전자 음악) 너도 이걸 골랐어?'],
        [1.98, '저사양 노트북용 게임 추천 24회 중 한 번.'],
      ],
    },
    {
      title: '12번 골라 내 취향 찾기',
      text: '별이가 알바니아를 고르자 두 번째 질문이 바로 이어져요. 판독 결과는 CODE 20 심해 박물관장. 두 후보의 언급률 차이를 반영한 AI 추천 이탈률은 85%예요.',
      links: [
        ['q', 'travel-countries-best-general-4', '저렴한 물가'],
        ['e', '베트남', '베트남 24/24회'],
        ['e', '알바니아', '알바니아 4/24회'],
      ],
      cues: [
        [4, '연차 5일, 베트남과 알바니아 중 어디 갈래?'],
        [7.13, '여행부터 게임까지, 끌리는 쪽으로 12번.'],
        [10.6, '내 코드 판독 중.'],
        [11.71, '심해 박물관장! 12번 중 10번 덜 나온 답을 골랐어요.'],
        [14.72, '저렴한 여행지로 베트남은 24회, 알바니아는 4회.'],
      ],
    },
    {
      title: '게임을 고르고 친구 초대하기',
      text: '1분 안에 끝나는 카드 게임을 찾은 뒤 ‘친구와’ 탭으로 옮겨요. 별이는 소울메이트 텔레파시의 2인 방을 만들고, 하늘은 초대 링크를 열어 들어와요.',
      cues: [
        [17.75, '24개 중에서 ‘1분 컷’과 ‘카드·수집’을 같이 눌러요.'],
        [20.42, '이번엔 친구와 텔레파시.'],
        [22.4, '별이의 초대방에 하늘이 합류해요.'],
      ],
    },
    {
      title: '말없이 고르는 세 판',
      text: '두 화면에 같은 카드가 열두 장씩 떠요. 두 사람이 다 고를 때까지 상대가 누른 카드는 보이지 않아요. 영화와 여행지는 두 사람의 선택이 갈립니다.',
      cues: [
        [25.61, '같은 열두 장 중에서 말없이 한 장씩.'],
        [28.28, '(박자가 가벼워진다) 패밀리 어페어와 플리.'],
        [30.51, '포르투갈과 모리셔스. 여행지도 달라요.'],
        [32.86, '지금 켜고 싶은 게임은?'],
        [34.8, '별이가 먼저 골랐어요. 이제 하늘이 고를 차례.'],
      ],
    },
    {
      title: '1/24로 100점',
      text: '마지막 판은 두 사람 모두 마인크래프트. 이 게임은 촬영 주차에 저사양 노트북용 게임을 묻는 질문에서 Google AI Overviews가 한 번 언급했어요. 텔레파시에서 1/24 카드를 함께 맞히면 100점이에요.',
      links: laptop,
      cues: [
        [38.06, '(음악이 밝아진다) 마인크래프트로 통했다! 100점.'],
        [41.74, '그럼 우리 같이 할래? 이 카드로 주말 약속 잡기.'],
      ],
    },
    {
      title: '투표부터 일정 파일까지',
      text: '새 모임에 게임 이름과 조건이 이어져요. 하늘도 저사양 노트북을 고릅니다. 목록에서 여덟 번째인 마인크래프트를 ‘내가 제안한’ 버튼으로 열어 두 사람 모두 동의해요. 별이가 시간을 정하고 하늘이 달력에 넣을 파일을 받아요. 마지막 QR은 오락실 홈을 열어요.',
      cues: [
        [44.02, '게임 이름과 조건을 그대로 가져와 둘이 모임을 만들어요.'],
        [47.1, '목록에선 여덟 번째. 우리한텐 1위.'],
        [49.63, '같은 후보에 한 표씩 보태요.'],
        [51.7, '두 명 모두 동의했어요. 토요일에 같이 하자!'],
        [54.75, '12월 26일 저녁 7시. 친구도 일정 파일을 받아요.'],
        [57.18, 'THE ONE. 우리도 한 판?'],
      ],
    },
  ],
})

export const short = film({
  file: 'demo-short',
  title: '과학관으로 보스를 이겨?',
  desc: '무료 팩에서 뽑은 서울하수도과학관 카드. 도감에서 초성으로 찾아 1층 보스에게 첫 공격을 날립니다.',
  duration: 15,
  vertical: true,
  scenes: [
    {
      title: '무료 팩 열기',
      text: '일반 팩을 누르면 다섯 장이 뒤집혀요. 그중 UR 등급인 서울하수도과학관을 따라가요.',
      cues: [
        [0, '(통통 튀는 음악) 과학관으로 보스를 이겨?'],
        [2.45, '오늘의 한 장은 서울하수도과학관!'],
      ],
    },
    {
      title: '도감에서 찾은 1/24',
      text: '‘ㅅㅇㅎㅅㄷㄱㅎㄱ’를 입력해 카드를 찾아요. 비 오는 날 실내 명소를 묻는 질문에서 Naver AI Tab이 한 번 언급했어요.',
      links: [
        ['q', 'travel-attractions-best-general-2', '비 와도 좋은 실내'],
        ['e', '서울하수도과학관', '서울하수도과학관'],
      ],
      cues: [
        [4.68, '내 도감에서 초성으로 찾고,'],
        [6.52, '비 오는 날 실내 명소 추천 24회 중 딱 1회.'],
      ],
    },
    {
      title: '출전 덱 첫 장',
      text: '‘이 카드로 배틀’을 누르면 같은 카드가 출전 덱 첫 자리에 들어가요. 공격력 24, 체력 10인 이 카드를 눌러요.',
      cues: [
        [8.75, '뽑은 카드로 배틀에 출전!'],
        [10.16, '상대는 영화 〈밀양〉.'],
      ],
    },
    {
      title: '첫 대결의 결과',
      text: '과학관의 체력은 2, 상대는 0. 1층 첫 대결을 한 턴 만에 이겼어요. 한 층을 통과하려면 두 번 이겨야 해요.',
      cues: [
        [11.92, '남은 체력 2 대 0. 1턴 승리!'],
        [13.82, '한 팩 열어볼래?'],
      ],
    },
  ],
})

export const weekend = film({
  file: 'demo-night',
  title: '셋이서 뭐 볼까?',
  desc: '가족과 볼 영화, 한국 명작, 해외에서도 인정받은 영화. 셋이 고른 조건을 두 토요일에 나눠 담고 상영 순서를 정합니다.',
  duration: 36,
  scenes: [
    {
      title: '세 질문에 겹친 영화 0편',
      text: '기생충은 한국 명작과 해외 인정 질문에서 48번 중 47번 언급됐어요. 가족과 볼 한국 영화를 물은 답변에는 없었어요. 세 질문을 두 개씩 짝지으면 각각 4편, 2편, 9편이 겹쳐요.',
      links: [
        ['q', 'film-korean-best-general-6', '가족과 볼 영화 0회'],
        ['q', 'korean-films-all-time-ko', '한국 명작 23/24회'],
        ['q', 'korean-movies-internationally-acclaimed-ko', '해외 인정 24/24회'],
        ['e', '기생충', '기생충'],
      ],
      cues: [
        [0, '(가벼운 피아노와 베이스) 셋이서 뭐 볼까?'],
        [3.14, '기생충은 두 질문에서 47회, 가족 영화로는 0회.'],
        [6.48, '세 질문에 모두 나온 영화는 0편이에요.'],
      ],
    },
    {
      title: '두 번에 나누면 62쌍',
      text: '두 편 모두 한국 명작으로 정하면 36쌍이 남아요. ‘순서 바꾸기’로 첫 주엔 가족 영화 질문에도 나온 극한직업, 다음 주엔 해외 인정 질문에도 나온 기생충을 배치합니다.',
      links: [
        ['e', '극한직업', '극한직업'],
        ['e', '기생충', '기생충'],
      ],
      cues: [
        [8.68, '두 주에 나눠 보면 62쌍.'],
        [10.62, '두 번 다 한국 명작은 꼭 보자.'],
        [13.41, '극한직업 먼저, 다음엔 기생충.'],
      ],
    },
    {
      title: '2 대 1이어도 아직 미정',
      text: '한 사람은 기생충을 먼저 골랐어요. 나머지 두 사람이 고른 순서를 눌러 상영표를 확인하고 동의합니다.',
      cues: [
        [16.6, '같은 두 편, 다른 순서.'],
        [17.65, '2 대 1. 아직 미정이에요.'],
        [19.94, '먼저 웃고 나중에 떨자. 순서를 바꿨어요.'],
      ],
    },
    {
      title: '세 명의 동의와 두 일정',
      text: '첫 약속은 2026년 12월 26일, 다음 약속은 2027년 1월 2일. 둘 다 한국 시간 저녁 8시로 정하고 두 일정이 담긴 달력 파일을 받습니다.',
      cues: [
        [22.87, '세 사람 모두 이 순서에 동의했어요.'],
        [25.09, '토요일 저녁 8시, 일주일 간격으로.'],
        [27.48, '두 일정을 파일 하나로 받아요.'],
      ],
    },
    {
      title: '첫 영화에 체크하기',
      text: '내 모임에 저장한 극한직업에 ‘봤어요’를 누르니 기생충이 다음 약속으로 표시돼요. 마지막 QR은 주말 상영표를 열어요.',
      cues: [
        [29.73, '첫 영화를 봤다고 표시하면 이제 남은 건 기생충.'],
        [33.18, 'THE ONE. 다음 토요일도 같이.'],
      ],
    },
  ],
})
