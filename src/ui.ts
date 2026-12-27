import { esc } from './lib/html.ts'

const root = () => document.getElementById('app')!

/** Replaces the whole screen. */
export function render(html: string): HTMLElement {
  const el = root()
  el.innerHTML = html
  window.scrollTo(0, 0)
  return el
}

/** The dark title bar every screen (except the first and the generating screen) starts with. */
export const header = (title: string, extra = '') => `<div class="screen-header"><h2 class="screen-title">${esc(title)}${extra}</h2></div>`
