import { generateSticker, getTips, StickerError } from '../api.ts'
import { t } from '../i18n/index.ts'
import { esc } from '../lib/html.ts'
import { deviceId, state } from '../state.ts'
import { render } from '../ui.ts'
import { showCamera } from './camera.ts'
import { showComplete } from './complete.ts'
import { showLanguage } from './language.ts'
import { showName } from './name.ts'

interface Card { label: string; question: string; answer: string; explanation: string }

/** Wrong answers are reviewed; a perfect score gets a few extra "one-point tips". */
async function cards(): Promise<Card[]> {
  const s = t()
  const wrong = state.reviews.filter((r) => !r.correct).map((r) => ({ label: s.reviewLabel, ...r }))
  if (wrong.length > 0) return wrong
  try {
    return (await getTips(state.quizToken)).tips.map((x) => ({ label: s.tipLabel, ...x }))
  } catch {
    return []
  }
}

export async function showGenerating(): Promise<void> {
  const s = t()
  const el = render(`
    <div class="screen-body items-center">
      <h2 class="text-2xl font-bold">${esc(s.generatingTitle)}</h2>
      <div class="spinner"></div>
      <p class="text-center text-sm text-slate-500">${esc(s.generatingHint)}</p>
      <div id="card" class="w-full rounded-xl bg-white p-4 text-sm leading-relaxed shadow-sm"></div>
    </div>`)
  const cardEl = el.querySelector<HTMLElement>('#card')!
  cardEl.classList.add('hidden')

  let timer: number | undefined
  const list = await cards()
  if (list.length > 0) {
    let i = 0
    const show = () => {
      const c = list[i % list.length]
      cardEl.classList.remove('hidden')
      cardEl.innerHTML = `
        <p class="mb-1 text-xs font-bold text-indigo-600">${esc(c.label)}</p>
        <p class="mb-2 font-bold">${esc(c.question)}</p>
        <p class="mb-1"><span class="font-semibold text-green-700">${esc(s.answerLabel)}:</span> ${esc(c.answer)}</p>
        <p class="text-slate-600">${esc(c.explanation)}</p>`
      i++
    }
    show()
    timer = window.setInterval(show, 7000)
  }

  try {
    const r = await generateSticker({
      resultToken: state.result!.resultToken,
      name: state.name,
      charClass: state.charClass,
      deviceId: deviceId(),
      photo: state.photo,
    })
    clearInterval(timer)
    state.photo = '' // the selfie is dropped from the browser as soon as it was used
    showComplete(r.image)
  } catch (e) {
    clearInterval(timer)
    showFailure(e instanceof StickerError ? e.code : 'generation_failed')
  }
}

function showFailure(code: string): void {
  const s = t()
  const message =
    code === 'device_limit' ? s.limitDevice
    : code === 'global_limit' ? s.limitGlobal
    : code === 'already_used' ? s.usedResult
    : code === 'name_blocked' ? s.nameBlocked
    : s.generateFailed
  const limited = code === 'device_limit' || code === 'global_limit'
  const el = render(`
    <div class="screen-body items-center justify-center text-center">
      <p class="text-red-600">${esc(message)}</p>
      ${limited ? `<p class="text-sm text-slate-600">${esc(s.limitReachedCanQuiz)}</p>` : ''}
      ${code === 'name_blocked' ? `<button id="rename" class="btn-primary">${esc(s.back)}</button>` : ''}
      ${!limited && code !== 'already_used' && code !== 'name_blocked' ? `<button id="retry" class="btn-primary">${esc(s.retry)}</button>` : ''}
      <button id="home" class="btn-secondary">${esc(s.playAgain)}</button>
    </div>`)
  el.querySelector('#retry')?.addEventListener('click', showCamera)
  el.querySelector('#rename')?.addEventListener('click', showName)
  el.querySelector('#home')!.addEventListener('click', showLanguage)
}
