import { t } from '../i18n/index.ts'
import { esc } from '../lib/html.ts'
import { state } from '../state.ts'
import { header, render } from '../ui.ts'
import { showQuiz } from './quiz.ts'

export function showIntro(): void {
  const s = t()
  const el = render(`
    ${header(s.introTitle)}
    <div class="screen-body items-center justify-center gap-6">
      <p class="text-center text-lg text-slate-700">${s.welcome(esc(state.name))}</p>
      <div class="w-full space-y-3 rounded-xl bg-white p-5 shadow-sm">
        <p class="text-sm font-bold text-slate-700">${esc(s.rulesTitle)}</p>
        <ul class="space-y-2 text-sm text-gray-600">
          ${s.rules.map((r) => `<li>• ${r}</li>`).join('')}
        </ul>
      </div>
      <button id="btn-start-quiz" class="btn-primary w-full py-4 text-lg">${esc(s.startQuiz)}</button>
    </div>`)
  el.querySelector('#btn-start-quiz')!.addEventListener('click', () => void showQuiz())
}
