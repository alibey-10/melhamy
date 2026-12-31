import { createFileRoute, useNavigate } from '@tanstack/react-router'
import { HugeiconsIcon } from '@hugeicons/react'
import { YoutubeIcon } from '@hugeicons/core-free-icons'

import { LessonList, LessonSortControl } from '@/components/questions/lesson-list'
import { NAV_URLS, SIRA_PLAYLIST_URL } from '@/constants/urls'
import { content } from '@/content'
import { breadcrumbLd, seo } from '@/lib/seo'
import { LESSONS, parseSiraSort, type SiraSortParam } from '@/lib/sira-lessons'

const t = content.sira

export const Route = createFileRoute('/sira/')({
  validateSearch: (search: Record<string, unknown>): { sort?: SiraSortParam } => {
    const sort = parseSiraSort(search.sort)
    return sort ? { sort } : {}
  },
  head: () =>
    seo({
      title: t.title,
      description: t.description,
      path: NAV_URLS.sira,
      jsonLd: [
        breadcrumbLd([
          [content.breadcrumb.home, '/'],
          [t.title, NAV_URLS.sira],
        ]),
      ],
    }),
  component: SiraPage,
})

function SiraPage() {
  const { sort = 'oldest' } = Route.useSearch()
  const navigate = useNavigate({ from: Route.fullPath })

  return (
    <div className="mx-auto max-w-6xl px-4 py-12">
      <div className="max-w-4xl">
        <header className="mb-8">
          <h1 className="text-3xl font-semibold text-primary sm:text-4xl">{t.title}</h1>
          <p className="mt-3 max-w-3xl text-lg leading-relaxed text-muted-foreground sm:text-xl">
            {t.intro}
          </p>
          <div className="mt-5 flex flex-wrap items-center gap-x-5 gap-y-3">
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

        <LessonList lessons={LESSONS} sort={sort} />
      </div>
    </div>
  )
}
