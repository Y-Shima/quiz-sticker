// Lets `node --test` import .txt as text (esbuild's text loader does the same at build time).
import { register } from 'node:module'
register('./txt-loader.mjs', import.meta.url)
