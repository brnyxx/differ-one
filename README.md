# THE ONE · 남은 한 편

금요일 저녁, 집에서 보려고 영화를 검색했는데 또 본 영화만 나왔다면 **[본 영화의 포스터를 눌러 보세요.](https://differ.brian-dev.cloud/)** GenRank API에 기록된 AI 여섯 곳의 추천에서 한 편을 고릅니다. 어떤 답변에서 골랐는지, 어디서 볼 수 있는지 확인한 뒤 같은 영화로 친구를 초대할 수 있습니다.

**[친구가 보낸 〈살인의 추억〉 초대장 열기](https://differ.brian-dev.cloud/?week=2026-12-27#cut=1z1602stkkbjbbS~050m)** · ‘이미 봤어요’를 누르면 같은 금요일의 〈명량〉으로 답장합니다. [친구가 답장한 과정 보기](#친구가-그-영화도-봤어라고-하면)

**〈살인의 추억〉만 보셨나요?** [첫 추천은 〈하녀〉입니다.](https://differ.brian-dev.cloud/?week=2026-12-27#fri=2027-01-01&titles=살인의-추억) 다른 영화가 궁금하면 ‘4주간 딱 한 번 추천된 영화 보기’를 눌러 보세요. [열두 편 중 한 편](https://differ.brian-dev.cloud/?week=2026-12-27#fri=2027-01-01&titles=살인의-추억&open=돼지가-우물에-빠진-날)이 남는 과정을 볼 수 있습니다.

[한국 영화 명작](https://differ.brian-dev.cloud/) · [가족과 볼 한국 영화](https://differ.brian-dev.cloud/reel/family) · [한국 영화 다섯 편](https://differ.brian-dev.cloud/reel/korean) · [세계 영화 명작](https://differ.brian-dev.cloud/reel/world)

[45초 소개 영상과 한국어 자막](https://differ.brian-dev.cloud/demo/reel) · [촬영 기록](docs/shooting-guide.md) · [촬영 당시 24개 답변의 영화 목록](https://differ.brian-dev.cloud/demo/reel#recording) · [〈기생충〉이 빠진 답변](https://differ.brian-dev.cloud/demo/reel#record-12)

## 로컬 실행

Node.js 22.13 이상에서 서버 환경 변수 `GENRANK_API_KEY`를 설정합니다. [API 키를 발급](https://www.genrank.com/data/api)받은 뒤 저장소 루트에서 아래 명령을 순서대로 실행하고 [localhost:8932](http://localhost:8932)를 엽니다. 별도의 npm 패키지를 설치할 필요가 없습니다.

```sh
npm run sync
npm start
```

## GenRank API

- `GET https://www.genrank.com/api/v2/runs?language=ko`에서 완료된 전국 측정 주를 확인합니다.
- `GET https://www.genrank.com/api/v2/questions/results?slugs=…&language=ko`에서 질문별 집계와 최근 답변을 받습니다.
- `GET https://www.genrank.com/api/v2/questions/{slug}/results?week=YYYY-MM-DD&language=ko`로 빠진 주의 답변을 채웁니다.

[동기화 코드](sync.js)와 [주별 답변 저장 코드](answer-weeks.js)는 서버에서 실행합니다. API 키는 환경 변수나 서버의 키 파일에서만 읽습니다. `DATA_DIR`(기본 `data/`)의 `index.json`과 `answer-weeks.json`을 재사용하며, 새 측정 주가 오면 갱신합니다. 기록이 늦거나 갱신에 실패하면 저장된 주와 안내를 함께 표시합니다.

## 〈기생충〉이 빠진 단 한 번

[12월 특집 열기](https://differ.brian-dev.cloud/?week=2026-12-27#special) · [물음표로 확인하는 그날의 추천](docs/screens/festival-exception.png) · [첫 상영표](https://differ.brian-dev.cloud/?week=2026-12-27#fri=2027-01-01&titles=기생충) · [세 편을 다 봤다면](https://differ.brian-dev.cloud/?week=2026-12-27#fri=2027-01-01&titles=기생충,살인의-추억,올드보이)

[역대 최고의 한국 영화는?](https://www.genrank.com/ko-kr/q/korean-films-all-time-ko)라는 질문에 AI 여섯 곳이 2026년 12월 6일부터 27일까지 매주 한 번씩 답했습니다. 24개 중 23개에 [〈기생충〉](https://www.genrank.com/ko-kr/e/기생충)이 나옵니다. 유일하게 빠진 12월 20일 ChatGPT 답변에 나온 영화는 [〈하녀〉](https://www.genrank.com/ko-kr/e/하녀)와 [〈살인의 추억〉](https://www.genrank.com/ko-kr/e/살인의-추억)입니다.

**한 편은 봉준호 감독이 다시 봤고, 한 편은 직접 만들었습니다.** 봉 감독은 〈기생충〉의 계단 장면을 설명하며 김기영의 〈하녀〉를 다시 봤다고 말했습니다. [칸 기자회견](https://www.khan.co.kr/article/201905221927001)과 [감독 인터뷰](https://www.cultura.co.kr/news/articleView.html?idxno=491)에서 찾은 관람 포인트입니다. GenRank API가 집계한 것은 제목과 언급 기록입니다. 이 답변의 원문에서도 김기영 감독의 1960년작임을 확인했습니다.

두 편 중 4주 동안 덜 나온 〈하녀〉(18회)를 먼저 봅니다. 〈살인의 추억〉은 22회입니다. 첫 주에는 두 편을 놓고 골랐고, 다음 주부터는 앞에 본 영화까지 지운 뒤 한 편만 남은 답변을 찾습니다.

| 첫 화면 | 〈기생충〉을 뺀 결과 | 〈살인의 추억〉과 〈올드보이〉도 뺀 결과 |
|---|---|---|
| ![관람한 영화를 고르는 첫 화면](docs/screens/festival-home.png) | ![기생충이 빠진 답변에서 하녀를 골라 무료 VOD를 찾는다](docs/screens/festival-result.png) | ![시가 여섯째 주에서 첫 주로 바뀐다](docs/screens/festival-rare.png) |

한 가지가 더 있습니다. [〈시〉](https://www.genrank.com/ko-kr/e/시)는 네 번뿐인데, **매주 한 곳씩** 꼬박꼬박 이름을 올렸습니다. 첫 주에는 ChatGPT가, 나머지 세 주에는 구글 AI 개요가 꼽았습니다. 그 네 답변에 공통으로 나온 다른 영화는 〈기생충〉, 〈살인의 추억〉, 〈올드보이〉 세 편입니다. 세 편을 다 지우면 12월 6일 ChatGPT 답변에서 〈시〉만 남습니다.

[PC 첫 화면](docs/screens/festival-desktop.png) · [세 편을 고른 화면](docs/screens/festival-checked.png) · [바로 찾은 한 편](docs/screens/festival-direct.png) · [추천 이유와 횟수](docs/screens/festival-why.png) · [가족 영화 첫 추천](docs/screens/festival-family.png) · [PC 상영표](docs/screens/festival-result-1366.png) · [날짜별 답변](docs/screens/festival-proof.png) · [무료 관람처](docs/screens/festival-provider.png) · [대여 및 구독처](docs/screens/festival-rent.png) · [저장 후 재방문](docs/screens/festival-return-stamped.png)

## 열두 편 중 이 답변에만 나온 한 편

[2026년 12월 13일 구글 AI 개요](https://differ.brian-dev.cloud/demo/reel#record-9)는 [역대 최고의 한국 영화](https://www.genrank.com/ko-kr/q/korean-films-all-time-ko)로 열두 편을 꼽았습니다. 그중 〈살인의 추억〉을 지우면 열한 편이 남습니다. 나머지 23개 답변과 대조하면 〈기생충〉은 22개, 〈하녀〉는 17개, 〈바보들의 행진〉은 한 개에 더 나옵니다. **다른 답변에 한 번도 나오지 않은 영화는 [〈돼지가 우물에 빠진 날〉](https://www.genrank.com/ko-kr/e/돼지가-우물에-빠진-날) 한 편**입니다.

| 빨간 줄 한 편과 회색 줄 열 편 | 나머지 23개 답변과 대조한 결과 | 친구가 받은 초대 |
|---|---|---|
| ![열두 편에서 돼지가 우물에 빠진 날만 남은 화면](docs/screens/festival-unique.png) | ![다른 답변 23개에 나온 횟수와 해당 답변의 날짜 및 AI 이름](docs/screens/festival-unique-proof.png) | ![날짜와 관람처를 보고 함께 볼지 정하는 초대장](docs/screens/festival-unique-invited.png) |

[그날 답변의 열두 편](docs/screens/festival-unique-record.png) · [작품 정보와 홍상수 감독의 데뷔작 소개](https://www.koreafilm.or.kr/cinematheque/programs/PI_01631)

- 빨간 줄은 내가 본 영화, 회색 줄은 다른 답변에도 나온 영화입니다. 회색 줄을 그은 작품은 관람 기록에 넣지 않습니다. [초대받은 사람의 화면](https://differ.brian-dev.cloud/?week=2026-12-27#cut=1z1909utkkbjbbS)에는 보낸 사람의 관람 기록을 표시하지 않습니다.
- [선정 기준](public/reel-model.js)은 같은 질문에 대한 4주간의 답변 24개입니다. 한 답변에 든 영화가 3~12편이고, 내가 본 영화가 하나 이상 포함돼야 합니다. 이 답변에만 등장한 영화가 정확히 한 편이고 아직 보지 않았다면 [집에서 볼 수 있는지](public/reel-discovery.js) 확인해 제안합니다. 4주 집계와 직접 센 횟수가 다르거나 해당 답변의 작품을 모두 확인할 수 없으면 그 답변은 쓰지 않습니다.
- 답변이 여럿이면 내가 본 영화가 많이 포함된 순으로 고릅니다. 그 수가 같으면 내가 본 영화가 앞쪽에 모인 답변, 전체 작품 수가 많은 답변, 최근 답변 순입니다. 첫 영화를 바꾼 뒤에는 앞서 본 영화를 빼고 한 편만 남는 답변이 있을 때까지 다음 금요일을 채웁니다.

## 친구가 “그 영화도 봤어”라고 하면

**제목에 줄을 긋거나 ‘다른 영화로 바꾸기’를 누르세요.** 금요일 약속은 그대로 두고 영화만 바뀝니다. 초대 링크를 받은 친구도 같은 방법으로 다른 영화를 제안할 수 있습니다. 바꿀 때마다 앞서 지운 영화는 후보에서 빠집니다. 잘못 지웠다면 이전 작품을 다시 고르세요.

[12월 27일 자료](https://differ.brian-dev.cloud/?week=2026-12-27)에서 〈기생충〉을 고르면 〈하녀〉가 나옵니다. 이 작품도 봤다면 제목에 선을 그어 보세요.

- 〈기생충〉과 〈하녀〉를 함께 추천한 답변 17개에는 빠짐없이 〈살인의 추억〉도 나옵니다. [12월 13일 ChatGPT](https://differ.brian-dev.cloud/demo/reel#record-6)만 이 세 편을 딱 골랐습니다. 결과의 ‘답변 17개 확인하기’에서 각 답변과 날짜를 대조할 수 있습니다.
- 〈살인의 추억〉에도 줄을 그으면 [12월 20일 네이버 AI 브리핑](https://differ.brian-dev.cloud/demo/reel#record-16)이 추천한 네 편 중 〈명량〉만 남습니다. 같은 초대에 한 번 더 답장하면 〈올드보이〉가 나옵니다.
- 왜 〈명량〉이 먼저 나올까요? 이 세 편을 함께 추천한 답변 17개 중 〈올드보이〉가 나온 건 14개, 〈명량〉이 나온 건 10개입니다. 하지만 〈올드보이〉가 나온 답변에서는 다른 후보도 남습니다. 세 편에 딱 한 편을 더 보탠 답변은 [〈명량〉을 더한 네이버 AI 브리핑](https://differ.brian-dev.cloud/demo/reel#record-16) 하나뿐입니다. 결과 아래에서 답변 17개를 펼쳐 남은 제목을 확인할 수 있습니다.
- 다음 추천을 찾을 때마다 [원본 답변을 대조합니다](public/reel-discovery.js). 매주 AI 여섯 곳의 답변이 한 건씩 있는지 확인하고, 네 주 동안 나온 제목을 모두 비교합니다. 추천 중 한 건이라도 예외가 있으면 ‘빠짐없이’라는 설명을 붙이지 않습니다.

## 한 줄이 다음 금요일의 초대장이 됩니다

[12월 특집](https://differ.brian-dev.cloud/?week=2026-12-27#special)에서 빨간 물음표를 누르면 그날의 영화 두 편과 날짜를 확인할 수 있습니다. ‘〈기생충〉 지워 보기’를 누르거나 그 위에 가로선을 그어 보세요. 그 영화가 나온 23칸에만 같은 선이 그어집니다. ‘친구에게 보낼 초대장 만들기’를 누르면 [두 편을 고른 과정과 관람처](https://differ.brian-dev.cloud/?week=2026-12-27#cut=1z1c00et2tjSTl2)를 친구에게 보낼 수 있습니다. 받은 사람이 이미 본 영화라면 다시 줄을 그어 다른 영화로 답장합니다. 약속 날짜가 지났을 때만 다가오는 금요일로 바뀝니다.

| 한 작품에 그은 선 | 그 작품이 빠진 답변 | 다음 금요일 한 편 |
|---|---|---|
| ![한 칸만 남은 예고편](docs/screens/festival-cut-drawn.png) | ![남은 두 작품과 4주간 나온 횟수](docs/screens/festival-cut-two.png) | ![하녀를 본 뒤 달라진 답변과 영화](docs/screens/festival-cut-stamped.png) |

- [선의 높이 16개](public/reel-pencil.js)를 8글자로 줄입니다. 초대 링크의 `#` 뒤에는 상영일, 공개 답변과 작품의 번호, 장면 종류와 선 모양이 들어갑니다. 다른 영화로 바꾼 초대에는 그 초대에서 지운 영화의 번호도 순서대로 들어갑니다. [예고편](public/reel-cut-art.js)에는 지운 영화 이름이 보입니다. 본 영화 목록 전체, 도장, 원래 좌표와 시각은 전송하지 않습니다. 상영표를 직접 저장하면 그 기기에서 선도 다시 쓸 수 있습니다.
- 첫 재생은 무음입니다. ‘소리 켜기’로 음악과 효과음을 듣습니다. 화면 움직임 줄이기 설정을 켠 기기에서는 재생 버튼을 누르세요. [녹화](public/reel-recording.js)를 지원하면 10초 동안 탭을 열어 두고 720×1280 영상을 MP4 또는 WebM으로 저장할 수 있습니다. 카메라나 마이크를 쓰지 않습니다. 기기에 따라 지원 코덱이 다르므로 다른 사람에게는 링크로 보내는 편이 좋습니다.
- [친구가 받은 초대](docs/screens/festival-guest.png) · [320px에서 본 초대](docs/screens/festival-guest320.png) · [다른 영화 제안](docs/screens/festival-reply.png) · [복사한 답장을 열면](docs/screens/festival-counter.png) · [브라우저 확인 코드](scripts/check-reel-cut.mjs). Playwright가 있는 환경에서 `PW=/path/to/playwright-core node scripts/check-reel.mjs --cut-only --record`를 실행하면 해당 특집의 참여, 영상 저장, 초대와 후속 동작을 확인합니다.

## 내 상영표 만들기

1. 본 영화를 누르거나 제목에 줄을 긋고 ‘금요일에 볼 영화 찾기’를 선택하세요. 목록에 없으면 ‘다른 영화도 고르기’에서 추가합니다. ‘셋 다 안 봤어요’를 누르면 본 영화를 기록하지 않고도 한 편을 추천합니다.
2. 작품 정보와 [보는 곳](docs/reel-sources.md)을 확인하세요. 표시한 시간은 집에서 볼 날짜와 시각입니다. ‘날짜 바꾸기’로 다른 금요일을 고르세요. 실제 가격과 제공 여부는 작품 페이지에서 확인할 수 있습니다.
3. ‘친구에게 보낼 초대장 만들기’를 누르면 10초 예고편이 열립니다. 예고편이 끝나기 전에도 링크를 복사해 대화창에 붙여 넣을 수 있습니다. 링크나 답장을 복사한 뒤 ‘일정 파일 받기’를 누르면 그날 한 편만 담은 달력 파일을 받습니다. 초대받은 사람은 같이 보자는 답장을 복사하거나 같은 날 다른 영화로 답장할 수 있습니다. 사이트가 먼저 메시지를 보내지 않습니다.
4. ‘이 기기에 상영표 저장’을 누르면 같은 브라우저에서 다음에 볼 영화를 바로 찾을 수 있습니다. 미리 본 상영표를 저장해도 관람 기록은 바뀌지 않습니다. 작품을 본 뒤 ‘관람 기록하기’를 누르면 도장이 찍히고 다음 금요일의 영화가 나옵니다. 잘못 눌렀다면 ‘기록 취소’로 되돌리세요.
5. ‘달력 파일 받기’로 내려받는 `.ics` 파일에는 아직 보지 않은 회차만 들어갑니다. 집에서 보는 영화는 한국 시간 오후 8시에, 방문 열람은 운영 시간 확인을 위한 종일 일정으로 표시합니다. ‘티켓 이미지’로 받은 그림에는 관람 도장도 나옵니다.
6. 처음 뺀 영화가 세 편 이하면 주소 길이가 허용하는 한 QR을 넣습니다. QR과 상영표 공유 링크에는 측정 주, 시작일, 처음 뺀 영화와 개막작을 복원하는 정보가 담깁니다. 관람 도장은 보내지 않습니다. 제목과 날짜는 주소의 `#` 뒤에 있어 서버에 전송되지 않습니다. 측정 기록은 32주간 보관하고 소개 영상에 쓰인 주는 따로 보관합니다.

## 매주 한 편을 고르는 법

- [첫 화면의 세 편](public/reel-model.js)은 같은 답변에 네 편이 나온 경우 중 덜 언급된 한 편을 가리고 나머지를 지우면 실제로 그 영화가 남는지 확인해 정합니다. 세 편이 함께 나온 횟수와 언급 빈도도 봅니다. 해당 기록이 없으면 자주 나온 세 편을 보여 줍니다. 처음부터 본 영화를 고르지 않으면 작품 정보와 보는 곳을 확인한 영화 중 가장 많이 언급된 작품을 먼저 보여 줍니다.
- [상영표 계산](public/reel-model.js)은 답변을 합치지 않습니다. 본 영화가 하나 이상 들어 있고 한 편만 남은 답변 중 겹치는 작품이 많은 순, 남은 영화가 드물게 나온 순, 최신순, 같은 주라면 화면의 AI 순서로 고릅니다.
- 한 편으로 좁혀지지 않으면 [개막작 선정](public/reel-discovery.js)으로 첫 영화를 고릅니다. 시작 작품이 단 한 답변에만 빠졌고 그 답변의 작품을 모두 확인할 수 있으면 그 안에서 고릅니다. 첫 화면에서 한두 편을 골랐을 때 세 영화에 한 편만 더 나온 답변이 하나뿐이고 그 한 편이 매주 한 번씩 세 영화와 함께 나왔다면 그 작품부터 봅니다. [〈올드보이〉만 본 사람의 예](https://differ.brian-dev.cloud/?week=2026-12-27#fri=2027-01-01&titles=올드보이&open=시)처럼 본 영화만 지우고 〈시〉를 먼저 제안합니다. 다른 두 작품을 봤다고 가정하지 않습니다. 그 밖에는 본 영화와 많이 겹치고 남은 제목이 적은 답변을 먼저 봅니다. 후보가 여럿이면 4주간 언급이 적은 작품을 우선합니다. 관람처가 미확인인 제목은 지워서 한 편으로 만들지 않습니다.
- [12월 특집](https://differ.brian-dev.cloud/?week=2026-12-27)의 한국 영화 23편을 하나씩 선택하면 모두 상영표가 나오고 첫 영화는 18가지입니다. 측정이 달라지면 답변과 상영표도 달라집니다. 주별 기록과 4주 합계가 다르면 사용하지 않습니다.
- [〈살인의 추억〉 한 편만 본 경우](https://differ.brian-dev.cloud/?week=2026-12-27#fri=2027-01-01&titles=살인의-추억)에는 12월 20일 ChatGPT 답변에서 〈하녀〉 한 편만 남습니다. ‘답변 하나만 빼도 상영표가 달라질까요?’를 열고 이 답변을 제외하면 일곱 편이 모두 사라집니다. 이때 동점 처리에 쓰는 원래의 4주 집계는 유지합니다.

<details>
<summary>영화 세 편을 이미 본 경우와 이전 콘텐츠</summary>

## 18번 나온 〈하녀〉 대신 4번 나온 〈시〉가 남은 이유

[역대 최고의 한국 영화는?](https://www.genrank.com/ko-kr/q/korean-films-all-time-ko)라는 질문에 보낸 2026년 12월 6일부터 27일까지 네 주의 답변입니다. 여섯 AI가 네 번씩 답했습니다. 횟수는 한 작품이 나온 답변 수입니다.

| ChatGPT 측정 주 | [기생충](https://www.genrank.com/ko-kr/e/기생충) | [살인의 추억](https://www.genrank.com/ko-kr/e/살인의-추억) | [올드보이](https://www.genrank.com/ko-kr/e/올드보이) | 함께 나온 영화 |
|---|---|---|---|---|
| 12월 27일 | ○ | ○ | ○ | 없음 |
| 12월 13일 | ○ | ○ | — | [하녀](https://www.genrank.com/ko-kr/e/하녀) |
| 12월 6일 | ○ | ○ | ○ | [시](https://www.genrank.com/ko-kr/e/시) |

24개 중 18개 답변에 이 세 편이 모두 나옵니다. 이 세 편에 다른 영화가 **딱 한 편만** 더 나온 건 12월 6일 ChatGPT 답변 하나입니다. 〈기생충〉과 〈살인의 추억〉만 본 사람에게는 12월 13일의 〈하녀〉가 남습니다. [가족 영화](https://www.genrank.com/ko-kr/q/film-korean-best-general-6)에서는 Gemini가 12월 27일에 고른 다섯 편을 12월 20일 목록에서 지우면 24개 답변 중 단 한 번 나온 [라디오 스타](https://www.genrank.com/ko-kr/e/라디오-스타-영화)가 남습니다.

- [이전 버전의 첫 목록 선정](reel.js)에서는 질문과 원하는 길이만 정합니다. 같은 질문에 같은 AI가 답한 두 주 중 한 편만 다른 경우를 우선합니다. 제목 순서는 따지지 않습니다.
- [본 영화 지우기](public/reel-engine.js)는 24개 답변 각각에서 본 영화를 지웁니다. 한 편만 남은 답변 중 본 영화와 많이 겹치는 답변, 남은 영화가 드물게 나온 답변, 최근 답변 순으로 고릅니다. 그래도 같으면 화면의 서비스 순서를 따릅니다. 결과 아래 의자를 누르면 원래 목록을 볼 수 있습니다.
- 주별 응답과 4주 집계가 어긋나면 해당 질문은 사용하지 않습니다. [작품과 관람처](docs/reel-sources.md)를 확인하지 못한 제목이 남아 있는 답변도 고르지 않습니다. 한 편으로 좁혀지지 않으면 실제로 남은 목록을 보여 줍니다. 영화 소개와 삽화는 직접 만들었습니다.
- [본 영화 기록](public/reel.js)은 결과를 열 때 이 기기의 브라우저에 저장합니다. 다음 주에도 같은 기기에서 이어서 고를 수 있습니다. 오른쪽 위 ‘본 영화’에서 한 편씩 또는 전부 지울 수 있습니다. 결과 링크를 공유하면 표시한 제목이 링크의 `#reel=` 뒤에 들어갑니다. 받는 사람의 기록은 바뀌지 않습니다.

| 본 영화 고르기 | 한 편이 남은 이유 | 의자 하나가 답변 하나 |
|---|---|---|
| ![한국 영화 세 편과 영화별 삽화](docs/screens/reel-start.png) | ![12월 6일에 더 나온 영화 시](docs/screens/reel-result.png) | ![날짜와 AI별 24개 원본 목록 확인](docs/screens/reel-evidence.png) |

## 이전 콘텐츠

[영화 편지 쓰기](https://differ.brian-dev.cloud/ticket) · [30초 영상과 대본](https://differ.brian-dev.cloud/demo/ticket) · [편지함](https://differ.brian-dev.cloud/ticket/mail) · [오늘의 영화 퀴즈](https://differ.brian-dev.cloud/arcade)

“요즘 잠을 설쳐.” 그 말이 마음에 남은 날, 친구에게 어떤 영화를 권할까요? **친구가 좋아할 질문을 고르면 두 편 중 AI 답변에 더 자주 나온 영화가 편지에 실립니다.** 한 줄을 써서 링크를 보내세요. 친구는 제목을 보기 전에 자기 쪽을 고를 수 있습니다. 답장이 오면 두 문장을 한 장으로 저장합니다.

## 질문이 바뀌면 영화도 바뀔까요?

2026년 12월 6·13·20·27일 측정 주의 답변입니다. 질문마다 AI 여섯 곳에서 네 번씩 총 24개입니다. 한 답변에 여러 영화가 나올 수 있습니다.

| 질문 원문 | [러브레터](https://www.genrank.com/ko-kr/e/러브레터-1995년-영화) | [바닷마을 다이어리](https://www.genrank.com/ko-kr/e/바닷마을-다이어리) |
|---|---:|---:|
| [일본 멜로 영화 추천해 줘](https://www.genrank.com/ko-kr/q/film-japanese-best-general-2) | **24** | 2 |
| [잔잔하고 따뜻한 일본 영화 추천해 줘](https://www.genrank.com/ko-kr/q/film-japanese-best-general) | 3 | **21** |

[이 두 편](https://differ.brian-dev.cloud/ticket/cf00525d5e535965)은 35쌍 중 유일하게 여섯 곳 모두 더 자주 언급한 영화가 바뀌었습니다. 그런데 [클라우스와 늑대아이](https://differ.brian-dev.cloud/ticket/b022fee878e19c3f)는 합계가 **10 대 1에서 8 대 13**으로 뒤집혀도 개별 AI에서는 한 곳도 역전되지 않았습니다. [첫 질문에서 두 영화를 언급하지 않은 세 곳을 빼 보세요.](https://differ.brian-dev.cloud/ticket/b022fee878e19c3f#mt-detail) 두 번째 질문도 〈클라우스〉가 7 대 3으로 앞섭니다. [원자료와 계산](docs/movie-letter.md)에서 두 사례의 48개 숫자를 대조할 수 있습니다.

| 친구가 좋아할 쪽을 고르기 | 친구가 제목을 보기 전 | 두 사람이 다르게 골랐을 때 |
|---|---|---|
| [![질문에 따라 달라지는 두 영화](docs/screens/ticket-turn-390.webp)](https://differ.brian-dev.cloud/ticket) | ![편지 개봉 또는 선택 건너뛰기](docs/screens/letter-sealed.webp) | ![서로 다른 영화와 보낸 한 줄](docs/screens/letter-different.webp) |

[처음 화면](docs/screens/ticket-front-390.webp) · [320px](docs/screens/ticket-turn-320.webp) · [데스크톱](docs/screens/ticket-front-1366.webp) · [한 줄 쓰기](docs/screens/letter-compose.webp) · [링크 보내기](docs/screens/letter-link.webp) · [같은 쪽을 고른 경우](docs/screens/letter-received.webp) · [답장](docs/screens/letter-return.webp) · [저장한 이미지](docs/screens/letter-keepsake.webp)

링크를 받은 친구는 선택 없이 바로 읽을 수 있습니다. 어느 쪽을 골랐는지는 답장을 보낼 때만 전달됩니다. ‘선택 빼기’를 누르면 [글만 보냅니다](docs/screens/letter-reply-only.webp). 링크를 아는 사람은 누구나 보낸 글을 읽을 수 있고, 한 명만 답장을 보낼 수 있습니다. 편지는 링크 생성 후 14일간 열립니다. 답장을 확인하려면 쓰던 브라우저에서 편지함을 엽니다. 사진은 브라우저에서 만들며, 답장까지 담긴 사진에서는 초대용 QR을 뺍니다.

## 세 영화 모두 열 번씩 추천됐다면?

영화 얘기를 하던 단체 대화방에 [오늘의 문제](https://differ.brian-dev.cloud/arcade)를 보내 보세요. 친구가 답하면 서로 고른 영화를 비교합니다. **방금 내가 틀린 답이 정답이 되는 문제**를 찾아 친구에게 되물을 수도 있습니다. 세 보기는 그대로 두고 실제 GenRank 답변에서 함께 나온 영화 한 편만 바꿉니다.

[46초 소개 영상](https://differ.brian-dev.cloud/demo) · [이 문제 풀기](https://differ.brian-dev.cloud/film/기적?week=2026-12-27) · [문제 만들기](https://differ.brian-dev.cloud/film) · [24개 게임](https://differ.brian-dev.cloud/#games) · [사용 방법](https://differ.brian-dev.cloud/about)

[가족과 볼 한국 영화](https://www.genrank.com/ko-kr/q/film-korean-best-general-6)를 묻고 AI 여섯 곳이 4주간 내놓은 답변 24개에서 [기적](https://www.genrank.com/ko-kr/e/기적)은 다섯 번 나왔습니다. 이 다섯 답변에서 세 영화의 등장 횟수를 다시 세면 차이가 보입니다.

| 2026-12-06 ~ 2026-12-27 측정 주 | 전체 24개 | 기적과 함께 | 그 답변을 쓴 AI와 측정 주 |
|---|---:|---:|---|
| [7번방의 선물](https://www.genrank.com/ko-kr/e/7번방의-선물) | 10회 | 0회 | 해당 없음 |
| [리틀 포레스트](https://www.genrank.com/ko-kr/e/리틀-포레스트) | 10회 | 1회 | ChatGPT 12월 20일 |
| [수상한 그녀](https://www.genrank.com/ko-kr/e/수상한-그녀) | 10회 | 3회 | 구글 AI 개요 12월 13일, 20일, 27일 |

### 틀린 답을 다음 문제로 보내기

보기 세 편은 그대로 두고 [〈말모이〉](https://www.genrank.com/ko-kr/e/말모이)와 함께 나온 횟수를 세면 순서대로 **0·0·1회**입니다. 12월 27일 구글 AI 개요에서만 〈수상한 그녀〉가 같이 나왔습니다. [〈담보〉](https://www.genrank.com/ko-kr/e/담보)라면 **1·2·3회**로 바뀝니다. 〈7번방의 선물〉과 함께 나온 한 번은 같은 날 네이버 AI 브리핑의 답변입니다. 모두 같은 가족 영화 질문의 24개 답변에서 확인할 수 있습니다.

| 오늘의 문제 | 답을 고른 친구의 화면 | 세 번 주고받은 결과 |
|---|---|---|
| ![첫 화면에서 영화 하나 고르기](public/arcade/guide-film.webp) | ![나와 친구가 고른 답, 다음 문제로 답장하기](public/arcade/guide-proof.webp) | ![같은 보기 세 편이 차례로 정답이 된 기록](public/arcade/guide-votes.webp) |

390px 브라우저 두 개로 링크를 주고받은 시연입니다. [답장 미리보기](docs/screens/film-reply.webp) · [도착한 답장](docs/screens/film-inbox.webp) · [주고받은 세 문제 이미지](docs/screens/film-three.webp) · [320px](docs/screens/film-320.webp) · [데스크톱](docs/screens/film-1366.webp) · [직접 단서를 찾는 화면](docs/screens/film-clue.webp)

- 오늘의 문제는 한국 시각 자정에 바뀝니다. 이 브라우저에 마지막으로 푼 문제와 연속 참여일을 저장합니다.
- 12개 질문의 288개 답변을 확인한 주에는 영화 411편으로 4,042개 문제를 만들었습니다. 세 보기의 전체 추천 수는 같고 함께 나온 수만 0회, 1회, 2회 이상으로 갈리는 문제는 294개입니다. 플랫폼, 시리즈 전체, 같은 작품으로 보이는 별칭과 제목이 불분명한 항목은 새 문제에서 제외합니다. 이미 보낸 초대의 출처는 그대로 보존합니다.
- **친구와 답 비교하기**를 누르고 링크를 보내면, 상대가 답한 뒤 내가 고른 영화가 상대에게 보입니다. 출제자의 답은 득표수에서 뺍니다. 내 답 없이 보내려면 [다른 영화로 문제 내기](https://differ.brian-dev.cloud/film)에서 제목이나 초성을 검색하세요.
- 초대받은 사람이 답을 고르고 **친구에게 새 문제로 답장하기**를 누르면 두 문제의 근거를 먼저 비교합니다. ‘이 문제로 답장 보내기’를 눌러야 [출제한 브라우저의 오락실](docs/screens/film-return.webp)에 새 문제가 도착합니다. 앱 밖으로 알림을 보내지 않습니다.
- 같은 질문의 같은 24개 답변에서 아직 정답이 되지 않은 보기 하나만 새 정답이 될 때 이어집니다. 2026-12-27 기준 생성한 4,042개 중 3,190개는 세 편 모두를 차례로 정답으로 만들 수 있습니다. [원래 정답과 측정 기록](film-quiz.js)은 바뀌지 않습니다. 세 문제를 모두 주고받으면 별도의 이미지로 저장할 수 있습니다. 이미지에는 선택이나 참여 링크를 넣지 않고 QR로 질문 원문을 연결합니다.
- 옆에 있는 친구에게는 ‘QR 초대장’을 열어 보여 주세요. 정답과 득표수는 가리고 문제와 보기만 표시합니다. ‘초대장 저장’으로 받은 이미지에는 친구용 주소와 참여 기한이 들어갑니다. QR을 받은 사람은 누구나 답할 수 있습니다.
- [〈기적〉 공개 문제 이미지](public/share/film-quiz.png)는 영상 속 공개 문제로 연결됩니다. 친구들의 표를 집계하지 않습니다.
- ‘이어 풀기’에서는 정답이 다음 문제의 기준 영화가 됩니다. 이미 지나온 영화나 이번 주 다른 날의 문제는 건너뛰고 ‘한 문제 더’로 이어집니다. 한 바퀴에 같은 기준 영화가 두 번 나오지 않습니다. 공개 문제는 다시 풀 수 있고, 초대받은 문제는 처음 고른 답만 집계합니다.
- 측정 주, 질문, AI가 모두 같은 답변 안에서 `role=answer`인 두 작품을 찾습니다. [문제 생성 코드](film-quiz.js)는 같은 영화가 여러 번 등장해도 한 번만 세고, 서비스별 횟수가 `cells_4w`와 맞는 작품만 씁니다. 처음 동기화할 때는 지난 측정 주를 한 번에 최대 12건씩 보충합니다. 아직 문제가 나오지 않으면 다음 갱신을 기다리거나 `npm run sync`를 다시 실행합니다.
- `POST /api/film`이 문제를 만들고 `/film/share/{id}`가 친구에게 보낼 주소입니다. 출제자와 참가자 권한은 브라우저에 따로 저장합니다. 참가자마다 키를 발급한 브라우저에서 한 번만 답할 수 있습니다. 다른 브라우저로 다시 답할 수 있으므로 투표 수가 고유한 사람 수와 같지는 않을 수 있습니다. 정답과 집계는 문제를 냈거나 답을 보낸 사람에게만 보냅니다. 문제마다 14일 후 또는 출제자가 종료할 때 삭제합니다. 한 문제를 닫아도 독립적으로 보낸 다른 문제는 유지하되 두 문제 사이의 연결은 해제합니다.

[출품작 64건의 기능과 결과 비교](docs/contest-comparison.md) · [같은 14개 답변에 등장한 다섯 영화와 두 가지 재배치 실험](docs/film-observations.md)

## 친구와 할 PC 게임과 역할 고르기

[2인 게임 시작](https://differ.brian-dev.cloud/duo/start) · [두 게임을 비교한 화면](docs/screens/duo-start-1366.webp) · [기념 엽서가 만들어지는 과정](https://differ.brian-dev.cloud/about#duo-guide)

### 여섯 AI가 모두 더 자주 추천한 게임이 바뀌었습니다

| GenRank.com 원문 · 2026-12-27 기준 | [마인크래프트](https://www.genrank.com/ko-kr/e/마인크래프트) | [스타듀 밸리](https://www.genrank.com/ko-kr/e/stardew-valley-2) |
|---|---:|---:|
| [역대 최고의 PC 게임](https://www.genrank.com/ko-kr/q/pc-games-all-time-ko) | 18회 | 3회 |
| [저사양 노트북](https://www.genrank.com/ko-kr/q/gaming-pc-best-general-5) | 1회 | 22회 |

[직접 조건 바꾸기](https://differ.brian-dev.cloud/duo/마인크래프트/stardew-valley-2#condition) · [AI별 원자료와 계산](https://differ.brian-dev.cloud/duo/마인크래프트/stardew-valley-2#why) · [휴대폰의 수치 비교](docs/screens/duo-proof-390.webp) · [데스크톱의 두 질문](docs/screens/duo-choose-1366.webp)

[공식 인원 정보](match.js)에서 함께할 수 있는 PC 게임만 남깁니다. 두 게임이 모두 실제로 나온 질문이 두 개 이상이고, 각 질문에서 AI 여섯 곳이 4주간 답한 24개 기록을 비교할 수 있어야 합니다. [게임 쌍별 계산](duo.js)에서 한 쌍은 한 번만 셉니다.

- **74쌍 중 39쌍**은 두 질문에서 더 많이 언급된 게임이 달랐습니다.
- **3쌍**은 AI 여섯 곳에서 각각 더 많이 언급한 게임도 전부 바뀌었습니다. 한 곳이라도 동률이면 제외합니다. [세 조합과 집계 기준](https://differ.brian-dev.cloud/duo#pairs)
- **겉으로 같은 3회와 1회**도 달랐습니다. 마인크래프트를 [친구와 함께](https://www.genrank.com/ko-kr/q/gaming-pc-best-general-2)와 [저사양 노트북](https://www.genrank.com/ko-kr/q/gaming-pc-best-general-5) 두 질문에 모두 추천한 곳은 12월 20일 기준 구글 AI 개요 한 곳, 27일 기준 0곳입니다. 4주씩 모은 두 기록은 3주가 겹칩니다. [주별 근거](https://differ.brian-dev.cloud/duo#weekly) · [촬영 화면](docs/screens/duo-weekly-390.webp)

한 답변에 두 게임이 함께 나올 수 있습니다. 추천 횟수만으로 실제 성능과 인기를 단정할 수 없습니다. 게임 구매와 기기 사양 확인, 실제 플레이는 해당 게임에서 합니다. [미션과 역할](public/arcade/duo-missions.js)은 THE ONE이 직접 썼습니다.

### 어떻게 해 보나요?

1. [2인 게임](https://differ.brian-dev.cloud/duo/start)에서 친구의 말을 골라 게임과 미션을 봅니다. ‘바꾸기’로 [두 게임](https://differ.brian-dev.cloud/duo)을 직접 고를 수도 있습니다. 동률이면 하나를 고릅니다.
2. 내가 맡을 일을 고른 뒤 시간을 정하고 초대장을 만듭니다. 다른 브라우저로 링크를 열고 수락하면 서로 다른 역할이 적힌 일정 파일을 받습니다.
3. 각자 게임을 마치고 완료를 누릅니다. [한 명이 먼저 끝났을 때](docs/screens/duo-half.webp)와 [둘 다 끝났을 때](public/arcade/guide-complete.webp)를 비교해 보세요. 집 한 채는 AI 한 곳, 창문 한 칸은 답변 하나입니다. 엽서의 QR을 찍으면 처음 보는 사람도 같은 질문과 두 게임에서 시작합니다.

[질문 목록](topics.js)에서 슬러그를 12개씩 요청합니다. 전국 집계가 끝난 가장 최근 주의 `cells_4w.cells`에서 `mentions`와 `trials`를 서비스별로 합산합니다. [원문 링크](https://differ.brian-dev.cloud/topics)와 화면의 기준일은 해당 집계의 마지막 측정 주를 가리킵니다. [기획 검토](docs/product-review.md) · [서비스 비교](docs/benchmark.md)

</details>

## 실행 환경과 장애 대응

키를 파일로 보관할 때는 `data/genrank.key` 또는 `KEY_FILE`에 지정한 서버 전용 파일을 사용하고 권한을 `600`으로 제한합니다. `DATA_DIR`은 저장할 경로, `PORT`는 수신 포트, `SITE_ORIGIN`은 브라우저에서 여는 주소입니다. 기본값은 각각 `data`, `8932`, `http://localhost:8932`입니다.

운영 서버는 6시간마다 새 측정 주를 확인하고 필요한 질문이 모두 도착했을 때만 저장된 자료를 교체합니다. 같은 주에 다시 동기화할 때는 `npm run sync -- --force`를 실행하고 서버를 재시작합니다. 느린 갱신과 실패를 구분해 [상태](https://differ.brian-dev.cloud/api/health)와 화면에 안내합니다. 저장된 자료로 계속 이용할 수 있고, 첫 자료도 없으면 HTTP 503과 재시도 안내를 제공합니다. 비교할 기록이 부족하면 다른 게임으로 안내합니다.

## 검사와 공유 이미지

`npm test`에는 실제 측정 파일을 읽는 검사도 있습니다. 로컬 기본 경로 `data/index.json`을 준비해 둡니다. 이 파일이 있으면 검사 자체에는 API 키가 필요 없습니다.

```sh
npm test
node scripts/verify-findings.mjs
```

브라우저 검사는 미리 설치한 Playwright Core와 Chromium을 사용합니다. `PW`에 모듈 경로, `CHROME`에 브라우저 실행 파일 경로를 지정할 수 있습니다. 임시 메모리 DB를 사용해 운영 기록에 영향을 주지 않습니다. 각 명령은 별도로 실행합니다.

```sh
node scripts/check-reel.mjs
node scripts/check-reel.mjs --webkit
node scripts/reel-covers.mjs
node scripts/verify-arcade.mjs
node scripts/verify-journey.mjs
node scripts/share-cards.mjs --lettering
node scripts/ticket-covers.mjs
node scripts/verify-findings.mjs --cards
node scripts/verify-findings.mjs --cards --simulate-refresh
```

- `verify-arcade.mjs`의 `QA_PART`는 `covers,ticket,mail,film,filmEvidence,filmTabs,filmReplies,filmLetters,duo,scoreCards,scoreArchive,measurements,guides,library,discovery,onboarding,compare,legacy,puzzles,market,party,layouts`에서 하나 이상을 선택합니다. `QA_PATH`로 레이아웃을 검사할 경로를 더 좁힐 수 있습니다. `verify-journey.mjs`는 약속의 저장, 투표, 일정, 이동과 오류 복구를 확인합니다. `QA_PART=filmorder`로 영상에서 두 영화의 상영표로 이어지는 경로를 확인합니다. `QA_PART=movie`로 세 영상의 재생, 장면 이동, 자막, 화면 크기만 검사할 수 있습니다. `QA_SKIP_VIDEO=1`은 영상 검사를 건너뜁니다. 별도로 설치한 WebKit은 두 스크립트에서 `--webkit`으로 선택합니다. WebKit에서는 Playwright가 화면을 저장하며 스타일 태그를 삽입하므로 화면 크기와 동작, 오류를 검사하고 스크린샷은 Chromium으로 저장합니다.
- `QA_PART=ticket,mail node scripts/verify-arcade.mjs`로 두 질문의 전환과 제목 숨김, 선택 없이 읽기, 취향이 같은 답장과 다른 답장, 저장·취소·삭제 및 제삼자 접근을 확인합니다.
- `QA_PART=film,filmTabs,filmReplies,filmLetters node scripts/verify-arcade.mjs`로 단서 읽기, 초대와 응답, QR 확대와 이미지 저장, 세 문제 주고받기, 미리 보이는 정답이나 다른 참여자에게 전달되는 답장이 없는지, 두 탭의 중복 투표와 저장 공간 차단 안내를 확인합니다. WebKit에서는 끝에 `--webkit`을 붙입니다.
- `QA_PART=scoreCards,scoreArchive node scripts/verify-arcade.mjs`로 320·390·768·1366px에서 카드 바꾸기, 원문 링크, 점수 설명과 게임 시작, 카드별 기록까지 확인합니다. 촬영 주의 비교표와 현재 게임의 측정 주가 다를 때와 자료 보관 기간이 지났을 때도 확인합니다. `verify-findings.mjs`는 브라우저에 전달하는 게임 카드로 다시 집계하고 모든 비교 행의 원문 주소와 점수를 검증합니다.
- `node scripts/cover-variants.mjs`는 원본 표지가 바뀔 때만 실행합니다. `cwebp`가 필요하며, 일반 실행과 배포에는 저장소의 WebP 파일을 씁니다.
- `share-cards.mjs`는 `DATA_DIR/cards`에 공유 이미지와 글자 자료를 만듭니다. `--missing`으로 새 그림만 만들 수 있습니다. `ticket-covers.mjs`는 영화 편지용 공개 표지와 개인 정보가 없는 봉투를 따로 만듭니다. `--duo`로 홈과 미션 선택 화면용 1200×630 그림만 내보냅니다. `--fallbacks`를 추가하면 `public/share`의 기본 그림도 바뀝니다. 배포 시 생성한 `cards` 폴더와 글자 자료를 서버의 데이터 디렉터리에 반영합니다. 이후 새 후보는 첫 페이지 요청 때 제목이 등록되고 공유 이미지 요청 때 서버가 그림을 생성합니다.
- 2026-12-27 자료의 [사이트맵](https://differ.brian-dev.cloud/sitemap.xml)에는 영화 편지 첫 화면과 영화 35쌍, 소개 영상을 포함해 공개 페이지가 3,005개 있습니다. 제목, 설명, 공유 이미지와 원문 링크를 검사합니다. 편지함과 개인 편지 주소는 제외합니다. 다음 주 자료를 불러오는 모의 검사는 메모리에서 자료를 바꾸고 원본은 유지합니다.

## 운영과 공유 범위

- `POST /api/duo`에서 서버가 두 게임과 질문, 측정 주를 다시 확인합니다. 예전 엽서로 다시 하려면 해당 주의 공개 기록에서 게임과 질문이 일치해야 합니다. 한 명만 초대를 수락할 수 있고 각자 자기 역할만 완료하거나 되돌립니다. 기존 브라우저로 오락실을 열면 초대와 완료한 엽서를 다시 볼 수 있습니다. 초대장은 21일간 보관하고 만든 사람이 먼저 지울 수 있습니다.
- 초대 링크와 일정 파일에는 약속이 담깁니다. 메모는 링크를 가진 사람에게 보입니다. 엽서에는 코드, 참여 권한, 약속 시간과 메모가 없습니다. QR은 같은 주의 공개 게임과 질문에만 연결됩니다. 초대가 사라져도 공개 자료를 보관하는 동안에는 열립니다. 오락실의 일반 공개 기록은 4주 전까지, 대표 영상의 QR에 필요한 측정 주는 별도로 보관합니다.
- `/api/arcade/pack`은 측정 자료별로 한 번 만든 압축 팩입니다. 개인 기록은 별도 JSON 응답으로 받습니다. 로비에서는 각 게임의 구현과 팩을 미리 불러오지 않습니다.
- 브라우저의 `theone:pass:1`에는 무작위로 만든 식별자와 게임 기록이 저장됩니다. 서버에는 식별자의 해시와 진행 기록을 보관합니다. 게임 책갈피는 이 브라우저에만 남습니다. 약속을 잡으려고 저장한 장소와 작품은 고른 질문과 함께 서버에 보관합니다. 브라우저의 사이트 데이터를 삭제하면 참여 권한을 복구할 수 없습니다.
- 결과 공유 링크에는 12개의 선택이 포함됩니다. 저장한 이미지의 QR 코드는 캐릭터 소개로 연결됩니다. 새로고침을 대비해 답을 이 탭의 방문 기록에 남깁니다. 혼자 풀던 답은 같은 탭에서만 이어 풀 수 있도록 세션 저장소에 두고, 끝내거나 처음부터 다시 시작하면 삭제합니다. 친구 비교는 이 탭에서만 진행하며 상대의 답을 내 공유 주소에 붙이지 않습니다. 게임 초대 링크와 약속 초대 코드는 함께할 사람에게만 보냅니다. 결과 카드에는 방 코드, 개인별 투표와 참여 권한을 넣지 않습니다.
- 온라인 모임은 기본 7일입니다. 두 약속을 확정한 모임은 합의한 날부터 21일간 유지하며 둘째 약속이 더 늦으면 끝난 다음 날까지 연장합니다. 저장해 둔 두 약속은 [내 모임](https://differ.brian-dev.cloud/mine)에서 개별 삭제할 수 있습니다. 시간 포함 공유는 받은 사람이 일정도 볼 수 있습니다.
- 단일 서버 프로세스에서 SQLite 트랜잭션과 요청 ID를 사용해 중복 보상과 표의 중복 반영을 막습니다. 배포 시 데이터 디렉터리, API 키와 기존 DB를 코드에서 분리합니다. 운영 DB 백업에는 SQLite 온라인 백업을 사용합니다.
- 이전 10문항 결과와 `/weekend`, `/new`, `/join`, `/r/:code`, `/try/*`, `/discover`, `/q/*`, `/e/*` 주소를 유지합니다. `/demo/ticket`에서 영화 편지, `/demo`에서 영화 퀴즈, `/demo/duo`에서 2인 미션, `/demo/arcade`와 `/demo/short`에서 카드 게임, `/demo/night`에서 가족 영화 편을 볼 수 있습니다.
- 내가 제안한 후보가 첫 번째가 아니고 아직 표를 받지 않았다면 약속 투표 화면에서 바로 열 수 있습니다. 누군가 투표한 후보는 모든 참여자가 동의 수를 눌러 볼 수 있습니다. 투표 전에는 다른 사람의 제안 때문에 내 목록이 바뀌지 않습니다.

## 구현 위치

| 영역 | 주요 파일 |
|---|---|
| 남은 한 편 | `reel.js`, `reel-pages.js`, `reel-records.js`, `public/reel*.js`, `public/reel*.css` |
| 영화 퀴즈 | `answer-weeks.js`, `film-quiz.js`, `film-quiz-store.js`, `film-pages.js`, `public/arcade/film.js` |
| PC 게임과 역할 고르기 | `duo.js`, `duo-pages.js`, `duo-store.js`, `public/arcade/duo.js`, `public/arcade/town.js` |
| 질문과 원자료, 통계 팩 | `topics.js`, `sync.js`, `match.js`, `arcade-pack.js`, `public/arcade/data.js` |
| 취향 테스트와 친구 비교 | `diagnosis.js`, `diagnosis-classic.js`, `public/quiz.js` |
| 화면 구성 | `arcade-pages.js`, `public/arcade.css`, [daisyUI 5.8.3](https://daisyui.com/components/) 컴포넌트와 [Lucide](https://lucide.dev/icons/) 아이콘의 [라이선스](public/vendor/licenses.txt) |
| 게임과 패스 | `arcade-store.js`, `arcade-puzzles.js`, `arcade-market.js`, `arcade-party.js`, `public/arcade/` |
| 제안과 일정 | `rooms.js`, `findings.js`, `public/bill.js`, `public/program.js`, `public/appointment.js` |
| 서버 렌더링과 공유 | `server.js`, `pages.js`, `arcade-pages.js`, `social.js`, `scripts/share-cards.mjs` |

[측정 자료와 제작 도구](https://differ.brian-dev.cloud/about#credits) · [글꼴 라이선스](public/pretendard-license.txt) · [공개 범위와 보관 안내](https://differ.brian-dev.cloud/about#privacy)
