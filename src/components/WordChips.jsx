// English words with their meaning underneath. Tap a word to hear it.

import { useState } from 'react'
import { ENGLISH_SPEECH } from '../lib/i18n.js'
import { speak } from '../lib/speech.js'

export default function WordChips({ words, lang }) {
  const [active, setActive] = useState(null)
  if (!words?.length) return null
  return (
    <div className="flex flex-wrap gap-2">
      {words.map((w, i) => (
        <button
          key={i}
          type="button"
          onClick={() => {
            setActive(i)
            speak(w.en, ENGLISH_SPEECH, { rate: 0.75 })
              .catch(() => {})
              .finally(() => setActive(null))
          }}
          className={`flex max-w-[12rem] flex-col items-start rounded-2xl border-2 px-3 py-2 text-left transition active:scale-95 ${
            active === i ? 'border-marigold bg-marigold/10' : 'border-sand bg-white'
          }`}
        >
          <span className="text-xl font-bold text-ink">{w.en}</span>
          <span lang={lang} className="text-sm leading-snug text-ink/65">
            {w.meaning}
          </span>
        </button>
      ))}
    </div>
  )
}
