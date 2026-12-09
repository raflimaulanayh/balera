import { Button, Card, Chip, Label, Skeleton, TextArea, TextField, cn } from '@heroui/react'
import { toast } from 'sonner'
import {
  ArrowLeftIcon,
  BankIcon,
  CheckCircleIcon,
  InfoIcon,
  PlusIcon,
  QrCodeIcon,
  ReceiptIcon,
  ShieldCheckIcon,
  WalletIcon,
} from '@phosphor-icons/react'
import { createFileRoute } from '@tanstack/react-router'
import { format } from 'date-fns'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { TypeChip } from '../../components/auction-bits'
import { LinkButton } from '../../components/LinkButton'
import { AuctionThumb } from '../../components/media'
import { NotFoundPage } from '../../components/StatusPage'
import { finalPrice, isWinner } from '../../features/auctions/WinMoment'
import { WalletModal } from '../../features/wallet/WalletModal'
import { celebrate } from '../../lib/celebrate'
import { requireAuth } from '../../lib/guard'
import { formatRupiah } from '../../lib/money'
import { useSession } from '../../services/authService'
import { useAuction } from '../../services/queries'
import {
  getAuctionHold,
  useWallet,
  useWalletSummary,
  type PaymentMethod,
} from '../../services/walletService'

export const Route = createFileRoute('/payment/$auctionId')({
  beforeLoad: requireAuth,
  component: PaymentPage,
})

const DEFAULT_ADDRESS = 'Jl. Sudirman No. 45, Jakarta Selatan 12190'

function PaymentPage() {
  const { t } = useTranslation()
  const { auctionId } = Route.useParams()
  const user = useSession((s) => s.user)
  const { data: detail, isPending } = useAuction(auctionId)
  const receipt = useWallet((s) => s.payments[auctionId])
  const payAuction = useWallet((s) => s.payAuction)
  const { available } = useWalletSummary(user?.id)

  const [method, setMethod] = useState<PaymentMethod>('wallet')
  const [address, setAddress] = useState(DEFAULT_ADDRESS)
  const [paying, setPaying] = useState(false)
  const [walletOpen, setWalletOpen] = useState(false)

  if (isPending) return <Skeleton className="mx-auto h-96 max-w-2xl rounded-3xl" />
  if (!detail || !user || !isWinner(detail, user.id)) return <NotFoundPage />

  const { auction } = detail
  const price = finalPrice(detail)
  const heldForThis = getAuctionHold(user.id, auction.id)
  const usableWallet = available + heldForThis
  const walletShort = method === 'wallet' && usableWallet < price

  const methods: {
    id: PaymentMethod
    label: string
    desc: string
    icon: typeof WalletIcon
  }[] = [
    {
      id: 'wallet',
      label: t('payment.methodWallet'),
      desc: `${t('payment.methodWalletDesc')} · ${formatRupiah(usableWallet)}`,
      icon: WalletIcon,
    },
    {
      id: 'va',
      label: t('payment.methodVa'),
      desc: t('payment.methodVaDesc'),
      icon: BankIcon,
    },
    {
      id: 'qris',
      label: t('payment.methodQris'),
      desc: t('payment.methodQrisDesc'),
      icon: QrCodeIcon,
    },
  ]

  const methodLabel = (m: PaymentMethod) =>
    m === 'wallet'
      ? t('payment.methodWallet')
      : m === 'va'
        ? t('payment.methodVa')
        : t('payment.methodQris')

  const handlePay = async () => {
    if (walletShort || !address.trim()) return
    setPaying(true)
    await new Promise((r) => setTimeout(r, 900))
    payAuction(
      {
        auctionId: auction.id,
        userId: user.id,
        amount: price,
        method,
        shippingAddress: address.trim(),
      },
      auction.title,
    )
    setPaying(false)
    celebrate()
    toast.success(t('payment.paidTitle'))
  }

  const rows = [
    [t('payment.item'), formatRupiah(price)],
    [t('payment.fee'), formatRupiah(0)],
  ]

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <div className="space-y-2">
        <p className="script -rotate-1 text-2xl">{t('win.stamp')}</p>
        <div className="flex flex-wrap items-center gap-3">
          <h1 className="text-4xl font-extrabold tracking-[-0.035em]">{t('payment.title')}</h1>
          {receipt && (
            <Chip color="success" variant="primary">
              <CheckCircleIcon weight="bold" />
              <Chip.Label>{t('payment.paidBadge')}</Chip.Label>
            </Chip>
          )}
        </div>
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

          {receipt ? (
            <div className="space-y-4 rounded-2xl border-2 border-success/40 bg-success-soft p-4 text-success-soft-foreground">
              <div className="flex items-start gap-3">
                <CheckCircleIcon weight="fill" className="mt-0.5 size-6 shrink-0 text-success" />
                <div className="space-y-1">
                  <p className="font-extrabold">{t('payment.paidTitle')}</p>
                  <p className="text-sm opacity-85">{t('payment.paidDesc')}</p>
                </div>
              </div>
              <dl className="grid gap-2 rounded-xl bg-surface/80 p-3 text-xs text-foreground sm:grid-cols-2">
                <div>
                  <dt className="text-muted">{t('payment.invoiceNo')}</dt>
                  <dd className="font-mono font-bold">{receipt.ref}</dd>
                </div>
                <div>
                  <dt className="text-muted">{t('payment.method')}</dt>
                  <dd className="font-bold">{methodLabel(receipt.method)}</dd>
                </div>
                <div>
                  <dt className="text-muted">{t('payment.paidAt')}</dt>
                  <dd className="font-semibold">{format(receipt.paidAt, 'dd MMM yyyy, HH:mm')}</dd>
                </div>
                <div>
                  <dt className="text-muted">{t('payment.shippingTitle')}</dt>
                  <dd className="font-semibold">{receipt.shippingAddress}</dd>
                </div>
              </dl>
            </div>
          ) : (
            <div className="space-y-5">
              <div className="space-y-2.5">
                <p className="text-sm font-bold">{t('payment.methodTitle')}</p>
                <div className="grid gap-2.5">
                  {methods.map(({ id, label, desc, icon: MethodIcon }) => {
                    const active = method === id
                    return (
                      <button
                        key={id}
                        type="button"
                        aria-pressed={active}
                        onClick={() => setMethod(id)}
                        className={cn(
                          'flex items-center gap-3 rounded-2xl border-2 p-3.5 text-left transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus',
                          active
                            ? 'border-brand bg-surface-secondary'
                            : 'border-border bg-surface hover:border-field-border',
                        )}
                      >
                        <span
                          className={cn(
                            'grid size-10 shrink-0 place-items-center rounded-xl',
                            active
                              ? 'bg-accent text-accent-foreground'
                              : 'bg-surface-secondary text-muted',
                          )}
                        >
                          <MethodIcon weight="duotone" className="size-5" aria-hidden="true" />
                        </span>
                        <div className="min-w-0 flex-1">
                          <p className="text-sm font-bold">{label}</p>
                          <p className="text-xs text-muted">{desc}</p>
                        </div>
                      </button>
                    )
                  })}
                </div>
                {walletShort && (
                  <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-danger/30 bg-danger/10 p-3 text-xs font-medium text-danger">
                    <span>{t('payment.walletNotEnough')}</span>
                    <Button size="sm" variant="outline" onPress={() => setWalletOpen(true)}>
                      <PlusIcon weight="bold" /> {t('wallet.topUp')}
                    </Button>
                  </div>
                )}
              </div>

              <TextField value={address} onChange={setAddress}>
                <Label>{t('payment.shippingTitle')}</Label>
                <TextArea rows={2} placeholder={t('payment.shippingPlaceholder')} />
              </TextField>

              <Button
                fullWidth
                size="lg"
                isPending={paying}
                isDisabled={walletShort || !address.trim()}
                onPress={() => void handlePay()}
              >
                <ShieldCheckIcon weight="fill" />
                {paying
                  ? t('payment.processing')
                  : `${t('payment.payNow')} · ${formatRupiah(price)}`}
              </Button>
            </div>
          )}

          <p className="flex items-start gap-2 rounded-xl bg-surface-secondary p-3 text-xs text-muted">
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
            <LinkButton to="/me/bids" variant="outline" className="max-sm:w-full">
              <ReceiptIcon weight="bold" /> {t('common.myBids')}
            </LinkButton>
          </div>
        </Card.Content>
      </Card>

      <WalletModal userId={user.id} isOpen={walletOpen} onOpenChange={setWalletOpen} />
    </div>
  )
}
