import { t } from '../i18n/index.ts'
import { esc } from '../lib/html.ts'
import { header, render } from '../ui.ts'
import { showStart } from './start.ts'

export function showComplete(imageBase64: string): void {
  const s = t()
  const el = render(`
    ${header(s.completeTitle)}
    <div class="screen-body items-center gap-4">
      <div class="w-full overflow-hidden rounded-2xl border-2 border-gray-100 shadow-lg">
        <img src="data:image/png;base64,${imageBase64}" class="w-full bg-white" alt="sticker" />
      </div>
      <div class="w-full space-y-2 rounded-xl border border-amber-200 bg-amber-50 p-4 text-center">
        <p class="text-sm font-bold text-amber-800">${esc(s.saveWarn)}</p>
        <p class="text-sm text-amber-700">${esc(s.savePhone)}</p>
        <p class="text-sm text-amber-700">${esc(s.savePc)}</p>
      </div>
      <p class="mt-2 text-center text-sm text-gray-400">${esc(s.registered)}</p>
      <a href="/ranking.html" class="btn-primary block text-center">${esc(s.rankingLink)}</a>
      <button id="again" class="btn-secondary">${esc(s.playAgain)}</button>
    </div>`)
  el.querySelector('#again')!.addEventListener('click', showStart)
}
