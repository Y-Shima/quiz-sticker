const root = () => document.getElementById('app')!

/** Replaces the whole screen. */
export function render(html: string): HTMLElement {
  const el = root()
  el.innerHTML = html
  return el
}
