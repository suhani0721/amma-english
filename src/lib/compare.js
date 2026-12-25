// Checks what mom said against the correct English sentence, word by word.
// Runs in the browser: free, instant, no AI needed.
//
// We match words EXACTLY (no "close enough"): "want" vs "went" or
// "walk" vs "walks" are exactly the grammar mistakes we want to catch.

const CONTRACTIONS = {
  "i'm": 'i am',
  "you're": 'you are',
  "we're": 'we are',
  "they're": 'they are',
  "he's": 'he is',
  "she's": 'she is',
  "it's": 'it is',
  "that's": 'that is',
  "what's": 'what is',
  "where's": 'where is',
  "there's": 'there is',
  "let's": 'let us',
  "i've": 'i have',
  "i'll": 'i will',
  "you'll": 'you will',
  "we'll": 'we will',
  "don't": 'do not',
  "doesn't": 'does not',
  "didn't": 'did not',
  "isn't": 'is not',
  "aren't": 'are not',
  "wasn't": 'was not',
  "can't": 'can not',
  cannot: 'can not',
  "won't": 'will not',
}

const NUMBERS = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve']

// Same word, different spelling.
const SAME = { okay: 'ok', colour: 'color', favourite: 'favorite', centre: 'center', mum: 'mom', mummy: 'mom' }

// Sounds the speech engine may write down that are not real words.
const FILLERS = new Set(['um', 'uh', 'hmm', 'ah', 'er'])

// One display word ("I'm") can become several check words ("i", "am").
function tokens(text) {
  const shown = (text || '').split(/\s+/).filter(Boolean)
  const list = []
  shown.forEach((piece, di) => {
    const clean = piece
      .toLowerCase()
      .replace(/[’‘`]/g, "'")
      .replace(/[^a-z0-9']+/g, ' ')
      .trim()
    for (let w of clean.split(/\s+/)) {
      w = w.replace(/^'+|'+$/g, '')
      if (!w) continue
      const expanded = CONTRACTIONS[w] || (/^\d+$/.test(w) && NUMBERS[Number(w)]) || SAME[w] || w
      for (const part of expanded.split(' ')) list.push({ word: part, di, i: list.length })
    }
  })
  return { shown, list }
}

// Longest common subsequence: the biggest set of words she said in the right order.
function align(a, b) {
  const dp = Array.from({ length: a.length + 1 }, () => new Array(b.length + 1).fill(0))
  for (let i = a.length - 1; i >= 0; i--) {
    for (let j = b.length - 1; j >= 0; j--) {
      dp[i][j] = a[i].word === b[j].word ? dp[i + 1][j + 1] + 1 : Math.max(dp[i + 1][j], dp[i][j + 1])
    }
  }
  const matchedA = new Set()
  const matchedB = new Set()
  let i = 0
  let j = 0
  while (i < a.length && j < b.length) {
    if (a[i].word === b[j].word) {
      matchedA.add(i++)
      matchedB.add(j++)
    } else if (dp[i + 1][j] >= dp[i][j + 1]) i++
    else j++
  }
  return { matchedA, matchedB }
}

// compareSentence("I went to the market.", "I go to market")
// -> target words with ok true/false, what she said with ok true/false, pass
export function compareSentence(target, spoken) {
  const T = tokens(target)
  const S = tokens(spoken)
  const { matchedA, matchedB } = align(T.list, S.list)
  const mark = (side, matched) =>
    side.shown.map((text, di) => ({
      text,
      ok: side.list.filter((t) => t.di === di).every((t) => matched.has(t.i)),
    }))
  const missing = T.list.filter((t) => !matchedA.has(t.i)).map((t) => t.word)
  const extras = S.list.filter((t) => !matchedB.has(t.i)).map((t) => t.word)
  return {
    target: mark(T, matchedA),
    spoken: mark(S, matchedB),
    missing,
    extras,
    pass: S.list.length > 0 && missing.length === 0 && extras.every((w) => FILLERS.has(w)),
    score: T.list.length ? (T.list.length - missing.length) / T.list.length : 0,
  }
}

// Split a long sentence into small pieces she can repeat one at a time.
// "I will go to see my mother tomorrow." -> ["I will go", "to see my mother", "tomorrow."]
const BREAK_BEFORE = new Set([
  'to', 'at', 'in', 'on', 'for', 'with', 'from', 'and', 'but', 'because', 'yesterday', 'today', 'tomorrow',
  'every', 'after', 'before', 'when', 'if', 'so',
])
// Never end a piece on these: they belong with the next word ("my | mother" is bad).
const KEEP_WITH_NEXT = new Set([
  'a', 'an', 'the', 'my', 'your', 'his', 'her', 'our', 'their', 'this', 'that', 'to', 'of', 'very', 'is', 'am', 'are',
  'was', 'were', 'will', 'can', 'do', 'does', 'did', 'not',
])
// Never start a piece with these ("a cup | of tea" is bad).
const NEVER_START = new Set(['of'])
const bare = (w) => w.toLowerCase().replace(/[^a-z']/g, '')

export function chunkSentence(sentence) {
  const words = (sentence || '').split(/\s+/).filter(Boolean)
  if (words.length <= 5) return [words.join(' ')]
  const chunks = []
  let cur = []
  for (const w of words) {
    const b = bare(w)
    const last = cur.length ? bare(cur[cur.length - 1]) : ''
    const canBreak = cur.length > 0 && !KEEP_WITH_NEXT.has(last) && !NEVER_START.has(b)
    // "to" starts a new piece only after 3+ words, so "I want to go" stays together.
    const breakWord = BREAK_BEFORE.has(b) && (b !== 'to' || cur.length >= 3)
    if ((canBreak && (breakWord || cur.length >= 3)) || cur.length >= 6) {
      chunks.push(cur)
      cur = []
    }
    cur.push(w)
  }
  if (cur.length) chunks.push(cur)
  // Join a one-word piece to its neighbour when the result stays short.
  for (let i = 0; i < chunks.length && chunks.length > 1; i++) {
    if (chunks[i].length !== 1) continue
    const prev = chunks[i - 1]
    const next = chunks[i + 1]
    if (prev && prev.length + 1 <= 4 && (!next || prev.length <= next.length)) {
      prev.push(...chunks[i])
      chunks.splice(i--, 1)
    } else if (next && next.length + 1 <= 4) {
      next.unshift(...chunks[i])
      chunks.splice(i--, 1)
    }
  }
  return chunks.map((c) => c.join(' '))
}
