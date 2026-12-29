# THE ONE 홍보 영상 촬영 기록

## 대표 영상 · 남은 한 편

[45초 소개 영상](https://differ.brian-dev.cloud/demo/reel)과 [한국어 대본](https://differ.brian-dev.cloud/demo/reel#script)은 친구 둘이 금요일에 볼 영화를 정하는 대화다. 영화는 두 번 바뀐다. 날짜는 2027년 1월 1일 금요일로 유지한다.

- **0~12초** 〈기생충〉이 적힌 표가 쌓인다. GenRank API에 기록된 [역대 최고의 한국 영화 질문](https://differ.brian-dev.cloud/demo/reel#recording)에 AI 여섯 곳이 2026년 12월 6일부터 네 주 동안 답했다. 답변 24개 중 23개에 〈기생충〉이 나왔다.
- **12~18초** 〈기생충〉에 선을 긋는다. [12월 20일 ChatGPT 답변](https://differ.brian-dev.cloud/demo/reel#record-12)에만 이 작품이 없다. 두 편 가운데 네 주 동안 덜 자주 추천된 〈하녀〉가 먼저 나온다.
- **18~25초** 〈하녀〉도 봤다면 다른 영화로 바꾼다. [12월 13일 ChatGPT 답변](https://differ.brian-dev.cloud/demo/reel#record-6)에서 두 편을 지우면 〈살인의 추억〉이 남는다.
- **25~33초** [친구의 초대장](https://differ.brian-dev.cloud/?week=2026-12-27#cut=1z1602stkkbjbbS~050m)에서 ‘이미 봤어요’를 누른다. [12월 20일 네이버 AI 브리핑 답변](https://differ.brian-dev.cloud/demo/reel#record-16)에서 세 편을 지우면 〈명량〉만 남는다.
- **33~45초** 답장 링크를 연다. 일정 파일에는 〈명량〉 한 편만 저녁 8시부터 10시 8분까지 담긴다. 마지막 QR 코드는 [촬영한 주의 첫 화면](https://differ.brian-dev.cloud/?week=2026-12-27)을 연다.

휴대폰 너비 390px로 공개 사이트를 열고 두 브라우저 세션 사이에서 실제 초대와 답장 링크를 복사해 촬영했다. 대화는 연출했다. 메시지 전송이나 개인 달력 등록은 하지 않았다. 확대 장면에는 사이트의 삽화와 해당 주에 받은 영화 목록을 썼다. 한국어 해설은 ElevenLabs Yoori, 음악과 효과음은 OpenAI Sound로 제작했다. 1920×1080, 초당 30프레임으로 내보내고 장면 7개와 [한국어 자막 19개](https://differ.brian-dev.cloud/demo-reel.ko.vtt)를 붙였다. 친구에게 보내는 10초짜리 세로형 초대장은 이 소개 영상과 따로 만든다.

[재생 확인](../scripts/check-reel-video.mjs)은 Playwright가 있는 환경에서 `PW=/path/to/playwright-core node scripts/check-reel-video.mjs --live`로 실행한다. WebKit은 `--webkit`을 덧붙인다. 계정에 로그인하거나 메시지를 보내지 않는다.

## 이전 콘텐츠 영상

[46초 영화 퀴즈 영상](https://differ.brian-dev.cloud/demo)에서 영화 퀴즈를 풀고 친구에게 문제를 내는 과정을 보여 준다. 탭으로 다른 네 편도 볼 수 있다. 영상은 재생 버튼을 눌러야 시작한다. ‘자막 켜기’로 한국어 대사를 확인한다. 장면 바로가기와 대본에서 제목을 누르면 해당 장면부터 재생한다.

| 영상과 대본 | 길이와 화면 | 이야기 |
| --- | --- | --- |
| [〈기적〉과 딱 한 번 함께 나온 영화는?](https://differ.brian-dev.cloud/demo#script) | 46초 · 1920×1080 | AI 여섯 곳의 답변에서 단서를 찾는다. 이번에는 〈괴물〉로 친구에게 문제를 낸다. |
| [오래된 노트북으로 친구와 할 게임은?](https://differ.brian-dev.cloud/demo/duo#script) | 46초 · 1920×1080 | 두 친구가 노트북 사양에 맞는 게임을 고른 뒤 역할을 나눈다. 두 사람 모두 미션을 마치면 엽서를 받는다. |
| [우리 언제 한번 놀자](https://differ.brian-dev.cloud/demo/arcade#script) | 60초 · 1920×1080 | 놀자고 말만 하던 두 친구가 같이 하던 게임을 떠올리고 토요일 약속을 잡는다. |
| [과학관으로 어떻게 이겨?](https://differ.brian-dev.cloud/demo/short#script) | 15초 · 1080×1920 | 무료 팩에서 뽑은 서울하수도과학관으로 영화 〈밀양〉과 겨룬다. |
| [한 편만 골라야 해?](https://differ.brian-dev.cloud/demo/night#script) | 36초 · 1920×1080 | 세 식구가 각자 보고 싶은 영화를 말하고 두 토요일의 상영 순서를 정한다. |

## 친구에게 내는 영화 퀴즈

2026-12-27 측정 주에 공개한 [〈기적〉 문제](https://differ.brian-dev.cloud/film/기적?week=2026-12-27)를 46초 동안 따라간다. 출처는 [가족과 볼 한국 영화](https://www.genrank.com/ko-kr/q/film-korean-best-general-6)와 [해외에서도 인정받은 한국 영화](https://www.genrank.com/ko-kr/q/korean-movies-internationally-acclaimed-ko) 두 질문이다.

- [0초](https://differ.brian-dev.cloud/demo)부터 두 고양이가 문제를 내고 단서를 확인한다. 〈기적〉을 담은 답변 다섯 개에서 〈리틀 포레스트〉를 함께 추천한 12월 20일 ChatGPT 답변을 찾는다.
- [13초](https://differ.brian-dev.cloud/demo?t=13)부터 AI 여섯 곳의 로고와 네 번의 측정 주를 나란히 보여 준다. 열 번씩 추천된 세 편 중 〈기적〉과 함께 등장한 답변은 〈7번방의 선물〉 0개, 〈수상한 그녀〉 3개, 〈리틀 포레스트〉 1개다. 네 번의 주간 응답에서 각 영화가 실제로 함께 등장하는지 확인했다.
- [32초](https://differ.brian-dev.cloud/demo?t=32)부터 〈괴물〉을 고르고, 〈부산행〉과 〈버닝〉에 한 표씩 답해 두 표와 정답 수를 확인한다. 공개 화면을 390×844 브라우저에서 3배 해상도로 촬영했다. 초대와 투표는 같은 코드와 측정 자료가 있는 별도 메모리 DB로 보냈다. 실제 이용자 통계는 쓰지 않았다.
- [41초](https://differ.brian-dev.cloud/demo?t=41)의 QR에는 초대 권한과 답을 담지 않았다. 매일 문제가 바뀌어도 촬영 기준 주의 〈기적〉을 다시 풀 수 있다.
- ElevenLabs Yoori의 한국어 대화와 해설에 맞춰 3D 고양이의 입과 고개를 움직였다. OpenAI Sound로 이 프로젝트에 만든 연주와 효과음을 다시 편집했다. 48kHz 스테레오에 효과음 70개를 배치했다. 원본 믹스의 평균 음량은 −16.02 LUFS, 최대 피크는 −2.28 dBTP다.
- [한국어 자막](https://differ.brian-dev.cloud/demo-quiz.ko.vtt) 22개, 장면 8개, 대본과 출처는 [demo.js](../demo.js)에 함께 있다. [MP4](https://differ.brian-dev.cloud/demo-quiz.mp4)와 [WebM](https://differ.brian-dev.cloud/demo-quiz.webm) 모두 1920×1080, 초당 30프레임이다.

## 2인 미션 영상 · 둘이 밝히는 마을

2026-12-27 기준 [역대 PC 명작](https://www.genrank.com/ko-kr/q/pc-games-all-time-ko)과 [저사양 노트북](https://www.genrank.com/ko-kr/q/gaming-pc-best-general-5)에 모두 등장한 [마인크래프트](https://www.genrank.com/ko-kr/e/마인크래프트)와 [스타듀 밸리](https://www.genrank.com/ko-kr/e/stardew-valley-2)를 비교한다. [계산과 전체 결과](https://differ.brian-dev.cloud/duo#pairs)는 해당 측정 주를 기준으로 검증했다.

- [5초](https://differ.brian-dev.cloud/demo/duo?t=5)에 친구가 오래된 노트북 얘기를 꺼낸다. [13초](https://differ.brian-dev.cloud/demo/duo?t=13)에 GenRank API가 제공한 여섯 서비스별 답변 횟수와 측정 주를 보여 준다.
- [18초](https://differ.brian-dev.cloud/demo/duo?t=18)에 18회 대 3회가 1회 대 22회로 바뀐다. 비교 가능한 74쌍 중 3쌍에서만 여섯 곳이 각각 더 자주 언급한 게임이 모두 바뀌었다.
- [27초](https://differ.brian-dev.cloud/demo/duo?t=27)에 씨앗을 심고 물을 주는 역할을 나눈다. 공개 서비스의 화면을 390×844, 3배 해상도로 열어 촬영했다. 두 사람의 초대와 완료 처리는 같은 버전의 격리된 서버와 메모리 데이터베이스를 썼다.
- [35초](https://differ.brian-dev.cloud/demo/duo?t=35)에 창문이 켜진다. 왼쪽부터 4·4·4·3·4·3칸이다. 구글 AI 개요와 네이버 AI탭에서 각각 한 번씩 빠졌다. 켜지는 순서는 연출이다. 4주 합계만으로 특정 회차를 지목할 수 없다.
- [42초](https://differ.brian-dev.cloud/demo/duo?t=42)의 QR은 [공개 미션](https://differ.brian-dev.cloud/play/2026-12-27/1797fc98b0f33c04)을 연다. 시연에 쓴 방 코드와 참여 권한은 영상과 엽서에 넣지 않는다.

한국어 대화와 해설은 ElevenLabs의 Yoori 목소리로 만들었다. 녹음한 목소리의 음량에 맞춰 고양이 입과 고개가 움직이는 장면을 3D로 렌더링했다. 자막 22개와 7개 장면, 효과음 55개를 사용했다. 기존 영상을 위해 OpenAI Sound로 만든 반주와 효과음을 다시 편집했다.

## 카드 게임과 영화 편의 출처와 촬영 범위

[GenRank.com](https://www.genrank.com/data/api)의 2026-12-20 측정 주 자료를 사용했다. 한국어 전국 측정에서 AI 6곳의 답변을 4주간 모아 질문당 24개씩 비교했다. API 호출과 집계 방식은 [README](../README.md#genrank-api에서-게임까지)에 설명했다. 원문은 새 측정 주에 맞춰 바뀔 수 있다.

참여자 이름과 대화는 광고를 위한 설정이다. 같은 자료를 쓰는 별도 서버에서 참여자마다 독립된 브라우저를 열었다. 촬영용 게임에서만 이전 판에 두 사람이 고른 카드와 세로 편에 나온 팩·상대를 재현했다. 추천 횟수, 득점, 투표 결과와 일정 파일은 앱에서 계산했다. 운영 서버에서는 카드를 고정하지 않는다.

본편 55개, 세로 편 11개, 영화 편 20개의 화면과 조작 장면을 다시 촬영했다. 필요한 부분을 확대하고 터치 지점을 표시했다. 3D 고양이, 게임패드, 지붕이 따로 움직이는 집, 영화 슬레이트는 광고를 위해 만든 소품이다. 집을 짓는 장면은 두 친구의 사연을 보여 주는 연출이다.

대화 장면은 목소리만 남긴 트랙에서 음량 변화를 읽어 고양이의 턱과 고개 움직임을 정했다. 말을 멈추면 입을 닫고, 두 친구가 동시에 답을 외칠 때는 함께 움직인다. 기본 동작과 소품 816장, 대화 동작 1,261장을 렌더링해 실제 게임 화면과 합쳤다.

## 본편 60초

| 시작 | 장면 | 화면과 소리 |
| --- | --- | --- |
| 00:00 | “야, 우리 언제 한번 놀자!” | “그 말만 벌써 석 달째야.” 달력 세 장이 차례로 뜬다. 이번에는 토요일로 날짜를 정한다. |
| [00:07](https://differ.brian-dev.cloud/demo/arcade?t=7) | 게임에 친구 초대하기 | [친구와 같은 카드 고르기](https://differ.brian-dev.cloud/arcade/telepathy)에서 방을 열고 친구가 들어온다. AI가 추천한 영화, 여행지, 게임이 카드로 바뀐다. |
| [00:13](https://differ.brian-dev.cloud/demo/arcade?t=13) | GenRank API로 카드 만들기 | 여섯 AI의 이름과 로고를 보여 준다. 한 질문에 4주 동안 답변이 24개 모인다. |
| [00:16](https://differ.brian-dev.cloud/demo/arcade?t=16) | 둘이 한 장씩 | 각자 같은 열두 장 중 하나를 고른다. 영화와 여행지 모두 엇갈려 0점이다. |
| [00:31](https://differ.brian-dev.cloud/demo/arcade?t=31) | 마지막 판 | “지금 제일 하고 싶은 게임은?” 심장 박동에 이어 두 번째 선택이 끝나면 음악이 잠시 멈춘다. |
| [00:38](https://differ.brian-dev.cloud/demo/arcade?t=38) | 마인크래프트! | 두 목소리와 효과음이 겹친다. [저사양 노트북용 게임](https://www.genrank.com/ko-kr/q/gaming-pc-best-general-5)에 대한 답변 24개 중 구글 AI 개요의 한 답변에만 나온 카드를 둘 다 골라 100점이다. |
| [00:44](https://differ.brian-dev.cloud/demo/arcade?t=44) | 둘이 짓다 만 집 | 결과에서 ‘이 카드로 주말 약속 잡기’를 누른다. 예전에 둘이 짓던 집에 지붕만 남은 걸 기억해 낸다. |
| [00:49](https://differ.brian-dev.cloud/demo/arcade?t=49) | 토요일 저녁 7시 | 두 사람 모두 찬성하고 12월 26일 저녁 7시 일정 파일을 받는다. “언제 한번”이 날짜와 시간으로 바뀌고 지붕이 내려앉는다. |

## 세로 편과 영화 편

- **카드 대결** · [6초](https://differ.brian-dev.cloud/demo/short?t=6)에 [비 오는 날 갈 실내 명소](https://www.genrank.com/ko-kr/q/travel-attractions-best-general-2) 중 서울하수도과학관이 네이버 AI탭의 답변에 한 번 나왔다는 기록을 확인한다. 과학관 카드의 공격력은 25 − 1 = 24다. [첫 대결](https://differ.brian-dev.cloud/demo/short?t=10)에서 한 턴이 지나면 과학관의 체력은 2, 상대는 0이 된다. 일반 팩은 하루 세 팩까지 무료다.
- **우리 집 상영표** · [9초](https://differ.brian-dev.cloud/demo/night?t=9)에 세 질문을 비교한다. 가족과 볼 한국 명작은 4편, 해외에서 인정받은 가족 영화는 2편, 해외에서 인정받은 한국 명작은 9편이다. 세 조건이 모두 겹친 작품이 없어 서로 다른 두 묶음에서 한 편씩 고르면 4×2 + 4×9 + 2×9 = 62쌍이다. 같은 두 편의 순서만 바꾸면 한 쌍으로 센다.
- [17초](https://differ.brian-dev.cloud/demo/night?t=17)부터 두 주에 걸쳐 볼 영화를 고른다. 두 편 다 한국 명작인 경우는 4×9 = 36쌍이다. [22초](https://differ.brian-dev.cloud/demo/night?t=22)에는 투표가 2 대 1로 갈렸다가 세 명 모두 동의한다. [29초](https://differ.brian-dev.cloud/demo/night?t=29)부터 12월 26일 〈극한직업〉과 1월 2일 〈기생충〉을 모두 토요일 저녁 8시로 정해 두 일정이 든 파일을 받는다.

## 음성·효과음과 자막

한국어 대사와 해설을 ElevenLabs로 새로 녹음했다. 별이는 Yooni, 하늘은 Taek, 엄마는 Silver, 해설은 Eunji다. 두 친구가 동시에 게임 이름을 말하는 장면에서는 목소리를 좌우로 조금씩 나눴다. 배경 음악과 효과음은 이 프로젝트에서 만든 OpenAI Sound 음원을 사용했다. 대사가 나올 때 음악을 줄이고 세로 편의 카드 충돌 직전과 영화 편의 ‘0편’ 앞에는 잠깐 여백을 뒀다.

자막은 본편 32개, 세로 편 7개, 영화 편 18개다. 효과음은 각각 61곳, 19곳, 29곳에 배치했다. 최종 오디오는 48 kHz 스테레오로 약 −16 LUFS에 맞췄다. MP4는 H.264와 AAC, WebM은 VP9과 Opus를 사용한다. 장면 바로가기, 대본과 WebVTT는 모두 `demo.js`의 시각을 기준으로 만든다.

## 다시 찍을 때

- 격리한 서버에서 오락실을 390×844 안팎의 세로 화면에서 연다. 가로 영상에는 초대자와 참여자 화면을 나란히 두고, 두 화면에서 동시에 눌러야 할 부분만 맞춘다.
- **서로 다른 브라우저 프로필 두 개(영화 편은 세 개)**를 준비한다. 같은 프로필의 탭 두 개는 한 패스를 공유한다. 기존 플레이어의 사이트 데이터를 지우지 않는다. 예시 닉네임은 ‘별이’와 ‘하늘’이다.
- 초대 링크, 비공개 초대 QR, 방 코드와 주소창은 편집에서 가린다. 참여자 이름은 가명을 쓴다. 결과를 찍는 동안 메신저·시스템 알림은 화면 밖에 둔다. 실제 친구에게 보내지 않고 두 번째 프로필로 열어도 된다.
- 화면에 나타난 측정 주와 숫자를 그대로 쓴다. 질문, 정답, AI 횟수, 영화 제목은 주마다 바뀐다. 이전 기록을 화면에 없는 숫자로 덧씌우지 않는다.

친구와 고른 카드가 세 판 모두 엇갈리면 그 결과 자체도 결말이다. ‘내가 왜 이걸 골랐냐면…’으로 넘어가 [한 줄 설득 대결](https://differ.brian-dev.cloud/arcade/pitch)에서 한 문장을 보낸다. 상대의 판정 뒤에 AI 언급 수를 보여 준다. 촬영용으로 고른 예시는 실제 이용자 통계로 소개하지 않는다.

- **친구 결과에 답하는 15초** 첫 프로필에서 ‘12개 선택 공유’를 누르고 두 번째 프로필에서 주소를 연다. 0~3초 ‘나도 풀고 비교하기’, 3~7초 서로 다른 그림이 나오는 세 문항, 7~11초 일치한 문항 수와 엇갈린 답 펼치기, 11~15초 ‘둘이 약속 잡기’와 인원 2명이 보이게 잡는다. 이 비교는 상대에게 따로 전송되지 않는다. 전부 엇갈리면 마지막 장면을 ‘친구와 같은 카드 고르기’로 바꾼다.
- **혼자 찍는 15초** [드문 답 찾기 연습](https://differ.brian-dev.cloud/arcade/sniper?practice=1)으로 구도를 맞춘 뒤, 오늘의 세 문제를 한 번씩 푼다. 0~3초 질문, 3~8초 조준과 선택, 8~12초 실제 등장 횟수, 12~15초 정답이 가려진 도전장 순서다. 같은 날의 도전은 한국 시간 자정까지 유효하다.
- **공유 장면** 취향 테스트의 ‘12개 선택 공유’와 ‘카드 저장’은 공개 범위가 다르다. 촬영본에 공개할 QR은 캐릭터 소개로 가는 저장 카드에서 가져온다. 초대방 입장 QR은 사용하지 않는다.

## 교체와 확인

- 이전 콘텐츠 다섯 편은 모두 초당 30프레임이다. 영화 퀴즈의 QR은 [공개 문제 이미지](../public/share/film-quiz.png)와 같은 〈기적〉 문제로 연결된다. 촬영용 초대장의 QR이나 참여 코드를 공개하지 않는다. 본편과 영화 편은 마지막 QR이 각각 공개 [친구 초대 화면](https://differ.brian-dev.cloud/arcade/telepathy)과 [두 주 상영표](https://differ.brian-dev.cloud/weekend#movie-night)로 열리는지 확인한다.
- `public/demo{,-quiz,-duo,-short,-night}.{mp4,webm}`과 `public/share/demo{,-quiz,-duo,-short,-night}.png`를 함께 교체한다. `demo.js`의 측정 주, 장면, 자막 시각, 출처와 재생 시간을 갱신한다. 이 시각으로 탐색 버튼과 대본, WebVTT가 만들어진다. `pages.js`에서 영상 설명과 파일 버전을 확인한다.
- [실행 환경 준비](../README.md) 후 `QA_PART=movie node scripts/verify-journey.mjs`로 다섯 영상의 재생·탐색·자막을 확인한다. WebKit은 끝에 `--webkit`을 붙인다.
