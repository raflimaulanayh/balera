import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { auctionStatus, resolveSealed, winnerOf } from '../lib/auction-rules'
import { useDb } from '../mocks/db'
import { BOTS } from '../mocks/seed'

export type PaymentMethod = 'wallet' | 'va' | 'qris'

export interface PaymentReceipt {
  auctionId: string
  userId: string
  amount: number
  method: PaymentMethod
  shippingAddress: string
  paidAt: number
  ref: string
}

export interface WalletTx {
  id: string
  userId: string
  type: 'topup' | 'payment'
  amount: number
  label: string
  at: number
}

interface WalletStore {
  balances: Record<string, number>
  payments: Record<string, PaymentReceipt>
  transactions: WalletTx[]
  topUp: (userId: string, amount: number, source?: string) => void
  payAuction: (input: Omit<PaymentReceipt, 'paidAt' | 'ref'>, title: string) => PaymentReceipt
  reset: () => void
}

/** Starting demo balance so users can bid right away and also test top-ups on pricier lots. */
export const DEFAULT_DEMO_BALANCE = 50_000_000
const BOT_IDS = new Set(BOTS.map((b) => b.id))

const uid = () => Math.random().toString(36).slice(2, 10).toUpperCase()

export const useWallet = create<WalletStore>()(
  persist(
    (set, get) => ({
      balances: {},
      payments: {},
      transactions: [],
      topUp: (userId, amount, source) => {
        if (amount <= 0) return
        const current = get().balances[userId] ?? DEFAULT_DEMO_BALANCE
        const tx: WalletTx = {
          id: uid(),
          userId,
          type: 'topup',
          amount,
          label: source ? `Deposit via ${source}` : 'Top up saldo',
          at: Date.now(),
        }
        set((s) => ({
          balances: { ...s.balances, [userId]: current + amount },
          transactions: [tx, ...s.transactions].slice(0, 30),
        }))
      },
      payAuction: (input, title) => {
        const existing = get().payments[input.auctionId]
        if (existing) return existing
        const current = get().balances[input.userId] ?? DEFAULT_DEMO_BALANCE
        const receipt: PaymentReceipt = {
          ...input,
          paidAt: Date.now(),
          ref: `INV-${uid()}`,
        }
        const tx: WalletTx = {
          id: uid(),
          userId: input.userId,
          type: 'payment',
          amount: -input.amount,
          label: title,
          at: receipt.paidAt,
        }
        set((s) => ({
          balances:
            input.method === 'wallet'
              ? { ...s.balances, [input.userId]: Math.max(0, current - input.amount) }
              : s.balances,
          payments: { ...s.payments, [input.auctionId]: receipt },
          transactions: [tx, ...s.transactions].slice(0, 30),
        }))
        return receipt
      },
      reset: () => set({ balances: {}, payments: {}, transactions: [] }),
    }),
    { name: 'lelangin-wallet-v1' },
  ),
)

export function isBotUser(userId: string) {
  return BOT_IDS.has(userId)
}

/**
 * Computes how much of `userId`'s balance is currently held in escrow on a specific auction.
 * Leading English bids, submitted Sealed bids, and unpaid won auctions hold funds automatically;
 * getting outbid releases the hold immediately.
 */
export function getAuctionHold(userId: string, auctionId: string, now = Date.now()): number {
  const { auctions, bids } = useDb.getState()
  const { payments } = useWallet.getState()
  const auction = auctions.find((a) => a.id === auctionId)
  if (!auction || payments[auctionId]) return 0

  const ownBids = bids.filter((b) => b.auctionId === auctionId)
  const status = auctionStatus(auction, now)

  if (status === 'live') {
    if (auction.type === 'sealed') {
      return ownBids.find((b) => b.userId === userId)?.amount ?? 0
    }
    if (auction.type === 'english') {
      const leader = [...ownBids].sort((a, b) => b.at - a.at)[0]
      return leader?.userId === userId ? auction.currentPrice : 0
    }
    return 0
  }

  if (status === 'ended') {
    const winner = winnerOf(auction, ownBids, now)
    if (winner !== userId) return 0
    if (auction.type === 'sealed') {
      return resolveSealed(auction, ownBids).pricePaid ?? auction.currentPrice
    }
    return auction.currentPrice
  }

  return 0
}

export interface WalletSummary {
  total: number
  held: number
  available: number
}

export function getWalletSummary(userId: string, now = Date.now()): WalletSummary {
  const { balances } = useWallet.getState()
  const { auctions } = useDb.getState()
  const total = balances[userId] ?? DEFAULT_DEMO_BALANCE
  let held = 0
  for (const a of auctions) {
    held += getAuctionHold(userId, a.id, now)
  }
  return { total, held, available: Math.max(0, total - held) }
}

/** Reactive hook for UI components showing wallet balance & escrow hold. */
export function useWalletSummary(userId?: string): WalletSummary {
  const total = useWallet((s) => (userId ? (s.balances[userId] ?? DEFAULT_DEMO_BALANCE) : 0))
  const payments = useWallet((s) => s.payments)
  const auctions = useDb((s) => s.auctions)
  const bids = useDb((s) => s.bids)

  if (!userId) return { total: 0, held: 0, available: 0 }

  // Recompute reactively whenever auctions, bids, or payments change.
  void payments
  void auctions
  void bids
  const summary = getWalletSummary(userId)
  return { ...summary, total }
}
