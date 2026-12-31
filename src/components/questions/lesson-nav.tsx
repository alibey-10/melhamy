import { linkOptions } from '@tanstack/react-router'

import { SeriesNav, SeriesNavLink } from '@/components/questions/series-nav'
import { content } from '@/content'
import { fill } from '@/lib/format'
import { LESSONS } from '@/lib/sira-lessons'

const t = content.sira

/** The written-up «السيرة النبوية» lessons, in the series' sidebar. */
export function LessonNav({ lesson }: { lesson: number }) {
  return (
    <SeriesNav
      title={t.lessonsTitle}
      openLabel={
        <>
          <span aria-hidden className="tabular-nums">
            {lesson}
          </span>
          <span className="sr-only">{fill(t.lessonLabel, { number: lesson })}: </span>
        </>
      }
      current={LESSONS.find((l) => l.number === lesson)?.question}
    >
      {(onNavigate) => (
        <ol className="flex flex-col gap-3">
          {LESSONS.map((l) => (
            <li key={l.number}>
              <SeriesNavLink
                link={linkOptions({ to: '/sira/$number', params: { number: String(l.number) } })}
                number={l.number}
                label={fill(t.lessonLabel, { number: l.number })}
                title={l.question}
                onNavigate={onNavigate}
              />
            </li>
          ))}
        </ol>
      )}
    </SeriesNav>
  )
}
