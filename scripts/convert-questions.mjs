// data/questions.yaml -> functions/api/questions.json (validated, compact)
import { readFileSync, writeFileSync } from 'node:fs'
import { parse } from 'yaml'

const LANGS = ['ja', 'en', 'zh']
const src = parse(readFileSync(new URL('../data/questions.yaml', import.meta.url), 'utf8'))
const seen = new Set()
const errors = []
const out = src.questions.map((q) => {
  const e = (m) => errors.push(`${q.id}: ${m}`)
  if (!q.id || seen.has(q.id)) e('missing or duplicate id')
  seen.add(q.id)
  if (!['easy', 'medium', 'hard'].includes(q.difficulty)) e(`bad difficulty ${q.difficulty}`)
  if (!Number.isInteger(q.correct) || q.correct < 0 || q.correct > 3) e(`bad correct ${q.correct}`)
  for (const l of LANGS) {
    if (!q.question?.[l]) e(`no question.${l}`)
    if (!q.explanation?.[l]) e(`no explanation.${l}`)
    if (!Array.isArray(q.choices?.[l]) || q.choices[l].length !== 4) e(`choices.${l} must have 4`)
  }
  return { id: q.id, category: q.category, difficulty: q.difficulty, correct: q.correct, question: q.question, choices: q.choices, explanation: q.explanation }
})
if (errors.length) {
  console.error(errors.join('\n'))
  process.exit(1)
}
writeFileSync(new URL('../functions/api/questions.json', import.meta.url), JSON.stringify(out))
const count = (k) => out.reduce((m, q) => ((m[q[k]] = (m[q[k]] ?? 0) + 1), m), {})
console.log(`ok ${out.length} questions`, count('category'), count('difficulty'))
