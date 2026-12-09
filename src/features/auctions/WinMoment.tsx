import { cn } from '@heroui/react'
import { CheckCircleIcon, GavelIcon, ReceiptIcon } from '@phosphor-icons/react'
import { motion, useReducedMotion } from 'motion/react'
import { useEffect } from 'react'
import { useTranslation } from 'react-i18next'
import { LinkButton } from '../../components/LinkButton'
import { winnerOf } from '../../lib/auction-rules'
import { celebrate } from '../../lib/celebrate'
import { formatRupiah } from '../../lib/money'
import type { AuctionDetail } from '../../services/auctionService'

/** Whether `userId` is the confirmed winner, for all three auction formats. */
export function isWinner(detail: AuctionDetail, userId: string | undefined, now = Date.now()) {
  return !!userId && winnerOf(detail.auction, detail.bids, now) === userId
}

export function finalPrice(detail: AuctionDetail) {
  return detail.sealedResult?.pricePaid ?? detail.auction.currentPrice
}

/** Lime stamp laid over the item photo once the user has won. */
const STAMP_SIZE = {
  lg: { box: 'right-5 top-5 border-4 px-5 py-2', sold: 'text-3xl', note: 'text-2xl' },
  sm: { box: 'bottom-9 left-3 border-2 px-3 py-1', sold: 'text-lg', note: 'text-base' },
  xs: { box: '-bottom-1 -right-1 border-2 px-1.5 py-0.5', sold: 'text-[10px]', note: 'hidden' },
}

export function WinStamp({ size = 'lg' }: { size?: keyof typeof STAMP_SIZE }) {
  const { t } = useTranslation()
  const reduced = useReducedMotion()
  const s = STAMP_SIZE[size]
  return (
    <motion.div
      initial={reduced ? false : { scale: 2.4, opacity: 0, rotate: -24 }}
      animate={{ scale: 1, opacity: 1, rotate: -6 }}
      transition={{
        type: 'spring',
        stiffness: 260,
        damping: 14,
        delay: size === 'lg' ? 0.55 : 0.2,
      }}
      className={cn(
        'pointer-events-none absolute z-10 rounded-xl border-ink bg-lime text-ink shadow-[var(--surface-shadow)]',
        s.box,
      )}
    >
      <p
        className={cn(
          'font-display font-extrabold uppercase leading-none tracking-[-0.04em]',
          s.sold,
        )}
      >
        Sold
      </p>
      <p className={cn('text-center font-script font-semibold leading-none text-ink', s.note)}>
        {t('win.stamp')}
      </p>
    </motion.div>
  )
}

/**
 * Balera's signature moment: the golden gavel falls once, then the win card and
 * confetti. With reduced motion it renders statically and skips the confetti.
 */
export function WinMoment({ detail }: { detail: AuctionDetail }) {
  const { t } = useTranslation()
  const reduced = useReducedMotion()
  const { auction } = detail

  useEffect(() => {
    const id = setTimeout(celebrate, 450)
    return () => clearTimeout(id)
  }, [auction.id])

  return (
    <div className="relative">
      <motion.div
        aria-hidden
        initial={reduced ? false : { y: -90, rotate: -55, opacity: 0 }}
        animate={{ y: 0, rotate: -12, opacity: 1 }}
        transition={{ type: 'spring', stiffness: 320, damping: 11, mass: 0.9 }}
        className="absolute -top-7 right-4 z-10 grid size-14 place-items-center rounded-2xl border-2 border-ink bg-[#f2c14e] text-ink shadow-[var(--surface-shadow)]"
      >
        <GavelIcon weight="fill" className="size-8" />
      </motion.div>
      <motion.div
        initial={reduced ? false : { scale: 0.92, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        transition={{ type: 'spring', stiffness: 200, damping: 16, delay: 0.3 }}
        className="space-y-3 rounded-2xl border-2 border-ink bg-lime p-5 text-ink shadow-[var(--surface-shadow)]"
      >
        <p className="flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider">
          <CheckCircleIcon weight="fill" /> {t('win.confirmed')}
        </p>
        <p className="font-display text-2xl font-extrabold leading-tight tracking-[-0.03em]">
          {t('win.moment')}
        </p>
        <p className="text-sm">
          {t('win.paidAt')}:{' '}
          <span className="tabular font-extrabold">{formatRupiah(finalPrice(detail))}</span>
        </p>
        <LinkButton
          to="/payment/$auctionId"
          params={{ auctionId: auction.id }}
          fullWidth
          className="bg-ink text-lime"
        >
          <ReceiptIcon weight="bold" /> {t('win.pay')}
        </LinkButton>
      </motion.div>
    </div>
  )
}
