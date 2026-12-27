import { checkName } from '../api.ts'
import { t } from '../i18n/index.ts'
import { esc } from '../lib/html.ts'
import { isValidName, normalizeName, sanitizeInput, NAME_MAX } from '../lib/name.ts'
import { state } from '../state.ts'
import { render } from '../ui.ts'
import { showLanguage } from './language.ts'
import { showQuiz } from './quiz.ts'

export function showName(): void {
  const s = t()
  const el = render(`
    <div class="screen-body">
      <h2 class="text-2xl font-bold">${esc(s.nameTitle)}</h2>
      <label class="text-sm font-medium text-slate-700" for="name">${esc(s.nameLabel)}</label>
      <input id="name" type="text" inputmode="latin" lang="en" autocomplete="off" autocorrect="off" autocapitalize="off"
        spellcheck="false" maxlength="${NAME_MAX + 4}" enterkeyhint="done" placeholder="${esc(s.namePlaceholder)}"
        class="w-full rounded-xl border-2 border-slate-200 px-4 py-3 text-lg focus:border-indigo-400 focus:outline-none" />
      <p class="text-sm text-slate-500">${esc(s.nameHint)}</p>
      <p class="rounded-lg bg-amber-50 p-3 text-sm text-amber-800">${esc(s.nameNotice)}</p>
      <p id="error" class="hidden text-sm font-semibold text-red-600">${esc(s.nameInvalid)}</p>
      <button id="next" class="btn-primary mt-auto" disabled>${esc(s.next)}</button>
      <button id="back" class="btn-secondary">${esc(s.back)}</button>
    </div>`)
  const input = el.querySelector<HTMLInputElement>('#name')!
  const next = el.querySelector<HTMLButtonElement>('#next')!
  const error = el.querySelector<HTMLElement>('#error')!
  input.value = state.name

  const refresh = () => {
    const ok = isValidName(input.value)
    next.disabled = !ok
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
    showQuiz()
  }
  input.addEventListener('keydown', (e) => e.key === 'Enter' && go())
  next.addEventListener('click', go)
  el.querySelector('#back')!.addEventListener('click', showLanguage)
  refresh()
  input.focus()
}
