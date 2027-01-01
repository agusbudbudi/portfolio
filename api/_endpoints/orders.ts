// Orders API: one order flow for every product (src/types/commerce.ts).
// Payment today = manual transfer (proof upload + admin check, same rules as
// Portfolio Review); an online checkout adds a `payments` row with another
// provider and confirms the same order. Portfolio Review orders are listed
// here (mirrored) but paid and delivered through /api/portfolio-reviews.
//
// Buyer (login):
//   GET  /api/orders                                   { orders: Order[] } (Pesanan list)
//   POST /api/orders { productId, variantKey?, details?, source? }  → 201 OrderDetail | 409 active_exists / not_open / not_orderable
//   GET  /api/orders/payment-methods                   { methods: ReviewPaymentMethod[] }
//   GET  /api/orders/product/:productId                { order: OrderDetail | null } (the buyer's active or paid order)
//   GET  /api/orders/:id                               OrderDetail
//   PUT  /api/orders/:id/payment { methodId, sender, contentType, dataBase64 }  → OrderDetail
//   GET  /api/orders/:id/payments/:paymentId/proof     the proof file (owner or admin)
//   POST /api/orders/:id/cancel                        → OrderDetail
// Admin:
//   GET  /api/orders/admin?product=&status=            { orders: AdminOrder[] }
//   GET  /api/orders/admin/:id                         OrderDetail
//   POST /api/orders/admin/:id/confirm | reject { reason } | refund { note } | deliver
import type { VercelRequest, VercelResponse } from '@vercel/node';
import { blobPut, blobGet, blobDel, blobErrorMessage } from '../_lib/blob.js';
import { resolveAdminSession, resolveSession } from '../_lib/auth.js';
import { checkRateLimit } from '../_lib/rateLimit.js';
import { captureServerEvent } from '../_lib/analytics.js';
import { checkProofUpload } from '../_lib/paymentProof.js';
import { readProduct } from '../_lib/productStore.js';
import { readKit } from '../_lib/kitStore.js';
import { siteUrlFromEnv } from '../_lib/email/compose.js';
import { readReviewSettings } from '../_lib/portfolioReviewStore.js';
import {
  cancelOrder, confirmOrderPayment, createOrder, listAdminOrders, listOrdersForUser, markOrderFulfilled, revertOrderFulfilled, readHoldingOrder,
  readOrderDetail, readPaymentProofRef, refundOrder, rejectOrderPayment, submitManualPayment, syncMirroredOrders,
} from '../_lib/orderStore.js';
import { readOrderItem } from '../_lib/orderItem.js';
import { notifyOrder } from '../_lib/orderEmail.js';
import {
  canOrder, isInterviewWindow, newOrderId, orderActiveKey, orderEventProps, ORDER_ID_PATTERN, ORDER_STATUSES, productPrice,
  productSaleState,
} from '../../src/lib/orders.js';
import { newPaymentId, PAYMENT_ID_PATTERN } from '../../src/lib/onlinePayment.js';
import { validatePaymentSender, validateRejectReason } from '../../src/lib/portfolioReview.js';
import type { OrderDetail, OrderDetails, OrderStatus } from '../../src/types/commerce.js';

const PRODUCT_ID_RE = /^[a-z0-9-]{1,60}$/;
const SOURCE_RE = /^[a-z0-9_:/-]{1,80}$/;

const body = (req: VercelRequest) => (typeof req.body === 'object' && req.body !== null ? (req.body as Record<string, unknown>) : {});

function methodNotAllowed(res: VercelResponse, allow: string) {
  res.setHeader('Allow', allow);
  return res.status(405).json({ error: 'method_not_allowed' });
}

async function paymentMethods() {
  const { settings } = await readReviewSettings();
  return settings.paymentMethods;
}

// ---- buyer ------------------------------------------------------------------

async function handleMine(req: VercelRequest, res: VercelResponse) {
  const session = await resolveSession(req, res);
  if (!session) return;
  if (req.method === 'GET') return res.status(200).json({ orders: await listOrdersForUser(session.userId) });
  if (req.method !== 'POST') return methodNotAllowed(res, 'GET, POST');

  const b = body(req);
  const productId = typeof b.productId === 'string' ? b.productId : '';
  const variantKey = typeof b.variantKey === 'string' ? b.variantKey : '';
  if (!PRODUCT_ID_RE.test(productId)) return res.status(400).json({ error: 'invalid_product', message: 'Produk tidak valid.' });
  if (!(await checkRateLimit(`order-create:${session.userId}`, 10, 60 * 60_000))) {
    return res.status(429).json({ error: 'rate_limited', message: 'Terlalu banyak pesanan. Coba lagi nanti.' });
  }

  const product = await readProduct(productId);
  if (!product || product.status === 'archived') return res.status(404).json({ error: 'not_found', message: 'Produk tidak ditemukan.' });
  // Reviews and mentoring are bought through their own flows (they create or mirror the order).
  if (product.fulfillment !== 'digital_delivery') {
    return res.status(409).json({ error: 'not_orderable', message: 'Produk ini dipesan lewat halamannya sendiri.' });
  }
  const state = productSaleState(product, Date.now());
  if (!canOrder(state)) return res.status(409).json({ error: 'not_open', message: 'Produk ini sedang tidak dijual.' });
  const price = productPrice(product, variantKey);
  if (price === null) return res.status(400).json({ error: 'invalid_variant', message: 'Pilihan produk tidak valid.' });
  if ((await paymentMethods()).length === 0) {
    return res.status(409).json({ error: 'payments_unavailable', message: 'Pembayaran belum tersedia. Coba lagi nanti.' });
  }

  const details: OrderDetails = {};
  const rawDetails = (typeof b.details === 'object' && b.details !== null ? b.details : {}) as Record<string, unknown>;
  if (product.content.askInterviewWindow && rawDetails.interviewWindow !== undefined) {
    if (!isInterviewWindow(rawDetails.interviewWindow)) return res.status(400).json({ error: 'invalid_details', message: 'Pilihan jadwal interview tidak valid.' });
    details.interviewWindow = rawDetails.interviewWindow;
  }
  const source = typeof b.source === 'string' && SOURCE_RE.test(b.source) ? b.source : null;

  const result = await createOrder({
    id: newOrderId(),
    userId: session.userId,
    product,
    variantKey,
    amount: price,
    snapshot: {
      productName: product.name,
      variantLabel: product.variants.find((v) => v.key === variantKey)?.label ?? null,
      price,
      preorder: state === 'preorder',
      deliveryDate: product.deliveryDate,
      ...(product.kitId ? { hasKit: true } : {}),
    },
    activeKey: orderActiveKey(product, session.userId, variantKey),
    source,
    details,
  });
  if (!result.ok) {
    const existing = await readHoldingOrder(session.userId, product.id);
    return res.status(409).json({ error: 'active_exists', message: 'Kamu sudah punya pesanan produk ini.', orderId: existing?.id ?? null });
  }
  await captureServerEvent({
    event: 'order_created',
    distinctId: session.userId,
    properties: { ...orderEventProps(result.order), source, interview_window: details.interviewWindow ?? null },
  });
  return res.status(201).json(await readOrderDetail(result.order.id, session.userId));
}

async function handlePaymentMethods(req: VercelRequest, res: VercelResponse) {
  if (req.method !== 'GET') return methodNotAllowed(res, 'GET');
  if (!(await resolveSession(req, res))) return;
  return res.status(200).json({ methods: await paymentMethods() });
}

async function handleForProduct(req: VercelRequest, res: VercelResponse, productId: string) {
  if (req.method !== 'GET') return methodNotAllowed(res, 'GET');
  const session = await resolveSession(req, res);
  if (!session) return;
  const order = await readHoldingOrder(session.userId, productId);
  return res.status(200).json({ order: order ? await readOrderDetail(order.id, session.userId) : null });
}

async function handleDetail(req: VercelRequest, res: VercelResponse, id: string) {
  if (req.method !== 'GET') return methodNotAllowed(res, 'GET');
  const session = await resolveSession(req, res);
  if (!session) return;
  // A review or booking made a moment ago may not be mirrored yet (cheap when nothing changed).
  await syncMirroredOrders(session.userId);
  const order = await readOrderDetail(id, session.userId);
  if (!order) return res.status(404).json({ error: 'not_found' });
  return res.status(200).json({ ...order, item: await readOrderItem(order) });
}

async function handlePayment(req: VercelRequest, res: VercelResponse, id: string) {
  if (req.method !== 'PUT') return methodNotAllowed(res, 'PUT');
  const session = await resolveSession(req, res);
  if (!session) return;
  const token = process.env.BLOB_PRIVATE_READ_WRITE_TOKEN;
  if (!token) return res.status(500).json({ error: 'server_not_configured', message: 'BLOB_PRIVATE_READ_WRITE_TOKEN env var is not set.' });
  if (!(await checkRateLimit(`order-payment:${session.userId}`, 10, 60 * 60_000))) {
    return res.status(429).json({ error: 'rate_limited', message: 'Terlalu banyak upload. Coba lagi nanti.' });
  }
  const b = body(req);
  const sender = validatePaymentSender(b.sender);
  if (!sender.ok) return res.status(400).json({ error: 'invalid_sender', message: sender.error });
  const proof = checkProofUpload(b);
  if (!proof.ok) return res.status(proof.status).json({ error: proof.error, message: proof.message });

  const current = await readOrderDetail(id, session.userId);
  if (!current) return res.status(404).json({ error: 'not_found' });
  if (current.fulfillment !== 'digital_delivery' || (current.status !== 'awaiting_payment' && current.status !== 'payment_rejected')) {
    return res.status(409).json({ error: 'invalid_status', message: 'Bukti transfer tidak bisa diunggah di status ini.' });
  }
  const method = (await paymentMethods()).find((m) => m.id === b.methodId);
  if (!method) return res.status(400).json({ error: 'invalid_method', message: 'Pilih metode pembayaran yang tersedia.' });

  let url: string;
  try {
    const blob = await blobPut(`OrderProof/${id}/${Date.now()}.${proof.ext}`, proof.buffer, {
      access: 'private', token, contentType: proof.contentType, addRandomSuffix: true,
    });
    url = blob.url;
  } catch (err) {
    const message = (await blobErrorMessage(err)) ?? 'Gagal menyimpan bukti transfer.';
    return res.status(500).json({ error: 'blob_upload_failed', message });
  }

  const attempt = current.payments.filter((p) => p.provider === 'manual_transfer').length + 1;
  const updated = await submitManualPayment(id, session.userId, {
    paymentId: newPaymentId(), proofPath: url, proofType: proof.contentType, sender: sender.value,
    method: { id: method.id, kind: method.kind, name: method.name },
  });
  if (!updated) {
    // The order changed between the check and the write (cancelled, expired, a second upload): drop the file just stored.
    await blobDel(url, { token }).catch((err) => console.warn('order proof cleanup failed', id, err));
    return res.status(409).json({ error: 'invalid_status', message: 'Status pesanan berubah. Muat ulang halaman.' });
  }
  await captureServerEvent({
    event: 'payment_proof_submitted',
    distinctId: session.userId,
    properties: { ...orderEventProps(updated), method_kind: method.kind, attempt },
  });
  return res.status(200).json(updated);
}

async function handleProof(req: VercelRequest, res: VercelResponse, id: string, paymentId: string) {
  if (req.method !== 'GET') return methodNotAllowed(res, 'GET');
  const session = await resolveSession(req, res);
  if (!session) return;
  const token = process.env.BLOB_PRIVATE_READ_WRITE_TOKEN;
  if (!token) return res.status(500).json({ error: 'server_not_configured' });
  const proof = await readPaymentProofRef(id, paymentId);
  if (!proof || (proof.userId !== session.userId && !session.roles.includes('admin'))) return res.status(404).json({ error: 'not_found' });
  const file = await blobGet(proof.path, { access: 'private', token });
  if (!file || file.statusCode !== 200) return res.status(404).json({ error: 'not_found' });
  const bytes = Buffer.from(await new Response(file.stream).arrayBuffer());
  res.setHeader('Content-Type', proof.contentType);
  res.setHeader('Cache-Control', 'private, no-store');
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Content-Disposition', 'inline');
  return res.status(200).send(bytes);
}

async function handleCancel(req: VercelRequest, res: VercelResponse, id: string) {
  if (req.method !== 'POST') return methodNotAllowed(res, 'POST');
  const session = await resolveSession(req, res);
  if (!session) return;
  const ok = await cancelOrder(id, session.userId);
  if (!ok) return res.status(409).json({ error: 'invalid_status', message: 'Pesanan ini tidak bisa dibatalkan lagi.' });
  const order = (await readOrderDetail(id, session.userId))!;
  await captureServerEvent({
    event: 'order_cancelled',
    distinctId: session.userId,
    properties: { ...orderEventProps(order), had_proof: order.payments.some((p) => p.hasProof) },
  });
  return res.status(200).json(order);
}

// ---- admin ------------------------------------------------------------------

async function handleAdminList(req: VercelRequest, res: VercelResponse) {
  if (req.method !== 'GET') return methodNotAllowed(res, 'GET');
  if (!(await resolveAdminSession(req, res))) return;
  const productId = typeof req.query.product === 'string' && PRODUCT_ID_RE.test(req.query.product) ? req.query.product : undefined;
  const status = typeof req.query.status === 'string' && ORDER_STATUSES.includes(req.query.status as OrderStatus) ? (req.query.status as OrderStatus) : undefined;
  return res.status(200).json({ orders: await listAdminOrders({ productId, status }) });
}

async function handleAdminDetail(req: VercelRequest, res: VercelResponse, id: string) {
  if (req.method !== 'GET') return methodNotAllowed(res, 'GET');
  if (!(await resolveAdminSession(req, res))) return;
  const order = await readOrderDetail(id, null);
  if (!order) return res.status(404).json({ error: 'not_found' });
  return res.status(200).json({ ...order, item: await readOrderItem(order) });
}

async function handleAdminAction(req: VercelRequest, res: VercelResponse, id: string, action: string) {
  if (req.method !== 'POST') return methodNotAllowed(res, 'POST');
  const session = await resolveAdminSession(req, res);
  if (!session) return;
  const before = await readOrderDetail(id, null);
  if (!before) return res.status(404).json({ error: 'not_found' });
  if (before.fulfillment !== 'digital_delivery') {
    const message = before.fulfillment === 'mentoring_booking'
      ? 'Booking mentoring dikelola di menu Bookings.'
      : 'Pesanan Review Portfolio dikelola di menu Review Portfolio.';
    return res.status(409).json({ error: 'managed_elsewhere', message });
  }

  let ok = false;
  if (action === 'confirm') {
    ok = await confirmOrderPayment(id, session.userId);
    if (ok) {
      await notifyOrder('payment_confirmed', id);
      const hoursToConfirm = before.payments[0]?.submittedAt ? Math.round((Date.now() - Date.parse(before.payments[0].submittedAt)) / 36e5) : null;
      await captureServerEvent({
        event: 'purchase_confirmed',
        distinctId: before.userId,
        properties: { ...orderEventProps(before), channel: 'manual_transfer', hours_to_confirm: hoursToConfirm },
      });
    }
  } else if (action === 'reject') {
    const reason = validateRejectReason(body(req).reason);
    if (!reason.ok) return res.status(400).json({ error: 'invalid_reason', message: reason.error });
    ok = await rejectOrderPayment(id, session.userId, reason.value);
    if (ok) await notifyOrder('payment_rejected', id);
  } else if (action === 'refund') {
    const note = validateRejectReason(body(req).note);
    if (!note.ok) return res.status(400).json({ error: 'invalid_note', message: 'Catatan pengembalian dana wajib diisi (3-300 karakter).' });
    ok = await refundOrder(id, note.value);
    if (ok) {
      await notifyOrder('refunded', id);
      await captureServerEvent({ event: 'order_refunded', distinctId: before.userId, properties: orderEventProps(before) });
    }
  } else if (action === 'deliver') {
    if (before.status !== 'paid') return res.status(409).json({ error: 'invalid_status', message: 'Hanya pesanan lunas yang bisa dikirim.' });
    const product = await readProduct(before.productId);
    // A product with a kit is delivered as a link to the protected kit page; else the private delivery link.
    const kit = product?.kitId ? await readKit(product.kitId) : null;
    const deliveryUrl = kit && kit.status !== 'draft' ? `${siteUrlFromEnv()}/dashboard/kit/${kit.slug}` : product?.deliveryUrl ?? null;
    if (!deliveryUrl) {
      const message = product?.kitId ? 'Kit produk ini masih draft. Aktifkan kit-nya dulu.' : 'Isi link pengiriman atau pilih kit di menu Produk dulu.';
      return res.status(409).json({ error: 'no_delivery_url', message });
    }
    // Mark first (conditional on paid), so a double click or a second admin sends no second email;
    // undo the mark when the email fails, so an order is never marked sent without one.
    const fulfilledAt = new Date().toISOString();
    ok = await markOrderFulfilled(id, fulfilledAt);
    if (ok) {
      const sent = await notifyOrder('delivered', id, { deliveryUrl, kitPage: !!kit });
      if (!sent) {
        await revertOrderFulfilled(id, fulfilledAt);
        return res.status(502).json({ error: 'email_failed', message: 'Email gagal dikirim. Pesanan belum ditandai terkirim.' });
      }
      await captureServerEvent({ event: 'order_fulfilled', distinctId: before.userId, properties: orderEventProps(before) });
    }
  } else {
    return res.status(404).json({ error: 'not_found' });
  }
  if (!ok) return res.status(409).json({ error: 'invalid_status', message: 'Status pesanan sudah berubah. Muat ulang daftar.' });
  return res.status(200).json(await readOrderDetail(id, null) as OrderDetail);
}

export default async function handler(req: VercelRequest, res: VercelResponse) {
  const segments = req.query.path;
  const path = Array.isArray(segments) ? segments : typeof segments === 'string' ? [segments] : [];
  const [first, second, third, fourth] = path;
  res.setHeader('Cache-Control', 'no-store');

  if (path.length === 0) return handleMine(req, res);
  if (first === 'payment-methods' && path.length === 1) return handlePaymentMethods(req, res);
  if (first === 'product' && second && PRODUCT_ID_RE.test(second) && path.length === 2) return handleForProduct(req, res, second);
  if (first === 'admin') {
    if (path.length === 1) return handleAdminList(req, res);
    if (second && ORDER_ID_PATTERN.test(second)) {
      if (path.length === 2) return handleAdminDetail(req, res, second);
      if (third && path.length === 3) return handleAdminAction(req, res, second, third);
    }
    return res.status(404).json({ error: 'not_found' });
  }
  if (first && ORDER_ID_PATTERN.test(first)) {
    if (path.length === 1) return handleDetail(req, res, first);
    if (second === 'payment' && path.length === 2) return handlePayment(req, res, first);
    if (second === 'cancel' && path.length === 2) return handleCancel(req, res, first);
    if (second === 'payments' && third && PAYMENT_ID_PATTERN.test(third) && fourth === 'proof' && path.length === 4) return handleProof(req, res, first, third);
  }
  return res.status(404).json({ error: 'not_found' });
}
