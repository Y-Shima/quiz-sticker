// Writes public/qr.html: a printable / projectable page with QR codes for the app and the ranking.
// Usage: node scripts/make-qr.mjs [https://base.url]
import { writeFileSync } from 'node:fs'
import QRCode from 'qrcode'

const base = (process.argv[2] ?? 'https://sticker.shima-ai.com').replace(/\/$/, '')
const items = [
  { id: 'app', title: { ja: 'クイズに挑戦', en: 'Play the quiz', zh: '挑战问答' }, url: `${base}/` },
  { id: 'ranking', title: { ja: 'ランキングを見る', en: 'See the ranking', zh: '查看排行榜' }, url: `${base}/ranking.html` },
]

const svgs = await Promise.all(items.map((i) => QRCode.toString(i.url, { type: 'svg', margin: 2, errorCorrectionLevel: 'M', color: { dark: '#111827', light: '#ffffff' } })))

const card = (i, svg) => `
    <section class="card">
      <h2>${i.title.ja}<small>${i.title.en} / ${i.title.zh}</small></h2>
      <div class="qr">${svg.replace('<svg ', '<svg role="img" aria-label="QR ' + i.url + '" ')}</div>
      <p class="url">${i.url.replace(/^https:\/\//, '')}</p>
    </section>`

writeFileSync(new URL('../public/qr.html', import.meta.url), `<!doctype html>
<html lang="ja">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <meta name="robots" content="noindex" />
  <title>Quiz Sticker QR</title>
  <style>
    :root { color-scheme: light; }
    body { margin: 0; font-family: system-ui, -apple-system, "Segoe UI", sans-serif; background: #f8fafc; color: #111827; }
    header { text-align: center; padding: 24px 16px 0; }
    header h1 { margin: 0; font-size: clamp(28px, 5vw, 56px); color: #4338ca; }
    header p { margin: 8px 0 0; color: #475569; font-size: clamp(14px, 2vw, 22px); }
    main { display: flex; flex-wrap: wrap; justify-content: center; gap: 24px; padding: 24px 16px 32px; }
    .card { background: #fff; border-radius: 24px; box-shadow: 0 4px 16px rgb(0 0 0 / .1); padding: 20px 24px 24px; text-align: center; width: min(92vw, 460px); }
    .card h2 { margin: 0 0 12px; font-size: clamp(22px, 3.5vw, 34px); }
    .card h2 small { display: block; margin-top: 4px; font-size: .5em; font-weight: 600; color: #64748b; }
    .qr svg { width: 100%; height: auto; display: block; }
    .url { margin: 12px 0 0; font-size: clamp(16px, 2.5vw, 24px); font-weight: 700; word-break: break-all; }
    footer { text-align: center; padding: 0 16px 24px; font-size: 12px; color: #94a3b8; }
    @media print { body { background: #fff; } .card { box-shadow: none; border: 2px solid #111827; break-inside: avoid; } }
  </style>
</head>
<body>
  <header>
    <h1>Quiz Sticker</h1>
    <p>AWSクイズに答えて、ドット絵ステッカーを作ろう / Answer AWS quiz questions and get a pixel-art sticker / 回答AWS问答,生成像素贴纸</p>
  </header>
  <main>${items.map((i, k) => card(i, svgs[k])).join('')}
  </main>
  <footer>Unofficial. Not affiliated with AWS.</footer>
</body>
</html>
`)
console.log(items.map((i) => i.url).join('\n'))
