export const SNIPPET_LENGTH = 160

const DIACRITICS_SOURCE = '[\\u064B-\\u065F\\u0670\\u0640]'
const DIACRITICS_OPTIONAL = `${DIACRITICS_SOURCE}*`
const DIACRITICS_RE = /[\u064B-\u065F\u0670\u0640]/g
const PURE_DIGITS_RE = /^\d+$/

const AR_INDIC_DIGITS = ['٠', '١', '٢', '٣', '٤', '٥', '٦', '٧', '٨', '٩'] as const
const PROCLITICS = new Set([0x0648, 0x0641, 0x0628, 0x0643, 0x0644]) // و ف ب ك ل

const utf16Decoder = new TextDecoder('utf-16le')

/**
 * Normalizes Arabic and Latin text for matching and pads it with single leading and
 * trailing spaces so word-boundary checks can inspect neighboring char codes directly.
 */
export function normalizeArabic(text: string): string {
  const n = text.length
  const buf = new Uint16Array(n)
  let out = 0
  for (let i = 0; i < n; i++) {
    let c = text.charCodeAt(i)
    if ((c >= 0x064b && c <= 0x065f) || c === 0x0670 || c === 0x0640) continue
    if (c === 0x0623 || c === 0x0625 || c === 0x0622 || c === 0x0671) c = 0x0627
    else if (c === 0x0649) c = 0x064a
    else if (c === 0x0629) c = 0x0647
    else if (c >= 0x0660 && c <= 0x0669) c = c - 0x0660 + 0x30
    else if (c >= 65 && c <= 90) c += 32
    else if (!((c >= 0x0621 && c <= 0x064a) || (c >= 97 && c <= 122) || (c >= 48 && c <= 57))) {
      c = 32
    }
    if (c === 32 && (out === 0 || buf[out - 1] === 32)) continue
    buf[out++] = c
  }
  if (out > 0 && buf[out - 1] === 32) out--
  return ` ${utf16Decoder.decode(buf.subarray(0, out))} `
}

/** Normalizes, splits on whitespace, filters empties, and deduplicates query words. */
export function normalizeQueryWords(words: readonly string[]): string[] {
  const seen = new Set<string>()
  const result: string[] = []
  for (const raw of words) {
    const parts = normalizeArabic(raw).trim().split(/\s+/)
    for (const part of parts) {
      if (part && !seen.has(part)) {
        seen.add(part)
        result.push(part)
      }
    }
  }
  return result
}

/** Matches a normalized word in space-padded normalized text. Pure digits require exact boundaries. */
export function hasWord(spacedText: string, word: string): boolean {
  if (!word) return false
  const isDigits = PURE_DIGITS_RE.test(word)
  let pos = spacedText.indexOf(word)
  while (pos !== -1) {
    const prev = spacedText.charCodeAt(pos - 1)
    if (isDigits) {
      if (prev === 32 && spacedText.charCodeAt(pos + word.length) === 32) return true
    } else {
      if (prev === 32) return true
      if (pos >= 3 && prev === 0x0644 && spacedText.charCodeAt(pos - 2) === 0x0627) {
        const p3 = spacedText.charCodeAt(pos - 3)
        if (p3 === 32) return true
        if (pos >= 4 && spacedText.charCodeAt(pos - 4) === 32 && PROCLITICS.has(p3)) return true
      }
      if (pos >= 2 && PROCLITICS.has(prev)) {
        const p2 = spacedText.charCodeAt(pos - 2)
        if (p2 === 32) return true
        if (pos >= 3 && prev === 0x0644 && p2 === 0x0644 && spacedText.charCodeAt(pos - 3) === 32) {
          return true
        }
      }
    }
    pos = spacedText.indexOf(word, pos + 1)
  }
  return false
}

function normalizePatternWord(word: string): string {
  return word
    .replace(DIACRITICS_RE, '')
    .replace(/[أإآٱ]/g, 'ا')
    .replace(/ى/g, 'ي')
    .replace(/ة/g, 'ه')
    .replace(/[٠-٩]/g, (d) => String(d.charCodeAt(0) - 0x0660))
}

function charClass(ch: string): string {
  if (ch === 'ا') return '[اأإآٱ]'
  if (ch === 'ي') return '[يى]'
  if (ch === 'ه') return '[هة]'
  const code = ch.charCodeAt(0)
  if (code >= 0x30 && code <= 0x39) return `[${ch}${AR_INDIC_DIGITS[code - 0x30]}]`
  return ch.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
}

/** Builds a diacritic- and spelling-tolerant regex source for one word, keeping trailing marks attached. */
export function wordPattern(word: string): string {
  const norm = normalizePatternWord(word)
  if (!norm) return ''
  const parts: string[] = []
  for (const ch of norm) parts.push(charClass(ch))
  return `${parts.join(DIACRITICS_OPTIONAL)}${DIACRITICS_OPTIONAL}`
}

/** Builds a single capture-group regex matching any query word (longest normalized form first). */
export function highlightPattern(words: readonly string[]): RegExp | null {
  const byNorm = new Map<string, string>()
  for (const raw of words) {
    const norm = normalizePatternWord(raw)
    if (!norm || byNorm.has(norm)) continue
    byNorm.set(norm, wordPattern(norm))
  }
  if (byNorm.size === 0) return null
  const patterns = [...byNorm.entries()]
    .sort(([a], [b]) => b.length - a.length)
    .map(([, pattern]) => pattern)
  return new RegExp(`(${patterns.join('|')})`, 'iu')
}

/** About `SNIPPET_LENGTH` characters from `start`, cut at word boundaries. */
export function clip(text: string, start = 0): string {
  const flat = text.replace(/\s+/g, ' ').trim()
  let from = start > 0 ? flat.indexOf(' ', start) + 1 : 0
  if (from <= 0 || from >= flat.length) from = start
  let to = flat.lastIndexOf(' ', from + SNIPPET_LENGTH)
  if (to <= from || flat.length <= from + SNIPPET_LENGTH) to = flat.length
  return `${from > 0 ? '… ' : ''}${flat.slice(from, to)}${to < flat.length ? ' …' : ''}`
}

/** Prefers the first candidate containing all query words, then any word, then the fallback text. */
export function extractSnippet(
  words: readonly string[],
  candidates: readonly (string | undefined)[],
  fallback?: string,
): string | undefined {
  const regexes: RegExp[] = []
  for (const word of words) {
    const pattern = wordPattern(word)
    if (pattern) regexes.push(new RegExp(pattern, 'iu'))
  }

  const flatCandidates = candidates
    .map((text) => text?.replace(/\s+/g, ' ').trim() ?? '')
    .filter(Boolean)

  if (regexes.length > 0) {
    let anyMatch: { text: string; index: number } | undefined
    for (const flat of flatCandidates) {
      let earliest = Infinity
      let matchedCount = 0
      for (const re of regexes) {
        const hit = re.exec(flat)
        if (hit) {
          matchedCount++
          if (hit.index < earliest) earliest = hit.index
        }
      }
      if (matchedCount === regexes.length) {
        return clip(flat, Math.max(0, earliest - 40))
      }
      if (!anyMatch && matchedCount > 0) {
        anyMatch = { text: flat, index: earliest }
      }
    }
    if (anyMatch) return clip(anyMatch.text, Math.max(0, anyMatch.index - 40))
  }

  const cleanFallback = fallback?.replace(/\s+/g, ' ').trim()
  if (cleanFallback) return clip(cleanFallback)
  return flatCandidates[0] ? clip(flatCandidates[0]) : undefined
}
