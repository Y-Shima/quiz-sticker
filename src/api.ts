import type { Lang } from './lib/lang.ts'

const BASE = (import.meta.env.VITE_API_URL ?? '').replace(/\/$/, '')

export interface QuizQuestion { id: string; question: string; choices: string[] }
export interface StartResponse { token: string; questions: QuizQuestion[] }
export interface AnswerResponse { correct: boolean; correctIndex: number; explanation: string }
export type Rank = 'BEGINNER' | 'DEVELOPER' | 'EXPERT'
export interface FinishResponse { score: number; rank: Rank; timeMs: number; resultToken: string }

async function post<T>(path: string, body: unknown): Promise<T> {
  const res = await fetch(`${BASE}${path}`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(body),
  })
  if (!res.ok) throw new Error(`${path} ${res.status}`)
  return (await res.json()) as T
}

export const startQuiz = (lang: Lang) => post<StartResponse>('/quiz/start', { lang })
export const answerQuestion = (token: string, index: number, choice: number | null) =>
  post<AnswerResponse>('/quiz/answer', { token, index, choice })
export const finishQuiz = (token: string, answers: { choice: number | null; ms: number }[]) =>
  post<FinishResponse>('/quiz/finish', { token, answers })
