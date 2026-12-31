import { Link } from '@tanstack/react-router'
import { cn } from 'cn'

import { content } from '@/content'
import { formatDate, formatDateParts } from '@/lib/format'
import type { PostSummary } from '@/sanity/posts'

/**
 * Articles for the home page: a plain chronological list on mobile, and a
 * two-panel Ablaq featured frontispiece above a balanced two-column grid on
 * desktop.
 */
export function PostGrid({
  posts,
  headingLevel = 'h2',
}: {
  posts: PostSummary[]
  /** `h3` when the grid sits under its own section heading. */
  headingLevel?: 'h2' | 'h3'
}) {
  if (posts.length === 0) {
    return <p className="text-muted-foreground">{content.blog.empty}</p>
  }

  const Heading = headingLevel

  return (
    <ol className="grid gap-x-10 md:grid-cols-2 lg:gap-x-12">
      {posts.map((post, index) => {
        if (index === 0) {
          const { day, monthYear } = formatDateParts(post.publishedAt)

          return (
            <li
              key={post._id}
              className={cn('md:col-span-2', posts.length > 1 && 'pb-7 md:mb-8 md:pb-0')}
            >
              <article className="group relative md:grid md:grid-cols-[224px_minmax(0,1fr)] md:rounded-3xl md:border md:border-border/90 md:bg-card md:p-2.5 md:shadow-card-depth md:transition-all md:duration-200 md:hover:-translate-y-0.5 md:hover:border-copper/60 md:hover:shadow-card-depth-hover md:active:translate-y-0 md:active:shadow-card-depth-active motion-reduce:transition-none motion-reduce:hover:translate-y-0 lg:grid-cols-[264px_minmax(0,1fr)]">
                <div
                  data-slot="featured-plaque"
                  className="relative hidden overflow-hidden rounded-lg px-6 py-8 text-center md:flex md:flex-col md:items-center md:justify-center"
                >
                  <span
                    aria-hidden="true"
                    data-slot="featured-plaque-frame"
                    className="pointer-events-none absolute inset-2.5 rounded-sm"
                  />
                  <ShamsaWatermark />
                  <div className="relative flex flex-col items-center gap-3">
                    <KhatamMark />
                    <p data-slot="featured-plaque-kicker" className="text-xs font-medium">
                      {content.blog.latestArticle}
                    </p>
                    <span
                      aria-hidden="true"
                      data-slot="featured-plaque-rule"
                      className="h-px w-10"
                    />
                    <time dateTime={post.publishedAt} className="flex flex-col items-center">
                      <span className="font-heading text-4xl leading-none font-bold tabular-nums lg:text-5xl">
                        {day}
                      </span>
                      <span data-slot="featured-plaque-soft" className="mt-2 text-base font-medium">
                        {' '}
                        {monthYear}
                      </span>
                    </time>
                  </div>
                </div>

                <div className="flex flex-col gap-2.5 md:justify-center md:gap-3.5 md:px-6 md:py-5 lg:px-8 lg:py-6">
                  <PostMeta post={post} className="md:hidden" />
                  {post.categories?.length ? (
                    <ul
                      className="hidden flex-wrap gap-2 md:flex"
                      aria-label={content.blog.categoriesLabel}
                    >
                      {post.categories.map((category) => (
                        <li
                          key={category}
                          className="rounded-full bg-secondary px-3 py-0.5 text-sm text-muted-foreground"
                        >
                          {category}
                        </li>
                      ))}
                    </ul>
                  ) : null}
                  <Heading className="text-xl leading-snug font-bold text-balance sm:text-2xl sm:leading-snug md:text-3xl md:leading-snug">
                    <Link
                      to="/blog/$slug"
                      params={{ slug: post.slug }}
                      className="link-hover rounded-sm outline-none hover:text-primary focus-visible:text-primary focus-visible:ring-3 focus-visible:ring-ring/50 md:after:absolute md:after:inset-0 md:group-hover:text-primary"
                    >
                      {post.title}
                    </Link>
                  </Heading>
                  {post.excerpt ? (
                    <p className="line-clamp-3 text-lg leading-relaxed text-pretty text-muted-foreground md:line-clamp-none md:max-w-2xl md:leading-loose">
                      {post.excerpt}
                    </p>
                  ) : null}
                </div>
              </article>
            </li>
          )
        }

        const itemBorder =
          index === 1 || index === 2
            ? 'border-t border-border py-7 md:border-t-0 md:pt-0'
            : 'border-t border-border py-7'

        return (
          <li key={post._id} className={itemBorder}>
            <article className="flex flex-col gap-2.5">
              <PostMeta post={post} />
              <Heading className="text-xl leading-snug font-bold text-balance sm:text-2xl sm:leading-snug">
                <Link
                  to="/blog/$slug"
                  params={{ slug: post.slug }}
                  className="link-hover rounded-sm outline-none hover:text-primary focus-visible:text-primary focus-visible:ring-3 focus-visible:ring-ring/50"
                >
                  {post.title}
                </Link>
              </Heading>
              {post.excerpt ? (
                <p className="line-clamp-3 text-lg leading-relaxed text-pretty text-muted-foreground">
                  {post.excerpt}
                </p>
              ) : null}
            </article>
          </li>
        )
      })}
    </ol>
  )
}

function PostMeta({ post, className }: { post: PostSummary; className?: string }) {
  return (
    <p
      className={cn(
        'flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-muted-foreground',
        className,
      )}
    >
      <time dateTime={post.publishedAt}>{formatDate(post.publishedAt)}</time>
      {post.categories?.length ? <span>{post.categories.join('، ')}</span> : null}
    </p>
  )
}

/** Eight-pointed Khatam star with a rotated diamond center. */
function KhatamMark() {
  return (
    <svg
      viewBox="0 0 24 24"
      aria-hidden="true"
      focusable="false"
      data-slot="featured-plaque-ornament"
      className="size-5"
    >
      <rect
        x="5"
        y="5"
        width="14"
        height="14"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.15"
      />
      <rect
        x="5"
        y="5"
        width="14"
        height="14"
        transform="rotate(45 12 12)"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.15"
      />
      <rect
        x="10.2"
        y="10.2"
        width="3.6"
        height="3.6"
        transform="rotate(45 12 12)"
        fill="currentColor"
      />
    </svg>
  )
}

/** Faint eight-lobed Mamluk Shamsa watermark framing the date plaque. */
function ShamsaWatermark() {
  return (
    <svg
      viewBox="0 0 96 96"
      aria-hidden="true"
      focusable="false"
      data-slot="featured-plaque-ornament"
      className="pointer-events-none absolute top-1/2 left-1/2 size-52 -translate-x-1/2 -translate-y-1/2 opacity-15 transition-opacity duration-300 group-hover:opacity-25"
    >
      <path
        d="M 35.37 17.51 C 38.2 11.5 44.8 10.2 48 5 C 51.2 10.2 57.8 11.5 60.63 17.51 C 66.88 15.26 72.47 19.01 78.41 17.59 C 76.99 23.53 80.74 29.12 78.49 35.37 C 84.5 38.2 85.8 44.8 91 48 C 85.8 51.2 84.5 57.8 78.49 60.63 C 80.74 66.88 76.99 72.47 78.41 78.41 C 72.47 76.99 66.88 80.74 60.63 78.49 C 57.8 84.5 51.2 85.8 48 91 C 44.8 85.8 38.2 84.5 35.37 78.49 C 29.12 80.74 23.53 76.99 17.59 78.41 C 19.01 72.47 15.26 66.88 17.51 60.63 C 11.5 57.8 10.2 51.2 5 48 C 10.2 44.8 11.5 38.2 17.51 35.37 C 15.26 29.12 19.01 23.53 17.59 17.59 C 23.53 19.01 29.12 15.26 35.37 17.51 Z"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.1"
        strokeLinejoin="round"
      />
      <circle cx="48" cy="48" r="33" fill="none" stroke="currentColor" strokeWidth="0.9" />
      <circle cx="48" cy="48" r="29" fill="none" stroke="currentColor" strokeWidth="1" />
      <rect
        x="27.5"
        y="27.5"
        width="41"
        height="41"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.15"
      />
      <rect
        x="27.5"
        y="27.5"
        width="41"
        height="41"
        transform="rotate(45 48 48)"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.15"
      />
      <rect
        x="31.5"
        y="31.5"
        width="33"
        height="33"
        fill="none"
        stroke="currentColor"
        strokeWidth="0.85"
      />
      <rect
        x="31.5"
        y="31.5"
        width="33"
        height="33"
        transform="rotate(45 48 48)"
        fill="none"
        stroke="currentColor"
        strokeWidth="0.85"
      />
    </svg>
  )
}
