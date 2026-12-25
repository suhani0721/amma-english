// Word blocks for Method 3: cut an English sentence into blocks, shuffle them,
// and check the order she tapped. No AI here.

import { chunkSentence } from './compare.js'

const KEEP_CAPS = new Set(['i', "i'm", "i'll", "i've", "i'd"])
// Long sentences: these small words stick to the next word ("the market"),
// so she never gets more than about 8 blocks.
const JOIN_NEXT = new Set(['a', 'an', 'the', 'my', 'your', 'his', 'her', 'our', 'their', 'this', 'that', 'these', 'those'])
const MAX_SINGLE = 8
const MAX_BLOCKS = 10
// Time words can go at the start OR the end: both orders are correct English.
const TIME_WORDS = new Set(['yesterday', 'today', 'tomorrow', 'now', 'tonight'])

const clean = (w) => w.replace(/^[^\p{L}\p{N}']+|[^\p{L}\p{N}']+$/gu, '')
const low = (b) => b.text.toLowerCase()

export function makeBlocks(sentence) {
  const text = (sentence || '').trim()
  const words = text.split(/\s+/).map(clean).filter(Boolean)
  // The capital letter would give away the first word. Keep "I" and "TV"-style words.
  if (words.length && !KEEP_CAPS.has(words[0].toLowerCase()) && /^[A-Z][a-z']*$/.test(words[0])) {
    words[0] = words[0].toLowerCase()
  }

  let parts = words
  if (parts.length > MAX_SINGLE) {
    parts = []
    for (let i = 0; i < words.length; i++) {
      if (JOIN_NEXT.has(words[i].toLowerCase()) && i + 1 < words.length) {
        parts.push(`${words[i]} ${words[i + 1]}`)
        i++
      } else parts.push(words[i])
    }
  }
  if (parts.length > MAX_BLOCKS) parts = chunkSentence(words.join(' ')).map((p) => p.split(/\s+/).map(clean).join(' '))

  return {
    blocks: parts.map((t, id) => ({ id, text: t })),
    end: (text.match(/[.?!]$/) || ['.'])[0],
  }
}

// Shuffle, but never hand her the answer already in order.
export function shuffle(blocks) {
  const key = (arr) => arr.map(low).join(' ')
  const right = key(blocks)
  let a = [...blocks]
  for (let n = 0; n < 12; n++) {
    a = [...blocks]
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1))
      ;[a[i], a[j]] = [a[j], a[i]]
    }
    if (key(a) !== right) return a
  }
  return a
}

// Is each tapped block in the right place? (true / false per block)
export function markOrder(placed, blocks) {
  const same = (x, y) => x.length === y.length && x.every((b, i) => low(b) === low(y[i]))
  if (same(placed, blocks)) return placed.map(() => true)
  // "yesterday I went to the market" is as right as "I went to the market yesterday".
  const first = blocks[0]
  const last = blocks[blocks.length - 1]
  if (blocks.length > 2 && TIME_WORDS.has(low(last)) && same(placed, [last, ...blocks.slice(0, -1)])) return placed.map(() => true)
  if (blocks.length > 2 && TIME_WORDS.has(low(first)) && same(placed, [...blocks.slice(1), first])) return placed.map(() => true)
  return placed.map((b, i) => !!blocks[i] && low(b) === low(blocks[i]))
}

// Show the first block with a capital letter, like a real sentence.
export const showBlock = (text, index) => (index === 0 ? text.charAt(0).toUpperCase() + text.slice(1) : text)
