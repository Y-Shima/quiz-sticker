import type { Lang } from './lib/lang.ts'

const BASE = (import.meta.env.VITE_API_URL ?? '').replace(/\/$/, '')

export interface QuizQuestion { id: string; question: string; choices: string[]; trivia: boolean }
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

export interface Tip { question: string; answer: string; explanation: string }
export const getTips = (token: string) => post<{ tips: Tip[] }>('/quiz/tips', { token })
export const checkName = (name: string) => post<{ ok: boolean; reason?: 'format' | 'blocked' }>('/name/check', { name })

const STICKER_BASE = (import.meta.env.VITE_STICKER_URL ?? '').replace(/\/$/, '')
export type CharClass = 'warrior' | 'hero' | 'mage' | 'healer' | 'monk' | 'gambler'
export class StickerError extends Error {
  readonly code: string
  constructor(code: string) {
    super(code)
    this.code = code
  }
}

export async function generateSticker(body: {
  resultToken: string
  name: string
  charClass: CharClass
  deviceId: string
  photo: string
}): Promise<{ id: string; rank: Rank; score: number; image: string }> {
  const res = await fetch(`${STICKER_BASE}/sticker/generate`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(110_000),
  })
  const json = (await res.json().catch(() => ({}))) as { error?: string }
  if (!res.ok) throw new StickerError(json.error ?? `http_${res.status}`)
  return json as never
}

export type Availability = { available: true } | { available: false; reason: 'device_limit' | 'global_limit' }

/** Can this device still make a sticker today? A network error counts as "yes": the sticker API enforces the limits. */
export async function getStatus(deviceId: string): Promise<Availability> {
  try {
    const res = await fetch(`${STICKER_BASE}/sticker/status`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ deviceId }),
      signal: AbortSignal.timeout(8000),
    })
    if (!res.ok) return { available: true }
    return (await res.json()) as Availability
  } catch {
    return { available: true }
  }
}
