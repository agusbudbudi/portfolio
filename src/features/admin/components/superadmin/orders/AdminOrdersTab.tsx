import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Download } from 'lucide-react';
import { Link } from 'react-router-dom';
import LoadingState from '../../../../../components/common/LoadingState';
import Select from '../../../../../components/common/Select';
import SideDrawer from '../../../../../components/common/SideDrawer';
import { useAdminAuthStore } from '../../../../../store/useAdminAuthStore';
import { useSnackbarStore } from '../../../../../store/useSnackbarStore';
import { confirmAction } from '../../../../../store/useConfirmStore';
import { usePagination } from '../../../../../hooks/usePagination';
import { ADMIN_BTN_PRIMARY, ADMIN_BTN_SECONDARY, ADMIN_CARD, ADMIN_CARD_BODY, ADMIN_CARD_HEADER, ADMIN_INPUT_SM } from '../../shared/adminCard';
import FormField from '../../shared/FormField';
import Pagination from '../../shared/Pagination';
import OrderStatusChip from '../../../../orders/components/OrderStatusChip';
import { adminOrderAction, fetchAdminOrder, fetchAdminOrders, fetchOrderProof, type AdminOrderAction } from '../../../../orders/lib/ordersApi';
import { downloadPaymentProof, type PaymentProofFile } from '../../../../portfolio-review/lib/portfolioReviewApi';
import { formatRupiah, PAYMENT_CHOICE_LABELS } from '../../../../../lib/portfolioReview';
import { INTERVIEW_WINDOW_LABELS, ORDER_STATUS_LABELS, ORDER_STATUSES, orderCode } from '../../../../../lib/orders';
import type { AdminOrder, OrderDetail, OrderStatus } from '../../../../../types/commerce';
import type { PaymentMethodKind } from '../../../../../types/portfolioReview';

// Admin › Penjualan › Pesanan: every order of every product. Manual-transfer
// orders are checked here (confirm, reject, refund, deliver); Portfolio Review
// orders are listed for the overview but managed in the Review Portfolio menu.

const TH = 'px-4 py-3 text-xs font-medium text-ld-steel whitespace-nowrap';
const TD = 'px-4 py-3 align-top text-sm';
const SECTION = 'flex flex-col gap-2 rounded-xl border border-ld-frost p-4';
const SECTION_TITLE = 'm-0 text-xs font-semibold uppercase tracking-wider text-ld-steel';

const formatDate = (iso: string | null) =>
  iso ? new Date(iso).toLocaleString('id-ID', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit', timeZone: 'Asia/Jakarta' }) : '-';

const errorText = (err: unknown, fallback: string) => (err instanceof Error && err.message ? err.message : fallback);

const productLabel = (o: AdminOrder | OrderDetail) => (o.snapshot.variantLabel ? `${o.snapshot.productName} · ${o.snapshot.variantLabel}` : o.snapshot.productName);

const OrderDrawerBody: React.FC<{ order: OrderDetail; token: string; onChanged: (o: OrderDetail) => void }> = ({ order, token, onChanged }) => {
  const showSnackbar = useSnackbarStore((s) => s.show);
  const latest = order.payments[0] ?? null;
  const [proof, setProof] = useState<PaymentProofFile | null>(null);
  const [proofError, setProofError] = useState(false);
  const [reason, setReason] = useState('');
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState<AdminOrderAction | null>(null);
  const managedElsewhere = order.fulfillment !== 'digital_delivery';

  useEffect(() => {
    if (!latest?.hasProof) return;
    let cancelled = false;
    setProof(null); setProofError(false);
    fetchOrderProof(order.id, latest.id, token).then((f) => { if (!cancelled) setProof(f); }).catch(() => { if (!cancelled) setProofError(true); });
    return () => { cancelled = true; };
  }, [order.id, latest?.id, latest?.hasProof, token]);

  const act = async (action: AdminOrderAction, payload: { reason?: string; note?: string } = {}, confirm?: { title: string; description: string; confirmLabel: string }) => {
    if (confirm && !(await confirmAction(confirm))) return;
    setBusy(action);
    try {
      onChanged(await adminOrderAction(order.id, action, token, payload));
      showSnackbar({ confirm: 'Pembayaran dikonfirmasi.', reject: 'Bukti ditolak, pembeli diberi tahu.', refund: 'Pengembalian dana dicatat.', deliver: 'Kit dikirim ke email pembeli.' }[action], 'success');
    } catch (err) {
      showSnackbar(errorText(err, 'Aksi gagal.'), 'error');
    } finally {
      setBusy(null);
    }
  };

  const canRefund = !managedElsewhere && ['payment_submitted', 'paid', 'fulfilled', 'cancelled'].includes(order.status);
  return (
    <div className="flex flex-col gap-4">
      <div className={SECTION}>
        <dl className="m-0 grid grid-cols-[auto_1fr] gap-x-4 gap-y-1.5 text-[13px]">
          <dt className="text-ld-slate">Pesanan</dt><dd className="m-0 text-ld-onyx">{orderCode(order.id)} <span className="text-ld-fog">({order.id})</span></dd>
          <dt className="text-ld-slate">Produk</dt><dd className="m-0 text-ld-onyx">{productLabel(order)}</dd>
          <dt className="text-ld-slate">Total</dt><dd className="m-0 text-ld-onyx">{formatRupiah(order.amount)}{order.snapshot.preorder ? ' · pre-order' : ''}</dd>
          <dt className="text-ld-slate">Status</dt><dd className="m-0"><OrderStatusChip status={order.status} fulfillment={order.fulfillment} /></dd>
          {order.details.interviewWindow && <><dt className="text-ld-slate">Interview</dt><dd className="m-0 text-ld-onyx">{INTERVIEW_WINDOW_LABELS[order.details.interviewWindow]}</dd></>}
          <dt className="text-ld-slate">Dibuat</dt><dd className="m-0 text-ld-onyx">{formatDate(order.createdAt)}</dd>
          {order.expiresAt && <><dt className="text-ld-slate">Batas bayar</dt><dd className="m-0 text-ld-onyx">{formatDate(order.expiresAt)}</dd></>}
          {order.paidAt && <><dt className="text-ld-slate">Lunas</dt><dd className="m-0 text-ld-onyx">{formatDate(order.paidAt)}</dd></>}
          {order.fulfilledAt && <><dt className="text-ld-slate">Dikirim</dt><dd className="m-0 text-ld-onyx">{formatDate(order.fulfilledAt)}</dd></>}
          {order.refundedAt && <><dt className="text-ld-slate">Refund</dt><dd className="m-0 text-ld-onyx">{formatDate(order.refundedAt)} · {order.refundNote}</dd></>}
        </dl>
        {order.status === 'cancelled' && order.payments.some((p) => p.status === 'submitted') && (
          <p className="m-0 rounded-lg bg-amber-50 px-3 py-2 text-xs text-amber-800">Dibatalkan setelah bukti transfer dikirim: kembalikan dana, lalu catat di bawah.</p>
        )}
      </div>

      {managedElsewhere && (order.fulfillment === 'mentoring_booking' ? (
        <p className="m-0 rounded-lg bg-ld-cloud px-3 py-2 text-[13px] text-ld-slate">
          Booking mentoring dikelola di menu Bookings (jadwal, mentor, status). Booking {order.refId}.{' '}
          <Link to="/dashboard/bookings" className="font-medium text-ld-violet">Buka Bookings</Link>
        </p>
      ) : (
        <p className="m-0 rounded-lg bg-ld-cloud px-3 py-2 text-[13px] text-ld-slate">
          Pesanan Review Portfolio dikelola di menu Review Portfolio (pembayaran, mentor, tenggat).{' '}
          {order.refId && <Link to={`/dashboard/portfolio-reviews?review=${order.refId}`} className="font-medium text-ld-violet">Buka review</Link>}
        </p>
      ))}

      {latest?.hasProof && (
        <div className={SECTION}>
          <p className={SECTION_TITLE}>Bukti transfer terakhir</p>
          {proofError && <p className="m-0 text-xs text-red-600">Gagal memuat bukti.</p>}
          {!proof && !proofError && <div className="h-40 rounded-lg bg-ld-cloud animate-pulse" aria-label="Memuat bukti" />}
          {proof?.previewUrl && <img src={proof.previewUrl} alt={`Bukti transfer dari ${latest.sender ?? 'pembeli'}`} className="block w-full max-h-80 object-contain rounded-lg border border-ld-frost bg-ld-cloud" />}
          {proof && !proof.isImage && <p className="m-0 rounded-lg bg-ld-cloud px-3 py-2 text-xs text-ld-slate">Bukti berupa PDF. Unduh untuk membukanya.</p>}
          <dl className="m-0 grid grid-cols-[auto_1fr] gap-x-4 gap-y-1.5 text-[13px]">
            <dt className="text-ld-slate">Pengirim</dt><dd className="m-0 text-ld-onyx break-words">{latest.sender}</dd>
            {latest.method && <><dt className="text-ld-slate">Metode</dt><dd className="m-0 text-ld-onyx">{latest.method.name} <span className="text-ld-slate">({PAYMENT_CHOICE_LABELS[latest.method.kind as PaymentMethodKind] ?? latest.method.kind})</span></dd></>}
            <dt className="text-ld-slate">Diunggah</dt><dd className="m-0 text-ld-onyx">{formatDate(latest.submittedAt)}</dd>
          </dl>
          {proof && (
            <button type="button" onClick={() => downloadPaymentProof(proof)} className={`${ADMIN_BTN_SECONDARY} mt-1 inline-flex items-center justify-center gap-1.5`}>
              <Download size={14} aria-hidden="true" />Unduh file asli
            </button>
          )}
          {order.payments.length > 1 && <p className="m-0 text-xs text-ld-slate">{order.payments.length - 1} percobaan sebelumnya ditolak.</p>}
        </div>
      )}

      {!managedElsewhere && order.status === 'payment_submitted' && (
        <div className={`${SECTION} bg-amber-50/40`}>
          <p className={SECTION_TITLE}>Konfirmasi pembayaran</p>
          <p className="m-0 text-xs leading-relaxed text-ld-slate">Cocokkan nominal {formatRupiah(order.amount)} dan nama pengirim dengan mutasi rekening.</p>
          <button type="button" className={ADMIN_BTN_PRIMARY} disabled={busy !== null} onClick={() => act('confirm')}>{busy === 'confirm' ? 'Menyimpan…' : 'Konfirmasi pembayaran'}</button>
          <FormField label="Alasan penolakan" className="mt-2">
            <input value={reason} onChange={(e) => setReason(e.target.value)} maxLength={300} placeholder="Contoh: nominal tidak sesuai" className={ADMIN_INPUT_SM} />
          </FormField>
          <button type="button" className={ADMIN_BTN_SECONDARY} disabled={busy !== null || reason.trim().length < 3} onClick={() => act('reject', { reason })}>Tolak bukti</button>
        </div>
      )}

      {!managedElsewhere && order.status === 'paid' && order.fulfillment === 'digital_delivery' && (
        <div className={SECTION}>
          <p className={SECTION_TITLE}>Kirim produk</p>
          <p className="m-0 text-xs leading-relaxed text-ld-slate">Mengirim email berisi link pengiriman dari menu Produk ke pembeli, lalu menandai pesanan selesai.</p>
          <button
            type="button"
            className={ADMIN_BTN_PRIMARY}
            disabled={busy !== null}
            onClick={() => act('deliver', {}, { title: 'Kirim ke pembeli?', description: `Email berisi link ${order.snapshot.productName} dikirim ke pembeli.`, confirmLabel: 'Kirim' })}
          >
            {busy === 'deliver' ? 'Mengirim…' : 'Kirim lewat email'}
          </button>
        </div>
      )}

      {canRefund && (
        <div className={SECTION}>
          <p className={SECTION_TITLE}>Catat pengembalian dana</p>
          <p className="m-0 text-xs leading-relaxed text-ld-slate">Transfer balik dana secara manual dulu, lalu catat di sini. Akses produk dicabut dan pembeli diberi tahu.</p>
          <FormField label="Catatan refund">
            <input value={note} onChange={(e) => setNote(e.target.value)} maxLength={300} placeholder="Contoh: ditransfer ke BCA a.n. pengirim, 12 Jan" className={ADMIN_INPUT_SM} />
          </FormField>
          <button
            type="button"
            className={ADMIN_BTN_SECONDARY}
            disabled={busy !== null || note.trim().length < 3}
            onClick={() => act('refund', { note }, { title: 'Catat refund?', description: `Pesanan ${orderCode(order.id)} ditandai dana dikembalikan (${formatRupiah(order.amount)}).`, confirmLabel: 'Catat refund' })}
          >
            Catat refund
          </button>
        </div>
      )}
    </div>
  );
};

const AdminOrdersTab: React.FC = () => {
  const token = useAdminAuthStore((s) => s.token);
  const showSnackbar = useSnackbarStore((s) => s.show);
  const [orders, setOrders] = useState<AdminOrder[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [product, setProduct] = useState('');
  const [status, setStatus] = useState<OrderStatus | ''>('');
  const [openId, setOpenId] = useState<string | null>(null);
  const [detail, setDetail] = useState<OrderDetail | null>(null);

  const load = useCallback(() => {
    if (!token) return;
    fetchAdminOrders(token).then(setOrders).catch((err) => setError(errorText(err, 'Gagal memuat pesanan.')));
  }, [token]);
  useEffect(load, [load]);

  useEffect(() => {
    if (!openId || !token) return;
    fetchAdminOrder(openId, token).then(setDetail).catch((err) => showSnackbar(errorText(err, 'Gagal memuat pesanan.'), 'error'));
  }, [openId, token, showSnackbar]);
  const open = (id: string | null) => { setDetail(null); setOpenId(id); };

  const products = useMemo(() => [...new Map((orders ?? []).map((o) => [o.productId, o.snapshot.productName])).entries()], [orders]);
  const visible = useMemo(
    () => (orders ?? []).filter((o) => (!product || o.productId === product) && (!status || o.status === status)),
    [orders, product, status],
  );
  const toCheck = (orders ?? []).filter((o) => o.status === 'payment_submitted' && o.fulfillment === 'digital_delivery').length;
  const { page, setPage, totalPages, pageItems, pageSize } = usePagination(visible);

  if (!token) return null;
  return (
    <div className={ADMIN_CARD}>
      <div className={`${ADMIN_CARD_HEADER} flex-wrap`}>
        <div className="flex-1 min-w-[200px]">
          <h2 className="m-0 text-base font-semibold text-ld-onyx">Pesanan</h2>
          <p className="m-0 text-xs text-ld-slate">Semua produk.{orders ? (toCheck > 0 ? ` ${toCheck} bukti transfer menunggu dicek.` : ' Tidak ada bukti yang menunggu.') : ''}</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <div className="w-48"><Select className={ADMIN_INPUT_SM} aria-label="Filter produk" value={product} onChange={setProduct} options={[{ value: '', label: 'Semua produk' }, ...products.map(([id, name]) => ({ value: id, label: name }))]} /></div>
          <div className="w-48"><Select className={ADMIN_INPUT_SM} aria-label="Filter status" value={status} onChange={(v) => setStatus(v as OrderStatus | '')} options={[{ value: '', label: 'Semua status' }, ...ORDER_STATUSES.map((s) => ({ value: s, label: ORDER_STATUS_LABELS[s] }))]} /></div>
        </div>
      </div>
      <div className={ADMIN_CARD_BODY}>
        {!orders && !error && <LoadingState label="Memuat pesanan…" />}
        {error && <p className="m-0 text-sm text-red-600">{error}</p>}
        {orders && visible.length === 0 && <p className="m-0 text-sm text-ld-slate">Belum ada pesanan.</p>}
        {orders && visible.length > 0 && (
          <div className="overflow-x-auto -mx-4 md:-mx-6">
            <table className="w-full border-collapse text-left">
              <thead className="border-b border-ld-frost bg-ld-cloud/50">
                <tr><th className={TH}>Pesanan</th><th className={TH}>Pembeli</th><th className={TH}>Produk</th><th className={TH}>Total</th><th className={TH}>Status</th><th className={TH}>Dibuat</th></tr>
              </thead>
              <tbody>
                {pageItems.map((o) => (
                  <tr key={o.id} className="border-b border-ld-frost/70 last:border-0 hover:bg-ld-cloud/40 cursor-pointer" onClick={() => open(o.id)}>
                    <td className={TD}><button type="button" className="p-0 border-none bg-transparent text-ld-violet font-medium cursor-pointer" onClick={(e) => { e.stopPropagation(); open(o.id); }}>{orderCode(o.id)}</button></td>
                    <td className={TD}><span className="block text-ld-onyx">{o.buyerName}</span><span className="block text-xs text-ld-slate">{o.buyerEmail}</span></td>
                    <td className={TD}>{productLabel(o)}</td>
                    <td className={`${TD} tabular-nums`}>{formatRupiah(o.amount)}</td>
                    <td className={TD}><OrderStatusChip status={o.status} fulfillment={o.fulfillment} /></td>
                    <td className={`${TD} whitespace-nowrap text-ld-slate`}>{formatDate(o.createdAt)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        <Pagination page={page} totalPages={totalPages} onPageChange={setPage} pageSize={pageSize} totalItems={visible.length} />
      </div>

      <SideDrawer open={!!openId} onClose={() => open(null)} title={detail ? productLabel(detail) : 'Pesanan'} eyebrow={detail ? `Pesanan ${orderCode(detail.id)}` : undefined}>
        {!detail && <LoadingState label="Memuat…" />}
        {detail && token && (
          <OrderDrawerBody
            order={detail}
            token={token}
            onChanged={(o) => { setDetail(o); load(); }}
          />
        )}
      </SideDrawer>
    </div>
  );
};

export default AdminOrdersTab;
