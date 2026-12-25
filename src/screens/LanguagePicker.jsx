// First screen: mom taps her language. It says "welcome" in that language.

import { CHOOSE_LANGUAGE, LANGS } from '../lib/i18n.js'
import { useLang } from '../lib/LangContext.jsx'
import { go } from '../lib/router.js'
import { speak } from '../lib/speech.js'
import { GlobeIcon } from '../components/Icons.jsx'

export default function LanguagePicker() {
  const { lang: current, setLang } = useLang()

  function choose(code) {
    setLang(code)
    speak(LANGS[code].welcome, LANGS[code].speech).catch(() => {})
    go('/')
  }

  return (
    <div className="mx-auto flex min-h-dvh w-full max-w-xl flex-col px-5 pb-10 pt-10">
      <div className="mb-8 flex items-center gap-3 text-teal">
        <GlobeIcon className="size-9" />
        <p className="text-xl font-bold tracking-wide">Amma English</p>
      </div>

      <div className="mb-8 space-y-1">
        {CHOOSE_LANGUAGE.map((c) => (
          <p key={c.lang} lang={c.lang} className="text-2xl font-semibold leading-snug text-ink first:text-3xl first:font-bold">
            {c.text}
          </p>
        ))}
        <p className="pt-1 text-lg text-ink/60">Choose your language</p>
      </div>

      <div className="grid grid-cols-1 gap-4">
        {Object.values(LANGS).map((l) => (
          <button
            key={l.code}
            type="button"
            onClick={() => choose(l.code)}
            className={`flex min-h-24 items-center justify-between rounded-3xl border-2 bg-white px-6 text-left shadow-sm transition active:scale-[0.98] ${
              current === l.code ? 'border-teal' : 'border-transparent'
            }`}
          >
            <span lang={l.code} className="text-4xl font-bold text-ink">
              {l.name}
            </span>
            <span className="text-lg text-ink/50">{l.english}</span>
          </button>
        ))}
      </div>
    </div>
  )
}
