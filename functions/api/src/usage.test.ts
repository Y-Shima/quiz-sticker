import { test } from 'node:test'
import assert from 'node:assert/strict'
import { decide } from './usage.ts'

test('decide: device limit first, then global limit, otherwise available', () => {
  assert.deepEqual(decide(0, 0, 1, 30), { available: true })
  assert.deepEqual(decide(1, 0, 1, 30), { available: false, reason: 'device_limit' })
  assert.deepEqual(decide(0, 30, 1, 30), { available: false, reason: 'global_limit' })
  assert.deepEqual(decide(1, 30, 1, 30), { available: false, reason: 'device_limit' })
  assert.deepEqual(decide(0, 29, 1, 30), { available: true })
})
