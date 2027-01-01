import { ArrowLeft01Icon, ArrowRight01Icon } from '@hugeicons/core-free-icons'
import { HugeiconsIcon } from '@hugeicons/react'
import { cn } from 'cn'
import { motion, useReducedMotion } from 'motion/react'
import { useState, type ReactNode } from 'react'
import type { Swiper as SwiperInstance } from 'swiper'
import { EffectCoverflow, Keyboard, Pagination } from 'swiper/modules'
import { Swiper, SwiperSlide } from 'swiper/react'
import { Button } from '@/components/ui/button'
import 'swiper/css'
import 'swiper/css/effect-coverflow'
import 'swiper/css/pagination'

const PAGINATION_HEIGHT = 48

/**
 * Coverflow carousel, adapted from Skiper UI's Skiper 49 (`Carousel_003`):
 * motion/react and Hugeicons instead of framer-motion and lucide, the
 * site's colors, slides passed as children, and its own previous/next
 * buttons so several carousels on one page don't share Swiper's global
 * `.swiper-button-*` selectors. Follows the page direction (RTL).
 */
export function CoverflowCarousel({
  slides,
  slideWidth = 240,
  slideHeight = 320,
  loop = true,
  showPagination = true,
  showNavigation = true,
  slideShadows = true,
  slideClassName = 'overflow-hidden rounded-xl',
  previousLabel,
  nextLabel,
  onSwiper,
  onActiveIndexChange,
  className,
}: {
  slides: { key: string; content: ReactNode }[]
  slideWidth?: number
  slideHeight?: number
  loop?: boolean
  showPagination?: boolean
  showNavigation?: boolean
  /** Swiper's dark gradient over side slides. Turn off for slides with their own depth. */
  slideShadows?: boolean
  slideClassName?: string
  previousLabel: string
  nextLabel: string
  onSwiper?: (swiper: SwiperInstance) => void
  /** Index into `slides` of the centered slide (loop clones resolved). */
  onActiveIndexChange?: (index: number) => void
  className?: string
}) {
  const [swiper, setSwiper] = useState<SwiperInstance | null>(null)
  const [edge, setEdge] = useState({ beginning: true, end: slides.length <= 1 })
  const reduceMotion = useReducedMotion()
  const hasNavigation = showNavigation && slides.length > 1

  const syncEdge = (instance: SwiperInstance) => {
    setEdge({ beginning: instance.isBeginning, end: instance.isEnd })
  }

  return (
    <motion.div
      initial={reduceMotion ? false : { opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3 }}
      className={cn(
        'relative w-full',
        hasNavigation &&
          'grid grid-cols-2 items-center gap-x-3 gap-y-2 sm:grid-cols-[auto_minmax(0,1fr)_auto] sm:gap-x-3 sm:gap-y-0 md:gap-x-4',
        className,
      )}
    >
      <div
        className={cn(
          'min-w-0',
          hasNavigation && 'col-span-2 row-start-1 sm:col-span-1 sm:col-start-2',
        )}
      >
        <Swiper
          effect="coverflow"
          grabCursor
          centeredSlides
          slidesPerView="auto"
          loop={loop}
          keyboard={{ enabled: true }}
          speed={reduceMotion ? 0 : 300}
          coverflowEffect={{ rotate: 40, stretch: 0, depth: 100, modifier: 1, slideShadows }}
          pagination={showPagination ? { clickable: true } : false}
          modules={[EffectCoverflow, Keyboard, Pagination]}
          onSwiper={(instance) => {
            setSwiper(instance)
            syncEdge(instance)
            onSwiper?.(instance)
          }}
          onSlideChange={syncEdge}
          onRealIndexChange={(instance) => onActiveIndexChange?.(instance.realIndex)}
          className="w-full [--swiper-pagination-bullet-inactive-color:var(--muted-foreground)] [--swiper-pagination-color:var(--primary)]"
          style={{ height: slideHeight + (showPagination ? PAGINATION_HEIGHT : 0) }}
        >
          {slides.map((slide) => (
            <SwiperSlide
              key={slide.key}
              className={slideClassName}
              style={{ width: slideWidth, height: slideHeight }}
            >
              {slide.content}
            </SwiperSlide>
          ))}
        </Swiper>
      </div>

      {hasNavigation ? (
        <>
          {/* In RTL the previous slide sits on the right (start) and the next on the left (end). */}
          <NavButton
            label={previousLabel}
            icon={ArrowRight01Icon}
            disabled={!loop && edge.beginning}
            onClick={() => swiper?.slidePrev()}
            className={cn(
              'col-start-1 row-start-2 justify-self-end sm:col-start-1 sm:row-start-1 sm:justify-self-center',
              showPagination && 'sm:mb-12',
            )}
          />
          <NavButton
            label={nextLabel}
            icon={ArrowLeft01Icon}
            disabled={!loop && edge.end}
            onClick={() => swiper?.slideNext()}
            className={cn(
              'col-start-2 row-start-2 justify-self-start sm:col-start-3 sm:row-start-1 sm:justify-self-center',
              showPagination && 'sm:mb-12',
            )}
          />
        </>
      ) : null}
    </motion.div>
  )
}

function NavButton({
  label,
  icon,
  disabled,
  className,
  onClick,
}: {
  label: string
  icon: typeof ArrowLeft01Icon
  disabled?: boolean
  className?: string
  onClick: () => void
}) {
  return (
    <Button
      type="button"
      variant="outline"
      size="icon-lg"
      aria-label={label}
      title={label}
      disabled={disabled}
      onClick={onClick}
      className={cn('size-10 rounded-full', className)}
    >
      <HugeiconsIcon icon={icon} className="size-5" aria-hidden="true" />
    </Button>
  )
}

/**
 * Skiper 49 Carousel_003 — React + Swiper
 * Built with Swiper.js - Read docs to learn more https://swiperjs.com/
 *
 * License & Usage:
 * - Free to use and modify in both personal and commercial projects.
 * - Attribution to Skiper UI is required when using the free version.
 * - No attribution required with Skiper UI Pro.
 *
 * Author: @gurvinder-singh02
 * Website: https://gxuri.me
 * Twitter: https://x.com/Gur__vi
 */
