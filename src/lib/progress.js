// Saves mom's progress on her phone (no login, no database).
// learned: sentences she said correctly.
// review:  sentences to practise again tomorrow (used by the Review screen in Phase 5).
// cache:   AI answers, so the same sentence never uses the free AI limit twice.

const KEYS = { learned: 'amma.learned', review: 'amma.review', cache: 'amma.cache' }

function read(key, fallback) {
  try {
    return JSON.parse(localStorage.getItem(key)) ?? fallback
  } catch {
    return fallback
  }
}
const write = (key, value) => localStorage.setItem(key, JSON.stringify(value))
const same = (a, b) => a.english.trim().toLowerCase() === b.english.trim().toLowerCase()

export function saveLearned(item) {
  const entry = { ...item, at: Date.now() }
  write(KEYS.learned, [entry, ...read(KEYS.learned, []).filter((x) => !same(x, entry))].slice(0, 500))
  write(KEYS.review, read(KEYS.review, []).filter((x) => !same(x, entry)))
}

export function saveForReview(item) {
  const entry = { ...item, at: Date.now() }
  write(KEYS.review, [entry, ...read(KEYS.review, []).filter((x) => !same(x, entry))].slice(0, 200))
}

export const learnedCount = () => read(KEYS.learned, []).length

const cacheKey = (task, lang, text) => `${task}|${lang}|${text.trim().replace(/\s+/g, ' ')}`

export function getCached(task, lang, text) {
  return read(KEYS.cache, {})[cacheKey(task, lang, text)] || null
}

export function setCached(task, lang, text, value) {
  const cache = read(KEYS.cache, {})
  cache[cacheKey(task, lang, text)] = value
  const keys = Object.keys(cache)
  if (keys.length > 300) for (const k of keys.slice(0, keys.length - 300)) delete cache[k]
  write(KEYS.cache, cache)
}
