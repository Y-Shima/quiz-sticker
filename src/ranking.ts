import './style.css'
import { getLang, initLang, setLang, t } from './i18n/index.ts'
import { esc } from './lib/html.ts'
import { LANGS, type Lang } from "./lib/lang.ts"

interface Entry { id: string; name: string; score: number; timeMs: number; rank: string; image: string }

const BASE = (import.meta.env.VITE_RANKING_URL ?? '').replace(/\/$/, '')
const REFRESH_MS = 15_000
const LABEL: Record<Lang, string> = { ja: '日本語', en: 'English', zh: '中文' }
const RANK_COLOR: Record<string, string> = { EXPERT: 'text-yellow-400', DEVELOPER: 'text-sky-400', BEGINNER: 'text-green-400' }

let entries: Entry[] | null = null
let failed = false

function view(): void {
  const s = t()
  const app = document.getElementById('app')!
  const list = entries ?? []
  app.innerHTML = `
    <header class="mb-4 flex flex-wrap items-center justify-between gap-3">
      <h1 class="text-3xl font-extrabold text-indigo-300">${esc(s.rankingTitle)}</h1>
      <div class="flex items-center gap-2">
        ${LANGS.map((l) => `<button data-lang="${l}" class="rounded-lg px-2 py-1 text-sm font-semibold ${l === getLang() ? 'bg-indigo-500 text-white' : 'bg-slate-700 text-slate-200'}">${LABEL[l]}</button>`).join('')}
        <a href="/" class="rounded-lg bg-indigo-500 px-3 py-1 text-sm font-bold text-white">${esc(s.backToQuiz)}</a>
      </div>
    </header>
    ${failed && entries === null ? `<p class="text-amber-300">${esc(s.rankingLoadError)}</p>` : ''}
    ${entries !== null && list.length === 0 ? `<p class="text-slate-300">${esc(s.rankingEmpty)}</p>` : ''}
    <ol class="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
      ${list
        .map(
          (e, i) => `
        <li class="flex flex-col items-center rounded-2xl bg-slate-800 p-2 text-center ${i < 3 ? 'ring-2 ring-yellow-400' : ''}">
          <span class="self-start px-1 text-lg font-extrabold ${i < 3 ? 'text-yellow-300' : 'text-slate-400'}">#${i + 1}</span>
          <img src="${esc(`${BASE}/${e.image}`)}" alt="" loading="lazy" class="w-full rounded-lg bg-white" />
          <span class="mt-1 w-full truncate text-lg font-bold">${esc(e.name)}</span>
          <span class="text-sm ${RANK_COLOR[e.rank] ?? 'text-slate-300'}">${esc(e.rank)}</span>
          <span class="text-sm text-slate-300">${esc(s.rankingScore(e.score, 5))} · ${esc(s.rankingTime((e.timeMs / 1000).toFixed(1)))}</span>
        </li>`,
        )
        .join('')}
    </ol>`
  app.querySelectorAll<HTMLButtonElement>('[data-lang]').forEach((b) =>
    b.addEventListener('click', () => {
      setLang(b.dataset.lang as Lang)
      document.title = `AWS Quiz Challenge - ${t().rankingTitle}`
      view()
    }),
  )
}

async function load(): Promise<void> {
  try {
    const res = await fetch(`${BASE}/ranking/ranking.json`)
    if (res.status === 403 || res.status === 404) {
      entries = [] // nothing has been published yet
    } else if (res.ok) {
      entries = ((await res.json()) as { entries: Entry[] }).entries
    } else {
      throw new Error(String(res.status))
    }
    failed = false
  } catch {
    failed = true
  }
  view()
}

initLang()
document.title = `AWS Quiz Challenge - ${t().rankingTitle}`
view()
void load()
setInterval(() => document.visibilityState === 'visible' && void load(), REFRESH_MS)
document.addEventListener('visibilitychange', () => document.visibilityState === 'visible' && void load())
