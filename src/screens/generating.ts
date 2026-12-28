import { generateSticker, getTips, StickerError } from '../api.ts'
import { t } from '../i18n/index.ts'
import { esc } from '../lib/html.ts'
import { deviceId, state } from '../state.ts'
import { render } from '../ui.ts'
import { showCamera } from './camera.ts'
import { showComplete } from './complete.ts'
import { showName } from './name.ts'
import { showStart } from './start.ts'

interface Card { question: string; answer: string; explanation: string }

const cardHtml = (c: Card) => `
  <div class="rounded-lg bg-white p-3 shadow-sm">
    <p class="text-sm text-gray-500">${esc(c.question)}</p>
    <p class="mt-1 text-sm text-slate-700"><span class="font-semibold text-green-700">${esc(t().answerLabel)}:</span> ${esc(c.answer)}</p>
    <p class="mt-1 text-sm text-slate-700">→ ${esc(c.explanation)}</p>
  </div>`

export async function showGenerating(): Promise<void> {
  const s = t()
  const wrong = state.reviews.filter((r) => !r.correct)
  state.tips = []
  const perfect = wrong.length === 0 && state.result?.score === 5
  const el = render(`
    <div class="flex flex-1 flex-col items-center justify-center px-6">
      <div class="w-full space-y-4 text-center">
        <div class="spinner mx-auto"></div>
        <div>
          <h2 class="text-xl font-bold text-slate-800">${esc(s.generatingTitle)}</h2>
          <p class="mt-2 text-sm text-gray-500">${esc(s.generatingDesc)}</p>
        </div>
        <div id="extra" class="text-left"></div>
      </div>
    </div>`)
  const extra = el.querySelector<HTMLElement>('#extra')!

  if (!perfect && wrong.length > 0) {
    extra.innerHTML = `<div class="max-h-60 space-y-3 overflow-y-auto px-1">
      <p class="text-sm font-bold text-gray-600">${esc(s.wrongHeader)}</p>${wrong.map(cardHtml).join('')}</div>`
  } else if (perfect) {
    extra.innerHTML = `<div class="mt-2 text-center"><p class="text-2xl">🎉🎊🎉</p><p class="mt-2 text-lg font-bold text-yellow-600">${esc(s.perfect)}</p></div>`
    // a few "one-point tips" from questions that were not asked, while the sticker is being made
    getTips(state.quizToken)
      .then(({ tips }) => {
        state.tips = tips.slice(0, 1) // one tip; the completion screen shows the same one
        if (state.tips.length === 0 || !extra.isConnected) return
        extra.insertAdjacentHTML('beforeend', `<div class="mt-4 space-y-3 px-1">
          <p class="text-sm font-bold text-gray-600">${esc(s.tipHeader)}</p>${state.tips.map(cardHtml).join('')}</div>`)
      })
      .catch(() => undefined)
  }

  try {
    const r = await generateSticker({
      resultToken: state.result!.resultToken,
      name: state.name,
      charClass: state.charClass,
      deviceId: deviceId(),
      photo: state.photo,
    })
    state.photo = '' // the selfie is dropped from the browser as soon as it was used
    showComplete(r.image)
  } catch (e) {
    showFailure(e instanceof StickerError ? e.code : 'generation_failed')
  }
}

function showFailure(code: string): void {
  const s = t()
  const limited = code === 'device_limit' || code === 'global_limit'
  const message =
    code === 'device_limit' ? s.limitDevice
    : code === 'global_limit' ? s.limitGlobal
    : code === 'already_used' ? s.usedResult
    : code === 'name_blocked' ? s.nameBlocked
    : s.generateFailed
  const el = render(`
    <div class="flex flex-1 flex-col items-center justify-center gap-6 px-6 text-center">
      <div class="text-5xl">😢</div>
      <div>
        <h2 class="text-xl font-bold text-slate-800">${esc(s.failedTitle)}</h2>
        <p class="mt-2 text-gray-500">${esc(message)}</p>
        ${limited ? `<p class="mt-2 text-sm text-gray-500">${esc(s.limitReachedCanQuiz)}</p>` : ''}
      </div>
      ${code === 'name_blocked' ? `<button id="rename" class="btn-primary">${esc(s.nameTitle)}</button>` : ''}
      ${!limited && code !== 'already_used' && code !== 'name_blocked' ? `<button id="retry" class="btn-primary">🔄 ${esc(s.retry)}</button>` : ''}
      <button id="home" class="btn-secondary">${esc(s.playAgain)}</button>
    </div>`)
  el.querySelector('#retry')?.addEventListener('click', showCamera)
  el.querySelector('#rename')?.addEventListener('click', showName)
  el.querySelector('#home')!.addEventListener('click', showStart)
}
