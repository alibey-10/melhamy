import {
  RouterProvider,
  createMemoryHistory,
  createRootRoute,
  createRoute,
  createRouter,
  linkOptions,
} from '@tanstack/react-router'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, test } from 'vite-plus/test'

import { LessonList, LessonSortControl } from '@/components/questions/lesson-list'
import { WriteUpItem } from '@/components/questions/write-up-item'
import { content } from '@/content'
import { formatDate } from '@/lib/format'
import type { LessonSummary, SiraSort } from '@/lib/sira-lessons'

const SAMPLE_LESSONS: LessonSummary[] = [
  {
    number: 1,
    videoId: 'vid-1',
    start: 0,
    published: '2023-10-21T13:42:29-07:00',
    question: 'الحلقة الأولى',
    summary: 'ملخص الحلقة الأولى.',
  },
  {
    number: 2,
    videoId: 'vid-2',
    start: 0,
    published: '2025-12-06T22:40:17-08:00',
    question: 'الحلقة الثانية',
    summary: 'ملخص الحلقة الثانية.',
  },
  {
    number: 3,
    videoId: 'vid-3',
    start: 0,
    published: '2024-10-26T02:37:58-07:00',
    question: 'الحلقة الثالثة',
    summary: 'ملخص الحلقة الثالثة.',
  },
  {
    number: 4,
    videoId: 'vid-4',
    start: 0,
    question: 'الحلقة الرابعة بدون تاريخ',
    summary: 'ملخص الحلقة الرابعة.',
  },
  {
    number: 5,
    videoId: 'vid-5',
    start: 0,
    published: 'invalid-date',
    question: 'الحلقة الخامسة بتاريخ غير صالح',
    summary: 'ملخص الحلقة الخامسة.',
  },
]

async function renderNode(node: React.ReactElement) {
  const rootRoute = createRootRoute()
  const indexRoute = createRoute({
    getParentRoute: () => rootRoute,
    path: '/',
    component: () => node,
  })
  const lessonRoute = createRoute({
    getParentRoute: () => rootRoute,
    path: '/sira/$number',
    component: () => <p>lesson</p>,
  })
  const routeTree = rootRoute.addChildren([indexRoute, lessonRoute])
  const history = createMemoryHistory({ initialEntries: ['/'] })
  const router = createRouter({
    routeTree,
    history,
    isServer: true,
  })

  await router.load()
  return renderToStaticMarkup(<RouterProvider router={router} />)
}

describe('LessonSortControl', () => {
  test.each<{ sort: SiraSort; activeLabel: string }>([
    { sort: 'oldest', activeLabel: content.sira.sortOldest },
    { sort: 'newest', activeLabel: content.sira.sortNewest },
  ])('renders two options and marks "$sort" as pressed', async ({ sort, activeLabel }) => {
    const html = await renderNode(<LessonSortControl sort={sort} onChange={() => {}} />)

    expect(html).toContain('role="group"')
    expect(html).toContain(`aria-label="${content.sira.sortLabel}"`)

    const buttons = html.match(/<button\b[^>]*>[\s\S]*?<\/button>/g) ?? []
    expect(buttons).toHaveLength(2)
    expect(buttons[0]).toContain(`>${content.sira.sortOldest}</button>`)
    expect(buttons[1]).toContain(`>${content.sira.sortNewest}</button>`)

    const pressed = buttons.filter((b) => b.includes('aria-pressed="true"'))
    expect(pressed).toHaveLength(1)
    expect(pressed[0]).toContain(`>${activeLabel}</button>`)
  })
})

describe('LessonList', () => {
  test('orders cards according to sort mode', async () => {
    const hrefNumbers = async (sort: SiraSort) => {
      const html = await renderNode(<LessonList lessons={SAMPLE_LESSONS} sort={sort} />)
      return [...html.matchAll(/href="\/sira\/(\d+)"/g)].map((m) => Number(m[1]))
    }

    expect(await hrefNumbers('oldest')).toEqual([1, 3, 2, 4, 5])
    expect(await hrefNumbers('newest')).toEqual([2, 3, 1, 4, 5])
  })

  test('renders <time> below the summary only for valid dates and omits read-summary CTA', async () => {
    const html = await renderNode(<LessonList lessons={SAMPLE_LESSONS} sort="oldest" />)
    const items = html.match(/<li\b[^>]*>[\s\S]*?<\/li>/g) ?? []
    expect(items).toHaveLength(5)

    expect(html).not.toContain('اقرأ الملخص')

    // Ordered by oldest: #1, #3, #2, #4, #5
    const ordered = [
      SAMPLE_LESSONS[0],
      SAMPLE_LESSONS[2],
      SAMPLE_LESSONS[1],
      SAMPLE_LESSONS[3],
      SAMPLE_LESSONS[4],
    ]
    for (let i = 0; i < 3; i++) {
      const published = ordered[i].published!
      expect(items[i]).toContain(`<time dateTime="${published}"`)
      expect(items[i]).toContain(formatDate(published))
      expect(items[i].indexOf(ordered[i].summary)).toBeLessThan(items[i].indexOf('<time'))
    }

    expect(items[3]).not.toContain('<time')
    expect(items[4]).not.toContain('<time')
  })

  test('WriteUpItem still renders cta when explicitly passed', async () => {
    const html = await renderNode(
      <ol>
        <WriteUpItem
          link={linkOptions({ to: '/sira/$number', params: { number: '1' } })}
          number={1}
          label="السؤال 1"
          question="عنوان تجريبي"
          summary="ملخص تجريبي"
          cta={content.questions.readAnswer}
        />
      </ol>,
    )

    expect(html).toContain(content.questions.readAnswer)
  })

  test('follows DESIGN.md rules and removes unused sira copy keys', async () => {
    const html = await renderNode(
      <>
        <LessonSortControl sort="newest" onChange={() => {}} />
        <LessonList lessons={SAMPLE_LESSONS} sort="newest" />
      </>,
    )

    expect(html).not.toMatch(/[·•∙⋅]/)
    expect(html).not.toMatch(/border-(?:s|r|inline-start)-/)

    const siraCopy = JSON.stringify(content.sira)
    expect(siraCopy).not.toMatch(/[·•∙⋅]/)
    expect(siraCopy).not.toContain('lessonsCount')
    expect(siraCopy).not.toContain('sortOrder')
    expect(siraCopy).not.toContain('readLesson')
    expect(siraCopy).not.toContain('الحلقات الملخَّصة')
  })
})
