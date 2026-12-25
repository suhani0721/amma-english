// Home: greeting + one big card per learning method.

import { useLang } from '../lib/LangContext.jsx'
import { go } from '../lib/router.js'
import SpeakButton from '../components/SpeakButton.jsx'
import { AnswerIcon, BlocksIcon, GlobeIcon, PhoneIcon, TranslateIcon } from '../components/Icons.jsx'

const METHODS = [
  { id: 1, title: 'm1Title', desc: 'm1Desc', Icon: AnswerIcon, tint: 'bg-teal', ready: true },
  { id: 2, title: 'm2Title', desc: 'm2Desc', Icon: TranslateIcon, tint: 'bg-marigold', ready: true },
  { id: 3, title: 'm3Title', desc: 'm3Desc', Icon: BlocksIcon, tint: 'bg-kumkum', ready: false },
]

export default function Home() {
  const { t, info } = useLang()
  const greeting = `${t('greeting')} ${t('question')}`

  return (
    <div className="mx-auto min-h-dvh w-full max-w-xl px-5 pb-12 pt-8">
      <p className="mb-6 text-lg font-bold tracking-wide text-teal">Amma English</p>

      <section className="mb-8">
        <h1 className="text-3xl font-bold leading-tight text-ink">{t('greeting')}</h1>
        <p className="mt-1 text-2xl text-ink/75">{t('question')}</p>
        <SpeakButton text={greeting} speechLang={info.speech} label={t('listen')} small className="mt-4" />
      </section>

      <div className="grid grid-cols-1 gap-4">
        {METHODS.map(({ id, title, desc, Icon, tint, ready }) => (
          <button
            key={id}
            type="button"
            disabled={!ready}
            onClick={() => go(`/method/${id}`)}
            className="flex items-center gap-4 rounded-3xl bg-white p-5 text-left shadow-sm transition active:scale-[0.98] disabled:active:scale-100"
          >
            <span className={`grid size-16 shrink-0 place-items-center rounded-2xl text-white ${tint}`}>
              <Icon className="size-9" />
            </span>
            <span className="min-w-0 flex-1">
              <span className="block text-xl font-bold leading-snug text-ink">{t(title)}</span>
              <span className="mt-1 block text-lg leading-snug text-ink/65">{t(desc)}</span>
              {!ready && (
                <span className="mt-2 inline-block rounded-full bg-sand px-3 py-0.5 text-base font-semibold text-ink/70">
                  {t('soon')}
                </span>
              )}
            </span>
          </button>
        ))}
      </div>

      <div className="mt-10 flex flex-wrap gap-3">
        <button
          type="button"
          onClick={() => go('/language')}
          className="inline-flex h-12 items-center gap-2 rounded-full bg-white px-5 text-lg font-semibold text-ink shadow-sm active:scale-95"
        >
          <GlobeIcon className="size-5" />
          {t('changeLanguage')}
        </button>
        <button
          type="button"
          onClick={() => go('/check')}
          className="inline-flex h-12 items-center gap-2 rounded-full bg-white px-5 text-lg font-semibold text-ink shadow-sm active:scale-95"
        >
          <PhoneIcon className="size-5" />
          {t('phoneCheck')}
        </button>
      </div>
    </div>
  )
}
