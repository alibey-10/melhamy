import { ScrollArea as ScrollAreaPrimitive } from '@base-ui/react/scroll-area'
import { cn } from 'cn'

/**
 * A vertical scroll area whose content fades out at the top and bottom edges, only while
 * there is more to scroll to on that side. Limit its height with `className`.
 */
function ScrollArea({ className, children, ...props }: ScrollAreaPrimitive.Root.Props) {
  return (
    <ScrollAreaPrimitive.Root
      data-slot="scroll-area"
      className={cn(
        // The ring is on the root because the viewport's mask would fade it.
        'flex flex-col rounded-lg has-[>[data-slot=scroll-area-viewport]:focus-visible]:ring-3 has-[>[data-slot=scroll-area-viewport]:focus-visible]:ring-ring/50',
        className,
      )}
      {...props}
    >
      {/* Base UI sets the overflow variables; their fallbacks are for the server-rendered page.
          The scroll padding keeps a focused link out of the fade. `relative` makes the viewport
          clip absolutely positioned content, such as `sr-only` labels, which would otherwise
          stretch the page past its footer. */}
      <ScrollAreaPrimitive.Viewport
        data-slot="scroll-area-viewport"
        className="relative min-h-0 flex-1 scroll-py-10 mask-linear-[to_bottom,transparent_0,black_min(--spacing(10),var(--scroll-area-overflow-y-start,0px)),black_calc(100%-min(--spacing(10),var(--scroll-area-overflow-y-end,0px))),transparent_100%] mask-no-repeat outline-none"
      >
        <ScrollAreaPrimitive.Content data-slot="scroll-area-content">
          {children}
        </ScrollAreaPrimitive.Content>
      </ScrollAreaPrimitive.Viewport>
      <ScrollAreaPrimitive.Scrollbar
        data-slot="scroll-area-scrollbar"
        className="pointer-events-none flex w-1.5 touch-none opacity-0 transition-opacity duration-150 select-none data-hovering:pointer-events-auto data-hovering:opacity-100 data-scrolling:pointer-events-auto data-scrolling:opacity-100"
      >
        <ScrollAreaPrimitive.Thumb
          data-slot="scroll-area-thumb"
          className="w-full rounded-full bg-foreground/25"
        />
      </ScrollAreaPrimitive.Scrollbar>
    </ScrollAreaPrimitive.Root>
  )
}

export { ScrollArea }
