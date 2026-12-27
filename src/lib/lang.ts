export type Lang = 'ja' | 'en' | 'zh'
export const LANGS: Lang[] = ['ja', 'en', 'zh']

/**
 * Picks the preselected language from the browser's display language (`navigator.language`).
 * Traditional-Chinese regions fall back to Simplified Chinese (no Traditional UI). Anything else is English.
 */
export function detectLang(navigatorLanguage: string | null | undefined): Lang {
  const tag = (navigatorLanguage ?? '').trim().toLowerCase()
  if (tag.startsWith('ja')) return 'ja'
  if (tag.startsWith('zh')) return 'zh'
  return 'en'
}
