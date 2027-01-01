import { Link, createFileRoute, linkOptions, notFound } from '@tanstack/react-router'

import { LessonNav } from '@/components/questions/lesson-nav'
import { WriteUpArticle, WriteUpPager } from '@/components/questions/write-up'
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from '@/components/ui/breadcrumb'
import { NAV_URLS, siraPath } from '@/constants/urls'
import { content } from '@/content'
import { fill } from '@/lib/format'
import { PERSON_ID, WEBSITE_ID, absoluteUrl, breadcrumbLd, seo } from '@/lib/seo'
import type { Lesson, LessonLink } from '@/lib/sira-lessons'

const t = content.sira

export const Route = createFileRoute('/sira/$number')({
  validateSearch: (search: Record<string, unknown>): { t?: number } => {
    const raw = Number(search.t)
    return Number.isFinite(raw) && raw >= 0 ? { t: Math.floor(raw) } : {}
  },
  loader: async ({ params }) => {
    if (!/^\d+$/.test(params.number)) throw notFound()
    // Imported here, not at the top, so the lesson index stays out of the entry chunk.
    const { findLesson } = await import('@/lib/sira-lessons')
    const found = await findLesson(Number(params.number))
    if (!found) throw notFound()
    return found
  },
  head: ({ loaderData }) => (loaderData ? lessonSeo(loaderData.lesson) : {}),
  component: LessonPage,
})

/** The same tags as a podcast question's page (see `questionSeo`), but marked as a summary of the video. */
function lessonSeo(l: Lesson) {
  const path = siraPath(l.number)
  const image = `https://i.ytimg.com/vi/${l.videoId}/hqdefault.jpg`
  return seo({
    title: `${l.question} | ${t.title}`,
    description: l.summary,
    path,
    type: 'article',
    image: { url: image, width: 480, height: 360, alt: l.question },
    jsonLd: [
      {
        '@type': 'Article',
        headline: l.question,
        description: l.summary,
        url: absoluteUrl(path),
        mainEntityOfPage: absoluteUrl(path),
        inLanguage: 'ar',
        image,
        articleSection: t.title,
        // A summary of his lesson, not his own text, so he is not given as its author.
        isBasedOn: `https://www.youtube.com/watch?v=${l.videoId}`,
        publisher: { '@id': PERSON_ID },
        isPartOf: { '@id': WEBSITE_ID },
      },
      breadcrumbLd([
        [content.breadcrumb.home, '/'],
        [t.title, NAV_URLS.sira],
        [fill(t.lessonLabel, { number: l.number }), path],
      ]),
    ],
  })
}

function LessonPage() {
  const { lesson, prev, next, transcript } = Route.useLoaderData()
  const { t: startAt } = Route.useSearch()
  const label = fill(t.lessonLabel, { number: lesson.number })

  return (
    <div className="mx-auto max-w-6xl px-4 py-12 lg:grid lg:grid-cols-[16rem_minmax(0,1fr)] lg:grid-rows-[auto_1fr] lg:gap-x-12">
      <Breadcrumb aria-label={content.breadcrumb.label} className="mb-3 lg:col-start-2 lg:mb-0">
        <BreadcrumbList>
          <BreadcrumbItem>
            <BreadcrumbLink render={<Link to="/" />}>{content.breadcrumb.home}</BreadcrumbLink>
          </BreadcrumbItem>
          <BreadcrumbSeparator />
          <BreadcrumbItem>
            <BreadcrumbLink render={<Link to="/sira" />}>{t.title}</BreadcrumbLink>
          </BreadcrumbItem>
          <BreadcrumbSeparator />
          <BreadcrumbItem>
            <BreadcrumbPage>{label}</BreadcrumbPage>
          </BreadcrumbItem>
        </BreadcrumbList>
      </Breadcrumb>
      <LessonNav lesson={lesson.number} />
      <div className="max-w-3xl min-w-0 lg:col-start-2">
        <WriteUpArticle
          key={`${lesson.number}-${startAt ?? ''}`}
          writeUp={lesson}
          label={label}
          copy={t}
          hideWatchHeading
          transcript={transcript}
          initialTime={startAt}
        />

        <WriteUpPager
          label={t.title}
          prev={prev && neighbour(prev, t.prevLesson)}
          next={next && neighbour(next, t.nextLesson)}
          all={{ link: { to: '/sira' }, label: t.allLessons }}
        />
      </div>
    </div>
  )
}

function neighbour(l: LessonLink, label: string) {
  return {
    link: linkOptions({ to: '/sira/$number', params: { number: String(l.number) } }),
    label,
    title: l.question,
  }
}
