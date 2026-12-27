import { t } from '../i18n/index.ts'
import { esc } from '../lib/html.ts'
import { photoToJpegBase64 } from '../lib/photo.ts'
import { state } from '../state.ts'
import { render } from '../ui.ts'
import { showConsent } from './consent.ts'
import { showGenerating } from './generating.ts'

export function showCamera(): void {
  const s = t()
  const el = render(`
    <div class="screen-body items-center">
      <h2 class="self-start text-2xl font-bold">${esc(s.takePhoto)}</h2>
      <div id="preview" class="flex min-h-64 w-full items-center justify-center rounded-2xl border-2 border-dashed border-slate-300 bg-white p-2"></div>
      <p id="error" class="hidden text-sm font-semibold text-red-600">${esc(s.photoError)}</p>
      <input id="file" type="file" accept="image/*" capture="user" class="hidden" />
      <button id="pick" class="btn-secondary mt-auto">${esc(s.choosePhoto)}</button>
      <button id="use" class="btn-primary" disabled>${esc(s.usePhoto)}</button>
      <button id="back" class="btn-secondary">${esc(s.back)}</button>
    </div>`)
  const file = el.querySelector<HTMLInputElement>('#file')!
  const use = el.querySelector<HTMLButtonElement>('#use')!
  const error = el.querySelector<HTMLElement>('#error')!
  const preview = el.querySelector<HTMLElement>('#preview')!
  state.photo = ''
  el.querySelector('#pick')!.addEventListener('click', () => file.click())
  file.addEventListener('change', async () => {
    const f = file.files?.[0]
    if (!f) return
    try {
      const { base64, url } = await photoToJpegBase64(f)
      state.photo = base64
      preview.innerHTML = `<img src="${url}" alt="" class="max-h-80 rounded-xl" />`
      error.classList.add('hidden')
      use.disabled = false
    } catch {
      state.photo = ''
      use.disabled = true
      error.classList.remove('hidden')
    }
  })
  use.addEventListener('click', showGenerating)
  el.querySelector('#back')!.addEventListener('click', showConsent)
}
