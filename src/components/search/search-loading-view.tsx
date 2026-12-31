import { Skeleton } from '@/components/ui/skeleton'
import { content } from '@/content'

export type SearchLoadingTab = 'books' | 'posts' | 'videos'

const BOOK_TITLE_WIDTHS = ['w-2/5', 'w-1/2', 'w-3/5', 'w-1/3', 'w-7/12'] as const
const POST_TITLE_WIDTHS = ['w-3/5', 'w-1/2', 'w-2/3', 'w-2/5', 'w-7/12'] as const
const VIDEO_TITLE_WIDTHS = ['w-4/5', 'w-3/4', 'w-5/6', 'w-2/3', 'w-7/12'] as const

/** Tab-aware skeleton rows shown while a search request is in flight. */
export function SearchLoadingView({ tab }: { tab: SearchLoadingTab }) {
  return (
    <div role="status" aria-live="polite" className="p-1">
      <span className="sr-only">{content.search.loading}</span>
      <div aria-hidden="true" className="flex flex-col gap-1">
        {tab === 'books' ? (
          BOOK_TITLE_WIDTHS.map((titleWidth) => (
            <div key={titleWidth} className="flex items-start gap-2 rounded-lg px-2 py-1.5">
              <Skeleton className="h-12 w-9 shrink-0" />
              <div className="flex min-w-0 flex-1 flex-col gap-1.5 pt-0.5">
                <Skeleton className={`h-4 ${titleWidth}`} />
                <Skeleton className="h-3.5 w-11/12" />
                <Skeleton className="h-3.5 w-3/4" />
              </div>
            </div>
          ))
        ) : tab === 'posts' ? (
          POST_TITLE_WIDTHS.map((titleWidth) => (
            <div key={titleWidth} className="flex flex-col gap-1.5 rounded-lg px-2 py-1.5">
              <Skeleton className={`h-4 ${titleWidth}`} />
              <Skeleton className="h-3.5 w-full" />
              <Skeleton className="h-3.5 w-4/5" />
              <Skeleton className="h-3 w-24" />
            </div>
          ))
        ) : (
          <>
            <div className="px-2 py-1.5">
              <Skeleton className="h-3.5 w-28" />
            </div>
            {VIDEO_TITLE_WIDTHS.map((titleWidth) => (
              <div key={titleWidth} className="flex items-start gap-2 rounded-lg px-2 py-1.5">
                <Skeleton className="aspect-video w-24 shrink-0" />
                <div className="flex min-w-0 flex-1 flex-col gap-1.5 pt-0.5">
                  <Skeleton className={`h-4 ${titleWidth}`} />
                  <Skeleton className="h-3 w-1/2" />
                </div>
              </div>
            ))}
          </>
        )}
      </div>
    </div>
  )
}
