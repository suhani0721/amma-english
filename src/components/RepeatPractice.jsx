// The "repeat until correct" loop, shared by all methods.
//
//   miss 1  -> "Almost! Listen again"      (normal speed)
//   miss 2  -> "I'll say it slowly"        (slow)
//   miss 3  -> practise in small pieces    ("I went" ... "to the market" ...), then the full sentence
//   miss 5  -> "Good try! Again tomorrow"  (saved for review: she never gets stuck)
//
// Her words are checked in the browser (compare.js), so this costs no AI.

import { useEffect, useMemo, useState } from 'react'
import { useLang } from '../lib/LangContext.jsx'
import { ENGLISH_SPEECH } from '../lib/i18n.js'
import { speak, stopSpeaking } from '../lib/speech.js'
import { chunkSentence, compareSentence } from '../lib/compare.js'
import MicButton from './MicButton.jsx'
import { SpeakerIcon } from './Icons.jsx'

const MAX_TRIES = 5
const PIECE_TRIES = 3

export default function RepeatPractice({ sentence, onFinish }) {
  const { t, info } = useLang()
  const pieces = useMemo(() => chunkSentence(sentence), [sentence])
  const [mode, setMode] = useState('full') // full | pieces | passed | later
  const [tries, setTries] = useState(0) // missed full-sentence tries
  const [piece, setPiece] = useState(0)
  const [pieceTries, setPieceTries] = useState(0)
  const [message, setMessage] = useState('yourTurn')
  const [check, setCheck] = useState(null) // last result, with the target it was for

  const target = mode === 'pieces' ? pieces[piece] : sentence

  // Say the sentence, then "now you say it" in her language.
  useEffect(() => {
    let live = true
    ;(async () => {
      try {
        await speak(sentence, ENGLISH_SPEECH, { rate: 0.85 })
        if (live) await speak(t('yourTurn'), info.speech)
      } catch {
        /* no voice: the words are on screen */
      }
    })()
    return () => {
      live = false
      stopSpeaking()
    }
  }, [sentence, t, info.speech])

  async function coach(key, english, rate = 0.85) {
    setMessage(key)
    try {
      await speak(t(key), info.speech)
      if (english) await speak(english, ENGLISH_SPEECH, { rate })
    } catch {
      /* no voice: the message is on screen */
    }
  }

  function onSpoken(text) {
    if (!text) return // the mic button shows "didn't hear" by itself
    const result = { ...compareSentence(target, text), for: target }
    setCheck(result)

    if (mode === 'pieces') {
      if (result.pass || pieceTries + 1 >= PIECE_TRIES) {
        const next = piece + 1
        setPieceTries(0)
        if (next >= pieces.length) {
          setMode('full')
          coach('nowFull', sentence, 0.8)
        } else {
          setPiece(next)
          coach(result.pass ? 'nextPiece' : 'pieces', pieces[next], 0.7)
        }
      } else {
        setPieceTries(pieceTries + 1)
        coach('almost', target, 0.65)
      }
      return
    }

    if (result.pass) {
      setMode('passed')
      coach('praise')
      onFinish?.({ passed: true, tries: tries + 1 })
      return
    }
    const missedTries = tries + 1
    setTries(missedTries)
    if (missedTries >= MAX_TRIES) {
      setMode('later')
      coach('later')
      onFinish?.({ passed: false, tries: missedTries })
    } else if (missedTries === 1) {
      coach('almost', sentence, 0.85)
    } else if (missedTries === 3 && pieces.length > 1) {
      setMode('pieces')
      setPiece(0)
      setPieceTries(0)
      coach('pieces', pieces[0], 0.7)
    } else {
      coach('slowNow', sentence, 0.6)
    }
  }

  const shownCheck = check && check.for === target && !check.pass ? check : null
  const practising = mode === 'full' || mode === 'pieces'
  const play = (rate) => speak(target, ENGLISH_SPEECH, { rate }).catch(() => {})

  return (
    <section className="rounded-3xl bg-white p-5 shadow-sm sm:p-6">
      {practising && (
        <div className="mb-3 flex items-center justify-between gap-3">
          <p className="text-base font-semibold text-ink/60">
            {mode === 'pieces' ? `${t('piece')} ${piece + 1} / ${pieces.length}` : `${t('attempt')} ${tries + 1} / ${MAX_TRIES}`}
          </p>
          <div className="flex gap-1.5" aria-hidden>
            {Array.from({ length: MAX_TRIES }, (_, i) => (
              <span key={i} className={`size-3 rounded-full ${i < tries ? 'bg-kumkum/70' : 'bg-sand'}`} />
            ))}
          </div>
        </div>
      )}

      {practising && <p className="mb-4 text-xl font-semibold leading-snug text-teal">{t(message)}</p>}

      {mode === 'pieces' && (
        <p className="mb-2 text-lg text-ink/45">
          {pieces.map((p, i) => (
            <span key={i} className={i === piece ? 'rounded bg-marigold/25 px-1 text-ink' : ''}>
              {p}{' '}
            </span>
          ))}
        </p>
      )}

      {practising && (
        <>
          <p className="text-3xl font-bold leading-snug text-ink">
            {(shownCheck ? shownCheck.target : target.split(/\s+/).map((text) => ({ text, ok: true }))).map((w, i) => (
              <span key={i} className={shownCheck ? (w.ok ? 'text-leaf' : 'rounded bg-kumkum/10 px-1 text-kumkum underline decoration-wavy') : ''}>
                {w.text}{' '}
              </span>
            ))}
          </p>
          <div className="mt-4 flex flex-wrap gap-3">
            <button type="button" onClick={() => play(0.85)} className="inline-flex h-12 items-center gap-2 rounded-full bg-sand px-5 text-lg font-semibold text-teal active:scale-95">
              <SpeakerIcon className="size-5" /> {t('listen')}
            </button>
            <button type="button" onClick={() => play(0.6)} className="inline-flex h-12 items-center gap-2 rounded-full bg-sand px-5 text-lg font-semibold text-teal active:scale-95">
              <SpeakerIcon className="size-5" /> {t('slow')}
            </button>
          </div>
        </>
      )}

      {shownCheck && practising && (
        <div className="mt-5 space-y-2 rounded-2xl bg-cream p-4">
          <p className="text-base text-ink/60">{t('youSaid')}</p>
          <p className="text-xl">
            {shownCheck.spoken.map((w, i) => (
              <span key={i} className={w.ok ? 'text-ink' : 'text-kumkum line-through decoration-2'}>
                {w.text}{' '}
              </span>
            ))}
          </p>
          {shownCheck.missing.length > 0 && (
            <p className="text-base text-ink/70">
              {t('missed')} <b className="text-kumkum">{shownCheck.missing.join(', ')}</b>
            </p>
          )}
          {shownCheck.extras.length > 0 && (
            <p className="text-base text-ink/70">
              {t('notNeeded')} <b className="text-kumkum">{shownCheck.extras.join(', ')}</b>
            </p>
          )}
        </div>
      )}

      {practising && (
        <div className="mt-6">
          <MicButton key={target} speechLang={ENGLISH_SPEECH} whisperLang="en" showHeard={false} onResult={onSpoken} />
        </div>
      )}

      {mode === 'passed' && (
        <div className="flex flex-col items-center gap-3 py-4 text-center">
          <span className="grid size-24 place-items-center rounded-full bg-leaf text-5xl text-white">✓</span>
          <p className="text-3xl font-bold text-leaf">{t('praise')}</p>
          <p className="text-2xl font-semibold text-ink">{sentence}</p>
        </div>
      )}

      {mode === 'later' && (
        <div className="flex flex-col items-center gap-3 py-4 text-center">
          <span className="grid size-24 place-items-center rounded-full bg-marigold text-5xl text-white">★</span>
          <p className="text-2xl font-bold text-ink">{t('later')}</p>
          <p className="text-2xl font-semibold text-ink/70">{sentence}</p>
        </div>
      )}
    </section>
  )
}
