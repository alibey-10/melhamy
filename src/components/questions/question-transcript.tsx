import { useEffect, useRef, useState } from 'react'
import { cn } from 'cn'

import { Button } from '@/components/ui/button'
import { ScrollArea } from '@/components/ui/scroll-area'
import { Skeleton } from '@/components/ui/skeleton'
import { content } from '@/content'
import { fill } from '@/lib/format'
import {
  findActiveCueIndex,
  formatTime,
  getCachedTranscript,
  groupTranscriptCues,
  loadTranscript,
  sliceTranscript,
  transcriptUrl,
  type TranscriptCue,
} from '@/lib/podcast-transcript'

const t = content.questions

export type QuestionTranscriptProps = {
  episode: number
  start: number
  sliceEnd?: number
  /** Transcript file URL. Defaults to the podcast episode file for `episode`. */
  src?: string
  activeSec: number
  onSeek: (seconds: number) => void
  /** Optional preloaded cues (used by tests to render without fetching). */
  initialCues?: readonly TranscriptCue[]
  autoScrollToActive?: boolean
}

/** Lazy-loaded video transcript panel showing grouped cues whose whole rows seek the player. */
export function QuestionTranscript({
  episode,
  start,
  sliceEnd,
  src,
  activeSec,
  onSeek,
  initialCues,
  autoScrollToActive = false,
}: QuestionTranscriptProps) {
  const transcriptSrc = src ?? transcriptUrl(episode)
  const [cues, setCues] = useState<readonly TranscriptCue[] | null>(
    () => initialCues ?? getCachedTranscript(transcriptSrc) ?? null,
  )
  const [error, setError] = useState(false)
  const [reloadKey, setReloadKey] = useState(0)
  const activeButtonRef = useRef<HTMLButtonElement | null>(null)
  const didAutoScrollRef = useRef(false)

  useEffect(() => {
    if (initialCues) return
    const cached = getCachedTranscript(transcriptSrc)
    if (cached) {
      setCues(cached)
      setError(false)
      return
    }
    let cancelled = false
    setError(false)
    loadTranscript(transcriptSrc)
      .then((loaded) => {
        if (!cancelled) setCues(loaded)
      })
      .catch(() => {
        if (!cancelled) setError(true)
      })
    return () => {
      cancelled = true
    }
  }, [transcriptSrc, initialCues, reloadKey])

  const questionCues = cues ? sliceTranscript(cues, start, sliceEnd) : []
  const visibleCues = groupTranscriptCues(questionCues)
  const activeIndex = findActiveCueIndex(visibleCues, activeSec, start)

  useEffect(() => {
    if (!autoScrollToActive || !cues || didAutoScrollRef.current || activeIndex < 0) return
    didAutoScrollRef.current = true
    activeButtonRef.current?.scrollIntoView?.({ block: 'center', behavior: 'instant' })
  }, [autoScrollToActive, cues, activeIndex])

  function retry() {
    setError(false)
    setReloadKey((k) => k + 1)
  }

  return (
    <div>
      <div className="rounded-xl border border-border bg-card p-4">
        {error ? (
          <div
            role="alert"
            className="flex flex-col items-center gap-3 py-8 text-center text-muted-foreground"
          >
            <p>{t.transcriptError}</p>
            <Button variant="outline" size="sm" onClick={retry}>
              {t.transcriptRetry}
            </Button>
          </div>
        ) : !cues ? (
          <div role="status" className="flex flex-col gap-3 py-2">
            <span className="sr-only">{t.transcriptLoading}</span>
            {Array.from({ length: 4 }, (_, index) => (
              <div
                key={index}
                aria-hidden="true"
                className="grid grid-cols-[auto_minmax(0,1fr)] items-start gap-3 px-3 py-2.5"
              >
                <Skeleton className="mt-0.5 h-7 w-14" />
                <div className="flex flex-col gap-2">
                  <Skeleton className="h-5 w-full" />
                  <Skeleton className="h-5 w-4/5" />
                </div>
              </div>
            ))}
          </div>
        ) : (
          <ScrollArea className="max-h-[34rem]">
            <ol className="flex flex-col gap-1 pe-1 pb-4">
              {visibleCues.map((cue, index) => {
                const isActive = index === activeIndex
                const timeLabel = formatTime(cue.seconds)
                return (
                  <li key={`${cue.seconds}-${index}`}>
                    <button
                      ref={isActive ? activeButtonRef : undefined}
                      type="button"
                      onClick={() => onSeek(cue.seconds)}
                      aria-current={isActive ? 'true' : undefined}
                      className={cn(
                        'group grid w-full grid-cols-[auto_minmax(0,1fr)] items-start gap-3 rounded-lg px-3 py-2.5 text-start transition-colors outline-none focus-visible:ring-3 focus-visible:ring-ring/50',
                        isActive ? 'bg-primary/8' : 'hover:bg-muted/60',
                      )}
                    >
                      <span
                        aria-hidden="true"
                        dir="ltr"
                        className={cn(
                          'mt-0.5 inline-flex h-7 min-w-14 items-center justify-center rounded-md border px-2 text-xs font-semibold tabular-nums transition-colors',
                          isActive
                            ? 'border-primary bg-primary text-primary-foreground'
                            : 'border-border bg-background text-primary group-hover:border-primary/50 group-hover:bg-muted',
                        )}
                      >
                        {timeLabel}
                      </span>
                      <span className="text-lg leading-relaxed text-foreground">
                        <span className="sr-only">
                          {fill(t.transcriptSeekTo, { time: timeLabel })}:{' '}
                        </span>
                        {cue.text}
                      </span>
                    </button>
                  </li>
                )
              })}
            </ol>
          </ScrollArea>
        )}
      </div>

      <p className="mt-3 text-sm text-muted-foreground">{t.transcriptNote}</p>
    </div>
  )
}
