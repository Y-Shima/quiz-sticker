import { existsSync, writeFileSync } from 'node:fs'
import { GetParameterCommand, SSMClient } from '@aws-sdk/client-ssm'
import { GoogleGenAI } from '@google/genai'
import { buildPrompt } from './prompt.ts'
import type { CharClass } from './compose.ts'
import type { Rank } from './quiz.ts'

const ssm = new SSMClient({})
const CRED_PATH = '/tmp/google_credentials.json'
let client: GoogleGenAI | undefined

async function getClient(): Promise<GoogleGenAI> {
  if (client) return client
  if (!existsSync(CRED_PATH)) {
    const p = await ssm.send(new GetParameterCommand({ Name: process.env.GOOGLE_CRED_PARAM! }))
    writeFileSync(CRED_PATH, p.Parameter!.Value!)
  }
  process.env.GOOGLE_APPLICATION_CREDENTIALS = CRED_PATH
  client = new GoogleGenAI({ vertexai: true, project: process.env.GCP_PROJECT!, location: 'global' })
  return client
}

export class EmptyResponse extends Error {}

/** One Vertex AI call. Returns the PNG bytes of the character on a magenta background. */
async function callOnce(photoJpeg: Buffer, charClass: CharClass, rank: Rank): Promise<Buffer> {
  const ai = await getClient()
  const res = await ai.models.generateContent({
    model: process.env.IMAGE_MODEL ?? 'gemini-nano-banana-2.1',
    contents: [
      {
        role: 'user',
        parts: [
          { inlineData: { mimeType: 'image/jpeg', data: photoJpeg.toString('base64') } },
          { text: buildPrompt(charClass, rank) },
        ],
      },
    ],
    config: { responseModalities: ['IMAGE'], thinkingConfig: { thinkingLevel: 'Minimal' as never } },
  })
  const part = res.candidates?.[0]?.content?.parts?.find((p) => p.inlineData?.data)
  if (!part?.inlineData?.data) throw new EmptyResponse('no image in response')
  return Buffer.from(part.inlineData.data, 'base64')
}

/** An empty response (e.g. safety filter) is retried once. Other errors are thrown as they are. */
export async function generateCharacter(photoJpeg: Buffer, charClass: CharClass, rank: Rank): Promise<Buffer> {
  try {
    return await callOnce(photoJpeg, charClass, rank)
  } catch (e) {
    if (e instanceof EmptyResponse) return callOnce(photoJpeg, charClass, rank)
    throw e
  }
}
