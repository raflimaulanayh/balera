import { Button } from '@heroui/react'
import {
  ArrowClockwiseIcon,
  GavelIcon,
  HouseIcon,
  MagnifyingGlassIcon,
  WarningIcon,
} from '@phosphor-icons/react'
import { useRouter, type ErrorComponentProps } from '@tanstack/react-router'
import { useTranslation } from 'react-i18next'
import { LinkButton } from './LinkButton'

function StatusLayout({
  code,
  title,
  body,
  icon,
  actions,
  children,
}: {
  code: string
  title: string
  body: string
  icon: React.ReactNode
  actions: React.ReactNode
  children?: React.ReactNode
}) {
  return (
    <section
      aria-labelledby={`status-title-${code}`}
      className="mx-auto grid min-h-[60dvh] w-full max-w-5xl items-center py-8 pr-[max(1rem,env(safe-area-inset-right))] pl-[max(1rem,env(safe-area-inset-left))] in-[main]:px-0 sm:py-12 sm:pr-[max(1.5rem,env(safe-area-inset-right))] sm:pl-[max(1.5rem,env(safe-area-inset-left))]"
    >
      <div className="grid gap-6 rounded-2xl border border-border bg-surface p-4 sm:p-7 md:grid-cols-[minmax(0,1fr)_minmax(0,0.65fr)] md:items-stretch md:gap-8 lg:p-9">
        <div className="min-w-0 self-center px-1 py-2 sm:px-0 sm:py-4">
          <h1
            id={`status-title-${code}`}
            className="text-balance font-display text-[clamp(1.875rem,4.5vw,3.25rem)] leading-[1.08] font-extrabold tracking-tight"
          >
            <span className="sr-only">{code}. </span>
            {title}
          </h1>
          <p className="mt-3 max-w-[43ch] text-sm leading-relaxed text-muted sm:text-base">
            {body}
          </p>
          <div className="mt-5 flex flex-wrap items-center gap-3 sm:mt-6">{actions}</div>
          {children}
        </div>
        <div
          aria-hidden="true"
          className="grid-forest flex min-h-32 items-center justify-center gap-3 rounded-xl border border-paper/10 px-4 py-5 text-lime md:gap-4 md:py-10"
        >
          <span className="grid size-10 shrink-0 place-items-center rounded-lg border border-lime/35 bg-lime/10 md:size-12">
            {icon}
          </span>
          <span className="font-display text-[clamp(3.25rem,7vw,5.5rem)] leading-none font-extrabold tracking-tight tabular-nums">
            {code}
          </span>
        </div>
      </div>
    </section>
  )
}

export function NotFoundPage() {
  const { t } = useTranslation()
  return (
    <StatusLayout
      code="404"
      title={t('page.notFoundTitle')}
      body={t('page.notFoundBody')}
      icon={<MagnifyingGlassIcon weight="bold" className="size-5 md:size-6" />}
      actions={
        <>
          <LinkButton to="/auctions">
            <GavelIcon weight="bold" /> {t('page.browse')}
          </LinkButton>
          <LinkButton to="/" variant="secondary">
            <HouseIcon weight="bold" /> {t('page.home')}
          </LinkButton>
        </>
      }
    />
  )
}

export function ErrorPage({ error, reset }: ErrorComponentProps) {
  const { t } = useTranslation()
  const router = useRouter()
  return (
    <StatusLayout
      code="500"
      title={t('page.errorTitle')}
      body={t('page.errorBody')}
      icon={<WarningIcon weight="bold" className="size-5 md:size-6" />}
      actions={
        <>
          <Button
            onPress={() => {
              reset()
              void router.invalidate()
            }}
          >
            <ArrowClockwiseIcon weight="bold" /> {t('page.retry')}
          </Button>
          <LinkButton to="/" variant="secondary">
            <HouseIcon weight="bold" /> {t('page.home')}
          </LinkButton>
        </>
      }
    >
      {import.meta.env.DEV && error instanceof Error && (
        <details className="mt-5 max-w-lg text-xs text-muted">
          <summary className="w-fit cursor-pointer rounded p-1 font-semibold focus-visible:outline-2 focus-visible:outline-focus">
            {t('page.details')}
          </summary>
          <pre className="mt-2 rounded-lg bg-surface-secondary p-3 whitespace-pre-wrap wrap-anywhere">
            {error.message}
          </pre>
        </details>
      )}
    </StatusLayout>
  )
}
