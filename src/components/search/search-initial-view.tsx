import { useId } from 'react'

import { content } from '@/content'

const t = content.search

/** Islamic-history-inspired initial view shown in the search palette before a query is entered. */
export function SearchInitialView({ onSelect }: { onSelect: (term: string) => void }) {
  const suggestionsId = useId()

  return (
    <div className="flex w-full flex-col items-center px-4 py-1 text-center sm:px-6">
      <div className="flex w-full max-w-xs items-center gap-3 sm:max-w-sm">
        <span
          aria-hidden="true"
          className="h-px flex-1 bg-linear-to-r from-copper/40 to-transparent"
        />
        <Shamsa />
        <span
          aria-hidden="true"
          className="h-px flex-1 bg-linear-to-l from-copper/40 to-transparent"
        />
      </div>

      <figure className="mt-4 max-w-lg sm:mt-5">
        <blockquote className="font-heading text-lg font-medium leading-relaxed text-foreground text-balance sm:text-xl sm:leading-relaxed">
          {t.epigraph}
        </blockquote>
        <figcaption className="mt-1.5 text-xs font-medium text-copper sm:mt-2">
          {t.epigraphSource}
        </figcaption>
      </figure>

      <span
        aria-hidden="true"
        className="my-5 h-px w-full max-w-xs bg-linear-to-r from-transparent via-border to-transparent sm:my-7 sm:max-w-sm"
      />

      <div className="flex w-full max-w-xl flex-col items-center">
        <p id={suggestionsId} className="text-xs font-medium text-muted-foreground">
          {t.suggestionsLabel}
        </p>
        <ul
          aria-labelledby={suggestionsId}
          className="mt-3 flex flex-wrap justify-center gap-2 sm:mt-3.5 sm:gap-2.5"
        >
          {t.suggestions.map((term) => (
            <li key={term}>
              <button
                type="button"
                onClick={() => onSelect(term)}
                className="inline-flex h-8 items-center rounded-full border border-border bg-background/70 px-3.5 text-sm text-foreground transition-colors outline-none hover:border-copper/60 hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring/50 sm:h-9"
              >
                {term}
              </button>
            </li>
          ))}
        </ul>
        <p className="mt-4 text-xs text-muted-foreground/80 sm:mt-5">{t.hint}</p>
      </div>
    </div>
  )
}

/** Eight-lobed Mamluk Shamsa medallion framing an interlaced Khatam star. */
function Shamsa() {
  return (
    <svg
      viewBox="0 0 96 96"
      aria-hidden="true"
      focusable="false"
      className="size-14 shrink-0 text-copper sm:size-20"
    >
      <path
        d="M 35.37 17.51 C 38.2 11.5 44.8 10.2 48 5 C 51.2 10.2 57.8 11.5 60.63 17.51 C 66.88 15.26 72.47 19.01 78.41 17.59 C 76.99 23.53 80.74 29.12 78.49 35.37 C 84.5 38.2 85.8 44.8 91 48 C 85.8 51.2 84.5 57.8 78.49 60.63 C 80.74 66.88 76.99 72.47 78.41 78.41 C 72.47 76.99 66.88 80.74 60.63 78.49 C 57.8 84.5 51.2 85.8 48 91 C 44.8 85.8 38.2 84.5 35.37 78.49 C 29.12 80.74 23.53 76.99 17.59 78.41 C 19.01 72.47 15.26 66.88 17.51 60.63 C 11.5 57.8 10.2 51.2 5 48 C 10.2 44.8 11.5 38.2 17.51 35.37 C 15.26 29.12 19.01 23.53 17.59 17.59 C 23.53 19.01 29.12 15.26 35.37 17.51 Z"
        fill="currentColor"
        fillOpacity="0.06"
        stroke="currentColor"
        strokeWidth="1.1"
        strokeOpacity="0.7"
        strokeLinejoin="round"
      />
      <circle
        cx="48"
        cy="48"
        r="33"
        fill="none"
        stroke="currentColor"
        strokeWidth="0.9"
        strokeOpacity="0.35"
      />
      <circle
        cx="48"
        cy="48"
        r="29"
        fill="none"
        stroke="currentColor"
        strokeWidth="1"
        strokeOpacity="0.65"
      />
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
        strokeOpacity="0.45"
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
        strokeOpacity="0.45"
      />
      <rect
        x="43"
        y="43"
        width="10"
        height="10"
        transform="rotate(45 48 48)"
        fill="currentColor"
        fillOpacity="0.14"
        stroke="currentColor"
        strokeWidth="1"
      />
      <rect
        x="44.5"
        y="44.5"
        width="7"
        height="7"
        fill="none"
        stroke="currentColor"
        strokeWidth="0.85"
        strokeOpacity="0.7"
      />
    </svg>
  )
}
