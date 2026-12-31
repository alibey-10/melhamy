import { createServerFn } from '@tanstack/react-start'

import { extractSnippet } from '@/lib/arabic-search'
import type { QuestionHit, SiraHit } from '@/lib/series-search'
import type { BookSummary } from './books'
import { sanityClient } from './client'
import type { PostSummary } from './posts'

export type { QuestionHit, SiraHit }

/** Results fetched per kind on each request; "show more" fetches the next page. */
export const SEARCH_PAGE_SIZE = 20

/** Longest query accepted, so a pasted essay can't become a huge GROQ pattern. */
const MAX_QUERY_LENGTH = 100

export type SearchKind = 'books' | 'posts' | 'questions' | 'sira'

/** `snippet` is the passage the query matched, or the start of the description. */
export type BookHit = BookSummary & { snippet?: string }
export type PostHit = Pick<PostSummary, '_id' | 'title' | 'slug' | 'publishedAt'> & {
  snippet?: string
}

export type SearchResults = {
  books: BookHit[]
  posts: PostHit[]
  questions: QuestionHit[]
  sira: SiraHit[]
  totals: Record<SearchKind, number>
}

export type SearchInput = {
  query: string
  /** Fetch only this kind, starting at `offset`; omit for the first page of all kinds. */
  kind?: SearchKind
  offset?: number
}

// Title matches rank above matches in the rest of the text.
const BOOK_FILTER = `_type == "book" && defined(slug.current) && count(editions) > 0
  && [title, subtitle, description, editions[].localizedTitle] match $terms`

const POST_FILTER = `_type == "post" && defined(slug.current)
  && [title, excerpt, categories, pt::text(body)] match $terms`

const BOOKS = `*[${BOOK_FILTER}]
  | score(boost(title match $terms, 3), subtitle match $terms, description match $terms)
  | order(_score desc, title asc) [$start...$end] {
    _id, title, "slug": slug.current, cover, subtitle, description
  }`

const POSTS = `*[${POST_FILTER}]
  | score(boost(title match $terms, 3), excerpt match $terms, pt::text(body) match $terms)
  | order(_score desc, publishedAt desc) [$start...$end] {
    _id, title, "slug": slug.current, publishedAt, excerpt, "text": pt::text(body)
  }`

const FIRST_PAGE_QUERY = `{
  "books": ${BOOKS},
  "posts": ${POSTS},
  "totals": { "books": count(*[${BOOK_FILTER}]), "posts": count(*[${POST_FILTER}]) }
}`

type RawBook = BookSummary & { subtitle?: string; description?: string }
type RawPost = PostHit & { excerpt?: string; text?: string }

/** The query's words, without GROQ wildcard or quote characters. */
export function toWords(query: string) {
  return query
    .slice(0, MAX_QUERY_LENGTH)
    .split(/\s+/)
    .map((word) => word.replace(/[*"]/g, ''))
    .filter(Boolean)
}

function toBookHit(words: string[], { subtitle, description, ...book }: RawBook): BookHit {
  return { ...book, snippet: extractSnippet(words, [description, subtitle]) }
}

function toPostHit(words: string[], { excerpt, text, ...post }: RawPost): PostHit {
  return { ...post, snippet: extractSnippet(words, [excerpt, text]) }
}

function emptyTotals(): Record<SearchKind, number> {
  return { books: 0, posts: 0, questions: 0, sira: 0 }
}

function parseKind(kind: unknown): SearchKind | undefined {
  return kind === 'books' || kind === 'posts' || kind === 'questions' || kind === 'sira'
    ? kind
    : undefined
}

/**
 * Books and articles (full text) plus written-up podcast questions and Sira lessons
 * (titles only) matching every word of the query, best matches first. Runs on the server.
 */
export const searchContent = createServerFn({ method: 'GET' })
  .validator((input: SearchInput) => ({
    query: String(input.query),
    kind: parseKind(input.kind),
    offset: Math.max(0, Math.floor(Number(input.offset) || 0)),
  }))
  .handler(async ({ data: { query, kind, offset } }): Promise<SearchResults> => {
    const words = toWords(query)
    const totals = emptyTotals()
    if (words.length === 0) {
      return { books: [], posts: [], questions: [], sira: [], totals }
    }

    if (kind === 'questions' || kind === 'sira') {
      const { searchSeriesKind } = await import('@/lib/series-search')
      if (kind === 'questions') {
        const page = searchSeriesKind('questions', words, offset, SEARCH_PAGE_SIZE)
        return { books: [], posts: [], questions: page.items, sira: [], totals }
      }
      const page = searchSeriesKind('sira', words, offset, SEARCH_PAGE_SIZE)
      return { books: [], posts: [], questions: [], sira: page.items, totals }
    }

    const params = {
      terms: words.map((word) => `${word}*`),
      start: offset,
      end: offset + SEARCH_PAGE_SIZE,
    }

    if (kind === 'books' || kind === 'posts') {
      // The client already has the totals from the first page.
      const rows = await sanityClient.fetch<(RawBook | RawPost)[]>(
        kind === 'books' ? BOOKS : POSTS,
        params,
      )
      return kind === 'books'
        ? {
            books: (rows as RawBook[]).map((b) => toBookHit(words, b)),
            posts: [],
            questions: [],
            sira: [],
            totals,
          }
        : {
            books: [],
            posts: (rows as RawPost[]).map((p) => toPostHit(words, p)),
            questions: [],
            sira: [],
            totals,
          }
    }

    const [raw, series] = await Promise.all([
      sanityClient.fetch<{
        books: RawBook[]
        posts: RawPost[]
        totals: { books: number; posts: number }
      }>(FIRST_PAGE_QUERY, params),
      import('@/lib/series-search').then((m) => m.searchAllSeries(words, offset, SEARCH_PAGE_SIZE)),
    ])
    return {
      books: raw.books.map((b) => toBookHit(words, b)),
      posts: raw.posts.map((p) => toPostHit(words, p)),
      questions: series.questions,
      sira: series.sira,
      totals: {
        books: raw.totals.books,
        posts: raw.totals.posts,
        questions: series.totals.questions,
        sira: series.totals.sira,
      },
    }
  })
