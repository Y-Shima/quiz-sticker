// SAM builds functions/api in isolation, so files shared with the frontend or the repo root are copied in first.
import { cpSync, mkdirSync } from 'node:fs'
const root = new URL('../', import.meta.url)
const api = new URL('functions/api/', root)
mkdirSync(new URL('assets/fonts/', api), { recursive: true })
cpSync(new URL('assets/fonts/PressStart2P-Regular.ttf', root), new URL('assets/fonts/PressStart2P-Regular.ttf', api))
cpSync(new URL('assets/panels/', root), new URL('assets/panels/', api), { recursive: true })
cpSync(new URL('src/lib/name.ts', root), new URL('src/name.ts', api))
console.log('synced shared files into functions/api')
