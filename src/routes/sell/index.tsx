import { Button, Card, Skeleton } from '@heroui/react'
import {
  CoinsIcon,
  GavelIcon,
  PencilSimpleIcon,
  PlusIcon,
  PulseIcon,
  TrashIcon,
} from '@phosphor-icons/react'
import { createFileRoute } from '@tanstack/react-router'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { AuctionGrid, EmptyState } from '../../components/AuctionCard'
import { DeleteAuctionModal, type DeleteTarget } from '../../features/seller/DeleteAuctionModal'
import { auctionStatus } from '../../lib/auction-rules'
import { requireAuth } from '../../lib/guard'
import { formatRupiah } from '../../lib/money'
import { useNow } from '../../lib/time'
import { useSession } from '../../services/authService'
import { useSellerAuctions } from '../../services/queries'
import { LinkButton } from '../../components/LinkButton'

export const Route = createFileRoute('/sell/')({
  beforeLoad: requireAuth,
  component: SellerDashboard,
})

function SellerDashboard() {
  const { t } = useTranslation()
  const user = useSession((s) => s.user)
  const { data, isPending } = useSellerAuctions()
  const now = useNow()
  const [deleteTarget, setDeleteTarget] = useState<DeleteTarget | null>(null)

  if (user?.role !== 'seller') return <EmptyState message={t('seller.onlySeller')} />

  const list = data ?? []
  const stats = [
    {
      label: t('seller.active'),
      value: String(list.filter((a) => auctionStatus(a, now) === 'live').length),
      icon: PulseIcon,
    },
    {
      label: t('seller.totalBids'),
      value: String(list.reduce((s, a) => s + a.bidCount, 0)),
      icon: GavelIcon,
    },
    {
      label: t('seller.revenue'),
      value: formatRupiah(
        list
          .filter((a) => a.soldAt || (auctionStatus(a, now) === 'ended' && a.bidCount))
          .reduce((s, a) => s + a.currentPrice, 0),
        true,
      ),
      icon: CoinsIcon,
    },
  ]

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-extrabold tracking-tight">{t('seller.dashboard')}</h1>
          <p className="text-sm text-muted">{user.name}</p>
        </div>
        <LinkButton to="/sell/new">
          <PlusIcon weight="bold" /> {t('seller.create')}
        </LinkButton>
      </div>
      <div className="grid gap-4 sm:grid-cols-3">
        {stats.map(({ label, value, icon: StatIcon }) => (
          <Card key={label}>
            <Card.Content className="flex-row items-center gap-4 p-5">
              <span className="grid size-12 place-items-center rounded-2xl bg-accent-soft text-brand">
                <StatIcon weight="duotone" className="size-6" />
              </span>
              <div>
                <p className="text-xs text-muted">{label}</p>
                <p className="tabular text-2xl font-extrabold">{value}</p>
              </div>
            </Card.Content>
          </Card>
        ))}
      </div>
      <section className="space-y-4">
        <h2 className="text-xl font-bold">{t('seller.myAuctions')}</h2>
        {isPending ? (
          <Skeleton className="h-80 rounded-3xl" />
        ) : list.length ? (
          <AuctionGrid
            auctions={list}
            renderFooter={(auction) => (
              <div className="flex items-center gap-2">
                <LinkButton
                  to="/sell/$auctionId/edit"
                  params={{ auctionId: auction.id }}
                  variant="outline"
                  size="sm"
                  className="flex-1"
                >
                  <PencilSimpleIcon weight="bold" /> {t('seller.edit')}
                </LinkButton>
                <Button
                  variant="danger-soft"
                  size="sm"
                  aria-label={`${t('seller.delete')} ${auction.title}`}
                  onPress={() =>
                    setDeleteTarget({
                      id: auction.id,
                      title: auction.title,
                      bidCount: auction.bidCount,
                    })
                  }
                >
                  <TrashIcon weight="bold" /> {t('seller.delete')}
                </Button>
              </div>
            )}
          />
        ) : (
          <EmptyState message={t('seller.empty')} />
        )}
      </section>
      <DeleteAuctionModal target={deleteTarget} onClose={() => setDeleteTarget(null)} />
    </div>
  )
}
