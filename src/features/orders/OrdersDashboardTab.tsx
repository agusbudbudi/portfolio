import React, { useCallback, useEffect, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { ChevronRight } from 'lucide-react';
import { useAdminAuthStore } from '../../store/useAdminAuthStore';
import DashboardCard from '../admin/components/shared/DashboardCard';
import { OrdersIcon } from '../../components/illustration/ProductIcons';
import LoadingState from '../../components/common/LoadingState';
import OrderStatusChip from './components/OrderStatusChip';
import EmptyState from '../admin/components/shared/EmptyState';
import EmptyInboxIllustration from '../../components/illustration/EmptyInboxIllustration';
import { useActiveProduct } from './hooks/useActiveProducts';
import OrderPaymentPanel from './components/OrderPaymentPanel';
import { fetchMyOrders, fetchOrder } from './lib/ordersApi';
import { formatRupiah } from '../../lib/portfolioReview';
import { formatReviewDate } from '../portfolio-review/lib/reviewProgress';
import { INTERVIEW_WINDOW_LABELS, ORDER_STATUS_LABELS, orderCode, orderNextStep, type OrderStepTone } from '../../lib/orders';
import type { Order, OrderDetail } from '../../types/commerce';

// Pesanan: every order the account made, any product (kit, Portfolio Review,
// later mentoring and bundles). Detail = the one place to pay a manual-transfer
// order; Portfolio Review orders open their review page, which owns payment.

const BASE = '/dashboard/pesanan';

const TONE_TEXT: Record<OrderStepTone, string> = {
  action: 'text-ld-violet font-semibold',
  problem: 'text-red-700 font-semibold',
  waiting: 'text-ld-graphite',
  done: 'text-emerald-700',
  ended: 'text-ld-slate',
};

const productLabel = (o: Order) => (o.snapshot.variantLabel ? `${o.snapshot.productName} · ${o.snapshot.variantLabel}` : o.snapshot.productName);

/** Where a row opens: the review page for reviews, else the order detail. */
const orderHref = (o: Order) => {
  if (o.refType === 'portfolio_review' && o.refId) return `/dashboard/reviews/${o.refId}`;
  if (o.refType === 'booking' && o.refId) return `/dashboard/booking?booking=${encodeURIComponent(o.refId)}`;
  return `${BASE}/${o.id}`;
};

const OrderRow: React.FC<{ order: Order }> = ({ order }) => {
  const step = orderNextStep(order);
  return (
    <Link to={orderHref(order)} className="group flex items-center gap-3 rounded-xl border border-ld-frost bg-white p-3.5 md:p-4 no-underline hover:border-ld-ash transition-colors">
      <OrdersIcon size={40} className="shrink-0" />
      <span className="flex-1 min-w-0">
        <span className="flex flex-wrap items-center gap-2">
          <span className="text-[15px] font-semibold text-ld-onyx truncate">{productLabel(order)}</span>
          <OrderStatusChip status={order.status} fulfillment={order.fulfillment} />
        </span>
        <span className="block mt-0.5 text-xs text-ld-slate">
          {orderCode(order.id)} · {formatReviewDate(order.createdAt)} · {formatRupiah(order.amount)}
        </span>
        <span className={`block mt-1 text-[13px] ${TONE_TEXT[step.tone]}`}>{step.text}</span>
      </span>
      <ChevronRight size={18} className="shrink-0 text-ld-fog group-hover:text-ld-graphite" aria-hidden="true" />
    </Link>
  );
};

const OrderList: React.FC<{ token: string }> = ({ token }) => {
  const [orders, setOrders] = useState<Order[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  // Suggest the kit only while it is on sale.
  const kit = useActiveProduct('interview-kit');

  useEffect(() => {
    let cancelled = false;
    fetchMyOrders(token)
      .then((list) => { if (!cancelled) setOrders(list); })
      .catch((err) => { if (!cancelled) setError(err instanceof Error ? err.message : 'Gagal memuat pesanan.'); });
    return () => { cancelled = true; };
  }, [token]);

  return (
    <DashboardCard icon={<OrdersIcon size={44} />} title="Pesanan" actions={orders ? <span className="text-sm text-ld-slate">{orders.length} pesanan</span> : undefined}>
      {!orders && !error && <LoadingState label="Memuat pesanan…" />}
      {error && <p className="m-0 text-sm text-red-600">{error}</p>}
      {orders && orders.length === 0 && (
        <EmptyState
          illustration={<EmptyInboxIllustration />}
          title="Belum ada pesanan"
          description={<>
            Semua pembelianmu (kit, Review Portfolio, mentoring) akan muncul di sini.
            {kit && <> <Link to={`/produk/${kit.slug}`} className="font-medium text-ld-violet">Lihat {kit.name}</Link></>}
          </>}
        />
      )}
      {orders && orders.length > 0 && (
        <ul className="m-0 p-0 list-none flex flex-col gap-3">
          {orders.map((o) => <li key={o.id}><OrderRow order={o} /></li>)}
        </ul>
      )}
    </DashboardCard>
  );
};

const Row: React.FC<{ label: string; children: React.ReactNode }> = ({ label, children }) => (
  <div className="flex flex-wrap justify-between gap-x-4 gap-y-0.5 py-2.5 border-t border-ld-frost first:border-t-0">
    <dt className="text-sm text-ld-slate">{label}</dt>
    <dd className="m-0 text-sm font-medium text-ld-onyx text-right">{children}</dd>
  </div>
);

const OrderDetailView: React.FC<{ id: string; token: string }> = ({ id, token }) => {
  const navigate = useNavigate();
  const [order, setOrder] = useState<OrderDetail | null>(null);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(() => {
    fetchOrder(id, token).then(setOrder).catch((err) => setError(err instanceof Error ? err.message : 'Gagal memuat pesanan.'));
  }, [id, token]);
  useEffect(load, [load]);

  if (error) return <p className="m-0 text-sm text-red-600">{error}</p>;
  if (!order) return <LoadingState label="Memuat pesanan…" />;
  const step = orderNextStep(order);
  return (
    <DashboardCard
      onBack={() => navigate(BASE)}
      eyebrow={`Pesanan ${orderCode(order.id)}`}
      title={productLabel(order)}
      badge={<OrderStatusChip status={order.status} fulfillment={order.fulfillment} />}
    >
      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)]">
        <div>
          <p className={`m-0 mb-4 text-sm ${TONE_TEXT[step.tone]}`}>{step.text}</p>
          <dl className="m-0 rounded-xl border border-ld-frost px-4 py-1.5">
            <Row label="Total">{formatRupiah(order.amount)}</Row>
            <Row label="Dibuat">{formatReviewDate(order.createdAt, true)}</Row>
            {order.snapshot.preorder && order.snapshot.deliveryDate && <Row label="Jenis">Pre-order</Row>}
            {order.details.interviewWindow && <Row label="Jadwal interview">{INTERVIEW_WINDOW_LABELS[order.details.interviewWindow]}</Row>}
            {order.paidAt && <Row label="Lunas">{formatReviewDate(order.paidAt, true)}</Row>}
            {order.fulfilledAt && <Row label="Dikirim">{formatReviewDate(order.fulfilledAt, true)}</Row>}
            {order.refundedAt && <Row label="Dana dikembalikan">{formatReviewDate(order.refundedAt, true)}</Row>}
            <Row label="Status">{ORDER_STATUS_LABELS[order.status]}</Row>
          </dl>
          {order.refundNote && <p className="m-0 mt-3 text-sm text-ld-slate">Catatan pengembalian: {order.refundNote}</p>}
          {order.payments.length > 0 && (
            <div className="mt-5">
              <p className="m-0 mb-2 text-xs font-semibold uppercase tracking-wider text-ld-steel">Riwayat pembayaran</p>
              <ul className="m-0 p-0 list-none flex flex-col gap-2">
                {order.payments.map((p) => (
                  <li key={p.id} className="text-sm text-ld-graphite">
                    {formatReviewDate(p.submittedAt ?? p.createdAt, true)} · {p.method?.name ?? (p.provider === 'mayar' ? 'Online' : 'Transfer')} ·{' '}
                    {{ submitted: 'Dicek admin', paid: 'Dikonfirmasi', rejected: `Ditolak: ${p.rejectReason ?? ''}`, pending: 'Menunggu', expired: 'Kedaluwarsa', cancelled: 'Dibatalkan' }[p.status] ?? p.status}
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
        <OrderPaymentPanel order={order} token={token} onChange={setOrder} />
      </div>
    </DashboardCard>
  );
};

const OrdersDashboardTab: React.FC = () => {
  const token = useAdminAuthStore((s) => s.token);
  const location = useLocation();
  const id = location.pathname.replace(/^\/dashboard\/pesanan\/?/, '').split('/')[0] || null;
  if (!token) return null;
  return id ? <OrderDetailView id={id} token={token} /> : <OrderList token={token} />;
};

export default OrdersDashboardTab;
