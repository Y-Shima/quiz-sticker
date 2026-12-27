import { readFileSync } from 'node:fs'
export async function load(url, context, next) {
  if (url.endsWith('.txt')) {
    return { format: 'module', shortCircuit: true, source: `export default ${JSON.stringify(readFileSync(new URL(url), 'utf8'))}` }
  }
  return next(url, context)
}
