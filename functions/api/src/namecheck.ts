import ngEn from '../data/ng-en.txt'
import ngRomaji from '../data/ng-romaji.txt'

/** Words that are blocked even when they appear inside a longer name (long and unambiguous only). */
const SEVERE_SUBSTRINGS = ['fuck', 'cunt', 'nigger', 'nigga', 'pussy', 'whore', 'chinko', 'chinpo', 'chinchin', 'manko', 'omanko', 'tinko', 'tinpo']

const LEET: Record<string, string> = { '0': 'o', '1': 'i', '3': 'e', '4': 'a', '5': 's', '7': 't', '@': 'a', $: 's', '!': 'i', '+': 't' }

const squash = (s: string) =>
  Array.from(s.toLowerCase())
    .map((c) => LEET[c] ?? c)
    .filter((c) => c >= 'a' && c <= 'z')
    .join('')

const list = (raw: string) => raw.split('\n').map((l) => l.trim()).filter(Boolean)
const BLOCKED = new Set([...list(ngEn), ...list(ngRomaji)].map(squash).filter(Boolean))

/**
 * Local check of a (already format-validated) display name.
 * A name is blocked when the whole name, or any space/punctuation separated word, equals a listed word
 * (after lower-casing, leetspeak mapping and removing symbols), or when it contains a severe word.
 * Plain substring matching of the whole list is avoided on purpose: it blocks real names such as "Matsushita".
 */
export function isNameBlocked(name: string): boolean {
  const whole = squash(name)
  if (BLOCKED.has(whole)) return true
  if (SEVERE_SUBSTRINGS.some((w) => whole.includes(w))) return true
  return name
    .split(/[^A-Za-z0-9@$!+]+/)
    .map(squash)
    .some((w) => w.length > 0 && BLOCKED.has(w))
}
