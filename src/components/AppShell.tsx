import { Button, cn, toast } from '@heroui/react'
import {
  GavelIcon,
  HouseIcon,
  ListBulletsIcon,
  MagnifyingGlassIcon,
  MoonIcon,
  SunIcon,
  TranslateIcon,
  UserCircleIcon,
} from '@phosphor-icons/react'
import { useQueryClient } from '@tanstack/react-query'
import { Link, useNavigate } from '@tanstack/react-router'
import { lazy, Suspense, useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { formatRupiah } from '../lib/money'
import { useRealtime } from '../lib/realtime'
import { useDb } from '../mocks/db'
import { useSession } from '../services/authService'
import { keys } from '../services/queries'
import { useTheme } from '../theme'
import type { User } from '../types'
import { BaleraLogo } from './BaleraLogo'
import { LinkButton } from './LinkButton'

const AccountMenu = lazy(() => import('./AccountMenu'))

const utilityButton =
  'min-h-11 text-paper data-[hovered=true]:bg-paper/10 data-[hovered=true]:text-paper focus-visible:outline-lime'

function LanguageSwitcher() {
  const { t, i18n } = useTranslation()
  const next = i18n.resolvedLanguage === 'en' ? 'id' : 'en'
  return (
    <Button
      variant="ghost"
      size="sm"
      aria-label={t('common.language')}
      className={utilityButton}
      onPress={() => void i18n.changeLanguage(next)}
    >
      <TranslateIcon weight="bold" />
      <span className="font-semibold uppercase">{i18n.resolvedLanguage}</span>
    </Button>
  )
}

function ThemeToggle() {
  const { t } = useTranslation()
  const { dark, toggle } = useTheme()
  return (
    <Button
      variant="ghost"
      size="sm"
      isIconOnly
      aria-label={t('common.darkMode')}
      aria-pressed={dark}
      className={cn(utilityButton, 'min-w-11')}
      onPress={toggle}
    >
      {dark ? <SunIcon weight="bold" /> : <MoonIcon weight="bold" />}
    </Button>
  )
}

function SearchBox() {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const [q, setQ] = useState('')
  return (
    <form
      className="relative w-full max-w-sm"
      role="search"
      onSubmit={(e) => {
        e.preventDefault()
        void navigate({ to: '/auctions', search: { q: q.trim() || undefined } })
      }}
    >
      <MagnifyingGlassIcon
        className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-paper/75"
        aria-hidden="true"
      />
      <input
        type="search"
        aria-label={t('common.search')}
        value={q}
        onChange={(e) => setQ(e.target.value)}
        placeholder={t('common.search')}
        className="h-10 w-full rounded-xl border border-paper/20 bg-paper/10 pl-9 pr-4 text-sm text-paper placeholder:text-paper/75 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-lime dark:border-field-border dark:bg-field"
      />
    </form>
  )
}

const desktopLink =
  'inline-flex min-h-10 items-center gap-2 whitespace-nowrap rounded-lg px-3 text-sm font-semibold text-paper/85 hover:bg-paper/10 hover:text-paper focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-lime [&.active]:bg-accent [&.active]:text-accent-foreground'

const mobileLink =
  'group flex h-full min-w-0 flex-col items-center justify-center gap-0.5 rounded-lg text-xs font-semibold text-muted hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-focus [&.active]:text-foreground'

const mobileIcon =
  'grid h-7 w-11 place-items-center rounded-full text-xl group-[.active]:bg-accent group-[.active]:text-accent-foreground group-aria-expanded:bg-accent group-aria-expanded:text-accent-foreground'

function MobileNavigation({ user }: { user: User | null }) {
  const { t } = useTranslation()

  return (
    <nav
      aria-label={t('common.navigation')}
      className="fixed inset-x-0 bottom-0 z-30 border-t border-border bg-surface pb-[env(safe-area-inset-bottom)] pl-[env(safe-area-inset-left)] pr-[env(safe-area-inset-right)] lg:hidden"
    >
      <div className="mx-auto grid h-16 max-w-md grid-cols-4 gap-1 px-2 py-1">
        <Link to="/" activeOptions={{ exact: true }} className={mobileLink}>
          <span className={mobileIcon}>
            <HouseIcon weight="bold" aria-hidden="true" />
          </span>
          {t('common.home')}
        </Link>
        <Link to="/auctions" className={mobileLink}>
          <span className={mobileIcon}>
            <GavelIcon weight="bold" aria-hidden="true" />
          </span>
          {t('common.auctions')}
        </Link>
        <Link to="/me/bids" className={mobileLink}>
          <span className={mobileIcon}>
            <ListBulletsIcon weight="bold" aria-hidden="true" />
          </span>
          {t('common.bidsNav')}
        </Link>
        {user ? (
          <Suspense fallback={null}>
            <AccountMenu user={user} mobile mobileClass={mobileLink} mobileIconClass={mobileIcon} />
          </Suspense>
        ) : (
          <Link to="/login" className={mobileLink}>
            <span className={mobileIcon}>
              <UserCircleIcon weight="bold" aria-hidden="true" />
            </span>
            {t('common.account')}
          </Link>
        )}
      </div>
    </nav>
  )
}

/** Keeps every query fresh when the "server" (demo db) changes and surfaces outbid alerts. */
function LiveSync() {
  const qc = useQueryClient()
  const { t } = useTranslation()
  const userId = useSession((s) => s.user?.id)
  useEffect(
    () =>
      useDb.subscribe((state, prev) => {
        // Ignore the demo-clock heartbeat; refetch only when auction data changed.
        if (
          state.auctions !== prev.auctions ||
          state.bids !== prev.bids ||
          state.proxies !== prev.proxies ||
          state.watchlist !== prev.watchlist
        ) {
          void qc.invalidateQueries({ queryKey: keys.all })
        }
      }),
    [qc],
  )
  useRealtime((e) => {
    if (e.type === 'Outbid' && e.userId === userId) {
      toast.warning(t('english.outbidToast', { title: e.title, amount: formatRupiah(e.amount) }))
    }
  })
  return null
}

export function AppShell({ children }: { children: React.ReactNode }) {
  const { t } = useTranslation()
  const user = useSession((s) => s.user)

  return (
    <div className="flex min-h-dvh flex-col pt-[env(safe-area-inset-top)] pb-[calc(4rem+env(safe-area-inset-bottom))] pl-[env(safe-area-inset-left)] pr-[env(safe-area-inset-right)] lg:pb-0">
      <LiveSync />
      <header className="sticky top-[env(safe-area-inset-top)] z-30 border-b border-paper/15 bg-forest text-paper dark:border-border dark:bg-surface">
        <div className="mx-auto flex h-14 max-w-7xl items-center justify-between gap-4 px-4 lg:h-[4.5rem] lg:gap-8 xl:gap-12">
          <Link
            to="/"
            aria-label={t('common.appName')}
            className="inline-flex min-h-11 shrink-0 items-center rounded-sm focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-lime"
          >
            <BaleraLogo className="h-6 w-auto sm:h-7" />
          </Link>
          <div className="hidden min-w-0 flex-1 items-center gap-5 border-l border-paper/20 pl-6 lg:flex xl:gap-8 xl:pl-8">
            <nav aria-label={t('common.navigation')} className="flex shrink-0 items-center gap-1">
              <Link to="/" activeOptions={{ exact: true }} className={desktopLink}>
                {t('common.home')}
              </Link>
              <Link to="/auctions" className={desktopLink}>
                <GavelIcon size={18} weight="bold" aria-hidden="true" />
                {t('common.auctions')}
              </Link>
              {user && (
                <Link to="/me/bids" className={desktopLink}>
                  {t('common.bidsNav')}
                </Link>
              )}
            </nav>
            <SearchBox />
          </div>
          <div className="flex shrink-0 items-center gap-1">
            <LanguageSwitcher />
            <ThemeToggle />
            <div className="ml-2 hidden border-l border-paper/20 pl-3 lg:block">
              {user ? (
                <Suspense fallback={null}>
                  <AccountMenu user={user} />
                </Suspense>
              ) : (
                <LinkButton
                  to="/login"
                  className="bg-accent text-accent-foreground hover:bg-paper focus-visible:outline-lime dark:hover:bg-accent-soft-foreground"
                >
                  {t('common.login')}
                </LinkButton>
              )}
            </div>
          </div>
        </div>
      </header>
      <main className="mx-auto w-full max-w-7xl flex-1 px-5 py-8 sm:px-4">{children}</main>
      <footer className="grid-forest mt-16 text-paper">
        <div className="mx-auto flex max-w-7xl flex-col gap-6 px-4 py-12 sm:flex-row sm:items-end sm:justify-between">
          <div className="space-y-2">
            <BaleraLogo className="h-10 w-auto text-paper" />
            <p className="text-xs font-bold uppercase tracking-wider text-lime">
              {t('common.descriptor')}
            </p>
            <p className="font-display text-2xl font-extrabold">{t('common.tagline')}</p>
          </div>
          <div className="space-y-1 text-xs text-paper/60 sm:text-right">
            <p className="font-script text-xl font-semibold text-lime-soft">{t('common.origin')}</p>
            <p>© 2026 {t('common.appName')}</p>
          </div>
        </div>
      </footer>
      <MobileNavigation user={user} />
    </div>
  )
}
