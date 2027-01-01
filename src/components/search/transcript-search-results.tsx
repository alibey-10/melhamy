import { useState } from 'react'
import { Link, type LinkProps } from '@tanstack/react-router'

import { HighlightText } from '@/components/search/highlight-text'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { content } from '@/content'
import type { TranscriptSearchStatus } from '@/hooks/use-transcript-search'
import { fill, formatArabicCount, type ArabicCountForms } from '@/lib/format'
import { formatTime } from '@/lib/podcast-transcript'
import type { TranscriptSearchResult } from '@/lib/transcript-search'

const t = content.transcriptSearch

const INITIAL_HITS_PER_DOC = 3
const DOCS_PER_PAGE = 20

export type TranscriptSearchItemMeta = {
  number: number
  label: string
  title: string
  meta?: string
  itemLink: LinkProps
  cueLink: (seconds: number) => LinkProps
}

export type TranscriptSearchResultsProps = {
  status: TranscriptSearchStatus
  query: string
  result: TranscriptSearchResult | null
  resolveItem: (id: number) => TranscriptSearchItemMeta | undefined
  itemCountForms: ArabicCountForms
  onRetry: () => void
}

export function TranscriptSearchResults({
  status,
  query,
  result,
  resolveItem,
  itemCountForms,
  onRetry,
}: TranscriptSearchResultsProps) {
  const [pagination, setPagination] = useState<{ query: string; count: number }>({
    query,
    count: DOCS_PER_PAGE,
  })
  const [expanded, setExpanded] = useState<{ query: string; ids: number[] }>({
    query,
    ids: [],
  })

  const shownDocs = pagination.query === query ? pagination.count : DOCS_PER_PAGE
  const expandedIds = expanded.query === query ? expanded.ids : []

  if (status === 'loading' || status === 'idle') {
    return (
      <div role="status" className="flex flex-col gap-4">
        <span className="sr-only">{t.loading}</span>
        {Array.from({ length: 3 }, (_, index) => (
          <div
            key={index}
            aria-hidden="true"
            className="flex flex-col gap-3 rounded-xl border border-border bg-card p-5"
          >
            <Skeleton className="h-6 w-3/4" />
            <Skeleton className="h-4 w-1/3" />
            <div className="mt-1 flex flex-col gap-2">
              <Skeleton className="h-10 w-full" />
              <Skeleton className="h-10 w-11/12" />
            </div>
          </div>
        ))}
      </div>
    )
  }

  if (status === 'error') {
    return (
      <div
        role="alert"
        className="flex flex-col items-center gap-3 rounded-xl border border-border bg-card px-6 py-10 text-center text-muted-foreground"
      >
        <p>{t.error}</p>
        <Button variant="outline" size="sm" onClick={onRetry}>
          {t.retry}
        </Button>
      </div>
    )
  }

  if (!result || result.totalDocuments === 0) {
    return (
      <div className="rounded-xl border border-border bg-card px-6 py-10 text-center">
        <p className="text-lg font-medium text-foreground">{t.noResults}</p>
        <p className="mt-1 text-sm text-muted-foreground">{t.noResultsHint}</p>
      </div>
    )
  }

  const resolvedDocs = result.documents
    .map((doc) => {
      const meta = resolveItem(doc.id)
      return meta ? { doc, meta } : null
    })
    .filter((entry): entry is NonNullable<typeof entry> => entry !== null)

  if (resolvedDocs.length === 0) {
    return (
      <div className="rounded-xl border border-border bg-card px-6 py-10 text-center">
        <p className="text-lg font-medium text-foreground">{t.noResults}</p>
        <p className="mt-1 text-sm text-muted-foreground">{t.noResultsHint}</p>
      </div>
    )
  }

  const visibleDocs = resolvedDocs.slice(0, shownDocs)
  const totalMatches = resolvedDocs.reduce((sum, entry) => sum + entry.doc.matchCount, 0)

  function toggleExpanded(id: number) {
    setExpanded((prev) => {
      const current = prev.query === query ? prev.ids : []
      const next = current.includes(id)
        ? current.filter((itemId) => itemId !== id)
        : [...current, id]
      return { query, ids: next }
    })
  }

  return (
    <div>
      <p className="mb-5 text-sm text-muted-foreground" aria-live="polite">
        {fill(t.resultsSummary, {
          matches: formatArabicCount(totalMatches, t.matchCountForms),
          items: formatArabicCount(resolvedDocs.length, itemCountForms),
        })}
      </p>

      <ol className="flex flex-col gap-4">
        {visibleDocs.map(({ doc, meta }) => {
          const isExpanded = expandedIds.includes(doc.id)
          const hasMoreHits = doc.hits.length > INITIAL_HITS_PER_DOC
          const shownHits = isExpanded ? doc.hits : doc.hits.slice(0, INITIAL_HITS_PER_DOC)

          return (
            <li key={doc.id} className="rounded-xl border border-border bg-card p-5">
              <div className="flex flex-col gap-1">
                <Link
                  {...meta.itemLink}
                  className="flex items-baseline gap-3 text-xl leading-snug font-semibold text-foreground transition-colors outline-none hover:text-primary focus-visible:ring-3 focus-visible:ring-ring/50"
                >
                  <span
                    aria-hidden="true"
                    className="shrink-0 font-heading text-lg font-semibold text-copper tabular-nums"
                  >
                    {meta.number}
                  </span>
                  <span className="min-w-0">
                    <span className="sr-only">{meta.label}: </span>
                    {meta.title}
                  </span>
                </Link>

                <p className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-muted-foreground">
                  {meta.meta ? <span>{meta.meta}</span> : null}
                  <span className="font-medium text-copper">
                    {formatArabicCount(doc.matchCount, t.matchCountForms)}
                  </span>
                </p>
              </div>

              <ol className="mt-4 flex flex-col gap-1.5">
                {shownHits.map((hit, hitIndex) => {
                  const timeLabel = formatTime(hit.seconds)
                  return (
                    <li key={`${doc.id}-${hit.seconds}-${hitIndex}`}>
                      <Link
                        {...meta.cueLink(hit.seconds)}
                        className="group grid w-full grid-cols-[auto_minmax(0,1fr)] items-start gap-3 rounded-lg px-2 py-2 text-start transition-colors outline-none hover:bg-muted/60 focus-visible:ring-3 focus-visible:ring-ring/50"
                      >
                        <span
                          aria-hidden="true"
                          dir="ltr"
                          className="mt-0.5 inline-flex h-7 min-w-14 items-center justify-center rounded-md border border-border bg-background px-2 text-xs font-semibold text-primary tabular-nums transition-colors group-hover:border-primary/50 group-hover:bg-muted"
                        >
                          {timeLabel}
                        </span>
                        <span className="text-base leading-relaxed text-foreground">
                          <span className="sr-only">{fill(t.seekTo, { time: timeLabel })}: </span>
                          <HighlightText text={hit.snippet} words={result.words} />
                        </span>
                      </Link>
                    </li>
                  )
                })}
              </ol>

              {hasMoreHits ? (
                <button
                  type="button"
                  aria-expanded={isExpanded}
                  onClick={() => toggleExpanded(doc.id)}
                  className="mt-3 rounded-md px-2 py-1 text-sm font-medium text-primary transition-colors outline-none hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring/50"
                >
                  {isExpanded
                    ? t.showFewerMatches
                    : fill(t.showAllMatches, { count: doc.hits.length })}
                </button>
              ) : null}
            </li>
          )
        })}
      </ol>

      {resolvedDocs.length > shownDocs ? (
        <div className="mt-8 text-center">
          <Button
            variant="outline"
            size="lg"
            onClick={() =>
              setPagination({
                query,
                count: shownDocs + DOCS_PER_PAGE,
              })
            }
          >
            {fill(t.showMore, { shown: visibleDocs.length, total: resolvedDocs.length })}
          </Button>
        </div>
      ) : null}
    </div>
  )
}
