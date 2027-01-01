import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Package } from 'lucide-react';
import { useAdminAuthStore } from '../../store/useAdminAuthStore';
import DashboardCard from '../admin/components/shared/DashboardCard';
import ListItemCard from '../admin/components/shared/ListItemCard';
import { LIST_ACTION_NEUTRAL, LIST_ACTION_PRIMARY } from '../admin/components/shared/DashboardCardHeader';
import { OrdersIcon } from '../../components/illustration/ProductIcons';
import OrderStatusChip from './components/OrderStatusChip';
import EmptyState from '../admin/components/shared/EmptyState';
import EmptyInboxIllustration from '../../components/illustration/EmptyInboxIllustration';
import { useActiveProduct } from './hooks/useActiveProducts';
import OrderDetailView from './components/OrderDetailView';
import OrderIconTile from './components/OrderIconTile';
import { OFFER_ICON, productLabel, TONE_TEXT } from './lib/orderDisplay';
import { fetchMyOrders, fetchOrder } from './lib/ordersApi';
import { myOrdersCache, orderDetailCache, orderDetailKey } from './lib/orderCache';
import { ListItemCardSkeleton } from '../admin/components/shared/DashboardSkeletons';
import { formatRupiah } from '../../lib/portfolioReview';
import { formatReviewDate } from '../portfolio-review/lib/reviewProgress';
import { orderCode, orderNextStep } from '../../lib/orders';
import type { Order } from '../../types/commerce';

// Pesanan: every order the account made, any product (kit, Portfolio Review,
// mentoring). Every row opens the same detail page (components/OrderDetailView):
// product on the left, transaction on the right.

const BASE = '/dashboard/pesanan';

/** "Bayar sekarang" goes where the payment happens: the review page for reviews, else the order detail. */
const payHref = (o: Order) => (o.refType === 'portfolio_review' && o.refId ? `/dashboard/reviews/${o.refId}` : `${BASE}/${o.id}`);

/** Same row as Booking Saya (ListItemCard): header with code, status and order date, then product, price and next step. */
const OrderRow: React.FC<{ order: Order; token: string }> = ({ order, token }) => {
  // Start loading the detail when the pointer or focus reaches the button, so it usually opens at once.
  const warm = () => orderDetailCache.prefetch(orderDetailKey(token, order.id), () => fetchOrder(order.id, token), 'Gagal memuat pesanan.');
  const step = orderNextStep(order);
  const Icon = OFFER_ICON[order.offer] ?? Package;
  // A digital order waiting for the buyer's transfer gets a clear call to pay; everything else just opens.
  const toPay = order.fulfillment !== 'mentoring_booking' && (step.tone === 'action' || step.tone === 'problem');
  const subtitle = [formatRupiah(order.amount), order.snapshot.preorder ? 'Pre-order' : null].filter(Boolean).join(' · ');
  return (
    <ListItemCard
      icon={<Icon size={14} />}
      code={orderCode(order.id)}
      status={<OrderStatusChip status={order.status} fulfillment={order.fulfillment} />}
      meta={formatReviewDate(order.createdAt)}
      leading={<OrderIconTile offer={order.offer} size="sm" />}
      title={productLabel(order)}
      subtitle={subtitle}
      footer={<p className={`m-0 text-[13px] leading-snug ${TONE_TEXT[step.tone]}`}>{step.text}</p>}
      actions={(
        <>
          <Link to={`${BASE}/${order.id}`} onMouseEnter={warm} onFocus={warm} onTouchStart={warm} className={LIST_ACTION_NEUTRAL}>Lihat Detail</Link>
          {toPay && <Link to={payHref(order)} className={LIST_ACTION_PRIMARY}>Bayar sekarang</Link>}
        </>
      )}
    />
  );
};

const OrderList: React.FC<{ token: string }> = ({ token }) => {
  // Cached (orderCache): a revisit renders at once and refreshes in the background.
  const entry = myOrdersCache.useEntry(token, () => fetchMyOrders(token), 'Gagal memuat pesanan.');
  const orders = entry.value ?? null;
  // Suggest the kit only while it is on sale.
  const kit = useActiveProduct('interview-kit');

  if (!orders && !entry.error) return <ListItemCardSkeleton label="Memuat pesanan" />;
  return (
    <DashboardCard icon={<OrdersIcon size={44} />} eyebrow="Pembelian kamu" title="Pesanan" actions={orders ? <span className="text-sm text-ld-slate">{orders.length} pesanan</span> : undefined}>
      {!orders && entry.error && <p className="m-0 text-sm text-red-600">{entry.error}</p>}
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
        <div className="flex flex-col gap-3">
          {orders.map((o) => <OrderRow key={o.id} order={o} token={token} />)}
        </div>
      )}
    </DashboardCard>
  );
};

const OrdersDashboardTab: React.FC = () => {
  const token = useAdminAuthStore((s) => s.token);
  const location = useLocation();
  const id = location.pathname.replace(/^\/dashboard\/pesanan\/?/, '').split('/')[0] || null;
  if (!token) return null;
  return id ? <OrderDetailView id={id} token={token} backTo={BASE} /> : <OrderList token={token} />;
};

export default OrdersDashboardTab;
