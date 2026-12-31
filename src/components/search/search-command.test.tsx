import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, test } from 'vite-plus/test'

import { HighlightText, Snippet } from '@/components/search/search-command'
import { SearchEmptyView } from '@/components/search/search-empty-view'
import { SearchInitialView } from '@/components/search/search-initial-view'
import { SearchLoadingView } from '@/components/search/search-loading-view'
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { content } from '@/content'

describe('SearchCommand', () => {
  test('highlights diacriticized Arabic words inside mark tags without splitting combining marks', () => {
    const sample = 'نحن نرى الواقع يُزوَّر أمام أعيننا وكان عليٌّ حاضرًا'
    const words = ['يزور', 'علي']

    const highlighted = renderToStaticMarkup(<HighlightText text={sample} words={words} />)
    expect(highlighted).toContain('bg-highlight')
    expect(highlighted).toContain('rounded-[3px]')
    expect(highlighted).toContain('text-highlight-foreground')
    expect(highlighted).not.toContain('text-primary')
    expect(highlighted).toContain('>يُزوَّر</mark>')
    expect(highlighted).toContain('>عليٌّ</mark>')

    const snippet = renderToStaticMarkup(<Snippet text={sample} words={words} />)
    expect(snippet).toContain('>يُزوَّر</mark>')
    expect(snippet).toContain('>عليٌّ</mark>')
  })

  test('uses one videos tab label and contains no dot dividers', () => {
    expect(content.search.videos).toBeTruthy()
    expect(content.search.noVideos).toBeTruthy()
    const strings = Object.values(content.search).flatMap((value) =>
      Array.isArray(value) ? value : [value],
    )
    for (const value of strings) {
      expect(value).not.toMatch(/[·•∙⋅]/)
    }
  })

  test('renders the Islamic-history initial view with Shamsa, epigraph, hint, and suggestion buttons', () => {
    const html = renderToStaticMarkup(<SearchInitialView onSelect={() => {}} />)

    expect(html).toMatch(/<svg[^>]*aria-hidden="true"/)
    expect(html).toContain(content.search.epigraph)
    expect(html).toContain(content.search.epigraphSource)
    expect(html).toContain(content.search.suggestionsLabel)
    expect(html).toContain(content.search.hint)
    for (const term of content.search.suggestions) {
      expect(html).toMatch(new RegExp(`<button[^>]*>${term}</button>`))
    }
    expect(html).not.toMatch(/[·•∙⋅]/)
  })

  test('renders the all-zero empty view with BrassLens, message, and hint without a clear button', () => {
    const html = renderToStaticMarkup(
      <SearchEmptyView tab="books" otherTabs={[]} onSwitchTab={() => {}} />,
    )

    expect(html).toMatch(/<svg[^>]*aria-hidden="true"/)
    expect(html).toContain(content.search.noResults)
    expect(html).toContain(content.search.noResultsHint)
    expect(html).not.toContain('<button')
    expect(html).not.toMatch(/[·•∙⋅]/)
  })

  test('renders the empty-tab view with other-tab match buttons and counts', () => {
    const html = renderToStaticMarkup(
      <SearchEmptyView
        tab="books"
        otherTabs={[
          { tab: 'posts', count: 12 },
          { tab: 'videos', count: 3 },
        ]}
        onSwitchTab={() => {}}
      />,
    )

    expect(html).toContain(content.search.noBooks)
    expect(html).toContain(content.search.otherTabsHint)
    expect(html).not.toContain(content.search.noResults)
    expect(html).toMatch(/<button[^>]*>.*المقالات.*12.*<\/button>/)
    expect(html).toMatch(/<button[^>]*>.*المرئيات.*3.*<\/button>/)
    expect(html).not.toMatch(/[·•∙⋅]/)
  })

  test('renders tab-aware loading skeletons with screen-reader status and no dot dividers', () => {
    for (const tab of ['books', 'posts', 'videos'] as const) {
      const html = renderToStaticMarkup(<SearchLoadingView tab={tab} />)

      expect(html).toContain('role="status"')
      expect(html).toContain(`class="sr-only">${content.search.loading}</span>`)
      expect(html).toMatch(/aria-hidden="true".*data-slot="skeleton"/)
      expect(html).not.toMatch(/[·•∙⋅]/)
    }
  })

  test('renders a sliding tab indicator inside TabsList', () => {
    const html = renderToStaticMarkup(
      <Tabs defaultValue="books">
        <TabsList>
          <TabsTrigger value="books">الكتب</TabsTrigger>
          <TabsTrigger value="videos">المرئيات</TabsTrigger>
        </TabsList>
      </Tabs>,
    )

    expect(html).toContain('data-slot="tabs-indicator"')
  })
})
