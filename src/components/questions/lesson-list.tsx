import { linkOptions } from '@tanstack/react-router'

import { WriteUpItem } from '@/components/questions/write-up-item'
import { content } from '@/content'
import { fill } from '@/lib/format'
import { sortLessons, type LessonSummary, type SiraSort } from '@/lib/sira-lessons'

const t = content.sira

const SORT_OPTIONS: readonly { value: SiraSort; label: string }[] = [
  { value: 'oldest', label: t.sortOldest },
  { value: 'newest', label: t.sortNewest },
]

/** Segmented toggle for switching the Sira episode list order. */
export function LessonSortControl({
  sort,
  onChange,
}: {
  sort: SiraSort
  onChange: (next: SiraSort) => void
}) {
  return (
    <div
      role="group"
      aria-label={t.sortLabel}
      className="flex flex-wrap gap-1 rounded-lg bg-muted p-1"
    >
      {SORT_OPTIONS.map((option) => (
        <button
          key={option.value}
          type="button"
          aria-pressed={sort === option.value}
          onClick={() => onChange(option.value)}
          className="rounded-md px-3 py-1 text-sm font-medium text-muted-foreground transition-colors outline-none hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50 aria-pressed:bg-background aria-pressed:text-foreground aria-pressed:shadow-sm"
        >
          {option.label}
        </button>
      ))}
    </div>
  )
}

/** The Sira lessons ordered by publish date. */
export function LessonList({
  lessons,
  sort,
}: {
  lessons: readonly LessonSummary[]
  sort: SiraSort
}) {
  const sorted = sortLessons(lessons, sort)

  return (
    <ol className="divide-y divide-border border-y border-border">
      {sorted.map((l) => (
        <WriteUpItem
          key={l.number}
          link={linkOptions({ to: '/sira/$number', params: { number: String(l.number) } })}
          number={l.number}
          label={fill(t.lessonLabel, { number: l.number })}
          published={l.published}
          question={l.question}
          summary={l.summary}
        />
      ))}
    </ol>
  )
}
