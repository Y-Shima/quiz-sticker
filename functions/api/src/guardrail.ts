import { ApplyGuardrailCommand, BedrockRuntimeClient } from '@aws-sdk/client-bedrock-runtime'

const client = new BedrockRuntimeClient({})

/** true when Bedrock Guardrails blocks the text. A service error does not block (the local word list still applies). */
export async function isBlockedByGuardrail(text: string): Promise<boolean> {
  const id = process.env.GUARDRAIL_ID
  if (!id) return false
  try {
    const r = await client.send(new ApplyGuardrailCommand({
      guardrailIdentifier: id,
      guardrailVersion: process.env.GUARDRAIL_VERSION ?? 'DRAFT',
      source: 'INPUT',
      content: [{ text: { text } }],
    }))
    return r.action === 'GUARDRAIL_INTERVENED'
  } catch (e) {
    console.error('guardrail_error', e instanceof Error ? e.name : e)
    return false
  }
}
