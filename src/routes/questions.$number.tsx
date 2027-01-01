import { Link, createFileRoute, linkOptions, notFound } from '@tanstack/react-router'

import { AxisNav } from '@/components/questions/axis-nav'
import { WriteUpArticle, WriteUpPager } from '@/components/questions/write-up'
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from '@/components/ui/breadcrumb'
import { NAV_URLS, QUESTIONS_LIST_URL, questionPath } from '@/constants/urls'
import { content } from '@/content'
import { fill } from '@/lib/format'
import type { Question, QuestionLink } from '@/lib/podcast-questions'
import { PERSON_ID, WEBSITE_ID, absoluteUrl, breadcrumbLd, seo } from '@/lib/seo'

const t = content.questions

export const Route = createFileRoute('/questions/$number')({
  validateSearch: (search: Record<string, unknown>): { t?: number } => {
    const raw = Number(search.t)
    return Number.isFinite(raw) && raw >= 0 ? { t: Math.floor(raw) } : {}
  },
  loader: async ({ params }) => {
    if (!/^\d+$/.test(params.number)) throw notFound()
    // Imported here, not at the top, so the question index stays out of the entry chunk.
    const { findQuestion } = await import('@/lib/podcast-questions')
    const found = await findQuestion(Number(params.number))
    if (!found) throw notFound()
    return found
  },
  head: ({ loaderData }) => (loaderData ? questionSeo(loaderData.question) : {}),
  component: QuestionPage,
})

/**
 * Title, description, the episode's thumbnail as the social card, and Article structured
 * data. Not QAPage, which Google reserves for forums where visitors post answers, nor
 * FAQPage, which is for a list of questions: this is one written-up answer by the author.
 */
function questionSeo(q: Question) {
  const path = questionPath(q.number)
  const label = fill(t.questionLabel, { number: q.number })
  // `hqdefault` exists for every video; `maxresdefault` is missing for some episodes.
  const image = `https://i.ytimg.com/vi/${q.videoId}/hqdefault.jpg`
  return seo({
    title: q.question,
    description: q.summary,
    path,
    type: 'article',
    image: { url: image, width: 480, height: 360, alt: q.question },
    jsonLd: [
      {
        '@type': 'Article',
        headline: q.question,
        description: q.summary,
        url: absoluteUrl(path),
        mainEntityOfPage: absoluteUrl(path),
        inLanguage: 'ar',
        image,
        articleSection: t.title,
        author: { '@id': PERSON_ID, '@type': 'Person', name: content.site.name },
        publisher: { '@id': PERSON_ID },
        isPartOf: { '@id': WEBSITE_ID },
      },
      breadcrumbLd([
        [content.breadcrumb.home, '/'],
        [t.title, NAV_URLS.questions],
        [t.listTitle, QUESTIONS_LIST_URL],
        [label, path],
      ]),
    ],
  })
}

function QuestionPage() {
  const { question: q, prev, next, transcript } = Route.useLoaderData()
  const { t: startAt } = Route.useSearch()
  const label = fill(t.questionLabel, { number: q.number })

  return (
    <div className="mx-auto max-w-6xl px-4 py-12 lg:grid lg:grid-cols-[16rem_minmax(0,1fr)] lg:grid-rows-[auto_1fr] lg:gap-x-12">
      <Breadcrumb aria-label={content.breadcrumb.label} className="mb-3 lg:col-start-2 lg:mb-0">
        <BreadcrumbList>
          <BreadcrumbItem>
            <BreadcrumbLink render={<Link to="/" />}>{content.breadcrumb.home}</BreadcrumbLink>
          </BreadcrumbItem>
          <BreadcrumbSeparator />
          <BreadcrumbItem>
            <BreadcrumbLink render={<Link to="/questions" />}>{t.title}</BreadcrumbLink>
          </BreadcrumbItem>
          <BreadcrumbSeparator />
          <BreadcrumbItem>
            <BreadcrumbLink render={<Link to="/questions/list" />}>{t.listTitle}</BreadcrumbLink>
          </BreadcrumbItem>
          <BreadcrumbSeparator />
          <BreadcrumbItem>
            <BreadcrumbPage>{label}</BreadcrumbPage>
          </BreadcrumbItem>
        </BreadcrumbList>
      </Breadcrumb>
      <AxisNav question={q.number} />
      <div className="max-w-3xl min-w-0 lg:col-start-2">
        <WriteUpArticle
          key={`${q.number}-${startAt ?? ''}`}
          writeUp={q}
          label={label}
          copy={t}
          hideWatchHeading
          hideHeaderDivider
          hideSummaryBorder
          transcript={transcript}
          initialTime={startAt}
        />

        <WriteUpPager
          label={t.title}
          prev={prev && neighbour(prev, t.prevQuestion)}
          next={next && neighbour(next, t.nextQuestion)}
          all={{ link: { to: '/questions/list' }, label: t.allQuestions }}
        />
      </div>
    </div>
  )
}

function neighbour(q: QuestionLink, label: string) {
  return {
    link: linkOptions({ to: '/questions/$number', params: { number: String(q.number) } }),
    label,
    title: q.question,
  }
}
