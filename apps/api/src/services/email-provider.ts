import { createHmac } from 'node:crypto';
import { environment } from '../config.js';
import { ApiError } from '../lib/errors.js';

export function unsubscribeToken(subscriberId: string) {
  return createHmac('sha256', environment.JWT_SECRET).update(`giro-newsletter-unsubscribe:${subscriberId}`).digest('base64url');
}

export async function sendTransactionalEmail(to: string, subject: string, html: string, idempotencyKey: string) {
  if (!environment.RESEND_API_KEY || !environment.NEWSLETTER_FROM_EMAIL) {
    throw new ApiError(503, 'NEWSLETTER_NOT_CONFIGURED', 'A confirmação por e-mail ainda não está configurada.');
  }
  const response = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: { Authorization: `Bearer ${environment.RESEND_API_KEY}`, 'Content-Type': 'application/json', 'Idempotency-Key': idempotencyKey },
    body: JSON.stringify({ from: environment.NEWSLETTER_FROM_EMAIL, to: [to], subject, html }),
    signal: AbortSignal.timeout(10_000),
  }).catch(() => null);
  if (!response?.ok) throw new ApiError(503, 'NEWSLETTER_DELIVERY_FAILED', 'Não foi possível enviar o e-mail agora. Tente novamente mais tarde.');
  return (await response.json().catch(() => ({}))) as { id?: string };
}
