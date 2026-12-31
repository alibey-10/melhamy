import fs from 'node:fs'
import path from 'node:path'

import { describe, expect, test } from 'vite-plus/test'

import { QUESTIONS, findQuestion } from '@/lib/podcast-questions'
import {
  findActiveCueIndex,
  formatTime,
  groupTranscriptCues,
  parseTranscript,
  sliceTranscript,
} from '@/lib/podcast-transcript'

describe('podcast transcript helpers', () => {
  test('formats timestamps under and over an hour using Western digits', () => {
    expect(formatTime(0)).toBe('0:00')
    expect(formatTime(506.9)).toBe('8:26')
    expect(formatTime(4332)).toBe('1:12:12')
    expect(formatTime(11373)).toBe('3:09:33')
    expect(formatTime(-5)).toBe('0:00')
  })

  test('parses M:SS, MMM:SS, and H:MM:SS lines with CRLF and ignores blank lines', () => {
    const raw = [
      '',
      '[0:00] المقدمة الأولى',
      '[8:26]   بداية السؤال  ',
      '[71:58] نهاية الحلقة',
      '[189:33] دقيقة طويلة جدًا',
      '[1:12:12] بصيغة الساعات',
      '[9:00]   ',
      'سطر بلا توقيت',
      '',
    ].join('\r\n')

    expect(parseTranscript(raw)).toEqual([
      { seconds: 0, text: 'المقدمة الأولى' },
      { seconds: 506, text: 'بداية السؤال' },
      { seconds: 4318, text: 'نهاية الحلقة' },
      { seconds: 11373, text: 'دقيقة طويلة جدًا' },
      { seconds: 4332, text: 'بصيغة الساعات' },
    ])
  })

  test('slices transcript cues by [start, end) and falls back when slice is empty', () => {
    const cues = [
      { seconds: 0, text: 'مقدمة' },
      { seconds: 506, text: 'أول' },
      { seconds: 900, text: 'وسط' },
      { seconds: 1607, text: 'ثان' },
    ]

    expect(sliceTranscript(cues, 506, 1607)).toEqual([
      { seconds: 506, text: 'أول' },
      { seconds: 900, text: 'وسط' },
    ])
    expect(sliceTranscript(cues, 1607)).toEqual([{ seconds: 1607, text: 'ثان' }])
    expect(sliceTranscript(cues, 5000)).toEqual(cues)
    expect(sliceTranscript([], 0, 100)).toEqual([])
  })

  test('groups consecutive cues into 25s blocks keeping the first timestamp', () => {
    const cues = [
      { seconds: 506, text: 'ألف' },
      { seconds: 515, text: 'باء' },
      { seconds: 530, text: 'تاء' },
      { seconds: 531, text: 'ثاء' },
      { seconds: 556, text: 'جيم' },
    ]

    expect(groupTranscriptCues(cues)).toEqual([
      { seconds: 506, text: 'ألف باء تاء' },
      { seconds: 531, text: 'ثاء' },
      { seconds: 556, text: 'جيم' },
    ])
  })

  test('finds the active cue index including sitting at questionStart', () => {
    const cues = [
      { seconds: 508, text: 'أول' },
      { seconds: 533, text: 'ثان' },
      { seconds: 560, text: 'ثالث' },
    ]

    expect(findActiveCueIndex([], 506, 506)).toBe(-1)
    expect(findActiveCueIndex(cues, 506, 506)).toBe(0)
    expect(findActiveCueIndex(cues, 506)).toBe(-1)
    expect(findActiveCueIndex(cues, 508)).toBe(0)
    expect(findActiveCueIndex(cues, 540)).toBe(1)
    expect(findActiveCueIndex(cues, 999)).toBe(2)
  })
})

describe('podcast transcript data integrity', () => {
  test('every question has an episode transcript file and valid bounds', async () => {
    const episodesDir = path.resolve(process.cwd(), 'src/content/podcast-episodes')
    for (const q of QUESTIONS) {
      const file = path.join(episodesDir, String(q.episode).padStart(2, '0'), 'transcript.txt')
      expect(fs.existsSync(file), `missing transcript for Q${q.number} ep ${q.episode}`).toBe(true)
    }

    const q1 = await findQuestion(1)
    expect(q1?.transcript).toEqual({
      episode: 1,
      start: 506,
      sliceEnd: 1607,
    })

    const q3 = await findQuestion(3)
    expect(q3?.transcript).toEqual({
      episode: 1,
      start: 2516,
      sliceEnd: undefined,
    })
  })
})
