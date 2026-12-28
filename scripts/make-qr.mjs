// Writes public/qr.html: a printable / projectable page with QR codes for the app and the ranking.
// Usage: node scripts/make-qr.mjs [https://base.url]
import { writeFileSync } from 'node:fs'
import QRCode from 'qrcode'

const base = (process.argv[2] ?? 'https://sticker.shima-ai.com').replace(/\/$/, '')
const items = [
  { id: 'app', title: { ja: 'クイズに挑戦', en: 'Play the quiz', zh: '挑战问答' }, url: `${base}/`, hint: 'AWSクイズに答えて、ドット絵ステッカーを作ろう' },
  { id: 'ranking', title: { ja: 'ランキングを見る', en: 'See the ranking', zh: '查看排行榜' }, url: `${base}/ranking.html`, hint: 'みんなのステッカーが並びます' },
]

const svgs = await Promise.all(items.map((i) => QRCode.toString(i.url, { type: 'svg', margin: 2, errorCorrectionLevel: 'M', color: { dark: '#111827', light: '#ffffff' } })))

const card = (i, svg) => `
    <section class="slide">
      <p class="brand">AWS Quiz Challenge</p>
      <h2>${i.title.ja}<small>${i.title.en} / ${i.title.zh}</small></h2>
      <div class="qr">${svg.replace('<svg ', '<svg role="img" aria-label="QR ' + i.url + '" ')}</div>
      <p class="url">${i.url.replace(/^https:\/\//, '')}</p>
      <p class="hint">${i.hint}</p>
    </section>`

writeFileSync(new URL('../public/qr.html', import.meta.url), `<!doctype html>
<html lang="ja">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <meta name="robots" content="noindex" />
  <title>AWS Quiz Challenge QR</title>
  <style>
    :root { color-scheme: light; }
    html { scroll-snap-type: y mandatory; }
    body { margin: 0; font-family: system-ui, -apple-system, "Segoe UI", sans-serif; background: #f8fafc; color: #111827; }
    /* One QR code per screen: scrolling snaps from one slide to the next. */
    .slide { box-sizing: border-box; min-height: 100vh; min-height: 100dvh; scroll-snap-align: start; scroll-snap-stop: always;
      display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 1.2vh; padding: 3vh 5vw; text-align: center; }
    .slide:nth-child(even) { background: #eef2ff; }
    .brand { margin: 0; font-size: clamp(20px, 3.5vh, 36px); font-weight: 800; color: #4338ca; }
    h2 { margin: 0; font-size: clamp(26px, 5vh, 56px); }
    h2 small { display: block; margin-top: .3em; font-size: .45em; font-weight: 600; color: #64748b; }
    .qr { width: min(86vw, 52vh); background: #fff; border-radius: 16px; box-shadow: 0 4px 16px rgb(0 0 0 / .12); padding: 8px; }
    .qr svg { width: 100%; height: auto; display: block; }
    .url { margin: 0; font-size: min(3.2vh, 4.2vw); font-weight: 700; overflow-wrap: anywhere; }
    .hint { margin: 0; font-size: clamp(12px, 2vh, 20px); color: #64748b; }
    @media print { html { scroll-snap-type: none; } .slide { break-after: page; min-height: 100vh; background: #fff !important; } .qr { box-shadow: none; border: 2px solid #111827; } }
  </style>
</head>
<body>${items.map((i, k) => card(i, svgs[k])).join('')}
  <p style="text-align:center;font-size:12px;color:#94a3b8;margin:0;padding:8px">Unofficial. Not affiliated with AWS.</p>
</body>
</html>
`)
console.log(items.map((i) => i.url).join('\n'))
