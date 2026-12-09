import { Button } from '@heroui/react'
import { SparkleIcon } from '@phosphor-icons/react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { chatReply, type AutoBidCheckRequest } from '../../lib/auction-chat'
import { formatRupiah } from '../../lib/money'

export function AutoBidCheck({ maximum, minimum }: { maximum: number; minimum: number }) {
  const { t, i18n } = useTranslation()
  const language = i18n.resolvedLanguage === 'id' ? 'id' : 'en'
  const difference = maximum - minimum
  const position = difference < 0 ? 'below' : difference === 0 ? 'equal' : 'above'
  const snapshot = `${language}/${minimum}/${maximum}`
  const [check, setCheck] = useState<{ snapshot: string; answer?: string }>()
  const [pending, setPending] = useState(false)

  async function explain() {
    setCheck({ snapshot })
    setPending(true)
    try {
      const body: AutoBidCheckRequest = { kind: 'auto-bid-check', language, position }
      const response = await fetch('/api/auction-chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
        signal: AbortSignal.timeout(25_000),
      })
      if (response.ok) {
        const { answer } = chatReply.parse(await response.json())
        setCheck({ snapshot, answer })
      }
    } catch {
      // The local calculation remains available if the explanation fails.
    } finally {
      setPending(false)
    }
  }

  return (
    <div className="space-y-2">
      <Button
        size="sm"
        variant="ghost"
        className="min-h-10 px-2 text-brand"
        isPending={pending}
        isDisabled={maximum <= 0}
        onPress={() => void explain()}
      >
        <SparkleIcon weight="bold" aria-hidden="true" />
        {t('english.proxyCheck')}
      </Button>
      {check?.snapshot === snapshot && (
        <div
          role="status"
          className="space-y-1 rounded-xl border border-border bg-surface p-3 text-sm leading-relaxed"
        >
          <p className="font-semibold">
            {t(`english.proxyCheckResult.${position}`, {
              amount: formatRupiah(Math.abs(difference)),
            })}
          </p>
          <p className="text-muted">
            {check.answer ?? t(pending ? 'chat.thinking' : 'english.proxyCheckUnavailable')}
          </p>
        </div>
      )}
    </div>
  )
}
