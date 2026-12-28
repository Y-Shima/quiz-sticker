import { t } from '../i18n/index.ts'
import { esc } from '../lib/html.ts'
import { state } from '../state.ts'
import { header, render } from '../ui.ts'
import { showStart } from './start.ts'

const cardHtml = (c: { question: string; answer: string; explanation: string }, answerLabel: string) => `
  <div class="rounded-lg bg-white p-3 shadow-sm">
    <p class="text-sm text-gray-500">${esc(c.question)}</p>
    <p class="mt-1 text-sm text-slate-700"><span class="font-semibold text-green-700">${esc(answerLabel)}:</span> ${esc(c.answer)}</p>
    <p class="mt-1 text-sm text-slate-700">→ ${esc(c.explanation)}</p>
  </div>`

/** The review stays on the completion screen: the missed questions, or one tip after a perfect score. */
function reviewHtml(): string {
  const s = t()
  const wrong = state.reviews.filter((r) => !r.correct)
  if (wrong.length > 0) return `<div class="w-full space-y-3"><p class="text-sm font-bold text-gray-600">${esc(s.wrongHeader)}</p>${wrong.map((w) => cardHtml(w, s.answerLabel)).join('')}</div>`
  if (state.tips.length > 0) return `<div class="w-full space-y-3"><p class="text-sm font-bold text-gray-600">${esc(s.tipHeader)}</p>${state.tips.map((x) => cardHtml(x, s.answerLabel)).join('')}</div>`
  return ''
}

export function showComplete(imageBase64: string): void {
  const s = t()
  const el = render(`
    ${header(s.completeTitle)}
    <div class="screen-body items-center gap-4">
      <div class="w-full overflow-hidden rounded-2xl border-2 border-gray-100 shadow-lg">
        <img src="data:image/png;base64,${imageBase64}" class="w-full bg-white" alt="sticker" />
      </div>
      <div class="w-full space-y-2 rounded-xl border border-amber-200 bg-amber-50 p-4 text-center">
        <p class="text-sm font-bold text-amber-800">${esc(s.saveWarn)}</p>
        <p class="text-sm text-amber-700">${esc(s.savePhone)}</p>
        <p class="text-sm text-amber-700">${esc(s.savePc)}</p>
      </div>
      ${reviewHtml()}
      <p class="mt-2 text-center text-sm text-gray-400">${esc(s.registered)}</p>
      <a href="/ranking.html" class="btn-primary block text-center">${esc(s.rankingLink)}</a>
      <button id="again" class="btn-secondary">${esc(s.playAgain)}</button>
    </div>`)
  el.querySelector('#again')!.addEventListener('click', showStart)
}
