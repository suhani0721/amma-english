// Text -> voice, using the voices already on the phone (free).

import { useEffect, useState } from 'react'

export const canSpeak = typeof window !== 'undefined' && 'speechSynthesis' in window

// Android sometimes writes "te_IN" instead of "te-IN".
const norm = (lang) => (lang || '').replace('_', '-').toLowerCase()

export function getVoices() {
  return canSpeak ? window.speechSynthesis.getVoices() : []
}

// Voices load a moment after the page opens, so listen for them.
export function useVoices() {
  const [voices, setVoices] = useState(getVoices)
  useEffect(() => {
    if (!canSpeak) return
    const update = () => setVoices(getVoices())
    update()
    window.speechSynthesis.addEventListener('voiceschanged', update)
    return () => window.speechSynthesis.removeEventListener('voiceschanged', update)
  }, [])
  return voices
}

export function voicesFor(speechLang, voices = getVoices()) {
  const want = norm(speechLang)
  const base = want.split('-')[0]
  const exact = voices.filter((v) => norm(v.lang) === want)
  if (exact.length) return exact
  return voices.filter((v) => norm(v.lang).split('-')[0] === base)
}

function pickVoice(speechLang) {
  const list = voicesFor(speechLang)
  // Prefer Indian English for English: the accent is familiar to moms.
  if (!list.length && speechLang.startsWith('en')) {
    return getVoices().find((v) => norm(v.lang) === 'en-gb') || getVoices().find((v) => norm(v.lang) === 'en-us')
  }
  return list.find((v) => /google/i.test(v.name)) || list.find((v) => v.localService) || list[0]
}

// speak('I went to the market', 'en-IN', { rate: 0.7 }) -> Promise
export function speak(text, speechLang, { rate = 0.9 } = {}) {
  return new Promise((resolve, reject) => {
    if (!canSpeak) return reject(new Error('no-tts'))
    const synth = window.speechSynthesis
    synth.cancel()
    const u = new SpeechSynthesisUtterance(text)
    u.lang = speechLang
    const voice = pickVoice(speechLang)
    if (voice) u.voice = voice
    u.rate = rate
    u.onend = () => resolve()
    u.onerror = (e) => (e.error === 'interrupted' || e.error === 'canceled' ? resolve() : reject(new Error(e.error)))
    synth.speak(u)
  })
}

export function stopSpeaking() {
  if (canSpeak) window.speechSynthesis.cancel()
}
