# 두 질문, 영화 한 편, 두 사람의 편지

[영화 편지 열기](https://differ.brian-dev.cloud/ticket) · [작성 화면](screens/letter-compose.webp) · [친구에게 보내기](screens/letter-link.webp) · [받는 화면](screens/letter-sealed.webp) · [완성된 편지](screens/letter-keepsake.webp)

“요즘 잠을 잘 못 자.” 어제 들은 말이 마음에 남았다. 긴 위로보다 영화 한 편을 보내고 싶다. 친구가 좋아할 것 같은 쪽을 누른다. ‘일본 멜로’에는 〈러브레터〉, ‘잔잔하고 따뜻한 일본 영화’에는 〈바닷마을 다이어리〉가 편지에 실린다. 뒤쪽을 고르고 “파도 소리 들으면서, 오늘은 좀 쉬어.”라고 쓴다.

친구에게는 두 질문만 먼저 보인다. 친구가 ‘일본 멜로’를 고르면 [친구가 떠올린 쪽과 내가 고른 쪽이 다르다는 사실](screens/letter-different.webp)을 알 수 있다. ‘잔잔하고 따뜻한 일본 영화’를 고르면 [같은 쪽을 고른 편지](screens/letter-received.webp)를 본다. 건너뛰면 바로 편지가 열린다. 친구가 답장하면서 선택도 보내면 두 사람은 같은 기록과 각자의 말을 [한 장의 사진](screens/letter-keepsake.webp)으로 간직할 수 있다. 이 사례는 별도 브라우저로 재현한 예시다.

## 30초 영상에서 같은 장면 찾기

[잠 못 드는 친구에게 보내는 영화 한 편](https://differ.brian-dev.cloud/demo/ticket) · [휴대폰](screens/film-letter-390.webp) · [데스크톱](screens/film-letter-1366.webp) · [한국어 자막](https://differ.brian-dev.cloud/demo-ticket.ko.vtt)

[두 질문](https://differ.brian-dev.cloud/demo/ticket?t=4) → [GenRank API에서 확인한 답변](https://differ.brian-dev.cloud/demo/ticket?t=15) → [한 줄 쓰기](https://differ.brian-dev.cloud/demo/ticket?t=18) → [친구의 답장](https://differ.brian-dev.cloud/demo/ticket?t=22)

영상에 나온 질문과 횟수는 촬영 당시의 공개 화면에서 가져왔다. 편지를 만들고 답장을 주고받는 과정은 촬영용 저장소와 두 브라우저로 재현했다. 영상 속 편지와 답장은 예시다. 마지막 QR은 누구나 새 편지를 쓸 수 있는 공개 화면을 연다.

## 합계로는 같은 현상이지만 여섯 곳을 따로 보면 다르다

기준은 2026년 12월 6·13·20·27일 측정 주다. 각 질문마다 24개 답변에서 같은 영화는 한 답변당 한 번만 센다. 아래 표의 두 수는 **각각의 제목이 나온 답변 수**다. 한 답변에 두 제목이 함께 나왔는지는 이 집계에서 알 수 없다. 칸마다 분모는 4다.

### [러브레터와 바닷마을 다이어리](https://differ.brian-dev.cloud/ticket/cf00525d5e535965)

[일본 영화 분류](https://www.genrank.com/ko-kr/c/content-film-japanese) · [러브레터](https://www.genrank.com/ko-kr/e/러브레터-1995년-영화) · [바닷마을 다이어리](https://www.genrank.com/ko-kr/e/바닷마을-다이어리) · [화면에서 본 근거](screens/ticket-first-evidence.webp)

| 2026-12-27 기준 4주 | [일본 멜로 영화 추천해 줘](https://www.genrank.com/ko-kr/q/film-japanese-best-general-2) | [잔잔하고 따뜻한 일본 영화 추천해 줘](https://www.genrank.com/ko-kr/q/film-japanese-best-general) |
|---|---:|---:|
| ChatGPT | 4 / 0 | 0 / 4 |
| Claude | 4 / 1 | 1 / 4 |
| Gemini | 4 / 0 | 0 / 3 |
| 구글 AI 개요 | 4 / 0 | 0 / 4 |
| 네이버 AI 브리핑 | 4 / 1 | 2 / 4 |
| 네이버 AI탭 | 4 / 0 | 0 / 2 |
| 24개 답변 합계 | **24 / 2** | **3 / 21** |

첫 질문에서는 모든 곳에서 〈러브레터〉가 더 자주 나왔다. 두 번째 질문에서는 여섯 곳 모두 〈바닷마을 다이어리〉가 더 자주 나왔다. 이번에 편지에 담은 35쌍 중 한 쌍만 이랬다.

### [클라우스와 늑대아이](https://differ.brian-dev.cloud/ticket/b022fee878e19c3f)

[애니메이션 분류](https://www.genrank.com/ko-kr/c/content-film-animated) · [클라우스](https://www.genrank.com/ko-kr/e/클라우스) · [늑대아이](https://www.genrank.com/ko-kr/e/늑대아이) · [여섯 곳 합계](screens/ticket-next-evidence.webp) · [첫 질문에서 두 영화가 모두 0회인 세 곳을 뺀 합계](screens/ticket-next-recount.webp)

| 2026-12-27 기준 4주 | [온 가족이 보기 좋은 애니메이션 영화는?](https://www.genrank.com/ko-kr/q/animated-movies-all-ages-ko) | [어른이 봐도 감동적인 애니메이션 영화 추천해 줘](https://www.genrank.com/ko-kr/q/film-animated-best-general) |
|---|---:|---:|
| ChatGPT | 0 / 0 | 0 / 4 |
| Claude | 2 / 0 | 2 / 1 |
| Gemini | 0 / 0 | 0 / 4 |
| 구글 AI 개요 | 0 / 0 | 1 / 2 |
| 네이버 AI 브리핑 | 4 / 0 | 3 / 2 |
| 네이버 AI탭 | 4 / 1 | 2 / 0 |
| 24개 답변 합계 | **10 / 1** | **8 / 13** |

첫 질문에서 〈클라우스〉가 앞서던 세 곳은 두 번째에도 그대로였다. 나머지 세 곳은 첫 질문에 두 영화가 모두 0회였는데, 두 번째에 〈클라우스〉가 모두 합해 1회, 〈늑대아이〉가 10회였다. 그래서 **한 곳도 선두가 역전되지 않았지만 합계 순서는 바뀌었다.** 35쌍 중 이런 경우도 하나였다.

[직접 다시 세기](https://differ.brian-dev.cloud/ticket/b022fee878e19c3f#mt-detail)에서 ‘표에서 이 세 곳 빼고 보기’를 누르면 두 번째 질문의 **8 대 13이 7 대 3**으로 바뀐다. 첫 번째 질문은 세 곳 모두 0 대 0이므로 10 대 1 그대로다. 표의 숫자만 바뀌며 편지에는 여섯 곳 전체의 답변이 쓰인다. 이 선택은 [첫 질문에서 두 편 모두 0회인 곳을 빼면 역전이 사라지는 경우](../public/arcade/ticket-view.js)에만 표시한다. 1 대 1처럼 같은 횟수로 언급한 곳은 그대로 남긴다.

## 편지에 넣을 영화가 정해지는 과정

1. [GenRank API](https://www.genrank.com/data/api)에서 받은 4주 집계의 질문 18개와 [영화로 분류한 항목](../match.js) 672개가 출발점이다. 항목 수에는 이름이 비슷한 별도 등록도 포함한다. 137개가 두 개 이상의 질문에 나왔다.
2. 두 제목이 두 질문에 모두 실제로 등장하고, 더 자주 나온 쪽이 서로 다를 때만 남긴다. 각 칸의 분모가 24이고 서비스별 횟수를 다시 더한 값과 같아야 한다. 같은 두 편은 한 번만 세면 224쌍이다.
3. 두 질문 모두에서 적어도 4회 차이가 난 72쌍 가운데 같은 세부 분류 안에서 비교할 수 있고 제목을 구별할 수 있는 35쌍을 [골랐다](../ticket-pairs.js). 서로 다른 영화는 33편이다. 4회는 작은 차이로 고르는 일을 줄이기 위한 편집 기준이다. 통계적 유의성을 뜻하지 않는다.
4. 질문마다 두 영화의 합계를 비교해 더 많이 나온 영화를 편지에 넣는다. AI 한 곳씩 따로 볼 때도 두 질문에서 우위가 정반대인지 센다. 적어도 하나가 동률이면 역전에 넣지 않는다. 질문에 영화 자체가 빠진 경우를 0으로 채우지 않는다. 개별 서비스의 0은 24회 집계와 여섯 곳의 서비스 기록을 확인한 뒤, [동기화 단계](../sync.js)에서 양수만 남긴 목록을 복원한 값이다.
5. [검증 코드](../scripts/verify-findings.mjs)는 원자료에서 영화별, 서비스별로 다시 더해 공개 페이지의 네 숫자와 대조한다. [테스트](../test/ticket.test.js)는 동률과 누락, 주차 변경, 권한 취소를 다룬다.

시점에 따른 유행, 답변 안에서의 추천 순서, 낱말 하나의 인과 효과를 뜻하는 수치가 아니다. 서로 다른 두 질문에 대한 같은 기간의 기록이다. 새 측정 주에는 공개 조합과 원문 링크의 내용이 바뀔 수 있다.

## 누가 무엇을 볼 수 있나

- 발신 브라우저가 질문과 한 줄을 정한다. 서버는 측정 주와 조합, 질문, 영화가 모두 일치할 때만 [두 영화와 집계를 보관한다](../ticket-store.js).
- 받은 주소에는 편지 식별자만 들어간다. 주소를 아는 누구나 원래 편지를 열 수 있다. 미리보기에는 개인 문장과 선택한 제목이 없다. 편지함과 개인 편지는 검색 대상에서 제외한다.
- 받는 사람은 질문을 고르지 않고도 읽을 수 있다. [선택까지 담은 답장](screens/letter-return.webp)을 보내거나 [선택을 빼고 글만](screens/letter-reply-only.webp) 보낼 수 있다. 답장을 보내기 전에는 질문 선택이 기기 밖으로 전송되지 않는다.
- 링크 하나당 한 명만 답장할 수 있다. 편지를 주고받은 두 브라우저에서만 답장을 볼 수 있다.
- 발신자가 편지를 지우면 답장도 사라진다. 수신자가 답장만 취소하면 다시 답장할 수 있다. 14일이 지나면 열 수 없다. 브라우저 저장소를 지우면 편지함과 관리 권한을 복구할 수 없다. 내려받은 사진과 복사본은 자동 삭제되지 않는다.
