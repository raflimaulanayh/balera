import { Button, Modal } from '@heroui/react'
import { toast } from 'sonner'
import { TrashIcon, WarningIcon } from '@phosphor-icons/react'
import { useTranslation } from 'react-i18next'
import { useDeleteAuction } from '../../services/queries'

export interface DeleteTarget {
  id: string
  title: string
  bidCount: number
}

export function DeleteAuctionModal({
  target,
  onClose,
  onDeleted,
}: {
  target: DeleteTarget | null
  onClose: () => void
  onDeleted?: () => void
}) {
  const { t } = useTranslation()
  const del = useDeleteAuction()

  const confirm = () => {
    if (!target) return
    del.mutate(target.id, {
      onSuccess: () => {
        toast.success(t('seller.deleted'))
        onClose()
        onDeleted?.()
      },
    })
  }

  return (
    <Modal>
      <Modal.Backdrop isOpen={Boolean(target)} onOpenChange={(open) => !open && onClose()}>
        <Modal.Container size="sm">
          <Modal.Dialog className="rounded-2xl border-2 border-ink bg-surface p-6 shadow-[var(--surface-shadow)] dark:border-border">
            <Modal.Header className="flex flex-row items-center gap-3 p-0 pb-3">
              <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-danger/15 text-danger">
                <WarningIcon weight="duotone" className="size-5" aria-hidden="true" />
              </span>
              <Modal.Heading className="text-lg font-extrabold">
                {t('seller.deleteTitle')}
              </Modal.Heading>
            </Modal.Header>
            <Modal.Body className="space-y-3 p-0 py-2 text-sm text-muted">
              <p>{t('seller.deleteConfirm', { title: target?.title ?? '' })}</p>
              {(target?.bidCount ?? 0) > 0 && (
                <p className="rounded-xl border border-danger/30 bg-danger/10 p-3 text-xs font-medium text-danger">
                  {t('seller.deleteHasBids', { count: target?.bidCount ?? 0 })}
                </p>
              )}
            </Modal.Body>
            <Modal.Footer className="flex justify-end gap-2 p-0 pt-4">
              <Button variant="outline" onPress={onClose} isDisabled={del.isPending}>
                {t('common.cancel')}
              </Button>
              <Button variant="danger" onPress={confirm} isPending={del.isPending}>
                <TrashIcon weight="bold" /> {t('seller.deleteAction')}
              </Button>
            </Modal.Footer>
          </Modal.Dialog>
        </Modal.Container>
      </Modal.Backdrop>
    </Modal>
  )
}
