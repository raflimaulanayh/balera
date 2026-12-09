import { Button, Card, Input, Label, Skeleton, TextArea, TextField, cn } from '@heroui/react'
import { toast } from 'sonner'
import { ArrowLeftIcon, FloppyDiskIcon, LockSimpleIcon, TrashIcon } from '@phosphor-icons/react'
import { createFileRoute, Link, useNavigate } from '@tanstack/react-router'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { EmptyState } from '../../components/AuctionCard'
import { NotFoundPage } from '../../components/StatusPage'
import { StatusChip, TypeChip } from '../../components/auction-bits'
import { MoneyInput } from '../../features/auctions/MoneyInput'
import { DeleteAuctionModal, type DeleteTarget } from '../../features/seller/DeleteAuctionModal'
import { PhotoPicker } from '../../features/seller/PhotoPicker'
import { requireAuth } from '../../lib/guard'
import type { AuctionDetail } from '../../services/auctionService'
import { useSession } from '../../services/authService'
import { useAuction, useUpdateAuction } from '../../services/queries'
import { CATEGORIES, type UpdateAuctionInput } from '../../types'

export const Route = createFileRoute('/sell/$auctionId/edit')({
  beforeLoad: requireAuth,
  component: EditAuctionPage,
})

function EditForm({ detail }: { detail: AuctionDetail }) {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const { auction, bidCount } = detail
  const update = useUpdateAuction(auction.id)
  const locked = bidCount > 0 || Boolean(auction.soldAt)
  const [initialRemainingMin] = useState(() =>
    Math.max(1, Math.round((auction.endsAt - Date.now()) / 60_000)),
  )

  const [showErrors, setShowErrors] = useState(false)
  const [deleteTarget, setDeleteTarget] = useState<DeleteTarget | null>(null)
  const [form, setForm] = useState<
    Required<Pick<UpdateAuctionInput, 'title' | 'description' | 'category' | 'startingPrice'>> &
      UpdateAuctionInput
  >({
    title: auction.title,
    description: auction.description,
    category: auction.category,
    images: auction.images ?? [],
    startingPrice: auction.startingPrice,
    reservePrice: auction.reservePrice,
    buyNowPrice: auction.buyNowPrice,
    floorPrice: auction.floorPrice,
    decrement: auction.decrement,
    intervalSec: auction.intervalSec,
    durationMin: initialRemainingMin,
  })
  const patch = (p: Partial<UpdateAuctionInput>) => setForm((f) => ({ ...f, ...p }))

  const itemValid = form.title.trim().length > 2 && form.description.trim().length > 0
  const rulesValid =
    locked ||
    (form.startingPrice > 0 &&
      (form.durationMin ?? 0) > 0 &&
      (auction.type !== 'dutch' || (form.floorPrice ?? 0) < form.startingPrice))

  const save = () => {
    if (!itemValid || !rulesValid) return setShowErrors(true)
    setShowErrors(false)
    update.mutate(
      {
        title: form.title,
        description: form.description,
        category: form.category,
        images: form.images,
        ...(locked
          ? {}
          : {
              startingPrice: form.startingPrice,
              reservePrice: auction.type === 'english' ? form.reservePrice || undefined : undefined,
              buyNowPrice: auction.type === 'english' ? form.buyNowPrice || undefined : undefined,
              floorPrice: auction.type === 'dutch' ? form.floorPrice : undefined,
              decrement: auction.type === 'dutch' ? form.decrement : undefined,
              intervalSec: auction.type === 'dutch' ? form.intervalSec : undefined,
              durationMin: form.durationMin !== initialRemainingMin ? form.durationMin : undefined,
            }),
      },
      {
        onSuccess: () => {
          toast.success(t('seller.updated'))
          void navigate({ to: '/sell' })
        },
      },
    )
  }

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <Link
        to="/sell"
        className="inline-flex items-center gap-1.5 text-sm text-muted hover:text-foreground"
      >
        <ArrowLeftIcon /> {t('common.back')}
      </Link>

      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="space-y-2">
          <div className="flex flex-wrap items-center gap-2">
            <StatusChip auction={auction} />
            <TypeChip type={auction.type} />
          </div>
          <h1 className="text-3xl font-extrabold tracking-tight">{t('seller.editTitle')}</h1>
        </div>
        <Button
          variant="danger-soft"
          onPress={() => setDeleteTarget({ id: auction.id, title: auction.title, bidCount })}
        >
          <TrashIcon weight="bold" /> {t('seller.delete')}
        </Button>
      </div>

      <Card className="p-6 sm:p-8">
        <Card.Content className="gap-6">
          <div className="space-y-4">
            <PhotoPicker value={form.images ?? []} onChange={(images) => patch({ images })} />
            <TextField
              value={form.title}
              onChange={(title) => patch({ title })}
              isInvalid={showErrors && form.title.trim().length < 3}
            >
              <Label>{t('seller.itemTitle')}</Label>
              <Input placeholder="Canon EOS R6 Mark II" />
            </TextField>
            <TextField
              value={form.description}
              onChange={(description) => patch({ description })}
              isInvalid={showErrors && !form.description.trim()}
            >
              <Label>{t('seller.itemDesc')}</Label>
              <TextArea rows={4} />
            </TextField>
            <div className="space-y-1.5">
              <p className="text-sm font-medium">{t('seller.itemCategory')}</p>
              <div className="flex flex-wrap gap-2">
                {CATEGORIES.map((category) => (
                  <button
                    key={category}
                    type="button"
                    aria-pressed={form.category === category}
                    onClick={() => patch({ category })}
                    className={cn(
                      'rounded-full border px-3.5 py-1.5 text-sm font-medium transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus',
                      form.category === category
                        ? 'border-ink bg-accent text-accent-foreground shadow-[2px_2px_0_var(--ink-shadow)]'
                        : 'border-field-border text-muted hover:bg-surface-secondary',
                    )}
                  >
                    {t(`category.${category}`)}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="space-y-4 border-t border-border pt-6">
            {locked ? (
              <div className="flex items-start gap-3 rounded-2xl border border-border bg-surface-secondary p-4 text-sm text-muted">
                <LockSimpleIcon
                  weight="duotone"
                  className="mt-0.5 size-5 shrink-0 text-foreground"
                  aria-hidden="true"
                />
                <p>{t('seller.rulesLocked')}</p>
              </div>
            ) : (
              <div className="grid gap-4 sm:grid-cols-2">
                <MoneyInput
                  id="edit-starting-price"
                  label={t('seller.startingPrice')}
                  value={form.startingPrice}
                  onChange={(startingPrice) => patch({ startingPrice })}
                />
                <label className="block space-y-1.5">
                  <span className="text-sm font-medium">{t('seller.duration')}</span>
                  <input
                    type="number"
                    min={1}
                    value={form.durationMin ?? 1}
                    onChange={(e) => patch({ durationMin: Number(e.target.value) })}
                    className="h-11 w-full rounded-xl border border-border bg-field px-3 font-semibold outline-none focus:border-foreground dark:border-field-border dark:focus:border-focus"
                  />
                </label>
                {auction.type === 'english' && (
                  <>
                    <MoneyInput
                      id="edit-reserve-price"
                      label={t('seller.reservePrice')}
                      value={form.reservePrice ?? 0}
                      onChange={(reservePrice) => patch({ reservePrice })}
                    />
                    <MoneyInput
                      id="edit-buy-now-price"
                      label={t('seller.buyNowPrice')}
                      value={form.buyNowPrice ?? 0}
                      onChange={(buyNowPrice) => patch({ buyNowPrice })}
                    />
                  </>
                )}
                {auction.type === 'dutch' && (
                  <>
                    <div className="space-y-1">
                      <MoneyInput
                        id="edit-floor-price"
                        label={t('seller.floorPrice')}
                        value={form.floorPrice ?? 0}
                        onChange={(floorPrice) => patch({ floorPrice })}
                      />
                      {showErrors && (form.floorPrice ?? 0) >= form.startingPrice && (
                        <p className="text-xs font-medium text-danger">
                          {t('seller.floorTooHigh')}
                        </p>
                      )}
                    </div>
                    <MoneyInput
                      id="edit-decrement"
                      label={t('seller.decrement')}
                      value={form.decrement ?? 0}
                      onChange={(decrement) => patch({ decrement })}
                    />
                    <label className="block space-y-1.5">
                      <span className="text-sm font-medium">{t('seller.interval')}</span>
                      <input
                        type="number"
                        min={5}
                        value={form.intervalSec ?? 15}
                        onChange={(e) => patch({ intervalSec: Number(e.target.value) })}
                        className="h-11 w-full rounded-xl border border-border bg-field px-3 font-semibold outline-none focus:border-foreground dark:border-field-border dark:focus:border-focus"
                      />
                    </label>
                  </>
                )}
              </div>
            )}
          </div>
        </Card.Content>

        <Card.Footer className="justify-between pt-6">
          <Button variant="outline" onPress={() => void navigate({ to: '/sell' })}>
            {t('common.cancel')}
          </Button>
          <Button isPending={update.isPending} onPress={save}>
            <FloppyDiskIcon weight="bold" /> {t('seller.saveChanges')}
          </Button>
        </Card.Footer>
      </Card>

      <DeleteAuctionModal
        target={deleteTarget}
        onClose={() => setDeleteTarget(null)}
        onDeleted={() => void navigate({ to: '/sell' })}
      />
    </div>
  )
}

function EditAuctionPage() {
  const { t } = useTranslation()
  const { auctionId } = Route.useParams()
  const user = useSession((s) => s.user)
  const { data: detail, isPending, isError } = useAuction(auctionId)

  if (user?.role !== 'seller') return <EmptyState message={t('seller.onlySeller')} />
  if (isPending) return <Skeleton className="mx-auto h-96 max-w-3xl rounded-3xl" />
  if (isError || !detail) return <NotFoundPage />
  if (detail.auction.sellerId !== user.id) return <EmptyState message={t('seller.notOwner')} />

  return <EditForm key={detail.auction.id} detail={detail} />
}
