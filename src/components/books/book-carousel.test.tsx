import {
  RouterProvider,
  createMemoryHistory,
  createRootRoute,
  createRoute,
  createRouter,
} from '@tanstack/react-router'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, test } from 'vite-plus/test'

import { BookCarousel } from '@/components/books/book-carousel'
import { content } from '@/content'
import type { BookSummary } from '@/sanity/books'

function makeBook(index: number, overrides: Partial<BookSummary> = {}): BookSummary {
  return {
    _id: `book-${index}`,
    title: `عنوان الكتاب ${index}`,
    subtitle: `عنوان فرعي ${index}`,
    description: `نبذة مختصرة عن الكتاب رقم ${index} في التاريخ والحضارة الإسلامية.`,
    slug: `book-${index}`,
    ...overrides,
  }
}

async function renderCarousel(
  books: BookSummary[],
  variant: 'flat' | '3d' | '3d-typeset' = '3d-typeset',
) {
  const rootRoute = createRootRoute()
  const indexRoute = createRoute({
    getParentRoute: () => rootRoute,
    path: '/',
    component: () => <BookCarousel books={books} variant={variant} />,
  })
  const bookSlugRoute = createRoute({
    getParentRoute: () => rootRoute,
    path: '/books/$slug',
    component: () => <p>book</p>,
  })
  const routeTree = rootRoute.addChildren([indexRoute, bookSlugRoute])
  const history = createMemoryHistory({ initialEntries: ['/'] })
  const router = createRouter({
    routeTree,
    history,
    isServer: true,
  })

  await router.load()
  return renderToStaticMarkup(<RouterProvider router={router} />)
}

function getButtonTag(html: string, label: string) {
  const escaped = label.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
  const match = html.match(
    new RegExp(`<button[^>]*aria-label="${escaped}"[^>]*>[\\s\\S]*?</button>`),
  )
  return match?.[0] ?? null
}

describe('BookCarousel', () => {
  test('renders outline arrow buttons outside the swiper track in a responsive grid', async () => {
    const books = Array.from({ length: 6 }, (_, i) => makeBook(i + 1))
    const html = await renderCarousel(books)

    const prevButton = getButtonTag(html, content.books.previousBook)
    const nextButton = getButtonTag(html, content.books.nextBook)

    expect(prevButton).not.toBeNull()
    expect(nextButton).not.toBeNull()

    for (const button of [prevButton!, nextButton!]) {
      expect(button).toContain('data-slot="button"')
      expect(button).toContain('type="button"')
      expect(button).toContain('shadow-btn-outline')
      expect(button).toContain('border-input')
      expect(button).toContain('rounded-full')
      expect(button).not.toContain('rounded-lg')
      expect(button).toContain('aria-hidden="true"')
      expect(button).not.toMatch(/\sdisabled(?:=|[\s>])/)
    }

    expect(prevButton).toContain(`title="${content.books.previousBook}"`)
    expect(nextButton).toContain(`title="${content.books.nextBook}"`)

    expect(html).not.toContain('pointer-events-none absolute inset-x-0')
    expect(html).toContain('grid-cols-2')
    expect(html).toContain('sm:grid-cols-[auto_minmax(0,1fr)_auto]')
    expect(html).toContain('min-w-0')

    const swiperStart = html.indexOf('class="swiper ')
    const prevIndex = html.indexOf(`aria-label="${content.books.previousBook}"`)
    const nextIndex = html.indexOf(`aria-label="${content.books.nextBook}"`)
    expect(swiperStart).toBeGreaterThan(-1)
    expect(prevIndex).toBeGreaterThan(swiperStart)
    expect(nextIndex).toBeGreaterThan(prevIndex)

    expect(html).toContain(
      '<div class="min-w-0 col-span-2 row-start-1 sm:col-span-1 sm:col-start-2"><div class="swiper ',
    )
    expect(html).not.toContain('data-slot="book-3d-subtitle"')
    expect(html).toMatch(
      /<p[^>]*class="[^"]*line-clamp-2[^"]*text-foreground\/85[^"]*"[^>]*aria-live="polite"[^>]*>عنوان فرعي 1<\/p>/,
    )
    expect(html).not.toMatch(/aria-live="polite"[^>]*>عنوان الكتاب 1<\/p>/)

    const alcoveTag = html.match(/<div[^>]*data-slot="bookshelf-alcove"[^>]*>/)?.[0] ?? ''
    expect(alcoveTag).not.toBe('')
    expect(alcoveTag).toContain('rounded-2xl')
    expect(alcoveTag).not.toContain('overflow-hidden')
    expect(html).toMatch(/data-slot="bookshelf-alcove-wall"[^>]*aria-hidden="true"/)
    expect(html).toContain('data-slot="bookshelf-alcove-pattern"')
    expect(html).toContain('data-slot="bookshelf-alcove-frame"')
    expect(html).toContain('data-slot="bookshelf-alcove-arch"')
    expect(html).not.toContain('data-slot="bookshelf-alcove-dust"')
    const patternId = html.match(/<pattern id="(alcove-girih-[^"]+)"/)?.[1]
    expect(patternId).toBeTruthy()
    expect(html).toContain(`fill="url(#${patternId})"`)
    expect(html).toContain('relative z-10 flex flex-col items-center gap-3 sm:gap-2')
    expect(html).toContain('focus-visible:outline-ring')
    expect(html).not.toContain('focus-visible:ring-offset-background')

    expect(html).not.toMatch(/[·•∙⋅]/)
    expect(html).not.toMatch(/border-(?:s|r|inline-start)-/)
  })

  test('disables the previous button at the start when looping is off', async () => {
    const books = Array.from({ length: 3 }, (_, i) => makeBook(i + 1))
    const html = await renderCarousel(books)

    const prevButton = getButtonTag(html, content.books.previousBook)
    const nextButton = getButtonTag(html, content.books.nextBook)

    expect(prevButton).not.toBeNull()
    expect(nextButton).not.toBeNull()
    expect(prevButton).toMatch(/\sdisabled(?:=|[\s>])/)
    expect(nextButton).not.toMatch(/\sdisabled(?:=|[\s>])/)
  })

  test('hides arrow buttons when there is only one book', async () => {
    const html = await renderCarousel([makeBook(1)])

    expect(getButtonTag(html, content.books.previousBook)).toBeNull()
    expect(getButtonTag(html, content.books.nextBook)).toBeNull()
  })

  test('falls back to the first description paragraph when subtitle is missing', async () => {
    const html = await renderCarousel([
      makeBook(1, {
        subtitle: undefined,
        description: '\n  الفقرة الأولى من نبذة الكتاب.\n\nالفقرة الثانية لا تظهر هنا.  ',
      }),
    ])

    expect(html).toMatch(/aria-live="polite"[^>]*>الفقرة الأولى من نبذة الكتاب\.<\/p>/)
    expect(html).not.toContain('الفقرة الثانية لا تظهر هنا.')
  })

  test('avoids repeating title on typeset covers when subtitle and description are missing', async () => {
    const book = makeBook(1, { subtitle: undefined, description: undefined })
    const typesetHtml = await renderCarousel([book], '3d-typeset')
    const flatHtml = await renderCarousel([book], 'flat')

    expect(typesetHtml).toMatch(/aria-live="polite"><\/p>/)
    expect(flatHtml).toMatch(/aria-live="polite">عنوان الكتاب 1<\/p>/)
  })
})
