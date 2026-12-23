import index from '@/content/sira/index.json'
import type { WriteUpBody } from '@/lib/podcast-questions'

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
  /** The episode's title, usually a question. */
  question: string
  /** The short summary, one paragraph. */
  summary: string
}

export type Lesson = LessonSummary & WriteUpBody

export const LESSONS: readonly LessonSummary[] = [...index].sort((a, b) => a.number - b.number)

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
  return { lesson: await load(), prev: link(LESSONS[i - 1]), next: link(LESSONS[i + 1]) }
}
