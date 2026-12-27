import { createCanvas, GlobalFonts, loadImage } from '@napi-rs/canvas'
import fontData from '../assets/fonts/PressStart2P-Regular.ttf'
import panelGambler from '../assets/panels/panel_gambler.png'
import panelHealer from '../assets/panels/panel_healer.png'
import panelHero from '../assets/panels/panel_hero.png'
import panelMage from '../assets/panels/panel_mage.png'
import panelMonk from '../assets/panels/panel_monk.png'
import panelWarrior from '../assets/panels/panel_warrior.png'
import { keyMagenta, opaqueBounds } from './chroma.ts'
import type { Rank } from './quiz.ts'

export const CLASSES = ['warrior', 'hero', 'mage', 'healer', 'monk', 'gambler'] as const
export type CharClass = (typeof CLASSES)[number]
export const isCharClass = (v: unknown): v is CharClass => CLASSES.includes(v as CharClass)

const PANELS: Record<CharClass, Uint8Array> = {
  warrior: panelWarrior, hero: panelHero, mage: panelMage, healer: panelHealer, monk: panelMonk, gambler: panelGambler,
}

const W = 896
const H = 1200
const FEET_Y = 850
const MAX_CHAR_H = 650
const EVENT_NAME = 'QUIZ STICKER'

/** Size of one font pixel for the rank line and the name, so that short text is bigger (coarser). */
export const rankPixel = (label: string) => Math.min(10, Math.floor(576 / (8 * label.length)))
export const namePixel = (name: string) => Math.min(12, Math.floor(720 / (8 * name.length)))

let fontReady = false
function ensureFont() {
  if (!fontReady) {
    GlobalFonts.register(Buffer.from(fontData), 'PressStart2P')
    fontReady = true
  }
}

/** Panel + keyed character (feet at a fixed line) + text. `characterPng` is the model output on a magenta background. */
export async function composeSticker(opts: { characterPng: Buffer; charClass: CharClass; rank: Rank; name: string }): Promise<{ png: Buffer; thumbJpeg: Buffer }> {
  ensureFont()
  const canvas = createCanvas(W, H)
  const ctx = canvas.getContext('2d')
  ctx.imageSmoothingEnabled = false
  ctx.fillStyle = '#fff'
  ctx.fillRect(0, 0, W, H)
  ctx.drawImage(await loadImage(Buffer.from(PANELS[opts.charClass])), 0, 0, W, H)

  // character: key out the background, crop to the figure, scale (nearest neighbour) and stand it on the feet line
  const src = await loadImage(opts.characterPng)
  const sc = createCanvas(src.width, src.height)
  const sctx = sc.getContext('2d')
  sctx.drawImage(src, 0, 0)
  const img = sctx.getImageData(0, 0, src.width, src.height)
  keyMagenta(img.data, src.width)
  const box = opaqueBounds(img.data, src.width, src.height)
  if (!box) throw new Error('empty_character')
  sctx.putImageData(img, 0, 0)
  const scale = Math.min((W * 0.85) / box.w, MAX_CHAR_H / box.h)
  const dw = Math.round(box.w * scale)
  const dh = Math.round(box.h * scale)
  ctx.drawImage(sc, box.x, box.y, box.w, box.h, Math.round((W - dw) / 2), FEET_Y - dh, dw, dh)

  // text, drawn at the final size with whole-pixel font dots
  ctx.textBaseline = 'top'
  ctx.textAlign = 'center'
  const text = (t: string, top: number, p: number, color: string) => {
    ctx.font = `${8 * p}px PressStart2P`
    ctx.fillStyle = color
    ctx.fillText(t, W / 2, top)
  }
  const label = opts.rank
  const lp = rankPixel(label)
  const top = 866
  text(label, top, lp, '#fff')
  text(opts.name, top + 8 * lp + 14, namePixel(opts.name), '#fff')
  text(EVENT_NAME, 1108, 8, '#000')
  // a small JPEG for the ranking list (the full PNG is about 400 KB)
  const thumb = createCanvas(336, 450)
  const tctx = thumb.getContext('2d')
  tctx.imageSmoothingEnabled = true
  tctx.imageSmoothingQuality = 'high'
  tctx.drawImage(canvas, 0, 0, 336, 450)
  return { png: canvas.toBuffer('image/png'), thumbJpeg: thumb.toBuffer('image/jpeg', 85) }
}
