// "Say a sentence in your language" -> "Did you say this?" -> AI English.
// Shared by Method 2 and Method 3. When the English is ready it calls
// onLesson(saidText, { english, explanation, words }).

import { useEffect, useState } from 'react'
import { useLang } from '../lib/LangContext.jsx'
import { api } from '../lib/api.js'
import { speak, stopSpeaking } from '../lib/speech.js'
import { getCached, setCached } from '../lib/progress.js'
import MicButton from './MicButton.jsx'

export default function SaySentence({ ask, example, onLesson }) {
  const { t, info, lang } = useLang()
  const [step, setStep] = useState('ask') // ask | confirm | loading | error
  const [said, setSaid] = useState('')
  const [error, setError] = useState(null)
  const [round, setRound] = useState(0)

  // Read the instruction aloud, for moms who find reading hard.
  useEffect(() => {
    if (step === 'ask') speak(ask, info.speech).catch(() => {})
    if (step === 'confirm') speak(t('confirmHeard'), info.speech).catch(() => {})
  }, [step, round, ask, t, info.speech])
  useEffect(() => () => stopSpeaking(), [])

  function onHeard(text, out) {
    if (!text) return
    setSaid(text)
    if (out?.typed) translate(text)
    else setStep('confirm')
  }

  async function translate(text) {
    stopSpeaking()
    setError(null)
    const cached = getCached('translate', lang, text)
    if (cached) return onLesson(text, cached)
    setStep('loading')
    try {
      const out = await api.translate({ lang, text })
      const fresh = { english: out.english, explanation: out.explanation, words: out.words }
      setCached('translate', lang, text, fresh)
      onLesson(text, fresh)
    } catch (e) {
      setError(e)
      setStep('error')
    }
  }

  function sayAgain() {
    setRound((r) => r + 1)
    setStep('ask')
  }

  if (step === 'confirm') {
    return (
      <section className="rounded-3xl bg-white p-6 text-center shadow-sm">
        <p className="text-xl text-ink/70">{t('confirmHeard')}</p>
        <p lang={lang} className="my-5 text-3xl font-bold leading-snug text-ink">
          {said}
        </p>
        <div className="grid gap-3 sm:grid-cols-2">
          <button type="button" onClick={() => translate(said)} className="h-16 rounded-2xl bg-teal text-2xl font-bold text-white active:scale-95">
            ✓ {t('yes')}
          </button>
          <button type="button" onClick={sayAgain} className="h-16 rounded-2xl bg-sand text-xl font-semibold text-ink active:scale-95">
            {t('sayAgain')}
          </button>
        </div>
      </section>
    )
  }

  if (step === 'loading') {
    return (
      <section className="flex flex-col items-center gap-4 rounded-3xl bg-white p-10 shadow-sm">
        <span className="size-12 animate-spin rounded-full border-4 border-sand border-t-teal" />
        <p className="text-xl text-ink/70">{t('wait')}</p>
      </section>
    )
  }

  if (step === 'error') {
    return (
      <section className="rounded-3xl bg-white p-6 text-center shadow-sm">
        <p className="text-xl text-ink">{t('aiError')}</p>
        {error?.message && <p className="mt-2 text-sm text-ink/45">{error.message}</p>}
        <button type="button" onClick={() => translate(said)} className="mt-5 h-14 rounded-2xl bg-teal px-8 text-xl font-semibold text-white active:scale-95">
          {t('tryAgain')}
        </button>
      </section>
    )
  }

  return (
    <section className="flex flex-col items-center gap-5 rounded-3xl bg-white p-6 text-center shadow-sm">
      <p className="text-2xl font-semibold leading-snug text-ink">{ask}</p>
      {example && <p className="text-lg text-ink/55">{example}</p>}
      <MicButton key={round} speechLang={info.speech} whisperLang={lang} showHeard={false} onResult={onHeard} />
    </section>
  )
}
