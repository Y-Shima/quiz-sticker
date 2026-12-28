import { getLang, setLang, STRINGS_BY_LANG, t } from '../i18n/index.ts'
import { esc } from '../lib/html.ts'
import { LANGS, type Lang } from '../lib/lang.ts'
import { render } from '../ui.ts'
import { showIntro } from './intro.ts'

const LABEL: Record<Lang, string> = { ja: '日本語', en: 'English', zh: '中文' }

/** First screen: the description, a language switch, and the start button. */
export function showStart(): void {
  const s = t()
  const others = LANGS.filter((l) => l !== getLang())
  const el = render(`
    <div class="flex flex-1 flex-col items-center justify-center gap-5 px-6 py-8 text-center">
      <div class="text-6xl">🎯</div>
      <div>
        <h1 class="text-3xl font-bold text-slate-800">${esc(s.appTitle)}</h1>
        <p class="mt-3 text-base leading-relaxed text-gray-500">${s.startDesc}</p>
      </div>
      <div class="grid w-full grid-cols-3 gap-2">
        ${LANGS.map(
          (l) => `<button data-lang="${l}" class="rounded-xl border-2 px-2 py-3 text-base font-bold ${
            l === getLang() ? 'border-indigo-600 bg-indigo-50 text-indigo-700' : 'border-gray-200 bg-white text-gray-700'
          }">${LABEL[l]}</button>`,
        ).join('')}
      </div>
      <div class="flex w-full flex-col gap-2">
        ${others
          .map(
            (l) => `<button data-lang="${l}" class="w-full rounded-xl bg-white p-3 text-left shadow-sm">
              <span class="mr-2 rounded bg-slate-200 px-2 py-0.5 text-xs font-bold text-slate-600">${LABEL[l]}</span>
              <span class="text-sm leading-relaxed text-gray-500">${STRINGS_BY_LANG[l].startDesc.replace(/<br>/g, ' ')}</span>
            </button>`,
          )
          .join('')}
      </div>
      <button id="btn-start" class="btn-primary">${esc(s.startButton)}</button>
      <a href="/ranking.html" class="text-sm font-semibold text-indigo-600 underline">${esc(s.rankingLink)}</a>
      <p class="text-xs leading-relaxed text-gray-400">${esc(s.aboutQuestions)}</p>
    </div>`)
  el.querySelectorAll<HTMLButtonElement>('[data-lang]').forEach((b) =>
    b.addEventListener('click', () => {
      setLang(b.dataset.lang as Lang)
      showStart()
    }),
  )
  el.querySelector('#btn-start')!.addEventListener('click', showIntro)
}
