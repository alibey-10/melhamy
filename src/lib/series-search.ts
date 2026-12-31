import { hasWord, normalizeArabic, normalizeQueryWords } from '@/lib/arabic-search'
import { QUESTIONS } from '@/lib/podcast-questions'
import { LESSONS } from '@/lib/sira-lessons'

export type SeriesKind = 'questions' | 'sira'

export type QuestionHit = {
  number: number
  videoId: string
  axis: string
  question: string
}

export type SiraHit = {
  number: number
  videoId: string
  question: string
}

type IndexedQuestion = QuestionHit & { normTitle: string }
type IndexedLesson = SiraHit & { normTitle: string }

let questionIndex: IndexedQuestion[] | undefined
let siraIndex: IndexedLesson[] | undefined

function getQuestionIndex(): IndexedQuestion[] {
  if (!questionIndex) {
    questionIndex = QUESTIONS.map((q) => ({
      number: q.number,
      videoId: q.videoId,
      axis: q.axis,
      question: q.question,
      normTitle: normalizeArabic(q.question),
    }))
  }
  return questionIndex
}

function getSiraIndex(): IndexedLesson[] {
  if (!siraIndex) {
    siraIndex = LESSONS.map((l) => ({
      number: l.number,
      videoId: l.videoId,
      question: l.question,
      normTitle: normalizeArabic(l.question),
    }))
  }
  return siraIndex
}

function searchIndex<T extends { number: number; normTitle: string }>(
  docs: readonly T[],
  rawWords: readonly string[],
  offset: number,
  limit: number,
): { docs: T[]; total: number } {
  const normWords = normalizeQueryWords(rawWords)
  if (normWords.length === 0) return { docs: [], total: 0 }

  const phrase = normWords.length > 1 ? ` ${normWords.join(' ')}` : ''
  const matched: { doc: T; exactPhrase: boolean }[] = []

  for (const doc of docs) {
    if (!normWords.every((word) => hasWord(doc.normTitle, word))) continue
    matched.push({
      doc,
      exactPhrase: phrase !== '' && doc.normTitle.includes(phrase),
    })
  }

  matched.sort(
    (a, b) => Number(b.exactPhrase) - Number(a.exactPhrase) || a.doc.number - b.doc.number,
  )
  const start = Math.max(0, offset)
  const page = matched.slice(start, start + Math.max(0, limit)).map((entry) => entry.doc)
  return { docs: page, total: matched.length }
}

export function searchQuestions(
  rawWords: readonly string[],
  offset: number,
  limit: number,
): { items: QuestionHit[]; total: number } {
  const { docs, total } = searchIndex(getQuestionIndex(), rawWords, offset, limit)
  return {
    items: docs.map(({ number, videoId, axis, question }) => ({ number, videoId, axis, question })),
    total,
  }
}

export function searchSira(
  rawWords: readonly string[],
  offset: number,
  limit: number,
): { items: SiraHit[]; total: number } {
  const { docs, total } = searchIndex(getSiraIndex(), rawWords, offset, limit)
  return {
    items: docs.map(({ number, videoId, question }) => ({ number, videoId, question })),
    total,
  }
}

export function searchSeriesKind(
  kind: 'questions',
  rawWords: readonly string[],
  offset: number,
  limit: number,
): { items: QuestionHit[]; total: number }
export function searchSeriesKind(
  kind: 'sira',
  rawWords: readonly string[],
  offset: number,
  limit: number,
): { items: SiraHit[]; total: number }
export function searchSeriesKind(
  kind: SeriesKind,
  rawWords: readonly string[],
  offset: number,
  limit: number,
): { items: QuestionHit[] | SiraHit[]; total: number } {
  return kind === 'questions'
    ? searchQuestions(rawWords, offset, limit)
    : searchSira(rawWords, offset, limit)
}

export function searchAllSeries(
  rawWords: readonly string[],
  offset: number,
  limit: number,
): {
  questions: QuestionHit[]
  sira: SiraHit[]
  totals: { questions: number; sira: number }
} {
  const questions = searchQuestions(rawWords, offset, limit)
  const sira = searchSira(rawWords, offset, limit)
  return {
    questions: questions.items,
    sira: sira.items,
    totals: { questions: questions.total, sira: sira.total },
  }
}
