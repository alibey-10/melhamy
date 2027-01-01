import { afterEach, describe, expect, test, vi } from 'vite-plus/test'

import {
  clearTranscriptIndexCache,
  createTranscriptSearchIndex,
  deserializeTranscriptIndex,
  getCachedTranscriptIndex,
  loadTranscriptSearchIndex,
  searchTranscripts,
  serializeTranscriptIndex,
} from '@/lib/transcript-search'
import {
  buildTranscriptDocuments,
  getQuestionsTranscriptItems,
  getSiraTranscriptItems,
} from '../../scripts/transcript-search-index'

afterEach(() => {
  clearTranscriptIndexCache()
  vi.restoreAllMocks()
})

describe('transcript search engine', () => {
  test('round-trips serialized index and rejects invalid payloads', () => {
    const docs = [
      {
        id: 1,
        cues: [
          { seconds: 10, text: 'مقدمة في التاريخ' },
          { seconds: 35, text: 'الأندلس والحضارة' },
        ],
      },
      { id: 2, cues: [{ seconds: 0, text: 'السيرة النبوية' }] },
    ]

    const serialized = serializeTranscriptIndex(docs)
    expect(serialized).toEqual({
      v: 1,
      docs: [
        [
          1,
          [
            [10, 'مقدمة في التاريخ'],
            [35, 'الأندلس والحضارة'],
          ],
        ],
        [2, [[0, 'السيرة النبوية']]],
      ],
    })
    expect(deserializeTranscriptIndex(serialized)).toEqual(docs)

    expect(() => deserializeTranscriptIndex(null)).toThrow()
    expect(() => deserializeTranscriptIndex({ v: 2, docs: [] })).toThrow()
    expect(() => deserializeTranscriptIndex({ v: 1, docs: [['bad', []]] })).toThrow()
    expect(() => deserializeTranscriptIndex({ v: 1, docs: [[1, [['bad', 'text']]]] })).toThrow()
  })

  test('matches Arabic diacritics, hamza variants, taa marbuta, and proclitics', () => {
    const index = createTranscriptSearchIndex([
      {
        id: 1,
        cues: [
          { seconds: 100, text: 'والأندلس كانت منارة للعلم' },
          { seconds: 130, text: 'الواقع يُزوَّر أمام أعيننا' },
          { seconds: 160, text: 'عنصرية مقيتة' },
        ],
      },
    ])

    expect(searchTranscripts(index, 'الاندلس').documents).toHaveLength(1)
    expect(searchTranscripts(index, 'يزور').documents[0]?.hits[0]?.seconds).toBe(130)
    expect(searchTranscripts(index, 'نصر').totalDocuments).toBe(0)
  })

  test('ranks exact phrase matches ahead of boundary, same-cue scattered, and fallback matches', () => {
    const index = createTranscriptSearchIndex([
      {
        // Document-level fallback (words in different cues).
        id: 1,
        cues: [
          { seconds: 10, text: 'ذكرنا كارل هنا' },
          { seconds: 40, text: 'ثم جاء بوبر بعد قليل' },
        ],
      },
      {
        // Same-cue non-adjacent words.
        id: 2,
        cues: [{ seconds: 20, text: 'كارل الفيلسوف المعروف بوبر' }],
      },
      {
        // Adjacent-cue boundary exact phrase.
        id: 3,
        cues: [
          { seconds: 30, text: 'وممن كتب في هذا كارل' },
          { seconds: 55, text: 'بوبر في فلسفة العلم' },
        ],
      },
      {
        // Exact single-cue phrase with two occurrences.
        id: 4,
        cues: [
          { seconds: 15, text: 'قال كارل بوبر ذلك' },
          { seconds: 45, text: 'وعاد كارل بوبر يؤكد' },
        ],
      },
      {
        // Exact single-cue phrase with one occurrence.
        id: 5,
        cues: [{ seconds: 5, text: 'كتاب كارل بوبر' }],
      },
    ])

    const result = searchTranscripts(index, 'كارل بوبر')
    expect(result.documents.map((d) => d.id)).toEqual([4, 3, 5, 2, 1])

    const exactMulti = result.documents.find((d) => d.id === 4)!
    expect(exactMulti.exactPhrase).toBe(true)
    expect(exactMulti.sameCue).toBe(true)
    expect(exactMulti.matchCount).toBe(2)

    const boundary = result.documents.find((d) => d.id === 3)!
    expect(boundary.exactPhrase).toBe(true)
    expect(boundary.sameCue).toBe(true)
    expect(boundary.hits[0]?.seconds).toBe(30)

    const sameCue = result.documents.find((d) => d.id === 2)!
    expect(sameCue.exactPhrase).toBe(false)
    expect(sameCue.sameCue).toBe(true)

    const fallback = result.documents.find((d) => d.id === 1)!
    expect(fallback.exactPhrase).toBe(false)
    expect(fallback.sameCue).toBe(false)
    expect(fallback.hits.map((h) => h.seconds)).toEqual([10, 40])
    expect(fallback.matchCount).toBe(2)
  })

  test('breaks ties by matchCount desc then id asc and handles empty queries', () => {
    const index = createTranscriptSearchIndex([
      { id: 10, cues: [{ seconds: 0, text: 'التاريخ' }] },
      { id: 2, cues: [{ seconds: 0, text: 'التاريخ' }] },
      {
        id: 5,
        cues: [
          { seconds: 0, text: 'التاريخ' },
          { seconds: 30, text: 'التاريخ' },
        ],
      },
    ])

    expect(searchTranscripts(index, '   ').totalDocuments).toBe(0)
    expect(searchTranscripts(index, '؟! ***').totalDocuments).toBe(0)
    expect(searchTranscripts(index, 'التاريخ').documents.map((d) => d.id)).toEqual([5, 2, 10])
  })

  test('deduplicates concurrent fetches, caches resolved index, and clears pending on failure', async () => {
    const payload = serializeTranscriptIndex([{ id: 1, cues: [{ seconds: 5, text: 'الأندلس' }] }])
    const fetchMock = vi
      .fn<typeof fetch>()
      .mockResolvedValueOnce(new Response('nope', { status: 500 }))
      .mockImplementation(async () => new Response(JSON.stringify(payload), { status: 200 }))
    vi.stubGlobal('fetch', fetchMock)

    const url = '/transcripts/test-index.json'
    await expect(loadTranscriptSearchIndex(url)).rejects.toThrow('500')
    expect(getCachedTranscriptIndex(url)).toBeUndefined()

    const [first, second] = await Promise.all([
      loadTranscriptSearchIndex(url),
      loadTranscriptSearchIndex(url),
    ])
    expect(fetchMock).toHaveBeenCalledTimes(2)
    expect(first).toBe(second)
    expect(getCachedTranscriptIndex(url)).toBe(first)

    const cached = await loadTranscriptSearchIndex(url)
    expect(cached).toBe(first)
    expect(fetchMock).toHaveBeenCalledTimes(2)
  })
})

describe('questions transcript search data integrity', () => {
  test('builds all 100 question docs with non-empty cues and finds known spoken phrases', () => {
    const items = getQuestionsTranscriptItems(process.cwd())
    expect(items).toHaveLength(100)

    const docs = buildTranscriptDocuments(items)
    expect(docs).toHaveLength(100)
    for (const doc of docs) {
      expect(doc.cues.length, `question ${doc.id} should have grouped cues`).toBeGreaterThan(0)
    }

    const index = createTranscriptSearchIndex(docs)
    const popper = searchTranscripts(index, 'كارل بوبر')
    expect(popper.documents.map((d) => d.id)).toContain(1)

    const salah = searchTranscripts(index, 'صلاح الدين')
    expect(salah.totalDocuments).toBeGreaterThan(1)
    const itemById = new Map(items.map((item) => [item.id, item]))
    for (const doc of salah.documents) {
      const bounds = itemById.get(doc.id)!
      for (const hit of doc.hits) {
        expect(hit.seconds).toBeGreaterThanOrEqual(bounds.start)
        if (bounds.end !== undefined) {
          expect(hit.seconds).toBeLessThan(bounds.end)
        }
      }
    }
  })
})

describe('sira transcript search data integrity', () => {
  test('builds all 111 lesson docs with non-empty cues and finds known spoken phrases', () => {
    const items = getSiraTranscriptItems(process.cwd())
    expect(items).toHaveLength(111)

    const docs = buildTranscriptDocuments(items)
    expect(docs).toHaveLength(111)
    for (const doc of docs) {
      expect(doc.cues.length, `lesson ${doc.id} should have grouped cues`).toBeGreaterThan(0)
    }

    const index = createTranscriptSearchIndex(docs)
    const lineage = searchTranscripts(index, 'نسب النبي')
    expect(lineage.documents.map((d) => d.id)).toContain(1)

    const itemById = new Map(items.map((item) => [item.id, item]))
    for (const doc of lineage.documents) {
      const bounds = itemById.get(doc.id)!
      for (const hit of doc.hits) {
        expect(hit.seconds).toBeGreaterThanOrEqual(bounds.start)
      }
    }
  })
})
