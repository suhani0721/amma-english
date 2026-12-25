import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import path from 'node:path'
import fs from 'node:fs'
import { pathToFileURL } from 'node:url'

// On Vercel, every file in /api becomes a small server function.
// On your laptop, Vite does not know about /api, so this plugin runs the
// same files during `npm run dev`. The Groq key stays on the server side.
function localApi() {
  return {
    name: 'local-api',
    configureServer(server) {
      server.middlewares.use(async (req, res, next) => {
        if (!req.url.startsWith('/api/')) return next()
        const url = new URL(req.url, 'http://localhost')
        const name = url.pathname.slice('/api/'.length).replace(/\/$/, '')
        const file = path.resolve('api', `${name}.js`)
        if (!/^[a-z-]+$/.test(name) || !fs.existsSync(file)) {
          res.statusCode = 404
          return res.end('Not found')
        }
        try {
          // ?t= makes Node reload the file after you edit it.
          const mod = await import(`${pathToFileURL(file).href}?t=${Date.now()}`)
          const handler = mod[req.method]
          if (!handler) {
            res.statusCode = 405
            return res.end('Method not allowed')
          }
          const chunks = []
          for await (const chunk of req) chunks.push(chunk)
          const headers = new Headers()
          for (const [k, v] of Object.entries(req.headers)) {
            if (typeof v === 'string') headers.set(k, v)
          }
          const hasBody = !['GET', 'HEAD'].includes(req.method)
          const request = new Request(url, {
            method: req.method,
            headers,
            body: hasBody ? Buffer.concat(chunks) : undefined,
          })
          const response = await handler(request)
          res.statusCode = response.status
          response.headers.forEach((v, k) => res.setHeader(k, v))
          res.end(Buffer.from(await response.arrayBuffer()))
        } catch (err) {
          console.error(err)
          res.statusCode = 500
          res.end('Server error')
        }
      })
    },
  }
}

export default defineConfig(({ mode }) => {
  // Load GROQ_* values from .env.local for the local API only.
  // They have no VITE_ prefix, so they are never sent to the browser.
  const env = loadEnv(mode, process.cwd(), 'GROQ_')
  for (const [k, v] of Object.entries(env)) process.env[k] = v

  return {
    plugins: [react(), tailwindcss(), localApi()],
  }
})
