import { randomUUID } from 'node:crypto'
import { GetParameterCommand, SSMClient } from '@aws-sdk/client-ssm'
import rawQuestions from '../questions.json' with { type: 'json' }
import { answer, finish, isLang, startQuiz, tips, type Question } from './quiz.ts'
import { isBlockedByGuardrail } from './guardrail.ts'
import { isNameBlocked } from './namecheck.ts'
import { isValidName, normalizeName } from './name.ts'

const questions = rawQuestions as Question[]
const byId = new Map(questions.map((q) => [q.id, q]))
const ssm = new SSMClient({})
let secretCache: string | undefined

async function secret(): Promise<string> {
  if (!secretCache) {
    const r = await ssm.send(new GetParameterCommand({ Name: process.env.TOKEN_SECRET_PARAM!, WithDecryption: true }))
    secretCache = r.Parameter!.Value!
  }
  return secretCache
}

const json = (statusCode: number, body: unknown) => ({
  statusCode,
  headers: { 'content-type': 'application/json', 'cache-control': 'no-store' },
  body: JSON.stringify(body),
})

interface UrlEvent {
  rawPath?: string
  body?: string
  isBase64Encoded?: boolean
  requestContext?: { http?: { method?: string } }
}

export const handler = async (event: UrlEvent) => {
  const method = event.requestContext?.http?.method
  const path = event.rawPath ?? ''
  if (method !== 'POST') return json(405, { error: 'method_not_allowed' })

  const raw = event.isBase64Encoded && event.body ? Buffer.from(event.body, 'base64').toString('utf8') : (event.body ?? '')
  if (raw.length > 16_384) return json(413, { error: 'too_large' })
  let body: Record<string, unknown>
  try {
    body = raw ? JSON.parse(raw) : {}
    if (typeof body !== 'object' || body === null || Array.isArray(body)) throw new Error('not an object')
  } catch {
    return json(400, { error: 'bad_json' })
  }

  try {
    const key = await secret()
    if (path === '/quiz/start') {
      const lang = isLang(body.lang) ? body.lang : 'en'
      return json(200, startQuiz(questions, lang, key))
    }
    if (path === '/quiz/answer') {
      const r = answer(byId, body.token, body.index, body.choice, key)
      return r ? json(200, r) : json(400, { error: 'bad_request' })
    }
    if (path === '/quiz/finish') {
      const r = finish(byId, body.token, body.answers, key, randomUUID())
      return r ? json(200, r) : json(400, { error: 'bad_request' })
    }
    if (path === '/quiz/tips') {
      const r = tips(questions, body.token, key)
      return r ? json(200, { tips: r }) : json(400, { error: 'bad_request' })
    }
    if (path === '/name/check') {
      if (typeof body.name !== 'string' || !isValidName(body.name)) return json(200, { ok: false, reason: 'format' })
      const name = normalizeName(body.name)
      return json(200, isNameBlocked(name) || (await isBlockedByGuardrail(name)) ? { ok: false, reason: 'blocked' } : { ok: true })
    }
    return json(404, { error: 'not_found' })
  } catch (e) {
    console.error('unhandled', e instanceof Error ? e.message : e)
    return json(500, { error: 'internal' })
  }
}
