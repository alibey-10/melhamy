import { createFileRoute, linkOptions, useNavigate } from '@tanstack/react-router'
import { HugeiconsIcon } from '@hugeicons/react'
import { YoutubeIcon } from '@hugeicons/core-free-icons'

import { LessonList, LessonSortControl } from '@/components/questions/lesson-list'
import { TranscriptSearchBox } from '@/components/search/transcript-search-box'
import { TranscriptSearchResults } from '@/components/search/transcript-search-results'
import { NAV_URLS, SIRA_PLAYLIST_URL } from '@/constants/urls'
import { content } from '@/content'
import { useTranscriptSearch } from '@/hooks/use-transcript-search'
import { fill } from '@/lib/format'
import { breadcrumbLd, seo } from '@/lib/seo'
import { LESSONS, parseSiraSort, type LessonSummary, type SiraSortParam } from '@/lib/sira-lessons'
import { MAX_TRANSCRIPT_QUERY_LENGTH, SIRA_TRANSCRIPT_INDEX_URL } from '@/lib/transcript-search'

const t = content.sira
const lessonsByNumber = new Map<number, LessonSummary>(
  LESSONS.map((lesson) => [lesson.number, lesson]),
)

function resolveLessonItem(id: number) {
  const item = lessonsByNumber.get(id)
  if (!item) return undefined
  return {
    number: item.number,
    label: fill(t.lessonLabel, { number: item.number }),
    title: item.question,
    itemLink: linkOptions({
      to: '/sira/$number',
      params: { number: String(item.number) },
    }),
    cueLink: (seconds: number) =>
      linkOptions({
        to: '/sira/$number',
        params: { number: String(item.number) },
        search: { t: seconds },
      }),
  }
}

export const Route = createFileRoute('/sira/')({
  validateSearch: (search: Record<string, unknown>): { sort?: SiraSortParam; q?: string } => {
    const sort = parseSiraSort(search.sort)
    const q =
      typeof search.q === 'string' ? search.q.trim().slice(0, MAX_TRANSCRIPT_QUERY_LENGTH) : ''
    return {
      ...(sort ? { sort } : {}),
      ...(q ? { q } : {}),
    }
  },
  head: ({ match }) => {
    const tags = seo({
      title: t.title,
      description: t.description,
      path: NAV_URLS.sira,
      jsonLd: [
        breadcrumbLd([
          [content.breadcrumb.home, '/'],
          [t.title, NAV_URLS.sira],
        ]),
      ],
    })
    if (match.search.q) tags.meta.push({ name: 'robots', content: 'noindex, follow' })
    return tags
  },
  component: SiraPage,
})

function SiraPage() {
  const { sort = 'oldest', q = '' } = Route.useSearch()
  const navigate = useNavigate({ from: Route.fullPath })
  const hasQuery = Boolean(q)
  const { status, result, prefetch, retry } = useTranscriptSearch({
    indexUrl: SIRA_TRANSCRIPT_INDEX_URL,
    query: q,
  })

  return (
    <div className="mx-auto max-w-6xl px-4 py-12">
      <div className="mx-auto max-w-4xl">
        <header className="mb-5">
          <h1 className="text-3xl font-semibold text-primary sm:text-4xl">{t.title}</h1>
          <p className="mt-3 max-w-3xl text-lg leading-relaxed text-muted-foreground sm:text-xl">
            {t.intro}
          </p>
          <div className="mt-5 flex flex-wrap items-center gap-x-5 gap-y-3">
            {hasQuery ? null : (
              <LessonSortControl
                sort={sort}
                onChange={(next) =>
                  navigate({
                    search: { sort: next === 'oldest' ? undefined : next },
                    replace: true,
                    resetScroll: false,
                  })
                }
              />
            )}
            <a
              href={SIRA_PLAYLIST_URL}
              target="_blank"
              rel="noreferrer"
              className="link-hover inline-flex items-center gap-2 font-medium text-primary"
            >
              <HugeiconsIcon icon={YoutubeIcon} className="size-5" aria-hidden />
              {t.watchSeries}
            </a>
          </div>
        </header>

        <div className="sticky top-16 z-20 -mx-4 mb-6 bg-background/90 px-4 py-3 backdrop-blur">
          <TranscriptSearchBox
            query={q}
            onSearch={(next) =>
              navigate({
                search: {
                  sort: sort === 'newest' ? 'newest' : undefined,
                  q: next || undefined,
                },
                replace: true,
                resetScroll: false,
              })
            }
            onPrefetch={prefetch}
            action={NAV_URLS.sira}
            placeholder={t.searchPlaceholder}
            label={content.transcriptSearch.label}
            clearLabel={content.transcriptSearch.clear}
          />
        </div>

        {hasQuery ? (
          <TranscriptSearchResults
            status={status}
            query={q}
            result={result}
            resolveItem={resolveLessonItem}
            itemCountForms={t.lessonCountForms}
            onRetry={retry}
          />
        ) : (
          <LessonList lessons={LESSONS} sort={sort} />
        )}
      </div>
    </div>
  )
}
