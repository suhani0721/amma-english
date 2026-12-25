// Remembers which language mom chose, and gives every screen t('key').

import { createContext, useContext, useMemo, useState } from 'react'
import { LANGS, translator } from './i18n.js'

const KEY = 'amma.lang'
const LangContext = createContext(null)

export function LangProvider({ children }) {
  const [lang, setLangState] = useState(() => {
    const saved = localStorage.getItem(KEY)
    return LANGS[saved] ? saved : null
  })
  const value = useMemo(
    () => ({
      lang,
      info: lang ? LANGS[lang] : null,
      t: translator(lang),
      setLang(next) {
        localStorage.setItem(KEY, next)
        document.documentElement.lang = next
        setLangState(next)
      },
    }),
    [lang],
  )
  return <LangContext.Provider value={value}>{children}</LangContext.Provider>
}

export const useLang = () => useContext(LangContext)
