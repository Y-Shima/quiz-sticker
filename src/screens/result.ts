import { t } from '../i18n/index.ts'
import { esc } from '../lib/html.ts'
import { state } from '../state.ts'
import { render } from '../ui.ts'
import { showCharacter } from './character.ts'
import { showLanguage } from './language.ts'

export function showResult(): void {
  const s = t()
  const r = state.result!
  const label = { BEGINNER: s.rankBeginner, DEVELOPER: s.rankDeveloper, EXPERT: s.rankExpert }[r.rank]
  const color = { BEGINNER: 'text-green-600', DEVELOPER: 'text-blue-600', EXPERT: 'text-yellow-500' }[r.rank]
  const el = render(`
    <div class="screen-body items-center justify-center text-center">
      <h2 class="text-2xl font-bold">${esc(s.resultTitle)}</h2>
      <p class="text-slate-500">${esc(state.name)}</p>
      <p class="text-5xl font-extrabold ${color}">${esc(label)}</p>
      <p class="text-xl font-semibold">${esc(s.scoreOf(r.score, 5))}</p>
      <p class="text-sm text-slate-500">${esc(s.totalTime((r.timeMs / 1000).toFixed(1)))}</p>
      <button id="make" class="btn-primary mt-4">${esc(s.makeSticker)}</button>
      <button id="again" class="btn-secondary">${esc(s.playAgain)}</button>
    </div>`)
  el.querySelector('#make')!.addEventListener('click', showCharacter)
  el.querySelector('#again')!.addEventListener('click', showLanguage)
}
