// Method 3's puzzle: tap the shuffled English word blocks into the right order.
//   Tap a block below -> it moves up into her sentence (and is spoken).
//   Tap a block in her sentence -> it goes back down.
//   Check:  try 1 wrong -> the reason, in her language
//           try 2 wrong -> the reason + the correct sentence
// Blocks below keep their place (an empty gap stays), so nothing jumps around.

import { useEffect, useMemo, useRef, useState } from 'react'
import { useLang } from '../lib/LangContext.jsx'
import { ENGLISH_SPEECH } from '../lib/i18n.js'
import { speak } from '../lib/speech.js'
import { makeBlocks, markOrder, showBlock, shuffle } from '../lib/blocks.js'
import SpeakButton from './SpeakButton.jsx'

const bare = (w) => w.toLowerCase().replace(/[^a-z']/g, '')
// Some phones never say "finished speaking", so never wait longer than this.
const speakThen = (promise, ms = 4000) =>
  Promise.race([promise.catch(() => {}), new Promise((resolve) => setTimeout(resolve, ms))])

export default function WordOrder({ native, english, words, explanation, onDone }) {
  const { t, info, lang } = useLang()
  const { blocks, end } = useMemo(() => makeBlocks(english), [english])
  const [pool] = useState(() => shuffle(blocks))
  const [placed, setPlaced] = useState([])
  const [tries, setTries] = useState(0) // wrong checks so far
  const [marks, setMarks] = useState(null) // right/wrong per placed block, after Check
  const [done, setDone] = useState(false)
  const doneRef = useRef(false)

  // Meaning in her language under each one-word block (not for a/an/the/is…).
  const meanings = useMemo(() => {
    const m = new Map()
    for (const w of words || []) {
      const k = bare(String(w.en || ''))
      if (k && w.meaning && w.meaning !== t('noSuchWord') && !m.has(k)) m.set(k, w.meaning)
    }
    return m
  }, [words, t])

  useEffect(() => {
    speak(t('tapInOrder'), info.speech).catch(() => {})
  }, [t, info.speech])

  const placedIds = new Set(placed.map((b) => b.id))
  const allPlaced = placed.length === blocks.length

  function place(b) {
    if (done) return
    setMarks(null)
    setPlaced((p) => [...p, b])
    speak(b.text, ENGLISH_SPEECH, { rate: 0.8 }).catch(() => {})
  }

  function unplace(b) {
    if (done) return
    setMarks(null)
    setPlaced((p) => p.filter((x) => x.id !== b.id))
  }

  function check() {
    if (!allPlaced || done) return
    const m = markOrder(placed, blocks)
    setMarks(m)
    if (m.every(Boolean)) {
      setDone(true)
      if (doneRef.current) return
      doneRef.current = true
      const result = { tries: tries + 1, sawAnswer: tries >= 2 }
      speakThen(speak(t('rightOrder'), info.speech)).then(() => onDone(result))
    } else {
      const n = tries + 1
      setTries(n)
      speak(t(n === 1 ? 'notYet1' : 'notYet2'), info.speech).catch(() => {})
    }
  }

  const blockLook = (i) => {
    if (!marks) return 'border-ink/15 bg-white text-ink'
    return marks[i] ? 'border-leaf bg-leaf/10 text-leaf' : 'border-kumkum bg-kumkum/10 text-kumkum'
  }

  return (
    <section className="flex flex-col gap-4 rounded-3xl bg-white p-5 shadow-sm sm:p-6">
      <div>
        <p className="text-base text-ink/55">{t('youSaid')}</p>
        <p lang={lang} className="text-2xl font-bold leading-snug text-ink">
          {native}
        </p>
      </div>

      <p className="text-lg font-semibold text-teal">{t('tapInOrder')}</p>

      {/* Her sentence */}
      <div
        className={`flex min-h-20 flex-wrap content-start items-center gap-2 rounded-2xl border-2 border-dashed p-3 ${
          done ? 'border-leaf bg-leaf/5' : 'border-sand bg-cream'
        }`}
      >
        {placed.length === 0 && <span className="px-2 text-2xl text-ink/25">…</span>}
        {placed.map((b, i) => (
          <button
            key={b.id}
            type="button"
            onClick={() => unplace(b)}
            disabled={done}
            className={`min-h-12 rounded-xl border-2 border-b-4 px-3 text-2xl font-semibold transition active:scale-95 ${blockLook(i)}`}
          >
            {showBlock(b.text, i)}
          </button>
        ))}
        {allPlaced && <span className="text-2xl font-bold text-ink/60">{end}</span>}
      </div>

      {/* What went wrong (try 1: why; try 2: why + the answer) */}
      {done && <p className="text-center text-2xl font-bold text-leaf">✓ {t('rightOrder')}</p>}
      {!done && tries > 0 && (
        <div className="flex flex-col gap-3">
          <p className="text-xl font-semibold text-kumkum">{t(tries === 1 ? 'notYet1' : 'notYet2')}</p>
          {explanation && (
            <div className="rounded-2xl bg-marigold/10 p-4">
              <div className="mb-1 flex items-center justify-between gap-3">
                <p className="text-lg font-bold text-ink">{t('why')}</p>
                <SpeakButton text={explanation} speechLang={info.speech} label={t('listen')} small />
              </div>
              <p lang={lang} className="text-lg leading-relaxed text-ink/85">
                {explanation}
              </p>
            </div>
          )}
          {tries >= 2 && (
            <div className="rounded-2xl bg-leaf/10 p-4">
              <div className="mb-1 flex items-center justify-between gap-3">
                <p className="text-lg font-bold text-leaf">{t('correctSentence')}</p>
                <SpeakButton text={english} speechLang={ENGLISH_SPEECH} rate={0.8} label={t('listen')} small />
              </div>
              <p className="text-2xl font-bold leading-snug text-ink">{english}</p>
            </div>
          )}
        </div>
      )}

      {/* Shuffled blocks */}
      {!done && (
        <div className="flex flex-wrap justify-center gap-2 py-1">
          {pool.map((b) => {
            const used = placedIds.has(b.id)
            const meaning = !b.text.includes(' ') && meanings.get(bare(b.text))
            return (
              <button
                key={b.id}
                type="button"
                onClick={() => place(b)}
                disabled={used}
                aria-hidden={used}
                className={`flex min-h-14 flex-col items-center justify-center rounded-xl border-2 border-b-4 border-ink/15 bg-white px-4 py-1 transition active:scale-95 ${
                  used ? 'invisible' : ''
                }`}
              >
                <span className="text-2xl font-semibold text-ink">{b.text}</span>
                {meaning && (
                  <span lang={lang} className="max-w-32 truncate text-sm leading-tight text-ink/55">
                    {meaning}
                  </span>
                )}
              </button>
            )
          })}
        </div>
      )}

      {!done && (
        <div className="flex flex-col items-center gap-3">
          <button
            type="button"
            onClick={check}
            disabled={!allPlaced}
            className="h-16 w-full rounded-2xl bg-teal text-2xl font-bold text-white transition active:scale-95 disabled:bg-sand disabled:text-ink/40"
          >
            {t('checkOrder')}
          </button>
          {placed.length > 0 && (
            <button type="button" onClick={() => (setMarks(null), setPlaced([]))} className="text-base text-ink/55 underline underline-offset-4">
              ↺ {t('startOver')}
            </button>
          )}
        </div>
      )}
    </section>
  )
}
