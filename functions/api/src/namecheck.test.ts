import { test } from 'node:test'
import assert from 'node:assert/strict'
import { isNameBlocked } from './namecheck.ts'

test('blocks bad words and simple evasions', () => {
  for (const n of ['fuck', 'F U C K', 'sh1t', 'Sh!t', 'f.u.c.k', 'chinko', 'Ch1nko', 'MANKO', 'ass', 'a$$', 'bitch', 'xfuckx', 'Taro Fuck'])
    assert.equal(isNameBlocked(n), true, n)
})
test('allows ordinary names (including Japanese surnames that contain bad words)', () => {
  for (const n of ['Taro', 'Hanako', 'Kinoshita', 'Matsushita', 'Assam', 'Analyst', "O'Brien", 'Yuki', 'Ken-chan', 'R&D', 'K-1', 'Shimizu', 'Cocktail'])
    assert.equal(isNameBlocked(n), false, n)
})
