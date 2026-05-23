import { type NextRequest, NextResponse } from 'next/server'
import Stripe from 'stripe'
import { stripe } from '@/lib/payments/stripe'
import { db } from '@/lib/db'
import { logger } from '@/lib/logger'

// Disable body parsing — Stripe needs raw body for signature verification
export const config = { api: { bodyParser: false } }

export async function POST(req: NextRequest) {
  const body = await req.text() // MUST be raw text — not parsed JSON
  const sig  = req.headers.get('stripe-signature')

  if (!sig) {
    logger.warn('Stripe webhook: missing signature header')
    return NextResponse.json({ error: 'Missing signature' }, { status: 400 })
  }

  let event: Stripe.Event
  try {
    event = stripe.webhooks.constructEvent(
      body,
      sig,
      process.env.STRIPE_WEBHOOK_SECRET!
    )
  } catch (err) {
    logger.warn('Stripe webhook: invalid signature', { error: (err as Error).message })
    return NextResponse.json({ error: 'Invalid signature' }, { status: 400 })
  }

  logger.info('Stripe webhook received', { type: event.type, id: event.id })

  try {
    switch (event.type) {
      case 'checkout.session.completed':
        await handleCheckoutComplete(event.data.object as Stripe.CheckoutSession)
        break
      case 'customer.subscription.created':
      case 'customer.subscription.updated':
        await handleSubscriptionUpdate(event.data.object as Stripe.Subscription)
        break
      case 'customer.subscription.deleted':
        await handleSubscriptionDeleted(event.data.object as Stripe.Subscription)
        break
      case 'invoice.paid':
        await handleInvoicePaid(event.data.object as Stripe.Invoice)
        break
      case 'invoice.payment_failed':
        await handlePaymentFailed(event.data.object as Stripe.Invoice)
        break
      default:
        logger.info('Stripe webhook: unhandled event type', { type: event.type })
    }
  } catch (err) {
    logger.error('Stripe webhook handler error', { type: event.type, error: err })
    // Return 200 anyway — Stripe will retry on non-2xx, which may cause loops
    return NextResponse.json({ received: true, error: 'Handler error (logged)' })
  }

  return NextResponse.json({ received: true })
}

async function handleCheckoutComplete(session: Stripe.CheckoutSession) {
  const userId = session.metadata?.userId
  if (!userId || !session.subscription) return

  await db.subscription.upsert({
    where: { userId },
    update: {
      status: 'ACTIVE',
      stripeCustomerId:     session.customer as string,
      stripeSubscriptionId: session.subscription as string,
    },
    create: {
      userId,
      plan: 'PRO',
      status: 'ACTIVE',
      stripeCustomerId:     session.customer as string,
      stripeSubscriptionId: session.subscription as string,
    },
  })
  logger.info('Subscription activated via checkout', { userId })
}

async function handleSubscriptionUpdate(sub: Stripe.Subscription) {
  const userId = sub.metadata?.userId
  if (!userId) return

  await db.subscription.updateMany({
    where: { stripeSubscriptionId: sub.id },
    data: {
      status:             mapStripeStatus(sub.status),
      currentPeriodStart: new Date(sub.current_period_start * 1000),
      currentPeriodEnd:   new Date(sub.current_period_end  * 1000),
      cancelAtPeriodEnd:  sub.cancel_at_period_end,
      trialEndsAt:        sub.trial_end ? new Date(sub.trial_end * 1000) : null,
    },
  })
  logger.info('Subscription updated', { subId: sub.id, status: sub.status })
}

async function handleSubscriptionDeleted(sub: Stripe.Subscription) {
  await db.subscription.updateMany({
    where: { stripeSubscriptionId: sub.id },
    data: { status: 'CANCELED', plan: 'FREE' },
  })
  logger.info('Subscription canceled', { subId: sub.id })
}

async function handleInvoicePaid(invoice: Stripe.Invoice) {
  const subId = typeof invoice.subscription === 'string' ? invoice.subscription : invoice.subscription?.id
  if (!subId) return

  const sub = await db.subscription.findFirst({ where: { stripeSubscriptionId: subId } })
  if (!sub) return

  await db.invoice.upsert({
    where: { stripeInvoiceId: invoice.id },
    update: { status: 'paid', paidAt: new Date() },
    create: {
      subscriptionId:  sub.id,
      stripeInvoiceId: invoice.id,
      amount:          invoice.amount_paid,
      currency:        invoice.currency,
      status:          'paid',
      invoiceUrl:      invoice.hosted_invoice_url ?? null,
      paidAt:          new Date(),
    },
  })
  logger.info('Invoice paid', { invoiceId: invoice.id, amount: invoice.amount_paid })
}

async function handlePaymentFailed(invoice: Stripe.Invoice) {
  const subId = typeof invoice.subscription === 'string' ? invoice.subscription : invoice.subscription?.id
  if (!subId) return

  await db.subscription.updateMany({
    where: { stripeSubscriptionId: subId },
    data: { status: 'PAST_DUE' },
  })
  logger.warn('Payment failed', { invoiceId: invoice.id, subId })
}

function mapStripeStatus(status: Stripe.Subscription.Status): string {
  const map: Record<Stripe.Subscription.Status, string> = {
    active:            'ACTIVE',
    trialing:          'TRIALING',
    past_due:          'PAST_DUE',
    canceled:          'CANCELED',
    incomplete:        'INACTIVE',
    incomplete_expired:'INACTIVE',
    unpaid:            'PAST_DUE',
    paused:            'INACTIVE',
  }
  return map[status] ?? 'INACTIVE'
}
