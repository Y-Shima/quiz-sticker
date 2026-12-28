import { test } from 'node:test'
import assert from 'node:assert/strict'
import { jstDate, todaysBest, updateBest } from './best.ts'

const noon = Date.UTC(2026, 11, 27, 3, 0) // 12:00 JST on 2026-12-27
test('jstDate follows Japan time', () => {
  assert.equal(jstDate(Date.UTC(2026, 11, 27, 14, 59)), '2026-12-27') // 23:59 JST
  assert.equal(jstDate(Date.UTC(2026, 11, 27, 15, 0)), '2026-12-28') // 00:00 JST
})
test('updateBest keeps the better result of the day', () => {
  const a = updateBest(null, 3, 20000, noon)
  assert.deepEqual(a, { date: '2026-12-27', score: 3, timeMs: 20000 })
  assert.equal(updateBest(a, 2, 5000, noon), a) // fewer correct answers: kept
  assert.deepEqual(updateBest(a, 4, 30000, noon), { date: '2026-12-27', score: 4, timeMs: 30000 })
  assert.deepEqual(updateBest(a, 3, 15000, noon), { date: '2026-12-27', score: 3, timeMs: 15000 }) // same score, faster
  assert.equal(updateBest(a, 3, 25000, noon), a) // same score, slower
})
test('a new day starts fresh', () => {
  const yesterday = { date: '2026-12-26', score: 5, timeMs: 1000 }
  assert.equal(todaysBest(yesterday, noon), null)
  assert.deepEqual(updateBest(yesterday, 1, 9000, noon), { date: '2026-12-27', score: 1, timeMs: 9000 })
})
