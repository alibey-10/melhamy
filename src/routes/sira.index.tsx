import { createFileRoute, linkOptions } from '@tanstack/react-router'
import { HugeiconsIcon } from '@hugeicons/react'
import { YoutubeIcon } from '@hugeicons/core-free-icons'

import { WriteUpItem } from '@/components/questions/write-up-item'
import { NAV_URLS, SIRA_PLAYLIST_URL } from '@/constants/urls'
import { content } from '@/content'
import { fill } from '@/lib/format'
import { breadcrumbLd, seo } from '@/lib/seo'
import { LESSONS } from '@/lib/sira-lessons'

const t = content.sira

export const Route = createFileRoute('/sira/')({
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
  return (
    <div className="mx-auto max-w-6xl px-4 py-12">
      <div className="max-w-4xl">
        <header className="mb-10">
          <h1 className="text-3xl font-semibold text-primary sm:text-4xl">{t.title}</h1>
          <p className="mt-3 max-w-3xl text-lg leading-relaxed text-muted-foreground sm:text-xl">
            {t.intro}
          </p>
          <p className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2">
            <a
              href={SIRA_PLAYLIST_URL}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-2 font-medium text-primary hover:underline"
            >
              <HugeiconsIcon icon={YoutubeIcon} className="size-5" aria-hidden />
              {t.watchSeries}
            </a>
            <span className="text-sm text-muted-foreground">
              {fill(t.lessonsCount, { count: LESSONS.length })}
            </span>
          </p>
        </header>

        <ol className="divide-y divide-border border-y border-border">
          {LESSONS.map((l) => (
            <WriteUpItem
              key={l.number}
              link={linkOptions({ to: '/sira/$number', params: { number: String(l.number) } })}
              label={fill(t.lessonLabel, { number: l.number })}
              cta={t.readLesson}
              {...l}
            />
          ))}
        </ol>
      </div>
    </div>
  )
}
