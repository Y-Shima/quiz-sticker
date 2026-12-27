import { createHmac, timingSafeEqual } from 'node:crypto'

const b64 = (b: Buffer) => b.toString('base64url')

/** Signs a JSON payload: `<payload>.<hmac>` (both base64url). The payload must carry `exp` (ms since epoch). */
export function sign(payload: Record<string, unknown>, secret: string): string {
  const body = b64(Buffer.from(JSON.stringify(payload)))
  const mac = b64(createHmac('sha256', secret).update(body).digest())
  return `${body}.${mac}`
}

/** Returns the payload if the signature is valid and not expired, otherwise null. */
export function verify<T extends { exp: number }>(token: unknown, secret: string, now = Date.now()): T | null {
  if (typeof token !== 'string' || token.length > 4096) return null
  const [body, mac, extra] = token.split('.')
  if (!body || !mac || extra !== undefined) return null
  const expected = createHmac('sha256', secret).update(body).digest()
  const given = Buffer.from(mac, 'base64url')
  if (given.length !== expected.length || !timingSafeEqual(given, expected)) return null
  try {
    const payload = JSON.parse(Buffer.from(body, 'base64url').toString('utf8')) as T
    return typeof payload.exp === 'number' && payload.exp > now ? payload : null
  } catch {
    return null
  }
}
