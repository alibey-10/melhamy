import { useEffect, useRef, useState } from 'react'
import { useNavigate } from '@tanstack/react-router'
import { HugeiconsIcon, type IconSvgElement } from '@hugeicons/react'
import {
  ArrowDown01Icon,
  BookOpen01Icon,
  Cancel01Icon,
  File02Icon,
  PlayCircleIcon,
  SearchIcon,
} from '@hugeicons/core-free-icons'

import { BookCover } from '@/components/books/book-cover'
import { SearchEmptyView } from '@/components/search/search-empty-view'
import { SearchInitialView } from '@/components/search/search-initial-view'
import { SearchLoadingView } from '@/components/search/search-loading-view'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import {
  Command,
  CommandDialog,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
  CommandSeparator,
} from '@/components/ui/command'
import { InputGroupAddon, InputGroupButton } from '@/components/ui/input-group'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { YouTubeThumbnail } from '@/components/youtube-thumbnail'
import { content } from '@/content'
import { highlightPattern } from '@/lib/arabic-search'
import { fill, formatDate } from '@/lib/format'
import { type SearchKind, type SearchResults, searchContent, toWords } from '@/sanity/search'

const t = content.search

type SearchTab = 'books' | 'posts' | 'videos'

const TAB_ORDER: readonly SearchTab[] = ['books', 'posts', 'videos']

const TAB_ICONS: Record<SearchTab, IconSvgElement> = {
  books: BookOpen01Icon,
  posts: File02Icon,
  videos: PlayCircleIcon,
}

/** Wait this long after the last keystroke before querying. */
const DEBOUNCE_MS = 250

function tabHits(results: SearchResults, tab: SearchTab): number {
  return tab === 'videos' ? results.questions.length + results.sira.length : results[tab].length
}

function tabTotal(results: SearchResults, tab: SearchTab): number {
  return tab === 'videos' ? results.totals.questions + results.totals.sira : results.totals[tab]
}

/** Header search button plus a ⌘K / Ctrl+K palette across books, articles, and video series. */
export function SearchCommand() {
  const navigate = useNavigate()
  const [open, setOpen] = useState(false)
  const [query, setQuery] = useState('')
  const [tab, setTab] = useState<SearchTab>('books')
  const [results, setResults] = useState<SearchResults | null>(null)
  const [loading, setLoading] = useState(false)
  const [loadingMore, setLoadingMore] = useState<SearchKind | null>(null)
  const [failed, setFailed] = useState(false)
  // Only the latest search may update the results; slower earlier ones are dropped.
  const requestId = useRef(0)
  const inputRef = useRef<HTMLInputElement>(null)
  // The query the current results are for, so "show more" pages the same search.
  const [resultsQuery, setResultsQuery] = useState('')

  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if (event.key.toLowerCase() === 'k' && (event.metaKey || event.ctrlKey)) {
        event.preventDefault()
        setOpen((v) => !v)
      }
    }
    document.addEventListener('keydown', onKeyDown)
    return () => document.removeEventListener('keydown', onKeyDown)
  }, [])

  useEffect(() => {
    const trimmed = query.trim()
    const id = ++requestId.current
    setLoadingMore(null)
    if (!trimmed) {
      setResults(null)
      setLoading(false)
      setFailed(false)
      return
    }
    setLoading(true)
    setFailed(false)
    const timer = setTimeout(async () => {
      try {
        const next = await searchContent({ data: { query: trimmed } })
        if (id !== requestId.current) return
        setResultsQuery(trimmed)
        setResults(next)
        setFailed(false)
        // Show the first tab with matches rather than leaving the user on an empty one.
        setTab((current) =>
          tabHits(next, current) === 0
            ? (TAB_ORDER.find((candidate) => tabHits(next, candidate) > 0) ?? current)
            : current,
        )
      } catch {
        if (id === requestId.current) setFailed(true)
      } finally {
        if (id === requestId.current) setLoading(false)
      }
    }, DEBOUNCE_MS)
    return () => clearTimeout(timer)
  }, [query])

  async function loadMore(kind: SearchKind) {
    if (!results || loadingMore) return
    const id = requestId.current
    setLoadingMore(kind)
    try {
      const page = await searchContent({
        data: { query: resultsQuery, kind, offset: results[kind].length },
      })
      if (id !== requestId.current) return
      setResults((current) => {
        if (!current) return current
        switch (kind) {
          case 'books':
            return { ...current, books: [...current.books, ...page.books] }
          case 'posts':
            return { ...current, posts: [...current.posts, ...page.posts] }
          case 'questions':
            return { ...current, questions: [...current.questions, ...page.questions] }
          case 'sira':
            return { ...current, sira: [...current.sira, ...page.sira] }
        }
      })
    } catch {
      // Leave the item in place so the reader can try again.
    } finally {
      if (id === requestId.current) setLoadingMore(null)
    }
  }

  function closeAndReset() {
    setOpen(false)
    setQuery('')
  }

  function go(to: '/books/$slug' | '/blog/$slug', slug: string) {
    closeAndReset()
    void navigate({ to, params: { slug } })
  }

  function goSeries(to: '/questions/$number' | '/sira/$number', number: number) {
    closeAndReset()
    void navigate({ to, params: { number: String(number) } })
  }

  function selectSuggestion(term: string) {
    setQuery(term)
    inputRef.current?.focus()
  }

  function clearSearch() {
    setQuery('')
    inputRef.current?.focus()
  }

  function switchTab(nextTab: SearchTab) {
    setTab(nextTab)
    inputRef.current?.focus()
  }

  function renderEmpty() {
    if (!hasQuery) return <SearchInitialView onSelect={selectSuggestion} />
    if (failed) return t.error
    return <SearchEmptyView tab={tab} otherTabs={otherTabs} onSwitchTab={switchTab} />
  }

  function moreItem(kind: SearchKind) {
    if (!results) return null
    const remaining = results.totals[kind] - results[kind].length
    if (remaining <= 0) return null
    return (
      <CommandItem
        value={`more-${kind}`}
        onSelect={() => void loadMore(kind)}
        disabled={loadingMore === kind}
        className="justify-center"
      >
        <HugeiconsIcon icon={ArrowDown01Icon} />
        <span className="text-muted-foreground">
          {loadingMore === kind ? t.loadingMore : fill(t.loadMore, { count: remaining })}
        </span>
      </CommandItem>
    )
  }

  const trimmedQuery = query.trim()
  const hasQuery = trimmedQuery.length > 0
  const pending = loading || !results || resultsQuery !== trimmedQuery
  const isPending = hasQuery && !failed && pending
  const visibleResults = hasQuery && !failed && !pending ? results : null
  const otherTabs = visibleResults
    ? TAB_ORDER.filter((candidate) => candidate !== tab)
        .map((candidate) => ({ tab: candidate, count: tabTotal(visibleResults, candidate) }))
        .filter((entry) => entry.count > 0)
    : []
  const words = toWords(resultsQuery)

  return (
    <>
      <Button
        variant="ghost"
        size="icon"
        title={`${t.open} (Ctrl+K)`}
        aria-label={t.open}
        aria-keyshortcuts="Control+K Meta+K"
        onClick={() => setOpen(true)}
      >
        <HugeiconsIcon icon={SearchIcon} />
      </Button>

      <CommandDialog
        open={open}
        onOpenChange={setOpen}
        title={t.title}
        description={t.description}
        className="sm:max-w-2xl"
      >
        <Command shouldFilter={false}>
          <CommandInput
            ref={inputRef}
            placeholder={t.placeholder}
            value={query}
            onValueChange={setQuery}
          >
            {query ? (
              <InputGroupAddon align="inline-end">
                <InputGroupButton size="icon-xs" aria-label={t.clearSearch} onClick={clearSearch}>
                  <HugeiconsIcon icon={Cancel01Icon} strokeWidth={2} />
                </InputGroupButton>
              </InputGroupAddon>
            ) : null}
          </CommandInput>
          <Tabs
            value={tab}
            onValueChange={(value) => setTab(value as SearchTab)}
            className="min-h-0 flex-1"
          >
            <div className="px-1 pt-2">
              <TabsList className="w-full">
                {TAB_ORDER.map((candidate) => (
                  <TabsTrigger key={candidate} value={candidate}>
                    <HugeiconsIcon icon={TAB_ICONS[candidate]} aria-hidden="true" />
                    {t[candidate]}
                    {visibleResults ? (
                      <Badge variant="secondary">{tabTotal(visibleResults, candidate)}</Badge>
                    ) : null}
                  </TabsTrigger>
                ))}
              </TabsList>
            </div>

            <CommandList className="max-h-none flex-1 sm:flex-none sm:h-[min(30rem,68svh)] sm:max-h-[min(30rem,68svh)]">
              {isPending ? (
                <SearchLoadingView tab={tab} />
              ) : (
                <CommandEmpty>
                  <div className="flex flex-col items-center justify-center sm:min-h-[min(27rem,calc(68svh_-_3rem))]">
                    {renderEmpty()}
                  </div>
                </CommandEmpty>
              )}

              <TabsContent value="books">
                {visibleResults?.books.length ? (
                  <CommandGroup>
                    {visibleResults.books.map((book) => (
                      <CommandItem
                        key={book._id}
                        value={`book-${book._id}`}
                        onSelect={() => go('/books/$slug', book.slug)}
                        className="items-start"
                      >
                        <BookCover
                          cover={book.cover}
                          width={36}
                          alt=""
                          placeholder=""
                          className="rounded-md"
                        />
                        <div className="flex min-w-0 flex-col gap-1">
                          <span className="font-medium">{book.title}</span>
                          {book.snippet ? <Snippet text={book.snippet} words={words} /> : null}
                        </div>
                      </CommandItem>
                    ))}
                    {moreItem('books')}
                  </CommandGroup>
                ) : null}
              </TabsContent>

              <TabsContent value="posts">
                {visibleResults?.posts.length ? (
                  <CommandGroup>
                    {visibleResults.posts.map((post) => (
                      <CommandItem
                        key={post._id}
                        value={`post-${post._id}`}
                        onSelect={() => go('/blog/$slug', post.slug)}
                      >
                        <div className="flex min-w-0 flex-col gap-1">
                          <span className="truncate font-medium">{post.title}</span>
                          {post.snippet ? <Snippet text={post.snippet} words={words} /> : null}
                          <time
                            dateTime={post.publishedAt}
                            className="text-xs text-muted-foreground"
                          >
                            {formatDate(post.publishedAt)}
                          </time>
                        </div>
                      </CommandItem>
                    ))}
                    {moreItem('posts')}
                  </CommandGroup>
                ) : null}
              </TabsContent>

              <TabsContent value="videos">
                {visibleResults?.questions.length ? (
                  <CommandGroup heading={content.questions.title}>
                    {visibleResults.questions.map((question) => (
                      <CommandItem
                        key={question.number}
                        value={`question-${question.number}`}
                        onSelect={() => goSeries('/questions/$number', question.number)}
                        className="items-start"
                      >
                        <div className="aspect-video w-24 shrink-0 overflow-hidden rounded-md bg-muted">
                          <YouTubeThumbnail
                            videoId={question.videoId}
                            alt=""
                            quality="sd"
                            loading="lazy"
                            decoding="async"
                            className="size-full object-cover"
                          />
                        </div>
                        <div className="flex min-w-0 flex-1 flex-col gap-1">
                          <span className="line-clamp-2 font-medium leading-snug">
                            <HighlightText text={question.question} words={words} />
                          </span>
                          <span className="flex flex-wrap items-center gap-x-3 text-xs text-muted-foreground">
                            <span className="font-semibold text-copper tabular-nums">
                              {fill(content.questions.questionLabel, { number: question.number })}
                            </span>
                            <span>
                              {fill(content.questions.questionAxis, { axis: question.axis })}
                            </span>
                          </span>
                        </div>
                      </CommandItem>
                    ))}
                    {moreItem('questions')}
                  </CommandGroup>
                ) : null}

                {visibleResults?.questions.length && visibleResults?.sira.length ? (
                  <CommandSeparator />
                ) : null}

                {visibleResults?.sira.length ? (
                  <CommandGroup heading={content.sira.title}>
                    {visibleResults.sira.map((lesson) => (
                      <CommandItem
                        key={lesson.number}
                        value={`sira-${lesson.number}`}
                        onSelect={() => goSeries('/sira/$number', lesson.number)}
                        className="items-start"
                      >
                        <div className="aspect-video w-24 shrink-0 overflow-hidden rounded-md bg-muted">
                          <YouTubeThumbnail
                            videoId={lesson.videoId}
                            alt=""
                            quality="sd"
                            loading="lazy"
                            decoding="async"
                            className="size-full object-cover"
                          />
                        </div>
                        <div className="flex min-w-0 flex-1 flex-col gap-1">
                          <span className="line-clamp-2 font-medium leading-snug">
                            <HighlightText text={lesson.question} words={words} />
                          </span>
                          <span className="text-xs font-semibold text-copper tabular-nums">
                            {fill(content.sira.lessonLabel, { number: lesson.number })}
                          </span>
                        </div>
                      </CommandItem>
                    ))}
                    {moreItem('sira')}
                  </CommandGroup>
                ) : null}
              </TabsContent>
            </CommandList>
          </Tabs>
        </Command>
      </CommandDialog>
    </>
  )
}

/** Text with the searched words emphasised. */
export function HighlightText({ text, words }: { text: string; words: string[] }) {
  const pattern = highlightPattern(words)
  const parts = pattern ? text.split(pattern) : [text]
  return (
    <>
      {parts.map((part, i) =>
        // `split` with a capture group puts the matches at odd indexes.
        i % 2 === 1 ? (
          <mark key={i} className="rounded-[3px] bg-highlight text-highlight-foreground">
            {part}
          </mark>
        ) : (
          part
        ),
      )}
    </>
  )
}

/** Two lines of matched text with the searched words emphasised. */
export function Snippet({ text, words }: { text: string; words: string[] }) {
  return (
    <p className="line-clamp-2 text-sm leading-relaxed text-muted-foreground">
      <HighlightText text={text} words={words} />
    </p>
  )
}
