import { describe, expect, test } from 'vite-plus/test'

import {
  extractSnippet,
  hasWord,
  highlightPattern,
  normalizeArabic,
  normalizeQueryWords,
} from '@/lib/arabic-search'

describe('arabic search helpers', () => {
  test('normalizeArabic strips diacritics and tatweel, unifies letters and digits, and lowercases Latin text', () => {
    expect(normalizeArabic('السِّيرَةُ النَّبَوِيَّةُ — الأندلـس ١٤ PDF!')).toBe(
      ' السيره النبويه الاندلس 14 pdf ',
    )
    expect(normalizeArabic('أإآٱلىة')).toBe(' ااااليه ')
    expect(normalizeQueryWords(['يُزوَّر', 'يزور', '  ١٤  '])).toEqual(['يزور', '14'])
  })

  test('hasWord matches Arabic proclitics and definite articles while rejecting unrelated substrings', () => {
    const text = normalizeArabic('تاريخ الأندلس والخلافة للخلافة عنصرية الاستعمار 100 14 1')
    expect(hasWord(text, 'اندلس')).toBe(true)
    expect(hasWord(text, 'الاندلس')).toBe(true)
    expect(hasWord(text, 'اند')).toBe(true)
    expect(hasWord(text, 'خلافه')).toBe(true)
    expect(hasWord(text, 'نصر')).toBe(false)
    expect(hasWord(text, 'عمر')).toBe(false)

    const onlyLarger = normalizeArabic('السؤال 100 ثم 14')
    expect(hasWord(onlyLarger, '1')).toBe(false)
    expect(hasWord(onlyLarger, '14')).toBe(true)
    expect(hasWord(onlyLarger, '100')).toBe(true)
  })

  test('extractSnippet prefers a candidate matching all words and falls back cleanly', () => {
    const snippet = extractSnippet(
      ['بوبر', 'التاريخ'],
      ['مقدمة عامة عن التاريخ فقط', 'تحدث كارل بوبر في كتابه عن فلسفة التاريخ والعلوم'],
      'ملخص احتياطي',
    )
    expect(snippet).toContain('كارل بوبر')
    expect(snippet).toContain('التاريخ')

    expect(extractSnippet(['غيرموجود'], ['نص أول قصير'], 'نص احتياطي')).toBe('نص احتياطي')
  })

  test('highlightPattern matches diacriticized words and keeps trailing marks inside the capture', () => {
    const sample = 'الواقع يُزوَّر أمام أعيننا وكان عليٌّ حاضرًا'
    const pattern = highlightPattern(['يزور', 'علي'])
    expect(pattern).not.toBeNull()
    const parts = sample.split(pattern!)
    const matches = parts.filter((_, i) => i % 2 === 1)
    expect(matches).toEqual(['يُزوَّر', 'عليٌّ'])
  })
})
