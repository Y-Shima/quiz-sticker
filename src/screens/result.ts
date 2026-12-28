import { getStatus, type Availability } from '../api.ts'
import { t } from '../i18n/index.ts'
import { esc } from '../lib/html.ts'
import { deviceId, state } from '../state.ts'
import { header, render } from '../ui.ts'
import { showName } from './name.ts'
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
      <div id="action" class="mt-2 w-full space-y-3"><p class="text-center text-sm text-gray-400">${esc(s.statusChecking)}</p></div>
    </div>`)
  const action = el.querySelector<HTMLElement>('#action')!

  const show = (a: Availability) => {
    if (a.available) {
      // the first time of the day leads straight on to the sticker
      action.innerHTML = `<button id="btn-create-sticker" class="btn-primary w-full">${esc(s.createSticker)}</button>`
      action.querySelector('#btn-create-sticker')!.addEventListener('click', showName)
    } else {
      const reason = a.reason === 'device_limit' ? s.limitDevice : s.limitGlobal
      action.innerHTML = `
        <p class="rounded-lg bg-amber-50 p-3 text-center text-sm font-semibold text-amber-800">${esc(reason)}</p>
        <p class="text-center text-sm text-gray-500">${esc(s.limitReachedCanQuiz)}</p>
        <a href="/ranking.html" class="btn-primary block text-center">${esc(s.rankingLink)}</a>
        <button id="btn-again" class="btn-secondary">${esc(s.playAgain)}</button>`
      action.querySelector('#btn-again')!.addEventListener('click', showStart)
    }
  }
  void getStatus(deviceId()).then((a) => el.isConnected && action.isConnected && show(a))
}
