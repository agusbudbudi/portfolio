import type { VercelRequest, VercelResponse } from '@vercel/node';
import { timingSafeEqual } from 'node:crypto';
import { webhookCandidateIds, webhookEvent, webhookPaymentMethod } from '../../src/lib/onlinePayment.js';
import { findPaymentByProviderIds } from '../_lib/paymentStore.js';
import { checkReviewPayment } from '../_lib/reviewPayments.js';
import { MayarError } from '../_lib/mayar.js';

// Routes:
//   POST /api/payments/mayar/webhook/:token   Mayar → { ok } (register this URL in Mayar: Integration › Webhook)
//
// Mayar signs nothing, so the URL carries a secret (MAYAR_WEBHOOK_TOKEN) and
// the webhook is only a nudge: the payment is matched by its ids and verified
// with GET /payments/:id before anything is granted. Answers 200 for events we
// don't act on, 5xx only when the gateway check failed (so Mayar may retry).

function tokenMatches(given: string): boolean {
  const expected = process.env.MAYAR_WEBHOOK_TOKEN ?? '';
  if (!expected || !given) return false;
  const a = Buffer.from(given);
  const b = Buffer.from(expected);
  return a.length === b.length && timingSafeEqual(a, b);
}

async function handleMayarWebhook(req: VercelRequest, res: VercelResponse, token: string) {
  if (!tokenMatches(token)) return res.status(404).json({ error: 'not_found' });
  const payload = typeof req.body === 'string' ? safeJson(req.body) : req.body;
  const event = webhookEvent(payload);
  if (event !== 'payment.received') return res.status(200).json({ ok: true, ignored: event || 'unknown' });

  const payment = await findPaymentByProviderIds('mayar', webhookCandidateIds(payload));
  if (!payment) {
    // Not ours (a product sold elsewhere on the same Mayar store), or ids we can't map yet: the learner's poll still settles it.
    console.warn('mayar webhook: no matching payment', { ids: webhookCandidateIds(payload) });
    return res.status(200).json({ ok: true, matched: false });
  }
  // Only Portfolio Review checkouts settle here; an order paid online needs its own settle path first.
  if (payment.purpose !== 'portfolio_review') {
    console.error('mayar webhook: no settle handler for purpose', { paymentId: payment.id, purpose: payment.purpose });
    return res.status(200).json({ ok: true, matched: true, ignored: 'unsupported_purpose' });
  }
  try {
    const outcome = await checkReviewPayment(payment, { force: true, method: webhookPaymentMethod(payload) });
    return res.status(200).json({ ok: true, outcome });
  } catch (err) {
    console.error('mayar webhook: verification failed', payment.id, err);
    const status = err instanceof MayarError && err.status >= 500 ? 502 : 500;
    return res.status(status).json({ error: 'verification_failed' });
  }
}

function safeJson(text: string): unknown {
  try { return JSON.parse(text); } catch { return null; }
}

export default async function handler(req: VercelRequest, res: VercelResponse) {
  const raw = req.query.path;
  const path = Array.isArray(raw) ? raw : typeof raw === 'string' && raw ? raw.split('/') : [];
  const [provider, action, token] = path;
  res.setHeader('Cache-Control', 'no-store');
  try {
    if (provider === 'mayar' && action === 'webhook' && token && path.length === 3) {
      if (req.method !== 'POST') {
        res.setHeader('Allow', 'POST');
        return res.status(405).json({ error: 'method_not_allowed' });
      }
      return await handleMayarWebhook(req, res, token);
    }
    return res.status(404).json({ error: 'not_found' });
  } catch (err) {
    console.error('payments handler failed', err);
    return res.status(500).json({ error: 'server_error' });
  }
}
