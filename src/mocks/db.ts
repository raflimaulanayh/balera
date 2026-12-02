import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { auctionStatus, winnerOf } from '../lib/auction-rules'
import { BOTS, createSeed, HISTORY_IDS, type DemoDb } from './seed'

interface DbStore extends DemoDb {
  reset: () => void
}

/** Closing the tab for longer than this pauses the demo clock instead of letting it run. */
const IDLE_MS = 2 * 60_000

/**
 * Moves every timestamp forward by `delta`, so the demo resumes exactly where it was
 * left instead of every auction having expired while nobody had the app open.
 */
function shiftTime(db: DemoDb, delta: number): DemoDb {
  const at = (t: number | undefined) => (t === undefined ? t : t + delta)
  return {
    ...db,
    clock: db.clock + delta,
    auctions: db.auctions.map((a) => ({
      ...a,
      startsAt: a.startsAt + delta,
      endsAt: a.endsAt + delta,
      createdAt: a.createdAt + delta,
      soldAt: at(a.soldAt),
    })),
    bids: db.bids.map((b) => ({ ...b, at: b.at + delta })),
  }
}

/** Finished demo auctions stay visible as results for this long before being relisted. */
const RELIST_AFTER_MS = 10 * 60_000
/** Seeded past sales are re-dated once they look older than this. */
const HISTORY_MAX_AGE_MS = 24 * 60 * 60_000
const BOT_IDS = new Set(BOTS.map((b) => b.id))

/**
 * Keeps the demo looking like a running auction house: seeded auctions that finished a
 * while ago come back as fresh listings (with their seeded bids), so the site never ends
 * up with every auction over. A win by a real user and auctions they created are kept.
 */
function keepAlive(db: DemoDb, now: number): DemoDb | null {
  const fresh = createSeed(now)
  const template = new Map(fresh.auctions.map((a) => [a.id, a]))
  const relist = new Set<string>()

  for (const a of db.auctions) {
    if (!template.has(a.id)) continue
    if (HISTORY_IDS.has(a.id)) {
      if (now - a.endsAt > HISTORY_MAX_AGE_MS) relist.add(a.id)
      continue
    }
    if (auctionStatus(a, now) !== 'ended') continue
    if (now - (a.soldAt ?? a.endsAt) < RELIST_AFTER_MS) continue
    const winner = winnerOf(
      a,
      db.bids.filter((b) => b.auctionId === a.id),
      now,
    )
    if (winner && !BOT_IDS.has(winner)) continue
    relist.add(a.id)
  }
  if (relist.size === 0) return null

  return {
    ...db,
    auctions: db.auctions.map((a) => (relist.has(a.id) ? template.get(a.id)! : a)),
    bids: [
      ...db.bids.filter((b) => !relist.has(b.auctionId)),
      ...fresh.bids.filter((b) => relist.has(b.auctionId)),
    ],
    proxies: [
      ...db.proxies.filter((p) => !relist.has(p.auctionId)),
      ...fresh.proxies.filter((p) => relist.has(p.auctionId)),
    ],
  }
}

/** In-browser "database" that stands in for the Laravel API during the prototype. */
export const useDb = create<DbStore>()(
  persist(
    (set) => ({
      ...createSeed(),
      reset: () => set(createSeed()),
    }),
    {
      name: 'lelangin-db-v2',
      // v0 data has no clock and its auctions have long expired: start fresh.
      version: 1,
      migrate: () => createSeed() as unknown as DbStore,
      merge: (persisted, current) => {
        const saved = persisted as DemoDb | undefined
        if (!saved?.clock) return current
        const now = Date.now()
        const idle = now - saved.clock
        const resumed = idle > IDLE_MS ? shiftTime(saved, idle) : saved
        return { ...current, ...(keepAlive(resumed, now) ?? resumed) }
      },
    },
  ),
)

// Heartbeat: remember when the app was last open.
const touch = () => useDb.setState({ clock: Date.now() })
// Persist right away: hydration fixes up timestamps in memory but does not write them back.
touch()
setInterval(() => {
  touch()
  const next = keepAlive(useDb.getState(), Date.now())
  if (next) useDb.setState(next)
}, 30_000)
document.addEventListener('visibilitychange', touch)
window.addEventListener('pagehide', touch)
