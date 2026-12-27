import type { CharClass, FinishResponse, Tip } from './api.ts'

export interface Review { question: string; answer: string; explanation: string; correct: boolean }

export const state: {
  name: string
  result: FinishResponse | null
  quizToken: string
  reviews: Review[]
  charClass: CharClass
  photo: string
  tips: Tip[]
} = { name: '', result: null, quizToken: '', reviews: [], charClass: 'warrior', photo: '', tips: [] }

const DEVICE_KEY = 'quiz-sticker.device'
/** An anonymous id kept in this browser; used to count one sticker per day per device. */
export function deviceId(): string {
  let id = localStorage.getItem(DEVICE_KEY)
  if (!id) {
    id = crypto.randomUUID()
    localStorage.setItem(DEVICE_KEY, id)
  }
  return id
}
