# 영화 퀴즈가 겹치는 지점과 달라져야 할 결과

2026년 12월 28일 [개발 트랙](https://www.genrank.com/ko-kr/contest/works?sort=score&track=dev)의 제목 303건을 검토했다. 그중 THE ONE을 제외하고 영화·친구·퀴즈·데이터 해석·사용 순간을 기준으로 고른 타 작품 64건의 소개와 평가를 읽었다. [작품 번호별 확인 주소와 항목 점수](research/genrank-2026-12-28.csv)를 남겼다. 공식 목록과 상세 화면의 합계가 서로 다른 작품 7건은 항목 점수와 함께 나온 상세 화면의 값을 기록했다. 당일 화면에 표시된 값이므로 재심 후에는 바뀔 수 있다.

64건은 순위 순으로 뽑은 표본이 아니다. 그중 13건은 영화·취향·친구, 23건은 퀴즈·놀이·참여, 14건은 추천 기록을 다루는 방식, 14건은 이용 시점과 후속 행동을 비교하기 위해 골랐다. 비교할 때는 사용자가 처음 하는 일과 마지막에 얻는 결과를 확인했다. 소개만으로 구별이 어려운 사이표는 [별도 퀴즈 화면](https://parksuwan1234.github.io/saipyo/play.html)까지 확인했다. 303건 전체를 직접 플레이하지는 않았다.

## 가장 가까운 비교 대상

| 작품 | 독창성 / 데이터의 새 쓰임 | 겹치는 지점 | 그 작품을 쓴 뒤 남는 것 |
|---|---|---|---|
| [사이표](https://www.genrank.com/ko-kr/contest/works/dev/0647) | 7.2 / 6.8 | 영화, 한 답변에 함께 나온 관계, 일일 퀴즈, 정답을 가린 초대, 릴레이 | 두 사람이 고른 영화를 이어 주는 작품과 약속 |
| [AI 눈치게임](https://www.genrank.com/ko-kr/contest/works/dev/0604) | 5.1 / 6.7 | 친구 여럿이 영화와 AI 답변을 놓고 선택 | 여럿이 고른 정도로 달라지는 점수와 함께 볼 영화 |
| [육감퀴즈](https://www.genrank.com/ko-kr/contest/works/dev/0371) | 3.3 / 5.0 | 실제 답변을 알아맞히고 공유 | 질문에 따라 달라지는 추천 빈도를 맞힌 결과 |
| [오늘의 1위](https://www.genrank.com/ko-kr/contest/works/dev/0375) | 0 / 5.9 | 오늘의 추측, 다음 날 다시 방문 | 그날의 최다 언급 항목과 해설 |
| [진짜 봤어?](https://www.genrank.com/ko-kr/contest/works/dev/0805) | 7.1 / 6.5 | 영화를 봤다는 친구와 주고받는 대화 | 감상문에서 AI도 한 말을 걷어 낸 문장 |
| [AI 꼬리물기](https://www.genrank.com/ko-kr/contest/works/dev/0298) | 5.7 / 6.2 | 한 답변에 같이 나오는 항목을 잇는 놀이 | 회의에 쓸 수 있는 브랜드 간 연결 요약 |
| [말바꿈](https://www.genrank.com/ko-kr/contest/works/dev/0881) | 6.7 / 8.2 | 질문을 오가며 연관성을 찾는 방식 | 다른 독서 취향에 접근하는 책의 연결 관계 |
| [엔딩 사수](https://www.genrank.com/ko-kr/contest/works/dev/0301) | 6.2 / 6.8 | 가족과 볼 한국 영화 | 가족이 다 볼 수 있는 시간 안에 끝나는 영화 |
| [소파를 당기세요](https://www.genrank.com/ko-kr/contest/works/dev/0871) | 8.3 / 5.1 | 집에서 볼 영화와 실제 행동 연결 | 화면 크기에 맞는 소파 이동 거리 |
| [젠페어](https://www.genrank.com/ko-kr/contest/works/dev/0044) | 6.7 / 4.1 | 두 사람의 서로 다른 조건 | 조건이 만나는 장소 |

## 상위권에서 가져온 판단 기준

- [맛집옆집](https://www.genrank.com/ko-kr/contest/works/dev/0463)과 [창밖](https://www.genrank.com/ko-kr/contest/works/dev/0721)은 각각 줄 서기와 기차표 예매라는 짧은 순간에 쓸 이유가 있다. 누가 언제 링크를 열고 첫 동작을 하는지 한 문장으로 써 본다.
- [어느 AI에게 물어볼까](https://www.genrank.com/ko-kr/contest/works/dev/0223)에서 만나야 열리는 카페 이름은 한 사람의 결과만으로 완성되지 않는다. 두 번째 사람이 하는 일로 첫 사람의 화면이 실제로 달라지는지 본다.
- [역전곡](https://www.genrank.com/ko-kr/contest/works/dev/0839)은 순위의 변화가 게임 중 손을 움직이는 방법을 바꾼다. 원자료가 달라질 때 점수의 숫자 외에 달라지는 동작을 본다.
- [학원 가는 길](https://www.genrank.com/ko-kr/contest/works/dev/0448)과 [덥수야, 사도 돼?](https://www.genrank.com/ko-kr/contest/works/dev/0621)는 실제 갈림길이나 구매 직전에 선택을 돕는다. 데이터의 크기보다 마지막에 할 수 있는 행동이 선명한지 본다.

## THE ONE에서 확인할 수 있는 차이

[0540의 등록 버전](https://www.genrank.com/ko-kr/contest/works/dev/0540)은 24개 게임과 두 사람의 같은 카드 선택을 앞세웠다. 독창성 4.5점 중 ‘같은 사람에게 같은 결과를 주지 않는다’는 항목은 2점 중 0.3점이었다. 영화로 주제를 좁혀도 세 보기, 일일 문제, 친구에게 보내기는 이미 있다. 이 세 가지를 새롭다고 주장하기 어렵다.

[〈기적〉 문제](https://differ.brian-dev.cloud/film/기적?week=2026-12-27)에서 나는 〈7번방의 선물〉을, 친구는 〈수상한 그녀〉를 골랐다. 둘 다 틀렸다. 친구는 [같은 세 보기를 유지한 채](screens/film-reply.webp) 〈말모이〉와 한 번 같이 나온 영화를 물었다. 이때는 친구가 골랐던 〈수상한 그녀〉가 맞다. 나는 [홈에서 답장을 열고](screens/film-return.webp) 〈담보〉를 묻는 문제를 보냈다. 이번엔 내가 골랐던 〈7번방의 선물〉이 맞다. [세 문제 기록](screens/film-three.webp)에 정답이 달라진 근거가 남는다. 세 번 모두 [같은 질문](https://www.genrank.com/ko-kr/q/film-korean-best-general-6)의 같은 4주 자료를 썼다.

이 차이를 평가할 때는 다음 반례도 고려한다.

1. 선택한 영화의 단독 정답이 없는 경우가 있다. 새로 낼 수 있는 문제만 제시한다.
2. ‘한 번’은 게임의 규칙이다. 취향이나 작품성에 대한 근거로 쓰지 않는다.
3. 홈의 초대와 미리보기에서 링크를 만들 수 있다는 사실만으로 친구가 실제로 답장할 것이라고 볼 수 없다. 화면 검증과 실제 재방문 통계는 구분한다.
4. 다른 출품작의 신규 화면과 비공개 기능까지 배제할 수 없다. 이 자료로 만점이나 유일성을 보증할 수 없다.
