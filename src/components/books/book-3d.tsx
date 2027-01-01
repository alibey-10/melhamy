import { createPointerKind } from '@ui-sdk/core'
import { usePreference } from '@ui-sdk/react/preferences'
import { Toggle } from '@ui-sdk/react/toggle'
import type { CSSProperties, PointerEvent, ReactNode } from 'react'

import { content } from '@/content'
import { fill } from '@/lib/format'

export const BOOK_3D_TONES = [
  'marble',
  'rose',
  'ochre',
  'sandstone',
  'verdigris',
  'turquoise',
  'lapis',
  'basalt',
] as const

export type Book3DTone = (typeof BOOK_3D_TONES)[number]

const pointerKind = createPointerKind()

const TILT_X = 12
const TILT_Y = 18

/**
 * A hardcover book drawn in CSS 3D, with a light that follows the pointer across
 * its cover. The spine sits on the right in right-to-left pages, as Arabic books
 * are bound, and on the left otherwise. Pass `inside` to make it a toggle that
 * swings the cover open on its hinge.
 */
export function Book3D({
  title,
  subtitle,
  author,
  image,
  tone = 'marble',
  width = 180,
  depth = 28,
  ratio = 4 / 3,
  angle = 28,
  tilt = true,
  binding,
  inside,
  openOnHover = false,
  open,
  defaultOpen,
  onOpenChange,
  className,
  style,
}: {
  title: string
  /** Printed under the title on a typeset cover. */
  subtitle?: string
  author?: string
  /** A cover image. Without one, the cover is typeset from `title` and `author`. */
  image?: { src: string; alt?: string }
  tone?: Book3DTone
  /** Cover width in CSS pixels. */
  width?: number
  /** Spine thickness in CSS pixels. */
  depth?: number
  /** Height divided by width. */
  ratio?: number
  /** Resting turn toward the spine, in degrees. */
  angle?: number
  /** Tilt toward the pointer and move the light with it. Mouse and pen only. */
  tilt?: boolean
  /** Which edge the spine is on. Defaults to the page's direction. */
  binding?: 'left' | 'right'
  /** The first page, shown when the cover opens. Makes the book a toggle unless `openOnHover` is set. */
  inside?: ReactNode
  /** Opens the cover on hover or focus-within without rendering a nested toggle button. */
  openOnHover?: boolean
  open?: boolean
  defaultOpen?: boolean
  onOpenChange?: (open: boolean) => void
  className?: string
  style?: CSSProperties
}) {
  const { hover } = usePreference(pointerKind)
  const tilting = tilt && !openOnHover && hover === 'hover'

  const root = {
    'data-book-3d': '',
    'data-tone': tone,
    'data-binding': binding,
    'data-open-hover': openOnHover ? '' : undefined,
    className,
    style: {
      '--book-w': `${width}px`,
      '--book-d': `${depth}px`,
      '--book-ratio': ratio,
      '--book-angle': `${angle}deg`,
      ...style,
    } as CSSProperties,
    onPointerMove: tilting ? lean : undefined,
    onPointerLeave: tilting ? settle : undefined,
  }

  const book = (
    <>
      <span data-slot="book-3d-shadow" aria-hidden />
      <span data-slot="book-3d-object">
        <span data-slot="book-3d-back" aria-hidden />
        <span data-slot="book-3d-spine" aria-hidden>
          <span data-slot="book-3d-spine-title">{title}</span>
        </span>
        <span data-slot="book-3d-edge" aria-hidden />
        <span data-slot="book-3d-top" aria-hidden />
        {inside != null && <span data-slot="book-3d-page">{inside}</span>}
        <span data-slot="book-3d-cover">
          <span data-slot="book-3d-front">
            {image ? (
              <img
                data-slot="book-3d-image"
                src={image.src}
                alt={image.alt ?? title}
                draggable={false}
              />
            ) : (
              <>
                <span data-slot="book-3d-grain" aria-hidden="true" />
                <CoverArt title={title} subtitle={subtitle} author={author} />
              </>
            )}
            <span data-slot="book-3d-hinge" aria-hidden />
            <span data-slot="book-3d-glare" aria-hidden />
          </span>
          {inside != null && <span data-slot="book-3d-lining" aria-hidden />}
        </span>
      </span>
    </>
  )

  if (inside == null || openOnHover) {
    return <span {...root}>{book}</span>
  }

  return (
    <Toggle
      {...root}
      aria-label={fill(content.book3d.open, { title })}
      pressed={open}
      defaultPressed={defaultOpen}
      onPressedChange={onOpenChange && ((pressed) => onOpenChange(pressed))}
    >
      {book}
    </Toggle>
  )
}

function CoverArt({
  title,
  subtitle,
  author,
}: {
  title: string
  subtitle?: string
  author?: string
}) {
  return (
    <span data-slot="book-3d-art">
      <CoverCorners />
      <MamlukFinial />
      <span data-slot="book-3d-title">{title}</span>
      {subtitle && <span data-slot="book-3d-subtitle">{subtitle}</span>}
      {author && <span data-slot="book-3d-author">{author}</span>}
    </span>
  )
}

const COVER_CORNERS = ['tl', 'tr', 'br', 'bl'] as const

function CoverCorners() {
  return (
    <>
      {COVER_CORNERS.map((corner) => (
        <svg
          key={corner}
          data-slot="book-3d-corner"
          data-corner={corner}
          viewBox="0 0 20 20"
          aria-hidden="true"
          focusable="false"
        >
          <path
            d="M 1 18 V 5 C 1 2.8, 2.8 1, 5 1 H 18"
            fill="none"
            stroke="currentColor"
            strokeWidth="1"
            strokeOpacity="0.7"
          />
          <path
            d="M 1 11 C 5.5 11, 11 5.5, 11 1"
            fill="none"
            stroke="currentColor"
            strokeWidth="0.85"
            strokeOpacity="0.55"
          />
          <path d="M 4.5 4.5 L 7 4.5 L 4.5 7 Z" fill="currentColor" fillOpacity="0.5" />
        </svg>
      ))}
    </>
  )
}

/** Mamluk pointed-ogee palmette and symmetrical Rumi scroll headpiece for typeset bindings. */
function MamlukFinial() {
  return (
    <svg data-slot="book-3d-ornament" viewBox="0 0 120 44" aria-hidden="true" focusable="false">
      <path
        d="M 60 3 C 63.5 9, 71 12.5, 71 20 C 71 25.5, 66 29.5, 60 31 C 54 29.5, 49 25.5, 49 20 C 49 12.5, 56.5 9, 60 3 Z"
        fill="currentColor"
        fillOpacity="0.11"
        stroke="currentColor"
        strokeWidth="1.2"
        strokeLinejoin="round"
      />
      <path
        d="M 60 7.5 C 62.5 11.8, 67.5 14.5, 67.5 19.8 C 67.5 23.8, 64 26.8, 60 27.8 C 56 26.8, 52.5 23.8, 52.5 19.8 C 52.5 14.5, 57.5 11.8, 60 7.5 Z"
        fill="none"
        stroke="currentColor"
        strokeWidth="0.75"
        strokeOpacity="0.6"
      />
      <path
        d="M 60 11 C 61.8 14.5, 63.2 17, 63.2 20 C 63.2 22.5, 61.7 24.4, 60 25.2 C 58.3 24.4, 56.8 22.5, 56.8 20 C 56.8 17, 58.2 14.5, 60 11 Z"
        fill="currentColor"
        fillOpacity="0.22"
        stroke="currentColor"
        strokeWidth="0.95"
        strokeLinejoin="round"
      />
      <path
        d="M 62.6 23.2 C 65.2 21.8, 66.2 18.8, 65.2 15.8 C 63.6 17.4, 62.8 19.8, 62.6 23.2 Z"
        fill="currentColor"
        fillOpacity="0.16"
        stroke="currentColor"
        strokeWidth="0.8"
        strokeLinejoin="round"
      />
      <path
        d="M 57.4 23.2 C 54.8 21.8, 53.8 18.8, 54.8 15.8 C 56.4 17.4, 57.2 19.8, 57.4 23.2 Z"
        fill="currentColor"
        fillOpacity="0.16"
        stroke="currentColor"
        strokeWidth="0.8"
        strokeLinejoin="round"
      />
      <path
        d="M 60 16.2 L 61.6 19.4 L 60 22.6 L 58.4 19.4 Z"
        fill="currentColor"
        fillOpacity="0.85"
      />
      <path
        d="M 60 31 C 62.2 33.4, 62.2 36.6, 60 40.5 C 57.8 36.6, 57.8 33.4, 60 31 Z"
        fill="currentColor"
        fillOpacity="0.28"
        stroke="currentColor"
        strokeWidth="0.95"
        strokeLinejoin="round"
      />
      <path
        d="M 70.5 22.5 C 74.5 16.5, 82 14, 88 17 C 91.5 18.8, 91.8 23.2, 88.2 24.5 C 85.4 25.5, 83.2 23.5, 84.2 21.2"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.15"
        strokeLinecap="round"
      />
      <path
        d="M 49.5 22.5 C 45.5 16.5, 38 14, 32 17 C 28.5 18.8, 28.2 23.2, 31.8 24.5 C 34.6 25.5, 36.8 23.5, 35.8 21.2"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.15"
        strokeLinecap="round"
      />
      <path
        d="M 72.5 22.5 C 75.5 27.5, 81.5 29.5, 86.5 27.5"
        fill="none"
        stroke="currentColor"
        strokeWidth="0.85"
        strokeOpacity="0.7"
        strokeLinecap="round"
      />
      <path
        d="M 47.5 22.5 C 44.5 27.5, 38.5 29.5, 33.5 27.5"
        fill="none"
        stroke="currentColor"
        strokeWidth="0.85"
        strokeOpacity="0.7"
        strokeLinecap="round"
      />
      <path
        d="M 91.2 22.5 H 99.5 M 28.8 22.5 H 20.5"
        fill="none"
        stroke="currentColor"
        strokeWidth="0.95"
        strokeOpacity="0.8"
        strokeLinecap="round"
      />
      <path
        d="M 99.5 22.5 C 103.5 20, 108 20.5, 114.5 22.5 C 108 24.5, 103.5 25, 99.5 22.5 Z"
        fill="currentColor"
        fillOpacity="0.24"
        stroke="currentColor"
        strokeWidth="0.95"
        strokeLinejoin="round"
      />
      <path
        d="M 20.5 22.5 C 16.5 20, 12 20.5, 5.5 22.5 C 12 24.5, 16.5 25, 20.5 22.5 Z"
        fill="currentColor"
        fillOpacity="0.24"
        stroke="currentColor"
        strokeWidth="0.95"
        strokeLinejoin="round"
      />
    </svg>
  )
}

function lean(event: PointerEvent<HTMLElement>) {
  if (event.pointerType === 'touch') return
  const el = event.currentTarget
  const box = el.getBoundingClientRect()
  const x = Math.min(1, Math.max(0, (event.clientX - box.left) / box.width))
  const y = Math.min(1, Math.max(0, (event.clientY - box.top) / box.height))
  el.style.setProperty('--tilt-x', `${(0.5 - y) * TILT_X}deg`)
  el.style.setProperty('--tilt-y', `${(x - 0.5) * TILT_Y}deg`)
  el.style.setProperty('--light-x', `${x * 100}%`)
  el.style.setProperty('--light-y', `${y * 100}%`)
  el.dataset.tilting = ''
}

function settle(event: PointerEvent<HTMLElement>) {
  const el = event.currentTarget
  for (const name of ['--tilt-x', '--tilt-y', '--light-x', '--light-y']) {
    el.style.removeProperty(name)
  }
  delete el.dataset.tilting
}
