import type { VercelRequest, VercelResponse } from '@vercel/node';
import { verifyUnsubscribeToken, verifyWebhook } from '../_lib/email/signing.js';
import { addSuppression, isOptedOut, markDeliveryProblem, setOptOut, userExists } from '../_lib/emailStore.js';

// Public routes, no session:
//   GET  /api/email/unsubscribe?u=<userId>&t=<token>   { subscribed }
//   POST /api/email/unsubscribe?u=<userId>&t=<token>   unsubscribe; { action: 'resubscribe' } to undo.
//        Also the List-Unsubscribe one-click target: mail providers POST
//        "List-Unsubscribe=One-Click" as a form, which lands on the default.
//   POST /api/email/webhook                            Resend events, Svix-signed

const ID_RE = /^[A-Za-z0-9_-]{1,64}$/;

function queryString(v: unknown): string {
  return typeof v === 'string' ? v : Array.isArray(v) && typeof v[0] === 'string' ? v[0] : '';
}

async function handleUnsubscribe(req: VercelRequest, res: VercelResponse) {
  res.setHeader('Cache-Control', 'no-store');
  const secret = process.env.EMAIL_UNSUBSCRIBE_SECRET;
  if (!secret) return res.status(500).json({ error: 'server_not_configured' });

  const userId = queryString(req.query.u);
  const token = queryString(req.query.t);
  const valid = ID_RE.test(userId) && (await verifyUnsubscribeToken(secret, userId, token)) && (await userExists(userId));
  if (!valid) return res.status(400).json({ error: 'invalid_link', message: 'Link tidak valid.' });

  if (req.method === 'GET') return res.status(200).json({ subscribed: !(await isOptedOut(userId)) });
  if (req.method === 'POST') {
    const body = typeof req.body === 'object' && req.body !== null ? (req.body as Record<string, unknown>) : {};
    const resubscribe = body.action === 'resubscribe';
    await setOptOut(userId, !resubscribe);
    return res.status(200).json({ subscribed: resubscribe });
  }
  res.setHeader('Allow', 'GET, POST');
  return res.status(405).json({ error: 'method_not_allowed' });
}

/**
 * The exact bytes Resend signed. The Vercel runtime buffers the body and
 * replays it on the request stream, so it can be read here even though
 * req.body is parsed too; the re-serialized JSON is only a fallback.
 */
async function readRawBody(req: VercelRequest): Promise<string> {
  const chunks: Buffer[] = [];
  try {
    for await (const chunk of req) chunks.push(typeof chunk === 'string' ? Buffer.from(chunk) : chunk);
  } catch {
    // stream already consumed
  }
  if (chunks.length > 0) return Buffer.concat(chunks).toString('utf8');
  return req.body === undefined ? '' : typeof req.body === 'string' ? req.body : JSON.stringify(req.body);
}

function header(req: VercelRequest, name: string): string | undefined {
  const v = req.headers[name];
  return Array.isArray(v) ? v[0] : v;
}

interface ResendEvent {
  type?: string;
  data?: {
    email_id?: string;
    to?: string[] | string;
    bounce?: { type?: string; subType?: string; message?: string };
  };
}

async function handleWebhook(req: VercelRequest, res: VercelResponse) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return res.status(405).json({ error: 'method_not_allowed' });
  }
  const secret = process.env.RESEND_WEBHOOK_SECRET;
  if (!secret) return res.status(500).json({ error: 'server_not_configured' });

  const raw = await readRawBody(req);
  const ok = await verifyWebhook(secret, {
    id: header(req, 'svix-id'),
    timestamp: header(req, 'svix-timestamp'),
    signature: header(req, 'svix-signature'),
  }, raw);
  if (!ok) return res.status(401).json({ error: 'invalid_signature' });

  let event: ResendEvent;
  try {
    event = JSON.parse(raw) as ResendEvent;
  } catch {
    return res.status(400).json({ error: 'invalid_json' });
  }
  const messageId = event.data?.email_id;
  const to = event.data?.to;
  const address = Array.isArray(to) ? to[0] : to;

  if (event.type === 'email.bounced') {
    // A transient bounce (mailbox full, server busy) can succeed next time.
    const transient = event.data?.bounce?.type === 'Transient';
    if (!transient && address) await addSuppression(address, 'bounce');
    if (messageId) {
      const reason = [event.data?.bounce?.type, event.data?.bounce?.message].filter(Boolean).join(': ') || 'Bounce';
      await markDeliveryProblem(messageId, 'bounced', reason);
    }
  } else if (event.type === 'email.complained') {
    if (address) await addSuppression(address, 'complaint');
    if (messageId) await markDeliveryProblem(messageId, 'complained', 'Ditandai sebagai spam');
  }
  // Other events (sent, delivered, opened, clicked) are acknowledged and ignored.
  return res.status(200).json({ received: true });
}

export default async function handler(req: VercelRequest, res: VercelResponse) {
  const path = Array.isArray(req.query.path) ? req.query.path : [];
  const [first] = path;
  if (first === 'unsubscribe') return handleUnsubscribe(req, res);
  if (first === 'webhook') return handleWebhook(req, res);
  return res.status(404).json({ error: 'not_found' });
}
