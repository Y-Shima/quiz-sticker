import { answerQuestion, finishQuiz, startQuiz, type QuizQuestion } from '../api.ts'
import { getLang, t } from '../i18n/index.ts'
import { esc } from '../lib/html.ts'
import { state } from '../state.ts'
import { render } from '../ui.ts'
import { showResult } from './result.ts'

const QUESTION_MS = 10_000

function showLoading(): void {
  render(`<div class="screen-body items-center justify-center"><div class="spinner"></div><p class="text-slate-500">${esc(t().loading)}</p></div>`)
}

function showError(retry: () => void): void {
  const el = render(`
    <div class="screen-body items-center justify-center">
      <p class="text-red-600">${esc(t().loadError)}</p>
      <button id="retry" class="btn-primary">${esc(t().retry)}</button>
    </div>`)
  el.querySelector('#retry')!.addEventListener('click', retry)
}

export async function showQuiz(): Promise<void> {
  showLoading()
  try {
    const { token, questions } = await startQuiz(getLang())
    state.quizToken = token
    state.reviews = []
    await runQuiz(token, questions)
  } catch {
    showError(showQuiz)
  }
}

async function runQuiz(token: string, questions: QuizQuestion[]): Promise<void> {
  const answers: { choice: number | null; ms: number }[] = []
  for (let i = 0; i < questions.length; i++) {
    answers.push(await askOne(token, questions, i))
  }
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
}

/** Shows one question, waits for the answer (or time-out), shows feedback, resolves when the user continues. */
function askOne(token: string, questions: QuizQuestion[], index: number): Promise<{ choice: number | null; ms: number }> {
  const s = t()
  const q = questions[index]
  const last = index === questions.length - 1
  return new Promise((resolve) => {
    const el = render(`
      <div class="screen-body">
        <div class="flex items-center justify-between text-sm font-semibold text-slate-600">
          <span>${esc(s.questionOf(index + 1, questions.length))}</span>
          <span id="timer-text">${esc(s.seconds('10.0'))}</span>
        </div>
        <div class="h-3 w-full overflow-hidden rounded-full bg-slate-200"><div id="timer-bar" class="h-full w-full rounded-full bg-indigo-500"></div></div>
        <h2 class="text-xl font-bold leading-snug">${esc(q.question)}</h2>
        <div id="choices" class="flex flex-col gap-3">
          ${q.choices.map((c, k) => `<button class="choice" data-k="${k}">${esc(c)}</button>`).join('')}
        </div>
        <div id="feedback" class="flex flex-col gap-3"></div>
      </div>`)
    const bar = el.querySelector<HTMLElement>('#timer-bar')!
    const text = el.querySelector<HTMLElement>('#timer-text')!
    const buttons = [...el.querySelectorAll<HTMLButtonElement>('.choice')]
    const started = performance.now()
    let done = false

    const tick = window.setInterval(() => {
      const remaining = Math.max(0, QUESTION_MS - (performance.now() - started))
      bar.style.width = `${(remaining / QUESTION_MS) * 100}%`
      text.textContent = s.seconds((remaining / 1000).toFixed(1))
      if (remaining < 3000) bar.classList.replace('bg-indigo-500', 'bg-red-500')
      if (remaining === 0) settle(null)
    }, 50)

    async function settle(choice: number | null): Promise<void> {
      if (done) return
      done = true
      clearInterval(tick)
      const ms = Math.min(Math.round(performance.now() - started), QUESTION_MS)
      buttons.forEach((b) => (b.disabled = true))
      if (choice === null) text.textContent = s.timeUp
      const fb = el.querySelector<HTMLElement>('#feedback')!
      try {
        const r = await answerQuestion(token, index, choice)
        state.reviews.push({ question: q.question, answer: q.choices[r.correctIndex], explanation: r.explanation, correct: r.correct })
        buttons[r.correctIndex].classList.add('border-green-500', 'bg-green-50')
        if (choice !== null && !r.correct) buttons[choice].classList.add('border-red-400', 'bg-red-50')
        fb.innerHTML = `
          <p class="text-lg font-bold ${r.correct ? 'text-green-600' : 'text-red-500'}">${esc(r.correct ? s.correct : choice === null ? s.timeUp : s.wrong)}</p>
          <p class="rounded-lg bg-white p-3 text-sm leading-relaxed text-slate-700 shadow-sm">${esc(r.explanation)}</p>
          <button id="continue" class="btn-primary">${esc(last ? s.seeResult : s.nextQuestion)}</button>`
        fb.querySelector('#continue')!.addEventListener('click', () => resolve({ choice, ms }))
      } catch {
        fb.innerHTML = `<p class="text-red-600">${esc(s.loadError)}</p><button id="continue" class="btn-primary">${esc(last ? s.seeResult : s.nextQuestion)}</button>`
        fb.querySelector('#continue')!.addEventListener('click', () => resolve({ choice, ms }))
      }
    }
    buttons.forEach((b) => b.addEventListener('click', () => settle(Number(b.dataset.k))))
  })
}
