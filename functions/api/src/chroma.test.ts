import { test } from 'node:test'
import assert from 'node:assert/strict'
import { keyMagenta, opaqueBounds } from './chroma.ts'

const px = (...p: number[][]) => new Uint8ClampedArray(p.flatMap(([r, g, b]) => [r, g, b, 255]))

test('keys out magenta and magenta-ish fringe but keeps character colors', () => {
  const d = px([255, 0, 255], [250, 10, 250], [230, 60, 230], [255, 255, 255], [0, 0, 0], [124, 58, 173], [252, 135, 1], [200, 120, 80])
  keyMagenta(d)
  const alpha = [0, 1, 2, 3, 4, 5, 6, 7].map((i) => d[i * 4 + 3])
  assert.deepEqual(alpha, [0, 0, 0, 255, 255, 255, 255, 255])
})

test('opaqueBounds', () => {
  const d = new Uint8ClampedArray(4 * 4 * 4)
  assert.equal(opaqueBounds(d, 4, 4), null)
  d[(1 * 4 + 2) * 4 + 3] = 255
  d[(2 * 4 + 3) * 4 + 3] = 255
  assert.deepEqual(opaqueBounds(d, 4, 4), { x: 2, y: 1, w: 2, h: 2 })
})

test('removes a pink-tinted pixel next to the background but keeps white outline and dark pixels there', () => {
  // row: magenta | tinted pink | white | dark | magenta   (width 5)
  const d = px([255, 0, 255], [200, 120, 200], [255, 255, 255], [20, 20, 20], [255, 0, 255])
  keyMagenta(d, 5)
  assert.deepEqual([0, 1, 2, 3, 4].map((i) => d[i * 4 + 3]), [0, 0, 255, 255, 0])
})
