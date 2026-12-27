export const NAME_MAX = 8
const ALLOWED = /[A-Za-z0-9 '!?&+*#@~^():._-]/
const ALLOWED_ALL = /^[A-Za-z0-9 '!?&+*#@~^():._-]+$/

/** For live typing: turns full-width letters and digits into half-width ones (NFKC), upper-cases, and drops characters that are not allowed (full-width, kana, kanji, control and escape characters). */
export function sanitizeInput(value: string): string {
  return Array.from(value.normalize('NFKC').toUpperCase()).filter((c) => ALLOWED.test(c)).join('').slice(0, NAME_MAX + 4)
}

/** Final form: upper case, trimmed, runs of spaces collapsed. */
export function normalizeName(value: string): string {
  return value.toUpperCase().replace(/ +/g, ' ').trim()
}

export function isValidName(value: string): boolean {
  const n = normalizeName(value)
  return n.length >= 1 && n.length <= NAME_MAX && ALLOWED_ALL.test(n)
}
