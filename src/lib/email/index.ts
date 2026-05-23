import { Resend } from 'resend'
import type { ReactElement } from 'react'
import { logger } from '@/lib/logger'

if (!process.env.RESEND_API_KEY) {
  throw new Error('RESEND_API_KEY environment variable is not set')
}

const resend = new Resend(process.env.RESEND_API_KEY)

export const FROM_ADDRESS = 'Your App <noreply@yourdomain.com>'
export const REPLY_TO = 'support@yourdomain.com'

export interface SendEmailOptions {
  to: string | string[]
  subject: string
  react: ReactElement
  replyTo?: string
  tags?: Array<{ name: string; value: string }>
}

/**
 * Send a transactional email via Resend.
 * Throws on failure — callers should handle or let bubble to error handler.
 */
export async function sendEmail({
  to,
  subject,
  react,
  replyTo,
  tags,
}: SendEmailOptions): Promise<string> {
  const recipients = Array.isArray(to) ? to : [to]

  const { data, error } = await resend.emails.send({
    from: FROM_ADDRESS,
    to: recipients,
    subject,
    react,
    replyTo: replyTo ?? REPLY_TO,
    tags,
  })

  if (error || !data) {
    logger.error('Failed to send email', { error, to: recipients, subject })
    throw new Error(`Email send failed: ${error?.message ?? 'Unknown error'}`)
  }

  logger.info('Email sent', { id: data.id, to: recipients, subject })
  return data.id
}
