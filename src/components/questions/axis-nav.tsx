import * as React from 'react'
import { Link, linkOptions } from '@tanstack/react-router'
import { cn } from 'cn'
import { AnimatePresence, motion, useReducedMotion } from 'motion/react'

import { SeriesNav, SeriesNavLink } from '@/components/questions/series-nav'
import { content } from '@/content'
import { fill } from '@/lib/format'
import { AXES, axisAnchor, axisOf, firstQuestionByAxis } from '@/lib/question-axes'
import { QUESTIONS } from '@/lib/podcast-questions'

const t = content.questions

const firstQuestions = firstQuestionByAxis(QUESTIONS)
const AXIS_EASE = [0.16, 1, 0.3, 1] as const

/**
 * The ten axes, in the series' sidebar. On a question page, pass `question`: its axis is highlighted
 * and lists its questions, and clicking an axis opens its first question. With `spy`, the
 * highlight follows the axis section being read on the `/questions/list` page instead.
 */
export function AxisNav({
  question,
  spy = false,
  activeSearch = false,
}: {
  question?: number
  spy?: boolean
  activeSearch?: boolean
}) {
  const spied = useVisibleAxis(spy && !activeSearch)
  const active = activeSearch ? undefined : spy ? spied : question && axisOf(question)
  const activeAxis = AXES.find((a) => a.number === active)

  return (
    <SeriesNav title={t.axesTitle} openLabel={t.axesOpen} current={activeAxis?.name}>
      {(onNavigate) => (
        <AxisList
          active={active}
          showQuestions={!spy}
          onListPage={spy}
          activeSearch={activeSearch}
          onNavigate={onNavigate}
        />
      )}
    </SeriesNav>
  )
}

function AxisList({
  active,
  showQuestions,
  onListPage,
  activeSearch,
  onNavigate,
}: {
  active?: number
  showQuestions: boolean
  onListPage: boolean
  activeSearch: boolean
  onNavigate?: () => void
}) {
  const reduceMotion = useReducedMotion() ?? false

  return (
    <ol className="flex flex-col gap-0.5">
      {AXES.map((axis) => {
        const isActive = axis.number === active
        const firstQuestion = firstQuestions.get(axis.number)
        const body = (
          <span className="flex min-w-0 flex-col">
            <span className="sr-only">{fill(t.axisLabel, { number: axis.number })}: </span>
            <span className="leading-snug">{axis.name}</span>
            <span className="text-sm text-muted-foreground">
              {firstQuestion !== undefined
                ? fill(t.axisRange, { first: axis.first, last: axis.last })
                : t.axisComingSoon}
            </span>
          </span>
        )

        if (firstQuestion === undefined) {
          return (
            <li key={axis.number} className="flex gap-2 rounded-lg px-3 py-2 text-muted-foreground">
              {body}
            </li>
          )
        }

        const props = {
          'aria-current': isActive ? ('location' as const) : undefined,
          onClick: onNavigate,
          className: cn(
            'flex gap-2 rounded-lg px-3 py-2 transition-colors duration-200 outline-none hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring/50',
            isActive && 'bg-primary/8 font-semibold text-primary',
          ),
          children: body,
        }

        // On the list page a router Link would mark the axis in the URL's hash
        // `aria-current="page"`, overriding the axis being read; a plain anchor doesn't.
        return (
          <li key={axis.number}>
            {onListPage ? (
              activeSearch ? (
                <Link to="/questions/list" search={{}} hash={axisAnchor(axis.number)} {...props} />
              ) : (
                <a href={`#${axisAnchor(axis.number)}`} {...props} />
              )
            ) : (
              <Link to="/questions/$number" params={{ number: String(firstQuestion) }} {...props} />
            )}
            {showQuestions ? (
              <AnimatePresence initial={false}>
                {isActive ? (
                  <motion.div
                    key="questions"
                    initial={reduceMotion ? false : { height: 0, opacity: 0 }}
                    animate={{ height: 'auto', opacity: 1 }}
                    exit={reduceMotion ? { opacity: 0 } : { height: 0, opacity: 0 }}
                    transition={
                      reduceMotion
                        ? { duration: 0 }
                        : {
                            height: { duration: 0.26, ease: AXIS_EASE },
                            opacity: { duration: 0.2, ease: 'easeOut' },
                          }
                    }
                    className="overflow-hidden"
                  >
                    <AxisQuestions
                      axis={axis.number}
                      onNavigate={onNavigate}
                      reduceMotion={reduceMotion}
                    />
                  </motion.div>
                ) : null}
              </AnimatePresence>
            ) : null}
          </li>
        )
      })}
    </ol>
  )
}

function AxisQuestions({
  axis,
  onNavigate,
  reduceMotion,
}: {
  axis: number
  onNavigate?: () => void
  reduceMotion: boolean
}) {
  return (
    <ol className="flex flex-col gap-0.5 pt-1 pe-1 pb-2 ps-3">
      {QUESTIONS.filter((q) => axisOf(q.number) === axis).map((q, index) => (
        <motion.li
          key={q.number}
          initial={reduceMotion ? false : { opacity: 0, y: -4 }}
          animate={{ opacity: 1, y: 0 }}
          transition={
            reduceMotion
              ? { duration: 0 }
              : { duration: 0.2, delay: index * 0.018, ease: AXIS_EASE }
          }
        >
          <SeriesNavLink
            link={linkOptions({ to: '/questions/$number', params: { number: String(q.number) } })}
            number={q.number}
            label={fill(t.questionLabel, { number: q.number })}
            title={q.question}
            onNavigate={onNavigate}
          />
        </motion.li>
      ))}
    </ol>
  )
}

/** The axis whose section is nearest the top of the screen on the `/questions/list` page. */
function useVisibleAxis(enabled: boolean) {
  const [axis, setAxis] = React.useState<number | undefined>(enabled ? 1 : undefined)

  React.useEffect(() => {
    if (!enabled) return
    const sections = AXES.map((a) => document.getElementById(axisAnchor(a.number))).filter(
      (el): el is HTMLElement => el !== null,
    )
    // Past the header and sticky bar, a section counts as current once its top crosses
    // the upper third of the screen.
    const update = () => {
      const line = window.innerHeight / 3
      let found = sections[0]
      for (const el of sections) if (el.getBoundingClientRect().top <= line) found = el
      if (found) setAxis(Number(found.dataset.axis))
    }
    update()
    window.addEventListener('scroll', update, { passive: true })
    window.addEventListener('resize', update)
    return () => {
      window.removeEventListener('scroll', update)
      window.removeEventListener('resize', update)
    }
  }, [enabled])

  return axis
}
