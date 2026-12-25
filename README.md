# Amma English

A web app that helps moms who speak Telugu, Hindi or Kannada learn to speak correct English.
Everything is free: the phone's own voice tools, Groq's free AI, and Vercel's free hosting.

## What is built so far

| Phase | What | Where |
|---|---|---|
| 0 | **Phone check**: tests whether mom's phone can speak and hear each language, and which Groq model explains best | `#/check` |
| 1 | Language choice screen, home screen in her language, mic button, speaker button, Groq server functions, installable app | everything else |
| 2 | **Method 2 "How do I say this?"** + the **repeat loop** (shared by all methods) | `#/method/2` |
| 3 | **Method 1 "Answer in English"**: question in her language, AI fixes only her mistakes, then the repeat loop | `#/method/1` |

Method 3 still shows "త్వరలో" (coming soon). It comes in Phase 4.

### How Method 1 works (`src/screens/Method1.jsx`)

1. Pick a level: 1 Introduction (is/am/are) · 2 Every day · 3 Yesterday · 4 Tomorrow · 5 Now (-ing).
2. The app asks a question out loud in her language. 💡 shows how to start ("Yesterday I went to …").
3. She answers in English. AI fixes **only** her mistakes and says why in her language.
4. Wrong words are struck out in red, new words are green. She repeats the correct sentence (repeat loop).
   If her answer was already right, she gets praise straight away.

The questions are written by hand in `src/lib/questions.js` (no AI, always correct, free).
Add a question by copying one line there.

### How the repeat loop works (`src/components/RepeatPractice.jsx`)

| Miss | What the app does |
|---|---|
| 1 | "Almost! Listen again", plays the sentence again |
| 2 | "I'll say it slowly", plays it slowly |
| 3 | Breaks it into small pieces (`chunkSentence`), she repeats each piece, then the whole sentence |
| 5 | "Good try! We'll do this tomorrow", saved to the review list |

Her words are checked in the browser (`src/lib/compare.js`), with no AI. The match is exact,
so "go"/"went" and a missing "the" are caught. "I'm" = "I am" and "2" = "two" are accepted.
AI answers are cached on the phone, so the same sentence never uses the free limit twice.

## Folder map

```
api/                 Server functions (Vercel runs these). The Groq key lives only here.
  _lib/groq.js       Talks to Groq: chat (JSON answers) and Whisper (speech-to-text)
  ai.js              POST /api/ai          — fixed tasks only: "translate" (Method 2), "correct" (Method 1)
  transcribe.js      POST /api/transcribe  — backup speech-to-text
  models.js          GET  /api/models      — which Groq models your key can use
src/
  lib/i18n.js        All app text in Telugu, Hindi, Kannada  ← fix wording here
  lib/useSpeechInput.js  Voice → text (phone engine, or Groq Whisper as backup)
  lib/speech.js      Text → voice (phone's built-in voices)
  lib/detectLanguage.js  Finds Telugu / Kannada / Hindi / English from the letters
  lib/compare.js     Checks her spoken English word by word; splits sentences into pieces
  lib/progress.js    Saves learned sentences, review list and AI cache on the phone
  lib/questions.js   Method 1 questions by level, in all 3 languages  ← add questions here
  components/        MicButton, SpeakButton, WordChips, RepeatPractice, Screen, Icons
  screens/           LanguagePicker, Home, PhoneCheck, Method1, Method2
public/              App icon, manifest and service worker (for "Add to Home screen")
```

## Run it on your laptop

1. Get a free Groq key: https://console.groq.com/keys
2. Copy the example settings file and paste your key into it:
   ```bash
   cp .env.local.example .env.local
   ```
3. Start:
   ```bash
   npm install
   npm run dev
   ```
4. Open http://localhost:5173

`.env.local` is in `.gitignore`, so your key is never committed.

## Put it online (free) so mom can open it on her phone

The phone needs an **https** link for the microphone to work, so the Phone check
must run on the live site, not on your laptop's Wi-Fi address.

1. Log in to Vercel (one time, opens your browser):
   ```bash
   npx vercel login
   ```
2. Deploy:
   ```bash
   npx vercel --prod
   ```
   Press Enter to accept the defaults. Vercel detects Vite by itself.
3. Add your key on Vercel: open the project → **Environment Variables** (left sidebar) →
   `GROQ_API_KEY` = your key, tick Production, Save. Then deploy again (step 2).
4. Open the link on mom's phone in **Chrome**.

## Phase 0: the phone check

Open `https://<your-site>/#/check` on mom's phone (or tap "phone check" at the bottom of the home screen).

1. **Voices**: press Play for each language and mark whether it is clear.
   No Telugu or Kannada sound? Android Settings → "Text-to-speech" → Google → install the language.
2. **Listening**: mom taps the mic and reads each sentence. Try "Phone engine" first,
   then "Groq Whisper". Mark whether what it heard is correct.
3. **AI**: run the sample sentence with 2–3 models. Pick the one whose Telugu sounds
   most natural, and set it as `GROQ_MODEL` in `.env.local` and on Vercel.

Then press **Share results** and send them to yourself. Those results decide how we build Phases 2–4.
