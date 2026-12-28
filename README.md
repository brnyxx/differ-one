# THE ONE · 둘이 밝히는 마을

“토요일에 마인크래프트 할까?” “근데 내 노트북, 좀 오래됐는데.” [THE ONE](https://differ.brian-dev.cloud/)은 친구의 말에 맞는 GenRank 답변에서 둘이 할 PC 게임을 고르고, 두 사람이 미션을 마치면 실제 추천 횟수만큼 창문에 불이 켜지는 엽서를 만듭니다.

## 로컬 실행

Node.js 22.13 이상에서 서버에 `GENRANK_API_KEY`를 설정합니다. [키 발급](https://www.genrank.com/data/api) 후 저장소 루트에서 실행하고 [localhost:8932](http://localhost:8932)를 엽니다. 실행용 npm 의존성은 없습니다.

```sh
npm run sync
npm start
```

## GenRank API에서 게임까지

[서버가 호출하는 API](sync.js)는 두 개입니다.

- `GET https://www.genrank.com/api/v2/runs?language=ko`
- `GET https://www.genrank.com/api/v2/questions/results?slugs=…&language=ko`

[46초 소개 영상 · 왜 두 칸만 꺼졌을까?](https://differ.brian-dev.cloud/demo) · [영상 속 두 사람의 미션](https://differ.brian-dev.cloud/play/2026-12-27/1797fc98b0f33c04) · [질문을 바꿔 보는 첫 화면](https://differ.brian-dev.cloud/)

| [친구의 말 고르기](https://differ.brian-dev.cloud/) | [역할과 시간 정하기](https://differ.brian-dev.cloud/duo/마인크래프트/stardew-valley-2) | [함께 완성한 엽서](https://differ.brian-dev.cloud/about#duo-guide) |
|---|---|---|
| ![첫 화면](public/arcade/guide-start.webp) | ![두 역할을 나누는 초대장](public/arcade/guide-choose.webp) | ![추천 22번이 창문 22칸으로](public/arcade/guide-complete.webp) |

2026-12-27 측정 자료를 쓴 390px 브라우저 화면입니다. [320px](docs/screens/duo-start-320.webp) · [데스크톱](docs/screens/duo-start-1366.webp) · [혼자서 불 켜 보기](https://differ.brian-dev.cloud/#light-up) · [미니게임 24개](docs/arcade-guide.md) · [촬영 기록](docs/shooting-guide.md)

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

1. [홈](https://differ.brian-dev.cloud/)에서 친구의 말을 골라 게임과 미션을 봅니다. ‘바꾸기’로 [두 게임](https://differ.brian-dev.cloud/duo)을 직접 고를 수도 있습니다. 동률이면 하나를 고릅니다.
2. 내가 맡을 일을 고른 뒤 시간을 정하고 초대장을 만듭니다. 다른 브라우저로 링크를 열고 수락하면 서로 다른 역할이 적힌 일정 파일을 받습니다.
3. 각자 게임을 마치고 완료를 누릅니다. [한 명이 먼저 끝났을 때](docs/screens/duo-half.webp)와 [둘 다 끝났을 때](public/arcade/guide-complete.webp)를 비교해 보세요. 집 한 채는 AI 한 곳, 창문 한 칸은 답변 하나입니다. 엽서의 QR을 찍으면 처음 보는 사람도 같은 질문과 두 게임에서 시작합니다.

[질문 목록](topics.js)에서 슬러그를 12개씩 요청합니다. 전국 집계가 끝난 가장 최근 주의 `cells_4w.cells`에서 `mentions`와 `trials`를 서비스별로 합산합니다. [원문 링크](https://differ.brian-dev.cloud/topics)와 화면의 기준일은 해당 집계의 마지막 측정 주를 가리킵니다. [기획 검토](docs/product-review.md) · [서비스 비교](docs/benchmark.md)

### 실행 환경과 장애 대응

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
node scripts/verify-arcade.mjs
node scripts/verify-journey.mjs
node scripts/share-cards.mjs --lettering
node scripts/verify-findings.mjs --cards
node scripts/verify-findings.mjs --cards --simulate-refresh
```

- `verify-arcade.mjs`의 `QA_PART`는 `covers,duo,scoreCards,scoreArchive,measurements,guides,library,discovery,onboarding,compare,legacy,puzzles,market,party,layouts`에서 하나 이상을 선택합니다. `QA_PATH`로 레이아웃을 검사할 경로를 더 좁힐 수 있습니다. `verify-journey.mjs`는 약속의 저장, 투표, 일정, 이동과 오류 복구를 확인합니다. `QA_PART=filmorder`로 영상에서 두 영화의 상영표로 이어지는 경로를 확인합니다. `QA_PART=movie`로 세 영상의 재생, 장면 이동, 자막, 화면 크기만 검사할 수 있습니다. `QA_SKIP_VIDEO=1`은 영상 검사를 건너뜁니다. 별도로 설치한 WebKit은 두 스크립트에서 `--webkit`으로 선택합니다. WebKit에서는 Playwright가 화면을 저장하며 스타일 태그를 삽입하므로 화면 크기와 동작, 오류를 검사하고 스크린샷은 Chromium으로 저장합니다.
- `QA_PART=scoreCards,scoreArchive node scripts/verify-arcade.mjs`로 320·390·768·1366px에서 카드 바꾸기, 원문 링크, 점수 설명과 게임 시작, 카드별 기록까지 확인합니다. 촬영 주의 비교표와 현재 게임의 측정 주가 다를 때와 자료 보관 기간이 지났을 때도 확인합니다. `verify-findings.mjs`는 브라우저에 전달하는 게임 카드로 다시 집계하고 모든 비교 행의 원문 주소와 점수를 검증합니다.
- `node scripts/cover-variants.mjs`는 원본 표지가 바뀔 때만 실행합니다. `cwebp`가 필요하며, 일반 실행과 배포에는 저장소의 WebP 파일을 씁니다.
- `share-cards.mjs`는 `DATA_DIR/cards`에 공유 이미지와 글자 자료를 만듭니다. `--duo`로 홈과 미션 선택 화면용 1200×630 그림만 내보냅니다. `--fallbacks`를 추가하면 `public/share`의 기본 그림도 바뀝니다. 배포 시 생성한 `cards` 폴더와 글자 자료를 서버의 데이터 디렉터리에 반영합니다. 이후 새 후보는 첫 페이지 요청 때 제목이 등록되고 공유 이미지 요청 때 서버가 그림을 생성합니다.
- 2026-12-27 자료에서 [사이트맵](https://differ.brian-dev.cloud/sitemap.xml)의 공개 페이지 2,549개에 대해 제목, 설명, 이미지와 원문 링크를 검증합니다. 다음 주 자료를 불러오는 모의 검사는 메모리에서 자료를 바꾸고 원본은 유지합니다.

## 운영과 공유 범위

- `POST /api/duo`에서 서버가 두 게임과 질문, 측정 주를 다시 확인합니다. 예전 엽서로 다시 하려면 해당 주의 공개 기록에서 게임과 질문이 일치해야 합니다. 한 명만 초대를 수락할 수 있고 각자 자기 역할만 완료하거나 되돌립니다. 기존 브라우저로 홈을 열면 초대와 완료한 엽서를 다시 볼 수 있습니다. 초대장은 21일간 보관하고 만든 사람이 먼저 지울 수 있습니다.
- 초대 링크와 일정 파일에는 약속이 담깁니다. 메모는 링크를 가진 사람에게 보입니다. 엽서에는 코드, 참여 권한, 약속 시간과 메모가 없습니다. QR은 같은 주의 공개 게임과 질문에만 연결됩니다. 초대가 사라져도 공개 자료를 보관하는 동안에는 열립니다. 일반 공개 기록은 4주 전까지, 대표 영상의 QR에 필요한 측정 주는 별도로 보관합니다.
- `/api/arcade/pack`은 측정 자료별로 한 번 만든 압축 팩입니다. 개인 기록은 별도 JSON 응답으로 받습니다. 로비에서는 각 게임의 구현과 팩을 미리 불러오지 않습니다.
- 브라우저의 `theone:pass:1`에는 무작위로 만든 식별자와 게임 기록이 저장됩니다. 서버에는 식별자의 해시와 진행 기록을 보관합니다. 게임 책갈피는 이 브라우저에만 남습니다. 약속을 잡으려고 저장한 장소와 작품은 고른 질문과 함께 서버에 보관합니다. 브라우저의 사이트 데이터를 삭제하면 참여 권한을 복구할 수 없습니다.
- 결과 공유 링크에는 12개의 선택이 포함됩니다. 저장한 이미지의 QR 코드는 캐릭터 소개로 연결됩니다. 새로고침을 대비해 답을 이 탭의 방문 기록에 남깁니다. 혼자 풀던 답은 같은 탭에서만 이어 풀 수 있도록 세션 저장소에 두고, 끝내거나 처음부터 다시 시작하면 삭제합니다. 친구 비교는 이 탭에서만 진행하며 상대의 답을 내 공유 주소에 붙이지 않습니다. 게임 초대 링크와 약속 초대 코드는 함께할 사람에게만 보냅니다. 결과 카드에는 방 코드, 개인별 투표와 참여 권한을 넣지 않습니다.
- 온라인 모임은 기본 7일입니다. 두 약속을 확정한 모임은 합의한 날부터 21일간 유지하며 둘째 약속이 더 늦으면 끝난 다음 날까지 연장합니다. 저장해 둔 두 약속은 [내 모임](https://differ.brian-dev.cloud/mine)에서 개별 삭제할 수 있습니다. 시간 포함 공유는 받은 사람이 일정도 볼 수 있습니다.
- 단일 서버 프로세스에서 SQLite 트랜잭션과 요청 ID를 사용해 중복 보상과 표의 중복 반영을 막습니다. 배포 시 데이터 디렉터리, API 키와 기존 DB를 코드에서 분리합니다. 운영 DB 백업에는 SQLite 온라인 백업을 사용합니다.
- 이전 10문항 결과와 `/weekend`, `/new`, `/join`, `/r/:code`, `/try/*`, `/discover`, `/q/*`, `/e/*` 주소를 유지합니다. `/demo`에서 2인 미션 소개를, `/demo/arcade`, `/demo/short`, `/demo/night`에서 카드 게임과 영화 편을 볼 수 있습니다.
- 내가 제안한 후보가 첫 번째가 아니고 아직 표를 받지 않았다면 약속 투표 화면에서 바로 열 수 있습니다. 누군가 투표한 후보는 모든 참여자가 동의 수를 눌러 볼 수 있습니다. 투표 전에는 다른 사람의 제안 때문에 내 목록이 바뀌지 않습니다.

## 구현 위치

| 영역 | 주요 파일 |
|---|---|
| 둘이 밝히는 마을 | `duo.js`, `duo-pages.js`, `duo-store.js`, `public/arcade/duo.js`, `public/arcade/town.js` |
| 질문과 원자료, 통계 팩 | `topics.js`, `sync.js`, `match.js`, `arcade-pack.js`, `public/arcade/data.js` |
| 취향 테스트와 친구 비교 | `diagnosis.js`, `diagnosis-classic.js`, `public/quiz.js` |
| 화면 구성 | `arcade-pages.js`, `public/arcade.css`, [daisyUI 5.8.3](https://daisyui.com/components/) 컴포넌트와 [Lucide](https://lucide.dev/icons/) 아이콘의 [라이선스](public/vendor/licenses.txt) |
| 게임과 패스 | `arcade-store.js`, `arcade-puzzles.js`, `arcade-market.js`, `arcade-party.js`, `public/arcade/` |
| 제안과 일정 | `rooms.js`, `findings.js`, `public/bill.js`, `public/program.js`, `public/appointment.js` |
| 서버 렌더링과 공유 | `server.js`, `pages.js`, `arcade-pages.js`, `social.js`, `scripts/share-cards.mjs` |

[측정 자료와 제작 도구](https://differ.brian-dev.cloud/about#credits) · [글꼴 라이선스](public/pretendard-license.txt) · [공개 범위와 보관 안내](https://differ.brian-dev.cloud/about#privacy)
