import { Button, Modal, cn } from '@heroui/react'
import { toast } from 'sonner'
import {
  ArrowDownLeftIcon,
  ArrowLeftIcon,
  ArrowRightIcon,
  ArrowUpRightIcon,
  BankIcon,
  CheckIcon,
  CopyIcon,
  DeviceMobileIcon,
  LockSimpleIcon,
  QrCodeIcon,
  ShieldCheckIcon,
  WalletIcon,
} from '@phosphor-icons/react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { formatRupiah } from '../../lib/money'
import { useWallet, useWalletSummary } from '../../services/walletService'
import { MoneyInput } from '../auctions/MoneyInput'

const PRESETS = [5_000_000, 25_000_000, 100_000_000, 250_000_000]

type ProviderKind = 'va' | 'qris' | 'ewallet'

interface DepositProvider {
  id: string
  name: string
  short: string
  kind: ProviderKind
  badge: string
  vaPrefix?: string
}

const PROVIDERS: DepositProvider[] = [
  {
    id: 'bca',
    name: 'BCA Virtual Account',
    short: 'BCA VA',
    kind: 'va',
    badge: 'bg-[#0060AF] text-white',
    vaPrefix: '88010',
  },
  {
    id: 'mandiri',
    name: 'Mandiri Virtual Account',
    short: 'Mandiri VA',
    kind: 'va',
    badge: 'bg-[#003D79] text-[#FFB81C]',
    vaPrefix: '89012',
  },
  {
    id: 'bni',
    name: 'BNI Virtual Account',
    short: 'BNI VA',
    kind: 'va',
    badge: 'bg-[#F15A23] text-white',
    vaPrefix: '82770',
  },
  {
    id: 'bri',
    name: 'BRI BRIVA',
    short: 'BRIVA',
    kind: 'va',
    badge: 'bg-[#00529C] text-white',
    vaPrefix: '12880',
  },
  {
    id: 'qris',
    name: 'QRIS',
    short: 'QRIS',
    kind: 'qris',
    badge: 'bg-ink text-paper dark:bg-paper dark:text-ink',
  },
  {
    id: 'gopay',
    name: 'GoPay',
    short: 'GoPay',
    kind: 'ewallet',
    badge: 'bg-[#00AED6] text-white',
  },
  {
    id: 'ovo',
    name: 'OVO',
    short: 'OVO',
    kind: 'ewallet',
    badge: 'bg-[#4C3494] text-white',
  },
  {
    id: 'dana',
    name: 'DANA',
    short: 'DANA',
    kind: 'ewallet',
    badge: 'bg-[#118EEA] text-white',
  },
  {
    id: 'spay',
    name: 'ShopeePay',
    short: 'ShopeePay',
    kind: 'ewallet',
    badge: 'bg-[#EE4D2D] text-white',
  },
]

function buildVaNumber(prefix: string, userId: string) {
  let hash = 0
  for (let i = 0; i < userId.length; i++) {
    hash = (hash * 31 + userId.charCodeAt(i)) % 100_000_000
  }
  const tail = String(Math.abs(hash)).padStart(8, '4')
  return `${prefix} ${tail.slice(0, 4)} ${tail.slice(4, 8)}`
}

/** Crisp decorative QRIS SVG for deposit simulation. */
function SimulatedQr() {
  const cells = [
    '1111111010101111111',
    '1000001001001000001',
    '1011101011101011101',
    '1011101000101011101',
    '1011101010001011101',
    '1000001011001000001',
    '1111111010101111111',
    '0000000011000000000',
    '1011011100110101101',
    '0100100111001010010',
    '1101110010110110111',
    '0000000010010011001',
    '1111111001101101010',
    '1000001010010010110',
    '1011101011101101001',
    '1011101001010010111',
    '1011101010111011001',
    '1000001001001000100',
    '1111111011010111011',
  ]
  return (
    <svg
      viewBox="0 0 19 19"
      className="size-36 rounded-xl border-2 border-ink bg-white p-2.5 text-ink"
      aria-hidden="true"
    >
      {cells.map((row, y) =>
        [...row].map((cell, x) =>
          cell === '1' ? (
            <rect key={`${x}-${y}`} x={x} y={y} width="1" height="1" fill="currentColor" />
          ) : null,
        ),
      )}
    </svg>
  )
}

export function WalletModal({
  userId,
  isOpen,
  onOpenChange,
}: {
  userId: string
  isOpen: boolean
  onOpenChange: (open: boolean) => void
}) {
  const { t } = useTranslation()
  const { total, held, available } = useWalletSummary(userId)
  const topUp = useWallet((s) => s.topUp)
  const allTransactions = useWallet((s) => s.transactions)
  const transactions = allTransactions.filter((tx) => tx.userId === userId)

  const [amount, setAmount] = useState(25_000_000)
  const [providerId, setProviderId] = useState<string>('bca')
  const [step, setStep] = useState<'form' | 'pay'>('form')
  const [verifying, setVerifying] = useState(false)
  const [copied, setCopied] = useState(false)

  const provider = PROVIDERS.find((p) => p.id === providerId) ?? PROVIDERS[0]
  const vaNumber = provider.vaPrefix ? buildVaNumber(provider.vaPrefix, userId) : ''

  const handleOpenChange = (open: boolean) => {
    if (!open) {
      setStep('form')
      setVerifying(false)
      setCopied(false)
    }
    onOpenChange(open)
  }

  const copyVa = () => {
    void navigator.clipboard?.writeText(vaNumber.replaceAll(' ', ''))
    setCopied(true)
    setTimeout(() => setCopied(false), 1800)
  }

  const confirmDeposit = async () => {
    if (amount <= 0) return
    setVerifying(true)
    await new Promise((r) => setTimeout(r, 800))
    topUp(userId, amount, provider.short)
    setVerifying(false)
    setStep('form')
    toast.success(
      t('wallet.topUpSuccess', { amount: formatRupiah(amount), provider: provider.short }),
    )
  }

  return (
    <Modal>
      <Modal.Backdrop isOpen={isOpen} onOpenChange={handleOpenChange}>
        <Modal.Container size="lg">
          <Modal.Dialog className="max-h-[90dvh] w-full max-w-2xl overflow-y-auto rounded-2xl border-2 border-ink bg-surface p-6 shadow-[var(--surface-shadow)] dark:border-border">
            <Modal.Header className="flex flex-row items-center justify-between p-0 pb-4">
              <div className="flex items-center gap-2.5">
                <span className="grid size-10 place-items-center rounded-xl bg-accent text-accent-foreground">
                  <WalletIcon weight="duotone" className="size-5" aria-hidden="true" />
                </span>
                <Modal.Heading className="text-lg font-extrabold">
                  {t('wallet.title')}
                </Modal.Heading>
              </div>
              <Modal.CloseTrigger className="static" />
            </Modal.Header>

            <Modal.Body className="space-y-5 p-0">
              <div className="rounded-2xl border-2 border-ink bg-accent p-4 text-accent-foreground dark:border-border">
                <p className="text-xs font-semibold opacity-80">{t('wallet.available')}</p>
                <p className="tabular text-3xl font-extrabold tracking-tight">
                  {formatRupiah(available)}
                </p>
                <div className="mt-3 grid grid-cols-2 gap-2 border-t border-ink/15 pt-3 text-xs">
                  <div>
                    <p className="opacity-75">{t('wallet.total')}</p>
                    <p className="tabular font-bold">{formatRupiah(total)}</p>
                  </div>
                  <div>
                    <p className="flex items-center gap-1 opacity-75">
                      <LockSimpleIcon weight="bold" className="size-3.5" aria-hidden="true" />
                      {t('wallet.held')}
                    </p>
                    <p className="tabular font-bold">{formatRupiah(held)}</p>
                  </div>
                </div>
              </div>

              {step === 'form' ? (
                <>
                  <p className="text-xs leading-relaxed text-muted">{t('wallet.heldNote')}</p>

                  <div className="space-y-4 rounded-2xl border border-border bg-surface-secondary p-4">
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-sm font-bold">{t('wallet.topUp')}</p>
                      <span className="text-xs font-medium text-muted">{t('wallet.feeFree')}</span>
                    </div>

                    <div className="flex flex-wrap gap-2">
                      {PRESETS.map((preset) => (
                        <button
                          key={preset}
                          type="button"
                          onClick={() => setAmount(preset)}
                          className={cn(
                            'tabular rounded-full border px-3 py-1 text-xs font-semibold transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus',
                            amount === preset
                              ? 'border-ink bg-accent text-accent-foreground shadow-[2px_2px_0_var(--ink-shadow)]'
                              : 'border-field-border bg-surface text-muted hover:bg-surface-secondary hover:text-foreground',
                          )}
                        >
                          +{formatRupiah(preset, true)}
                        </button>
                      ))}
                    </div>

                    <MoneyInput
                      id="wallet-topup"
                      label={t('wallet.topUpAmount')}
                      value={amount}
                      onChange={setAmount}
                    />

                    <div className="space-y-2">
                      <p className="text-xs font-semibold text-muted">{t('wallet.topUpMethod')}</p>
                      <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                        {PROVIDERS.map((p) => {
                          const active = p.id === provider.id
                          return (
                            <button
                              key={p.id}
                              type="button"
                              aria-pressed={active}
                              onClick={() => setProviderId(p.id)}
                              className={cn(
                                'flex items-center gap-2 rounded-xl border-2 px-2.5 py-2 text-left text-xs font-semibold transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus',
                                active
                                  ? 'border-brand bg-surface text-foreground'
                                  : 'border-border bg-surface/60 text-muted hover:border-field-border hover:text-foreground',
                              )}
                            >
                              <span
                                className={cn(
                                  'grid h-6 min-w-10 shrink-0 place-items-center rounded-md px-1.5 text-[10px] font-extrabold tracking-tight',
                                  p.badge,
                                )}
                              >
                                {p.id.toUpperCase()}
                              </span>
                              <span className="truncate">{p.short}</span>
                            </button>
                          )
                        })}
                      </div>
                    </div>

                    <Button fullWidth isDisabled={amount <= 0} onPress={() => setStep('pay')}>
                      {t('wallet.topUpAction')} · {formatRupiah(amount)}
                      <ArrowRightIcon weight="bold" />
                    </Button>
                  </div>
                </>
              ) : (
                <div className="space-y-4 rounded-2xl border-2 border-ink bg-surface-secondary p-4 dark:border-border">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span
                        className={cn(
                          'grid h-7 min-w-11 place-items-center rounded-md px-2 text-[11px] font-extrabold',
                          provider.badge,
                        )}
                      >
                        {provider.id.toUpperCase()}
                      </span>
                      <div>
                        <p className="text-sm font-bold leading-tight">{provider.name}</p>
                        <p className="tabular text-xs font-semibold text-muted">
                          {formatRupiah(amount)}
                        </p>
                      </div>
                    </div>
                    <Button
                      size="sm"
                      variant="ghost"
                      isDisabled={verifying}
                      onPress={() => setStep('form')}
                    >
                      <ArrowLeftIcon weight="bold" /> {t('wallet.changeMethod')}
                    </Button>
                  </div>

                  {provider.kind === 'va' && (
                    <div className="space-y-2.5 rounded-xl border border-border bg-surface p-3.5 text-xs">
                      <div className="flex items-center justify-between gap-2">
                        <div>
                          <p className="text-muted">{t('wallet.vaNumber')}</p>
                          <p className="font-mono text-base font-extrabold tracking-wider text-foreground">
                            {vaNumber}
                          </p>
                        </div>
                        <Button size="sm" variant="outline" onPress={copyVa}>
                          {copied ? <CheckIcon weight="bold" /> : <CopyIcon weight="bold" />}
                          {copied ? t('wallet.copied') : t('wallet.copy')}
                        </Button>
                      </div>
                      <div className="flex items-center justify-between border-t border-border pt-2">
                        <span className="flex items-center gap-1.5 text-muted">
                          <BankIcon weight="bold" /> {t('wallet.accountName')}
                        </span>
                        <span className="font-bold">BALERA ESCROW NUSANTARA</span>
                      </div>
                    </div>
                  )}

                  {provider.kind === 'qris' && (
                    <div className="flex flex-col items-center gap-2.5 rounded-xl border border-border bg-surface p-4 text-center">
                      <span className="inline-flex items-center gap-1 text-xs font-extrabold uppercase tracking-wider">
                        <QrCodeIcon weight="bold" /> QRIS · BALERA ESCROW
                      </span>
                      <SimulatedQr />
                      <p className="text-xs text-muted">{t('wallet.qrisHint')}</p>
                    </div>
                  )}

                  {provider.kind === 'ewallet' && (
                    <div className="flex items-start gap-3 rounded-xl border border-border bg-surface p-3.5 text-xs">
                      <DeviceMobileIcon
                        weight="duotone"
                        className="mt-0.5 size-6 shrink-0 text-brand"
                      />
                      <div className="space-y-1">
                        <p className="font-bold text-foreground">{provider.name} Instant</p>
                        <p className="text-muted">
                          {t('wallet.ewalletHint', { provider: provider.name })}
                        </p>
                      </div>
                    </div>
                  )}

                  <Button
                    fullWidth
                    size="lg"
                    isPending={verifying}
                    onPress={() => void confirmDeposit()}
                  >
                    <ShieldCheckIcon weight="fill" />
                    {verifying ? t('wallet.verifying') : t('wallet.confirmPaid')}
                  </Button>
                </div>
              )}

              <div className="space-y-2">
                <p className="text-xs font-bold uppercase tracking-wider text-muted">
                  {t('wallet.history')}
                </p>
                {transactions.length === 0 ? (
                  <p className="text-xs text-muted">{t('wallet.noHistory')}</p>
                ) : (
                  <ul className="max-h-36 divide-y divide-border overflow-y-auto rounded-xl border border-border">
                    {transactions.slice(0, 6).map((tx) => (
                      <li
                        key={tx.id}
                        className="flex items-center justify-between gap-3 px-3 py-2 text-xs"
                      >
                        <span className="flex min-w-0 items-center gap-2">
                          {tx.amount >= 0 ? (
                            <ArrowDownLeftIcon className="shrink-0 text-success" weight="bold" />
                          ) : (
                            <ArrowUpRightIcon className="shrink-0 text-danger" weight="bold" />
                          )}
                          <span className="truncate font-medium">{tx.label}</span>
                        </span>
                        <span
                          className={
                            tx.amount >= 0
                              ? 'tabular shrink-0 font-bold text-success'
                              : 'tabular shrink-0 font-bold text-foreground'
                          }
                        >
                          {tx.amount >= 0 ? '+' : ''}
                          {formatRupiah(tx.amount)}
                        </span>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </Modal.Body>
          </Modal.Dialog>
        </Modal.Container>
      </Modal.Backdrop>
    </Modal>
  )
}
