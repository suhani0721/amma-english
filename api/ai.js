// POST /api/ai  { task, lang, text, question?, model? }
// The browser only says WHICH task it wants. The prompt is built here on the
// server, so nobody can use our free Groq key for random things.

import { ApiError, LANGUAGE_NAMES, chatJSON, handleError, json, modelChain, tryNextModel } from './_lib/groq.js'

const MAX_TEXT = 300

// "This word does not exist in your language" — written by us, not the AI,
// because small AI models sometimes get this note wrong.
const NO_SUCH_WORD = {
  te: 'తెలుగులో ఈ మాట ఉండదు',
  hi: 'हिंदी में ऐसा शब्द नहीं होता',
  kn: 'ಕನ್ನಡದಲ್ಲಿ ಈ ಪದ ಇಲ್ಲ',
}
const ALWAYS_MISSING = new Set(['a', 'an', 'the'])
const bare = (w) => w.toLowerCase().replace(/[^a-z']/g, '')

// Speech-to-text answers come in lowercase. Mom sees and hears the corrected
// sentence, so make it look like a proper sentence.
const ALWAYS_UPPER = { i: 'I', "i'm": "I'm", "i'll": "I'll", "i've": "I've", "i'd": "I'd", tv: 'TV', ok: 'OK' }
export function tidySentence(text) {
  let out = text
    .trim()
    .replace(/\s+/g, ' ')
    .split(' ')
    .map((w) => {
      const m = w.match(/^([^A-Za-z']*)([A-Za-z']+)(.*)$/)
      if (!m) return w
      const fix = ALWAYS_UPPER[m[2].toLowerCase()]
      return fix ? m[1] + fix + m[3] : w
    })
    .join(' ')
  out = out.charAt(0).toUpperCase() + out.slice(1)
  if (!/[.?!]$/.test(out)) out += '.'
  return out
}

// Rules every task shares: who she is and how to talk to her.
const teacherRules = (L) => [
  `You are a kind English teacher for Indian mothers who speak ${L}.`,
  'They are complete beginners: they know some English words but cannot build correct sentences.',
  'Rules:',
  '- English must be short, simple, everyday and grammatically correct (beginner level). Common words only. No idioms.',
  '- Keep the meaning of what she said, and keep the same time (past, now, future). Use the words a native speaker would naturally say (for example "my son", not "my boy").',
  '- Mixing English words into her sentence is normal.',
  `- Write all ${L} text in ${L} script, in simple spoken ${L} that a mother uses at home. Write the names of languages in ${L} script too. Only the English words you are explaining stay in English letters.`,
  '- NEVER use grammar words like subject, verb, object, noun, tense, article, in any language (also not కర్త, క్రియ, कर्ता, क्रिया, ಕರ್ತೃ, ಕ್ರಿಯಾಪದ, ವಿಷಯ). Talk about the real words instead.',
  '- Reply with JSON only.',
]

const TASKS = {
  // Method 2: mom says a sentence in her language -> simple correct English.
  translate({ lang, text }) {
    const L = LANGUAGE_NAMES[lang]
    return {
      system: teacherRules(L).join('\n'),
      user: [
        `She said (in ${L}): "${text}"`,
        'Return JSON in exactly this shape:',
        '{',
        '  "english": "the sentence in simple, correct English",',
        `  "explanation": "one or two very short sentences in ${L}: which English word goes in a different place than in her sentence, naming the real words",`,
        `  "words": [{ "en": "each English word, in order", "meaning": "its meaning in ${L}. If ${L} has no word for it (like is, am, are), write exactly: ${NO_SUCH_WORD[lang]}" }]`,
        '}',
      ].join('\n'),
      check(out) {
        if (typeof out.english !== 'string' || !out.english.trim()) throw new ApiError('AI reply had no English sentence.', 502)
        return {
          english: out.english.trim(),
          explanation: typeof out.explanation === 'string' ? out.explanation.trim() : '',
          words: Array.isArray(out.words)
            ? out.words
                .filter((w) => w && typeof w.en === 'string')
                .map((w) => {
                  const meaning = String(w.meaning || '')
                  const missing = ALWAYS_MISSING.has(bare(w.en)) || /no such word|does not have|no word/i.test(meaning)
                  return { en: w.en, meaning: missing ? NO_SUCH_WORD[lang] : meaning }
                })
            : [],
        }
      },
    }
  },

  // Method 1: the app asked a question, mom answered in English -> fix only her mistakes.
  correct({ lang, text, question }) {
    const L = LANGUAGE_NAMES[lang]
    return {
      system: [
        ...teacherRules(L),
        '- You are checking her spoken English answer. Fix ONLY real mistakes. Keep her own words and her meaning. Do not make it longer or fancier.',
        '- Her answer came from speech-to-text, so ignore capital letters, commas and full stops.',
      ].join('\n'),
      user: [
        `The app asked her: "${question}"`,
        `She answered in English: "${text}"`,
        'Return JSON in exactly this shape:',
        '{',
        '  "corrected": "her answer with only the mistakes fixed. If it is already correct, copy it exactly. If it is only one or two words, make one short full sentence that answers the question with her words. If she did not answer in English, give the short English sentence she meant.",',
        `  "explanation": "one or two very short sentences in ${L}. If something changed: which word changed and why, naming the real words. If it was already correct: a short warm praise."`,
        '}',
      ].join('\n'),
      check(out) {
        if (typeof out.corrected !== 'string' || !out.corrected.trim()) throw new ApiError('AI reply had no corrected sentence.', 502)
        return {
          corrected: tidySentence(out.corrected),
          explanation: typeof out.explanation === 'string' ? out.explanation.trim() : '',
        }
      },
    }
  },
}

export async function POST(request) {
  try {
    let body
    try {
      body = await request.json()
    } catch {
      throw new ApiError('Send JSON.', 400)
    }
    const { task, lang, text, question, model } = body || {}
    if (!TASKS[task]) throw new ApiError('Unknown task.', 400)
    if (!['te', 'hi', 'kn'].includes(lang)) throw new ApiError('lang must be te, hi or kn.', 400)
    if (typeof text !== 'string' || !text.trim()) throw new ApiError('text is empty.', 400)
    if (text.length > MAX_TEXT) throw new ApiError(`text is too long (max ${MAX_TEXT} letters).`, 400)

    if (task === 'correct' && (typeof question !== 'string' || !question.trim() || question.length > 200)) {
      throw new ApiError('question is missing or too long.', 400)
    }

    const spec = TASKS[task]({ lang, text: text.trim(), question: question?.trim() })
    const started = Date.now()
    let lastError
    for (const chosen of modelChain(model)) {
      try {
        const out = await chatJSON({ model: chosen, system: spec.system, user: spec.user })
        return json({ ...spec.check(out), model: chosen, ms: Date.now() - started })
      } catch (err) {
        if (!tryNextModel(err)) throw err
        lastError = err // this model is busy or gone: try the next one
      }
    }
    throw lastError
  } catch (err) {
    return handleError(err)
  }
}
