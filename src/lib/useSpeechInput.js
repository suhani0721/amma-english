// Voice -> text. Two engines:
//  1. "browser": the phone's own free speech engine (Chrome on Android).
//     Fast, shows words while she talks. Needs the language set beforehand.
//  2. "whisper": records her voice and sends it to Groq Whisper (free tier).
//     Backup for phones where engine 1 fails (for example some iPhones).
//     Can also guess the language by itself.

import { useCallback, useEffect, useRef, useState } from 'react'
import { api, blobToBase64 } from './api.js'

const SR = typeof window !== 'undefined' ? window.SpeechRecognition || window.webkitSpeechRecognition : null
export const hasBrowserSTT = !!SR
export const canRecord =
  typeof window !== 'undefined' && !!(navigator.mediaDevices?.getUserMedia && window.MediaRecorder)

const PREF_KEY = 'amma.sttEngine'

// Which engine "auto" should use on this phone.
export function preferredEngine() {
  const saved = localStorage.getItem(PREF_KEY)
  if (saved === 'whisper' && canRecord) return 'whisper'
  if (hasBrowserSTT) return 'browser'
  return canRecord ? 'whisper' : null
}

// Turn engine error names into a few simple kinds the screens can explain.
function errorKind(name) {
  switch (name) {
    case 'no-speech':
      return 'not-heard'
    case 'not-allowed':
    case 'NotAllowedError':
    case 'SecurityError':
      return 'blocked'
    case 'audio-capture':
    case 'NotFoundError':
      return 'no-mic'
    case 'network':
      return 'network'
    case 'service-not-allowed':
    case 'language-not-supported':
      return 'engine-failed'
    default:
      return name || 'unknown'
  }
}

function listenBrowser({ lang, onWords }) {
  const rec = new SR()
  rec.lang = lang
  rec.interimResults = true
  rec.continuous = false
  rec.maxAlternatives = 1
  let finalText = ''
  let lastWords = ''
  let error = null
  rec.onresult = (e) => {
    let fin = ''
    let tmp = ''
    for (const r of e.results) {
      if (r.isFinal) fin += r[0].transcript
      else tmp += r[0].transcript
    }
    finalText = fin
    lastWords = (fin + tmp).trim()
    onWords(lastWords)
  }
  rec.onerror = (e) => {
    if (e.error !== 'aborted') error = e.error
  }
  const done = new Promise((resolve) => {
    rec.onend = () => {
      const text = finalText.trim() || lastWords
      resolve({ text, error: text ? null : errorKind(error || 'no-speech'), rawError: error })
    }
  })
  try {
    rec.start()
  } catch (e) {
    return { done: Promise.resolve({ text: '', error: errorKind(e.name), rawError: e.name }), stop() {}, abort() {} }
  }
  return { done, stop: () => rec.stop(), abort: () => rec.abort() }
}

async function listenWhisper({ whisperLang, whisperModel, onLevel, onRecorded, maxMs = 20000 }) {
  let stream
  try {
    stream = await navigator.mediaDevices.getUserMedia({ audio: true })
  } catch (e) {
    return { done: Promise.resolve({ text: '', error: errorKind(e.name), rawError: e.name }), stop() {}, abort() {} }
  }
  const mime = ['audio/webm;codecs=opus', 'audio/webm', 'audio/mp4', 'audio/ogg'].find((m) =>
    MediaRecorder.isTypeSupported(m),
  )
  const recorder = new MediaRecorder(stream, mime ? { mimeType: mime } : undefined)
  const chunks = []
  recorder.ondataavailable = (e) => e.data.size && chunks.push(e.data)

  // Stop by itself when she stops talking, so she does not need to tap again.
  const ctx = new (window.AudioContext || window.webkitAudioContext)()
  const analyser = ctx.createAnalyser()
  analyser.fftSize = 1024
  ctx.createMediaStreamSource(stream).connect(analyser)
  const samples = new Float32Array(analyser.fftSize)
  const startedAt = Date.now()
  let spoke = false
  let lastLoud = Date.now()
  const timer = setInterval(() => {
    analyser.getFloatTimeDomainData(samples)
    let sum = 0
    for (const s of samples) sum += s * s
    const level = Math.sqrt(sum / samples.length)
    onLevel?.(level)
    const now = Date.now()
    if (level > 0.02) {
      spoke = true
      lastLoud = now
    }
    const silentTooLong = spoke && now - lastLoud > 1500
    const neverSpoke = !spoke && now - startedAt > 7000
    if (silentTooLong || neverSpoke || now - startedAt > maxMs) stop()
  }, 100)

  function stop() {
    if (recorder.state !== 'inactive') recorder.stop()
  }
  let aborted = false
  function abort() {
    aborted = true
    stop()
  }

  const done = new Promise((resolve) => {
    recorder.onstop = async () => {
      clearInterval(timer)
      stream.getTracks().forEach((t) => t.stop())
      ctx.close().catch(() => {})
      if (aborted) return resolve({ text: '', error: null })
      // Whisper invents words like "Thank you" for silence, so skip silence.
      if (!spoke) return resolve({ text: '', error: 'not-heard' })
      onRecorded?.()
      try {
        const blob = new Blob(chunks, { type: recorder.mimeType || mime || 'audio/webm' })
        const audio = await blobToBase64(blob)
        const out = await api.transcribe({ audio, mime: blob.type, lang: whisperLang || undefined, model: whisperModel })
        resolve({ text: out.text, language: out.language, ms: out.ms, error: out.text ? null : 'not-heard' })
      } catch (e) {
        resolve({ text: '', error: e.kind === 'network' ? 'network' : 'server', message: e.message })
      }
    }
  })
  recorder.start()
  return { done, stop, abort }
}

// const mic = useSpeechInput()
// const result = await mic.start({ lang: 'te-IN', whisperLang: 'te' })
export function useSpeechInput() {
  const [state, setState] = useState('idle') // idle | listening | working | done | error
  const [words, setWords] = useState('')
  const [result, setResult] = useState(null)
  const [level, setLevel] = useState(0)
  const session = useRef(null)

  useEffect(() => () => session.current?.abort(), [])

  const start = useCallback(async ({ lang, engine = 'auto', whisperLang, whisperModel } = {}) => {
    if (session.current) {
      session.current.stop()
      return null
    }
    const chosen = engine === 'auto' ? preferredEngine() : engine
    setWords('')
    setResult(null)
    setLevel(0)
    if (!chosen) {
      const r = { text: '', error: 'no-mic', engine: null }
      setResult(r)
      setState('error')
      return r
    }
    setState('listening')
    const s =
      chosen === 'browser'
        ? listenBrowser({ lang, onWords: setWords })
        : await listenWhisper({ whisperLang, whisperModel, onLevel: setLevel, onRecorded: () => setState('working') })
    session.current = s
    const out = { ...(await s.done), engine: chosen }
    session.current = null

    // If the phone's own engine cannot do this language, use Whisper next time.
    if (engine === 'auto' && chosen === 'browser' && out.error === 'engine-failed' && canRecord) {
      localStorage.setItem(PREF_KEY, 'whisper')
    }
    setResult(out)
    setState(out.error ? 'error' : 'done')
    return out
  }, [])

  const stop = useCallback(() => session.current?.stop(), [])
  const reset = useCallback(() => {
    session.current?.abort()
    session.current = null
    setWords('')
    setResult(null)
    setState('idle')
  }, [])

  return { state, words, result, level, start, stop, reset }
}
