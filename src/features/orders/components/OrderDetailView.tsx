import React, { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Package } from 'lucide-react';
import DashboardCard from '../../admin/components/shared/DashboardCard';
import { LIST_ACTION_NEUTRAL, LIST_ACTION_PRIMARY } from '../../admin/components/shared/DashboardCardHeader';
import { ListItemPerson } from '../../admin/components/shared/ListItemCard';
import StatusBadge from '../../admin/components/shared/StatusBadge';
import LoadingState from '../../../components/common/LoadingState';
import OrderStatusChip from './OrderStatusChip';
import OrderPaymentPanel from './OrderPaymentPanel';
import { fetchOrder } from '../lib/ordersApi';
import { useConfig } from '../../../hooks/useConfig';
import { formatDateLabel, parseDateId } from '../../../lib/dates';
import { formatRupiah, PAYMENT_UPLOAD_STATUSES, REVIEW_STATUS_LABELS } from '../../../lib/portfolioReview';
import { formatReviewDate } from '../../portfolio-review/lib/reviewProgress';
import { BOOKING_STATUS_LABEL, BOOKING_STATUS_TONE, DEFAULT_MENTOR_AVATAR } from '../../mentoring/lib/bookingStatus';
import {
  formatDateWib, INTERVIEW_WINDOW_LABELS, ORDER_PAID_STATUSES, orderCode, orderNextStep, orderStatusLabel, type OrderStepTone,
} from '../../../lib/orders';
import type { OrderDetail, OrderItem, ProductOffer } from '../../../types/commerce';
import { OFFER_ICON, OFFER_LABEL, productLabel, TONE_TEXT } from '../lib/orderDisplay';

// One order detail page for every kind of purchase (kit, Portfolio Review,
// mentoring): what was bought on the left, the transaction on the right.
// Reviews and bookings keep their own pages for the work itself; this page
// links there.

const TONE_BOX: Record<OrderStepTone, string> = {
  action: 'border-ld-violet/30 bg-ld-lilac/60',
  problem: 'border-red-200 bg-red-50',
  waiting: 'border-ld-frost bg-ld-cloud/60',
  done: 'border-emerald-200 bg-emerald-50',
  ended: 'border-ld-frost bg-ld-cloud/60',
};

const PAYMENT_STATUS_LABEL: Record<string, string> = {
  submitted: 'Dicek admin', paid: 'Dikonfirmasi', rejected: 'Ditolak', pending: 'Menunggu', expired: 'Kedaluwarsa', cancelled: 'Dibatalkan',
};

const Row: React.FC<{ label: string; children: React.ReactNode }> = ({ label, children }) => (
  <div className="flex flex-wrap justify-between gap-x-4 gap-y-0.5 py-2.5 border-t border-ld-frost first:border-t-0">
    <dt className="text-sm text-ld-slate">{label}</dt>
    <dd className="m-0 text-sm font-medium text-ld-onyx text-right">{children}</dd>
  </div>
);

const Rows: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <dl className="m-0 rounded-xl border border-ld-frost px-4 py-1.5">{children}</dl>
);

/** Both sides share this frame so the page reads as two matching panels. */
const Panel: React.FC<{ title: string; children: React.ReactNode }> = ({ title, children }) => (
  <section className="flex flex-col gap-4 min-w-0">
    <h2 className="m-0 text-sm font-semibold text-ld-onyx">{title}</h2>
    {children}
  </section>
);

// ---- left: the product ------------------------------------------------------

/**
 * What was bought, as one card for every kind: a thumbnail (kit cover) or the
 * offer icon, the type, name and one line under it, and an optional footer row
 * (the mentor). Details stay on the product page / review / booking.
 */
const ProductCard: React.FC<{
  offer: ProductOffer;
  title: React.ReactNode;
  subtitle?: React.ReactNode;
  image?: { url: string; alt: string } | null;
  footer?: React.ReactNode;
}> = ({ offer, title, subtitle, image, footer }) => {
  const Icon = OFFER_ICON[offer] ?? Package;
  return (
    <div className="rounded-xl border border-ld-frost bg-white overflow-hidden">
      <div className="flex items-start gap-3.5 p-4">
        {image ? (
          <img src={image.url} alt={image.alt} width={112} height={63} className="w-28 aspect-video shrink-0 rounded-lg object-cover bg-ld-cloud" />
        ) : (
          <span className="w-11 h-11 shrink-0 rounded-lg bg-ld-lilac text-ld-violet flex items-center justify-center" aria-hidden="true">
            <Icon size={20} />
          </span>
        )}
        <div className="min-w-0">
          <p className="m-0 mb-0.5 text-xs font-medium text-ld-slate">{OFFER_LABEL[offer] ?? 'Produk'}</p>
          <p className="m-0 font-ld-display text-base font-semibold tracking-[-0.01em] text-ld-onyx leading-snug">{title}</p>
          {subtitle && <p className="m-0 mt-0.5 text-sm text-ld-slate leading-relaxed line-clamp-2">{subtitle}</p>}
        </div>
      </div>
      {footer && <div className="px-4 py-3 border-t border-ld-frost">{footer}</div>}
    </div>
  );
};

const MentorFooter: React.FC<{ name: string; avatar: string | null }> = ({ name, avatar }) => (
  <ListItemPerson label="Mentor:" name={name} avatarUrl={avatar || DEFAULT_MENTOR_AVATAR} />
);

const Actions: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <div className="flex flex-wrap gap-2 max-sm:[&>*]:flex-1">{children}</div>
);

const DigitalProduct: React.FC<{ order: OrderDetail; item: Extract<OrderItem, { kind: 'digital' }> }> = ({ order, item }) => {
  const paid = ORDER_PAID_STATUSES.includes(order.status);
  const kitOpen = paid && item.kitSlug && !item.kitAvailableFrom;
  const access = item.kitSlug
    ? (item.kitAvailableFrom ? `Dibuka di Kit Saya mulai ${formatDateWib(item.kitAvailableFrom)}` : 'Dibuka di menu Kit Saya')
    : (order.snapshot.deliveryDate ? `Dikirim ke email paling lambat ${formatDateWib(order.snapshot.deliveryDate)}` : 'Dikirim ke email akunmu');
  return (
    <>
      <ProductCard
        offer={order.offer}
        title={productLabel(order)}
        subtitle={item.subheadline}
        image={item.cover}
        footer={<p className="m-0 text-sm text-ld-graphite">{access}</p>}
      />
      {(kitOpen || item.productSlug) && (
        <Actions>
          {kitOpen && <Link to={`/dashboard/kit/${item.kitSlug}`} className={LIST_ACTION_PRIMARY}>Buka kit</Link>}
          {item.productSlug && <Link to={`/produk/${item.productSlug}`} className={LIST_ACTION_NEUTRAL}>Lihat di katalog</Link>}
        </Actions>
      )}
    </>
  );
};

const ReviewProduct: React.FC<{ order: OrderDetail; item: Extract<OrderItem, { kind: 'portfolio_review' }> }> = ({ order, item }) => (
  <>
    <ProductCard
      offer={order.offer}
      title={item.projectTitle}
      subtitle={`Project QA Simulator ${item.appName}`}
      footer={<MentorFooter name={item.mentorName} avatar={item.mentorAvatar} />}
    />
    <Rows>
      <Row label="Status review">{REVIEW_STATUS_LABELS[item.reviewStatus]}</Row>
      {item.slaDueAt && (item.reviewStatus === 'submitted' || item.reviewStatus === 'in_review' || item.reviewStatus === 'revision_submitted') && (
        <Row label="Tenggat mentor">{formatReviewDate(item.slaDueAt, true)}</Row>
      )}
      {item.reviewedAt && <Row label="Direview">{formatReviewDate(item.reviewedAt, true)}</Row>}
    </Rows>
    <Actions>
      <Link to={`/dashboard/reviews/${item.reviewId}`} className={LIST_ACTION_PRIMARY}>
        {item.reviewedAt ? 'Lihat hasil review' : 'Buka review'}
      </Link>
    </Actions>
  </>
);

const BookingProduct: React.FC<{ order: OrderDetail; item: Extract<OrderItem, { kind: 'booking' }> }> = ({ order, item }) => {
  const { config } = useConfig();
  const topicLabel = (id: string) => config?.topics.find((t) => t.id === id)?.label ?? id;
  return (
    <>
      <ProductCard
        offer={order.offer}
        title={productLabel(order)}
        subtitle={item.topics.map(topicLabel).join(', ') || undefined}
        footer={<MentorFooter name={item.mentorName} avatar={item.mentorAvatar} />}
      />
      <Rows>
        <Row label="Jadwal">{formatDateLabel(parseDateId(item.date))} · {item.time} WIB</Row>
        <Row label="Status booking">
          <StatusBadge tone={BOOKING_STATUS_TONE[item.bookingStatus]}>{BOOKING_STATUS_LABEL[item.bookingStatus]}</StatusBadge>
        </Row>
        <Row label="Booking ID"><span className="uppercase">{item.bookingId}</span></Row>
      </Rows>
      {item.notes && (
        <div>
          <p className="m-0 mb-1 text-sm font-semibold text-ld-onyx">Catatan</p>
          <p className="m-0 text-sm text-ld-slate leading-relaxed whitespace-pre-line">{item.notes}</p>
        </div>
      )}
      <Actions>
        <Link to={`/dashboard/booking?booking=${encodeURIComponent(item.bookingId)}`} className={LIST_ACTION_PRIMARY}>Lihat booking</Link>
      </Actions>
    </>
  );
};

const ProductInfo: React.FC<{ order: OrderDetail }> = ({ order }) => {
  const item = order.item;
  if (item?.kind === 'digital') return <DigitalProduct order={order} item={item} />;
  if (item?.kind === 'portfolio_review') return <ReviewProduct order={order} item={item} />;
  if (item?.kind === 'booking') return <BookingProduct order={order} item={item} />;
  return (
    <>
      <ProductCard offer={order.offer} title={productLabel(order)} subtitle="Detail produk ini tidak tersedia lagi. Data transaksinya tetap tersimpan." />
    </>
  );
};

// ---- right: the transaction ---------------------------------------------------

const DONE_LABEL: Record<OrderItem['kind'], string> = { digital: 'Dikirim', portfolio_review: 'Selesai', booking: 'Sesi selesai' };

const TransactionInfo: React.FC<{ order: OrderDetail; token: string; onChange: (o: OrderDetail) => void }> = ({ order, token, onChange }) => {
  const step = orderNextStep(order);
  const item = order.item ?? null;
  const review = item?.kind === 'portfolio_review' ? item : null;
  const latest = order.payments[0] ?? null;
  const method = latest?.method?.name ?? (latest?.provider === 'mayar' ? 'Bayar online' : null) ?? review?.paymentMethodName ?? null;
  const unpaid = order.status === 'awaiting_payment' || order.status === 'payment_rejected';
  return (
    <>
      <p className={`m-0 rounded-xl border px-4 py-3 text-sm ${TONE_BOX[step.tone]} ${TONE_TEXT[step.tone]}`}>{step.text}</p>
      <Rows>
        <Row label="Kode pesanan">{orderCode(order.id)}</Row>
        <Row label="Status">{orderStatusLabel(order)}</Row>
        <Row label="Total">{formatRupiah(order.amount)}</Row>
        <Row label="Dipesan">{formatReviewDate(order.createdAt, true)}</Row>
        {order.snapshot.preorder && <Row label="Jenis">Pre-order</Row>}
        {order.details.interviewWindow && <Row label="Jadwal interview">{INTERVIEW_WINDOW_LABELS[order.details.interviewWindow]}</Row>}
        {unpaid && order.expiresAt && <Row label="Bayar sebelum">{formatReviewDate(order.expiresAt, true)}</Row>}
        {method && <Row label="Metode pembayaran">{method}</Row>}
        {review?.paymentSubmittedAt && !order.payments.length && <Row label="Bukti dikirim">{formatReviewDate(review.paymentSubmittedAt, true)}</Row>}
        {order.paidAt && <Row label={order.fulfillment === 'mentoring_booking' ? 'Dikonfirmasi' : 'Lunas'}>{formatReviewDate(order.paidAt, true)}</Row>}
        {order.fulfilledAt && <Row label={item ? DONE_LABEL[item.kind] : 'Selesai'}>{formatReviewDate(order.fulfilledAt, true)}</Row>}
        {order.cancelledAt && <Row label="Dibatalkan">{formatReviewDate(order.cancelledAt, true)}</Row>}
        {order.refundedAt && <Row label="Dana dikembalikan">{formatReviewDate(order.refundedAt, true)}</Row>}
      </Rows>
      {order.refundNote && <p className="m-0 text-sm text-ld-slate">Catatan pengembalian: {order.refundNote}</p>}

      {order.payments.length > 0 && (
        <div>
          <p className="m-0 mb-2 text-sm font-semibold text-ld-onyx">Riwayat pembayaran</p>
          <ul className="m-0 p-0 list-none flex flex-col gap-2">
            {order.payments.map((p) => (
              <li key={p.id} className="flex flex-wrap justify-between gap-x-3 text-sm text-ld-graphite">
                <span>{formatReviewDate(p.submittedAt ?? p.createdAt, true)} · {p.method?.name ?? (p.provider === 'mayar' ? 'Online' : 'Transfer')}</span>
                <span className={p.status === 'rejected' ? 'text-red-700' : 'text-ld-slate'}>
                  {PAYMENT_STATUS_LABEL[p.status] ?? p.status}{p.status === 'rejected' && p.rejectReason ? `: ${p.rejectReason}` : ''}
                </span>
              </li>
            ))}
          </ul>
        </div>
      )}

      {order.fulfillment === 'digital_delivery' && <OrderPaymentPanel order={order} token={token} onChange={onChange} />}
      {review && PAYMENT_UPLOAD_STATUSES.includes(review.reviewStatus) && (
        <Actions>
          <Link to={`/dashboard/reviews/${review.reviewId}`} className={LIST_ACTION_PRIMARY}>Bayar di halaman review</Link>
        </Actions>
      )}
    </>
  );
};

// ---- page ---------------------------------------------------------------------

const OrderDetailView: React.FC<{ id: string; token: string; backTo: string }> = ({ id, token, backTo }) => {
  const navigate = useNavigate();
  const [order, setOrder] = useState<OrderDetail | null>(null);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(() => {
    fetchOrder(id, token).then(setOrder).catch((err) => setError(err instanceof Error ? err.message : 'Gagal memuat pesanan.'));
  }, [id, token]);
  useEffect(load, [load]);
  // Pay / cancel answers carry no product info: keep the one we have.
  const update = useCallback((next: OrderDetail) => setOrder((prev) => ({ ...next, item: next.item ?? prev?.item ?? null })), []);

  if (error) return <p className="m-0 text-sm text-red-600">{error}</p>;
  if (!order) return <LoadingState label="Memuat pesanan…" />;
  return (
    <DashboardCard
      onBack={() => navigate(backTo)}
      eyebrow={`Pesanan ${orderCode(order.id)}`}
      title={productLabel(order)}
      badge={<OrderStatusChip status={order.status} fulfillment={order.fulfillment} />}
    >
      <div className="grid gap-8 lg:gap-10 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)]">
        <Panel title="Produk"><ProductInfo order={order} /></Panel>
        <Panel title="Transaksi"><TransactionInfo order={order} token={token} onChange={update} /></Panel>
      </div>
    </DashboardCard>
  );
};

export default OrderDetailView;
