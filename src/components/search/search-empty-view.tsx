import { content } from '@/content'

const t = content.search

export type SearchEmptyTab = 'books' | 'posts' | 'videos'

function tabEmptyHeading(tab: SearchEmptyTab): string {
  switch (tab) {
    case 'books':
      return t.noBooks
    case 'posts':
      return t.noPosts
    case 'videos':
      return t.noVideos
  }
}

/** Islamic-history-inspired empty state shown in the search palette when no matches are found. */
export function SearchEmptyView({
  tab,
  otherTabs,
  onSwitchTab,
}: {
  tab: SearchEmptyTab
  /** Other tabs that have matches for the current query. */
  otherTabs: readonly { tab: SearchEmptyTab; count: number }[]
  onSwitchTab: (tab: SearchEmptyTab) => void
}) {
  const hasOtherTabs = otherTabs.length > 0
  const heading = hasOtherTabs ? tabEmptyHeading(tab) : t.noResults

  return (
    <div className="flex flex-col items-center px-4 py-1 text-center">
      <div className="flex w-full max-w-xs items-center gap-3">
        <span
          aria-hidden="true"
          className="h-px flex-1 bg-linear-to-r from-copper/40 to-transparent"
        />
        <BrassLens />
        <span
          aria-hidden="true"
          className="h-px flex-1 bg-linear-to-l from-copper/40 to-transparent"
        />
      </div>

      <div className="mt-4 max-w-sm space-y-1.5">
        <p className="font-heading text-base leading-relaxed text-foreground text-balance">
          {heading}
        </p>
        <p className="text-xs leading-relaxed text-muted-foreground">
          {hasOtherTabs ? t.otherTabsHint : t.noResultsHint}
        </p>
      </div>

      {hasOtherTabs ? (
        <ul aria-label={t.otherTabsHint} className="mt-4 flex flex-wrap justify-center gap-2">
          {otherTabs.map(({ tab: candidate, count }) => (
            <li key={candidate}>
              <button
                type="button"
                onClick={() => onSwitchTab(candidate)}
                className="inline-flex h-8 items-center gap-2 rounded-full border border-border bg-background/70 px-3 text-sm text-foreground transition-colors outline-none hover:border-copper/60 hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring/50"
              >
                <span>{t[candidate]}</span>
                <span className="text-xs font-medium text-copper tabular-nums">{count}</span>
              </button>
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  )
}

/** Mamluk brass magnifying lens framing a dashed Khatam star and a centered cross for zero matches. */
function BrassLens() {
  return (
    <svg
      viewBox="0 0 96 96"
      aria-hidden="true"
      focusable="false"
      className="size-16 shrink-0 text-copper"
    >
      <path
        d="M 43.82 18.83 C 46.2 14.8 50.7 14 53 11 C 55.3 14 59.8 14.8 62.18 18.83 C 66.72 17.67 70.47 20.28 74.21 19.79 C 73.72 23.53 76.33 27.28 75.17 31.81 C 79.2 34.2 80 38.7 83 41 C 80 43.3 79.2 47.8 75.17 50.18 C 76.33 54.72 73.72 58.47 74.21 62.21 C 70.47 61.72 66.72 64.33 62.19 63.17 C 59.8 67.2 55.3 68 53 71 C 50.7 68 46.2 67.2 43.82 63.17 C 39.28 64.33 35.53 61.72 31.79 62.21 C 32.28 58.47 29.67 54.72 30.83 50.19 C 26.8 47.8 26 43.3 23 41 C 26 38.7 26.8 34.2 30.83 31.82 C 29.67 27.28 32.28 23.53 31.79 19.79 C 35.53 20.28 39.28 17.67 43.81 18.83 Z"
        fill="currentColor"
        fillOpacity="0.05"
        stroke="currentColor"
        strokeWidth="1.05"
        strokeOpacity="0.65"
        strokeLinejoin="round"
      />
      <circle
        cx="53"
        cy="41"
        r="24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.15"
        strokeOpacity="0.85"
      />
      <circle
        cx="53"
        cy="41"
        r="20.5"
        fill="currentColor"
        fillOpacity="0.04"
        stroke="currentColor"
        strokeWidth="0.85"
        strokeOpacity="0.45"
      />
      <path
        d="M 60.75 26.43 A 16.5 16.5 0 0 1 68.3 34.82"
        fill="none"
        stroke="currentColor"
        strokeWidth="0.9"
        strokeOpacity="0.45"
        strokeLinecap="round"
      />
      <rect
        x="42"
        y="30"
        width="22"
        height="22"
        fill="none"
        stroke="currentColor"
        strokeWidth="0.8"
        strokeOpacity="0.3"
        strokeDasharray="2.5 2.5"
      />
      <rect
        x="42"
        y="30"
        width="22"
        height="22"
        transform="rotate(45 53 41)"
        fill="none"
        stroke="currentColor"
        strokeWidth="0.8"
        strokeOpacity="0.3"
        strokeDasharray="2.5 2.5"
      />
      <line
        x1="46.5"
        y1="34.5"
        x2="59.5"
        y2="47.5"
        stroke="currentColor"
        strokeWidth="1.65"
        strokeLinecap="round"
      />
      <line
        x1="59.5"
        y1="34.5"
        x2="46.5"
        y2="47.5"
        stroke="currentColor"
        strokeWidth="1.65"
        strokeLinecap="round"
      />
      <path
        d="M 30.3 60.02 L 28.18 62.14 L 31.86 65.82 L 33.98 63.7 Z"
        fill="currentColor"
        fillOpacity="0.1"
        stroke="currentColor"
        strokeWidth="1"
        strokeLinejoin="round"
      />
      <line
        x1="29.17"
        y1="58.89"
        x2="35.11"
        y2="64.83"
        stroke="currentColor"
        strokeWidth="1.15"
        strokeLinecap="round"
      />
      <line
        x1="27.76"
        y1="61.72"
        x2="32.28"
        y2="66.24"
        stroke="currentColor"
        strokeWidth="1.15"
        strokeLinecap="round"
      />
      <path
        d="M 28.32 62.28 Q 19.77 68.58 14.6 76.85 L 13.05 80.95 L 17.15 79.4 Q 25.42 74.23 31.72 65.68 Z"
        fill="currentColor"
        fillOpacity="0.12"
        stroke="currentColor"
        strokeWidth="1.15"
        strokeLinejoin="round"
      />
    </svg>
  )
}
