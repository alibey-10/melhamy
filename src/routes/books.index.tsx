import { createFileRoute } from '@tanstack/react-router'

import { BookShelves, KhizanaCrest } from '@/components/books/book-shelves'
import { YouTubeEmbed } from '@/components/youtube-embed'
import { content } from '@/content'
import { seo } from '@/lib/seo'
import { getBooks } from '@/sanity/books'

const t = content.books

/** «كم عدد مؤلفات أ. محمد إلهامي؟ ولمن أهدى كتبه؟», Tareekhuna podcast, episode 5. */
const BOOKS_VIDEO_URL = 'https://youtu.be/t8lXgQcXGwk'

export const Route = createFileRoute('/books/')({
  head: () => seo({ title: content.nav.books, description: t.description, path: '/books' }),
  loader: () => getBooks(),
  component: BooksPage,
})

function BooksPage() {
  const books = Route.useLoaderData()

  return (
    <div className="mx-auto max-w-6xl px-4 py-12">
      <header className="mb-10 flex flex-col items-center text-center sm:mb-12">
        <div className="flex w-full max-w-xs items-center gap-4 sm:max-w-sm">
          <span
            aria-hidden="true"
            className="h-px flex-1 bg-linear-to-r from-copper/45 to-transparent"
          />
          <KhizanaCrest />
          <span
            aria-hidden="true"
            className="h-px flex-1 bg-linear-to-l from-copper/45 to-transparent"
          />
        </div>
        <h1 className="mt-3 font-heading text-3xl font-semibold text-foreground sm:text-4xl">
          {t.heading}
        </h1>
        <p className="mt-2 max-w-2xl text-lg leading-relaxed text-pretty text-muted-foreground">
          {t.intro}
        </p>
      </header>

      {books.length === 0 ? (
        <p className="text-muted-foreground">{t.empty}</p>
      ) : (
        <BookShelves books={books} />
      )}

      <section aria-labelledby="books-video-title" className="mt-16">
        <div className="mb-6 flex items-center gap-4">
          <h2 id="books-video-title" className="text-xl font-semibold sm:text-2xl">
            {t.videoTitle}
          </h2>
          <span
            aria-hidden="true"
            className="h-px flex-1 bg-linear-to-l from-copper/40 to-transparent"
          />
        </div>
        <YouTubeEmbed url={BOOKS_VIDEO_URL} title={t.videoTitle} />
      </section>
    </div>
  )
}
