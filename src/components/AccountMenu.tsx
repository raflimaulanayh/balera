import { Avatar, Dropdown, Header, Label, Separator } from '@heroui/react'
import { toast } from 'sonner'
import {
  ArrowCounterClockwiseIcon,
  CaretDownIcon,
  HeartIcon,
  SignOutIcon,
  StorefrontIcon,
  UserCircleIcon,
  WalletIcon,
} from '@phosphor-icons/react'
import { useNavigate } from '@tanstack/react-router'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { WalletModal } from '../features/wallet/WalletModal'
import { formatRupiah } from '../lib/money'
import { useDb } from '../mocks/db'
import { logout } from '../services/authService'
import { useWallet, useWalletSummary } from '../services/walletService'
import type { User } from '../types'

export default function AccountMenu({
  user,
  mobile = false,
  mobileClass,
  mobileIconClass,
}: {
  user: User
  mobile?: boolean
  mobileClass?: string
  mobileIconClass?: string
}) {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const [walletOpen, setWalletOpen] = useState(false)
  const { available } = useWalletSummary(user.id)

  return (
    <>
      <Dropdown>
        {mobile ? (
          <Dropdown.Trigger className={mobileClass}>
            <span className={mobileIconClass}>
              <UserCircleIcon weight="bold" aria-hidden="true" />
            </span>
            {t('common.account')}
          </Dropdown.Trigger>
        ) : (
          <Dropdown.Trigger
            aria-label={t('common.account')}
            className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-paper/25 px-2.5 text-paper hover:bg-paper/10 focus-visible:outline-2 focus-visible:outline-lime"
          >
            <Avatar size="sm" color="accent">
              <Avatar.Fallback>{user.name.slice(0, 2).toUpperCase()}</Avatar.Fallback>
            </Avatar>
            <span className="max-w-28 truncate text-sm font-semibold">{user.name}</span>
            <CaretDownIcon weight="bold" aria-hidden="true" />
          </Dropdown.Trigger>
        )}
        <Dropdown.Popover placement={mobile ? 'top end' : 'bottom end'} className="min-w-52">
          <Dropdown.Menu aria-label={t('common.account')}>
            <Dropdown.Section>
              <Header>{user.name}</Header>
              <Dropdown.Item id="wallet" onAction={() => setWalletOpen(true)}>
                <WalletIcon aria-hidden="true" />
                <Label className="flex w-full items-center justify-between gap-3">
                  <span>{t('wallet.menu')}</span>
                  <span className="tabular text-xs font-bold text-brand">
                    {formatRupiah(available, true)}
                  </span>
                </Label>
              </Dropdown.Item>
              <Dropdown.Item id="watchlist" onAction={() => void navigate({ to: '/me/watchlist' })}>
                <HeartIcon aria-hidden="true" />
                <Label>{t('common.watchlist')}</Label>
              </Dropdown.Item>
              {user.role === 'seller' && (
                <Dropdown.Item id="sell" onAction={() => void navigate({ to: '/sell' })}>
                  <StorefrontIcon aria-hidden="true" />
                  <Label>{t('common.sellerDashboard')}</Label>
                </Dropdown.Item>
              )}
            </Dropdown.Section>
            <Separator />
            <Dropdown.Item
              id="reset-demo"
              onAction={() => {
                useDb.getState().reset()
                useWallet.getState().reset()
                toast.success(t('common.resetDone'))
              }}
            >
              <ArrowCounterClockwiseIcon aria-hidden="true" />
              <Label>{t('common.resetDemo')}</Label>
            </Dropdown.Item>
            <Dropdown.Item
              id="logout"
              onAction={() => {
                logout()
                void navigate({ to: '/' })
              }}
            >
              <SignOutIcon aria-hidden="true" />
              <Label>{t('common.logout')}</Label>
            </Dropdown.Item>
          </Dropdown.Menu>
        </Dropdown.Popover>
      </Dropdown>
      <WalletModal userId={user.id} isOpen={walletOpen} onOpenChange={setWalletOpen} />
    </>
  )
}
