// Phase 0: "Phone check" — open this on mom's phone BEFORE building more.
// It answers: can her phone speak and hear Telugu / Hindi / Kannada / English,
// and which free Groq model writes the best explanations?
// This page is for you (the builder), so it is in English.

import { useEffect, useState } from 'react'
import { ENGLISH_SPEECH, LANGS } from '../lib/i18n.js'
import { useLang } from '../lib/LangContext.jsx'
import { canSpeak, speak, useVoices, voicesFor } from '../lib/speech.js'
import { canRecord, hasBrowserSTT, useSpeechInput } from '../lib/useSpeechInput.js'
import { detectLanguage } from '../lib/detectLanguage.js'
import { api } from '../lib/api.js'
import Screen from '../components/Screen.jsx'
import { MicIcon, SpeakerIcon, StopIcon } from '../components/Icons.jsx'

const NAMES = { te: 'Telugu', hi: 'Hindi', kn: 'Kannada', en: 'English' }
const SPEECH = { te: LANGS.te.speech, hi: LANGS.hi.speech, kn: LANGS.kn.speech, en: ENGLISH_SPEECH }
const SAY_SAMPLE = { te: LANGS.te.welcome, hi: LANGS.hi.welcome, kn: LANGS.kn.welcome, en: 'I went to the market yesterday.' }
const READ_SAMPLE = {
  te: 'నేను నిన్న మార్కెట్‌కి వెళ్ళాను',
  hi: 'मैं कल बाज़ार गई थी',
  kn: 'ನಾನು ನಿನ್ನೆ ಮಾರುಕಟ್ಟೆಗೆ ಹೋಗಿದ್ದೆ',
  en: 'I went to the market yesterday',
}
const CODES = ['te', 'hi', 'kn', 'en']
const PROBLEMS = {
  blocked: 'Microphone is blocked. Tap the lock icon next to the address and allow the microphone.',
  'not-heard': 'Nothing was heard. Tap the mic and speak a little louder.',
  'no-mic': 'No microphone found on this device.',
  network: 'No internet connection.',
  server: 'Whisper did not answer.',
  'engine-failed': "The phone engine can't do this language here. Try Groq Whisper.",
}
const STORE = 'amma.check'

function useStored(key, initial) {
  const [value, setValue] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem(key)) ?? initial
    } catch {
      return initial
    }
  })
  useEffect(() => localStorage.setItem(key, JSON.stringify(value)), [key, value])
  return [value, setValue]
}

function device() {
  const ua = navigator.userAgent
  const os = /Android/.test(ua) ? 'Android' : /iPhone|iPad/.test(ua) ? 'iPhone/iPad' : /Mac/.test(ua) ? 'Mac' : /Windows/.test(ua) ? 'Windows' : 'Other'
  const browser = /EdgA?\//.test(ua)
    ? 'Edge'
    : /SamsungBrowser/.test(ua)
      ? 'Samsung Internet'
      : /CriOS|Chrome\//.test(ua)
        ? 'Chrome'
        : /Firefox|FxiOS/.test(ua)
          ? 'Firefox'
          : /Safari/.test(ua)
            ? 'Safari'
            : 'Other'
  return `${os} · ${browser}`
}

const Card = ({ step, title, children, note }) => (
  <section className="rounded-3xl bg-white p-5 shadow-sm sm:p-6">
    <p className="text-sm font-bold uppercase tracking-wider text-teal">Step {step}</p>
    <h2 className="mb-1 text-xl font-bold text-ink">{title}</h2>
    {note && <p className="mb-4 text-base text-ink/65">{note}</p>}
    {children}
  </section>
)

const Pill = ({ ok, children }) => (
  <span className={`rounded-full px-3 py-1 text-sm font-semibold ${ok ? 'bg-leaf/15 text-leaf' : 'bg-kumkum/10 text-kumkum'}`}>
    {ok ? '✓' : '✗'} {children}
  </span>
)

function YesNo({ value, onChange, yes = 'Yes', no = 'No' }) {
  const btn = (v, label) => (
    <button
      type="button"
      onClick={() => onChange(value === v ? undefined : v)}
      className={`h-10 rounded-full px-4 text-base font-semibold transition ${
        value === v ? (v === 'yes' ? 'bg-leaf text-white' : 'bg-kumkum text-white') : 'bg-sand text-ink/75'
      }`}
    >
      {label}
    </button>
  )
  return (
    <div className="flex gap-2">
      {btn('yes', yes)}
      {btn('no', no)}
    </div>
  )
}

function VoiceRow({ code, voices, value, onChange }) {
  const found = voicesFor(SPEECH[code], voices)
  const [err, setErr] = useState(null)
  return (
    <div className="flex flex-col gap-3 border-t border-sand py-4 first:border-t-0 first:pt-0 sm:flex-row sm:items-center">
      <div className="min-w-0 flex-1">
        <p className="text-lg font-bold text-ink">{NAMES[code]}</p>
        <p className="text-sm text-ink/60">
          {found.length ? `${found.length} voice(s): ${found.slice(0, 2).map((v) => v.name).join(', ')}` : 'No voice listed (it may still work — press Play)'}
        </p>
        {err && <p className="text-sm text-kumkum">Error: {err}</p>}
      </div>
      <button
        type="button"
        onClick={() => {
          setErr(null)
          speak(SAY_SAMPLE[code], SPEECH[code]).catch((e) => setErr(e.message))
        }}
        className="inline-flex h-11 items-center gap-2 self-start rounded-full bg-teal px-4 font-semibold text-white active:scale-95 sm:self-auto"
      >
        <SpeakerIcon className="size-5" /> Play
      </button>
      <div className="flex items-center gap-2">
        <span className="text-sm text-ink/60">Clear?</span>
        <YesNo value={value} onChange={onChange} />
      </div>
    </div>
  )
}

function ListenRow({ code, engine, autoDetect, saved, onSave }) {
  const mic = useSpeechInput()
  const listening = mic.state === 'listening'
  async function tap() {
    const out = await mic.start({ lang: SPEECH[code], engine, whisperLang: autoDetect ? undefined : code })
    if (out) {
      onSave({
        ...saved,
        heard: out.text,
        error: out.error || null,
        whisperSays: out.language || null,
        letters: detectLanguage(out.text),
        ms: out.ms || null,
        message: out.message || null,
      })
    }
  }
  return (
    <div className="border-t border-sand py-4 first:border-t-0 first:pt-0">
      <div className="flex items-start gap-3">
        <button
          type="button"
          onClick={tap}
          disabled={mic.state === 'working'}
          aria-label={`Speak ${NAMES[code]}`}
          className={`grid size-14 shrink-0 place-items-center rounded-full text-white active:scale-95 disabled:opacity-60 ${
            listening ? 'bg-kumkum' : 'bg-teal'
          }`}
        >
          {listening ? <StopIcon className="size-6" /> : <MicIcon className="size-7" />}
        </button>
        <div className="min-w-0 flex-1">
          <p className="text-lg font-bold text-ink">{NAMES[code]}</p>
          <p className="text-base text-ink/60">
            Read aloud: <span lang={code} className="font-semibold text-ink">{READ_SAMPLE[code]}</span>
          </p>
          {listening && <p className="mt-1 text-base text-teal">Listening… {mic.words}</p>}
          {mic.state === 'working' && <p className="mt-1 text-base text-teal">Sending to Whisper…</p>}
          {saved?.heard && (
            <p className="mt-2 text-base">
              Heard: <span className="text-lg font-semibold text-ink">{saved.heard}</span>
            </p>
          )}
          {saved?.heard && (
            <p className="text-sm text-ink/60">
              Letters look like: <b>{NAMES[saved.letters] || '—'}</b>
              {saved.whisperSays && (
                <>
                  {' · '}Whisper detected: <b>{saved.whisperSays}</b>
                </>
              )}
              {saved.ms && <> · {saved.ms} ms</>}
            </p>
          )}
          {saved?.error && (
            <p className="mt-1 text-sm text-kumkum">{PROBLEMS[saved.error] || `Problem: ${saved.error}`}{saved.message ? ` (${saved.message})` : ''}</p>
          )}
        </div>
      </div>
      {saved?.heard && (
        <div className="mt-3 flex items-center gap-2 pl-[4.25rem]">
          <span className="text-sm text-ink/60">Correct?</span>
          <YesNo value={saved.ok} onChange={(ok) => onSave({ ...saved, ok })} />
        </div>
      )}
    </div>
  )
}

function AiCard({ results, setResults }) {
  const [models, setModels] = useState(null)
  const [modelError, setModelError] = useState(null)
  const [model, setModel] = useState('')
  const [lang, setLang] = useState('te')
  const [text, setText] = useState(READ_SAMPLE.te)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState(null)

  useEffect(() => {
    api
      .models()
      .then((m) => {
        setModels(m)
        setModel(m.default)
      })
      .catch((e) => setModelError(e.message))
  }, [])

  async function ask() {
    setBusy(true)
    setError(null)
    try {
      const out = await api.translate({ lang, text, model: model || undefined })
      setResults((r) => [{ ...out, lang, input: text, at: Date.now() }, ...r].slice(0, 10))
    } catch (e) {
      setError(e.message)
    } finally {
      setBusy(false)
    }
  }

  const field = 'h-12 w-full rounded-2xl border-2 border-sand bg-cream px-3 text-base text-ink'
  return (
    <Card
      step={3}
      title="Can the free AI explain well in her language?"
      note="Try the same sentence with 2–3 models. Pick the one whose Telugu/Hindi/Kannada sounds most natural to you. Set it as GROQ_MODEL."
    >
      {modelError && (
        <p className="mb-4 rounded-2xl bg-kumkum/10 px-4 py-3 text-base text-kumkum">Could not load models: {modelError}</p>
      )}
      <div className="grid gap-3 sm:grid-cols-[2fr_1fr]">
        <label className="block">
          <span className="text-sm font-semibold text-ink/70">Model</span>
          <select className={field} value={model} onChange={(e) => setModel(e.target.value)} disabled={!models}>
            {!models && <option>{modelError ? 'Unavailable' : 'Loading…'}</option>}
            {models?.chat.map((id) => (
              <option key={id} value={id}>
                {id}
                {id === models.default ? ' (default)' : ''}
              </option>
            ))}
          </select>
        </label>
        <label className="block">
          <span className="text-sm font-semibold text-ink/70">Language</span>
          <select
            className={field}
            value={lang}
            onChange={(e) => {
              setLang(e.target.value)
              setText(READ_SAMPLE[e.target.value])
            }}
          >
            {['te', 'hi', 'kn'].map((c) => (
              <option key={c} value={c}>
                {NAMES[c]}
              </option>
            ))}
          </select>
        </label>
      </div>
      <label className="mt-3 block">
        <span className="text-sm font-semibold text-ink/70">Mom's sentence</span>
        <textarea
          lang={lang}
          rows={2}
          maxLength={300}
          value={text}
          onChange={(e) => setText(e.target.value)}
          className="w-full rounded-2xl border-2 border-sand bg-cream px-3 py-2 text-lg text-ink"
        />
      </label>
      <button
        type="button"
        onClick={ask}
        disabled={busy || !text.trim()}
        className="mt-3 h-12 rounded-full bg-teal px-6 text-lg font-semibold text-white active:scale-95 disabled:opacity-60"
      >
        {busy ? 'Asking…' : 'Ask AI'}
      </button>
      {error && <p className="mt-3 rounded-2xl bg-kumkum/10 px-4 py-3 text-base text-kumkum">{error}</p>}

      <div className="mt-5 grid gap-3">
        {results.map((r, i) => (
          <div key={r.at} className="rounded-2xl border-2 border-sand p-4">
            <p className="text-sm text-ink/55">
              {r.model} · {NAMES[r.lang]} · {r.ms} ms
            </p>
            <div className="mt-1 flex items-start justify-between gap-3">
              <p className="text-xl font-bold text-ink">{r.english}</p>
              <button
                type="button"
                onClick={() => speak(r.english, ENGLISH_SPEECH, { rate: 0.85 }).catch(() => {})}
                aria-label="Play English"
                className="grid size-10 shrink-0 place-items-center rounded-full bg-sand text-teal"
              >
                <SpeakerIcon className="size-5" />
              </button>
            </div>
            {r.explanation && (
              <p lang={r.lang} className="mt-2 text-lg leading-relaxed text-ink/80">
                {r.explanation}
              </p>
            )}
            {r.words?.length > 0 && (
              <div className="mt-3 flex flex-wrap gap-2">
                {r.words.map((w, j) => (
                  <span key={j} className="rounded-xl bg-cream px-3 py-1 text-base">
                    <b>{w.en}</b> <span lang={r.lang} className="text-ink/65">{w.meaning}</span>
                  </span>
                ))}
              </div>
            )}
            <div className="mt-3 flex items-center gap-2">
              <span className="text-sm text-ink/60">Natural {NAMES[r.lang]}?</span>
              <YesNo
                value={r.good}
                onChange={(good) => setResults((all) => all.map((x, k) => (k === i ? { ...x, good } : x)))}
              />
            </div>
          </div>
        ))}
      </div>
    </Card>
  )
}

function summaryText(c) {
  const yn = (v) => (v === 'yes' ? 'yes' : v === 'no' ? 'NO' : '?')
  const lines = [
    'Amma English — phone check',
    `Device: ${device()}`,
    `HTTPS: ${window.isSecureContext ? 'yes' : 'NO'} | Phone speech engine: ${hasBrowserSTT ? 'yes' : 'NO'} | Recording: ${
      canRecord ? 'yes' : 'NO'
    } | Voice output: ${canSpeak ? 'yes' : 'NO'}`,
    '',
    'Voices clear: ' + CODES.map((k) => `${NAMES[k]} ${yn(c.voice?.[k])}`).join(', '),
  ]
  for (const engine of ['browser', 'whisper']) {
    const rows = CODES.filter((k) => c.listen?.[engine]?.[k])
    if (!rows.length) continue
    lines.push('', `Listening (${engine === 'browser' ? 'phone engine' : 'Groq Whisper'}):`)
    for (const k of rows) {
      const r = c.listen[engine][k]
      lines.push(`  ${NAMES[k]}: ${r.error ? 'problem: ' + r.error : `"${r.heard}"`} — correct ${yn(r.ok)}${r.whisperSays ? ` — detected ${r.whisperSays}` : ''}`)
    }
  }
  if (c.ai?.length) {
    lines.push('', 'AI models:')
    for (const r of c.ai) lines.push(`  ${r.model} (${NAMES[r.lang]}, ${r.ms} ms): natural ${yn(r.good)}`)
  }
  return lines.join('\n')
}

export default function PhoneCheck() {
  const { t } = useLang()
  const voices = useVoices()
  const [check, setCheck] = useStored(STORE, { voice: {}, listen: {}, ai: [] })
  const [engine, setEngine] = useState(hasBrowserSTT ? 'browser' : 'whisper')
  const [autoDetect, setAutoDetect] = useState(false)
  const [copied, setCopied] = useState(false)

  const engineOk = engine === 'browser' ? hasBrowserSTT : canRecord
  const setVoice = (k, v) => setCheck((c) => ({ ...c, voice: { ...c.voice, [k]: v } }))
  const setListen = (k, v) =>
    setCheck((c) => ({ ...c, listen: { ...c.listen, [engine]: { ...(c.listen?.[engine] || {}), [k]: v } } }))
  const setAi = (fn) => setCheck((c) => ({ ...c, ai: fn(c.ai || []) }))

  async function share() {
    const text = summaryText(check)
    if (navigator.share) {
      try {
        await navigator.share({ text })
        return
      } catch {
        /* cancelled: fall back to copy */
      }
    }
    await navigator.clipboard?.writeText(text)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  const tab = (value, label) => (
    <button
      type="button"
      onClick={() => setEngine(value)}
      className={`min-h-11 flex-1 rounded-full px-3 py-2 text-base font-semibold leading-tight ${engine === value ? 'bg-teal text-white' : 'text-ink/70'}`}
    >
      {label}
    </button>
  )

  return (
    <Screen backTo="/" backLabel={t('back')} title="Phone check" wide>
      <p className="mb-5 text-lg text-ink/75">
        Open this page on mom's phone and go through the 3 steps with her. Then press <b>Share results</b> and send them to
        yourself.
      </p>

      <div className="grid grid-cols-1 gap-5">
        <section className="flex flex-wrap gap-2 rounded-3xl bg-white p-5 shadow-sm">
          <span className="mr-2 text-lg font-bold text-ink">{device()}</span>
          <Pill ok={window.isSecureContext}>HTTPS</Pill>
          <Pill ok={hasBrowserSTT}>Phone speech engine</Pill>
          <Pill ok={canRecord}>Recording</Pill>
          <Pill ok={canSpeak}>Voice output</Pill>
        </section>

        <Card step={1} title="Can her phone speak each language?" note="Press Play. Turn the volume up. Mark whether the voice is clear.">
          {CODES.map((k) => (
            <VoiceRow key={k} code={k} voices={voices} value={check.voice?.[k]} onChange={(v) => setVoice(k, v)} />
          ))}
          <p className="mt-3 text-sm text-ink/60">
            No sound for Telugu or Kannada? On Android: Settings → search “Text-to-speech” → Google engine → Install voice data →
            add the language.
          </p>
        </Card>

        <Card step={2} title="Can her phone understand her voice?" note="Let mom tap the mic and read each sentence aloud.">
          <div className="mb-4 flex rounded-full bg-sand p-1">
            {tab('browser', 'Phone engine')}
            {tab('whisper', 'Groq Whisper')}
          </div>
          {engine === 'whisper' && (
            <label className="mb-4 flex items-center gap-3 text-base text-ink/80">
              <input type="checkbox" className="size-5 accent-teal" checked={autoDetect} onChange={(e) => setAutoDetect(e.target.checked)} />
              Let Whisper detect the language by itself
            </label>
          )}
          {!engineOk ? (
            <p className="rounded-2xl bg-kumkum/10 px-4 py-3 text-base text-kumkum">
              This browser cannot use this engine. {engine === 'browser' ? 'Try Chrome, or use Groq Whisper.' : ''}
            </p>
          ) : (
            CODES.map((k) => (
              <ListenRow
                key={`${engine}-${k}-${autoDetect}`}
                code={k}
                engine={engine}
                autoDetect={autoDetect}
                saved={check.listen?.[engine]?.[k]}
                onSave={(v) => setListen(k, v)}
              />
            ))
          )}
        </Card>

        <AiCard results={check.ai || []} setResults={setAi} />

        <section className="rounded-3xl bg-ink p-5 text-cream shadow-sm sm:p-6">
          <h2 className="mb-3 text-xl font-bold">Results</h2>
          <pre className="mb-4 overflow-x-auto whitespace-pre-wrap rounded-2xl bg-black/25 p-4 text-sm leading-relaxed">{summaryText(check)}</pre>
          <div className="flex flex-wrap gap-3">
            <button type="button" onClick={share} className="h-12 rounded-full bg-marigold px-6 text-lg font-semibold text-ink active:scale-95">
              {copied ? 'Copied!' : 'Share results'}
            </button>
            <button
              type="button"
              onClick={() => setCheck({ voice: {}, listen: {}, ai: [] })}
              className="h-12 rounded-full bg-white/10 px-6 text-lg font-semibold text-cream active:scale-95"
            >
              Start over
            </button>
          </div>
        </section>
      </div>
    </Screen>
  )
}
