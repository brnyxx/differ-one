import { ready, openInvite, getPass, currentWeek, act, request, notify, rewardText } from './pass.js'
import { byGame, games, modules, parties } from './games.js'
import { indexPack, packUrl } from './data.js'
import { h, sprite } from './common.js'
import { icon } from '../art.js'
import { png, share } from './share.js'

const root = document.querySelector('#game-play')
const end = document.querySelector('#game-end')
const game = root.dataset.game
const config = byGame.get(game)
const code = root.dataset.code
let latest, working = false

function finish(card) {
  if (!card) {
    latest = null
    end.hidden = true
    end.replaceChildren()
    return
  }
  const next = games[config.next - 1]
  end.hidden = false
  const reward = rewardText(latest)
  const retry = card.retryLabel || ({
    auction: '경매장 보기', futures: '다른 카드로 예측하기', battle: '덱 바꿔 재도전',
    poker: '20 NC로 재도전', roulette: '코스 다시 보기', fingerprint: '다시 고르기',
  }[game] || (parties.includes(game) ? '새 방 만들기' : '한 판 더'))
  const showRetry = !['sniper', 'toto', 'gacha', 'fandom'].includes(game)
  const label = card.shareLabel || (game === 'futures' ? '예측표 공유' : '결과 공유')
  end.innerHTML = `<div class="result-tools">
      ${reward ? `<p class="bright" role="status">${icon('check', 17)} ${h(reward)}</p>` : ''}
      <div class="grid2">
        <button type="button" class="secondary" data-export>${icon('download', 18)} 카드 저장</button>
        <button type="button" class="primary" data-share>${icon('share', 18)} ${h(label)}</button>
      </div>
      <a class="play-next" href="${h(card.nextUrl || next.href)}">${sprite(next.slug, 52)}<span><small>다음 추천 · ${next.people} · ${next.time} · ${next.price}</small>
        <b>${next.name}</b>${next.tip}</span>${icon('arrow', 22)}</a>
      <div class="${showRetry ? 'grid2' : 'center'}">${!showRetry ? '' : `<a href="${h(card.retryUrl || config.href)}" class="ghost">${icon('reset', 16)} ${h(retry)}</a>`}<a href="/arcade#games" class="ghost">모든 게임 ${icon('right', 16)}</a></div>
    </div>`
  const url = card.url || new URL(config.href, location.origin).href
  end.querySelector('[data-share]').onclick = () => busy(() => share(card.text || card.title, url))
  end.querySelector('[data-export]').onclick = () => busy(() => png({ ...card, game, url }))
}
async function busy(fn) {
  if (working) return
  working = true
  root.setAttribute('aria-busy', 'true')
  try { return await fn() }
  catch (error) {
    if (error.status === 409 && error.reason === 'week_changed') {
      root.innerHTML = `<div class="panel stack"><p>${h(error.message)}</p><a href="" class="primary">이번 주 게임 열기</a></div>`
    } else notify(error.message || '다시 시도해 주세요.')
  } finally {
    working = false
    root.removeAttribute('aria-busy')
  }
}

async function launch() {
  const [wire, mod] = await Promise.all([
    request(packUrl(currentWeek), undefined, ''),
    import('./games-' + modules[config.zone] + '.js'),
    ready(),
  ])
  const data = indexPack(wire)
  if (!data.cards.length) throw new Error('아직 이번 주 AI 추천을 불러올 수 없어요. 잠시 뒤에 다시 열어 주세요.')
  const ctx = {
    root, game, code, data, busy, notify, share, finish, openInvite,
    get pass() { return getPass() },
    png: (card) => png({ ...card, game }),
    board: async () => (await request('/api/arcade/leaderboard?game=' + game)).rows,
    act: async (action, payload) => {
      const result = await act(game, action, payload)
      if (result.award) latest = result.award
      return result
    },
  }
  await mod.mount(ctx)
  if (location.hash === '#result') end.scrollIntoView()
  if (location.hash === '#score-guide') document.querySelector('#score-guide')?.scrollIntoView()
}
launch().catch((error) => {
  root.innerHTML = `<section class="panel stack" role="alert"><h2>이 판을 열 수 없어요</h2>
    <p>${h(error.message)}</p><div class="grid2"><a href="" class="primary">다시 시도</a>
    <a href="/arcade#games" class="secondary">다른 게임</a></div></section>`
})
