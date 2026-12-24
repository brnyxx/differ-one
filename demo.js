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
    finding: proof.finding, questions,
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
  title: '너도 이걸 골랐어?',
  desc: '영화도 여행지도 엇갈린 두 친구. GenRank API로 모은 AI 추천을 카드로 만들었어요. 둘은 말없이 같은 카드를 골라 토요일 약속을 잡을 수 있을까요?',
  duration: 60,
  scenes: [
    {
      title: '우리가 고른 한 장',
      text: '카드 두 장이 뒷면으로 놓여요. 별이와 하늘이 동시에 고른 건 AI 답변 24개 중 한 번만 나온 게임이에요. 어떤 게임인지 맞혀 보세요.',
      cues: [
        [0, '(카드 두 장이 착착) [별이] 어? 너도 이걸 골랐어?'],
        [1.951, 'AI는 딱 한 번 골랐는데!'],
      ],
    },
    {
      title: '여행지 두 곳 중 고르기',
      text: '연차 닷새를 어디서 보낼지 묻자 별이는 알바니아를 골라요. 첫 화면에서 어느 쪽을 눌러도 베트남과 알바니아를 AI가 각각 몇 번 추천했는지 볼 수 있어요.',
      cues: [
        [4.074, '연차 닷새, 어디 갈래?'],
        [6.044, '난 알바니아!'],
      ],
    },
    {
      title: 'GenRank API로 추천 횟수 세기',
      text: 'GenRank.com은 AI 6곳에 매주 같은 질문을 해요. THE ONE은 GenRank API에서 최근 4주간의 추천 횟수를 받아 내 선택과 비교해요. 물가가 싼 여행지를 묻자 베트남은 24번, 알바니아는 클로드의 답변에만 4번 나왔어요. 별이는 12번 중 10번을 AI가 덜 추천한 쪽으로 골랐어요. 두 보기의 추천 비율이 얼마나 차이 났는지까지 반영하면 AI와 다르게 고른 정도는 85%예요.',
      links: [
        ['q', 'travel-countries-best-general-4', '저렴한 물가'],
        ['e', '베트남', '베트남 24/24회'],
        ['e', '알바니아', '알바니아 4/24회'],
      ],
      cues: [
        [7.094, '[해설] GenRank.com API로'],
        [8.772, '네 주치 답변을 맞춰 봤어요.'],
        [10.688, '[별이] 내 취향은…'],
        [11.969, '(반짝이는 소리) 심해 박물관장?'],
        [13.67, '베트남은 스물네 번이나 나왔는데,'],
        [15.833, '내가 고른 알바니아는'],
        [17.24, '딱 네 번!'],
      ],
    },
    {
      title: '친구에게 초대장 보내기',
      text: '별이가 ‘1분 이내’와 ‘카드’를 눌러 게임을 둘러보다 ‘친구 게임’ 탭으로 옮겨요. ‘친구와 같은 카드 고르기’에서 2인 방을 만들고 초대 링크를 보내자 하늘이 들어와요.',
      cues: [
        [17.92, '이런 추천 기록으로 만든 게임이 스물네 개나 돼.'],
        [21.245, '하늘아, 우리 이거 해 보자!'],
        [23.143, '[하늘] 좋아! 우리 얼마나 통하나 볼까?'],
      ],
    },
    {
      title: '말없이 한 장씩, 세 판',
      text: '둘이 같은 열두 장을 보고 하나씩 눌러요. 다 고르기 전까지 서로의 선택은 비밀이에요. 영화는 패밀리 어페어와 플리, 여행지는 포르투갈과 모리셔스로 엇갈려요. 마지막 질문이 뜨자 음악이 잦아들고 심장 소리가 들려요.',
      cues: [
        [25.674, '[별이] 열두 장 중에 하나. 말하면 안 돼!'],
        [28.329, '(오답음) 영화는… 꽝.'],
        [30.529, '(낮은 오답음) [하늘] 어? 여행지도 다르네.'],
        [32.787, '[별이] 그럼 지금 제일 하고 싶은 게임은?'],
        [35.295, '(두근두근) [하늘] 아, 잠깐만… 골랐다!'],
      ],
    },
    {
      title: '마지막 한 장 공개',
      text: '둘 다 마인크래프트를 골랐어요. ‘저사양 노트북에서도 돌아가는 게임’을 물었을 때 GenRank API에 기록된 답변 24개 중 Google AI Overviews의 답변 한 개에만 등장했어요. 같은 카드를 골랐을 때 AI 추천이 드물수록 점수가 높아요. 이번 한 판은 최고점인 100점이에요.',
      finding: ['한 번밖에 안 나왔는데 왜 100점일까요?', '같은 카드를 골랐을 때 AI가 드물게 추천한 게임일수록 점수가 높아요. 저사양 노트북용 게임을 물었을 때 답변 24개 중 한 번만 나온 게임을 둘 다 고르면 최고점인 100점이에요.'],
      links: laptop,
      cues: [
        [38.06, '(팡! 음악이 커진다) 마인크래프트!'],
        [39.414, '[별이] 와, 나도! 우리 백 점이야!'],
        [41.834, '[하늘] 그럼 우리 토요일에 같이 할래?'],
      ],
    },
    {
      title: '둘이서 토요일을 정하는 법',
      text: '결과에서 약속을 제안하자 게임과 노트북 조건이 모임에 그대로 이어져요. 여덟 번째 후보를 ‘내가 제안한’으로 찾아 둘 다 동의해요. 별이가 12월 26일 저녁 7시로 정하고 하늘이 달력에 넣을 파일을 받아요. 마지막 QR은 오락실 홈을 열어요.',
      cues: [
        [44.08, '[별이] 어? 여기서 바로 약속도 잡을 수 있네?'],
        [47.018, '목록에선 여덟 번짼데, 우리한텐?'],
        [50.028, '[하늘] 당연히 일등이지!'],
        [51.966, '[별이] 그럼 토요일 저녁 일곱 시 어때?'],
        [54.757, '(딸깍) [하늘] 좋아. 달력에 넣어 둘게.'],
        [57.337, '[별이] 취향이 통하는 한 판, 더 원.'],
      ],
    },
  ],
})

export const short = film({
  file: 'demo-short',
  title: '과학관이 공격을 해?',
  desc: '서울하수도과학관이 영화 〈밀양〉과 맞붙었어요. GenRank API에서 확인한 추천 횟수가 단 1회라면, 과학관 카드의 공격력은 얼마일까요?',
  duration: 15,
  vertical: true,
  scenes: [
    {
      title: '무료 팩에서 나온 과학관',
      text: '일반 팩을 열자 카드 다섯 장이 펼쳐져요. 그중 최고 등급 UR 카드인 서울하수도과학관이 빛나요.',
      cues: [
        [0, '(팩을 뜯는 소리) 잠깐, 과학관이 공격을 한다고?'],
        [2.525, '(반짝이는 소리) 서울하수도과학관!'],
      ],
    },
    {
      title: '추천 1회의 힘',
      finding: ['공격력 24는 어떻게 나왔을까요?', '비 오는 날 갈 실내 명소를 묻는 답변 24개에서 서울하수도과학관은 한 번 나왔어요. 공격력은 25에서 추천 횟수 1을 뺀 24예요.'],
      text: '도감에 ‘ㅅㅇㅎㅅㄷㄱㅎㄱ’를 입력해 카드를 찾아요. 비가 와도 가기 좋은 실내 명소를 물었을 때, 답변 24개 중 Naver AI Tab의 한 답변에만 나왔어요.',
      links: [
        ['q', 'travel-attractions-best-general-2', '비 와도 좋은 실내'],
        ['e', '서울하수도과학관', '서울하수도과학관'],
      ],
      cues: [
        [4.559, 'AI가 스물네 번 중에 딱 한 번 추천했대.'],
      ],
    },
    {
      title: '과학관 대 밀양',
      text: '‘이 카드로 대결’을 누르자 과학관이 출전할 다섯 장 중 첫 자리에 들어가요. 공격력은 25에서 AI가 추천한 횟수를 뺀 값이에요. 한 번 나왔으니 공격력은 24예요. 체력 10으로 영화 〈밀양〉과 맞붙어요.',
      cues: [
        [8.317, '드물수록 세다더니,'],
        [10.189, '영화 밀양을 상대로…'],
      ],
    },
    {
      title: '한 턴 만에 첫 승',
      text: '과학관은 체력이 2 남고 상대는 0이 됐어요. 1층 첫 대결에서 이겼어요. 한 번 더 이기면 다음 층으로 올라가요.',
      cues: [
        [11.866, '(쾅!) 한 턴 만에 이겼다!'],
        [13.767, '넌 뭐 뽑았어?'],
      ],
    },
  ],
})

export const weekend = film({
  file: 'demo-night',
  title: '셋이서 뭐 볼까?',
  desc: '가족 영화, 한국 명작, 해외에서 인정받은 영화. GenRank API로 세 질문의 답변을 비교했더니 모두 겹치는 영화는 0편이에요. 토요일이 두 번이라면 어떨까요?',
  duration: 36,
  scenes: [
    {
      title: '세 조건을 만족한 영화는?',
      finding: ['두 편씩 고르면 왜 62쌍일까요?', '〈극한직업〉처럼 가족과 볼 한국 명작은 4편, 해외에서 인정받은 가족 영화는 2편, 〈기생충〉처럼 해외에서 인정받은 한국 명작은 9편이에요. 서로 다른 두 묶음에서 한 편씩 고르면 세 조건을 모두 채워요. 순서를 빼고 세면 4×2 + 4×9 + 2×9 = 62쌍이에요.'],
      text: '세 질문에 모두 등장한 영화는 한 편도 없어요. 〈기생충〉은 한국 명작을 묻는 답변 24개 중 23개, 해외에서 인정받은 한국 영화를 묻는 답변 24개 모두에 나왔어요. 그런데 가족과 볼 영화를 물었을 때는 한 번도 나오지 않았어요.',
      links: [
        ['q', 'film-korean-best-general-6', '가족과 볼 영화'],
        ['q', 'korean-films-all-time-ko', '역대 한국 명작'],
        ['q', 'korean-movies-internationally-acclaimed-ko', '해외에서 인정받은 한국 영화'],
        ['e', '기생충', '기생충'],
      ],
      cues: [
        [0, '(영사기가 돌아간다) 셋이서 영화 한 편 고르기. 쉽지?'],
        [2.619, '근데, 기생충도 가족 영화로는…'],
        [5.778, '없네?'],
        [6.428, '(낮은 경고음) 셋 다 겹치는 영화가 하나도 없어.'],
      ],
    },
    {
      title: '한 편 대신 두 편 고르기',
      text: '세 조건을 두 주에 나눠 담을 수 있는 영화 조합은 62쌍이에요. 두 편 다 한국 명작으로 고르면 36쌍으로 좁혀져요. 순서를 바꿔 첫 주엔 극한직업, 다음 주엔 기생충을 올려요.',
      links: [
        ['e', '극한직업', '극한직업'],
        ['e', '기생충', '기생충'],
      ],
      cues: [
        [8.598, '(표 뽑는 소리) 두 주로 나눠 볼까?'],
        [10.005, '어, 예순두 쌍이나 돼!'],
        [11.824, '명작은 두 번 다 보고,'],
        [13.754, '(탁탁) 극한직업 먼저. 다음 주엔 기생충.'],
      ],
    },
    {
      title: '2 대 1, 아직 미정',
      text: '한 사람은 기생충을 먼저 보고 싶어 해요. 나머지 두 사람이 고른 순서를 눌러 상영표를 다시 보고, 먼저 웃고 다음에 긴장하는 순서에 동의해요.',
      cues: [
        [16.913, '잠깐, 순서가 2 대 1로 갈렸네?'],
        [19.865, '그럼 먼저 웃고, 나중에 떨자!'],
      ],
    },
    {
      title: '한 번에 두 일정 저장',
      text: '세 사람이 모두 동의하자 두 일정을 한 파일로 받을 수 있어요. 첫 약속은 2026년 12월 26일, 다음 약속은 2027년 1월 2일이에요. 둘 다 한국 시간 저녁 8시예요.',
      cues: [
        [22.896, '(도장을 쾅!) 좋아, 이제 셋 다 동의!'],
        [25.2, '토요일 저녁 여덟 시.'],
        [27.334, '(도장 두 번) 두 약속을 한 번에 저장하고,'],
      ],
    },
    {
      title: '다음 토요일엔 기생충',
      text: '내 모임에서 극한직업에 ‘봤어요’를 누르니 기생충이 다음 약속으로 남아요. 마지막 QR을 읽으면 두 주 상영표를 직접 만들 수 있어요.',
      cues: [
        [29.683, '(완료음) 오늘 거 봤으니까, 다음은 기생충!'],
        [33.042, '다음 토요일도 같이, 더 원.'],
      ],
    },
  ],
})
