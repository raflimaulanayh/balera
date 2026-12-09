import { Button, Card, cn } from '@heroui/react'
import {
  ArrowRightIcon,
  ArrowsInIcon,
  ArrowsOutIcon,
  PaperPlaneRightIcon,
  RobotIcon,
  XIcon,
} from '@phosphor-icons/react'
import { Link } from '@tanstack/react-router'
import { useReducedMotion } from 'motion/react'
import { useEffect, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { z } from 'zod'
import { auctionStatus, dutchPrice, minNextBid } from '../lib/auction-rules'
import {
  CHAT_HISTORY,
  CHAT_LIMIT,
  CHAT_LISTINGS,
  chatReply,
  type ChatReply,
  type ChatRequest,
} from '../lib/auction-chat'
import { formatRupiah } from '../lib/money'
import { useNow } from '../lib/time'
import { useAuctions } from '../services/queries'
import { Countdown, StatusChip, TypeChip } from './auction-bits'

type Turn = { question: string; reply: ChatReply }
const historyKey = 'balera:auction-chat:v1'
const savedTurnLimit = 20
const savedTurns = z.array(
  z.object({ question: z.string().min(1).max(CHAT_LIMIT), reply: chatReply }),
)

function readTurns(raw: string | null): Turn[] {
  try {
    const parsed = savedTurns.safeParse(JSON.parse(raw ?? '[]'))
    return parsed.success ? parsed.data.slice(-savedTurnLimit) : []
  } catch {
    return []
  }
}

function loadTurns(): Turn[] {
  try {
    return readTurns(localStorage.getItem(historyKey))
  } catch {
    return []
  }
}

function entryPrice(auction: ChatAuction, now: number) {
  if (auction.type === 'dutch') return dutchPrice(auction, now)
  if (auction.type === 'english') return minNextBid(auction, auction.bidCount)
  return auction.startingPrice
}

type ChatAuction = NonNullable<ReturnType<typeof useAuctions>['data']>[number]

export function AuctionChat() {
  const { t, i18n } = useTranslation()
  const [open, setOpen] = useState(false)
  const [expanded, setExpanded] = useState(false)
  const [draft, setDraft] = useState('')
  const [turns, setTurns] = useState(loadTurns)
  const [pending, setPending] = useState(false)
  const [incoming, setIncoming] = useState<Turn>()
  const [visibleLength, setVisibleLength] = useState(0)
  const [error, setError] = useState<'rate' | 'unavailable' | 'failed'>()
  const { data: auctions } = useAuctions({})
  const now = useNow()
  const reduceMotion = useReducedMotion()
  const transcript = useRef<HTMLDivElement>(null)
  const trigger = useRef<HTMLButtonElement>(null)
  const input = useRef<HTMLInputElement>(null)

  useEffect(() => {
    function sync(event: StorageEvent) {
      if (event.key === historyKey) setTurns(readTurns(event.newValue))
    }
    window.addEventListener('storage', sync)
    return () => window.removeEventListener('storage', sync)
  }, [])

  useEffect(() => {
    if (open) input.current?.focus({ preventScroll: true })
  }, [open])

  useEffect(() => {
    if (transcript.current) transcript.current.scrollTop = transcript.current.scrollHeight
  }, [turns, pending, open, visibleLength])

  useEffect(() => {
    if (!incoming) return
    const length = incoming.reply.answer.length
    const step = reduceMotion || !open ? length : Math.ceil(length / 90)
    let visible = 0
    const interval = window.setInterval(() => {
      visible += step
      if (visible < length) {
        setVisibleLength(visible)
        return
      }
      window.clearInterval(interval)
      try {
        const updated = [...readTurns(localStorage.getItem(historyKey)), incoming].slice(
          -savedTurnLimit,
        )
        localStorage.setItem(historyKey, JSON.stringify(updated))
        setTurns(updated)
      } catch {
        setTurns((previous) => [...previous, incoming].slice(-savedTurnLimit))
      }
      setIncoming(undefined)
      setVisibleLength(0)
      setDraft('')
      setPending(false)
    }, 24)
    return () => window.clearInterval(interval)
  }, [incoming, open, reduceMotion])

  async function send(text: string) {
    const question = text.trim()
    if (!question || pending || !auctions) return
    setDraft(question)
    setError(undefined)
    setPending(true)
    const history = turns
      .flatMap(({ question, reply }) => [
        { role: 'user' as const, text: question },
        { role: 'assistant' as const, text: reply.answer, auctionIds: reply.auctionIds },
      ])
      .slice(-CHAT_HISTORY)
    const payload: ChatRequest = {
      question,
      history,
      language: i18n.resolvedLanguage === 'id' ? 'id' : 'en',
      auctions: auctions
        .filter((auction) => auctionStatus(auction, now) === 'live')
        .slice(0, CHAT_LISTINGS)
        .map((auction) => ({
          id: auction.id,
          title: auction.title.slice(0, 160),
          description: auction.description.slice(0, 240),
          type: auction.type,
          category: auction.category,
          entryPrice: entryPrice(auction, now),
          buyNowPrice:
            auction.type === 'english' && (auction.buyNowPrice ?? 0) > auction.currentPrice
              ? auction.buyNowPrice
              : undefined,
          endsAt: auction.endsAt,
        })),
    }
    try {
      const response = await fetch('/api/auction-chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
        signal: AbortSignal.timeout(25_000),
      })
      if (!response.ok) {
        setError(
          response.status === 429 ? 'rate' : response.status === 503 ? 'unavailable' : 'failed',
        )
        setPending(false)
        return
      }
      const reply = chatReply.parse(await response.json())
      setIncoming({ question, reply })
    } catch {
      setError('failed')
      setPending(false)
    }
  }

  const examples = [t('chat.exampleSearch'), t('chat.exampleRules')]

  return (
    <div
      className={cn(
        'pointer-events-none fixed right-[max(1rem,env(safe-area-inset-right))] bottom-[calc(5rem+env(safe-area-inset-bottom))] z-40 flex max-h-[calc(100dvh-6rem-env(safe-area-inset-bottom)-env(safe-area-inset-top))] flex-col-reverse items-end gap-3 transition-[width] duration-300 ease-out motion-reduce:transition-none lg:right-6 lg:bottom-6 lg:max-h-[calc(100dvh-3rem)]',
        expanded
          ? 'w-[min(42rem,calc(100%-2rem-env(safe-area-inset-left)-env(safe-area-inset-right)))]'
          : 'w-[min(24rem,calc(100%-2rem-env(safe-area-inset-left)-env(safe-area-inset-right)))]',
      )}
    >
      <Button
        ref={trigger}
        className="pointer-events-auto min-h-12 shrink-0 rounded-full"
        isIconOnly={open}
        aria-expanded={open}
        aria-controls="auction-chat"
        aria-label={open ? t('chat.close') : undefined}
        onPress={() => setOpen(!open)}
      >
        {open ? (
          <XIcon size={20} weight="bold" aria-hidden="true" />
        ) : (
          <>
            <RobotIcon size={22} weight="bold" aria-hidden="true" />
            {t('chat.open')}
          </>
        )}
      </Button>
      <section
        id="auction-chat"
        aria-labelledby="auction-chat-title"
        className={cn(
          'pointer-events-auto min-h-0 w-full flex-col overflow-hidden rounded-2xl border border-border bg-surface shadow-lg transition-[height] duration-300 ease-out motion-reduce:transition-none',
          open ? 'flex' : 'hidden',
          expanded ? 'h-[min(46rem,82dvh)]' : 'h-[min(30rem,58dvh)]',
        )}
        onKeyDown={(event) => {
          if (event.key === 'Escape') {
            event.preventDefault()
            setOpen(false)
            requestAnimationFrame(() => trigger.current?.focus({ preventScroll: true }))
          }
        }}
      >
        <header className="flex shrink-0 items-center justify-between gap-2 border-b border-border py-1 pr-2 pl-4">
          <h2 id="auction-chat-title" className="text-sm font-extrabold">
            {t('chat.title')}
          </h2>
          <Button
            isIconOnly
            variant="ghost"
            className="size-11"
            aria-label={t(expanded ? 'chat.contract' : 'chat.expand')}
            onPress={() => setExpanded(!expanded)}
          >
            {expanded ? (
              <ArrowsInIcon size={18} weight="bold" aria-hidden="true" />
            ) : (
              <ArrowsOutIcon size={18} weight="bold" aria-hidden="true" />
            )}
          </Button>
        </header>
        <div
          ref={transcript}
          role="log"
          aria-label={t('chat.title')}
          className="min-h-0 flex-1 space-y-4 overflow-y-auto overscroll-contain px-3 py-4 sm:px-4"
        >
          {turns.length === 0 && (
            <div className="space-y-3">
              <p className="text-sm text-muted">{t('chat.intro')}</p>
              <div className="flex flex-wrap gap-2">
                {examples.map((example) => (
                  <button
                    key={example}
                    type="button"
                    disabled={pending || !auctions}
                    onClick={() => void send(example)}
                    className="rounded-lg border border-field-border px-3 py-2 text-left text-sm hover:bg-surface-secondary focus-visible:outline-2 focus-visible:outline-focus disabled:opacity-60"
                  >
                    {example}
                  </button>
                ))}
              </div>
            </div>
          )}
          {turns.map(({ question, reply }, index) => (
            <div key={index} className="space-y-2">
              <p className="ml-auto w-fit max-w-[90%] whitespace-pre-wrap break-words rounded-2xl bg-accent-soft px-3 py-2 text-sm text-accent-soft-foreground">
                {question}
              </p>
              <p className="max-w-2xl whitespace-pre-wrap break-words rounded-2xl bg-surface-secondary px-3 py-2 text-sm leading-relaxed">
                {reply.answer}
              </p>
              <div className={cn('grid gap-2', reply.auctionIds.length === 0 && 'hidden')}>
                {reply.auctionIds.map((id) => {
                  const auction = auctions?.find((item) => item.id === id)
                  if (!auction) return null
                  return (
                    <Card key={id} className="p-0">
                      <Link
                        to="/auctions/$auctionId"
                        params={{ auctionId: id }}
                        onClick={() => setOpen(false)}
                        className="block space-y-2 rounded-3xl p-3 hover:bg-surface-secondary focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-focus"
                      >
                        <div className="flex flex-wrap gap-1">
                          <TypeChip type={auction.type} />
                          <StatusChip auction={auction} />
                        </div>
                        <p className="break-words text-sm font-bold">{auction.title}</p>
                        <p className="flex flex-wrap items-center justify-between gap-2 text-xs text-muted">
                          <span>
                            {t(`chat.price.${auction.type}`)}{' '}
                            <strong className="text-foreground">
                              {formatRupiah(entryPrice(auction, now))}
                            </strong>
                          </span>
                          <Countdown auction={auction} />
                        </p>
                        <span className="inline-flex items-center gap-1 text-xs font-bold text-brand">
                          {t('chat.details')} <ArrowRightIcon aria-hidden="true" />
                        </span>
                      </Link>
                    </Card>
                  )
                })}
              </div>
            </div>
          ))}
          {pending && (
            <div className="space-y-2">
              <p className="ml-auto w-fit max-w-[90%] break-words rounded-2xl bg-accent-soft px-3 py-2 text-sm text-accent-soft-foreground">
                {draft}
              </p>
              {incoming && visibleLength > 0 ? (
                <p
                  aria-hidden="true"
                  className="whitespace-pre-wrap break-words rounded-2xl bg-surface-secondary px-3 py-2 text-sm leading-relaxed"
                >
                  {incoming.reply.answer.slice(0, visibleLength)}
                  <span className="ml-0.5 inline-block h-3 w-0.5 bg-brand align-baseline" />
                </p>
              ) : (
                <p role="status" className="text-sm text-muted">
                  {t('chat.thinking')}
                </p>
              )}
            </div>
          )}
        </div>
        <form
          className="shrink-0 space-y-2 border-t border-border p-3 sm:px-4"
          onSubmit={(event) => {
            event.preventDefault()
            void send(draft)
          }}
        >
          {error && (
            <p role="alert" className="text-sm text-danger">
              {t(`chat.error.${error}`)}
            </p>
          )}
          <div className="flex items-center gap-2">
            <input
              ref={input}
              value={draft}
              onChange={(event) => setDraft(event.target.value)}
              readOnly={pending}
              maxLength={CHAT_LIMIT}
              aria-label={t('chat.placeholder')}
              placeholder={t('chat.placeholder')}
              className="h-11 min-w-0 flex-1 rounded-xl border border-field-border bg-field px-3 text-base text-field-foreground outline-none placeholder:text-muted focus:border-focus sm:text-sm"
            />
            <Button
              type="submit"
              isIconOnly
              isDisabled={!draft.trim() || !auctions}
              isPending={pending}
              className="size-11 shrink-0"
              aria-label={t('chat.send')}
            >
              <PaperPlaneRightIcon weight="bold" aria-hidden="true" />
            </Button>
          </div>
        </form>
      </section>
    </div>
  )
}
