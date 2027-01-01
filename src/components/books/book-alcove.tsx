import { cn } from 'cn'
import { useId, type ReactNode } from 'react'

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

export function BookAlcove({
  children,
  className,
  showDust = true,
}: {
  children: ReactNode
  className?: string
  showDust?: boolean
}) {
  return (
    <div data-slot="bookshelf-alcove" className={cn('relative rounded-2xl', className)}>
      {showDust ? <AlcoveDust /> : null}
      <AlcoveBackdrop />
      {children}
    </div>
  )
}
