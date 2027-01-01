import { useRef, useState, type ReactNode } from 'react'
import { Link, type LinkProps } from '@tanstack/react-router'
import { cn } from 'cn'
import { HugeiconsIcon } from '@hugeicons/react'
import {
  ArrowLeft01Icon,
  ArrowRight01Icon,
  File02Icon,
  SubtitleIcon,
} from '@hugeicons/core-free-icons'

import { QuestionTranscript } from '@/components/questions/question-transcript'
import { RichText } from '@/components/questions/rich-text'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { YouTubeEmbed } from '@/components/youtube-embed'
import { content } from '@/content'
import type { QuestionTranscriptBounds, WriteUpBody } from '@/lib/podcast-questions'

type WriteUp = WriteUpBody & { videoId: string; start: number; question: string; summary: string }

/** The headings that differ between series; the rest come from `content.questions`. */
type WriteUpCopy = Record<'shortAnswer' | 'watchAnswer' | 'longAnswer' | 'sourceNote', string>

/** A written-up question or lesson: title, short answer, video, long answer, takeaways and references. */
export function WriteUpArticle({
  writeUp: q,
  label,
  meta,
  copy,
  hideWatchHeading = false,
  hideHeaderDivider = false,
  hideSummaryBorder = false,
  transcript,
  initialTime,
}: {
  writeUp: WriteUp
  /** Such as «السؤال 5». */
  label: string
  /** Shown next to the label above the title; without it, neither appears. */
  meta?: ReactNode
  copy: WriteUpCopy
  /** Keeps the heading above the video for screen readers only. */
  hideWatchHeading?: boolean
  /** Omits the bottom border between the title and the short summary. */
  hideHeaderDivider?: boolean
  /** Omits the inline-start copper border and padding on the short summary. */
  hideSummaryBorder?: boolean
  /** When set, shows the written answer and the lazy-loaded transcript in tabs below the video. */
  transcript?: QuestionTranscriptBounds
  /** Deep-linked timestamp in seconds; opens the transcript tab and seeds the player start time. */
  initialTime?: number
}) {
  const t = { ...content.questions, ...copy }
  const effectiveStart = initialTime ?? q.start
  const playerRef = useRef<HTMLElement>(null)
  const [seek, setSeek] = useState<{ seconds: number; seq: number } | undefined>()
  const [activeSec, setActiveSec] = useState(effectiveStart)

  function handleSeek(seconds: number) {
    setActiveSec(seconds)
    setSeek((prev) => ({ seconds, seq: (prev?.seq ?? 0) + 1 }))
    const el = playerRef.current
    if (el && el.getBoundingClientRect().top < 80) {
      const behavior = window.matchMedia('(prefers-reduced-motion: reduce)').matches
        ? 'auto'
        : 'smooth'
      el.scrollIntoView({ behavior, block: 'nearest' })
    }
  }

  const writtenBody = (
    <>
      <section aria-labelledby="long-answer" className={transcript ? 'mt-0' : 'mt-12'}>
        <h2 id="long-answer" className="text-2xl font-semibold">
          {t.longAnswer}
        </h2>
        {q.sections.map((s) => (
          <div key={s.heading} className="mt-8">
            <h3 className="text-xl font-semibold text-primary">{s.heading}</h3>
            <ul className="mt-3 flex list-disc flex-col gap-3 ps-5 text-lg leading-relaxed marker:text-copper">
              {s.points.map((p) => (
                <li key={p}>
                  <RichText text={p} />
                </li>
              ))}
            </ul>
          </div>
        ))}
      </section>

      <section
        aria-labelledby="takeaways"
        className="mt-12 rounded-xl border border-border bg-card p-6"
      >
        <h2 id="takeaways" className="text-2xl font-semibold">
          {t.takeaways}
        </h2>
        <ol className="mt-4 flex list-decimal flex-col gap-3 ps-6 text-lg leading-relaxed marker:font-semibold marker:text-copper">
          {q.takeaways.map((k) => (
            <li key={k}>{k}</li>
          ))}
        </ol>
      </section>

      <section aria-labelledby="references" className="mt-12">
        <h2 id="references" className="text-2xl font-semibold">
          {t.references}
        </h2>

        {q.books.length ? (
          <>
            <h3 className="mt-6 text-lg font-semibold text-primary">{t.books}</h3>
            <ul className="mt-2 divide-y divide-border border-y border-border">
              {q.books.map((b) => (
                <li key={b.title} className="py-3">
                  <cite className="text-lg font-semibold not-italic">{b.title}</cite>
                  {b.author ? (
                    <span className="block text-muted-foreground">{b.author}</span>
                  ) : null}
                  {'note' in b && b.note ? (
                    <span className="mt-0.5 block text-sm text-muted-foreground">{b.note}</span>
                  ) : null}
                </li>
              ))}
            </ul>
          </>
        ) : null}

        {q.citations.length ? (
          <>
            <h3 className="mt-6 text-lg font-semibold text-primary">{t.citations}</h3>
            <ul className="mt-2 flex flex-col gap-3">
              {q.citations.map((c) => (
                <li key={c.text} className="text-lg leading-relaxed">
                  {c.text}{' '}
                  <span className="text-sm whitespace-nowrap text-muted-foreground">
                    ({c.source})
                  </span>
                </li>
              ))}
            </ul>
          </>
        ) : null}
      </section>

      <p className="mt-12 text-sm text-muted-foreground">{t.sourceNote}</p>
    </>
  )

  return (
    <article className="mt-8">
      <header
        className={cn('flex flex-col gap-2', !hideHeaderDivider && 'border-b border-border pb-6')}
      >
        {meta ? (
          <p className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-muted-foreground">
            <span className="font-semibold text-copper">{label}</span>
            {meta}
          </p>
        ) : null}
        <h1 className="text-xl leading-snug font-bold sm:text-2xl">{q.question}</h1>
      </header>

      <section aria-labelledby="short-answer" className={hideHeaderDivider ? 'mt-6' : 'mt-8'}>
        <h2 id="short-answer" className="sr-only">
          {t.shortAnswer}
        </h2>
        <p
          className={cn(
            'text-xl leading-relaxed sm:text-2xl sm:leading-relaxed',
            !hideSummaryBorder && 'border-s-2 border-copper/60 ps-5',
          )}
        >
          {q.summary}
        </p>
      </section>

      <section ref={playerRef} aria-labelledby="watch" className="mt-10 scroll-mt-24">
        <h2 id="watch" className={hideWatchHeading ? 'sr-only' : 'mb-3 text-lg font-semibold'}>
          {t.watchAnswer}
        </h2>
        <YouTubeEmbed
          url={`https://youtu.be/${q.videoId}`}
          title={`${label}: ${q.question}`}
          start={effectiveStart}
          facade
          seek={seek}
        />
      </section>

      {transcript ? (
        <Tabs defaultValue={initialTime !== undefined ? 'transcript' : 'summary'} className="mt-10">
          <div className="overflow-x-auto border-b border-border">
            <TabsList variant="line">
              <TabsTrigger value="summary">
                <HugeiconsIcon icon={File02Icon} aria-hidden />
                {t.summaryTab}
              </TabsTrigger>
              <TabsTrigger value="transcript">
                <HugeiconsIcon icon={SubtitleIcon} aria-hidden />
                {t.transcriptTab}
              </TabsTrigger>
            </TabsList>
          </div>
          <TabsContent value="summary" className="mt-6">
            {writtenBody}
          </TabsContent>
          <TabsContent value="transcript" className="mt-4">
            <QuestionTranscript
              episode={transcript.episode}
              start={transcript.start}
              sliceEnd={transcript.sliceEnd}
              src={transcript.src}
              activeSec={activeSec}
              onSeek={handleSeek}
              autoScrollToActive={initialTime !== undefined}
            />
          </TabsContent>
        </Tabs>
      ) : (
        writtenBody
      )}
    </article>
  )
}

type PagerLink = { link: LinkProps; label: string; title: string }

/** Links to the previous and next write-up, or to the whole list after the last one. */
export function WriteUpPager({
  label,
  prev,
  next,
  all,
}: {
  label: string
  prev?: PagerLink
  next?: PagerLink
  all: { link: LinkProps; label: string }
}) {
  return (
    <nav aria-label={label} className="mt-12 grid gap-3 border-t border-border pt-8 sm:grid-cols-2">
      {prev ? <Neighbour {...prev} direction="prev" /> : <span className="hidden sm:block" />}
      {next ? (
        <Neighbour {...next} direction="next" />
      ) : (
        <Link
          {...all.link}
          className="flex items-center justify-end gap-2 rounded-xl border border-border p-4 font-medium text-primary hover:bg-muted sm:col-start-2"
        >
          {all.label}
          <HugeiconsIcon icon={ArrowLeft01Icon} className="size-4" aria-hidden />
        </Link>
      )}
    </nav>
  )
}

/** A link to the previous or next write-up; in RTL the previous one sits on the right. */
function Neighbour({ link, label, title, direction }: PagerLink & { direction: 'prev' | 'next' }) {
  const isNext = direction === 'next'
  return (
    <Link
      {...link}
      className={cn(
        'group flex items-center gap-3 rounded-xl border border-border p-4 hover:bg-muted',
        isNext && 'flex-row-reverse text-end sm:col-start-2',
      )}
    >
      <HugeiconsIcon
        icon={isNext ? ArrowLeft01Icon : ArrowRight01Icon}
        className="size-5 shrink-0 text-muted-foreground group-hover:text-primary"
        aria-hidden
      />
      <span className="min-w-0">
        <span className="block text-sm text-muted-foreground">{label}</span>
        <span className="line-clamp-2 font-medium group-hover:text-primary">{title}</span>
      </span>
    </Link>
  )
}
