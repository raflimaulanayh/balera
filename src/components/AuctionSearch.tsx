import { cn } from '@heroui/react'
import { ArrowUpRightIcon, MagnifyingGlassIcon } from '@phosphor-icons/react'
import { useNavigate } from '@tanstack/react-router'
import { useId, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useAuctions } from '../services/queries'

export function AuctionSearch({
  value,
  onChange,
  inHeader = false,
}: {
  value: string
  onChange: (value: string) => void
  inHeader?: boolean
}) {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const listId = useId()
  const [showSuggestions, setShowSuggestions] = useState(false)
  const [activeIndex, setActiveIndex] = useState(-1)
  const { data } = useAuctions({})
  const query = value.trim()
  const matches =
    showSuggestions && query
      ? (data ?? [])
          .filter((auction) => auction.title.toLowerCase().includes(query.toLowerCase()))
          .slice(0, 5)
      : []
  const expanded = matches.length > 0
  const active = matches[activeIndex]

  function close() {
    setShowSuggestions(false)
    setActiveIndex(-1)
  }

  function select(auctionId: string) {
    close()
    void navigate({ to: '/auctions/$auctionId', params: { auctionId } })
  }

  return (
    <form
      className={cn('relative w-full', inHeader ? 'max-w-sm' : 'sm:w-72')}
      role="search"
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) close()
      }}
      onSubmit={(event) => {
        event.preventDefault()
        if (active) {
          select(active.id)
          return
        }
        close()
        if (inHeader) void navigate({ to: '/auctions', search: { q: query || undefined } })
      }}
    >
      <MagnifyingGlassIcon
        className={cn(
          'pointer-events-none absolute left-3 top-1/2 -translate-y-1/2',
          inHeader ? 'text-paper/75' : 'text-muted',
        )}
        aria-hidden="true"
      />
      <input
        type="search"
        role="combobox"
        autoComplete="off"
        aria-label={t('common.search')}
        aria-autocomplete="list"
        aria-expanded={expanded}
        aria-controls={expanded ? listId : undefined}
        aria-activedescendant={active ? `${listId}-${activeIndex}` : undefined}
        value={value}
        onFocus={() => setShowSuggestions(true)}
        onChange={(event) => {
          setActiveIndex(-1)
          setShowSuggestions(true)
          onChange(event.target.value)
        }}
        onKeyDown={(event) => {
          if (event.key === 'Escape' && showSuggestions) {
            event.preventDefault()
            close()
          }
          if (event.key !== 'ArrowDown' && event.key !== 'ArrowUp') return
          if (!query) return
          event.preventDefault()
          setShowSuggestions(true)
          const direction = event.key === 'ArrowDown' ? 1 : -1
          if (!expanded) {
            setActiveIndex(direction === 1 ? 0 : -1)
          } else {
            const next =
              !active && direction === -1
                ? matches.length - 1
                : (activeIndex + direction + matches.length) % matches.length
            setActiveIndex(next)
            document.getElementById(`${listId}-${next}`)?.scrollIntoView({ block: 'nearest' })
          }
        }}
        placeholder={t('common.search')}
        className={cn(
          'h-10 w-full rounded-xl border pl-9 pr-4 text-base outline-none sm:text-sm',
          inHeader
            ? 'border-paper/20 bg-paper/10 text-paper placeholder:text-paper/75 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-lime dark:border-field-border dark:bg-field'
            : 'border-field-border bg-surface focus:border-focus dark:bg-field',
        )}
      />
      {expanded && (
        <ul
          id={listId}
          role="listbox"
          aria-label={t('common.searchSuggestions')}
          className="absolute inset-x-0 top-full z-40 mt-2 max-h-[min(17rem,45dvh)] space-y-0.5 overflow-y-auto overscroll-contain rounded-xl border border-border bg-surface p-1.5 text-foreground shadow-lg"
        >
          {matches.map((auction, index) => (
            <li
              key={auction.id}
              id={`${listId}-${index}`}
              role="option"
              aria-selected={index === activeIndex}
              onMouseDown={(event) => event.preventDefault()}
              onClick={() => select(auction.id)}
              className="flex min-h-11 cursor-pointer items-center gap-2.5 rounded-lg px-2.5 py-2 text-sm hover:bg-surface-secondary aria-selected:bg-accent-soft aria-selected:text-accent-soft-foreground"
            >
              <MagnifyingGlassIcon size={16} className="shrink-0 text-muted" aria-hidden="true" />
              <span className="min-w-0 flex-1 font-medium">{auction.title}</span>
              <ArrowUpRightIcon size={14} className="shrink-0 text-muted" aria-hidden="true" />
            </li>
          ))}
        </ul>
      )}
    </form>
  )
}
