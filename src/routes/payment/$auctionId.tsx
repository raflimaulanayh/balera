import { Card, Skeleton } from '@heroui/react'
import { ArrowLeftIcon, InfoIcon, ReceiptIcon } from '@phosphor-icons/react'
import { createFileRoute } from '@tanstack/react-router'
import { useTranslation } from 'react-i18next'
import { TypeChip } from '../../components/auction-bits'
import { LinkButton } from '../../components/LinkButton'
import { AuctionThumb } from '../../components/media'
import { NotFoundPage } from '../../components/StatusPage'
import { finalPrice, isWinner } from '../../features/auctions/WinMoment'
import { requireAuth } from '../../lib/guard'
import { formatRupiah } from '../../lib/money'
import { useSession } from '../../services/authService'
import { useAuction } from '../../services/queries'

export const Route = createFileRoute('/payment/$auctionId')({
  beforeLoad: requireAuth,
  component: PaymentPage,
})

/** Prototype invoice for a won auction; payment itself arrives with the Laravel API. */
function PaymentPage() {
  const { t } = useTranslation()
  const { auctionId } = Route.useParams()
  const user = useSession((s) => s.user)
  const { data: detail, isPending } = useAuction(auctionId)

  if (isPending) return <Skeleton className="mx-auto h-96 max-w-2xl rounded-3xl" />
  if (!detail || !isWinner(detail, user?.id)) return <NotFoundPage />

  const { auction } = detail
  const price = finalPrice(detail)
  const rows = [
    [t('payment.item'), formatRupiah(price)],
    [t('payment.fee'), formatRupiah(0)],
  ]

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <div className="space-y-2">
        <p className="script -rotate-1 text-2xl">{t('win.stamp')}</p>
        <h1 className="text-4xl font-extrabold tracking-[-0.035em]">{t('payment.title')}</h1>
      </div>
      <Card className="p-4 sm:p-6">
        <Card.Content className="gap-6">
          <div className="flex items-center gap-4">
            <AuctionThumb
              images={auction.images}
              category={auction.category}
              alt={auction.title}
              className="size-20 shrink-0 rounded-xl border-2 border-ink"
            />
            <div className="min-w-0 space-y-1">
              <TypeChip type={auction.type} />
              <p className="font-display text-lg font-extrabold leading-tight">{auction.title}</p>
              <p className="text-xs text-muted">
                {t('auction.seller')}: {auction.sellerName}
              </p>
            </div>
          </div>
          <dl className="divide-y divide-border overflow-hidden rounded-2xl border-2 border-ink">
            {rows.map(([label, value]) => (
              <div
                key={label}
                className="grid grid-cols-[minmax(0,1fr)_minmax(0,auto)] items-start gap-3 px-3 py-3 text-sm sm:px-4"
              >
                <dt className="text-muted">{label}</dt>
                <dd className="tabular break-words text-right font-bold">{value}</dd>
              </div>
            ))}
            <div className="grid grid-cols-[minmax(0,1fr)_minmax(0,auto)] items-center gap-3 bg-accent px-3 py-3 text-accent-foreground sm:px-4">
              <dt className="text-sm font-extrabold sm:text-base">{t('payment.total')}</dt>
              <dd className="tabular break-words text-right text-lg font-extrabold sm:text-xl">
                {formatRupiah(price)}
              </dd>
            </div>
          </dl>
          <p className="flex items-start gap-2 rounded-xl bg-surface-secondary p-3 text-sm text-muted">
            <InfoIcon weight="bold" className="mt-0.5 shrink-0" />
            {t('payment.prototypeNote')}
          </p>
          <div className="grid gap-3 sm:flex sm:flex-wrap">
            <LinkButton
              to="/auctions/$auctionId"
              params={{ auctionId }}
              variant="outline"
              className="max-sm:w-full"
            >
              <ArrowLeftIcon weight="bold" /> {t('payment.backToAuction')}
            </LinkButton>
            <LinkButton to="/me/bids" className="max-sm:w-full">
              <ReceiptIcon weight="bold" /> {t('common.myBids')}
            </LinkButton>
          </div>
        </Card.Content>
      </Card>
    </div>
  )
}
