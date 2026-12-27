import type { CharClass } from '../api.ts'
import { t } from '../i18n/index.ts'
import { esc } from '../lib/html.ts'
import { state } from '../state.ts'
import { render } from '../ui.ts'
import { showConsent } from './consent.ts'
import { showResult } from './result.ts'

const CLASSES: { id: CharClass; color: string; icon: string }[] = [
  { id: 'warrior', color: '#fc8701', icon: '⚔️' },
  { id: 'hero', color: '#1d67b4', icon: '🗡️' },
  { id: 'mage', color: '#7c3aad', icon: '🪄' },
  { id: 'healer', color: '#228b4c', icon: '✨' },
  { id: 'monk', color: '#c82828', icon: '🥋' },
  { id: 'gambler', color: '#ebb414', icon: '🎲' },
]

export function showCharacter(): void {
  const s = t()
  const el = render(`
    <div class="screen-body">
      <h2 class="text-2xl font-bold">${esc(s.chooseClassTitle)}</h2>
      <div class="grid grid-cols-2 gap-3">
        ${CLASSES.map(
          (c) => `<button data-c="${c.id}" class="flex flex-col items-center gap-1 rounded-2xl border-4 p-4 text-white shadow ${
            state.charClass === c.id ? 'border-slate-900' : 'border-transparent'
          }" style="background:${c.color}"><span class="text-4xl">${c.icon}</span><span class="font-bold">${esc(s.classes[c.id])}</span></button>`,
        ).join('')}
      </div>
      <button id="next" class="btn-primary mt-auto">${esc(s.next)}</button>
      <button id="back" class="btn-secondary">${esc(s.back)}</button>
    </div>`)
  el.querySelectorAll<HTMLButtonElement>('[data-c]').forEach((b) =>
    b.addEventListener('click', () => {
      state.charClass = b.dataset.c as CharClass
      showCharacter()
    }),
  )
  el.querySelector('#next')!.addEventListener('click', showConsent)
  el.querySelector('#back')!.addEventListener('click', showResult)
}
