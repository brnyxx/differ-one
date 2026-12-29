// These illustrations identify a subject. Keep weekly lists and numbers out
// of the artwork so a cached preview does not assert an old result.
import { createRequire } from 'node:module'
import { readFile } from 'node:fs/promises'
import { printFor } from '../public/reel-art.js'
import { reels } from '../reel.js'

const { chromium } = createRequire(import.meta.url)(process.env.PW || 'playwright-core')
const browser = await chromium.launch({ executablePath: process.env.CHROME, args: ['--disable-gpu', '--mute-audio'] })
const font = await readFile(new URL('../public/pretendard.woff2', import.meta.url))
const scenes = {
  reel: ['기생충', '살인의-추억', '올드보이', '시'],
  'reel-family': ['극한직업', '7번방의-선물', '완득이', '라디오-스타-영화'],
  'reel-korean': ['명량', '하녀', '올드보이', '헤어질-결심'],
  'reel-guide': ['하녀', '시', '오발탄', '명량'],
  'reel-world': ['시민-케인', '현기증', '대부', '대부-2'],
}
try {
  const page = await browser.newPage({ viewport: { width: 1200, height: 630 } })
  const guide = { cover: 'reel-guide', name: '남은 한 편 이용 방법' }
  for (const { cover, name } of [...reels, guide]) {
    if (process.argv.includes('--guide') && cover !== guide.cover) continue
    const [a, b, c, d] = scenes[cover]
    const title = cover === 'reel' ? '본 영화로 여는<br>금요 영화제'
      : cover === guide.cover ? '금요 상영표로<br>친구 초대하기' : '본 영화를 지우면<br>한 편이 남아요'
    await page.setContent(`<!doctype html><html lang="ko"><style>
      @font-face{font-family:One;src:url('data:font/woff2;base64,${font.toString('base64')}') format('woff2');font-weight:45 930}
      *{margin:0;box-sizing:border-box} body{font:700 30px One;letter-spacing:-.035em;color:#20241f;background:#f5f2e9;overflow:hidden}
      main{position:absolute;inset:56px 60px 54px 69px;display:flex;flex-direction:column;align-items:flex-start}
      header{display:flex;align-items:center;gap:16px;font-size:32px;font-weight:860}
      b{color:#c73422;font-size:41px;font-weight:930;letter-spacing:-.04em}
      h1{font-size:86px;line-height:1.12;letter-spacing:-.068em;font-weight:860;margin:91px 0 auto}
      h1 span{color:#c73422}
      p{font-weight:670;border-top:3px solid;width:556px;padding-top:22px}
      p span{font-size:26px;color:#595e55;margin-left:23px}
      article{position:absolute;display:flex;align-items:center;top:-120px;right:-97px;height:900px;transform:rotate(10deg);gap:14px}
      section{padding:0 26px;display:grid;gap:12px;background:#1d211b;position:relative}
      section:nth-child(2){transform:translateY(109px)}
      section:after,section:before{content:'';position:absolute;inset:0 7px 0 auto;width:11px;background:repeating-linear-gradient(#f5f2e9 0 15px,transparent 15px 33px)}
      section:before{left:7px}
      figure{position:relative;width:244px;height:211px;overflow:hidden}
      figure svg{width:100%;height:100%}
      figure:after{content:'';position:absolute;left:4%;top:47%;width:92%;height:14px;background:#ec3822;transform:rotate(-24deg);border-radius:100% 50%}
      figure.on:after{display:none}
    </style>
    <main><header><b>THE ONE</b>남은 한 편</header>
    <h1>${title}<span>.</span></h1>
    <p>${name}<span>GenRank API</span></p></main>
    <article>${[[d, a, b, c, d], [c, d, a, b, c]].map((strip) =>
      `<section>${strip.map((key) => `<figure class="${(cover === 'reel' ? key !== b : key === d) ? 'on' : ''}">${printFor(key)}</figure>`).join('')}</section>`).join('')}</article></html>`)
    await page.evaluate(() => document.fonts.ready)
    await page.screenshot({ path: 'public/share/' + cover + '.png' })
    console.log(cover)
  }
} finally {
  await browser.close()
}
