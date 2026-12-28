import { createCanvas, GlobalFonts, loadImage } from '@napi-rs/canvas'
import fontData from '../assets/fonts/PressStart2P-Regular.ttf'
import panelGambler from '../assets/panels/panel_gambler.png'
import panelHealer from '../assets/panels/panel_healer.png'
import panelHero from '../assets/panels/panel_hero.png'
import panelMage from '../assets/panels/panel_mage.png'
import panelMonk from '../assets/panels/panel_monk.png'
import panelWarrior from '../assets/panels/panel_warrior.png'
import { cleanAlpha, hasTransparency, keyMagenta, opaqueBounds } from './chroma.ts'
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
const PANEL_BOTTOM = 1080 // bottom edge of the coloured panel (see scripts/make-panels.py)
const LINE_GAP = 14 // between the rank line and the name
const EVENT_NAME = 'AWS QUIZ'
const EVENT_MAX_WIDTH = 800 // the line under the panel may be a little wider than the panel, but must stay inside the image

/** Size of one font pixel for the line under the panel: 8 when it fits, smaller for longer text. */
export const eventPixel = (text: string) => Math.max(1, Math.min(8, Math.floor(EVENT_MAX_WIDTH / (8 * text.length))))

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
export async function composeSticker(opts: { characterPng: Buffer; charClass: CharClass; rank: Rank; name: string; eventName?: string; eventDot?: number }): Promise<{ png: Buffer; thumbJpeg: Buffer }> {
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
  if (hasTransparency(img.data)) cleanAlpha(img.data) // a transparent cut-out needs no keying, only a clean-up
  else keyMagenta(img.data, src.width)
  const box = opaqueBounds(img.data, src.width, src.height)
  if (!box) throw new Error('empty_character')
  sctx.putImageData(img, 0, 0)
  const scale = Math.min((W * 0.85) / box.w, MAX_CHAR_H / box.h)
  const dw = Math.round(box.w * scale)
  const dh = Math.round(box.h * scale)
  ctx.drawImage(sc, box.x, box.y, box.w, box.h, Math.round((W - dw) / 2), FEET_Y - dh, dw, dh)

  // text, drawn at the final size with whole-pixel font dots
  ctx.textBaseline = 'alphabetic'
  ctx.textAlign = 'center'
  const label = opts.rank
  const lp = rankPixel(label)
  const np = namePixel(opts.name)
  const ink = (t: string, p: number) => {
    ctx.font = `${8 * p}px PressStart2P`
    const m = ctx.measureText(t)
    return { ascent: m.actualBoundingBoxAscent, descent: m.actualBoundingBoxDescent }
  }
  const li = ink(label, lp)
  const ni = ink(opts.name, np)
  // The rank and the name are centred between the character's feet and the bottom of the panel,
  // so the space above the text equals the space below it.
  const block = li.ascent + li.descent + LINE_GAP + ni.ascent + ni.descent
  const gap = Math.max(0, (PANEL_BOTTOM - FEET_Y - block) / 2)
  const labelTop = FEET_Y + gap
  const nameTop = labelTop + li.ascent + li.descent + LINE_GAP
  const text = (t: string, inkTop: number, ascent: number, p: number, color: string) => {
    ctx.font = `${8 * p}px PressStart2P`
    ctx.fillStyle = color
    ctx.fillText(t, W / 2, Math.round(inkTop + ascent))
  }
  text(label, labelTop, li.ascent, lp, '#fff')
  text(opts.name, nameTop, ni.ascent, np, '#fff')
  const eventName = opts.eventName ?? EVENT_NAME
  const ep = opts.eventDot ?? eventPixel(eventName)
  ctx.font = `${8 * ep}px PressStart2P`
  ctx.fillStyle = '#000'
  ctx.textBaseline = 'top'
  ctx.fillText(eventName, W / 2, 1108 + (64 - 8 * ep) / 2) // keep the line centred on the same middle

  // a small JPEG for the ranking list (the full PNG is about 400 KB)
  const thumb = createCanvas(336, 450)
  const tctx = thumb.getContext('2d')
  tctx.imageSmoothingEnabled = true
  tctx.imageSmoothingQuality = 'high'
  tctx.drawImage(canvas, 0, 0, 336, 450)
  return { png: canvas.toBuffer('image/png'), thumbJpeg: thumb.toBuffer('image/jpeg', 85) }
}
