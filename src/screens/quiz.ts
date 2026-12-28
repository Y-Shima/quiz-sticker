import { answerQuestion, finishQuiz, startQuiz, type QuizQuestion } from '../api.ts'
import { getLang, t } from '../i18n/index.ts'
import { esc } from '../lib/html.ts'
import { state } from '../state.ts'
import { header, render } from '../ui.ts'
import { showResult } from './result.ts'

const QUESTION_MS = 10_000
const FEEDBACK_MS = 1200
const TRIVIA_FEEDBACK_MS = 3500 // long enough to read the trivia note

function showLoading(): void {
  render(`<div class="flex flex-1 flex-col items-center justify-center gap-4"><div class="spinner"></div><p class="text-gray-500">${esc(t().quizLoading)}</p></div>`)
}

function showError(retry: () => void): void {
  const s = t()
  const el = render(`
    ${header(s.appTitle)}
    <div class="screen-body items-center justify-center gap-4">
      <p class="text-red-500">${esc(s.loadError)}</p>
      <button id="retry" class="btn-primary">${esc(s.retry)}</button>
    </div>`)
  el.querySelector('#retry')!.addEventListener('click', retry)
}

export async function showQuiz(): Promise<void> {
  showLoading()
  try {
    const { token, questions } = await startQuiz(getLang())
    state.quizToken = token
    state.reviews = []
    const answers: { choice: number | null; ms: number }[] = []
    for (let i = 0; i < questions.length; i++) answers.push(await askOne(token, questions, i))
    showLoading()
    const finish = async (): Promise<void> => {
      try {
        state.result = await finishQuiz(token, answers)
        showResult()
      } catch {
        showError(finish)
      }
    }
    await finish()
  } catch {
    showError(showQuiz)
  }
}

/**
 * Shows one question and resolves after the answer (or the time-out) was judged and the
 * coloured feedback was shown for a moment. The next question follows by itself.
 */
function askOne(token: string, questions: QuizQuestion[], index: number): Promise<{ choice: number | null; ms: number }> {
  const s = t()
  const q = questions[index]
  return new Promise((resolve) => {
    const el = render(`
      <div class="screen-header">
        <div class="flex w-full items-center justify-between px-2">
          <span class="text-sm font-medium text-gray-300">${esc(s.questionOf(index + 1, questions.length))}</span>
          <span id="timer-text" class="text-sm font-bold text-white">${esc(s.seconds('10.0'))}</span>
        </div>
      </div>
      <div class="screen-body gap-4">
        <div class="h-2 w-full overflow-hidden rounded-full bg-gray-200"><div id="timer-bar" class="h-full w-full rounded-full bg-indigo-500"></div></div>
        <div class="rounded-xl bg-white p-4 shadow-sm">
          ${q.trivia ? `<p class="mb-2 text-sm font-bold text-amber-600">${esc(s.triviaBadge)}</p>` : ''}
          <p class="text-lg font-bold leading-relaxed text-slate-800">${esc(q.question)}</p>
        </div>
        <div class="space-y-3">
          ${q.choices
            .map(
              (c, k) => `<button class="quiz-choice w-full rounded-xl border-2 border-gray-200 bg-white px-4 py-3 text-left font-medium transition-colors" data-k="${k}">
                <span class="mr-2 font-bold text-indigo-500">${'ABCD'[k]}.</span>${esc(c)}</button>`,
            )
            .join('')}
        </div>
        ${q.trivia ? `<p id="trivia-note" class="hidden rounded-lg bg-amber-50 p-3 text-sm leading-relaxed text-amber-800">${esc(s.triviaNote)}</p>` : ''}
      </div>`)
    const bar = el.querySelector<HTMLElement>('#timer-bar')!
    const text = el.querySelector<HTMLElement>('#timer-text')!
    const buttons = [...el.querySelectorAll<HTMLButtonElement>('.quiz-choice')]
    const started = performance.now()
    let done = false

    const tick = window.setInterval(() => {
      const remaining = Math.max(0, QUESTION_MS - (performance.now() - started))
      bar.style.width = `${(remaining / QUESTION_MS) * 100}%`
      text.textContent = s.seconds((remaining / 1000).toFixed(1))
      if (remaining <= 3000) {
        bar.classList.replace('bg-indigo-500', 'bg-red-500')
        text.classList.add('text-red-400')
      }
      if (remaining === 0) void settle(null)
    }, 50)

    async function settle(choice: number | null): Promise<void> {
      if (done) return
      done = true
      clearInterval(tick)
      const ms = Math.min(Math.round(performance.now() - started), QUESTION_MS)
      buttons.forEach((b) => (b.style.pointerEvents = 'none'))
      if (choice === null) text.textContent = s.timeUp
      else buttons[choice].classList.replace('border-gray-200', 'border-indigo-400')
      try {
        const r = await answerQuestion(token, index, choice)
        state.reviews.push({ question: q.question, answer: q.choices[r.correctIndex], explanation: r.explanation, correct: r.correct })
        buttons.forEach((b, k) => {
          if (k === r.correctIndex) b.classList.replace(b.classList.contains('border-indigo-400') ? 'border-indigo-400' : 'border-gray-200', 'border-green-500'), b.classList.add('bg-green-50')
          else if (k === choice) b.classList.replace('border-indigo-400', 'border-red-500'), b.classList.add('bg-red-50')
          else b.classList.add('opacity-50')
        })
      } catch {
        // the score is decided by the server at the end; keep going
      }
      // the trivia note appears together with the answer check
      el.querySelector('#trivia-note')?.classList.remove('hidden')
      setTimeout(() => resolve({ choice, ms }), q.trivia ? TRIVIA_FEEDBACK_MS : FEEDBACK_MS)
    }
    buttons.forEach((b) => b.addEventListener('click', () => void settle(Number(b.dataset.k))))
  })
}
