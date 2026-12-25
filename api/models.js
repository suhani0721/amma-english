// GET /api/models -> which Groq models your key can use right now.
// Groq adds and removes models over time, so the Phone Check page asks here
// instead of using a fixed list.

import { DEFAULT_MODEL, PREFERRED_MODELS, handleError, json, listModels } from './_lib/groq.js'

// Not chat models, or (allam) a model that gave wrong Telugu in our test.
const NOT_CHAT = /whisper|tts|guard|orpheus|playai|distil|compound|allam/i

export async function GET() {
  try {
    const ids = await listModels()
    const chat = ids.filter((id) => !NOT_CHAT.test(id)).sort()
    const whisper = ids.filter((id) => /whisper/i.test(id)).sort()
    const preferred = process.env.GROQ_MODEL || DEFAULT_MODEL
    const fallback = PREFERRED_MODELS.find((id) => chat.includes(id)) || chat[0] || preferred
    return json({
      chat,
      whisper,
      default: chat.includes(preferred) ? preferred : fallback,
      defaultAvailable: chat.includes(preferred),
    })
  } catch (err) {
    return handleError(err)
  }
}
