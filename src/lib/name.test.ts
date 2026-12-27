import { test } from 'node:test'
import assert from 'node:assert/strict'
import { isValidName, normalizeName, sanitizeInput } from './name.ts'

test('valid names', () => {
  for (const n of ['TARO', 'Yasuharu', "O'Brien!", 'a b', 'K-1_x.9', '(QA):', 'R&D+#@~^']) assert.equal(isValidName(n), true, n)
})
test('invalid names', () => {
  for (const n of ['', '   ', 'Yasuharu1', 'abcdefghi', '太郎', 'ＴＡＲＯ', 'タロウ', 'a\u0000b', 'a\nb', '<b>', 'a"b', 'a\\b', 'a/b', 'a%b', 'a;b', 'a,b', 'a`b', '{a}', '[a]', 'a|b', 'a=b', 'a$b', '😀'])
    assert.equal(isValidName(n), false, JSON.stringify(n))
})
test('normalize and sanitize', () => {
  assert.equal(normalizeName('  a   b  '), 'A B')
  assert.equal(sanitizeInput('Ｔaro太郎<b>'), 'TAROB')
  assert.equal(sanitizeInput('ＴＡＲＯ　ｊｉｒｏ'), 'TARO JIRO') // full-width letters (IME in full-width mode) are converted, not dropped
  assert.equal(sanitizeInput('たろう'), '') // kana cannot be converted
  assert.equal(sanitizeInput('Taro Jiro'), 'TARO JIRO')
  assert.equal(sanitizeInput("o'brien"), "O'BRIEN")
})
