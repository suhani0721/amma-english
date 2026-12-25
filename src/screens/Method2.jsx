// Method 2: "How do I say this in English?"
//   1. Mom says a sentence in her language.
//   2. "Did you say this?" (speech engines sometimes mishear Telugu/Kannada).
//   3. AI gives simple English + word meanings + a short "why" in her language.
//   4. She repeats it until correct (RepeatPractice).

import { useEffect, useState } from 'react'
import { useLang } from '../lib/LangContext.jsx'
import { go } from '../lib/router.js'
import { api } from '../lib/api.js'
import { speak, stopSpeaking } from '../lib/speech.js'
import { getCached, saveForReview, saveLearned, setCached } from '../lib/progress.js'
import Screen from '../components/Screen.jsx'
import MicButton from '../components/MicButton.jsx'
import SpeakButton from '../components/SpeakButton.jsx'
import WordChips from '../components/WordChips.jsx'
import RepeatPractice from '../components/RepeatPractice.jsx'

export default function Method2() {
  const { t, info, lang } = useLang()
  const [step, setStep] = useState('ask') // ask | confirm | loading | learn | error
  const [said, setSaid] = useState('')
  const [lesson, setLesson] = useState(null)
  const [error, setError] = useState(null)
  const [finished, setFinished] = useState(null)
  const [round, setRound] = useState(0)

  // Read the instruction aloud, for moms who find reading hard.
  useEffect(() => {
    if (step === 'ask') speak(t('m2Ask'), info.speech).catch(() => {})
    if (step === 'confirm') speak(t('confirmHeard'), info.speech).catch(() => {})
  }, [step, round, t, info.speech])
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
    if (cached) {
      setLesson(cached)
      setStep('learn')
      return
    }
    setStep('loading')
    try {
      const out = await api.translate({ lang, text })
      const fresh = { english: out.english, explanation: out.explanation, words: out.words }
      setCached('translate', lang, text, fresh)
      setLesson(fresh)
      setStep('learn')
    } catch (e) {
      setError(e)
      setStep('error')
    }
  }

  function finish(result) {
    setFinished(result)
    const item = { lang, native: said, english: lesson.english, method: 2, tries: result.tries }
    if (result.passed) saveLearned(item)
    else saveForReview(item)
  }

  function another() {
    stopSpeaking()
    setSaid('')
    setLesson(null)
    setFinished(null)
    setRound((r) => r + 1)
    setStep('ask')
  }

  return (
    <Screen backTo="/" backLabel={t('back')}>
      <h1 className="mb-5 text-2xl font-bold leading-snug text-ink">{t('m2Title')}</h1>

      {step === 'ask' && (
        <section className="flex flex-col items-center gap-5 rounded-3xl bg-white p-6 text-center shadow-sm">
          <p className="text-2xl font-semibold leading-snug text-ink">{t('m2Ask')}</p>
          <p className="text-lg text-ink/55">{t('m2Example')}</p>
          <MicButton key={round} speechLang={info.speech} whisperLang={lang} showHeard={false} onResult={onHeard} />
        </section>
      )}

      {step === 'confirm' && (
        <section className="rounded-3xl bg-white p-6 text-center shadow-sm">
          <p className="text-xl text-ink/70">{t('confirmHeard')}</p>
          <p lang={lang} className="my-5 text-3xl font-bold leading-snug text-ink">
            {said}
          </p>
          <div className="grid gap-3 sm:grid-cols-2">
            <button type="button" onClick={() => translate(said)} className="h-16 rounded-2xl bg-teal text-2xl font-bold text-white active:scale-95">
              ✓ {t('yes')}
            </button>
            <button type="button" onClick={() => setStep('ask')} className="h-16 rounded-2xl bg-sand text-xl font-semibold text-ink active:scale-95">
              {t('sayAgain')}
            </button>
          </div>
        </section>
      )}

      {step === 'loading' && (
        <section className="flex flex-col items-center gap-4 rounded-3xl bg-white p-10 shadow-sm">
          <span className="size-12 animate-spin rounded-full border-4 border-sand border-t-teal" />
          <p className="text-xl text-ink/70">{t('wait')}</p>
        </section>
      )}

      {step === 'error' && (
        <section className="rounded-3xl bg-white p-6 text-center shadow-sm">
          <p className="text-xl text-ink">{t('aiError')}</p>
          {error?.message && <p className="mt-2 text-sm text-ink/45">{error.message}</p>}
          <button type="button" onClick={() => translate(said)} className="mt-5 h-14 rounded-2xl bg-teal px-8 text-xl font-semibold text-white active:scale-95">
            {t('tryAgain')}
          </button>
        </section>
      )}

      {step === 'learn' && lesson && (
        <div className="grid grid-cols-1 gap-4">
          <section className="rounded-3xl bg-white p-5 shadow-sm sm:p-6">
            <p lang={lang} className="text-lg text-ink/55">
              {said}
            </p>
            <p className="mt-3 text-base font-semibold text-teal">{t('inEnglish')}</p>
            <p className="mb-4 text-3xl font-bold leading-snug text-ink">{lesson.english}</p>
            <p className="mb-2 text-base text-ink/55">{t('tapWords')}</p>
            <WordChips words={lesson.words} lang={lang} />
          </section>

          {lesson.explanation && (
            <section className="rounded-3xl bg-marigold/10 p-5 sm:p-6">
              <div className="mb-2 flex items-center justify-between gap-3">
                <p className="text-xl font-bold text-ink">{t('why')}</p>
                <SpeakButton text={lesson.explanation} speechLang={info.speech} label={t('listen')} small />
              </div>
              <p lang={lang} className="text-lg leading-relaxed text-ink/85">
                {lesson.explanation}
              </p>
            </section>
          )}

          <RepeatPractice key={round} sentence={lesson.english} onFinish={finish} />

          {finished && (
            <div className="grid gap-3 sm:grid-cols-2">
              <button type="button" onClick={another} className="h-16 rounded-2xl bg-teal text-xl font-bold text-white active:scale-95">
                {t('another')}
              </button>
              <button type="button" onClick={() => go('/')} className="h-16 rounded-2xl bg-white text-xl font-semibold text-ink shadow-sm active:scale-95">
                {t('home')}
              </button>
            </div>
          )}
        </div>
      )}
    </Screen>
  )
}
