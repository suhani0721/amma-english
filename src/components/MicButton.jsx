// The big round microphone button used everywhere in the app.
// Tap -> she talks -> it stops by itself -> onResult(text, details).
// A small "type" link is a backup for phones where the mic does not work.

import { useState } from 'react'
import { useLang } from '../lib/LangContext.jsx'
import { useSpeechInput } from '../lib/useSpeechInput.js'
import { stopSpeaking } from '../lib/speech.js'
import { MicIcon, StopIcon } from './Icons.jsx'

const ERROR_TEXT = {
  'not-heard': 'notHeard',
  blocked: 'micBlocked',
  'no-mic': 'noMic',
  network: 'netError',
  server: 'netError',
  'engine-failed': 'notHeard',
}

export default function MicButton({
  speechLang,
  whisperLang,
  engine = 'auto',
  whisperModel,
  onResult,
  showHeard = true,
  allowTyping = true,
  disabled = false,
}) {
  const { t } = useLang()
  const mic = useSpeechInput()
  const [typing, setTyping] = useState(false)
  const [typed, setTyped] = useState('')

  async function tap() {
    stopSpeaking() // never listen while the phone is talking
    const out = await mic.start({ lang: speechLang, engine, whisperLang, whisperModel })
    if (out && onResult) onResult(out.text, out)
  }

  function submitTyped(e) {
    e.preventDefault()
    const text = typed.trim()
    if (!text) return
    setTyped('')
    onResult?.(text, { text, typed: true, error: null })
  }

  const listening = mic.state === 'listening'
  const working = mic.state === 'working'
  const hint = listening ? t('listening') : working ? t('wait') : t('tapToSpeak')
  const typingLang = speechLang?.split('-')[0]

  return (
    <div className="flex w-full flex-col items-center gap-3">
      <button
        type="button"
        onClick={tap}
        disabled={working || disabled}
        aria-label={hint}
        className={`relative grid size-28 place-items-center rounded-full text-white shadow-lg transition active:scale-95 disabled:opacity-50 ${
          listening ? 'bg-kumkum' : 'bg-teal'
        }`}
      >
        {listening && <span className="absolute inset-0 animate-ping rounded-full bg-kumkum/40" />}
        {listening ? <StopIcon className="relative size-10" /> : <MicIcon className="relative size-12" />}
      </button>
      <div className="text-center">
        <p className="text-lg font-semibold text-ink/80">{hint}</p>
        {listening && <p className="text-base text-ink/55">{t('tapToStop')}</p>}
      </div>

      {listening && mic.words && <p className="max-w-md text-center text-xl text-ink/70">{mic.words}…</p>}

      {showHeard && mic.state === 'done' && mic.result?.text && (
        <div className="w-full max-w-md rounded-2xl bg-white px-5 py-4 text-center shadow-sm">
          <p className="text-base text-ink/60">{t('heard')}</p>
          <p className="text-2xl font-semibold text-ink">{mic.result.text}</p>
        </div>
      )}

      {mic.state === 'error' && mic.result?.error && (
        <p className="max-w-md rounded-2xl bg-marigold/15 px-5 py-3 text-center text-lg text-ink">
          {t(ERROR_TEXT[mic.result.error] || 'notHeard')}
        </p>
      )}

      {allowTyping &&
        (typing ? (
          <form onSubmit={submitTyped} className="flex w-full max-w-md gap-2">
            <input
              lang={typingLang}
              value={typed}
              onChange={(e) => setTyped(e.target.value)}
              maxLength={300}
              autoFocus
              aria-label={t('type')}
              className="h-12 w-full min-w-0 flex-1 rounded-2xl border-2 border-sand bg-white px-4 text-lg text-ink"
            />
            <button type="submit" className="h-12 rounded-2xl bg-teal px-5 text-lg font-semibold text-white active:scale-95">
              {t('ok')}
            </button>
          </form>
        ) : (
          <button type="button" onClick={() => setTyping(true)} className="text-base text-ink/55 underline underline-offset-4">
            ⌨ {t('type')}
          </button>
        ))}
    </div>
  )
}
