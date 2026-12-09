import { z } from 'zod'
import { CATEGORIES } from '../types.ts'

export const CHAT_LIMIT = 600
export const CHAT_HISTORY = 8
export const CHAT_LISTINGS = 40

const listingId = z.string().min(1).max(100)
export const chatReply = z.object({
  answer: z.string().trim().min(1).max(1600),
  auctionIds: z.array(listingId).max(5),
})

export const chatRequest = z.object({
  language: z.enum(['id', 'en']),
  history: z
    .array(
      z.object({
        role: z.enum(['user', 'assistant']),
        text: z.string().trim().min(1).max(1600),
        auctionIds: z.array(listingId).max(5).optional(),
      }),
    )
    .max(CHAT_HISTORY),
  question: z.string().trim().min(1).max(CHAT_LIMIT),
  auctions: z
    .array(
      z.object({
        id: listingId,
        title: z.string().max(160),
        description: z.string().max(240),
        type: z.enum(['english', 'dutch', 'sealed']),
        category: z.enum(CATEGORIES),
        entryPrice: z.number().int().nonnegative(),
        buyNowPrice: z.number().int().nonnegative().optional(),
        endsAt: z.number().int().positive(),
      }),
    )
    .max(CHAT_LISTINGS),
})

const autoBidCheckRequest = z.object({
  kind: z.literal('auto-bid-check'),
  language: z.enum(['id', 'en']),
  position: z.enum(['below', 'equal', 'above']),
})

export const assistantRequest = z.union([autoBidCheckRequest, chatRequest])

export type ChatRequest = z.infer<typeof chatRequest>
export type ChatReply = z.infer<typeof chatReply>
export type AutoBidCheckRequest = z.infer<typeof autoBidCheckRequest>
