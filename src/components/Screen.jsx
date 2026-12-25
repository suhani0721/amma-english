// Page frame: optional back button + title, then the content.

import { BackIcon } from './Icons.jsx'
import { go } from '../lib/router.js'

export default function Screen({ title, backTo, backLabel, children, wide = false }) {
  return (
    <div className={`mx-auto min-h-dvh w-full px-4 pb-16 pt-4 sm:px-6 ${wide ? 'max-w-3xl' : 'max-w-xl'}`}>
      {(title || backTo) && (
        <header className="mb-6 flex items-center gap-3">
          {backTo && (
            <button
              type="button"
              onClick={() => go(backTo)}
              className="inline-flex h-12 items-center gap-1 rounded-full bg-white pl-2 pr-4 text-lg font-semibold text-ink shadow-sm active:scale-95"
            >
              <BackIcon className="size-6" />
              {backLabel}
            </button>
          )}
          {title && <h1 className="text-2xl font-bold text-ink">{title}</h1>}
        </header>
      )}
      {children}
    </div>
  )
}
