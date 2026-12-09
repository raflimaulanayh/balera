import { Button, Chip, cn } from '@heroui/react'
import { toast } from 'sonner'
import {
  CheckCircleIcon,
  LightningIcon,
  RobotIcon,
  ShieldCheckIcon,
  WarningIcon,
} from '@phosphor-icons/react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { bidIncrement, minNextBid, reserveMet } from '../../lib/auction-rules'
import { celebrate } from '../../lib/celebrate'
import { formatRupiah } from '../../lib/money'
import type { AuctionDetail } from '../../services/auctionService'
import { useBuyNow, usePlaceBid, useSetProxy } from '../../services/queries'
import type { User } from '../../types'
import { BalanceBar } from '../wallet/BalanceBar'
import { AutoBidCheck } from './AutoBidCheck'
import { MoneyInput } from './MoneyInput'

export function EnglishPanel({
  detail,
  user,
  live,
}: {
  detail: AuctionDetail
  user: User
  live: boolean
}) {
  const { t } = useTranslation()
  const { auction, bids, bidCount, myProxyMax } = detail
  const min = minNextBid(auction, bidCount)
  const leaderId = bids[0]?.userId
  const isLeading = leaderId === user.id
  const hasBid = bids.some((b) => b.userId === user.id)

  const [typed, setAmount] = useState(min)
  const [proxyMax, setProxyMax] = useState(min + bidIncrement(min) * 5)
  // Keep the suggested amount valid as other bids come in.
  const amount = Math.max(typed, min)

  const placeBid = usePlaceBid(auction.id)
  const setProxy = useSetProxy(auction.id)
  const buyNow = useBuyNow(auction.id)

  const submitBid = (value: number) =>
    placeBid.mutate(value, {
      onSuccess: (r) => {
        if (r.leaderId === user.id) {
          celebrate()
          toast.success(t('english.bidSuccess', { amount: formatRupiah(value) }))
        } else {
          toast.warning(t('english.bidCountered'))
        }
      },
    })

  const quick = [min, min + bidIncrement(min), min + bidIncrement(min) * 3]

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap gap-2">
        {auction.reservePrice !== undefined && (
          <Chip
            size="sm"
            variant="soft"
            color={reserveMet(auction, bidCount) ? 'success' : 'warning'}
          >
            {reserveMet(auction, bidCount) ? (
              <CheckCircleIcon weight="bold" />
            ) : (
              <WarningIcon weight="bold" />
            )}
            <Chip.Label>
              {reserveMet(auction, bidCount) ? t('auction.reserveMet') : t('auction.reserveNotMet')}
            </Chip.Label>
          </Chip>
        )}
        {hasBid && live && (
          <Chip size="sm" variant="primary" color={isLeading ? 'success' : 'danger'}>
            <Chip.Label>{isLeading ? t('english.leading') : t('english.outbidState')}</Chip.Label>
          </Chip>
        )}
      </div>

      {live && (
        <>
          <div className="space-y-3">
            <p className="text-xs text-muted">
              {t('english.minNext')}:{' '}
              <span className="font-semibold text-foreground">{formatRupiah(min)}</span>
            </p>
            <div className="flex flex-wrap gap-2">
              {quick.map((q) => (
                <button
                  key={q}
                  type="button"
                  aria-pressed={amount === q}
                  onClick={() => setAmount(q)}
                  className={cn(
                    'tabular rounded-full border px-3.5 py-1.5 text-sm font-semibold transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus',
                    amount === q
                      ? 'border-ink bg-accent text-accent-foreground shadow-[2px_2px_0_var(--ink-shadow)]'
                      : 'border-field-border bg-surface text-muted hover:bg-surface-secondary hover:text-foreground',
                  )}
                >
                  {formatRupiah(q, true)}
                </button>
              ))}
            </div>
            <MoneyInput id="bid" label={t('english.yourBid')} value={amount} onChange={setAmount} />
            <BalanceBar userId={user.id} auctionId={auction.id} requiredAmount={amount} />
            <Button
              fullWidth
              size="lg"
              isPending={placeBid.isPending}
              isDisabled={amount < min}
              onPress={() => submitBid(amount)}
            >
              <LightningIcon weight="fill" />
              {t('english.placeBid')} · {formatRupiah(amount)}
            </Button>
            {auction.buyNowPrice && auction.currentPrice < auction.buyNowPrice && (
              <Button
                fullWidth
                variant="secondary"
                isPending={buyNow.isPending}
                onPress={() => buyNow.mutate()}
              >
                {t('english.buyNow', { price: formatRupiah(auction.buyNowPrice) })}
              </Button>
            )}
          </div>

          <div className="space-y-3 rounded-2xl border border-border bg-surface-secondary p-4">
            <div className="flex items-center gap-2">
              <RobotIcon weight="duotone" className="size-5 text-brand" />
              <p className="font-semibold">{t('english.proxyTitle')}</p>
            </div>
            <p className="text-xs text-muted">{t('english.proxyDesc')}</p>
            {myProxyMax !== undefined && (
              <Chip size="sm" color="accent" variant="soft">
                <ShieldCheckIcon weight="bold" />
                <Chip.Label>
                  {t('english.proxyActive', { max: formatRupiah(myProxyMax) })}
                </Chip.Label>
              </Chip>
            )}
            <MoneyInput
              id="proxy"
              label={t('english.proxyMax')}
              value={proxyMax}
              onChange={setProxyMax}
            />
            <AutoBidCheck maximum={proxyMax} minimum={min} />
            <Button
              fullWidth
              variant="tertiary"
              isPending={setProxy.isPending}
              isDisabled={proxyMax < min}
              onPress={() =>
                setProxy.mutate(proxyMax, {
                  onSuccess: () =>
                    toast.success(t('english.proxySuccess', { max: formatRupiah(proxyMax) })),
                })
              }
            >
              {t('english.proxySet')}
            </Button>
          </div>
        </>
      )}
    </div>
  )
}
