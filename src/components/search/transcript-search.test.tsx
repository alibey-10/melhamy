// @vitest-environment jsdom
import {
  RouterProvider,
  createMemoryHistory,
  createRootRoute,
  createRoute,
  createRouter,
  linkOptions,
} from '@tanstack/react-router'
import { act } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { renderToStaticMarkup } from 'react-dom/server'
import { afterEach, describe, expect, test, vi } from 'vite-plus/test'

import { QuestionList } from '@/components/questions/question-list'
import { WriteUpArticle } from '@/components/questions/write-up'
import { TranscriptSearchBox } from '@/components/search/transcript-search-box'
import {
  TranscriptSearchResults,
  type TranscriptSearchItemMeta,
} from '@/components/search/transcript-search-results'
import { content } from '@/content'
import podcast from '@/content/podcast.json'
import { useTranscriptSearch } from '@/hooks/use-transcript-search'
import { fill, formatArabicCount } from '@/lib/format'
import {
  clearTranscriptIndexCache,
  createTranscriptSearchIndex,
  searchTranscripts,
  serializeTranscriptIndex,
} from '@/lib/transcript-search'
import { Route as QuestionsIndexRoute } from '@/routes/questions.index'
import { Route as QuestionsListRoute } from '@/routes/questions.list'
import { Route as SiraIndexRoute } from '@/routes/sira.index'

;(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true

let container: HTMLDivElement | null = null
let root: Root | null = null

function mount(node: React.ReactElement) {
  container = document.createElement('div')
  document.body.appendChild(container)
  root = createRoot(container)
  act(() => {
    root?.render(node)
  })
  return container
}

async function renderWithRouter(node: React.ReactElement) {
  const rootRoute = createRootRoute()
  const indexRoute = createRoute({
    getParentRoute: () => rootRoute,
    path: '/',
    component: () => node,
  })
  const questionRoute = createRoute({
    getParentRoute: () => rootRoute,
    path: '/questions/$number',
    validateSearch: (search: Record<string, unknown>): { t?: number } => {
      const raw = Number(search.t)
      return Number.isFinite(raw) && raw >= 0 ? { t: Math.floor(raw) } : {}
    },
    component: () => <p>question</p>,
  })
  const router = createRouter({
    routeTree: rootRoute.addChildren([indexRoute, questionRoute]),
    history: createMemoryHistory({ initialEntries: ['/'] }),
    isServer: true,
  })
  await router.load()
  return renderToStaticMarkup(<RouterProvider router={router} />)
}

async function mountWithRouter(node: React.ReactElement) {
  const rootRoute = createRootRoute()
  const indexRoute = createRoute({
    getParentRoute: () => rootRoute,
    path: '/',
    component: () => node,
  })
  const questionRoute = createRoute({
    getParentRoute: () => rootRoute,
    path: '/questions/$number',
    validateSearch: (search: Record<string, unknown>): { t?: number } => {
      const raw = Number(search.t)
      return Number.isFinite(raw) && raw >= 0 ? { t: Math.floor(raw) } : {}
    },
    component: () => <p>question</p>,
  })
  const router = createRouter({
    routeTree: rootRoute.addChildren([indexRoute, questionRoute]),
    history: createMemoryHistory({ initialEntries: ['/'] }),
  })
  await router.load()
  return mount(<RouterProvider router={router} />)
}

function makeMeta(id: number): TranscriptSearchItemMeta {
  return {
    number: id,
    label: fill(content.questions.questionLabel, { number: id }),
    title: `عنوان السؤال ${id}`,
    itemLink: linkOptions({ to: '/questions/$number', params: { number: String(id) } }),
    cueLink: (seconds: number) =>
      linkOptions({
        to: '/questions/$number',
        params: { number: String(id) },
        search: { t: seconds },
      }),
  }
}

afterEach(() => {
  if (root) {
    act(() => {
      root?.unmount()
    })
    root = null
  }
  if (container) {
    container.remove()
    container = null
  }
  clearTranscriptIndexCache()
  vi.useRealTimers()
  vi.restoreAllMocks()
})

describe('QuestionList headings and copy', () => {
  test('renders axis names without المحور count eyebrows and removes questionsCount copy', async () => {
    const html = await renderWithRouter(<QuestionList />)

    expect(html).toContain('مدخل إلى علم التاريخ')
    expect(html).not.toContain('المحور 1')
    expect(html).not.toContain('المحور 2')
    expect(html).not.toMatch(/[·•∙⋅]/)
    expect(html).not.toMatch(/border-(?:s|r|inline-start)-/)

    expect('questionsCount' in content.questions).toBe(false)
    expect('watchSeries' in content.questions).toBe(false)
    for (const value of Object.values(content.transcriptSearch)) {
      if (typeof value === 'string') {
        expect(value).not.toMatch(/[·•∙⋅]/)
      } else {
        for (const form of Object.values(value)) {
          expect(form).not.toMatch(/[·•∙⋅]/)
        }
      }
    }
  })

  test('renders /questions/list header without eyebrow or watch link and makes the search bar sticky', async () => {
    const ListPage = QuestionsListRoute.options.component!
    const rootRoute = createRootRoute()
    const listRoute = createRoute({
      getParentRoute: () => rootRoute,
      path: '/questions/list',
      validateSearch: (search: Record<string, unknown>): { q?: string } => {
        const q = typeof search.q === 'string' ? search.q.trim() : ''
        return q ? { q } : {}
      },
      component: ListPage,
    })
    const questionRoute = createRoute({
      getParentRoute: () => rootRoute,
      path: '/questions/$number',
      component: () => <p>question</p>,
    })
    const router = createRouter({
      routeTree: rootRoute.addChildren([listRoute, questionRoute]),
      history: createMemoryHistory({ initialEntries: ['/questions/list'] }),
      isServer: true,
    })
    await router.load()

    const html = renderToStaticMarkup(<RouterProvider router={router} />)
    const headerMatch = /<header\b[^>]*>([\s\S]*?)<\/header>/.exec(html)
    expect(headerMatch).not.toBeNull()
    const headerHtml = headerMatch![1]

    expect(headerHtml).toMatch(/^<h1\b[^>]*>100 سؤال في التاريخ<\/h1>/)
    expect(headerHtml).not.toContain('شاهد الحلقات')
    expect(headerHtml).not.toContain('href="/questions"')

    const wrapperMatch = /<div\b([^>]*)><form role="search"/.exec(html)
    expect(wrapperMatch).not.toBeNull()
    expect(wrapperMatch![1]).toContain('sticky')
    expect(wrapperMatch![1]).toContain('top-28')
    expect(wrapperMatch![1]).toContain('lg:top-16')
  })
})

function setInputValue(input: HTMLInputElement, value: string) {
  Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')?.set?.call(input, value)
  input.dispatchEvent(new Event('input', { bubbles: true }))
}

describe('TranscriptSearchBox', () => {
  test('renders accessible search input without text-xs, prefetches on focus, debounces, and clears', () => {
    vi.useFakeTimers()
    const onSearch = vi.fn()
    const onPrefetch = vi.fn()

    const el = mount(
      <TranscriptSearchBox
        query=""
        onSearch={onSearch}
        onPrefetch={onPrefetch}
        action="/questions/list"
        placeholder={content.questions.searchPlaceholder}
        label={content.transcriptSearch.label}
        clearLabel={content.transcriptSearch.clear}
      />,
    )

    const form = el.querySelector('form[role="search"]')
    const input = el.querySelector<HTMLInputElement>('input[name="q"]')!
    expect(form).not.toBeNull()
    expect(input.className).not.toContain('text-xs')

    act(() => {
      input.focus()
    })
    expect(onPrefetch).toHaveBeenCalledTimes(1)

    act(() => {
      setInputValue(input, 'الأندلس')
    })
    expect(onSearch).not.toHaveBeenCalled()

    act(() => {
      vi.advanceTimersByTime(250)
    })
    expect(onSearch).toHaveBeenCalledWith('الأندلس')

    act(() => {
      input.dispatchEvent(
        new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true }),
      )
    })
    expect(onSearch).toHaveBeenLastCalledWith('')
    expect(input.value).toBe('')

    act(() => {
      setInputValue(input, 'بوبر')
    })
    const clearButton = el.querySelector<HTMLButtonElement>(
      `button[aria-label="${content.transcriptSearch.clear}"]`,
    )
    expect(clearButton).not.toBeNull()

    act(() => {
      clearButton!.click()
    })
    expect(onSearch).toHaveBeenLastCalledWith('')
    expect(input.value).toBe('')
    expect(document.activeElement).toBe(input)
  })
})

describe('TranscriptSearchResults', () => {
  test('renders loading, error with retry, and empty states without dot dividers or side borders', async () => {
    const loadingHtml = await renderWithRouter(
      <TranscriptSearchResults
        status="loading"
        query="بوبر"
        result={null}
        resolveItem={makeMeta}
        itemCountForms={content.questions.questionCountForms}
        onRetry={() => {}}
      />,
    )
    expect(loadingHtml).toContain('role="status"')
    expect(loadingHtml).toContain(content.transcriptSearch.loading)
    expect(loadingHtml).not.toMatch(/[·•∙⋅]/)
    expect(loadingHtml).not.toMatch(/border-(?:s|r|inline-start)-/)

    const onRetry = vi.fn()
    const errorEl = await mountWithRouter(
      <TranscriptSearchResults
        status="error"
        query="بوبر"
        result={null}
        resolveItem={makeMeta}
        itemCountForms={content.questions.questionCountForms}
        onRetry={onRetry}
      />,
    )
    expect(errorEl.querySelector('[role="alert"]')?.textContent).toContain(
      content.transcriptSearch.error,
    )
    act(() => {
      errorEl.querySelector('button')?.click()
    })
    expect(onRetry).toHaveBeenCalledTimes(1)

    const emptyHtml = await renderWithRouter(
      <TranscriptSearchResults
        status="ready"
        query="غيرموجود"
        result={{ words: ['غيرموجود'], documents: [], totalDocuments: 0, totalMatches: 0 }}
        resolveItem={makeMeta}
        itemCountForms={content.questions.questionCountForms}
        onRetry={() => {}}
      />,
    )
    expect(emptyHtml).toContain(content.transcriptSearch.noResults)
    expect(emptyHtml).not.toMatch(/[·•∙⋅]/)
  })

  test('renders highlighted hits, pluralized summary, deep links, expand toggle, and pagination', async () => {
    const docs = Array.from({ length: 22 }, (_, i) => ({
      id: i + 1,
      cues:
        i === 0
          ? [
              { seconds: 100, text: 'ذكر التاريخ الأول' },
              { seconds: 130, text: 'ذكر التاريخ الثاني' },
              { seconds: 160, text: 'ذكر التاريخ الثالث' },
              { seconds: 190, text: 'ذكر التاريخ الرابع' },
            ]
          : [{ seconds: 200 + i, text: 'ذكر التاريخ هنا' }],
    }))
    const result = searchTranscripts(createTranscriptSearchIndex(docs), 'التاريخ')

    const el = await mountWithRouter(
      <TranscriptSearchResults
        status="ready"
        query="التاريخ"
        result={result}
        resolveItem={makeMeta}
        itemCountForms={content.questions.questionCountForms}
        onRetry={() => {}}
      />,
    )

    const html = el.innerHTML
    expect(html).not.toMatch(/[·•∙⋅]/)
    expect(html).not.toMatch(/border-(?:s|r|inline-start)-/)
    expect(html).toContain(
      fill(content.transcriptSearch.resultsSummary, {
        matches: formatArabicCount(25, content.transcriptSearch.matchCountForms),
        items: formatArabicCount(22, content.questions.questionCountForms),
      }),
    )
    expect(html).toContain('href="/questions/1?t=100"')
    expect(el.querySelectorAll('mark').length).toBeGreaterThan(0)

    const expandButton = el.querySelector<HTMLButtonElement>('button[aria-expanded]')!
    expect(expandButton.getAttribute('aria-expanded')).toBe('false')
    expect(el.innerHTML).not.toContain('الرابع')
    expect(el.innerHTML).not.toContain('href="/questions/1?t=190"')

    act(() => {
      expandButton.click()
    })
    expect(expandButton.getAttribute('aria-expanded')).toBe('true')
    expect(el.innerHTML).toContain('href="/questions/1?t=190"')

    const showMoreButton = [...el.querySelectorAll('button')].find((b) =>
      b.textContent?.includes('عرض المزيد'),
    )!
    expect(showMoreButton.textContent).toContain('20')
    expect(showMoreButton.textContent).toContain('22')

    act(() => {
      showMoreButton.click()
    })
    expect(el.innerHTML).toContain('href="/questions/22?t=221"')
  })
})

describe('useTranscriptSearch', () => {
  test('prefetches, loads lazily on query, recovers on retry, and uses cache', async () => {
    const payload = serializeTranscriptIndex([
      { id: 1, cues: [{ seconds: 50, text: 'كارل بوبر في الفلسفة' }] },
    ])
    const fetchMock = vi
      .fn<typeof fetch>()
      .mockResolvedValueOnce(new Response('err', { status: 500 }))
      .mockResolvedValue(new Response(JSON.stringify(payload), { status: 200 }))
    vi.stubGlobal('fetch', fetchMock)

    let latest: ReturnType<typeof useTranscriptSearch> | null = null
    function Harness({ query, indexUrl }: { query: string; indexUrl: string }) {
      latest = useTranscriptSearch({ indexUrl, query })
      return <div>{latest.status}</div>
    }

    const url = '/transcripts/hook-test.json'
    mount(<Harness query="" indexUrl={url} />)
    expect(latest!.status).toBe('idle')

    await act(async () => {
      latest!.prefetch()
      await Promise.resolve()
      await Promise.resolve()
    })
    // Failed background prefetch stays idle when query is empty.
    expect(latest!.status).toBe('idle')
    expect(fetchMock).toHaveBeenCalledTimes(1)

    await act(async () => {
      root?.render(<Harness query="بوبر" indexUrl={url} />)
      await Promise.resolve()
      await Promise.resolve()
    })
    expect(fetchMock).toHaveBeenCalledTimes(2)
    expect(latest!.status).toBe('ready')
    expect(latest!.result?.documents[0]?.id).toBe(1)

    const failingUrl = '/transcripts/hook-fail.json'
    fetchMock.mockResolvedValueOnce(new Response('err', { status: 500 }))
    await act(async () => {
      root?.render(<Harness query="بوبر" indexUrl={failingUrl} />)
      await Promise.resolve()
      await Promise.resolve()
    })
    expect(latest!.status).toBe('error')

    fetchMock.mockResolvedValueOnce(new Response(JSON.stringify(payload), { status: 200 }))
    await act(async () => {
      latest!.retry()
      await Promise.resolve()
      await Promise.resolve()
    })
    expect(latest!.status).toBe('ready')
  })
})

describe('WriteUpArticle deep-link player start', () => {
  test('starts YouTube iframe at initialTime when facade button is clicked', () => {
    const el = mount(
      <WriteUpArticle
        writeUp={{
          videoId: 'LZtxtXkS9Mw',
          start: 506,
          question: 'كيف نثق بالتاريخ؟',
          summary: 'ملخص قصير.',
          sections: [],
          takeaways: [],
          books: [],
          citations: [],
        }}
        label="السؤال 1"
        copy={content.questions}
        transcript={{ episode: 1, start: 506, sliceEnd: 1607 }}
        initialTime={540}
      />,
    )

    const playButton = el.querySelector<HTMLButtonElement>(
      'section[aria-labelledby="watch"] button',
    )
    expect(playButton).not.toBeNull()
    act(() => {
      playButton!.click()
    })

    const iframe = el.querySelector('iframe')
    expect(iframe?.getAttribute('src')).toBe(
      'https://www.youtube-nocookie.com/embed/LZtxtXkS9Mw?autoplay=1&start=540',
    )
  })
})

describe('SeriesPage header actions', () => {
  test('renders a primary CTA to /questions/list and a ghost YouTube playlist button', async () => {
    const SeriesPage = QuestionsIndexRoute.options.component!
    const rootRoute = createRootRoute()
    const indexRoute = createRoute({
      getParentRoute: () => rootRoute,
      path: '/questions',
      component: SeriesPage,
    })
    const listRoute = createRoute({
      getParentRoute: () => rootRoute,
      path: '/questions/list',
      component: () => <p>list</p>,
    })
    const router = createRouter({
      routeTree: rootRoute.addChildren([indexRoute, listRoute]),
      history: createMemoryHistory({ initialEntries: ['/questions'] }),
      isServer: true,
    })
    await router.load()

    const html = renderToStaticMarkup(<RouterProvider router={router} />)
    const headerMatch = /<header\b[^>]*>([\s\S]*?)<\/header>/.exec(html)
    expect(headerMatch).not.toBeNull()
    const headerHtml = headerMatch![1]

    expect(headerHtml).not.toMatch(/[·•∙⋅]/)

    const anchors = headerHtml.match(/<a\b[^>]*>[\s\S]*?<\/a>/g) ?? []
    expect(anchors).toHaveLength(2)

    expect(anchors[0]).toContain('data-slot="button"')
    expect(anchors[0]).toContain('bg-primary')
    expect(anchors[0]).toContain('href="/questions/list"')
    expect(anchors[0]).toContain(content.podcast.readQuestions)

    expect(anchors[1]).toContain('data-slot="button"')
    expect(anchors[1]).toContain('hover:bg-muted')
    expect(anchors[1]).not.toContain('bg-primary')
    expect(anchors[1]).toContain(
      `href="https://www.youtube.com/playlist?list=${podcast.playlistId}"`,
    )
    expect(anchors[1]).toContain(content.podcast.playlist)
  })
})

describe('SiraPage transcript search', () => {
  test('renders a sticky search box and swaps the lesson list for results when q is set', async () => {
    const SiraPage = SiraIndexRoute.options.component!
    const rootRoute = createRootRoute()
    const indexRoute = createRoute({
      getParentRoute: () => rootRoute,
      path: '/sira',
      validateSearch: (search: Record<string, unknown>): { sort?: 'newest'; q?: string } => {
        const sort = search.sort === 'newest' ? 'newest' : undefined
        const q = typeof search.q === 'string' ? search.q.trim() : ''
        return {
          ...(sort ? { sort } : {}),
          ...(q ? { q } : {}),
        }
      },
      component: SiraPage,
    })
    const lessonRoute = createRoute({
      getParentRoute: () => rootRoute,
      path: '/sira/$number',
      component: () => <p>lesson</p>,
    })
    const router = createRouter({
      routeTree: rootRoute.addChildren([indexRoute, lessonRoute]),
      history: createMemoryHistory({ initialEntries: ['/sira'] }),
      isServer: true,
    })
    await router.load()

    const html = renderToStaticMarkup(<RouterProvider router={router} />)
    expect(html).toContain('form role="search"')
    expect(html).toContain(content.sira.searchPlaceholder)
    expect(html).toContain(content.sira.watchSeries)
    expect(html).toContain(content.sira.sortOldest)
    const wrapperMatch = /<div\b([^>]*)><form role="search"/.exec(html)
    expect(wrapperMatch).not.toBeNull()
    expect(wrapperMatch![1]).toContain('sticky')
    expect(wrapperMatch![1]).toContain('top-16')
    expect(html).not.toMatch(/[·•∙⋅]/)

    const searchRouter = createRouter({
      routeTree: rootRoute.addChildren([indexRoute, lessonRoute]),
      history: createMemoryHistory({ initialEntries: ['/sira?q=نسب'] }),
      isServer: true,
    })
    await searchRouter.load()
    const searchHtml = renderToStaticMarkup(<RouterProvider router={searchRouter} />)
    expect(searchHtml).toContain(content.transcriptSearch.loading)
    expect(searchHtml).not.toContain('ماذا نستفيد من حفظ نسب النبي')
  })
})
