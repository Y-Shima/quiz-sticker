import type { CharClass } from '../api.ts'
import { t } from '../i18n/index.ts'
import { esc } from '../lib/html.ts'
import { state } from '../state.ts'
import { header, render } from '../ui.ts'
import { showCamera } from './camera.ts'
import { showGenerating } from './generating.ts'

const CLASSES: { id: CharClass; icon: string }[] = [
  { id: 'warrior', icon: '⚔' },
  { id: 'hero', icon: '🛡' },
  { id: 'mage', icon: '🧙' },
  { id: 'healer', icon: '✨' },
  { id: 'monk', icon: '👊' },
  { id: 'gambler', icon: '🎲' },
]

export function showCharacter(): void {
  const s = t()
  const el = render(`
    ${header(s.characterTitle)}
    <div class="screen-body justify-center gap-6">
      <p class="text-center text-gray-600">${esc(s.characterDesc)}</p>
      <div class="grid grid-cols-2 gap-4">
        ${CLASSES.map(
          (c) => `<button class="card-option character-card" data-type="${c.id}">
            <span class="mb-2 text-4xl">${c.icon}</span>
            <span class="text-sm font-semibold text-gray-700">${esc(s.classes[c.id])}</span>
          </button>`,
        ).join('')}
      </div>
      <button id="next" class="btn-primary mt-4" disabled>${esc(s.next)}</button>
      <button id="back" class="btn-secondary">${esc(s.back)}</button>
    </div>`)
  const cards = el.querySelectorAll<HTMLButtonElement>('.character-card')
  const next = el.querySelector<HTMLButtonElement>('#next')!
  let selected: CharClass | null = null
  cards.forEach((c) =>
    c.addEventListener('click', () => {
      cards.forEach((x) => x.classList.remove('card-option-selected'))
      c.classList.add('card-option-selected')
      selected = c.dataset.type as CharClass
      next.disabled = false
    }),
  )
  next.addEventListener('click', () => {
    if (!selected) return
    state.charClass = selected
    void showGenerating()
  })
  el.querySelector('#back')!.addEventListener('click', showCamera)
}
