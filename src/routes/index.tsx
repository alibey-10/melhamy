import { Link, createFileRoute } from '@tanstack/react-router'
import { HugeiconsIcon } from '@hugeicons/react'
import { ArrowLeft01Icon } from '@hugeicons/core-free-icons'

import { BookCarousel } from '@/components/books/book-carousel'
import { PostList } from '@/components/blog/post-list'
import { Button } from '@/components/ui/button'
import { content } from '@/content'
import { personLd, seo, websiteLd } from '@/lib/seo'
import { getBooks } from '@/sanity/books'
import { getPosts } from '@/sanity/posts'

const t = content.home

/** Articles shown on the home page. */
const LATEST_POSTS = 6

export const Route = createFileRoute('/')({
  loader: async () => {
    const [{ posts }, books] = await Promise.all([getPosts({ data: { page: 1 } }), getBooks()])
    return { posts: posts.slice(0, LATEST_POSTS), books }
  },
  head: () =>
    seo({
      description: content.site.description,
      path: '/',
      type: 'profile',
      jsonLd: [websiteLd(), personLd()],
    }),
  component: Home,
})

function Home() {
  const { posts, books } = Route.useLoaderData()
  return (
    <div className="mx-auto max-w-6xl px-4 py-12">
      <header className="flex flex-col items-start gap-6 sm:flex-row sm:items-center">
        <img
          src="/author.webp"
          alt={content.site.name}
          width={112}
          height={112}
          fetchPriority="high"
          className="size-28 shrink-0 rounded-full border border-copper/60 object-cover"
        />
        <div className="flex flex-col gap-3">
          <h1 className="text-xl font-semibold sm:text-2xl">{content.site.name}</h1>
          <p className="max-w-2xl text-lg leading-loose text-muted-foreground">
            {content.site.tagline}
          </p>
          <Button size="lg" className="w-fit" nativeButton={false} render={<Link to="/about" />}>
            {t.about}
          </Button>
        </div>
      </header>

      {books.length ? (
        <section aria-labelledby="books-title" className="mt-16">
          <SectionHeading id="books-title" title={t.booksTitle} to="/books" more={t.allBooks} />
          <div className="overflow-hidden">
            <BookCarousel books={books} variant="3d-typeset" />
          </div>
        </section>
      ) : null}

      <section aria-labelledby="latest-title" className="mt-16">
        <SectionHeading id="latest-title" title={t.latestTitle} to="/blog" more={t.allPosts} />
        {/* Keep excerpts at a comfortable line length on wide screens. */}
        <div className="max-w-3xl">
          <PostList posts={posts} headingLevel="h3" />
        </div>
      </section>
    </div>
  )
}

/** A section title with a link to the full list beside it. */
function SectionHeading({
  id,
  title,
  to,
  more,
}: {
  id: string
  title: string
  to: '/blog' | '/books'
  more: string
}) {
  return (
    <div className="mb-8 flex items-center justify-between gap-4 border-b border-border pb-3">
      <h2 id={id} className="text-2xl font-semibold">
        {title}
      </h2>
      <Button variant="outline" nativeButton={false} render={<Link to={to} />}>
        {more}
        <HugeiconsIcon icon={ArrowLeft01Icon} data-icon="inline-end" aria-hidden="true" />
      </Button>
    </div>
  )
}
