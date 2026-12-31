import { useId } from 'react'
import { Link } from '@tanstack/react-router'
import { HugeiconsIcon } from '@hugeicons/react'
import { Home01Icon } from '@hugeicons/core-free-icons'

import { Button } from '@/components/ui/button'
import { HOME_URL } from '@/constants/urls'
import { content } from '@/content'

const t = content.notFound

const COMPASS_CX = 64
const COMPASS_CY = 82

/** 16 radial ticks (every 22.5°) around the compass dial rim. */
const COMPASS_TICKS = Array.from({ length: 16 }, (_, index) => {
  const angle = (index * 22.5 * Math.PI) / 180
  const cardinal = index % 4 === 0
  const intercardinal = index % 2 === 0
  const inner = cardinal ? 34.5 : intercardinal ? 36 : 37.5
  const outer = 40
  const cos = Math.cos(angle)
  const sin = Math.sin(angle)
  return {
    key: index,
    x1: Number((COMPASS_CX + inner * cos).toFixed(2)),
    y1: Number((COMPASS_CY + inner * sin).toFixed(2)),
    x2: Number((COMPASS_CX + outer * cos).toFixed(2)),
    y2: Number((COMPASS_CY + outer * sin).toFixed(2)),
    cardinal,
    intercardinal,
  }
})

/** Islamic-history-and-art-inspired 404 view shown when no route or record matches. */
export function NotFound() {
  const headingId = useId()

  return (
    <section
      aria-labelledby={headingId}
      className="mx-auto flex max-w-3xl flex-col items-center px-4 py-12 text-center sm:py-20"
    >
      <div className="flex w-full max-w-sm items-center gap-4 sm:max-w-md">
        <span
          aria-hidden="true"
          className="h-px flex-1 bg-linear-to-r from-copper/40 to-transparent"
        />
        <BrassCompass />
        <span
          aria-hidden="true"
          className="h-px flex-1 bg-linear-to-l from-copper/40 to-transparent"
        />
      </div>

      <p className="mt-6 font-heading text-sm font-medium tracking-widest text-copper tabular-nums">
        {t.code}
      </p>

      <h1
        id={headingId}
        className="mt-2 font-heading text-2xl font-semibold text-foreground text-balance sm:text-3xl"
      >
        {t.title}
      </h1>

      <p className="mt-3 max-w-lg text-base leading-relaxed text-pretty text-muted-foreground sm:text-lg sm:leading-relaxed">
        {t.description}
      </p>

      <Button size="lg" className="mt-7" nativeButton={false} render={<Link to={HOME_URL} />}>
        <HugeiconsIcon icon={Home01Icon} data-icon="inline-start" aria-hidden="true" />
        {t.homeAction}
      </Button>
    </section>
  )
}

/** Clean Islamic brass pocket compass with a Mamluk lobed crown, faceted Khatam rose, and two-tone needle. */
function BrassCompass() {
  return (
    <svg
      viewBox="0 0 128 136"
      aria-hidden="true"
      focusable="false"
      className="h-32 w-28 shrink-0 text-copper sm:h-36 sm:w-32"
    >
      {/* Top brass suspension ring (Halqa) */}
      <circle
        cx={COMPASS_CX}
        cy="17"
        r="9"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.75"
        strokeOpacity="0.85"
      />
      <circle
        cx={COMPASS_CX}
        cy="17"
        r="6"
        fill="none"
        stroke="currentColor"
        strokeWidth="0.85"
        strokeOpacity="0.4"
      />

      {/* Sculpted Mamluk lobed crown joining the ring to the compass bezel */}
      <path
        d="M 52 41.75 C 55 35 58 33 60.5 29 C 61.8 27 63 26 64 26 C 65 26 66.2 27 67.5 29 C 70 33 73 35 76 41.75 A 42 42 0 0 0 52 41.75 Z"
        fill="currentColor"
        fillOpacity="0.1"
        stroke="currentColor"
        strokeWidth="1.2"
        strokeOpacity="0.85"
        strokeLinejoin="round"
      />
      <path
        d="M 58.5 38.5 C 60.5 34 62.2 31.8 64 30.5 C 65.8 31.8 67.5 34 69.5 38.5"
        fill="none"
        stroke="currentColor"
        strokeWidth="0.8"
        strokeOpacity="0.45"
        strokeLinecap="round"
      />

      {/* Brass compass case: outer bezel lip, graduated rim, and open dial face */}
      <circle
        cx={COMPASS_CX}
        cy={COMPASS_CY}
        r="45"
        fill="currentColor"
        fillOpacity="0.04"
        stroke="currentColor"
        strokeWidth="1.4"
        strokeOpacity="0.85"
      />
      <circle
        cx={COMPASS_CX}
        cy={COMPASS_CY}
        r="40"
        fill="none"
        stroke="currentColor"
        strokeWidth="1"
        strokeOpacity="0.65"
      />
      <circle
        cx={COMPASS_CX}
        cy={COMPASS_CY}
        r="34.5"
        fill="currentColor"
        fillOpacity="0.03"
        stroke="currentColor"
        strokeWidth="0.85"
        strokeOpacity="0.45"
      />

      {/* 16 directional ticks around the rim */}
      {COMPASS_TICKS.map((tick) => (
        <line
          key={tick.key}
          x1={tick.x1}
          y1={tick.y1}
          x2={tick.x2}
          y2={tick.y2}
          stroke="currentColor"
          strokeWidth={tick.cardinal ? '1.2' : tick.intercardinal ? '0.9' : '0.7'}
          strokeOpacity={tick.cardinal ? '0.75' : tick.intercardinal ? '0.5' : '0.32'}
        />
      ))}

      {/* Sandstone North chevron anchor at 12 o'clock */}
      <path
        d="M 64 41 L 66.8 46.2 L 64 44.8 L 61.2 46.2 Z"
        className="text-primary"
        fill="currentColor"
        fillOpacity="0.8"
      />

      {/* Eight-point faceted compass rose (Khatam geometry) */}
      <path
        d="M 64 75.5 L 79.56 66.44 L 70.5 82 L 79.56 97.56 L 64 88.5 L 48.44 97.56 L 57.5 82 L 48.44 66.44 Z"
        fill="currentColor"
        fillOpacity="0.06"
        stroke="currentColor"
        strokeWidth="0.85"
        strokeOpacity="0.45"
        strokeLinejoin="round"
      />
      <path
        d="M 64 52 L 69.3 76.7 L 94 82 L 69.3 87.3 L 64 112 L 58.7 87.3 L 34 82 L 58.7 76.7 Z"
        fill="currentColor"
        fillOpacity="0.05"
        stroke="currentColor"
        strokeWidth="0.95"
        strokeOpacity="0.55"
        strokeLinejoin="round"
      />
      {/* Faceted alternating shading on the four cardinal rays */}
      <path d="M 64 82 L 64 52 L 69.3 76.7 Z" fill="currentColor" fillOpacity="0.14" />
      <path d="M 64 82 L 94 82 L 69.3 87.3 Z" fill="currentColor" fillOpacity="0.14" />
      <path d="M 64 82 L 64 112 L 58.7 87.3 Z" fill="currentColor" fillOpacity="0.14" />
      <path d="M 64 82 L 34 82 L 58.7 76.7 Z" fill="currentColor" fillOpacity="0.14" />

      {/* Bold angled two-tone compass needle: solid sandstone North tip, hollow copper South tail */}
      <g transform="rotate(24 64 82)">
        <path
          d="M 64 51.5 L 69 82 L 59 82 Z"
          className="text-primary"
          fill="currentColor"
          fillOpacity="0.88"
          stroke="currentColor"
          strokeWidth="1"
          strokeLinejoin="round"
        />
        <path
          d="M 64 112.5 L 69 82 L 59 82 Z"
          fill="currentColor"
          fillOpacity="0.08"
          stroke="currentColor"
          strokeWidth="1.15"
          strokeLinejoin="round"
        />
        <line
          x1="64"
          y1="82"
          x2="64"
          y2="112.5"
          stroke="currentColor"
          strokeWidth="0.65"
          strokeOpacity="0.4"
        />
      </g>

      {/* Center Khatam pivot cap */}
      <rect
        x="60.5"
        y="78.5"
        width="7"
        height="7"
        transform="rotate(45 64 82)"
        className="fill-background"
        stroke="currentColor"
        strokeWidth="1.15"
      />
      <rect
        x="62"
        y="80"
        width="4"
        height="4"
        className="text-primary"
        fill="currentColor"
        fillOpacity="0.85"
      />
    </svg>
  )
}
