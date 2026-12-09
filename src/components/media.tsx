import { Button, Modal, cn } from '@heroui/react'
import { CaretLeftIcon, CaretRightIcon, CornersOutIcon, ImagesIcon } from '@phosphor-icons/react'
import { useLayoutEffect, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import type { Category } from '../types'
import { AuctionVisual } from './auction-bits'

/** Photo that falls back to the category illustration if it fails to load. */
function SlideImage({
  src,
  alt,
  category,
  eager,
  contain = false,
}: {
  src: string
  alt: string
  category: Category
  eager?: boolean
  contain?: boolean
}) {
  const [failed, setFailed] = useState(false)
  if (failed) return <AuctionVisual category={category} className="size-full" />
  return (
    <img
      src={src}
      alt={alt}
      loading={eager ? 'eager' : 'lazy'}
      decoding="async"
      draggable={false}
      onError={() => setFailed(true)}
      className={cn('size-full select-none', contain ? 'object-contain' : 'object-cover')}
    />
  )
}

/** Horizontal scroll-snap track: native swipe on touch, arrows/dots drive it on desktop. */
function useTrack(count: number, initialIndex = 0, onIndexChange?: (index: number) => void) {
  const ref = useRef<HTMLDivElement>(null)
  const [index, setIndex] = useState(initialIndex)
  useLayoutEffect(() => {
    const el = ref.current
    if (el && initialIndex > 0) el.scrollLeft = initialIndex * el.clientWidth
  }, [initialIndex])

  const go = (i: number, behavior: ScrollBehavior = 'smooth') => {
    const el = ref.current
    if (!el || count === 0) return
    const next = (i + count) % count
    el.scrollTo({ left: next * el.clientWidth, behavior })
  }
  const onScroll = () => {
    const el = ref.current
    if (!el?.clientWidth || count === 0) return
    const next = Math.min(count - 1, Math.max(0, Math.round(el.scrollLeft / el.clientWidth)))
    if (next === index) return
    setIndex(next)
    onIndexChange?.(next)
  }
  return { ref, index, go, onScroll }
}

const stop = (e: React.SyntheticEvent) => {
  // Cards are links; slider controls must not open the auction.
  e.preventDefault()
  e.stopPropagation()
}

const arrowClass =
  'absolute top-1/2 z-10 grid size-8 -translate-y-1/2 place-items-center rounded-full border-2 border-ink bg-white text-ink opacity-0 shadow-[2px_2px_0_var(--ink-shadow)] transition group-hover/media:opacity-100 [@media(hover:none)]:hidden dark:border-border dark:bg-overlay dark:text-foreground'

function PhotoViewer({
  images,
  category,
  alt,
  initialIndex,
  onIndexChange,
}: {
  images: string[]
  category: Category
  alt: string
  initialIndex: number
  onIndexChange: (index: number) => void
}) {
  const { t } = useTranslation()
  const { ref, index, go, onScroll } = useTrack(images.length, initialIndex, onIndexChange)

  return (
    <div
      className="grid min-h-0 flex-1 grid-rows-[auto_minmax(0,1fr)_auto]"
      onKeyDown={(e) => {
        if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return
        e.preventDefault()
        go(index + (e.key === 'ArrowRight' ? 1 : -1))
      }}
    >
      <header className="flex items-center justify-between gap-4 border-b border-border bg-surface px-4 py-2 pt-[max(0.5rem,env(safe-area-inset-top))] sm:px-6">
        <Modal.Heading className="truncate text-base font-bold">{alt}</Modal.Heading>
        <Modal.CloseTrigger
          aria-label={t('common.closePhotos')}
          className="static size-11 shrink-0"
        />
      </header>
      <div
        ref={ref}
        onScroll={onScroll}
        className="flex min-h-0 min-w-0 snap-x snap-mandatory overflow-x-auto overscroll-x-contain"
      >
        {images.map((src, i) => (
          <div key={src + i} className="flex h-full w-full shrink-0 snap-center p-3 sm:p-6">
            <SlideImage
              src={src}
              alt={`${alt} ${i + 1}`}
              category={category}
              contain
              eager={Math.abs(i - initialIndex) <= 1}
            />
          </div>
        ))}
      </div>
      <footer className="flex items-center justify-center gap-4 border-t border-border bg-surface px-4 py-2 pb-[max(0.5rem,env(safe-area-inset-bottom))]">
        {images.length > 1 && (
          <Button
            variant="outline"
            isIconOnly
            className="size-11"
            aria-label={t('common.prevPhoto')}
            onPress={() => go(index - 1)}
          >
            <CaretLeftIcon weight="bold" />
          </Button>
        )}
        <span className="tabular min-w-14 text-center text-sm font-bold" aria-live="polite">
          {index + 1} / {images.length}
        </span>
        {images.length > 1 && (
          <Button
            variant="outline"
            isIconOnly
            className="size-11"
            aria-label={t('common.nextPhoto')}
            onPress={() => go(index + 1)}
          >
            <CaretRightIcon weight="bold" />
          </Button>
        )}
      </footer>
    </div>
  )
}

/** Shopee-style image slider used inside auction cards. */
export function CardCarousel({
  images,
  category,
  alt,
  className = '',
}: {
  images?: string[]
  category: Category
  alt: string
  className?: string
}) {
  const { t } = useTranslation()
  const list = images ?? []
  const { ref, index, go, onScroll } = useTrack(list.length)
  if (list.length === 0) return <AuctionVisual category={category} className={className} />

  return (
    <div className={cn('group/media relative overflow-hidden bg-surface-secondary', className)}>
      <div
        ref={ref}
        onScroll={onScroll}
        className="flex size-full snap-x snap-mandatory overflow-x-auto overscroll-x-contain"
      >
        {list.map((src, i) => (
          <div key={src + i} className="size-full shrink-0 snap-center">
            <SlideImage src={src} alt={`${alt} ${i + 1}`} category={category} eager={i === 0} />
          </div>
        ))}
      </div>

      {list.length > 1 && (
        <>
          <button
            type="button"
            aria-label={t('common.prevPhoto')}
            onClick={(e) => {
              stop(e)
              go(index - 1)
            }}
            className={cn(arrowClass, 'left-2')}
          >
            <CaretLeftIcon weight="bold" />
          </button>
          <button
            type="button"
            aria-label={t('common.nextPhoto')}
            onClick={(e) => {
              stop(e)
              go(index + 1)
            }}
            className={cn(arrowClass, 'right-2')}
          >
            <CaretRightIcon weight="bold" />
          </button>
          <div className="pointer-events-none absolute inset-x-0 bottom-2 flex justify-center gap-1">
            {list.map((src, i) => (
              <span
                key={src + i}
                className={cn(
                  'h-1.5 rounded-full bg-white shadow-[0_0_0_1px_rgb(10_15_13/0.4)] transition-all',
                  i === index ? 'w-4' : 'w-1.5 opacity-60',
                )}
              />
            ))}
          </div>
          <span className="absolute bottom-2 right-2 flex items-center gap-1 rounded-full bg-ink/75 px-2 py-0.5 text-[10px] font-bold text-white backdrop-blur">
            <ImagesIcon weight="bold" /> {index + 1}/{list.length}
          </span>
        </>
      )}
    </div>
  )
}

/** Detail-page gallery: large swipeable photo plus a thumbnail strip. */
export function Gallery({
  images,
  category,
  alt,
}: {
  images?: string[]
  category: Category
  alt: string
}) {
  const { t } = useTranslation()
  const list = images ?? []
  const { ref, index, go, onScroll } = useTrack(list.length)
  const [viewerOpen, setViewerOpen] = useState(false)
  const [viewerStart, setViewerStart] = useState(0)

  if (list.length === 0) {
    return (
      <AuctionVisual
        category={category}
        className="aspect-[4/3] rounded-3xl border-2 border-ink shadow-[var(--surface-shadow)]"
      />
    )
  }

  return (
    <div className="space-y-3">
      <div
        className="group/media relative aspect-[4/3] overflow-hidden rounded-3xl border-2 border-ink bg-surface-secondary shadow-[var(--surface-shadow)]"
        onKeyDown={(e) => {
          if (e.key === 'ArrowLeft') go(index - 1)
          if (e.key === 'ArrowRight') go(index + 1)
        }}
      >
        <div
          ref={ref}
          onScroll={onScroll}
          className="flex size-full snap-x snap-mandatory overflow-x-auto overscroll-x-contain"
        >
          {list.map((src, i) => (
            <button
              key={src + i}
              type="button"
              tabIndex={i === index ? 0 : -1}
              aria-label={t('common.openPhoto', { number: i + 1 })}
              aria-haspopup="dialog"
              className="relative block size-full shrink-0 cursor-zoom-in snap-center focus-visible:outline-2 focus-visible:-outline-offset-4 focus-visible:outline-focus"
              onClick={(e) => {
                e.currentTarget.focus({ preventScroll: true })
                setViewerStart(i)
                setViewerOpen(true)
              }}
            >
              <SlideImage src={src} alt={`${alt} ${i + 1}`} category={category} eager={i === 0} />
              <span className="pointer-events-none absolute right-3 top-3 grid size-9 place-items-center rounded-full border border-field-border bg-overlay text-foreground">
                <CornersOutIcon weight="bold" aria-hidden="true" />
              </span>
            </button>
          ))}
        </div>
        {list.length > 1 && (
          <>
            <button
              type="button"
              aria-label={t('common.prevPhoto')}
              onClick={() => go(index - 1)}
              className={cn(arrowClass, 'left-4 size-11')}
            >
              <CaretLeftIcon weight="bold" />
            </button>
            <button
              type="button"
              aria-label={t('common.nextPhoto')}
              onClick={() => go(index + 1)}
              className={cn(arrowClass, 'right-4 size-11')}
            >
              <CaretRightIcon weight="bold" />
            </button>
            <span className="absolute bottom-4 right-4 flex items-center gap-1 rounded-full border-2 border-ink bg-white px-3 py-1 text-xs font-extrabold text-ink shadow-[2px_2px_0_var(--ink-shadow)] dark:border-border dark:bg-overlay dark:text-foreground">
              <ImagesIcon weight="bold" /> {index + 1} / {list.length}
            </span>
          </>
        )}
      </div>

      {list.length > 1 && (
        <div className="flex gap-3 overflow-x-auto p-1">
          {list.map((src, i) => (
            <button
              key={src + i}
              type="button"
              aria-label={`${alt} ${i + 1}`}
              aria-current={i === index}
              onClick={() => go(i)}
              className={cn(
                'aspect-square w-20 shrink-0 overflow-hidden rounded-xl border-2 transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus sm:w-24',
                i === index ? 'border-brand' : 'border-border hover:border-field-border',
              )}
            >
              <SlideImage src={src} alt="" category={category} />
            </button>
          ))}
        </div>
      )}
      <Modal>
        <Modal.Backdrop isOpen={viewerOpen} onOpenChange={setViewerOpen}>
          <Modal.Container size="full">
            <Modal.Dialog className="bg-background p-0">
              <PhotoViewer
                images={list}
                category={category}
                alt={alt}
                initialIndex={viewerStart}
                onIndexChange={(photo) => go(photo, 'instant')}
              />
            </Modal.Dialog>
          </Modal.Container>
        </Modal.Backdrop>
      </Modal>
    </div>
  )
}

/** Single cover photo (first image) with the illustrated fallback. */
export function AuctionThumb({
  images,
  category,
  alt,
  className = '',
}: {
  images?: string[]
  category: Category
  alt: string
  className?: string
}) {
  if (!images?.length) return <AuctionVisual category={category} className={className} />
  return (
    <div className={cn('overflow-hidden bg-surface-secondary', className)}>
      <SlideImage src={images[0]} alt={alt} category={category} />
    </div>
  )
}
