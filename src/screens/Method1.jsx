// Method 1: "Answer in English"
//   1. The app asks a question in her language (out loud too).
//   2. She answers in English (a hint shows how to start, if she needs it).
//   3. AI fixes ONLY her mistakes; the screen shows what changed and why.
//   4. If it was wrong, she repeats the correct sentence until right (RepeatPractice).

import { useEffect, useState } from 'react'
import { useLang } from '../lib/LangContext.jsx'
import { ENGLISH_SPEECH } from '../lib/i18n.js'
import { go } from '../lib/router.js'
import { api } from '../lib/api.js'
import { speak, stopSpeaking } from '../lib/speech.js'
import { compareSentence } from '../lib/compare.js'
import { LEVELS, pickQuestion } from '../lib/questions.js'
import { getCached, saveForReview, saveLearned, setCached } from '../lib/progress.js'
import Screen from '../components/Screen.jsx'
import MicButton from '../components/MicButton.jsx'
import SpeakButton from '../components/SpeakButton.jsx'
import RepeatPractice from '../components/RepeatPractice.jsx'

const LEVEL_KEY = 'amma.m1level'

export default function Method1() {
  const { t, info, lang } = useLang()
  const [level, setLevel] = useState(() => Number(localStorage.getItem(LEVEL_KEY)) || 1)
  const [q, setQ] = useState(() => pickQuestion(Number(localStorage.getItem(LEVEL_KEY)) || 1))
  const [step, setStep] = useState('ask') // ask | checking | result | error
  const [answer, setAnswer] = useState('')
  const [fix, setFix] = useState(null)
  const [error, setError] = useState(null)
  const [showHint, setShowHint] = useState(false)
  const [finished, setFinished] = useState(null)
  const [round, setRound] = useState(0)

  // Ask the question out loud, then say "answer in English".
  useEffect(() => {
    if (step !== 'ask') return
    let live = true
    speak(q[lang], info.speech)
      .then(() => live && speak(t('m1Answer'), info.speech))
      .catch(() => {})
    return () => {
      live = false
    }
  }, [step, q, round, lang, info.speech, t])
  useEffect(() => () => stopSpeaking(), [])

  function newQuestion(lvl = level) {
    stopSpeaking()
    setQ(pickQuestion(lvl, q.id))
    setAnswer('')
    setFix(null)
    setError(null)
    setShowHint(false)
    setFinished(null)
    setRound((r) => r + 1)
    setStep('ask')
  }

  function chooseLevel(id) {
    localStorage.setItem(LEVEL_KEY, String(id))
    setLevel(id)
    newQuestion(id)
  }

  function answerAgain() {
    stopSpeaking()
    setFix(null)
    setFinished(null)
    setRound((r) => r + 1)
    setStep('ask')
  }

  async function check(text) {
    if (!text) return
    stopSpeaking()
    setAnswer(text)
    setError(null)
    setStep('checking')
    const key = `${q.id}|${text.toLowerCase()}`
    try {
      let out = getCached('correct', lang, key)
      if (!out) {
        const res = await api.correct({ lang, text, question: q.en })
        out = { corrected: res.corrected, explanation: res.explanation }
        setCached('correct', lang, key, out)
      }
      // Decide "correct or not" by comparing words ourselves, not by trusting the AI.
      const diff = compareSentence(out.corrected, text)
      setFix({ ...out, diff, pass: diff.pass })
      setStep('result')
      if (diff.pass) {
        saveLearned({ lang, native: q[lang], english: out.corrected, method: 1, tries: 1 })
        speak(t('praise'), info.speech)
          .then(() => speak(out.corrected, ENGLISH_SPEECH, { rate: 0.85 }))
          .catch(() => {})
      }
    } catch (e) {
      setError(e)
      setStep('error')
    }
  }

  function finish(result) {
    setFinished(result)
    const item = { lang, native: q[lang], english: fix.corrected, method: 1, tries: result.tries }
    if (result.passed) saveLearned(item)
    else saveForReview(item)
  }

  const bottomButtons = (
    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
      <button type="button" onClick={() => newQuestion()} className="h-16 rounded-2xl bg-teal text-xl font-bold text-white active:scale-95">
        {t('nextQuestion')}
      </button>
      <button type="button" onClick={() => go('/')} className="h-16 rounded-2xl bg-white text-xl font-semibold text-ink shadow-sm active:scale-95">
        {t('home')}
      </button>
    </div>
  )

  return (
    <Screen backTo="/" backLabel={t('back')}>
      <h1 className="mb-4 text-2xl font-bold leading-snug text-ink">{t('m1Title')}</h1>

      <div className="-mx-4 mb-5 flex gap-2 overflow-x-auto px-4 pb-1 sm:mx-0 sm:px-0">
        {LEVELS.map((l) => (
          <button
            key={l.id}
            type="button"
            onClick={() => chooseLevel(l.id)}
            aria-pressed={level === l.id}
            className={`h-11 shrink-0 whitespace-nowrap rounded-full px-4 text-lg font-semibold transition active:scale-95 ${
              level === l.id ? 'bg-teal text-white' : 'bg-white text-ink/75 shadow-sm'
            }`}
          >
            {l.id}. {l.name[lang]}
          </button>
        ))}
      </div>

      {step === 'ask' && (
        <section className="flex flex-col gap-4 rounded-3xl bg-white p-5 shadow-sm sm:p-6">
          <div className="flex items-center justify-between gap-3">
            <p className="text-base font-semibold text-teal">{t('questionLabel')}</p>
            <SpeakButton text={q[lang]} speechLang={info.speech} label={t('listen')} small />
          </div>
          <p lang={lang} className="text-3xl font-bold leading-snug text-ink">
            {q[lang]}
          </p>
          <p className="text-xl text-ink/75">{t('m1Answer')}</p>

          {showHint ? (
            <div className="flex items-center justify-between gap-3 rounded-2xl bg-marigold/10 px-4 py-3">
              <p className="text-lg text-ink">
                <span className="text-ink/60">{t('startWith')}</span> <b className="text-xl">{q.start}</b>
              </p>
              <SpeakButton text={q.start.replace(/…/g, '')} speechLang={ENGLISH_SPEECH} rate={0.75} small />
            </div>
          ) : (
            <button
              type="button"
              onClick={() => setShowHint(true)}
              className="h-12 self-start rounded-full bg-marigold/15 px-5 text-lg font-semibold text-ink active:scale-95"
            >
              💡 {t('hint')}
            </button>
          )}

          <div className="pt-2">
            <MicButton key={round} speechLang={ENGLISH_SPEECH} whisperLang="en" showHeard={false} onResult={(text) => check(text)} />
          </div>

          <button type="button" onClick={() => newQuestion()} className="self-center text-base text-ink/55 underline underline-offset-4">
            {t('otherQuestion')}
          </button>
        </section>
      )}

      {step === 'checking' && (
        <section className="flex flex-col items-center gap-4 rounded-3xl bg-white p-10 shadow-sm">
          <p className="text-center text-2xl font-semibold text-ink">“{answer}”</p>
          <span className="size-12 animate-spin rounded-full border-4 border-sand border-t-teal" />
          <p className="text-xl text-ink/70">{t('wait')}</p>
        </section>
      )}

      {step === 'error' && (
        <section className="rounded-3xl bg-white p-6 text-center shadow-sm">
          <p className="text-xl text-ink">{t('aiError')}</p>
          {error?.message && <p className="mt-2 text-sm text-ink/45">{error.message}</p>}
          <button type="button" onClick={() => check(answer)} className="mt-5 h-14 rounded-2xl bg-teal px-8 text-xl font-semibold text-white active:scale-95">
            {t('tryAgain')}
          </button>
        </section>
      )}

      {step === 'result' && fix?.pass && (
        <div className="grid grid-cols-1 gap-4">
          <section className="flex flex-col items-center gap-3 rounded-3xl bg-white p-6 text-center shadow-sm">
            <p lang={lang} className="text-lg text-ink/55">
              {q[lang]}
            </p>
            <span className="grid size-24 place-items-center rounded-full bg-leaf text-5xl text-white">✓</span>
            <p className="text-3xl font-bold text-leaf">{t('praise')}</p>
            <p className="text-xl text-ink/75">{t('allCorrect')}</p>
            <p className="text-3xl font-bold leading-snug text-ink">{fix.corrected}</p>
            <SpeakButton text={fix.corrected} speechLang={ENGLISH_SPEECH} rate={0.85} label={t('listen')} small />
          </section>
          {bottomButtons}
        </div>
      )}

      {step === 'result' && fix && !fix.pass && (
        <div className="grid grid-cols-1 gap-4">
          <section className="rounded-3xl bg-white p-5 shadow-sm sm:p-6">
            <p lang={lang} className="mb-3 text-lg text-ink/55">
              {q[lang]}
            </p>
            <p className="text-base text-ink/60">{t('youSaid')}</p>
            <p className="mb-4 text-2xl leading-snug">
              {fix.diff.spoken.map((w, i) => (
                <span key={i} className={w.ok ? 'text-ink' : 'text-kumkum line-through decoration-2'}>
                  {w.text}{' '}
                </span>
              ))}
            </p>
            <p className="text-base font-semibold text-teal">{t('correctSentence')}</p>
            <p className="text-3xl font-bold leading-snug text-ink">
              {fix.diff.target.map((w, i) => (
                <span key={i} className={w.ok ? '' : 'rounded bg-leaf/15 px-1 text-leaf'}>
                  {w.text}{' '}
                </span>
              ))}
            </p>
            <button type="button" onClick={answerAgain} className="mt-4 text-base text-ink/55 underline underline-offset-4">
              {t('answerAgain')}
            </button>
          </section>

          {fix.explanation && (
            <section className="rounded-3xl bg-marigold/10 p-5 sm:p-6">
              <div className="mb-2 flex items-center justify-between gap-3">
                <p className="text-xl font-bold text-ink">{t('why')}</p>
                <SpeakButton text={fix.explanation} speechLang={info.speech} label={t('listen')} small />
              </div>
              <p lang={lang} className="text-lg leading-relaxed text-ink/85">
                {fix.explanation}
              </p>
            </section>
          )}

          <RepeatPractice key={round} sentence={fix.corrected} onFinish={finish} />
          {finished && bottomButtons}
        </div>
      )}
    </Screen>
  )
}
