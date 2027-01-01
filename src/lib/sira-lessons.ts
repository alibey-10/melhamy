import index from '@/content/sira/index.json'
import type { QuestionTranscriptBounds, WriteUpBody } from '@/lib/podcast-questions'
import { siraTranscriptUrl } from '@/lib/podcast-transcript'

/**
 * The «السيرة النبوية» lessons, written up from the episode transcripts like the podcast
 * questions: one file per episode, `src/content/sira/NNN.json`, and an `index.json` with
 * only the short summaries. After adding or editing a lesson, run `vp run questions-index`.
 */

/** A lesson as listed in `index.json`. `start` is where the lesson begins in the video, in seconds. */
export type LessonSummary = {
  /** The episode's number in the series. */
  number: number
  videoId: string
  start: number
  /** ISO 8601 publish timestamp from YouTube, when known. */
  published?: string
  /** The episode's title, usually a question. */
  question: string
  /** The short summary, one paragraph. */
  summary: string
}

export type Lesson = LessonSummary & WriteUpBody

export type SiraSort = 'oldest' | 'newest'
export type SiraSortParam = 'newest'

export const LESSONS: readonly LessonSummary[] = [...index].sort((a, b) => a.number - b.number)

export function parseSiraSort(value: unknown): SiraSortParam | undefined {
  return value === 'newest' ? 'newest' : undefined
}

function parsePublishedTime(published?: string): number | null {
  if (!published) return null
  const ms = Date.parse(published)
  return Number.isFinite(ms) ? ms : null
}

/** Returns a sorted copy of `lessons` by publish date. Undated lessons go last in episode order. */
export function sortLessons(lessons: readonly LessonSummary[], sort: SiraSort): LessonSummary[] {
  return [...lessons].sort((a, b) => {
    const aTime = parsePublishedTime(a.published)
    const bTime = parsePublishedTime(b.published)
    if (aTime === null && bTime === null) return a.number - b.number
    if (aTime === null) return 1
    if (bTime === null) return -1
    if (sort === 'newest') return bTime - aTime || b.number - a.number
    return aTime - bTime || a.number - b.number
  })
}

/** Each lesson file, loaded on demand so a lesson page only ships its own text. */
const files = import.meta.glob<Lesson>('/src/content/sira/[0-9][0-9][0-9].json', {
  import: 'default',
})

/** Just what the previous/next links show, to keep the page's hydration data small. */
export type LessonLink = Pick<LessonSummary, 'number' | 'question'>

function link(l: LessonSummary | undefined): LessonLink | undefined {
  return l && { number: l.number, question: l.question }
}

/**
 * The lesson with this number, plus its neighbours. Import this module dynamically from a
 * route loader, for the same reason as `findQuestion`.
 */
export async function findLesson(number: number) {
  const i = LESSONS.findIndex((l) => l.number === number)
  const load = files[`/src/content/sira/${String(number).padStart(3, '0')}.json`]
  if (i === -1 || !load) return null
  const lesson = await load()
  const transcript: QuestionTranscriptBounds = {
    episode: lesson.number,
    start: lesson.start,
    src: siraTranscriptUrl(lesson.number),
  }
  return { lesson, prev: link(LESSONS[i - 1]), next: link(LESSONS[i + 1]), transcript }
}
