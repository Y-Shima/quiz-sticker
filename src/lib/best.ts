/** The date in Japan (the daily limits reset at 0:00 Japan time). */
export const jstDate = (now = Date.now()): string => new Date(now + 9 * 3600_000).toISOString().slice(0, 10)

export interface Best { date: string; score: number; timeMs: number }

/** Keeps today's best result: more correct answers win, then the shorter time. A new day starts fresh. */
export function updateBest(prev: Best | null, score: number, timeMs: number, now = Date.now()): Best {
  const today = jstDate(now)
  const current = prev && prev.date === today ? prev : null
  if (!current || score > current.score || (score === current.score && timeMs < current.timeMs)) return { date: today, score, timeMs }
  return current
}

/** The stored best of today, or null. */
export const todaysBest = (prev: Best | null, now = Date.now()): Best | null => (prev && prev.date === jstDate(now) ? prev : null)
