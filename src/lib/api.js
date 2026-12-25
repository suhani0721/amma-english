// Small helpers to call our own server functions in /api.

async function call(path, init) {
  let res
  try {
    res = await fetch(path, init)
  } catch {
    throw Object.assign(new Error('No internet connection.'), { kind: 'network' })
  }
  const body = await res.json().catch(() => ({}))
  if (!res.ok) throw Object.assign(new Error(body.error || `Server error ${res.status}`), { kind: 'server', status: res.status })
  return body
}

const post = (path, data) =>
  call(path, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(data) })

export const api = {
  models: () => call('/api/models'),
  translate: ({ lang, text, model }) => post('/api/ai', { task: 'translate', lang, text, model }),
  correct: ({ lang, text, question }) => post('/api/ai', { task: 'correct', lang, text, question }),
  transcribe: ({ audio, mime, lang, model }) => post('/api/transcribe', { audio, mime, lang, model }),
}

export function blobToBase64(blob) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(String(reader.result).split(',')[1] || '')
    reader.onerror = () => reject(reader.error)
    reader.readAsDataURL(blob)
  })
}
