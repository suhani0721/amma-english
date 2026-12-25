// A "Listen" button: reads text aloud in the given language.

import { useState } from 'react'
import { speak } from '../lib/speech.js'
import { SpeakerIcon } from './Icons.jsx'

export default function SpeakButton({ text, speechLang, rate, label, small = false, className = '' }) {
  const [busy, setBusy] = useState(false)
  async function play() {
    setBusy(true)
    try {
      await speak(text, speechLang, { rate })
    } catch {
      /* the screen that uses this decides how to report missing voices */
    } finally {
      setBusy(false)
    }
  }
  return (
    <button
      type="button"
      onClick={play}
      aria-label={label || 'Listen'}
      className={`inline-flex items-center gap-2 rounded-full border-2 border-teal/25 bg-white font-semibold text-teal shadow-sm transition active:scale-95 ${
        small ? 'h-11 px-3 text-base' : 'h-14 px-5 text-lg'
      } ${busy ? 'ring-4 ring-marigold/50' : ''} ${className}`}
    >
      <SpeakerIcon className={small ? 'size-5' : 'size-6'} />
      {label && <span>{label}</span>}
    </button>
  )
}
