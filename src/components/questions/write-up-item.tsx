import { Link, type LinkProps } from '@tanstack/react-router'
import { HugeiconsIcon } from '@hugeicons/react'
import { ArrowLeft01Icon } from '@hugeicons/core-free-icons'

import { formatDate } from '@/lib/format'

/** One write-up in a series' list: its number, title and the start of its summary. */
export function WriteUpItem({
  link,
  number,
  label,
  published,
  question,
  summary,
  cta,
}: {
  link: LinkProps
  number: number
  /** Such as «السؤال 5», read out instead of the bare number. */
  label: string
  /** ISO 8601 publish timestamp, shown below the summary when valid. */
  published?: string
  question: string
  summary: string
  cta?: string
}) {
  const formattedDate =
    published && Number.isFinite(Date.parse(published)) ? formatDate(published) : null

  return (
    <li>
      <Link {...link} className="group flex gap-4 py-6 sm:gap-6">
        <span
          aria-hidden
          className="w-10 shrink-0 font-heading text-3xl leading-none font-semibold text-copper tabular-nums sm:w-14 sm:text-4xl"
        >
          {number}
        </span>
        <span className="flex min-w-0 flex-1 flex-col gap-2">
          <span className="text-xl leading-snug font-semibold group-hover:text-primary sm:text-2xl sm:leading-snug">
            <span className="sr-only">{label}: </span>
            {question}
          </span>
          <span className="line-clamp-2 text-lg leading-relaxed text-muted-foreground">
            {summary}
          </span>
          {formattedDate ? (
            <time dateTime={published} className="mt-1 text-sm text-muted-foreground tabular-nums">
              {formattedDate}
            </time>
          ) : null}
          {cta ? (
            <span className="mt-1 inline-flex items-center gap-1 font-medium text-primary">
              {cta}
              <HugeiconsIcon
                icon={ArrowLeft01Icon}
                className="size-4 transition-transform group-hover:-translate-x-1"
                aria-hidden
              />
            </span>
          ) : null}
        </span>
      </Link>
    </li>
  )
}
