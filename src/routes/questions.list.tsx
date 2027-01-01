import { createFileRoute, linkOptions, useNavigate } from '@tanstack/react-router'

import { AxisNav } from '@/components/questions/axis-nav'
import { QuestionList } from '@/components/questions/question-list'
import { TranscriptSearchBox } from '@/components/search/transcript-search-box'
import { TranscriptSearchResults } from '@/components/search/transcript-search-results'
import { NAV_URLS, QUESTIONS_LIST_URL } from '@/constants/urls'
import { content } from '@/content'
import { useTranscriptSearch } from '@/hooks/use-transcript-search'
import { fill } from '@/lib/format'
import { QUESTIONS, type QuestionSummary } from '@/lib/podcast-questions'
import { breadcrumbLd, seo } from '@/lib/seo'
import {
  MAX_TRANSCRIPT_QUERY_LENGTH,
  QUESTIONS_TRANSCRIPT_INDEX_URL,
} from '@/lib/transcript-search'

const t = content.questions
const questionsByNumber = new Map<number, QuestionSummary>(QUESTIONS.map((q) => [q.number, q]))

function resolveQuestionItem(id: number) {
  const item = questionsByNumber.get(id)
  if (!item) return undefined
  return {
    number: item.number,
    label: fill(t.questionLabel, { number: item.number }),
    title: item.question,
    meta: item.axis,
    itemLink: linkOptions({
      to: '/questions/$number',
      params: { number: String(item.number) },
    }),
    cueLink: (seconds: number) =>
      linkOptions({
        to: '/questions/$number',
        params: { number: String(item.number) },
        search: { t: seconds },
      }),
  }
}

export const Route = createFileRoute('/questions/list')({
  validateSearch: (search: Record<string, unknown>): { q?: string } => {
    const q =
      typeof search.q === 'string' ? search.q.trim().slice(0, MAX_TRANSCRIPT_QUERY_LENGTH) : ''
    return q ? { q } : {}
  },
  head: ({ match }) => {
    const tags = seo({
      title: `${t.title}: ${t.listTitle}`,
      description: t.description,
      path: QUESTIONS_LIST_URL,
      jsonLd: [
        breadcrumbLd([
          [content.breadcrumb.home, '/'],
          [t.title, NAV_URLS.questions],
          [t.listTitle, QUESTIONS_LIST_URL],
        ]),
      ],
    })
    if (match.search.q) tags.meta.push({ name: 'robots', content: 'noindex, follow' })
    return tags
  },
  component: QuestionListPage,
})

function QuestionListPage() {
  const { q = '' } = Route.useSearch()
  const navigate = useNavigate({ from: Route.fullPath })
  const hasQuery = Boolean(q)
  const { status, result, prefetch, retry } = useTranscriptSearch({
    indexUrl: QUESTIONS_TRANSCRIPT_INDEX_URL,
    query: q,
  })

  return (
    <div className="mx-auto max-w-6xl px-4 py-12 lg:grid lg:grid-cols-[16rem_minmax(0,1fr)] lg:gap-12">
      <AxisNav spy activeSearch={hasQuery} />
      <div className="max-w-4xl min-w-0">
        <header className="mb-5">
          <h1 className="text-3xl font-semibold text-primary sm:text-4xl">{t.title}</h1>
          <p className="mt-3 max-w-3xl text-lg leading-relaxed text-muted-foreground sm:text-xl">
            {t.intro}
          </p>
        </header>

        <div className="sticky top-28 z-20 -mx-4 mb-6 bg-background/90 px-4 py-3 backdrop-blur lg:top-16 lg:mx-0 lg:px-0">
          <TranscriptSearchBox
            query={q}
            onSearch={(next) =>
              navigate({
                search: { q: next || undefined },
                replace: true,
                resetScroll: false,
              })
            }
            onPrefetch={prefetch}
            action={QUESTIONS_LIST_URL}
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
            resolveItem={resolveQuestionItem}
            itemCountForms={t.questionCountForms}
            onRetry={retry}
          />
        ) : (
          <QuestionList />
        )}
      </div>
    </div>
  )
}
