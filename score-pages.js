import { feature, filmWeek } from './demo.js'
import { scoreStudy } from './findings.js'
import { icon } from './public/art.js'
import { aiBadge, h } from './public/arcade/common.js'
import { topics } from './public/arcade/data.js'
import { linkPoints } from './public/arcade/party.js'
import { entityUrl, ext, source } from './public/text.js'

const cardKey = ({ t, e }) => t.key + ':' + e.slug
export const scoreGuideUrl = (card) =>
  '/arcade/telepathy?card=' + encodeURIComponent(cardKey(card)) + '&scoreWeek=' + card.t.week + '#score-guide'
const filmed = ({ t, e, low }) => t.week === filmWeek && e.slug === feature.entity &&
  feature.questions.some((q) => q.slug === low.q.slug)

function questionLink({ q }, short = false) {
  const full = h(q.text || q.label)
  return `<a href="${source('q', q.slug)}" ${ext} title="${full}" aria-label="${full} · GenRank 원문">
    ${short ? `<span class="score-short">${h(q.label)}</span><span class="score-full">${full}</span>` : full} ${icon('open', 12)}</a>`
}

function scoreRow(s, compact) {
  return `<div class="score-row">
    ${questionLink(s, compact)}
    <span>AI 추천 <b>${s.n}/${s.d}회</b></span>
    ${icon('arrow', 15)}<strong>${linkPoints(s)}점</strong>
  </div>`
}

// The recorded scene is a useful starting point only if the same pair
// of observations still qualifies. New weeks lead with the widest gap.
function highlights(groups) {
  return groups.map(({ cards }) => cards.find(filmed) || cards[0])
    .sort((a, b) => Number(filmed(b)) - Number(filmed(a)) || b.high.n - a.high.n)
}

function sourceDate({ t, e }) {
  return `<a href="${source('e', e.slug)}" ${ext} aria-label="GenRank.com · ${h(e.name)} 추천 기록">GenRank.com ${icon('open', 12)}</a>
    <time datetime="${h(t.week)}">${h(t.week)} 기준</time>`
}

export function scorePreview(catalog) {
  const study = scoreStudy(catalog)
  if (!study.count) return ''
  const examples = highlights(study.groups)
  return `<section class="score-preview" aria-label="친구와 같은 카드 고르기 점수">
    <div aria-live="polite" aria-atomic="true">${examples.map((card, i) => `
      <article data-score-example${i ? ' hidden' : ''}>
        <div class="score-title"><h2>둘이 고른 카드, <a href="${entityUrl(card.t, card.e)}">‘${h(card.e.name)}’</a></h2>
          <div class="score-source">${sourceDate(card)}</div>
        </div>
        <div class="score-lines">${scoreRow(card.high, true)}${scoreRow(card.low, true)}</div>
        <a class="score-more" href="${h(scoreGuideUrl(card))}">점수가 다른 이유 ${icon('right', 14)}</a>
      </article>`).join('')}</div>
    ${examples.length > 1 ? `<button type="button" data-next-score hidden>${icon('reset', 15)} 다른 카드</button>` : ''}
  </section>`
}

function cardList({ t, cards }, suffix) {
  return `<details class="score-topic">
    <summary>${topics[t.key]} <span>${cards.length}장</span>${icon('down', 17)}</summary>
    <ul>${cards.map(({ e, high, low }) => `<li>
      <div><a class="score-name" href="${entityUrl(t, e)}${suffix}">${h(e.name)} ${icon('right', 14)}</a>
        <span class="score-source">${sourceDate({ t, e })}</span></div>
      ${scoreRow(high, false)}${scoreRow(low, false)}
    </li>`).join('')}</ul>
  </details>`
}

export function scoreGuide(catalog, { selection, archive } = {}) {
  const study = scoreStudy(archive?.catalog || catalog)
  const suffix = archive?.catalog ? '?week=' + archive.week : ''
  const notice = !archive ? '' : archive.catalog
    ? `<p class="score-archive">${h(archive.week)} 기준으로 계산한 점수예요. 새 게임은 ${h(catalog.movie.week)} 기준으로 시작해요. <a href="/arcade/telepathy#score-guide">최신 기록 보기</a></p>`
    : '<p class="score-archive">링크에 담긴 주의 자료는 보관 기간이 지났어요. 아래는 최신 기록이에요.</p>'
  const intro = `<h2>같은 카드인데 왜 점수가 다를까요?</h2>
    ${notice}
    <p>카드마다 AI에 물어본 질문이 하나씩 숨어 있어요. 둘이 같은 카드를 고르면 그 질문의 답변을 확인해요. AI가 적게 추천할수록 점수가 높아요.</p>`
  if (!study.count) return `<section id="score-guide">${intro}
    <p>이 주에는 한 질문에서 딱 한 번, 다른 질문에서 12번 이상 추천된 카드가 없어요. <a href="/topics">질문별 답변 보기</a></p></section>`
  const selected = selection && study.groups.flatMap(({ cards }) => cards).find((c) => cardKey(c) === selection)
  const card = selected || highlights(study.groups)[0]
  const only = card.low.by?.length === 1 && card.low.by[0][1] === 1 && card.low.by[0][0]
  return `<section id="score-guide" tabindex="-1">
    ${intro}
    ${selection && !selected ? '<p>이 주에는 선택한 카드가 목록에 없어요. 다른 카드로 설명할게요.</p>' : ''}
    <div class="score-focus">
      <div><h3><a href="${entityUrl(card.t, card.e)}${suffix}">${h(card.e.name)} ${icon('right', 16)}</a></h3>
        <span class="score-source">${sourceDate(card)}</span></div>
      ${scoreRow(card.high, false)}${scoreRow(card.low, false)}
      ${only ? `<p>두 번째 질문에서는 ${aiBadge(only)} 한 곳만 이 카드를 추천했어요.</p>` : ''}
    </div>
    <div class="score-links"><a href="#game-play">친구와 한 판 시작하기 ${icon('arrow', 16)}</a>
      ${filmed(card) ? `<a href="/demo/arcade?t=38">${icon('play', 15)} 영상에서 이 장면 보기</a>` : ''}</div>
    <h3>또 어떤 카드가 있을까요?</h3>
    <p>두 개 이상의 질문에 나온 카드 ${study.total}장을 비교했어요. 그중 <strong>${study.count}장</strong>은 한 질문에서는 딱 한 번, 다른 질문에서는 12번 이상 추천됐어요.</p>
    <p class="score-method">${h(card.t.week)} 기준 · 4주 동안 답변 24개를 모두 받은 질문끼리 비교했어요. 같은 주제에서는 같은 카드를 한 번만 셌고, PC 게임은 둘이서 할 수 있는 것만 골랐어요.</p>
    ${study.groups.map((group) => cardList(group, suffix)).join('')}
    <details class="score-method"><summary>점수 계산법</summary>
      <p>추천 횟수를 답변 수로 나눈 다음 95를 곱해 반올림해요. 100에서 이 값을 빼면 점수가 돼요. 24개 중 딱 한 번만 나왔다면 특별히 100점이에요. 두 사람이 다른 카드를 고르면 0점이에요.</p>
    </details>
  </section>`
}
