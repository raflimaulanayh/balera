import { Avatar, Button, Card, Chip, Skeleton, cn } from '@heroui/react'
import { toast } from 'sonner'
import {
  ArrowLeftIcon,
  ClockCounterClockwiseIcon,
  HeartIcon,
  PencilSimpleIcon,
  RobotIcon,
  StorefrontIcon,
  TimerIcon,
  TrashIcon,
  UsersIcon,
} from '@phosphor-icons/react'
import { createFileRoute, Link, useNavigate } from '@tanstack/react-router'
import { formatDistanceToNow } from 'date-fns'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Countdown, StatusChip, TypeChip } from '../../components/auction-bits'
import { Gallery } from '../../components/media'
import { AnimatedPrice } from '../../components/motion/AnimatedPrice'
import { DutchPanel } from '../../features/auctions/DutchPanel'
import { EnglishPanel } from '../../features/auctions/EnglishPanel'
import { SealedPanel } from '../../features/auctions/SealedPanel'
import { isWinner, WinMoment, WinStamp } from '../../features/auctions/WinMoment'
import { DeleteAuctionModal, type DeleteTarget } from '../../features/seller/DeleteAuctionModal'
import { auctionStatus, dutchPrice, resolveSealed } from '../../lib/auction-rules'
import { formatRupiah } from '../../lib/money'
import { useRealtime } from '../../lib/realtime'
import { dateLocale, useNow } from '../../lib/time'
import { useSession } from '../../services/authService'
import type { AuctionDetail } from '../../services/auctionService'
import { useAuction, useToggleWatch } from '../../services/queries'
import { LinkButton } from '../../components/LinkButton'
import { NotFoundPage } from '../../components/StatusPage'

export const Route = createFileRoute('/auctions/$auctionId')({ component: AuctionPage })

function PriceBlock({ detail }: { detail: AuctionDetail }) {
  const { t } = useTranslation()
  const now = useNow()
  const { auction, bidCount } = detail
  const status = auctionStatus(auction, now)

  let label = t('auction.currentBid')
  let price = auction.currentPrice
  if (auction.type === 'dutch') {
    label = t('dutch.priceNow')
    price = dutchPrice(auction, now)
  } else if (auction.type === 'sealed' || bidCount === 0) {
    label = t('auction.startingPrice')
    price = auction.startingPrice
  }

  return (
    <div className="grid gap-4 min-[420px]:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)]">
      <div className="min-w-0">
        <p className="text-xs text-muted">{label}</p>
        <p className="relative break-words text-2xl font-extrabold tracking-tight sm:text-3xl">
          <span key={price} aria-hidden className="flash absolute inset-0 -mx-1 rounded-md" />
          <AnimatedPrice
            className="relative"
            value={price}
            from={auction.type === 'dutch' ? auction.startingPrice : auction.startingPrice * 0.9}
          />
        </p>
      </div>
      <div className="min-[420px]:text-right">
        <p className="flex items-center gap-1 text-xs text-muted min-[420px]:justify-end">
          <TimerIcon aria-hidden="true" />
          {status === 'upcoming'
            ? t('auction.startsIn')
            : status === 'live'
              ? t('auction.endsIn')
              : t('status.ended')}
        </p>
        {status === 'ended' ? (
          <p className="text-sm font-medium">
            {t('auction.endedAt', {
              when: formatDistanceToNow(auction.soldAt ?? auction.endsAt, {
                addSuffix: true,
                locale: dateLocale(),
              }),
            })}
          </p>
        ) : (
          <Countdown auction={auction} large />
        )}
      </div>
    </div>
  )
}

function EndedSummary({ detail }: { detail: AuctionDetail }) {
  const { t } = useTranslation()
  const { auction, bids } = detail
  if (auction.type === 'sealed') return null
  const winner = auction.winnerId ? bids.find((b) => b.userId === auction.winnerId) : bids[0]
  const reserveOk = !auction.reservePrice || auction.currentPrice >= auction.reservePrice
  if (auction.type === 'dutch' && auction.soldAt && winner) {
    return (
      <div className="rounded-xl bg-success-soft p-3 text-sm font-medium text-success-soft-foreground">
        {t('dutch.sold', { name: winner.userName, price: formatRupiah(auction.currentPrice) })}
      </div>
    )
  }
  return (
    <div className="rounded-xl bg-surface-secondary p-3 text-sm font-medium">
      {winner && reserveOk
        ? t('english.wonBy', { name: winner.userName, price: formatRupiah(auction.currentPrice) })
        : t('english.noWinner')}
    </div>
  )
}

function BidHistory({ detail }: { detail: AuctionDetail }) {
  const { t } = useTranslation()
  const user = useSession((s) => s.user)
  useNow()
  if (detail.auction.type === 'dutch') return null
  const hidden = detail.auction.type === 'sealed' && !detail.sealedResult
  const rows =
    detail.auction.type === 'sealed'
      ? detail.sealedResult
        ? resolveSealed(detail.auction, detail.bids).ranking
        : []
      : detail.bids

  return (
    <Card className="order-3 lg:order-none">
      <Card.Header className="flex-row items-center justify-between">
        <Card.Title className="flex items-center gap-2">
          <ClockCounterClockwiseIcon weight="bold" /> {t('auction.history')}
        </Card.Title>
        <span className="flex items-center gap-1 text-xs text-muted">
          <UsersIcon /> {t('auction.participants', { count: detail.participantCount })}
        </span>
      </Card.Header>
      <Card.Content>
        {hidden ? (
          <p className="text-sm text-muted">{t('sealed.hiddenInfo')}</p>
        ) : rows.length === 0 ? (
          <p className="text-sm text-muted">{t('auction.noBids')}</p>
        ) : (
          <ul className="divide-y divide-border">
            {rows.slice(0, 12).map((b, i) => (
              <li
                key={b.id}
                className={cn('flex items-center justify-between py-2.5', i === 0 && 'flash')}
              >
                <span className="flex items-center gap-2.5 text-sm">
                  <Avatar size="sm" color={b.userId === user?.id ? 'accent' : 'default'}>
                    <Avatar.Fallback>{b.userName.slice(0, 2).toUpperCase()}</Avatar.Fallback>
                  </Avatar>
                  <span>
                    <span className="font-medium">
                      {b.userId === user?.id ? t('common.you') : b.userName}
                    </span>
                    {b.isProxy && (
                      <span className="ml-1.5 inline-flex items-center gap-0.5 rounded bg-accent-soft px-1.5 text-[10px] font-semibold uppercase text-brand">
                        <RobotIcon /> {t('auction.auto')}
                      </span>
                    )}
                    <span className="block text-xs text-muted">
                      {formatDistanceToNow(b.at, { addSuffix: true, locale: dateLocale() })}
                    </span>
                  </span>
                </span>
                <span className={cn('tabular text-sm font-bold', i === 0 && 'text-success')}>
                  {formatRupiah(b.amount)}
                </span>
              </li>
            ))}
          </ul>
        )}
      </Card.Content>
    </Card>
  )
}

function AuctionPage() {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const { auctionId } = Route.useParams()
  const { data: detail, isPending, isError } = useAuction(auctionId)
  const user = useSession((s) => s.user)
  const now = useNow()
  const toggleWatch = useToggleWatch(auctionId)
  const [deleteTarget, setDeleteTarget] = useState<DeleteTarget | null>(null)

  useRealtime((e) => {
    if (e.type === 'AuctionExtended' && e.auctionId === auctionId)
      toast.info(t('auction.extendedToast'))
  })

  if (isPending) {
    return (
      <div className="grid gap-8 lg:grid-cols-[1.2fr_1fr]">
        <Skeleton className="aspect-[4/3] rounded-3xl" />
        <Skeleton className="h-96 rounded-3xl" />
      </div>
    )
  }
  if (isError || !detail) return <NotFoundPage />

  const { auction } = detail
  const status = auctionStatus(auction, now)
  const live = status === 'live'
  const won = isWinner(detail, user?.id, now)

  let panel: React.ReactNode
  if (!user) {
    panel = live ? (
      <LinkButton to="/login" search={{ redirect: `/auctions/${auction.id}` }} fullWidth size="lg">
        {t('auction.loginToBid')}
      </LinkButton>
    ) : null
  } else if (user.id === auction.sellerId) {
    panel = (
      <div className="space-y-3">
        <p className="rounded-xl bg-surface-secondary p-3 text-sm text-muted">
          {t('auction.ownAuction')}
        </p>
        <div className="flex items-center gap-2">
          <LinkButton
            to="/sell/$auctionId/edit"
            params={{ auctionId: auction.id }}
            variant="outline"
            className="flex-1"
          >
            <PencilSimpleIcon weight="bold" /> {t('seller.editTitle')}
          </LinkButton>
          <Button
            variant="danger-soft"
            onPress={() =>
              setDeleteTarget({
                id: auction.id,
                title: auction.title,
                bidCount: detail.bidCount,
              })
            }
          >
            <TrashIcon weight="bold" /> {t('seller.delete')}
          </Button>
        </div>
      </div>
    )
  } else if (auction.type === 'english') {
    panel = <EnglishPanel detail={detail} user={user} live={live} />
  } else if (auction.type === 'dutch') {
    panel = <DutchPanel detail={detail} live={live} />
  }
  if (auction.type === 'sealed' && (user?.id !== auction.sellerId || detail.sealedResult)) {
    panel = <SealedPanel detail={detail} user={user ?? undefined} live={live} />
  }

  return (
    <div className="space-y-6">
      <Link
        to="/auctions"
        className="inline-flex items-center gap-1.5 text-sm text-muted hover:text-foreground"
      >
        <ArrowLeftIcon /> {t('common.back')}
      </Link>
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)] lg:gap-8">
        <div className="contents lg:sticky lg:top-24 lg:block lg:min-w-0 lg:self-start lg:space-y-6">
          <div className="relative">
            <Gallery images={auction.images} category={auction.category} alt={auction.title} />
            {won && <WinStamp />}
          </div>
          <Card className="order-2 lg:order-none">
            <Card.Header>
              <Card.Title>{t('auction.description')}</Card.Title>
            </Card.Header>
            <Card.Content className="gap-4">
              <p className="text-sm leading-relaxed text-muted">{auction.description}</p>
              <div className="flex items-center gap-3 rounded-xl bg-surface-secondary p-3">
                <StorefrontIcon weight="duotone" className="size-6 text-brand" />
                <div>
                  <p className="text-xs text-muted">{t('auction.seller')}</p>
                  <p className="text-sm font-semibold">{auction.sellerName}</p>
                </div>
              </div>
            </Card.Content>
          </Card>
        </div>

        <div className="contents lg:block lg:min-w-0 lg:space-y-6">
          <Card className="order-1 p-5 sm:p-6 lg:order-none">
            <Card.Header className="gap-3">
              <div className="flex flex-wrap items-center gap-2">
                <StatusChip auction={auction} />
                <TypeChip type={auction.type} />
                <span className="text-xs text-muted">{t(`category.${auction.category}`)}</span>
                {auction.extendedCount > 0 && (
                  <Chip size="sm" color="warning" variant="primary">
                    {t('auction.extended', { count: auction.extendedCount })}
                  </Chip>
                )}
              </div>
              <h1 className="text-2xl font-extrabold leading-tight tracking-tight">
                {auction.title}
              </h1>
            </Card.Header>
            <Card.Content className="gap-5">
              <PriceBlock detail={detail} />
              {auction.type === 'english' && live && (
                <p className="flex items-start gap-2 text-xs text-muted">
                  <TimerIcon className="mt-0.5 shrink-0" aria-hidden="true" />
                  {t('auction.antiSnipingInfo')}
                </p>
              )}
              {won ? (
                <WinMoment detail={detail} />
              ) : (
                status === 'ended' && <EndedSummary detail={detail} />
              )}
              {panel}
              {user && (
                <Button
                  variant="outline"
                  fullWidth
                  aria-label={t('auction.watch')}
                  aria-pressed={detail.watched}
                  isPending={toggleWatch.isPending}
                  onPress={() => toggleWatch.mutate()}
                >
                  <HeartIcon weight={detail.watched ? 'fill' : 'regular'} aria-hidden="true" />
                  {detail.watched ? t('auction.watching') : t('auction.watch')}
                </Button>
              )}
            </Card.Content>
          </Card>
          <BidHistory detail={detail} />
        </div>
      </div>
      <DeleteAuctionModal
        target={deleteTarget}
        onClose={() => setDeleteTarget(null)}
        onDeleted={() => void navigate({ to: '/sell' })}
      />
    </div>
  )
}
