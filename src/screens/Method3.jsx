// Method 3: "Put the words in order"
//   1. She says a sentence in her language (shared SaySentence step).
//   2. The English comes back as shuffled word blocks; she taps them into order.
//      Try 1 wrong: the reason, in her language. Try 2 wrong: the reason + the answer.
//   3. Once the order is right, she says the sentence aloud (RepeatPractice).

import { useEffect, useRef, useState } from 'react'
import { useLang } from '../lib/LangContext.jsx'
import { go } from '../lib/router.js'
import { stopSpeaking } from '../lib/speech.js'
import { saveForReview, saveLearned } from '../lib/progress.js'
import Screen from '../components/Screen.jsx'
import SaySentence from '../components/SaySentence.jsx'
import WordOrder from '../components/WordOrder.jsx'
import RepeatPractice from '../components/RepeatPractice.jsx'

export default function Method3() {
  const { t, lang } = useLang()
  const [said, setSaid] = useState('')
  const [lesson, setLesson] = useState(null)
  const [order, setOrder] = useState(null) // { tries, sawAnswer } once the order is right
  const [finished, setFinished] = useState(null)
  const [round, setRound] = useState(0)
  const sayRef = useRef(null)

  useEffect(() => () => stopSpeaking(), [])
  // Bring "now say it" into view on small phones.
  useEffect(() => {
    if (order) sayRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }, [order])

  function finish(result) {
    setFinished(result)
    const item = { lang, native: said, english: lesson.english, method: 3, tries: order.tries }
    // Learned only if she found the order herself AND said it right.
    if (result.passed && !order.sawAnswer) saveLearned(item)
    else saveForReview(item)
  }

  function another() {
    stopSpeaking()
    setSaid('')
    setLesson(null)
    setOrder(null)
    setFinished(null)
    setRound((r) => r + 1)
  }

  return (
    <Screen backTo="/" backLabel={t('back')}>
      <h1 className="mb-5 text-2xl font-bold leading-snug text-ink">{t('m3Title')}</h1>

      {!lesson && (
        <SaySentence
          key={round}
          ask={t('m3Ask')}
          example={t('m2Example')}
          onLesson={(text, l) => {
            setSaid(text)
            setLesson(l)
          }}
        />
      )}

      {lesson && (
        <div className="grid grid-cols-1 gap-4">
          <WordOrder
            key={round}
            native={said}
            english={lesson.english}
            words={lesson.words}
            explanation={lesson.explanation}
            onDone={setOrder}
          />

          {order && (
            <div ref={sayRef} className="grid scroll-mt-4 grid-cols-1 gap-3">
              <p className="text-2xl font-bold text-ink">🎤 {t('nowSay')}</p>
              <RepeatPractice key={round} sentence={lesson.english} onFinish={finish} />
            </div>
          )}

          {finished && (
            <div className="grid gap-3 sm:grid-cols-2">
              <button type="button" onClick={another} className="h-16 rounded-2xl bg-teal text-xl font-bold text-white active:scale-95">
                {t('another')}
              </button>
              <button type="button" onClick={() => go('/')} className="h-16 rounded-2xl bg-white text-xl font-semibold text-ink shadow-sm active:scale-95">
                {t('home')}
              </button>
            </div>
          )}
        </div>
      )}
    </Screen>
  )
}
