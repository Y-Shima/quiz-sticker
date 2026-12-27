export const NAME_MAX = 8
const ALLOWED = /[A-Za-z0-9 '!?&+*#@~^():._-]/
const ALLOWED_ALL = /^[A-Za-z0-9 '!?&+*#@~^():._-]+$/

/** For live typing: drops characters that are not allowed (full-width, kana, kanji, control and escape characters). */
export function sanitizeInput(value: string): string {
  return Array.from(value).filter((c) => ALLOWED.test(c)).join('').slice(0, NAME_MAX + 4)
}

/** Final form: trims and collapses runs of spaces. */
export function normalizeName(value: string): string {
  return value.replace(/ +/g, ' ').trim()
}

export function isValidName(value: string): boolean {
  const n = normalizeName(value)
  return n.length >= 1 && n.length <= NAME_MAX && ALLOWED_ALL.test(n)
}
