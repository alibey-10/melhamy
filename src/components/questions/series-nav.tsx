import * as React from 'react'
import { Link, type LinkProps } from '@tanstack/react-router'
import { HugeiconsIcon } from '@hugeicons/react'
import { ArrowDown01Icon } from '@hugeicons/core-free-icons'
import {
  Drawer,
  DrawerBackdrop,
  DrawerContent,
  DrawerTitle,
  DrawerTrigger,
} from '@ui-sdk/react/drawer'

import { ScrollArea } from '@/components/ui/scroll-area'

/**
 * A written-up series' contents: a sticky sidebar on wide screens, a bottom sheet opened
 * from a bar under the header on narrow ones. `children` renders the list; in the sheet it
 * gets a callback to run when a link is followed, which closes the sheet. In the page's grid
 * the sidebar spans every row, so a breadcrumb can come before the bar and sit above it.
 */
export function SeriesNav({
  title,
  openLabel,
  current,
  children,
}: {
  title: string
  /** Starts the narrow-screen bar, before `current`. */
  openLabel: React.ReactNode
  /** What is being read, shown in the bar. */
  current?: string
  children: (onNavigate?: () => void) => React.ReactNode
}) {
  const [open, setOpen] = React.useState(false)

  return (
    <>
      <aside className="hidden lg:col-start-1 lg:row-[1/-1] lg:block">
        <nav aria-label={title} className="sticky top-24">
          <ScrollArea className="max-h-[calc(100dvh-7rem)]">
            <div className="pb-4">
              <h2 className="mb-3 font-heading text-lg font-semibold text-primary">{title}</h2>
              {children()}
            </div>
          </ScrollArea>
        </nav>
      </aside>

      <div className="sticky top-16 z-30 -mx-4 mb-6 flex h-12 items-center border-b border-border bg-background/90 px-4 backdrop-blur lg:hidden">
        <Drawer open={open} onOpenChange={setOpen}>
          <DrawerTrigger className="flex w-full items-center gap-3 rounded-lg px-1 py-1.5 text-start outline-none focus-visible:ring-3 focus-visible:ring-ring/50">
            <span className="shrink-0 text-sm font-semibold text-copper">{openLabel}</span>
            {current ? (
              <span className="min-w-0 flex-1 truncate font-medium">{current}</span>
            ) : (
              <span className="flex-1" />
            )}
            <HugeiconsIcon
              icon={ArrowDown01Icon}
              className="size-4 shrink-0 text-muted-foreground"
              aria-hidden
            />
          </DrawerTrigger>
          <DrawerBackdrop className="bg-black/40" />
          <DrawerContent
            initialFocus="content"
            className="flex max-h-[85dvh] w-full flex-col rounded-t-2xl border-t border-border bg-card text-card-foreground shadow-lg outline-none after:absolute after:inset-x-0 after:top-full after:h-screen after:bg-card"
          >
            <div aria-hidden className="mx-auto mt-3 h-1.5 w-12 shrink-0 rounded-full bg-border" />
            <DrawerTitle className="px-5 pt-4 pb-2 font-heading text-lg font-semibold text-primary">
              {title}
            </DrawerTitle>
            <nav aria-label={title} className="flex min-h-0 flex-1 flex-col">
              <ScrollArea className="min-h-0 flex-1">
                <div className="px-3 pb-[max(1.5rem,env(safe-area-inset-bottom))]">
                  {children(() => setOpen(false))}
                </div>
              </ScrollArea>
            </nav>
          </DrawerContent>
        </Drawer>
      </div>
    </>
  )
}

/** One write-up in the sidebar, highlighted on its own page. */
export function SeriesNavLink({
  link,
  number,
  label,
  title,
  onNavigate,
}: {
  link: LinkProps
  number: number
  /** Such as «السؤال 5», read out instead of the bare number. */
  label: string
  title: string
  onNavigate?: () => void
}) {
  return (
    <Link
      {...link}
      onClick={onNavigate}
      className="flex gap-2 rounded-lg px-2 py-1.5 text-sm leading-snug text-muted-foreground transition-colors duration-150 outline-none hover:bg-muted hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50 data-[status=active]:bg-muted data-[status=active]:font-semibold data-[status=active]:text-foreground"
    >
      <span aria-hidden className="w-5 shrink-0 text-copper tabular-nums">
        {number}
      </span>
      <span className="line-clamp-1 min-w-0">
        <span className="sr-only">{label}: </span>
        {title}
      </span>
    </Link>
  )
}
