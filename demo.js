import { icon } from './public/art.js'
import { escapeHtml as h } from './public/ui.js'

const voices = ['주황', '노랑', '파랑', '내레이션']

// 영상 자막과 공개 대본은 같은 대사와 재생 시점을 사용한다.
const mainScenes = [
  {
    title: '우리 셋인데',
    text: '두 명만 할 수 있는 게임을 제안하자 파랑이 고개를 숙여요.',
    lines: [
      [0, 2.03, 0, '야, 오늘 잇 테이크 투 어때?', '경쾌한 음악'],
      [2.04, 4.48, 1, '근데 그거, 2인용이잖아?'],
      [4.5, 7.4, 2, '그럼… 나 빠질게.', '음악이 멈춘다'],
      [7.46, 9, 0, '빠지긴 뭘 빠져.'],
      [9, 10.76, 0, '게임을 바꾸면 되지!', '음악이 다시 흐른다'],
    ],
  },
  {
    title: '한 가지씩 고르기',
    text: '주황이 PC 게임을 주제로 3인 모임을 만들고 초대 링크를 복사해요. 다른 두 친구도 각자의 화면에서 조건을 고릅니다.',
    lines: [
      [10.82, 12.97, 3, '이견일치에서 모임을 만들고,'],
      [13, 14.85, 3, '친구들에게 링크를 보내요.'],
      [14.99, 17.12, 3, '각자 원하는 건, 딱 하나씩.'],
      [17.18, 19.17, 0, '난 우리 셋이 같이 할 수 있는 거!'],
      [19.22, 21.5, 1, '내 노트북에서도 돌아가는 거!'],
      [21.6, 23.94, 2, '나처럼 처음 해도, 쉬운 거?'],
    ],
  },
  {
    title: '세 질문이 만나는 곳',
    text: '친구와 함께, 저사양 노트북, 처음 하는 사람도. 스타듀 밸리는 각 질문의 답변 24개 중 15개, 22개, 22개에서 언급됐어요. 처음 제안한 잇 테이크 투는 최대 두 명이라 후보에서 빠졌어요.',
    lines: [
      [24, 26.23, 3, '이견일치는 GenRank.com이 모은'],
      [26.23, 28.41, 3, '최근 4주간의 AI 답변에서,'],
      [28.42, 31, 3, '세 질문에 모두 나온 게임을 찾아요.'],
      [31.1, 34.22, 3, '그중에서 셋이 같이 할 수 있는 게임은…'],
      [34.26, 35.24, 3, '네 개!'],
    ],
  },
  {
    title: '다 같이 결정하기',
    text: '세 친구가 각자 ‘여기에 동의’를 누르자 스타듀 밸리로 결정돼요. ‘일정에 넣기’에서 저녁 8시 약속을 파일로 내려받아요.',
    lines: [
      [35.31, 36.88, 0, '스타듀 밸리, 어때?'],
      [36.9, 37.72, 1, '좋아!'],
      [37.74, 38.57, 2, '나도!'],
      [38.63, 40.18, 3, '세 명 모두 동의하면,'],
      [40.2, 41.75, 3, '오늘 할 게임 결정!'],
      [41.79, 43.3, 0, '그럼 여덟 시에 보자!'],
      [43.38, 45.39, 2, '나 벌써 들어왔는데?', '웃으며'],
    ],
  },
  {
    title: '의견은 달라도, 결정은 같이',
    text: '게임패드와 팝콘, 텐트에 이어 세 실뭉치와 이견일치 주소가 나타나요.',
    lines: [
      [45.45, 48.54, 3, '게임도, 영화도, 주말 나들이도.'],
      [48.72, 51.72, 3, '의견은 달라도, 결정은 같이.'],
      [52.32, 54.15, 3, '이견일치.'],
    ],
  },
]

const shortScenes = [
  {
    title: '게임을 바꾸면 되지',
    text: '친구는 셋인데 게임은 둘만 할 수 있어요. 파랑이 빠지겠다고 하자 주황이 게임을 바꾸자고 합니다.',
    lines: [
      [0, 2.44, 1, '근데 그거, 2인용이잖아?', '경쾌한 음악'],
      [2.48, 5.4, 2, '그럼… 나 빠질게.', '음악이 멈춘다'],
      [5.48, 6.97, 0, '빠지긴 뭘 빠져.'],
      [6.99, 8.73, 0, '게임을 바꾸면 되지!', '음악이 다시 흐른다'],
    ],
  },
  {
    title: '세 가지 이유',
    text: '친구와 함께, 저사양 노트북, 처음 하는 사람도. 세 질문에 모두 스타듀 밸리가 등장해요.',
    lines: [
      [8.77, 10.87, 3, '각자 원하는 건, 딱 하나씩.'],
      [10.9, 13.32, 3, '세 질문에 모두 나온 게임을 찾아요.'],
    ],
  },
  {
    title: '셋이서 함께',
    text: '세 친구가 동의해 스타듀 밸리로 결정됩니다.',
    lines: [
      [13.36, 14.9, 0, '스타듀 밸리, 어때?'],
      [14.94, 15.79, 1, '좋아!'],
      [15.8, 16.58, 2, '나도!'],
    ],
  },
  {
    title: '의견은 달라도, 결정은 같이',
    text: '실을 모아 매듭을 짓는 세 친구와 이견일치 주소가 나타나요.',
    lines: [
      [16.67, 19.02, 3, '의견은 달라도, 결정은 같이.'],
      [19.06, 20.62, 3, '이견일치.'],
    ],
  },
]

const timestamp = (time) => new Date(Math.round(time * 1000)).toISOString().slice(11, 23)
function film(file, duration, width, height, scenes) {
  const captions =
    'WEBVTT\n\n' +
    scenes
      .flatMap(({ lines }) => lines)
      .map(
        ([start, end, voice, text, sound]) =>
          `${timestamp(start)} --> ${timestamp(end)}\n${sound ? '(' + sound + ') ' : ''}${voice === 3 ? '' : '[' + voices[voice] + '] '}${text}\n`
      )
      .join('\n')

  const transcript = scenes
    .map(({ title, text, lines }) => {
      const start = lines[0][0]
      const time = timestamp(Math.round(start)).slice(3, 8)
      const dialogue = lines
        .map(
          ([, , voice, line, sound]) =>
            `<div><dt>${voice < 3 ? '<i class="dot f' + voice + '"></i>' : ''}${voices[voice]}</dt><dd>${sound ? '<small>(' + h(sound) + ')</small> ' : ''}${h(line)}</dd></div>`
        )
        .join('')
      return `<section><h2><button data-action="play-scene" data-start="${start}" type="button" aria-label="${time} ${h(title)} 장면부터 재생">${icon('play', 18)} ${time} · ${h(title)}</button></h2>
    <p>${h(text)}</p><dl>${dialogue}</dl></section>`
    })
    .join('')
  return { file, duration, width, height, captions, transcript }
}

export const feature = film('demo', 56, 1920, 1080, mainScenes)
export const short = film('demo-short', 22, 1080, 1920, shortScenes)
