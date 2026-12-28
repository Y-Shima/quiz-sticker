import { randomUUID } from 'node:crypto'
import { DynamoDBClient, PutItemCommand } from '@aws-sdk/client-dynamodb'
import { PutObjectCommand, S3Client } from '@aws-sdk/client-s3'
import { composeSticker, isCharClass } from './compose.ts'
import { isBlockedByGuardrail } from './guardrail.ts'
import { isNameBlocked } from './namecheck.ts'
import { readResult } from './quiz.ts'
import { publishRanking } from './ranking.ts'
import { claimNonce, consume, release, releaseNonce, status } from './usage.ts'
import { generateCharacter } from './vertex.ts'
import { isValidName, normalizeName } from './name.ts'
import { SSMClient, GetParameterCommand } from '@aws-sdk/client-ssm'

const s3 = new S3Client({})
const ddb = new DynamoDBClient({})
const ssm = new SSMClient({})
let secretCache: string | undefined

const env = (k: string) => process.env[k]!
const limitEnabled = () => process.env.LIMIT_ENABLED === 'true'
const num = (k: string, d: number) => (Number.isFinite(Number(process.env[k])) && process.env[k] ? Number(process.env[k]) : d)

async function secret() {
  if (!secretCache) secretCache = (await ssm.send(new GetParameterCommand({ Name: env('TOKEN_SECRET_PARAM'), WithDecryption: true }))).Parameter!.Value!
  return secretCache
}

const json = (statusCode: number, body: unknown) => ({
  statusCode,
  headers: { 'content-type': 'application/json', 'cache-control': 'no-store' },
  body: JSON.stringify(body),
})

const MAX_BODY = 2_000_000
const MAX_PHOTO = 1_200_000
const DEVICE_ID = /^[A-Za-z0-9-]{8,64}$/

interface UrlEvent {
  rawPath?: string
  body?: string
  isBase64Encoded?: boolean
  requestContext?: { http?: { method?: string } }
}

/** Can this device make a sticker today? Only reads the counters; /sticker/generate still enforces the limits. */
async function statusRoute(event: UrlEvent) {
  let b: { deviceId?: unknown }
  try {
    b = JSON.parse(event.isBase64Encoded && event.body ? Buffer.from(event.body, 'base64').toString('utf8') : (event.body ?? ''))
  } catch {
    return json(400, { error: 'bad_json' })
  }
  if (typeof b?.deviceId !== 'string' || !DEVICE_ID.test(b.deviceId)) return json(400, { error: 'bad_device' })
  if (!limitEnabled()) return json(200, { available: true })
  try {
    return json(200, await status(env('USAGE_TABLE'), b.deviceId, num('LIMIT_PER_DEVICE', 1), num('LIMIT_GLOBAL', 30)))
  } catch (e) {
    console.error('status_failed', e instanceof Error ? e.name : e)
    return json(200, { available: true }) // do not block the user on a read error; generation enforces the limits
  }
}

/** SK of the ranking: higher score first, then shorter time, then id. */
export const rankingSk = (score: number, timeMs: number, id: string) =>
  `${String(100 - score).padStart(3, '0')}#${String(timeMs).padStart(9, '0')}#${id}`

export const handler = async (event: UrlEvent) => {
  if (event.requestContext?.http?.method !== 'POST') return json(404, { error: 'not_found' })
  if (event.rawPath === '/sticker/status') return statusRoute(event)
  if (event.rawPath !== '/sticker/generate') return json(404, { error: 'not_found' })
  const raw = event.isBase64Encoded && event.body ? Buffer.from(event.body, 'base64').toString('utf8') : (event.body ?? '')
  if (raw.length > MAX_BODY) return json(413, { error: 'too_large' })
  let b: Record<string, unknown>
  try {
    b = JSON.parse(raw)
    if (typeof b !== 'object' || b === null || Array.isArray(b)) throw new Error()
  } catch {
    return json(400, { error: 'bad_json' })
  }

  // --- validation (nothing is counted yet) ---
  const key = await secret()
  const result = readResult(b.resultToken, key)
  if (!result) return json(401, { error: 'bad_result_token' })
  if (typeof b.name !== 'string' || !isValidName(b.name)) return json(400, { error: 'name_invalid' })
  const name = normalizeName(b.name)
  if (isNameBlocked(name) || (await isBlockedByGuardrail(name))) return json(400, { error: 'name_blocked' })
  if (!isCharClass(b.charClass)) return json(400, { error: 'bad_class' })
  if (typeof b.deviceId !== 'string' || !DEVICE_ID.test(b.deviceId)) return json(400, { error: 'bad_device' })
  if (typeof b.photo !== 'string' || b.photo.length > MAX_PHOTO) return json(400, { error: 'bad_photo' })
  const photo = Buffer.from(b.photo, 'base64')
  if (photo.length < 1000 || !(photo[0] === 0xff && photo[1] === 0xd8 && photo[2] === 0xff)) return json(400, { error: 'bad_photo' })

  // --- claim the result and the daily allowance ---
  const usage = env('USAGE_TABLE')
  if (!(await claimNonce(usage, result.nonce))) return json(409, { error: 'already_used' })
  let counted = false
  try {
    if (limitEnabled()) {
      const c = await consume(usage, b.deviceId, num('LIMIT_PER_DEVICE', 1), num('LIMIT_GLOBAL', 30))
      if (c !== 'ok') {
        await releaseNonce(usage, result.nonce)
        return json(429, { error: c })
      }
      counted = true
    }

    // --- generate and compose (the photo only lives in this function's memory) ---
    const character = await generateCharacter(photo, b.charClass, result.rank)
    const { png, thumbJpeg } = await composeSticker({ characterPng: character, charClass: b.charClass, rank: result.rank, name })

    // --- store the finished sticker and the result ---
    const id = randomUUID()
    const stickerKey = `stickers/${id}.png`
    await s3.send(new PutObjectCommand({ Bucket: env('BUCKET'), Key: stickerKey, Body: png, ContentType: 'image/png', CacheControl: 'public, max-age=31536000, immutable' }))
    const thumbKey = `thumbs/${id}.jpg`
    await s3.send(new PutObjectCommand({ Bucket: env('BUCKET'), Key: thumbKey, Body: thumbJpeg, ContentType: 'image/jpeg', CacheControl: 'public, max-age=31536000, immutable' }))
    await ddb.send(new PutItemCommand({
      TableName: env('RESULTS_TABLE'),
      Item: {
        event_id: { S: 'default' },
        sk: { S: rankingSk(result.score, result.timeMs, id) },
        id: { S: id },
        player_name: { S: name },
        score: { N: String(result.score) },
        time_ms: { N: String(result.timeMs) },
        rank: { S: result.rank },
        class: { S: b.charClass },
        sticker_key: { S: stickerKey },
        thumb_key: { S: thumbKey },
        hidden: { BOOL: false },
        created_at: { S: new Date().toISOString() },
      },
    }))
    // the sticker is already made; a failure to refresh the ranking must not fail the request (the next result refreshes it)
    try {
      await publishRanking(env('RESULTS_TABLE'), env('BUCKET'))
    } catch (e) {
      console.error('ranking_publish_failed', e instanceof Error ? e.name : e)
    }
    return json(200, { id, rank: result.rank, score: result.score, image: png.toString('base64') })
  } catch (e) {
    // a failed generation is not counted and the result can be used again
    console.error('generate_failed', e instanceof Error ? `${e.name}: ${e.message}`.slice(0, 300) : 'unknown')
    if (counted) await release(usage, b.deviceId)
    await releaseNonce(usage, result.nonce)
    return json(502, { error: 'generation_failed' })
  }
}
