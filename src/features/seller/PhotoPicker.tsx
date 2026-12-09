import { CameraPlusIcon, StarIcon, XIcon } from '@phosphor-icons/react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'

export const MAX_PHOTOS = 5

/**
 * Downscales a photo in the browser so the demo db (localStorage) stays small.
 * With the real API this becomes a multipart upload to Laravel storage instead.
 */
function toDataUrl(file: File, maxSize = 1000): Promise<string> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file)
    const img = new Image()
    img.onload = () => {
      try {
        const scale = Math.min(1, maxSize / Math.max(img.naturalWidth, img.naturalHeight))
        const canvas = document.createElement('canvas')
        canvas.width = Math.max(1, Math.round(img.naturalWidth * scale))
        canvas.height = Math.max(1, Math.round(img.naturalHeight * scale))
        const context = canvas.getContext('2d')
        if (!context) throw new Error('unavailable canvas')
        context.drawImage(img, 0, 0, canvas.width, canvas.height)
        resolve(canvas.toDataURL('image/jpeg', 0.75))
      } catch (error) {
        reject(error)
      } finally {
        URL.revokeObjectURL(url)
      }
    }
    img.onerror = () => {
      URL.revokeObjectURL(url)
      reject(new Error('unreadable image'))
    }
    img.src = url
  })
}

export function PhotoPicker({
  value,
  onChange,
}: {
  value: string[]
  onChange: (photos: string[]) => void
}) {
  const { t } = useTranslation()
  const [busy, setBusy] = useState(false)
  const [failed, setFailed] = useState(false)

  const add = async (files: FileList | null) => {
    if (busy || !files?.length) return
    setBusy(true)
    const room = MAX_PHOTOS - value.length
    const picked = [...files].slice(0, room)
    const urls = await Promise.all(
      picked.map((file) =>
        file.type.startsWith('image/') ? toDataUrl(file).catch(() => null) : null,
      ),
    )
    const added = urls.filter((url): url is string => url !== null)
    if (added.length) onChange([...value, ...added])
    setFailed(added.length !== picked.length)
    setBusy(false)
  }

  return (
    <div className="space-y-2">
      <div className="flex items-baseline justify-between">
        <p className="text-sm font-medium">{t('seller.photos')}</p>
        <p className="text-xs text-muted">
          {value.length}/{MAX_PHOTOS} · {t('seller.photosHint')}
        </p>
      </div>
      <div className="grid grid-cols-3 gap-3 sm:grid-cols-5">
        {value.map((src, i) => (
          <div
            key={src.slice(-32) + i}
            className="group relative aspect-square overflow-hidden rounded-xl border-2 border-ink"
          >
            <img src={src} alt="" className="size-full object-cover" />
            {i === 0 && (
              <span className="absolute left-1.5 top-1.5 flex items-center gap-0.5 rounded-full border-2 border-ink bg-lime px-1.5 text-[10px] font-extrabold text-ink">
                <StarIcon weight="fill" /> {t('seller.cover')}
              </span>
            )}
            <button
              type="button"
              disabled={busy}
              aria-label={t('seller.removePhoto')}
              onClick={() => onChange(value.filter((_, j) => j !== i))}
              className="absolute right-1.5 top-1.5 grid size-6 place-items-center rounded-full border-2 border-ink bg-white text-ink opacity-0 transition group-hover:opacity-100 [@media(hover:none)]:opacity-100 dark:border-border dark:bg-overlay dark:text-foreground"
            >
              <XIcon weight="bold" className="size-3" />
            </button>
          </div>
        ))}
        {value.length < MAX_PHOTOS && (
          <label
            onDragOver={(e) => e.preventDefault()}
            onDrop={(e) => {
              e.preventDefault()
              void add(e.dataTransfer.files)
            }}
            className="grid-paper relative flex aspect-square flex-col items-center justify-center gap-1 rounded-xl border-2 border-dashed border-field-border text-xs font-bold text-muted transition hover:border-foreground hover:text-foreground focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-focus has-[:disabled]:opacity-50"
          >
            <input
              type="file"
              accept="image/*"
              multiple
              disabled={busy}
              aria-label={t('seller.addPhoto')}
              className="absolute inset-0 z-10 size-full cursor-pointer opacity-0 disabled:cursor-wait"
              onChange={(e) => {
                void add(e.currentTarget.files)
                e.currentTarget.value = ''
              }}
            />
            <CameraPlusIcon weight="duotone" className="size-7" aria-hidden="true" />
            {busy ? t('common.loading') : t('seller.addPhoto')}
          </label>
        )}
      </div>
      {failed && (
        <p className="text-sm text-danger" role="alert">
          {t('seller.photoError')}
        </p>
      )}
    </div>
  )
}
