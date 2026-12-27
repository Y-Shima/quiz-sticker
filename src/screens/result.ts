import { t } from '../i18n/index.ts'
import { esc } from '../lib/html.ts'
import { state } from '../state.ts'
import { header, render } from '../ui.ts'
import { showConsent } from './consent.ts'
import { showStart } from './start.ts'

export function showResult(): void {
  const s = t()
  const r = state.result!
  const emoji = r.rank === 'EXPERT' ? '🏆' : r.rank === 'DEVELOPER' ? '⭐' : '🌱'
  const color = r.rank === 'EXPERT' ? 'text-yellow-500' : r.rank === 'DEVELOPER' ? 'text-blue-500' : 'text-green-500'
  const el = render(`
    ${header(s.resultTitle)}
    <div class="screen-body items-center gap-6">
      ${r.score === 5 ? '<p class="text-4xl">🎉🎊🎉</p>' : ''}
      <div class="text-center">
        <p class="text-5xl font-bold text-slate-800">${r.score}<span class="text-2xl text-gray-400">/5</span></p>
        <p class="mt-1 text-gray-500">${esc(s.correctLabel)}</p>
      </div>
      <div class="w-full rounded-xl bg-white p-4 text-center shadow-sm">
        <p class="text-sm text-gray-500">${esc(s.yourRank)}</p>
        <p class="${color} mt-1 text-3xl font-bold">${emoji} ${esc(r.rank)}</p>
      </div>
      <div class="flex gap-4 text-center">
        <div class="flex-1 rounded-xl bg-white p-3 shadow-sm">
          <p class="text-sm text-gray-500">${esc(s.answerTime)}</p>
          <p class="text-lg font-bold">${esc(s.secondsTotal((r.timeMs / 1000).toFixed(1)))}</p>
        </div>
      </div>
      <div class="mt-4 w-full space-y-3">
        <button id="btn-create-sticker" class="btn-primary w-full">${esc(s.createSticker)}</button>
        <button id="btn-again" class="btn-secondary">${esc(s.playAgain)}</button>
      </div>
    </div>`)
  el.querySelector('#btn-create-sticker')!.addEventListener('click', showConsent)
  el.querySelector('#btn-again')!.addEventListener('click', showStart)
}
