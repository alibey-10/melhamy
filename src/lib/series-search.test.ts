import { describe, expect, test } from 'vite-plus/test'

import { searchAllSeries, searchQuestions, searchSira } from '@/lib/series-search'

describe('series search (title-only)', () => {
  test('matches diacriticized and plain words in question and Sira titles', () => {
    const questions = searchQuestions(['يزور'], 0, 20).items
    expect(questions.map((item) => item.number)).toContain(1)
    expect(questions.find((item) => item.number === 1)?.videoId).toBe('LZtxtXkS9Mw')

    const sira = searchSira(['غزوة', 'بدر'], 0, 20).items
    expect(sira.map((item) => item.number)).toEqual([58])
    expect(sira[0]?.videoId.length).toBeGreaterThan(0)

    expect(searchSira(['الحديبية'], 0, 20).items.map((item) => item.number)).toEqual([
      106, 107, 108, 109,
    ])
  })

  test('does not match words appearing only in body, summary, axis, or episode number', () => {
    expect(searchAllSeries(['كارل', 'بوبر'], 0, 20).totals).toEqual({ questions: 0, sira: 0 })
    expect(searchQuestions(['فاقد'], 0, 20).total).toBe(0)
    expect(searchSira(['قحطانيون'], 0, 20).total).toBe(0)
    expect(searchAllSeries(['14'], 0, 20).totals).toEqual({ questions: 0, sira: 0 })
  })

  test('ranks exact multi-word phrase matches ahead of non-adjacent title matches and orders ties by number', () => {
    const result = searchQuestions(['التاريخ', 'الاسلامي'], 0, 20)
    expect(result.total).toBeGreaterThan(2)

    const isExactPhrase = (title: string) => /(?:^|\s)التاريخ الإسلامي/.test(title)
    const firstNonPhrase = result.items.findIndex((item) => !isExactPhrase(item.question))
    if (firstNonPhrase !== -1) {
      for (let i = 0; i < firstNonPhrase; i++) {
        expect(isExactPhrase(result.items[i].question)).toBe(true)
      }
      for (let i = firstNonPhrase + 1; i < result.items.length; i++) {
        expect(result.items[i].number).toBeGreaterThan(result.items[i - 1].number)
      }
    }
    for (let i = 1; i < (firstNonPhrase === -1 ? result.items.length : firstNonPhrase); i++) {
      expect(result.items[i].number).toBeGreaterThan(result.items[i - 1].number)
    }
  })

  test('paginates with non-overlapping slices and accurate total', () => {
    const first = searchQuestions(['التاريخ'], 0, 5)
    const second = searchQuestions(['التاريخ'], 5, 5)
    expect(first.total).toBe(second.total)
    expect(first.total).toBeGreaterThan(5)
    const firstNums = new Set(first.items.map((item) => item.number))
    for (const item of second.items) {
      expect(firstNums.has(item.number)).toBe(false)
    }
  })

  test('returns empty results for empty or punctuation-only queries', () => {
    expect(searchAllSeries([], 0, 20)).toEqual({
      questions: [],
      sira: [],
      totals: { questions: 0, sira: 0 },
    })
    expect(searchAllSeries(['***', '؟!'], 0, 20)).toEqual({
      questions: [],
      sira: [],
      totals: { questions: 0, sira: 0 },
    })
  })
})
