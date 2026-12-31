import { Link } from '@tanstack/react-router'
import { Fragment, useId } from 'react'

import { SanityBook3D, book3DToneAt } from '@/components/books/sanity-book-3d'
import { content } from '@/content'
import type { BookSummary } from '@/sanity/books'

type StackVolume = {
  tone: 'lapis' | 'sandstone' | 'verdigris' | 'turquoise' | 'basalt'
  facing: 'spine' | 'pages'
  tier: 'top' | 'mid' | 'base'
  size: 'sm' | 'md' | 'lg'
  shift?: 'start' | 'end'
}

const PRIMARY_STACK: readonly StackVolume[] = [
  { tone: 'lapis', facing: 'spine', tier: 'top', size: 'sm', shift: 'end' },
  { tone: 'sandstone', facing: 'pages', tier: 'mid', size: 'md', shift: 'start' },
  { tone: 'verdigris', facing: 'spine', tier: 'base', size: 'lg' },
]

const SECONDARY_STACK: readonly StackVolume[] = [
  { tone: 'basalt', facing: 'pages', tier: 'top', size: 'sm', shift: 'start' },
  { tone: 'turquoise', facing: 'spine', tier: 'base', size: 'md', shift: 'end' },
]

/**
 * Responsive visibility class for a shelf plank placed after `index`, so every
 * row ends with one full-width plank in both the 2-column mobile grid and the
 * 3-column `sm+` grid without JavaScript measurement.
 */
export function shelfVisibilityClass(index: number, total: number): string | null {
  const isLast = index === total - 1
  const endsMobileRow = isLast || (index + 1) % 2 === 0
  const endsDesktopRow = isLast || (index + 1) % 3 === 0

  if (endsMobileRow && endsDesktopRow) return 'block'
  if (endsMobileRow) return 'block sm:hidden'
  if (endsDesktopRow) return 'hidden sm:block'
  return null
}

/**
 * Responsive visibility classes for decorative horizontal book stacks filling
 * any trailing open slots on the final shelf row without mutating grid order.
 */
export function emptySlotClasses(total: number): string[] {
  if (total === 0) return []
  const mobileEmpty = total % 2 === 0 ? 0 : 1
  const desktopEmpty = (3 - (total % 3)) % 3
  const classes: string[] = []

  if (mobileEmpty >= 1 && desktopEmpty >= 1) classes.push('flex')
  else if (mobileEmpty >= 1) classes.push('flex sm:hidden')
  else if (desktopEmpty >= 1) classes.push('hidden sm:flex')

  if (desktopEmpty === 2) classes.push('hidden sm:flex')

  return classes
}

/** Mamluk folding wooden bookstand (*Rehal*) crest holding an open manuscript under a Khatam star. */
export function KhizanaCrest() {
  return (
    <svg
      viewBox="0 0 80 56"
      aria-hidden="true"
      focusable="false"
      className="h-12 w-16 shrink-0 text-copper sm:h-14 sm:w-20"
    >
      {/* Small eight-pointed Khatam star above the manuscript */}
      <rect
        x="36.5"
        y="6.5"
        width="7"
        height="7"
        fill="none"
        stroke="currentColor"
        strokeWidth="1"
        strokeOpacity="0.85"
      />
      <rect
        x="36.5"
        y="6.5"
        width="7"
        height="7"
        transform="rotate(45 40 10)"
        fill="none"
        stroke="currentColor"
        strokeWidth="1"
        strokeOpacity="0.85"
      />
      <rect
        x="38.2"
        y="8.2"
        width="3.6"
        height="3.6"
        transform="rotate(45 40 10)"
        className="text-primary"
        fill="currentColor"
        fillOpacity="0.9"
      />

      {/* Open manuscript cradled in the Rehal */}
      <path
        d="M 40 33.5 C 32.5 29.2 23.5 27.6 14 29 L 17 21.2 C 26 19.9 33.5 21.7 40 26.8"
        fill="currentColor"
        fillOpacity="0.07"
        stroke="currentColor"
        strokeWidth="1.2"
        strokeLinejoin="round"
      />
      <path
        d="M 40 33.5 C 47.5 29.2 56.5 27.6 66 29 L 63 21.2 C 54 19.9 46.5 21.7 40 26.8"
        fill="currentColor"
        fillOpacity="0.07"
        stroke="currentColor"
        strokeWidth="1.2"
        strokeLinejoin="round"
      />
      <line x1="40" y1="26.8" x2="40" y2="33.5" stroke="currentColor" strokeWidth="1" />

      {/* Faint manuscript text ruling lines */}
      <path
        d="M 21 23.5 C 26.5 23 31.8 24 36.2 26.5 M 20 26.3 C 25.8 25.6 31.5 26.6 36.2 29.2"
        fill="none"
        stroke="currentColor"
        strokeWidth="0.75"
        strokeOpacity="0.45"
        strokeLinecap="round"
      />
      <path
        d="M 59 23.5 C 53.5 23 48.2 24 43.8 26.5 M 60 26.3 C 54.2 25.6 48.5 26.6 43.8 29.2"
        fill="none"
        stroke="currentColor"
        strokeWidth="0.75"
        strokeOpacity="0.45"
        strokeLinecap="round"
      />

      {/* Symmetrical folding Rehal X-frame stand */}
      <path
        d="M 12 27.5 L 57 52 H 64 L 19 27.5 Z"
        fill="currentColor"
        fillOpacity="0.1"
        stroke="currentColor"
        strokeWidth="1.2"
        strokeLinejoin="round"
      />
      <path
        d="M 68 27.5 L 23 52 H 16 L 61 27.5 Z"
        fill="currentColor"
        fillOpacity="0.14"
        stroke="currentColor"
        strokeWidth="1.2"
        strokeLinejoin="round"
      />
      {/* Carved pointed arch detail beneath the hinge */}
      <path
        d="M 32.5 52 Q 40 45 47.5 52"
        fill="none"
        stroke="currentColor"
        strokeWidth="0.9"
        strokeOpacity="0.55"
        strokeLinecap="round"
      />
      {/* Hinge diamond pin */}
      <rect
        x="38.2"
        y="38.2"
        width="3.6"
        height="3.6"
        transform="rotate(45 40 40)"
        className="fill-background"
        stroke="currentColor"
        strokeWidth="1"
      />
    </svg>
  )
}

/** Pure carved walnut wood-on-wood relief medallion centered along each shelf front face. */
function ShelfMedallion() {
  return (
    <svg viewBox="0 0 56 14" aria-hidden="true" focusable="false" data-slot="bookshelf-medallion">
      {/* Walnut backdrop breaks the routed molding cleanly on either side */}
      <path
        d="M 2 7 C 6 5.9 8.2 2 12.6 2 H 43.4 C 47.8 2 50 5.9 54 7 C 50 8.1 47.8 12 43.4 12 H 12.6 C 8.2 12 6 8.1 2 7 Z"
        fill="var(--shelf-face-mid)"
      />
      {/* Subtle downward-shifted wood catch-light */}
      <g
        transform="translate(0 0.7)"
        fill="none"
        stroke="var(--shelf-carve-light)"
        strokeLinejoin="round"
      >
        <path
          d="M 2 7 C 6 5.9 8.2 2 12.6 2 H 43.4 C 47.8 2 50 5.9 54 7 C 50 8.1 47.8 12 43.4 12 H 12.6 C 8.2 12 6 8.1 2 7 Z"
          strokeWidth="0.9"
        />
        <path d="M 13.5 5.2 L 15.3 7 L 13.5 8.8 L 11.7 7 Z" strokeWidth="0.7" />
        <path d="M 42.5 5.2 L 44.3 7 L 42.5 8.8 L 40.7 7 Z" strokeWidth="0.7" />
        <rect x="25.8" y="4.8" width="4.4" height="4.4" strokeWidth="0.8" />
        <rect
          x="25.8"
          y="4.8"
          width="4.4"
          height="4.4"
          transform="rotate(45 28 7)"
          strokeWidth="0.8"
        />
      </g>
      {/* Carved shadow outline and Khatam star */}
      <g fill="none" stroke="var(--shelf-carve-shadow)" strokeLinejoin="round">
        <path
          d="M 2 7 C 6 5.9 8.2 2 12.6 2 H 43.4 C 47.8 2 50 5.9 54 7 C 50 8.1 47.8 12 43.4 12 H 12.6 C 8.2 12 6 8.1 2 7 Z"
          strokeWidth="0.95"
        />
        <line x1="17.5" y1="7" x2="22" y2="7" strokeWidth="0.75" />
        <line x1="34" y1="7" x2="38.5" y2="7" strokeWidth="0.75" />
        <rect x="25.8" y="4.8" width="4.4" height="4.4" strokeWidth="0.85" />
        <rect
          x="25.8"
          y="4.8"
          width="4.4"
          height="4.4"
          transform="rotate(45 28 7)"
          strokeWidth="0.85"
        />
      </g>
      <path d="M 13.5 5.2 L 15.3 7 L 13.5 8.8 L 11.7 7 Z" fill="var(--shelf-carve-shadow)" />
      <path d="M 42.5 5.2 L 44.3 7 L 42.5 8.8 L 40.7 7 Z" fill="var(--shelf-carve-shadow)" />
      <rect
        x="26.9"
        y="5.9"
        width="2.2"
        height="2.2"
        transform="rotate(45 28 7)"
        fill="var(--shelf-carve-shadow)"
      />
    </svg>
  )
}

/** Carved walnut Mamluk pointed-ogee corbel bracket supporting each shelf end. */
function ShelfCorbel({ side }: { side: 'start' | 'end' }) {
  const gradId = `corbel-wood-${useId().replaceAll(':', '')}`

  return (
    <svg
      viewBox="0 0 36 28"
      aria-hidden="true"
      focusable="false"
      data-slot="bookshelf-corbel"
      data-side={side}
    >
      <defs>
        <linearGradient id={gradId} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="var(--shelf-face-bottom)" />
          <stop offset="46%" stopColor="var(--shelf-face-mid)" />
          <stop offset="100%" stopColor="var(--shelf-face-bottom)" />
        </linearGradient>
      </defs>
      <path
        d="M 1 0 H 35 V 4.5 C 35 9.5 31 11.5 27.5 14 C 24 16.5 22 21.5 18 26.5 C 14 21.5 12 16.5 8.5 14 C 5 11.5 1 9.5 1 4.5 Z"
        fill={`url(#${gradId})`}
        stroke="var(--shelf-corbel-edge)"
        strokeWidth="1"
        strokeLinejoin="round"
      />
      <path d="M 1 0 H 35 V 4.2 C 28 5.2 8 5.2 1 4.2 Z" fill="var(--shelf-corbel-shade)" />
      {/* Carved wood-on-wood inner pointed-ogee recess and diamond */}
      <g
        transform="translate(0 0.7)"
        fill="none"
        stroke="var(--shelf-carve-light)"
        strokeLinejoin="round"
      >
        <path
          d="M 5.5 4.8 H 30.5 C 30.5 8.6 27.2 10.6 24.4 12.6 C 21.5 14.8 20 18.8 18 22 C 16 18.8 14.5 14.8 11.6 12.6 C 8.8 10.6 5.5 8.6 5.5 4.8 Z"
          strokeWidth="0.85"
        />
        <path d="M 18 7.8 L 20.6 10.4 L 18 13 L 15.4 10.4 Z" strokeWidth="0.7" />
      </g>
      <path
        d="M 5.5 4.8 H 30.5 C 30.5 8.6 27.2 10.6 24.4 12.6 C 21.5 14.8 20 18.8 18 22 C 16 18.8 14.5 14.8 11.6 12.6 C 8.8 10.6 5.5 8.6 5.5 4.8 Z"
        fill="none"
        stroke="var(--shelf-carve-shadow)"
        strokeWidth="0.95"
        strokeLinejoin="round"
      />
      <path d="M 18 7.8 L 20.6 10.4 L 18 13 L 15.4 10.4 Z" fill="var(--shelf-carve-shadow)" />
    </svg>
  )
}

/** A horizontal stack of CSS 3D hardcover volumes filling open shelf space. */
function BookStack({ volumes }: { volumes: readonly StackVolume[] }) {
  return (
    <>
      <span data-slot="book-stack-shadow" />
      {volumes.map((volume) => (
        <span
          key={`${volume.tone}-${volume.tier}`}
          data-slot="book-stack-volume"
          data-tone={volume.tone}
          data-tier={volume.tier}
          data-size={volume.size}
          data-shift={volume.shift}
        >
          <span data-slot="book-stack-cover" />
          <span data-slot="book-stack-front" data-facing={volume.facing}>
            {volume.facing === 'pages' ? (
              <>
                <span data-slot="book-stack-board" data-edge="top" />
                <span data-slot="book-stack-pages" />
                <span data-slot="book-stack-board" data-edge="bottom" />
              </>
            ) : null}
          </span>
        </span>
      ))}
    </>
  )
}

/** Subtle static stone dust settled along one quiet area of the root wall above the alcove lintel. */
function AlcoveDust() {
  const filterId = `alcove-dust-${useId().replaceAll(':', '')}`

  return (
    <div data-slot="bookshelf-alcove-dust" aria-hidden="true">
      <svg data-slot="bookshelf-alcove-dust-grain" aria-hidden="true" focusable="false">
        <defs>
          <filter id={filterId} x="0" y="0" width="100%" height="100%">
            <feTurbulence
              type="fractalNoise"
              baseFrequency="0.82"
              numOctaves="3"
              seed="7"
              result="noise"
            />
            <feColorMatrix
              type="matrix"
              in="noise"
              values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 3.2 -1.95"
              result="specks"
            />
            <feFlood floodColor="var(--alcove-dust-grain)" result="tint" />
            <feComposite in="tint" in2="specks" operator="in" />
          </filter>
        </defs>
        <rect width="100%" height="100%" filter={`url(#${filterId})`} />
      </svg>
    </div>
  )
}

/** Recessed limestone library wall backdrop with incised Mamluk girih pattern and blind arch. */
function AlcoveBackdrop() {
  const patternId = `alcove-girih-${useId().replaceAll(':', '')}`

  return (
    <div data-slot="bookshelf-alcove-wall" aria-hidden="true">
      <svg data-slot="bookshelf-alcove-pattern" aria-hidden="true" focusable="false">
        <defs>
          <pattern id={patternId} width="72" height="72" patternUnits="userSpaceOnUse">
            <g fill="none" stroke="var(--alcove-pattern)" strokeWidth="0.85">
              <rect x="21" y="21" width="30" height="30" />
              <rect x="21" y="21" width="30" height="30" transform="rotate(45 36 36)" />
              <path d="M 36 26 L 46 36 L 36 46 L 26 36 Z" />
              <line x1="36" y1="0" x2="36" y2="14.79" />
              <line x1="36" y1="57.21" x2="36" y2="72" />
              <line x1="0" y1="36" x2="14.79" y2="36" />
              <line x1="57.21" y1="36" x2="72" y2="36" />
              <line x1="0" y1="0" x2="21" y2="21" />
              <line x1="72" y1="0" x2="51" y2="21" />
              <line x1="72" y1="72" x2="51" y2="51" />
              <line x1="0" y1="72" x2="21" y2="51" />
            </g>
          </pattern>
        </defs>
        <rect width="100%" height="100%" fill={`url(#${patternId})`} />
      </svg>
      <span data-slot="bookshelf-alcove-frame" />
      <svg
        data-slot="bookshelf-alcove-arch"
        viewBox="0 0 1000 72"
        preserveAspectRatio="none"
        aria-hidden="true"
        focusable="false"
      >
        <path
          d="M 0 0 H 1000 V 72 C 1000 34, 920 18, 740 14 C 610 11, 535 9, 500 2 C 465 9, 390 11, 260 14 C 80 18, 0 34, 0 72 Z"
          fill="var(--alcove-arch-fill)"
        />
        <path
          d="M 0 72 C 0 34, 80 18, 260 14 C 390 11, 465 9, 500 2 C 535 9, 610 11, 740 14 C 920 18, 1000 34, 1000 72"
          fill="none"
          stroke="var(--alcove-arch-line)"
          strokeWidth="1"
          vectorEffect="non-scaling-stroke"
        />
        <path
          d="M 6 72 C 6 40, 86 24, 264 20 C 392 17, 466 15, 500 8 C 534 15, 608 17, 736 20 C 914 24, 994 40, 994 72"
          fill="none"
          stroke="var(--alcove-arch-line)"
          strokeOpacity="0.55"
          strokeWidth="0.75"
          vectorEffect="non-scaling-stroke"
        />
      </svg>
    </div>
  )
}

/** Parchment flyleaf revealed inside a book on hover or focus, using phrasing content valid inside `<Link>`. */
function BookInsidePage({ book }: { book: BookSummary }) {
  const hasSubtitle = Boolean(book.subtitle)
  const hasDescription = Boolean(book.description)

  return (
    <span data-slot="book-inside">
      <span data-slot="book-inside-body">
        {hasSubtitle ? <span data-slot="book-inside-subtitle">{book.subtitle}</span> : null}
        {hasDescription ? (
          <span data-slot="book-inside-description" data-compact={hasSubtitle ? '' : undefined}>
            {book.description}
          </span>
        ) : null}
        {!hasSubtitle && !hasDescription ? (
          <span data-slot="book-inside-subtitle">{book.title}</span>
        ) : null}
      </span>
      {book.publishedYear != null ? (
        <span data-slot="book-inside-year">
          <span>{content.books.publishedYear}</span>
          <span data-slot="book-inside-year-value">{book.publishedYear}</span>
        </span>
      ) : null}
    </span>
  )
}

/** Books as 3D volumes resting on carved walnut shelves inside a recessed limestone alcove. */
export function BookShelves({ books }: { books: BookSummary[] }) {
  if (books.length === 0) return null

  const fillerSlots = emptySlotClasses(books.length)

  return (
    <div
      data-slot="bookshelf-alcove"
      className="relative rounded-2xl px-3 pt-8 pb-2 sm:px-5 sm:pt-10 md:px-8 md:pt-12 lg:px-12"
    >
      <AlcoveDust />
      <AlcoveBackdrop />
      <ul
        data-slot="bookshelf"
        className="grid grid-cols-2 items-end justify-items-center gap-x-3 pt-4 pb-10 sm:grid-cols-3 sm:gap-x-4 md:gap-x-6"
      >
        {books.map((book, index) => {
          const isLast = index === books.length - 1
          const shelfClass = shelfVisibilityClass(index, books.length)
          return (
            <Fragment key={book._id}>
              <li data-slot="bookshelf-book">
                <Link
                  to="/books/$slug"
                  params={{ slug: book.slug }}
                  aria-label={book.title}
                  title={book.title}
                  className="block rounded-sm outline-none focus-visible:outline-2 focus-visible:outline-offset-8 focus-visible:outline-ring"
                >
                  <SanityBook3D
                    book={book}
                    tone={book3DToneAt(index)}
                    width={180}
                    angle={18}
                    typeset
                    hideSubtitle
                    openOnHover
                    inside={<BookInsidePage book={book} />}
                  />
                </Link>
              </li>
              {isLast
                ? fillerSlots.map((slotClass, slotIndex) => (
                    <li
                      key={`stack-${slotIndex}`}
                      role="presentation"
                      aria-hidden="true"
                      data-slot="book-stack"
                      data-stack={slotIndex === 0 ? 'primary' : 'secondary'}
                      className={slotClass}
                    >
                      <BookStack volumes={slotIndex === 0 ? PRIMARY_STACK : SECONDARY_STACK} />
                    </li>
                  ))
                : null}
              {shelfClass ? (
                <li
                  role="presentation"
                  aria-hidden="true"
                  data-slot="bookshelf-plank"
                  data-grain={index % 4}
                  className={shelfClass}
                >
                  <span data-slot="bookshelf-top" />
                  <span data-slot="bookshelf-face">
                    <span data-slot="bookshelf-molding" />
                    <ShelfMedallion />
                  </span>
                  <ShelfCorbel side="start" />
                  <ShelfCorbel side="end" />
                </li>
              ) : null}
            </Fragment>
          )
        })}
      </ul>
    </div>
  )
}
