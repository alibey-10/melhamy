import { describe, expect, test } from 'vite-plus/test'

import {
  LESSONS,
  findLesson,
  parseSiraSort,
  sortLessons,
  type LessonSummary,
} from '@/lib/sira-lessons'
import { siraTranscriptUrl } from '@/lib/podcast-transcript'

function makeLesson(number: number, published?: string): LessonSummary {
  return {
    number,
    videoId: `vid-${number}`,
    start: 0,
    ...(published === undefined ? {} : { published }),
    question: `سؤال ${number}`,
    summary: `ملخص ${number}`,
  }
}

describe('LESSONS', () => {
  test('contains all 111 episodes in order with valid ISO publish dates', () => {
    expect(LESSONS).toHaveLength(111)
    for (let i = 0; i < LESSONS.length; i++) {
      expect(LESSONS[i].number).toBe(i + 1)
      expect(typeof LESSONS[i].published).toBe('string')
      expect(Number.isFinite(Date.parse(LESSONS[i].published ?? ''))).toBe(true)
    }
  })
})

describe('findLesson', () => {
  test('returns transcript bounds pointing at the lesson transcript file', async () => {
    const found = await findLesson(1)
    expect(found?.transcript).toEqual({
      episode: 1,
      start: 270,
      src: siraTranscriptUrl(1),
    })
    expect(siraTranscriptUrl(1)).toBe('/transcripts/sira/001.txt')
  })
})

describe('parseSiraSort', () => {
  test('returns newest when requested and undefined otherwise', () => {
    expect(parseSiraSort('newest')).toBe('newest')
    expect(parseSiraSort('oldest')).toBeUndefined()
    expect(parseSiraSort('order')).toBeUndefined()
    expect(parseSiraSort('views')).toBeUndefined()
    expect(parseSiraSort('')).toBeUndefined()
    expect(parseSiraSort(undefined)).toBeUndefined()
    expect(parseSiraSort(123)).toBeUndefined()
    expect(parseSiraSort(['newest'])).toBeUndefined()
  })
})

describe('sortLessons', () => {
  test('orders real lessons by publish date including out-of-order episodes 40 and 52', () => {
    const byOldest = sortLessons(LESSONS, 'oldest')
    const byNewest = sortLessons(LESSONS, 'newest')

    const oldestNumbers = byOldest.map((l) => l.number)
    expect(oldestNumbers.indexOf(41)).toBeLessThan(oldestNumbers.indexOf(40))
    expect(oldestNumbers.indexOf(53)).toBeLessThan(oldestNumbers.indexOf(52))

    const newestNumbers = byNewest.map((l) => l.number)
    expect(newestNumbers.indexOf(40)).toBeLessThan(newestNumbers.indexOf(41))
    expect(newestNumbers.indexOf(52)).toBeLessThan(newestNumbers.indexOf(53))

    for (let i = 1; i < byOldest.length; i++) {
      expect(Date.parse(byOldest[i - 1].published!)).toBeLessThanOrEqual(
        Date.parse(byOldest[i].published!),
      )
    }
    for (let i = 1; i < byNewest.length; i++) {
      expect(Date.parse(byNewest[i - 1].published!)).toBeGreaterThanOrEqual(
        Date.parse(byNewest[i].published!),
      )
    }
  })

  test('orders out-of-order synthetic episodes by publish date rather than episode number', () => {
    const input: LessonSummary[] = [
      makeLesson(1, '2023-10-21T13:42:29-07:00'),
      makeLesson(40, '2025-11-29T20:26:44-08:00'),
      makeLesson(41, '2024-10-26T02:37:58-07:00'),
      makeLesson(52, '2025-12-06T22:40:17-08:00'),
      makeLesson(53, '2025-04-12T06:11:17-07:00'),
    ]

    expect(sortLessons(input, 'oldest').map((l) => l.number)).toEqual([1, 41, 53, 40, 52])
    expect(sortLessons(input, 'newest').map((l) => l.number)).toEqual([52, 40, 53, 41, 1])
  })

  test('compares timestamps across UTC offsets, breaks ties deterministically, and keeps undated lessons last', () => {
    const input: LessonSummary[] = [
      makeLesson(5),
      makeLesson(2, '2025-01-01T10:00:00-08:00'), // 18:00Z
      makeLesson(3, ''),
      makeLesson(1, '2025-01-01T11:00:00-07:00'), // 18:00Z (same instant as #2)
      makeLesson(6, 'not-a-date'),
      makeLesson(4, '2025-01-01T17:00:00Z'), // 17:00Z (earliest)
      makeLesson(7, '2025-01-01T19:00:00Z'), // 19:00Z (latest)
    ]
    const originalOrder = input.map((l) => l.number)

    expect(sortLessons(input, 'oldest').map((l) => l.number)).toEqual([4, 1, 2, 7, 3, 5, 6])
    expect(sortLessons(input, 'newest').map((l) => l.number)).toEqual([7, 2, 1, 4, 3, 5, 6])
    expect(input.map((l) => l.number)).toEqual(originalOrder)
  })

  test('keeps undated lessons in episode-number order when none have dates', () => {
    const input: LessonSummary[] = [makeLesson(3), makeLesson(1), makeLesson(2)]
    expect(sortLessons(input, 'oldest').map((l) => l.number)).toEqual([1, 2, 3])
    expect(sortLessons(input, 'newest').map((l) => l.number)).toEqual([1, 2, 3])
  })
})
