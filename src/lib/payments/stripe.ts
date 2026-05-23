import Stripe from 'stripe'

if (!process.env.STRIPE_SECRET_KEY) {
  throw new Error('STRIPE_SECRET_KEY environment variable is not set')
}

export const stripe = new Stripe(process.env.STRIPE_SECRET_KEY, {
  apiVersion: '2024-04-10',
  typescript: true,
  telemetry: false,
})

export const PRICE_IDS = {
  STARTER_MONTHLY: process.env.STRIPE_PRICE_STARTER_MONTHLY!,
  PRO_MONTHLY:     process.env.STRIPE_PRICE_PRO_MONTHLY!,
  PRO_ANNUAL:      process.env.STRIPE_PRICE_PRO_ANNUAL!,
} as const

/** Format amount from Stripe cents to human-readable */
export function formatAmount(amount: number, currency = 'usd'): string {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: currency.toUpperCase(),
  }).format(amount / 100)
}

/** Check if a Stripe subscription is active or trialing */
export function isSubscriptionActive(status: string): boolean {
  return ['active', 'trialing'].includes(status)
}
