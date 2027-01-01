// Relative imports so vite.config.ts and Node scripts can import this before tsconfigPaths runs.
import { extractSnippet, hasWord, normalizeArabic, normalizeQueryWords } from './arabic-search'
import type { TranscriptCue } from './podcast-transcript'

export type TranscriptDocument = {
  id: number
  cues: readonly TranscriptCue[]
}

export type SerializedTranscriptIndex = {
  v: 1
  docs: [id: number, cues: [seconds: number, text: string][]][]
}

export type IndexedTranscriptCue = {
  seconds: number
  text: string
  norm: string
}

export type IndexedTranscriptDoc = {
  id: number
  cues: readonly IndexedTranscriptCue[]
}

export type TranscriptSearchIndex = {
  docs: readonly IndexedTranscriptDoc[]
}

export type TranscriptCueHit = {
  seconds: number
  snippet: string
  exactPhrase: boolean
}

export type TranscriptDocumentHit = {
  id: number
  matchCount: number
  exactPhrase: boolean
  sameCue: boolean
  hits: TranscriptCueHit[]
}

export type TranscriptSearchResult = {
  words: string[]
  documents: TranscriptDocumentHit[]
  totalDocuments: number
  totalMatches: number
}

export const MAX_TRANSCRIPT_QUERY_LENGTH = 100
export const QUESTIONS_TRANSCRIPT_INDEX_URL = '/transcripts/questions-index.json'
export const SIRA_TRANSCRIPT_INDEX_URL = '/transcripts/sira-index.json'

const MAX_FALLBACK_HITS = 5

const indexCache = new Map<string, TranscriptSearchIndex>()
const pendingCache = new Map<string, Promise<TranscriptSearchIndex>>()

export function serializeTranscriptIndex(
  docs: readonly TranscriptDocument[],
): SerializedTranscriptIndex {
  return {
    v: 1,
    docs: docs.map((doc) => [doc.id, doc.cues.map((cue) => [cue.seconds, cue.text])]),
  }
}

export function deserializeTranscriptIndex(payload: unknown): TranscriptDocument[] {
  if (!payload || typeof payload !== 'object') {
    throw new Error('Invalid transcript search index: expected an object')
  }
  const record = payload as { v?: unknown; docs?: unknown }
  if (record.v !== 1 || !Array.isArray(record.docs)) {
    throw new Error('Invalid transcript search index: unsupported version or missing docs')
  }

  return record.docs.map((entry) => {
    if (!Array.isArray(entry) || entry.length !== 2 || typeof entry[0] !== 'number') {
      throw new Error('Invalid transcript search index: malformed document entry')
    }
    const [id, rawCues] = entry as [number, unknown]
    if (!Array.isArray(rawCues)) {
      throw new Error(`Invalid transcript search index: malformed cues for doc ${id}`)
    }
    const cues: TranscriptCue[] = rawCues.map((cue) => {
      if (
        !Array.isArray(cue) ||
        cue.length !== 2 ||
        typeof cue[0] !== 'number' ||
        typeof cue[1] !== 'string'
      ) {
        throw new Error(`Invalid transcript search index: malformed cue in doc ${id}`)
      }
      return { seconds: cue[0], text: cue[1] }
    })
    return { id, cues }
  })
}

export function createTranscriptSearchIndex(
  docs: readonly TranscriptDocument[],
): TranscriptSearchIndex {
  return {
    docs: docs.map((doc) => ({
      id: doc.id,
      cues: doc.cues.map((cue) => ({
        seconds: cue.seconds,
        text: cue.text,
        norm: normalizeArabic(cue.text),
      })),
    })),
  }
}

export function searchTranscripts(
  index: TranscriptSearchIndex,
  query: string,
): TranscriptSearchResult {
  const words = normalizeQueryWords(query.slice(0, MAX_TRANSCRIPT_QUERY_LENGTH).split(/\s+/))
  if (words.length === 0) {
    return { words: [], documents: [], totalDocuments: 0, totalMatches: 0 }
  }

  const phrase = words.length > 1 ? words.join(' ') : ''
  const documents: TranscriptDocumentHit[] = []

  for (const doc of index.docs) {
    const cues = doc.cues
    const hits: TranscriptCueHit[] = []
    const singleMatched = new Set<number>()

    for (let i = 0; i < cues.length; i++) {
      const cue = cues[i]
      if (!words.every((w) => hasWord(cue.norm, w))) continue
      singleMatched.add(i)
      hits.push({
        seconds: cue.seconds,
        snippet: extractSnippet(words, [cue.text], cue.text) ?? cue.text,
        exactPhrase: phrase !== '' && hasWord(cue.norm, phrase),
      })
    }

    if (phrase !== '') {
      for (let i = 0; i < cues.length - 1; i++) {
        if (singleMatched.has(i) || singleMatched.has(i + 1)) continue
        // Both normalized strings are space-padded, so slice(1) joins with a single space.
        const pairNorm = cues[i].norm + cues[i + 1].norm.slice(1)
        if (!hasWord(pairNorm, phrase)) continue
        const combinedText = `${cues[i].text} ${cues[i + 1].text}`
        hits.push({
          seconds: cues[i].seconds,
          snippet: extractSnippet(words, [combinedText], combinedText) ?? combinedText,
          exactPhrase: true,
        })
      }
    }

    if (hits.length > 0) {
      hits.sort((a, b) => Number(b.exactPhrase) - Number(a.exactPhrase) || a.seconds - b.seconds)
      documents.push({
        id: doc.id,
        matchCount: hits.length,
        exactPhrase: hits.some((h) => h.exactPhrase),
        sameCue: true,
        hits,
      })
      continue
    }

    if (words.length > 1) {
      const covered = new Set<number>()
      const candidates: { cue: IndexedTranscriptCue; matchedIndices: number[] }[] = []

      for (const cue of cues) {
        const matchedIndices: number[] = []
        for (let wIdx = 0; wIdx < words.length; wIdx++) {
          if (hasWord(cue.norm, words[wIdx])) {
            matchedIndices.push(wIdx)
            covered.add(wIdx)
          }
        }
        if (matchedIndices.length > 0) {
          candidates.push({ cue, matchedIndices })
        }
      }

      if (covered.size === words.length) {
        const ranked = [...candidates].sort(
          (a, b) =>
            b.matchedIndices.length - a.matchedIndices.length || a.cue.seconds - b.cue.seconds,
        )
        const picked = new Set<IndexedTranscriptCue>()
        const uncovered = new Set(words.map((_, i) => i))

        for (const candidate of ranked) {
          if (picked.size >= MAX_FALLBACK_HITS || uncovered.size === 0) break
          if (candidate.matchedIndices.some((wIdx) => uncovered.has(wIdx))) {
            picked.add(candidate.cue)
            for (const wIdx of candidate.matchedIndices) uncovered.delete(wIdx)
          }
        }

        for (const candidate of ranked) {
          if (picked.size >= MAX_FALLBACK_HITS) break
          picked.add(candidate.cue)
        }

        const fallbackHits: TranscriptCueHit[] = [...picked]
          .sort((a, b) => a.seconds - b.seconds)
          .map((cue) => ({
            seconds: cue.seconds,
            snippet: extractSnippet(words, [cue.text], cue.text) ?? cue.text,
            exactPhrase: false,
          }))

        documents.push({
          id: doc.id,
          matchCount: candidates.length,
          exactPhrase: false,
          sameCue: false,
          hits: fallbackHits,
        })
      }
    }
  }

  documents.sort(
    (a, b) =>
      Number(b.exactPhrase) - Number(a.exactPhrase) ||
      Number(b.sameCue) - Number(a.sameCue) ||
      b.matchCount - a.matchCount ||
      a.id - b.id,
  )

  return {
    words,
    documents,
    totalDocuments: documents.length,
    totalMatches: documents.reduce((sum, doc) => sum + doc.matchCount, 0),
  }
}

export function getCachedTranscriptIndex(url: string): TranscriptSearchIndex | undefined {
  return indexCache.get(url)
}

export function loadTranscriptSearchIndex(url: string): Promise<TranscriptSearchIndex> {
  const cached = indexCache.get(url)
  if (cached) return Promise.resolve(cached)

  const pending = pendingCache.get(url)
  if (pending) return pending

  const promise = fetch(url)
    .then(async (res) => {
      if (!res.ok) throw new Error(`Failed to load transcript index (${res.status})`)
      const docs = deserializeTranscriptIndex(await res.json())
      const index = createTranscriptSearchIndex(docs)
      indexCache.set(url, index)
      return index
    })
    .finally(() => {
      pendingCache.delete(url)
    })

  pendingCache.set(url, promise)
  return promise
}

export function clearTranscriptIndexCache(): void {
  indexCache.clear()
  pendingCache.clear()
}
