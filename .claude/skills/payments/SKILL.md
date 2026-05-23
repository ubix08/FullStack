# Payments Skill — Stripe Integration
> Auto-invoked for tasks touching billing, subscriptions, or payments.

## Architecture

```
User ──checkout──► Stripe Checkout ──webhook──► /api/webhooks/stripe
                                                        │
                                                   Update DB (subscription, payment)
```

## Stripe Client

```typescript
// src/lib/payments/stripe.ts
import Stripe from 'stripe'

export const stripe = new Stripe(process.env.STRIPE_SECRET_KEY!, {
  apiVersion: '2024-04-10',
  typescript: true,
})

// Price IDs (store in environment, not hardcoded)
export const PRICE_IDS = {
  STARTER_MONTHLY: process.env.STRIPE_PRICE_STARTER_MONTHLY!,
  PRO_MONTHLY: process.env.STRIPE_PRICE_PRO_MONTHLY!,
  PRO_ANNUAL: process.env.STRIPE_PRICE_PRO_ANNUAL!,
} as const
```

## Checkout Session

```typescript
// src/app/api/billing/checkout/route.ts
import { stripe, PRICE_IDS } from '@/lib/payments/stripe'
import { authenticate } from '@/lib/auth/middleware'

export async function POST(req: Request) {
  const user = await authenticate(req)
  const { priceId } = await req.json()

  const session = await stripe.checkout.sessions.create({
    mode: 'subscription',
    payment_method_types: ['card'],
    customer_email: user.email,
    line_items: [{ price: priceId, quantity: 1 }],
    success_url: `${process.env.NEXT_PUBLIC_APP_URL}/dashboard?checkout=success`,
    cancel_url: `${process.env.NEXT_PUBLIC_APP_URL}/pricing`,
    metadata: { userId: user.id },
    subscription_data: { metadata: { userId: user.id } },
  })

  return Response.json({ url: session.url })
}
```

## Webhook Handler (ALWAYS verify signature)

```typescript
// src/app/api/webhooks/stripe/route.ts
import { stripe } from '@/lib/payments/stripe'
import { db } from '@/lib/db'
import { logger } from '@/lib/logger'

export async function POST(req: Request) {
  const body = await req.text()
  const sig = req.headers.get('stripe-signature')!

  let event: Stripe.Event
  try {
    event = stripe.webhooks.constructEvent(body, sig, process.env.STRIPE_WEBHOOK_SECRET!)
  } catch (err) {
    logger.warn('Invalid Stripe webhook signature')
    return Response.json({ error: 'Invalid signature' }, { status: 400 })
  }

  switch (event.type) {
    case 'checkout.session.completed': {
      const session = event.data.object as Stripe.CheckoutSession
      await handleCheckoutComplete(session)
      break
    }
    case 'customer.subscription.updated': {
      const sub = event.data.object as Stripe.Subscription
      await handleSubscriptionUpdate(sub)
      break
    }
    case 'customer.subscription.deleted': {
      const sub = event.data.object as Stripe.Subscription
      await handleSubscriptionDeleted(sub)
      break
    }
    case 'invoice.payment_failed': {
      const invoice = event.data.object as Stripe.Invoice
      await handlePaymentFailed(invoice)
      break
    }
    default:
      logger.info('Unhandled Stripe event', { type: event.type })
  }

  return Response.json({ received: true })
}

async function handleCheckoutComplete(session: Stripe.CheckoutSession) {
  const userId = session.metadata?.userId
  if (!userId) return

  await db.subscription.upsert({
    where: { userId },
    update: { status: 'active', stripeCustomerId: session.customer as string, stripeSubscriptionId: session.subscription as string },
    create: { userId, status: 'active', stripeCustomerId: session.customer as string, stripeSubscriptionId: session.subscription as string, plan: 'pro' },
  })
  logger.info('Subscription activated', { userId })
}
```

## Customer Portal

```typescript
// src/app/api/billing/portal/route.ts
export async function POST(req: Request) {
  const user = await authenticate(req)
  const subscription = await db.subscription.findUniqueOrThrow({ where: { userId: user.id } })

  const session = await stripe.billingPortal.sessions.create({
    customer: subscription.stripeCustomerId,
    return_url: `${process.env.NEXT_PUBLIC_APP_URL}/dashboard/settings/billing`,
  })

  return Response.json({ url: session.url })
}
```

## Prisma Schema (add to schema.prisma)

```prisma
model Subscription {
  id                   String             @id @default(cuid())
  userId               String             @unique
  plan                 String             @default("free")
  status               SubscriptionStatus @default(INACTIVE)
  stripeCustomerId     String?            @unique
  stripeSubscriptionId String?            @unique
  currentPeriodEnd     DateTime?
  cancelAtPeriodEnd    Boolean            @default(false)
  createdAt            DateTime           @default(now())
  updatedAt            DateTime           @updatedAt

  user User @relation(fields: [userId], references: [id], onDelete: Cascade)

  @@map("subscriptions")
}

enum SubscriptionStatus {
  ACTIVE
  INACTIVE
  PAST_DUE
  CANCELED
  TRIALING
}
```

## Security Checklist

- [ ] Webhook signature ALWAYS verified with `stripe.webhooks.constructEvent`
- [ ] `STRIPE_SECRET_KEY` never in client bundle (`NEXT_PUBLIC_*`)
- [ ] Price IDs from environment variables, not hardcoded
- [ ] Idempotency keys on all Stripe API calls that create resources
- [ ] Test with Stripe CLI: `stripe listen --forward-to localhost:3000/api/webhooks/stripe`
