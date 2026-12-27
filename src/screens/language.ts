import { getLang, setLang, t } from '../i18n/index.ts'
import { LANGS, type Lang } from '../lib/lang.ts'
import { esc } from '../lib/html.ts'
import { render } from '../ui.ts'
import { showName } from './name.ts'

const LABEL: Record<Lang, string> = { ja: '日本語', en: 'English', zh: '中文' }

export function showLanguage(): void {
  const s = t()
  const el = render(`
    <div class="screen-body items-stretch justify-center">
      <h1 class="text-center text-3xl font-extrabold text-indigo-700">${esc(s.appTitle)}</h1>
      <p class="text-center text-slate-600">${esc(s.tagline)}</p>
      <p class="mt-4 text-center text-sm font-semibold text-slate-500">${esc(s.chooseLanguage)}</p>
      <div class="grid grid-cols-3 gap-2">
        ${LANGS.map(
          (l) => `<button data-lang="${l}" class="rounded-xl border-2 px-2 py-3 text-base font-bold ${
            l === getLang() ? 'border-indigo-600 bg-indigo-50 text-indigo-700' : 'border-slate-200 bg-white text-slate-700'
          }">${LABEL[l]}</button>`,
        ).join('')}
      </div>
      <button id="start" class="btn-primary mt-2">${esc(s.start)}</button>
      <a href="/ranking.html" class="text-center text-sm font-semibold text-indigo-600 underline">${esc(s.rankingLink)}</a>
      <p class="mt-6 text-xs leading-relaxed text-slate-400">${esc(s.aboutQuestions)}</p>
    </div>`)
  el.querySelectorAll<HTMLButtonElement>('[data-lang]').forEach((b) =>
    b.addEventListener('click', () => {
      setLang(b.dataset.lang as Lang)
      showLanguage()
    }),
  )
  el.querySelector('#start')!.addEventListener('click', showName)
}
