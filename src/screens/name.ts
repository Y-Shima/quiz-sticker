import { checkName } from '../api.ts'
import { t } from '../i18n/index.ts'
import { esc } from '../lib/html.ts'
import { isValidName, normalizeName, sanitizeInput, NAME_MAX } from '../lib/name.ts'
import { state } from '../state.ts'
import { header, render } from '../ui.ts'
import { showConsent } from './consent.ts'
import { showResult } from './result.ts'

const NAME_KEY = 'quiz-sticker.name'

export function showName(): void {
  const s = t()
  const el = render(`
    ${header(s.nameTitle)}
    <div class="screen-body">
      <div>
        <label class="mb-1 block text-sm font-medium text-gray-700" for="name">${esc(s.nameLabel)}</label>
        <input id="name" type="text" inputmode="email" lang="en" autocomplete="off" autocorrect="off" autocapitalize="characters"
          spellcheck="false" maxlength="${NAME_MAX + 4}" enterkeyhint="done" placeholder="${esc(s.namePlaceholder)}"
          class="w-full rounded-xl border-2 border-gray-200 px-4 py-3 text-lg uppercase focus:border-indigo-400 focus:outline-none" />
        <p class="mt-1 text-sm text-gray-500">${esc(s.nameHint)}</p>
      </div>
      <p class="rounded-lg bg-amber-50 p-3 text-sm text-amber-800">${esc(s.nameNotice)}</p>
      <p id="error" class="hidden text-sm font-semibold text-red-600">${esc(s.nameInvalid)}</p>
      <button id="next" class="btn-primary mt-4" disabled>${esc(s.next)}</button>
      <button id="back" class="btn-secondary">${esc(s.back)}</button>
    </div>`)
  const input = el.querySelector<HTMLInputElement>('#name')!
  const next = el.querySelector<HTMLButtonElement>('#next')!
  const error = el.querySelector<HTMLElement>('#error')!
  input.value = state.name || sanitizeInput(localStorage.getItem(NAME_KEY) ?? '')

  const refresh = () => {
    const ok = isValidName(input.value)
    next.disabled = !ok
    error.textContent = s.nameInvalid
    error.classList.toggle('hidden', ok || input.value === '')
  }
  // Remove disallowed characters as they are typed (also after an IME confirms its text).
  const clean = () => {
    const cleaned = sanitizeInput(input.value)
    if (cleaned !== input.value) input.value = cleaned
    refresh()
  }
  input.addEventListener('input', (e) => {
    if (!(e as InputEvent).isComposing) clean()
  })
  input.addEventListener('compositionend', clean)
  const go = async () => {
    if (!isValidName(input.value) || next.disabled) return
    const name = normalizeName(input.value)
    next.disabled = true
    try {
      const r = await checkName(name)
      if (!r.ok) {
        error.textContent = r.reason === 'blocked' ? s.nameBlocked : s.nameInvalid
        error.classList.remove('hidden')
        return
      }
    } catch {
      // the server check is repeated when the sticker is made; do not block the quiz on a network error
    } finally {
      next.disabled = !isValidName(input.value)
    }
    state.name = name
    localStorage.setItem(NAME_KEY, name) // offered again next time
    showConsent()
  }
  input.addEventListener('keydown', (e) => e.key === 'Enter' && void go())
  next.addEventListener('click', () => void go())
  el.querySelector('#back')!.addEventListener('click', showResult)
  refresh()
  input.focus()
}
