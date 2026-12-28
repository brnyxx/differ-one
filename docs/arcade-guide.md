# THE ONE · AI 답변으로 즐기는 미니게임 24개

[홈의 영화 퀴즈와 실행 방법](../README.md) · 아래 화면과 측정 결과는 2026-12-20 기록입니다. 현재는 첫 화면에서 아래로 내려 [미니게임 구역](https://differ.brian-dev.cloud/#arcade)을 엽니다.

**연차 5일, 어디로 떠날까요?** 취향 테스트에서 한 나라를 고르면 AI 여섯 곳이 지난 4주 동안 두 나라를 각각 몇 번 추천했는지 바로 보입니다. ‘AI별 추천 횟수’에서 서비스별 로고와 기록을 확인하고, ‘취향 테스트 계속하기’를 누르면 2번 문제부터 시작합니다. 중간에 홈으로 나와도 같은 탭에서 이어 할 수 있습니다.

**친구와 이번 토요일에 뭐 할지 못 정했다면** [친구와 같은 카드 고르기](https://differ.brian-dev.cloud/arcade/telepathy)에서 초대방을 만들고 링크를 보냅니다. 열두 장 중 한 장씩 말없이 골라 보세요. 둘이 같은 카드를 고르면 AI가 드물게 추천한 답일수록 점수가 높습니다. 세 판이 끝나면 함께 고른 카드로 약속을 제안할 수 있습니다.

[GenRank API로 모은 답변](https://differ.brian-dev.cloud/#evidence)을 나들이, 영화, 게임, 여행으로 나눠 살펴보세요. 한 답변에 여러 후보가 나올 수 있습니다. 추천 횟수를 사람들의 선호도나 실제 방문자 수로 해석할 수는 없습니다.

[오락실 열기](https://differ.brian-dev.cloud/) · [전체 24개](https://differ.brian-dev.cloud/#games) · [캐릭터 도감](https://differ.brian-dev.cloud/types) · [친구와 함께](https://differ.brian-dev.cloud/?zone=6#games) · [주말 상영표](https://differ.brian-dev.cloud/weekend)

**GenRank API 활용 시연** · [〈기적〉과 딱 한 번 함께 나온 영화는? · 46초](https://differ.brian-dev.cloud/demo) · [오래된 노트북으로 친구와 할 게임은? · 46초](https://differ.brian-dev.cloud/demo/duo) · [우리 언제 한번 놀자 · 60초](https://differ.brian-dev.cloud/demo/arcade) · [과학관으로 어떻게 이겨? · 세로 15초](https://differ.brian-dev.cloud/demo/short) · [한 편만 골라야 해? · 36초](https://differ.brian-dev.cloud/demo/night)

“언제 한번 놀자”는 말만 석 달째인 두 친구가 [같은 카드 고르기](https://differ.brian-dev.cloud/arcade/telepathy)를 시작합니다. [본편 13초](https://differ.brian-dev.cloud/demo/arcade?t=13)에서 AI 6곳이 4주 동안 추천한 영화, 여행지, 게임을 GenRank API로 모아 카드로 만드는 과정을 보여 줍니다. [38초](https://differ.brian-dev.cloud/demo/arcade?t=38)에는 답변 24개 중 딱 한 번 나온 게임을 둘 다 골라 100점을 얻고, [49초](https://differ.brian-dev.cloud/demo/arcade?t=49)에는 그 게임으로 토요일 저녁 약속을 잡습니다.

네 편 모두 3D 캐릭터와 실제 플레이 화면을 함께 편집했습니다. 한국어 대화와 해설은 ElevenLabs, 효과음과 음악은 OpenAI Sound로 제작했습니다. ‘자막 켜기’로 대사를 확인하고 대본에서 장면을 골라 재생할 수 있습니다. [MP4·WebM·한국어 자막 내려받기](https://differ.brian-dev.cloud/demo#downloads) · [촬영 기록과 수치 확인](shooting-guide.md)

[![데스크톱에서 바로 고르는 첫 문제와 24개 게임 입구](screens/arcade.png)](https://differ.brian-dev.cloud/)

| 바로 첫 선택 | 조건에 맞는 한 판 | 내 코드 | 같이 정한 주말 |
|---|---|---|---|
| ![휴대폰 로비](screens/arcade-mobile.png) | ![1분 이내와 카드 게임](screens/quick-cards.png) | ![테스트 결과 근거](screens/code.png) | ![주말 상영표](screens/weekend.png) |

## 같은 마인크래프트가 25점도, 100점도 되는 이유

카드에 어떤 질문이 붙느냐에 따라 받는 점수가 달라집니다. [마인크래프트의 전체 추천 기록](https://differ.brian-dev.cloud/e/game/마인크래프트)에서 다음 두 질문을 비교할 수 있습니다.

| GenRank.com 원문 · 2026년 12월 20일 기준 | 4주간 이 게임이 나온 답변 | 둘이 같은 카드를 골랐을 때 |
|---|---:|---:|
| [역대 최고의 PC 게임은?](https://www.genrank.com/ko-kr/q/pc-games-all-time-ko) | 24개 중 19개 | 25점 |
| [저사양 노트북에서도 돌아가는 게임 추천해 줘](https://www.genrank.com/ko-kr/q/gaming-pc-best-general-5) | 24개 중 1개 · 구글 AI 개요 | 100점 |

두 질문 이상에서 비교할 수 있는 카드 429장 중 **49장**이 한 질문에선 딱 한 번, 다른 질문에선 12번 이상 나왔습니다. 첫 화면에서 ‘다른 카드’를 누르면 주제별로 한 장씩 바뀝니다. [점수가 다른 이유](https://differ.brian-dev.cloud/arcade/telepathy#score-guide)에서 주제별 목록을 펼쳐 두 원문과 측정일을 확인할 수 있습니다. 영상에서는 [촬영 당시 점수 비교](https://differ.brian-dev.cloud/arcade/telepathy?scoreWeek=2026-12-20#score-guide)로 이동합니다. 비교표는 촬영 주의 기록을 최신 측정 주와 28일 차이까지 다시 열 수 있습니다. 보관 기간이 지나면 안내와 함께 최신 기록을 표시합니다. 새로 시작한 게임은 최신 자료로 진행합니다.

| [320px 첫 화면](screens/score-small.png) | [질문별 채점](screens/score-guide.png) | [카드 한 장의 추천 기록](screens/score-record.png) |
|---|---|---|
| ![첫 선택과 두 질문](screens/score-small.png) | ![두 질문의 점수와 비교한 카드 수](screens/score-guide.png) | ![추천 기록과 약속 제안](screens/score-record.png) |

## 어디부터 눌러 볼까요?

- **매일 세 문제** · [드문 답 찾기](https://differ.brian-dev.cloud/arcade/sniper)에서 AI가 한두 번 추천한 답을 고릅니다. 다 풀면 홈에서 ‘오늘 결과’를 눌러 점수를 확인하고 친구에게 같은 문제로 도전장을 보낼 수 있습니다. 한국 시간 자정에 새 문제가 열립니다.

- **무엇을 할지 고민이라면** · 홈에서 주사위 모양 [게임 추천](screens/picker.png)을 누릅니다. ‘혼자 30초’, ‘혼자 1분’, ‘둘이’, ‘3~6명’ 중 하나를 고릅니다. 추천 게임의 예시를 보고 바로 시작하거나 다른 게임을 받을 수 있습니다.
- **초대를 받았다면** · [초대 코드 입력](https://differ.brian-dev.cloud/join)에 9자리 코드나 링크를 붙여 넣습니다. 친구 게임, 취향 비교, 약속 투표 모두 같은 곳에서 찾고 참여 여부를 정합니다.
- **혼자 35초** · [내 취향 테스트](https://differ.brian-dev.cloud/quiz)에서 끌리는 쪽을 12번 고릅니다. 결과에서 나를 닮은 고양이와 내가 고른 답을 가장 자주 추천한 AI를 확인합니다. 각 답을 몇 번 추천했는지, 비슷한 다른 장소와 작품이 있는지도 볼 수 있습니다.
- **딱 1분** · [1분 이내](https://differ.brian-dev.cloud/?quick=1#games)에 장르와 도장 여부를 더합니다. 제목과 초성, 이전 게임명, ‘심테’나 ‘마피아’ 같은 별칭으로 검색합니다. 게임 옆 [정보 아이콘](screens/game-guide.png)을 누르면 플레이 예시와 규칙을 봅니다. 카드 가운데를 누르면 바로 게임이 열립니다. 책갈피를 누르면 ‘저장’에서 다시 찾습니다.
- **모은 카드로 한 판** · [카드 팩](https://differ.brian-dev.cloud/arcade/gacha)을 열고 [내 도감](https://differ.brian-dev.cloud/arcade/gacha?dex=1)에서 이름이나 초성, 주제와 등급을 함께 고릅니다. 한 장을 누르면 AI가 어떤 질문에 추천했는지 읽고, 그 카드를 덱 첫 자리에 넣을 수 있습니다. 포인트나 교환권, 조각을 쓸 때는 차감 전에 확인창이 열립니다.
- **멀리 있는 친구와** · [친구와 취향 비교](https://differ.brian-dev.cloud/arcade/fingerprint)에서 같은 카드 열두 장을 보고 각자 세 장씩 고릅니다. 링크를 받은 친구가 세 장을 고르면 같은 카드와 서로 다른 카드를 확인할 수 있습니다. 초대는 한국 시간으로 그날 밤 12시에 끝납니다. [혼자 고르기](https://differ.brian-dev.cloud/arcade/fingerprint?mode=solo)에서는 전체 목록을 검색합니다.
- **친구 둘이서** · [친구와 같은 카드 고르기](https://differ.brian-dev.cloud/arcade/telepathy)에서 2인 방을 만들고 다른 브라우저나 휴대폰으로 초대 주소를 엽니다. 세 판 중 둘 다 고른 후보가 있으면 같은 질문과 함께 약속으로 제안합니다. 한 기기를 나눠 쓸 때는 [모임 만들기](https://differ.brian-dev.cloud/new)에서 돌아가며 선택할 수 있습니다.
- **결과 주소를 받았다면** · ‘내 답과 비교하기’나 ‘나도 풀고 비교하기’를 누릅니다. 같은 주에 푼 두 사람의 답을 문항별로 비교합니다. 함께 고른 답에서 둘이 약속을 잡거나 같은 카드 고르기를 이어갈 수 있습니다. 여러 명이라면 결과에서 ‘비교방 만들기’를 누릅니다.
- **보고 싶은 영화가 있다면** · [주말 약속 찾기](https://differ.brian-dev.cloud/explore)의 이름·초성 찾기에 ‘기생충’이나 ‘ㄱㅅㅊ’을 입력합니다. 영화 제목을 누르면 어떤 질문에 나온 답인지 볼 수 있습니다. 이름과 질문을 함께 저장하거나 약속을 제안할 수 있습니다.
- **같이 볼 영화를 고를 때** · [주말 약속 찾기](https://differ.brian-dev.cloud/explore)에서 같은 질문에 자주 나온 영화와 드물게 나온 영화를 비교합니다. 세 사람의 조건에 맞는 영화가 없다면 [주말 상영표](https://differ.brian-dev.cloud/weekend)에서 순서를 정합니다. 전원 동의 후 달력 파일과 [결정 카드 예시](screens/weekend-card.png)를 받을 수 있습니다. [영상 속 상영표](https://differ.brian-dev.cloud/weekend#movie-night)에서는 《극한직업》과 《기생충》의 순서를 바꿔 보거나 두 일정을 달력 파일로 받을 수 있습니다. 기존의 약속은 유지됩니다.

[기획·콘텐츠 총괄 검토](product-review.md) · [107곳 벤치마크와 출처](benchmark.md) · [대본과 촬영·음향 기록](shooting-guide.md)

## 6개 구역, 24개 게임

시간은 예상 소요 시간 또는 제한 시간입니다. 일일 기회는 한국 시간 기준입니다. NC는 구매·양도·환전할 수 없는 게임 포인트입니다.

| 번호 | 게임 | 한 판에서 할 일 | 시간 · 인원 | 비용 |
|---|---|---|---|---|
| | **취향 테스트** | | | |
| 01 | [내 취향 테스트](https://differ.brian-dev.cloud/quiz) | 12번 고르면 나를 닮은 고양이가 나와요 | 35초 · 1인 | 무료 |
| 02 | [내 취향을 맞힌 AI](https://differ.brian-dev.cloud/arcade/universe) | 하루 코스를 고르면 어느 AI의 추천인지 알려 줘요 | 25초 · 1인 | 무료 |
| 03 | [친구와 취향 비교](https://differ.brian-dev.cloud/arcade/fingerprint) | 같은 열두 장을 보고 각자 세 장씩 골라요 | 40초 · 1~2인 | 무료 |
| 04 | [해 봤어? 빙고](https://differ.brian-dev.cloud/arcade/bingo) | 해 본 일에 표시해서 한 줄을 채워요 | 1분 · 1인 | 무료 |
| | **퀴즈·추리** | | | |
| 05 | [드문 답 찾기](https://differ.brian-dev.cloud/arcade/sniper) | AI가 딱 한두 번 추천한 답을 찾아요 | 45초 · 1인 | 무료 |
| 06 | [추천 횟수 업다운](https://differ.brian-dev.cloud/arcade/updown) | 다음 카드가 더 자주 나왔을까요? | 무제한 · 1인 | 무료 |
| 07 | [어떤 AI가 추천했을까?](https://differ.brian-dev.cloud/arcade/profiler) | 힌트를 보고 어떤 AI가 추천했는지 맞혀요 | 1분 · 1인 | 무료 |
| 08 | [60초 초성 퀴즈](https://differ.brian-dev.cloud/arcade/chosung) | 초성만 보고 영화나 장소 이름을 맞혀요 | 1분 · 1인 | 무료 |
| | **퍼즐** | | | |
| 09 | [지뢰 피하기](https://differ.brian-dev.cloud/arcade/mines) | 아홉 칸에 숨은 지뢰 세 개를 피해요 | 30초 · 1인 | 연습 무료 · 실전 20 NC |
| 10 | [공통 답 찾기](https://differ.brian-dev.cloud/arcade/bridge) | 두 질문에 모두 나온 답을 고르세요 | 90초 · 1인 | 무료 |
| 11 | [추천 순위 뒤집기](https://differ.brian-dev.cloud/arcade/alchemy) | 겹친 답을 빼서 내 카드를 3위 안에 올려요 | 90초 · 1인 | 무료 |
| 12 | [하루 코스 뽑기](https://differ.brian-dev.cloud/arcade/roulette) | 룰렛을 돌려 갈 곳과 영화, 게임을 뽑아요 | 20초 · 1인 | 첫 회 무료 |
| | **예측·경매** | | | |
| 13 | [가짜 추천 피하기](https://differ.brian-dev.cloud/arcade/toto) | AI 답변에 없던 카드 한 장을 피하세요 | 30초 · 1인 | 하루 1판 · 10~200 NC |
| 14 | [희귀 카드 경매](https://differ.brian-dev.cloud/arcade/auction) | 봇 셋과 겨뤄 좋은 카드를 싸게 사세요 | 1분 · 1인 | 30 NC |
| 15 | [다음 주 추천 예측](https://differ.brian-dev.cloud/arcade/futures) | 다음 주엔 추천이 늘까요, 줄까요? | 45초 · 1인 | 연습 무료 · 예치 20~300 NC |
| 16 | [나만의 추천 목록](https://differ.brian-dev.cloud/arcade/arbitrage) | AI 추천 목록에서 마음에 드는 다섯 개를 담아요 | 1분 · 1인 | 무료 |
| | **카드 게임** | | | |
| 17 | [희귀 카드 뽑기](https://differ.brian-dev.cloud/arcade/gacha) | 한 팩에 다섯 장씩 뽑아 도감을 채워요 | 10초 · 1인 | 하루 3팩 무료 |
| 18 | [AI와 카드 대결](https://differ.brian-dev.cloud/arcade/battle) | 한 장씩 내서 먼저 두 번 이기세요 | 1분 · 1인 | 무료 |
| 19 | [숫자 카드 포커](https://differ.brian-dev.cloud/arcade/poker) | 같은 숫자나 주제로 묶어 점수를 올려요 | 90초 · 1인 | 20 NC |
| 20 | [내 최애를 추천한 AI](https://differ.brian-dev.cloud/arcade/fandom) | 좋아하는 영화나 게임을 검색해 보세요 | 20초 · 1인 | 무료 |
| | **친구와 함께** | | | |
| 21 | [AI가 낸 카드 찾기](https://differ.brian-dev.cloud/arcade/liar) | 친구들이 낸 카드에 섞인 AI의 답을 찾아요 | 3분 · 2~6인 | 무료 |
| 22 | [친구와 같은 카드 고르기](https://differ.brian-dev.cloud/arcade/telepathy) | 말없이 같은 카드를 고른 친구끼리 득점! | 2분 · 2~6인 | 무료 |
| 23 | [한 줄 설득 대결](https://differ.brian-dev.cloud/arcade/pitch) | 친구가 고른 두 조건에 맞춰 한 줄로 설득해요 | 초대 링크 · 말로 할 땐 30초 · 2인 이상 | 무료 |
| 24 | [주말 약속 찾기](https://differ.brian-dev.cloud/explore) | 갈 곳이나 볼 영화를 골라 친구에게 제안해요 | 1분 · 1~6인 | 무료 |

## GenRank API에서 게임까지

[GenRank.com API v2](https://www.genrank.com/data/api)에서 받은 질문별 기록으로 한 후보가 몇 번 등장했는지 셉니다. 질문당 6곳 × 4주로 24번입니다. `1/24`는 해당 질문에서 한 번 나왔다는 뜻입니다. `0/24` 함정은 다른 질문에 등장한 실재 후보를 활용합니다. [주제와 원질문](https://differ.brian-dev.cloud/topics)에서 표본과 출처를 확인할 수 있습니다.

[서버의 동기화 코드](../sync.js)가 `https://www.genrank.com`에서 두 경로를 호출합니다.

| 요청 | 게임에 쓰이는 값 |
|---|---|
| `GET /api/v2/runs?language=ko` | 한국어 전국 측정 중 완료된 가장 최근 `week_start`를 찾습니다. 같은 주의 자료가 이미 갖춰져 있으면 재사용합니다. |
| `GET /api/v2/questions/results?slugs=…&language=ko` | [질문 목록](../topics.js)에서 12개씩 요청합니다. 질문과 후보별로 `cells_4w.cells`의 AI별 `mentions`와 `trials`를 각각 합산해 추천 횟수와 전체 답변 수를 구합니다. |

예를 들어 [물가가 낮은 여행지](https://www.genrank.com/ko-kr/q/travel-countries-best-general-4)에서 베트남은 6곳 모두 4회씩, 알바니아는 한 곳에서 4회 나왔습니다. 별이가 알바니아를 고른 첫 선택은 4/24로 기록됩니다. [저사양 노트북용 게임](https://www.genrank.com/ko-kr/q/gaming-pc-best-general-5)에서 1/24인 카드를 둘이 맞히면 [게임 규칙](../public/arcade/party.js)에 따라 100점을 얻습니다. 100점은 THE ONE에서 매긴 점수입니다. 서버에서만 인증하고, 사용자의 선택은 GenRank로 보내지 않습니다.

아래 수치는 2026-12-20 기준입니다. 기준일은 답변을 모은 4주 중 마지막 주가 시작된 날입니다. 자료가 바뀌면 게임과 화면에 표시하는 수도 바뀝니다.

| 집계 단위 | 수치 |
|---|---|
| 질문 | 48개 |
| 질문과 후보의 조합 | 3,285건 중 1회 등장 1,822건, AI 5곳 이상 언급 224건, 한 AI만 3회 이상 언급 116건 |
| 수집용 카드 | 2,386장. 같은 주제에서 질문이 여러 개여도 한 장으로 합칩니다. 주제가 다르면 같은 원 ID도 다른 카드입니다. |
| [친구와 같은 카드 고르기](../findings.js) | 2인용으로 쓸 수 있고 같은 주제에서 답변 24개를 모은 질문이 두 개 이상인 카드 429장. 한 질문 1회와 다른 질문 12회 이상을 모두 만족한 카드 49장(나들이 15장, 영화 19장, PC 게임 9장, 여행 6장) |
| 카드 등급 | UR 1,353 · SSR 111 · SR 491 · R 289 · N 142 |
| 취향 테스트 | 12개 양자택일의 4,096가지 조합에서 24개 코드에 모두 도달 |
| 두 주 상영표 | 영화 조건 816개 조합 중 둘씩은 겹치지만 셋이 겹치지 않는 조합 55개. 첫 사례에서 두 주로 나누는 방법은 62쌍 |

- **취향 테스트**는 두 보기의 추천 비율 차이를 반영해 내 선택이 AI 추천과 얼마나 다른지 보여 줍니다. 고양이를 정할 때는 어떤 질문에서 드문 답을 골랐는지와 어떤 AI가 그 답을 추천했는지도 참고합니다. 다른 고양이와의 비교에는 가능한 답 조합을 같은 비중으로 반영합니다. 친구끼리는 같은 주에 실제로 고른 답을 비교합니다. [계산 근거와 해석](product-review.md)을 참고하세요.
- **도장과 NC**는 서버에서 판정합니다. ‘내 기록’에서 [장르별 도장판](screens/stamps.png)을 펼치면 인원과 시간, 비용, 완료 여부를 보고 바로 시작할 수 있습니다. 시작할 때 500 NC를 받고 6개 달성 시 150 NC, 12개에 희귀 팩 교환권 한 장, 18개에 400 NC, 24개에 1,000 NC와 금색 테두리를 얻습니다. 잔액이 50 NC보다 적으면 하루 한 번 300 NC를 받을 수 있습니다.
- **도감**은 다른 AI는 한 번도 추천하지 않고 특정 AI만 세 번 이상 추천한 질문이 하나라도 있으면 SSR입니다. 그 밖의 카드는 질문별 최대 등장 횟수에 따라 1회 UR, 2~3회 SR, 4~11회 R, 12회 이상 N이 됩니다. 한 장당 확률은 [팩 개봉 화면](https://differ.brian-dev.cloud/arcade/gacha)에서 확인합니다. 중복은 조각으로 바뀌고 100개로 미보유 UR을 받을 수 있습니다.
- **다음 주 예측**은 새 측정 자료가 도착하면 한 번만 정산합니다. 전체 질문이 빠졌거나 분모가 달라 비교할 수 없으면 예치분을 반환합니다. 해당 질문이 정상 집계되고 후보만 빠졌다면 0회로 셉니다. 두 주의 4주 집계에는 공통 3주가 있습니다.
- **약속**은 후보가 같은 이유로 추천된 근거와 함께 보여 줍니다. PC 게임은 확인된 지원 인원을 반영합니다. 실제 영업 여부, 접근성, 연령 등급과 비용은 각 장소·작품의 원문을 확인하세요.
