// Find the language of a piece of text from its letters.
// Telugu, Kannada and Hindi each use their own alphabet (Unicode block),
// so counting letters is free, instant and exact.
// Note: Telugu or Hindi typed in English letters ("nenu market ki vellanu")
// looks like English here. The AI handles that case later.

const BLOCKS = [
  { lang: 'te', from: 0x0c00, to: 0x0c7f },
  { lang: 'kn', from: 0x0c80, to: 0x0cff },
  { lang: 'hi', from: 0x0900, to: 0x097f },
]

export function detectLanguage(text) {
  const counts = { te: 0, kn: 0, hi: 0, en: 0 }
  for (const ch of text || '') {
    const cp = ch.codePointAt(0)
    if ((cp >= 65 && cp <= 90) || (cp >= 97 && cp <= 122)) {
      counts.en++
      continue
    }
    for (const b of BLOCKS) {
      if (cp >= b.from && cp <= b.to) {
        counts[b.lang]++
        break
      }
    }
  }
  let best = null
  let bestCount = 0
  for (const [lang, n] of Object.entries(counts)) {
    if (n > bestCount) {
      best = lang
      bestCount = n
    }
  }
  return best // 'te' | 'kn' | 'hi' | 'en' | null (no letters)
}
