import { type NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { authenticate } from '@/lib/auth/middleware'
import { stripe, PRICE_IDS } from '@/lib/payments/stripe'
import { db } from '@/lib/db'
import { isAppError } from '@/lib/errors'
import { logger } from '@/lib/logger'

const BodySchema = z.object({
  priceId: z.enum([
    PRICE_IDS.STARTER_MONTHLY,
    PRICE_IDS.PRO_MONTHLY,
    PRICE_IDS.PRO_ANNUAL,
  ]),
})

export async function POST(req: NextRequest) {
  try {
    const authUser = await authenticate()

    const body = BodySchema.safeParse(await req.json())
    if (!body.success) {
      return NextResponse.json(
        { error: 'Invalid price ID', code: 'BAD_REQUEST' },
        { status: 400 }
      )
    }

    // Find or use existing Stripe customer
    const sub = await db.subscription.findUnique({ where: { userId: authUser.id } })

    const session = await stripe.checkout.sessions.create({
      mode: 'subscription',
      payment_method_types: ['card'],
      ...(sub?.stripeCustomerId
        ? { customer: sub.stripeCustomerId }
        : { customer_email: authUser.email }),
      line_items: [{ price: body.data.priceId, quantity: 1 }],
      success_url: `${process.env.NEXT_PUBLIC_APP_URL}/dashboard?checkout=success`,
      cancel_url:  `${process.env.NEXT_PUBLIC_APP_URL}/pricing?checkout=cancelled`,
      metadata: { userId: authUser.id },
      subscription_data: {
        metadata: { userId: authUser.id },
        trial_period_days: sub ? undefined : 14, // 14-day trial for new subscribers
      },
      allow_promotion_codes: true,
    })

    logger.info('Checkout session created', { userId: authUser.id, sessionId: session.id })
    return NextResponse.json({ data: { url: session.url } })
  } catch (error) {
    if (isAppError(error)) {
      return NextResponse.json(error.toJSON(), { status: error.statusCode })
    }
    logger.error('Checkout session creation failed', { error })
    return NextResponse.json({ error: 'Failed to create checkout session', code: 'INTERNAL_ERROR' }, { status: 500 })
  }
}
