import { readFileSync } from 'node:fs'

import {
  RouterProvider,
  createMemoryHistory,
  createRootRoute,
  createRoute,
  createRouter,
} from '@tanstack/react-router'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, test } from 'vite-plus/test'

import {
  BookShelves,
  KhizanaCrest,
  emptySlotClasses,
  shelfVisibilityClass,
} from '@/components/books/book-shelves'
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

async function renderShelves(books: BookSummary[]) {
  const rootRoute = createRootRoute()
  const indexRoute = createRoute({
    getParentRoute: () => rootRoute,
    path: '/',
    component: () => <BookShelves books={books} />,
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

describe('shelfVisibilityClass', () => {
  test.each([1, 2, 3, 4, 6, 10])(
    'places exact mobile and desktop shelves for %i books',
    (total) => {
      const mobileIndices: number[] = []
      const desktopIndices: number[] = []

      for (let i = 0; i < total; i++) {
        const cls = shelfVisibilityClass(i, total)
        if (cls === 'block' || cls === 'block sm:hidden') mobileIndices.push(i)
        if (cls === 'block' || cls === 'hidden sm:block') desktopIndices.push(i)
      }

      const expectedMobile: number[] = []
      for (let i = 1; i < total; i += 2) expectedMobile.push(i)
      if (expectedMobile.at(-1) !== total - 1) expectedMobile.push(total - 1)

      const expectedDesktop: number[] = []
      for (let i = 2; i < total; i += 3) expectedDesktop.push(i)
      if (expectedDesktop.at(-1) !== total - 1) expectedDesktop.push(total - 1)

      expect(mobileIndices).toEqual(expectedMobile)
      expect(desktopIndices).toEqual(expectedDesktop)
      expect(mobileIndices).toHaveLength(Math.ceil(total / 2))
      expect(desktopIndices).toHaveLength(Math.ceil(total / 3))
    },
  )
})

describe('emptySlotClasses', () => {
  test.each([0, 1, 2, 3, 4, 5, 6, 10, 11, 12])(
    'fills remaining mobile and desktop slots cleanly for %i books',
    (total) => {
      const classes = emptySlotClasses(total)
      if (total === 0) {
        expect(classes).toEqual([])
        return
      }

      const mobileVisible = classes.filter((c) => c === 'flex' || c === 'flex sm:hidden').length
      const desktopVisible = classes.filter((c) => c === 'flex' || c === 'hidden sm:flex').length

      expect((total + mobileVisible) % 2).toBe(0)
      expect((total + desktopVisible) % 3).toBe(0)
      expect(mobileVisible).toBeLessThanOrEqual(1)
      expect(desktopVisible).toBeLessThanOrEqual(2)
    },
  )
})

describe('KhizanaCrest', () => {
  test('renders a decorative aria-hidden SVG crest', () => {
    const html = renderToStaticMarkup(<KhizanaCrest />)

    expect(html).toContain('<svg')
    expect(html).toContain('aria-hidden="true"')
  })
})

describe('BookShelves', () => {
  test('renders nothing when there are no books', async () => {
    const html = await renderShelves([])

    expect(html).toBe('')
    expect(html).not.toContain('<ul')
  })

  test('renders a single book with primary and secondary stacks before the final shelf plank', async () => {
    const html = await renderShelves([makeBook(1)])

    expect(html.match(/data-slot="bookshelf-book"/g) ?? []).toHaveLength(1)
    expect(html.match(/data-slot="book-stack"/g) ?? []).toHaveLength(2)
    expect(html).toMatch(/data-slot="book-stack"[^>]*data-stack="primary"[^>]*class="flex"/)
    expect(html).toMatch(
      /data-slot="book-stack"[^>]*data-stack="secondary"[^>]*class="hidden sm:flex"/,
    )
    expect(html).toMatch(
      /<li[^>]*data-slot="book-stack"[^>]*data-stack="secondary"[^>]*>[\s\S]*<\/li><li[^>]*data-slot="bookshelf-plank"[^>]*class="block"[^>]*>[\s\S]*<\/li><\/ul><\/div>$/,
    )
  })

  test('renders 6 books with no decorative stacks because both breakpoints are full', async () => {
    const books = Array.from({ length: 6 }, (_, i) => makeBook(i + 1))
    const html = await renderShelves(books)

    expect(html).not.toContain('data-slot="book-stack"')
  })

  test('opens books on hover without nested buttons and moves subtitle, description, and publish year inside', async () => {
    const withYear = makeBook(1, { publishedYear: 2025 })
    const withoutYear = makeBook(2, { publishedYear: undefined })
    const html = await renderShelves([withYear, withoutYear])

    expect(html).not.toContain('<button')
    expect(html).not.toContain('data-slot="book-3d-subtitle"')
    expect(html.match(/<span[^>]*data-book-3d=""[^>]*data-open-hover=""/g) ?? []).toHaveLength(2)
    expect(html.match(/data-slot="book-3d-page"/g) ?? []).toHaveLength(2)
    expect(html.match(/data-slot="book-inside"/g) ?? []).toHaveLength(2)
    expect(html).toContain(withYear.subtitle)
    expect(html).toContain(withYear.description)
    expect(html).toContain(content.books.publishedYear)
    expect(html).toContain('2025')
    expect(html.match(/data-slot="book-inside-year"/g) ?? []).toHaveLength(1)
  })

  test('renders 10 books with carved walnut relief, horizontal stacks, unique corbel gradients, and no brass', async () => {
    const books = Array.from({ length: 10 }, (_, i) => makeBook(i + 1))
    const html = await renderShelves(books)

    for (const book of books) {
      expect(html).toContain(`href="/books/${book.slug}"`)
    }

    expect(html.match(/data-book-3d=/g) ?? []).toHaveLength(10)
    expect(html.match(/data-slot="bookshelf-book"/g) ?? []).toHaveLength(10)
    expect(html).not.toContain('--shelf-brass')

    const stacks = html.match(/<li[^>]*data-slot="book-stack"[^>]*>[\s\S]*?<\/li>/g) ?? []
    expect(stacks).toHaveLength(2)
    expect(stacks[0]).toContain('data-stack="primary"')
    expect(stacks[0]).toContain('hidden sm:flex')
    expect(stacks[0]).toContain('role="presentation"')
    expect(stacks[0]).toContain('aria-hidden="true"')
    expect(stacks[0]?.match(/data-slot="book-stack-volume"/g) ?? []).toHaveLength(3)
    expect(stacks[1]).toContain('data-stack="secondary"')
    expect(stacks[1]).toContain('hidden sm:flex')
    expect(stacks[1]?.match(/data-slot="book-stack-volume"/g) ?? []).toHaveLength(2)
    expect(html).toContain('data-facing="spine"')
    expect(html).toContain('data-facing="pages"')
    expect(html).toContain('data-slot="book-stack-pages"')

    const planks = html.match(/<li[^>]*data-slot="bookshelf-plank"[^>]*>[\s\S]*?<\/li>/g) ?? []
    expect(planks).toHaveLength(7)

    const mobileGrains: string[] = []
    const desktopGrains: string[] = []

    for (const plank of planks) {
      expect(plank).toContain('role="presentation"')
      expect(plank).toContain('aria-hidden="true"')
      expect(plank).toContain('data-slot="bookshelf-top"')
      expect(plank).toContain('data-slot="bookshelf-face"')
      expect(plank).toContain('data-slot="bookshelf-molding"')
      expect(plank).toContain('data-slot="bookshelf-medallion"')
      expect(plank).toContain('data-slot="bookshelf-corbel" data-side="start"')
      expect(plank).toContain('data-slot="bookshelf-corbel" data-side="end"')

      const cls = plank.match(/class="([^"]+)"/)?.[1] ?? ''
      const grain = plank.match(/data-grain="(\d+)"/)?.[1] ?? ''
      if (cls === 'block' || cls === 'block sm:hidden') mobileGrains.push(grain)
      if (cls === 'block' || cls === 'hidden sm:block') desktopGrains.push(grain)
    }

    for (let i = 1; i < mobileGrains.length; i++) {
      expect(mobileGrains[i]).not.toBe(mobileGrains[i - 1])
    }
    for (let i = 1; i < desktopGrains.length; i++) {
      expect(desktopGrains[i]).not.toBe(desktopGrains[i - 1])
    }

    const gradientIds = [...html.matchAll(/<linearGradient id="([^"]+)"/g)].map((m) => m[1])
    expect(gradientIds).toHaveLength(14)
    expect(new Set(gradientIds).size).toBe(14)

    const alcoveTag = html.match(/<div[^>]*data-slot="bookshelf-alcove"[^>]*>/)?.[0] ?? ''
    expect(alcoveTag).not.toBe('')
    expect(alcoveTag).toContain('rounded-2xl')
    expect(alcoveTag).not.toContain('overflow-hidden')
    expect(html).toMatch(/data-slot="bookshelf-alcove-wall"[^>]*aria-hidden="true"/)
    expect(html).toContain('data-slot="bookshelf-alcove-pattern"')
    expect(html).toContain('data-slot="bookshelf-alcove-frame"')
    expect(html).toContain('data-slot="bookshelf-alcove-arch"')
    expect(html).not.toContain('data-slot="bookshelf-alcove-beams"')
    expect(html).not.toContain('data-slot="bookshelf-alcove-motes"')
    expect(html).toMatch(/data-slot="bookshelf-alcove-dust"[^>]*aria-hidden="true"/)
    expect(html).toContain('data-slot="bookshelf-alcove-dust-grain"')
    const dustFilterId = html.match(/<filter id="(alcove-dust-[^"]+)"/)?.[1]
    expect(dustFilterId).toBeTruthy()
    expect(html).toContain(`filter="url(#${dustFilterId})"`)
    const patternId = html.match(/<pattern id="(alcove-girih-[^"]+)"/)?.[1]
    expect(patternId).toBeTruthy()
    expect(html).toContain(`fill="url(#${patternId})"`)

    expect(planks.at(-1)).toContain('class="block"')
    expect(html).toMatch(
      /<li[^>]*data-slot="book-stack"[^>]*data-stack="secondary"[^>]*>[\s\S]*<\/li><li[^>]*data-slot="bookshelf-plank"[^>]*class="block"[^>]*>[\s\S]*<\/li><\/ul><\/div>$/,
    )
  })

  test('gates book hover/focus opening and lift strictly to desktop fine-pointer devices', () => {
    const book3dCss = readFileSync(new URL('./book-3d.css', import.meta.url), 'utf8')
    const shelvesCss = readFileSync(new URL('./book-shelves.css', import.meta.url), 'utf8')
    const desktopGate = '@media (hover: hover) and (pointer: fine) and (min-width: 640px)'

    expect(book3dCss).toContain(desktopGate)
    expect(shelvesCss).toContain(desktopGate)

    const outsideBook3dGate = book3dCss.replace(
      /@media \(hover: hover\) and \(pointer: fine\) and \(min-width: 640px\)\s*\{[\s\S]*?\n\}/,
      '',
    )
    expect(outsideBook3dGate).not.toContain('data-open-hover')

    const outsideShelvesGate = shelvesCss
      .replace(
        /@media \(hover: hover\) and \(pointer: fine\) and \(min-width: 640px\)\s*\{[\s\S]*?\n\}/,
        '',
      )
      .replace(/@media \(prefers-reduced-motion: reduce\)\s*\{[\s\S]*?\n\}/, '')
    expect(outsideShelvesGate).not.toContain("[data-slot='bookshelf-book']:hover")
    expect(outsideShelvesGate).not.toContain("[data-slot='bookshelf-book']:focus-within")
  })

  test('follows DESIGN.md rules (no dot dividers, no side accent borders)', async () => {
    const books = Array.from({ length: 10 }, (_, i) => makeBook(i + 1))
    const html = await renderShelves(books)
    const crestHtml = renderToStaticMarkup(<KhizanaCrest />)

    expect(content.books.heading).not.toMatch(/[·•∙⋅]/)
    expect(content.books.intro).not.toMatch(/[·•∙⋅]/)
    expect(html).not.toMatch(/[·•∙⋅]/)
    expect(crestHtml).not.toMatch(/[·•∙⋅]/)
    expect(html).not.toMatch(/border-(?:s|r|inline-start)-/)
  })
})
