import { t } from '../i18n/index.ts'
import { esc } from '../lib/html.ts'
import { render } from '../ui.ts'
import { showCamera } from './camera.ts'
import { showCharacter } from './character.ts'

export function showConsent(): void {
  const s = t()
  const el = render(`
    <div class="screen-body">
      <h2 class="text-2xl font-bold">${esc(s.consentTitle)}</h2>
      <p class="rounded-lg bg-amber-50 p-3 text-sm font-semibold text-amber-800">${esc(s.limitNotice)}</p>
      <ul class="flex list-disc flex-col gap-2 pl-5 text-sm leading-relaxed text-slate-700">
        <li>${esc(s.consentPhoto)}</li>
        <li>${esc(s.consentStored)}</li>
        <li>${esc(s.nameNotice)}</li>
      </ul>
      <label class="flex items-center gap-3 rounded-lg bg-white p-3 shadow-sm">
        <input id="agree" type="checkbox" class="h-6 w-6" />
        <span class="font-semibold">${esc(s.consentCheck)}</span>
      </label>
      <button id="next" class="btn-primary mt-auto" disabled>${esc(s.takePhoto)}</button>
      <button id="back" class="btn-secondary">${esc(s.back)}</button>
    </div>`)
  const agree = el.querySelector<HTMLInputElement>('#agree')!
  const next = el.querySelector<HTMLButtonElement>('#next')!
  agree.addEventListener('change', () => (next.disabled = !agree.checked))
  next.addEventListener('click', showCamera)
  el.querySelector('#back')!.addEventListener('click', showCharacter)
}
