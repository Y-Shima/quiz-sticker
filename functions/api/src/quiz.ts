import { sign, verify } from './token.ts'

export type Lang = 'ja' | 'en' | 'zh'
export type Rank = 'BEGINNER' | 'DEVELOPER' | 'EXPERT'

export interface Question {
  id: string
  category: string
  difficulty: string
  correct: number
  question: Record<Lang, string>
  choices: Record<Lang, string[]>
  explanation: Record<Lang, string>
}

export const NUM_QUESTIONS = 5
export const QUESTION_TIME_MS = 10_000
const QUIZ_TTL_MS = 30 * 60_000
const RESULT_TTL_MS = 30 * 60_000

interface QuizToken {
  t: 'quiz'
  lang: Lang
  /** question ids and, for each, the displayed order: order[i] = index of the original choice shown at position i */
  q: { id: string; order: number[] }[]
  exp: number
}

export interface ResultToken {
  t: 'result'
  score: number
  rank: Rank
  timeMs: number
  lang: Lang
  /** unique per finished quiz, so a result can be spent once */
  nonce: string
  exp: number
}

export const isLang = (v: unknown): v is Lang => v === 'ja' || v === 'en' || v === 'zh'

export function rankOf(score: number): Rank {
  return score >= 5 ? 'EXPERT' : score >= 3 ? 'DEVELOPER' : 'BEGINNER'
}

function shuffled<T>(items: T[], rnd: () => number): T[] {
  const a = items.slice()
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rnd() * (i + 1))
    ;[a[i], a[j]] = [a[j], a[i]]
  }
  return a
}

export function startQuiz(pool: Question[], lang: Lang, secret: string, rnd: () => number = Math.random, now = Date.now()) {
  const picked = shuffled(pool, rnd).slice(0, Math.min(NUM_QUESTIONS, pool.length))
  const q = picked.map((p) => ({ id: p.id, order: shuffled([0, 1, 2, 3], rnd) }))
  const token = sign({ t: 'quiz', lang, q, exp: now + QUIZ_TTL_MS } satisfies QuizToken, secret)
  // The client never receives `correct` or `explanation` here.
  const questions = picked.map((p, i) => ({
    id: p.id,
    question: p.question[lang],
    choices: q[i].order.map((o) => p.choices[lang][o]),
    trivia: p.category === 'trivia', // shown with a "trivia" badge: not part of the exam scope
  }))
  return { token, questions }
}

function load(token: unknown, secret: string, now: number): QuizToken | null {
  const t = verify<QuizToken>(token, secret, now)
  return t && t.t === 'quiz' ? t : null
}

/** `choice` is the displayed position, or null when time ran out. */
function judge(q: Question, order: number[], choice: unknown): { correct: boolean; correctIndex: number } {
  const correctIndex = order.indexOf(q.correct)
  return { correct: Number.isInteger(choice) && choice === correctIndex, correctIndex }
}

export function answer(pool: Map<string, Question>, token: unknown, index: unknown, choice: unknown, secret: string, now = Date.now()) {
  const t = load(token, secret, now)
  if (!t || !Number.isInteger(index) || (index as number) < 0 || (index as number) >= t.q.length) return null
  const entry = t.q[index as number]
  const q = pool.get(entry.id)
  if (!q) return null
  return { ...judge(q, entry.order, choice), explanation: q.explanation[t.lang] }
}

export function finish(
  pool: Map<string, Question>,
  token: unknown,
  answers: unknown,
  secret: string,
  nonce: string,
  now = Date.now(),
) {
  const t = load(token, secret, now)
  if (!t || !Array.isArray(answers) || answers.length !== t.q.length) return null
  let score = 0
  let timeMs = 0
  for (let i = 0; i < t.q.length; i++) {
    const a = answers[i] as { choice?: unknown; ms?: unknown } | null
    const q = pool.get(t.q[i].id)
    if (!q || typeof a !== 'object' || a === null) return null
    if (judge(q, t.q[i].order, a.choice).correct) score++
    const ms = typeof a.ms === 'number' && Number.isFinite(a.ms) ? a.ms : QUESTION_TIME_MS
    timeMs += Math.min(Math.max(Math.round(ms), 0), QUESTION_TIME_MS)
  }
  const rank = rankOf(score)
  const resultToken = sign({ t: 'result', score, rank, timeMs, lang: t.lang, nonce, exp: now + RESULT_TTL_MS } satisfies ResultToken, secret)
  return { score, rank, timeMs, resultToken }
}

export function readResult(token: unknown, secret: string, now = Date.now()): ResultToken | null {
  const r = verify<ResultToken>(token, secret, now)
  return r && r.t === 'result' ? r : null
}

/** "One-point tips" for the waiting screen: medium/hard/trivia questions that were not asked in this quiz. */
export function tips(pool: Question[], token: unknown, secret: string, count = 1, rnd: () => number = Math.random, now = Date.now()) {
  const t = load(token, secret, now)
  if (!t) return null
  const asked = new Set(t.q.map((x) => x.id))
  const candidates = pool.filter((q) => !asked.has(q.id) && (q.difficulty !== 'easy' || q.category === 'trivia'))
  return shuffled(candidates, rnd)
    .slice(0, count)
    .map((q) => ({ question: q.question[t.lang], answer: q.choices[t.lang][q.correct], explanation: q.explanation[t.lang] }))
}
