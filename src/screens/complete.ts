import { t } from '../i18n/index.ts'
import { esc } from '../lib/html.ts'
import { render } from '../ui.ts'
import { showLanguage } from './language.ts'

export function showComplete(imageBase64: string): void {
  const s = t()
  const el = render(`
    <div class="screen-body items-center">
      <h2 class="text-2xl font-bold">${esc(s.stickerDone)}</h2>
      <img src="data:image/png;base64,${imageBase64}" alt="sticker" class="w-full rounded-xl bg-white shadow" />
      <p class="text-center text-sm text-slate-600">${esc(s.saveHint)}</p>
      <a href="/ranking.html" class="btn-primary block text-center">${esc(s.rankingLink)}</a>
      <button id="again" class="btn-secondary">${esc(s.playAgain)}</button>
    </div>`)
  el.querySelector('#again')!.addEventListener('click', showLanguage)
}
