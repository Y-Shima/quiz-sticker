import { existsSync, writeFileSync } from 'node:fs'
import { GetParameterCommand, SSMClient } from '@aws-sdk/client-ssm'
import { GoogleAuth } from 'google-auth-library'
import { buildPrompt } from './prompt.ts'
import type { CharClass } from './compose.ts'
import type { Rank } from './quiz.ts'

const ssm = new SSMClient({})
const CRED_PATH = '/tmp/google_credentials.json'
let auth: GoogleAuth | undefined

async function accessToken(): Promise<string> {
  if (!auth) {
    if (!existsSync(CRED_PATH)) {
      const p = await ssm.send(new GetParameterCommand({ Name: process.env.GOOGLE_CRED_PARAM! }))
      writeFileSync(CRED_PATH, p.Parameter!.Value!)
    }
    process.env.GOOGLE_APPLICATION_CREDENTIALS = CRED_PATH
    auth = new GoogleAuth({ scopes: ['https://www.googleapis.com/auth/cloud-platform'] })
  }
  const token = (await (await auth.getClient()).getAccessToken()).token
  if (!token) throw new Error('no_access_token')
  return token
}

export class EmptyResponse extends Error {}

/** Nano Banana 3 can return a transparent cut-out; Nano Banana 2.1 needs the magenta background. */
export const isTransparentModel = (model: string) => model.startsWith('gemini-nano-banana-3')

interface Part { inlineData?: { data?: string; mimeType?: string } }
interface Response { candidates?: { content?: { parts?: Part[] } }[] }

/** One Vertex AI call. Returns the image bytes (PNG with alpha, or an image on a magenta background). */
async function callOnce(photoJpeg: Buffer, charClass: CharClass, rank: Rank): Promise<Buffer> {
  const model = process.env.IMAGE_MODEL ?? 'gemini-nano-banana-3'
  const transparent = isTransparentModel(model)
  const generationConfig: Record<string, unknown> = {
    responseModalities: ['IMAGE'],
    thinkingConfig: { thinkingLevel: 'MINIMAL' },
  }
  if (transparent) generationConfig.imageConfig = { aspectRatio: '3:4', background: 'TRANSPARENT' }
  const url = `https://aiplatform.googleapis.com/v1/projects/${process.env.GCP_PROJECT}/locations/global/publishers/google/models/${model}:generateContent`
  const res = await fetch(url, {
    method: 'POST',
    headers: { authorization: `Bearer ${await accessToken()}`, 'content-type': 'application/json' },
    body: JSON.stringify({
      contents: [{ role: 'user', parts: [{ inlineData: { mimeType: 'image/jpeg', data: photoJpeg.toString('base64') } }, { text: buildPrompt(charClass, rank, transparent) }] }],
      generationConfig,
    }),
    signal: AbortSignal.timeout(100_000),
  })
  if (!res.ok) throw new Error(`vertex_${res.status}`)
  const json = (await res.json()) as Response
  const part = json.candidates?.[0]?.content?.parts?.find((p) => p.inlineData?.data)
  if (!part?.inlineData?.data) throw new EmptyResponse('no image in response')
  return Buffer.from(part.inlineData.data, 'base64')
}

/** An empty response (e.g. safety filter) is retried once, a 429 up to three times (4s, 8s, 16s). Other errors are thrown as they are. */
export async function generateCharacter(photoJpeg: Buffer, charClass: CharClass, rank: Rank): Promise<Buffer> {
  // 429 (quota) is not billed: wait a little and try again, up to three times
  for (let attempt = 0; ; attempt++) {
    try {
      return await callOnce(photoJpeg, charClass, rank)
    } catch (e) {
      if (e instanceof Error && e.message === 'vertex_429' && attempt < 3) {
        await new Promise((r) => setTimeout(r, 4000 * 2 ** attempt))
        continue
      }
      if (e instanceof EmptyResponse && attempt < 1) continue
      throw e
    }
  }
}
