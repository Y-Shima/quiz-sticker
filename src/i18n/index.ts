import { detectLang, LANGS, type Lang } from '../lib/lang.ts'
import { STRINGS, type Strings } from './strings.ts'

const KEY = 'quiz-sticker.lang'
let current: Lang = detectLang(navigator.language)

export function initLang(): Lang {
  const saved = localStorage.getItem(KEY)
  current = LANGS.includes(saved as Lang) ? (saved as Lang) : detectLang(navigator.language)
  document.documentElement.lang = current
  return current
}
export const getLang = () => current
export function setLang(l: Lang): void {
  current = l
  localStorage.setItem(KEY, l)
  document.documentElement.lang = l
}
export const t = (): Strings => STRINGS[current]
export const STRINGS_BY_LANG = STRINGS
