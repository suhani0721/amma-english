// POST /api/transcribe  { audio: base64, mime, lang?, model? }
// Backup speech-to-text using Groq Whisper.
// Leave out "lang" and Whisper guesses the language by itself.

import { ApiError, handleError, json, transcribe } from './_lib/groq.js'

// Vercel accepts up to 4.5 MB per request. Base64 makes audio ~33% bigger.
const MAX_BASE64 = 4_000_000

export async function POST(request) {
  try {
    let body
    try {
      body = await request.json()
    } catch {
      throw new ApiError('Send JSON.', 400)
    }
    const { audio, mime, lang, model } = body || {}
    if (typeof audio !== 'string' || !audio) throw new ApiError('audio is missing.', 400)
    if (audio.length > MAX_BASE64) throw new ApiError('Recording is too long. Keep it under 30 seconds.', 413)
    if (typeof mime !== 'string' || !mime.startsWith('audio/')) throw new ApiError('mime must be an audio type.', 400)
    if (lang && !['te', 'hi', 'kn', 'en'].includes(lang)) throw new ApiError('lang must be te, hi, kn or en.', 400)
    const whisperModel = ['whisper-large-v3', 'whisper-large-v3-turbo'].includes(model) ? model : 'whisper-large-v3'

    const started = Date.now()
    const result = await transcribe({
      audio: Buffer.from(audio, 'base64'),
      mime,
      language: lang || undefined,
      model: whisperModel,
    })
    return json({ ...result, model: whisperModel, ms: Date.now() - started })
  } catch (err) {
    return handleError(err)
  }
}
