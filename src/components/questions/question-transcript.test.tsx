import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, test } from 'vite-plus/test'

import { QuestionTranscript } from '@/components/questions/question-transcript'
import { WriteUpArticle } from '@/components/questions/write-up'
import { youtubeEmbedSrc } from '@/components/youtube-embed'
import { content } from '@/content'

const sampleWriteUp = {
  videoId: 'LZtxtXkS9Mw',
  start: 506,
  question: 'كيف نثق بالتاريخ؟',
  summary: 'ملخص قصير للسؤال.',
  sections: [{ heading: 'محور فرعي', points: ['نقطة أولى في الإجابة المفصلة.'] }],
  takeaways: ['خلاصة أولى.'],
  books: [],
  citations: [],
}

const sampleCues = [
  { seconds: 0, text: 'مقدمة الحلقة كاملة' },
  { seconds: 506, text: 'بداية السؤال الأول' },
  { seconds: 515, text: 'تتمة الفقرة الأولى' },
  { seconds: 540, text: 'فقرة ثانية في السؤال' },
  { seconds: 1607, text: 'بداية السؤال الثاني' },
]

describe('WriteUpArticle transcript tabs', () => {
  test('renders tabs with summary active, no eyebrow, header divider, summary border, or duration badge, and hidden watch heading when transcript is provided', () => {
    const html = renderToStaticMarkup(
      <WriteUpArticle
        writeUp={sampleWriteUp}
        label="السؤال 1"
        copy={content.questions}
        hideWatchHeading
        hideHeaderDivider
        hideSummaryBorder
        transcript={{ episode: 1, start: 506, sliceEnd: 1607 }}
      />,
    )

    expect(html).toContain('<header class="flex flex-col gap-2"><h1')
    expect(html).not.toContain('border-copper/60')
    expect(html).toContain('role="tablist"')
    expect(html).toContain(content.questions.summaryTab)
    expect(html).toContain(content.questions.transcriptTab)
    expect(html).toContain('id="watch" class="sr-only"')
    expect(html).not.toContain('8:26')
    expect(html).not.toContain('26:47')
    expect(html).toContain('نقطة أولى في الإجابة المفصلة.')
    expect(html).not.toMatch(/[·•∙⋅]/)
  })

  test('renders no tabs when transcript is omitted (e.g. Sira lesson pages)', () => {
    const html = renderToStaticMarkup(
      <WriteUpArticle writeUp={sampleWriteUp} label="الحلقة 1" copy={content.sira} />,
    )

    expect(html).not.toContain('role="tablist"')
    expect(html).not.toContain(content.questions.transcriptTab)
  })

  test('activates transcript tab when initialTime is provided', () => {
    const html = renderToStaticMarkup(
      <WriteUpArticle
        writeUp={sampleWriteUp}
        label="السؤال 1"
        copy={content.questions}
        transcript={{ episode: 1, start: 506, sliceEnd: 1607 }}
        initialTime={540}
      />,
    )

    expect(html).toMatch(
      /<button[^>]*role="tab"[^>]*aria-selected="true"[^>]*>[^<]*<svg[\s\S]*?<\/svg>التفريغ النصي<\/button>/,
    )
  })
})

describe('QuestionTranscript', () => {
  test('renders full-row clickable cues without scope or view-mode controls', () => {
    const html = renderToStaticMarkup(
      <QuestionTranscript
        episode={1}
        start={506}
        sliceEnd={1607}
        activeSec={506}
        onSeek={() => {}}
        initialCues={sampleCues}
      />,
    )

    expect(html).not.toContain('الحلقة كاملة')
    expect(html).not.toContain('فقرات')
    expect(html).not.toContain('أسطر')
    expect(html).toContain('max-h-[34rem]')
    expect(html).toMatch(
      /<button[^>]*aria-current="true"[^>]*>.*dir="ltr"[^>]*>8:26<\/span>.*<span class="sr-only">تشغيل الفيديو من 8:26: <\/span>بداية السؤال الأول تتمة الفقرة الأولى.*<\/button>/,
    )
    expect(html).toMatch(
      /<button[^>]*>.*dir="ltr"[^>]*>9:00<\/span>.*<span class="sr-only">تشغيل الفيديو من 9:00: <\/span>فقرة ثانية في السؤال.*<\/button>/,
    )
    expect(html).not.toContain('مقدمة الحلقة كاملة')
    expect(html).not.toContain('بداية السؤال الثاني')
    expect(html).not.toContain('الحلقة 1')
    expect(html).not.toContain('من 8:26 إلى')
    expect(html).not.toContain('border-s-')
    expect(html).not.toContain('border-r-')
    expect(html).toContain(content.questions.transcriptNote)
    expect(html).not.toMatch(/[·•∙⋅]/)
  })
})

describe('youtubeEmbedSrc', () => {
  test('handles explicit start=0, positive start, undefined start, and autoplay', () => {
    expect(youtubeEmbedSrc('https://youtu.be/LZtxtXkS9Mw', true, 0)).toBe(
      'https://www.youtube-nocookie.com/embed/LZtxtXkS9Mw?autoplay=1&start=0',
    )
    expect(youtubeEmbedSrc('https://youtu.be/LZtxtXkS9Mw', false, 506)).toBe(
      'https://www.youtube-nocookie.com/embed/LZtxtXkS9Mw?start=506',
    )
    expect(youtubeEmbedSrc('https://youtu.be/LZtxtXkS9Mw', false, undefined)).toBe(
      'https://www.youtube-nocookie.com/embed/LZtxtXkS9Mw',
    )
    expect(youtubeEmbedSrc('https://youtu.be/LZtxtXkS9Mw', true, 506)).toBe(
      'https://www.youtube-nocookie.com/embed/LZtxtXkS9Mw?autoplay=1&start=506',
    )
  })
})
