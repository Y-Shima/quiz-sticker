import { test } from 'node:test'
import assert from 'node:assert/strict'
import { startQuiz, answer, finish, rankOf, readResult, tips, type Question } from './quiz.ts'
import { verify } from './token.ts'

const mk = (n: number): Question => ({
  id: `q${n}`, category: 'practitioner', difficulty: 'easy', correct: n % 4,
  question: { ja: `Q${n}`, en: `Q${n}`, zh: `Q${n}` },
  choices: { ja: ['a', 'b', 'c', 'd'].map((x) => `${x}${n}`), en: ['a', 'b', 'c', 'd'].map((x) => `${x}${n}`), zh: ['a', 'b', 'c', 'd'].map((x) => `${x}${n}`) },
  explanation: { ja: `E${n}`, en: `E${n}`, zh: `E${n}` },
})
const pool = Array.from({ length: 20 }, (_, i) => mk(i))
const byId = new Map(pool.map((q) => [q.id, q]))
const S = 'secret'

test('rank thresholds', () => {
  assert.equal(rankOf(5), 'EXPERT')
  assert.equal(rankOf(4), 'DEVELOPER')
  assert.equal(rankOf(3), 'DEVELOPER')
  assert.equal(rankOf(2), 'BEGINNER')
  assert.equal(rankOf(0), 'BEGINNER')
})

test('start returns 5 questions with no answers or explanations', () => {
  const r = startQuiz(pool, 'ja', S)
  assert.equal(r.questions.length, 5)
  assert.equal(new Set(r.questions.map((q) => q.id)).size, 5)
  assert.ok(r.questions.every((q) => typeof q.trivia === 'boolean'))
  const json = JSON.stringify(r.questions)
  assert.ok(!json.includes('correct') && !json.includes('explanation') && !/E\d/.test(json))
  for (const q of r.questions) assert.equal(q.choices.length, 4)
})

test('answer judges the shuffled position and returns explanation', () => {
  const r = startQuiz(pool, 'en', S)
  const payload = verify<any>(r.token, S)!
  r.questions.forEach((q, i) => {
    const src = byId.get(q.id)!
    const right = payload.q[i].order.indexOf(src.correct)
    assert.equal(q.choices[right], src.choices.en[src.correct])
    const ok = answer(byId, r.token, i, right, S)!
    assert.equal(ok.correct, true)
    assert.equal(ok.correctIndex, right)
    assert.equal(ok.explanation, src.explanation.en)
    const ng = answer(byId, r.token, i, (right + 1) % 4, S)!
    assert.equal(ng.correct, false)
    assert.equal(answer(byId, r.token, i, null, S)!.correct, false)
  })
})

test('finish scores answers and rejects tampering', () => {
  const r = startQuiz(pool, 'ja', S)
  const payload = verify<any>(r.token, S)!
  const rightAll = r.questions.map((q, i) => ({ choice: payload.q[i].order.indexOf(byId.get(q.id)!.correct), ms: 3000 }))
  const f = finish(byId, r.token, rightAll, S, 'n1')!
  assert.equal(f.score, 5)
  assert.equal(f.rank, 'EXPERT')
  assert.equal(f.timeMs, 15000)
  const res = readResult(f.resultToken, S)!
  assert.equal(res.score, 5)
  assert.equal(res.nonce, 'n1')
  // two wrong, one timeout
  const mixed = rightAll.map((a, i) => (i === 0 ? { choice: (a.choice + 1) % 4, ms: 99999 } : i === 1 ? { choice: null, ms: -5 } : a))
  const m = finish(byId, r.token, mixed, S, 'n2')!
  assert.equal(m.score, 3)
  assert.equal(m.rank, 'DEVELOPER')
  assert.equal(m.timeMs, 10000 + 0 + 9000)
  // tampered / wrong secret / wrong shape / expired
  assert.equal(finish(byId, r.token + 'x', rightAll, S, 'n')!, null)
  assert.equal(finish(byId, r.token, rightAll, 'other', 'n'), null)
  assert.equal(finish(byId, r.token, rightAll.slice(1), S, 'n'), null)
  assert.equal(finish(byId, r.token, rightAll, S, 'n', Date.now() + 31 * 60_000), null)
  // a quiz token is not a result token and vice versa
  assert.equal(readResult(r.token, S), null)
  assert.equal(answer(byId, f.resultToken, 0, 0, S), null)
})

test('tips excludes asked questions and easy non-trivia questions', () => {
  const mixed: Question[] = Array.from({ length: 30 }, (_, i) => ({ ...mk(i), difficulty: i < 10 ? 'easy' : 'medium', category: i === 3 ? 'trivia' : 'practitioner' }))
  const map = new Map(mixed.map((q) => [q.id, q]))
  const r = startQuiz(mixed, 'ja', S)
  const asked = new Set(r.questions.map((q) => q.id))
  const out = tips(mixed, r.token, S, 3)!
  assert.equal(out.length, 3)
  assert.equal(tips(mixed, r.token, S)!.length, 1) // one tip by default
  for (const o of out) {
    const q = mixed.find((m) => m.question.ja === o.question)!
    assert.ok(!asked.has(q.id))
    assert.ok(q.difficulty !== 'easy' || q.category === 'trivia')
    assert.equal(o.answer, q.choices.ja[q.correct])
  }
  assert.equal(tips(mixed, 'bad', S), null)
  void map
})
