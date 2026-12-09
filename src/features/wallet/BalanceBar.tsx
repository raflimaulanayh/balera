import { Button } from '@heroui/react'
import { PlusIcon, WalletIcon, WarningCircleIcon } from '@phosphor-icons/react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { formatRupiah } from '../../lib/money'
import { getAuctionHold, useWalletSummary } from '../../services/walletService'
import { WalletModal } from './WalletModal'

export function BalanceBar({
  userId,
  auctionId,
  requiredAmount,
}: {
  userId: string
  auctionId: string
  requiredAmount: number
}) {
  const { t } = useTranslation()
  const { available } = useWalletSummary(userId)
  const [open, setOpen] = useState(false)
  const existingHold = getAuctionHold(userId, auctionId)
  const usable = available + existingHold
  const short = requiredAmount > usable

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between gap-2 rounded-xl border border-border bg-surface-secondary px-3 py-2 text-xs">
        <div className="flex min-w-0 items-center gap-2">
          <WalletIcon weight="duotone" className="size-4 shrink-0 text-brand" aria-hidden="true" />
          <div className="min-w-0">
            <span className="text-muted">{t('wallet.available')}: </span>
            <span className="tabular font-bold text-foreground">{formatRupiah(available)}</span>
          </div>
        </div>
        <Button
          size="sm"
          variant="outline"
          className="h-7 shrink-0 px-2.5 text-xs"
          onPress={() => setOpen(true)}
        >
          <PlusIcon weight="bold" /> {t('wallet.topUp')}
        </Button>
      </div>
      {short && (
        <p className="flex items-start gap-1.5 rounded-xl border border-danger/30 bg-danger/10 px-3 py-2 text-xs font-medium text-danger">
          <WarningCircleIcon weight="bold" className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
          <span>{t('wallet.insufficientHint')}</span>
        </p>
      )}
      <WalletModal userId={userId} isOpen={open} onOpenChange={setOpen} />
    </div>
  )
}
