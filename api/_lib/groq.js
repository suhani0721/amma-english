// Shared helpers for the server functions.
// Files in a folder starting with "_" are NOT turned into API routes by Vercel.

const GROQ_URL = 'https://api.groq.com/openai/v1'

export const LANGUAGE_NAMES = {
  te: 'Telugu',
  hi: 'Hindi',
  kn: 'Kannada',
  en: 'English',
}

export const DEFAULT_MODEL = 'qwen/qwen3.8-27b'

// When GROQ_MODEL is not set or not available, pick the first of these that exists.
// (Groq removes models over time: llama-3.3-70b-versatile was gone by Dec 2026.)
export const PREFERRED_MODELS = ['qwen/qwen3.8-27b', 'openai/gpt-oss-120b', 'openai/gpt-oss-20b']

export function json(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { 'content-type': 'application/json; charset=utf-8' },
  })
}

export class ApiError extends Error {
  constructor(message, status = 500) {
    super(message)
    this.status = status
  }
}

export function getKey() {
  const key = process.env.GROQ_API_KEY
  if (!key || key === 'paste_your_key_here') {
    throw new ApiError(
      'GROQ_API_KEY is missing. Put it in .env.local (on your laptop) or in Vercel → Settings → Environment Variables.',
      500,
    )
  }
  return key
}

// Which models to try, in order.
// - If the page asked for one model (Phone check compares models), use only that one.
// - Otherwise start with GROQ_MODEL, then the preferred list. Each model has its
//   own free limit (about 100 answers a day), so when one runs out we move on.
export function modelChain(requested) {
  if (requested && /^[A-Za-z0-9._\/-]{3,80}$/.test(requested)) return [requested]
  return [...new Set([process.env.GROQ_MODEL, DEFAULT_MODEL, ...PREFERRED_MODELS].filter(Boolean))]
}

// Errors where trying another model can help.
export const tryNextModel = (err) => [404, 429, 498, 503].includes(err?.groqStatus)

// Groq's messages include the account ID and upgrade adverts: keep them on the server.
function cleanMessage(status, detail) {
  if (status === 429) {
    const wait = detail.match(/try again in ([0-9.hms]+)/i)?.[1]
    return `The free AI limit is used up for now.${wait ? ` Try again in ${wait.replace(/\.\d+s$/, 's')}.` : ''}`
  }
  return `Groq error ${status}: ${detail}`
    .replace(/ in organization `[^`]*`/g, '')
    .replace(/ service tier `[^`]*`/g, '')
    .replace(/ Need more tokens\?.*$/s, '')
    .slice(0, 300)
}

async function groqFetch(pathname, init) {
  const res = await fetch(`${GROQ_URL}${pathname}`, {
    ...init,
    headers: { Authorization: `Bearer ${getKey()}`, ...(init?.headers || {}) },
  })
  if (!res.ok) {
    let detail = ''
    try {
      const body = await res.json()
      detail = body?.error?.message || JSON.stringify(body)
    } catch {
      detail = await res.text().catch(() => '')
    }
    const err = new ApiError(cleanMessage(res.status, detail), res.status === 429 ? 429 : 502)
    err.groqStatus = res.status
    throw err
  }
  return res
}

export async function listModels() {
  const res = await groqFetch('/models')
  const body = await res.json()
  return (body.data || []).map((m) => m.id)
}

// Ask a Groq chat model and get back a JSON object.
// Some models reject extra options (JSON mode, reasoning settings), so if the
// first try fails with a 400 we try again with a plain request.
export async function chatJSON({ model, system, user, maxTokens = 1024 }) {
  const messages = [
    { role: 'system', content: system },
    { role: 'user', content: user },
  ]
  const full = {
    model,
    messages,
    temperature: 0.3,
    max_completion_tokens: maxTokens,
    response_format: { type: 'json_object' },
  }
  if (model.startsWith('openai/gpt-oss')) full.reasoning_effort = 'low'

  let res
  try {
    res = await groqFetch('/chat/completions', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(full),
    })
  } catch (err) {
    if (err.groqStatus !== 400) throw err
    res = await groqFetch('/chat/completions', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ model, messages, temperature: 0.3, max_completion_tokens: maxTokens }),
    })
  }
  const body = await res.json()
  const text = body?.choices?.[0]?.message?.content || ''
  return parseJSON(text)
}

export function parseJSON(text) {
  const cleaned = text.replace(/<think>[\s\S]*?<\/think>/g, '').trim()
  try {
    return JSON.parse(cleaned)
  } catch {
    const start = cleaned.indexOf('{')
    const end = cleaned.lastIndexOf('}')
    if (start !== -1 && end > start) {
      try {
        return JSON.parse(cleaned.slice(start, end + 1))
      } catch {
        /* fall through */
      }
    }
    throw new ApiError('The AI did not return valid JSON. Please try again.', 502)
  }
}

// Speech-to-text with Whisper (backup when the phone's own speech engine
// does not work, for example on some iPhones).
export async function transcribe({ audio, mime, language, model = 'whisper-large-v3' }) {
  const ext = mime.includes('mp4') ? 'mp4' : mime.includes('ogg') ? 'ogg' : mime.includes('wav') ? 'wav' : 'webm'
  const form = new FormData()
  form.append('file', new Blob([audio], { type: mime }), `speech.${ext}`)
  form.append('model', model)
  form.append('response_format', 'verbose_json')
  form.append('temperature', '0')
  if (language) form.append('language', language)
  const res = await groqFetch('/audio/transcriptions', { method: 'POST', body: form })
  const body = await res.json()
  return { text: (body.text || '').trim(), language: body.language || language || null }
}

export function handleError(err) {
  const status = err instanceof ApiError ? err.status : 500
  const message = err instanceof ApiError ? err.message : 'Something went wrong on the server.'
  if (!(err instanceof ApiError)) console.error(err)
  return json({ error: message }, status)
}
