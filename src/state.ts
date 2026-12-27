import type { FinishResponse } from './api.ts'

export const state: {
  name: string
  result: FinishResponse | null
} = { name: '', result: null }
