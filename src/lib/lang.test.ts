import { test } from 'node:test'
import assert from 'node:assert/strict'
import { detectLang } from './lang.ts'

test('detectLang', () => {
  const cases: [string | null | undefined, string][] = [
    ['ja-JP', 'ja'], ['ja', 'ja'], ['en-US', 'en'], ['en', 'en'],
    ['zh-CN', 'zh'], ['zh', 'zh'], ['zh-SG', 'zh'],
    ['zh-TW', 'zh'], ['zh-HK', 'zh'], ['zh-MO', 'zh'], ['zh-Hant-TW', 'zh'],
    ['fr-FR', 'en'], ['', 'en'], [null, 'en'], [undefined, 'en'],
  ]
  for (const [input, want] of cases) assert.equal(detectLang(input), want, String(input))
})
