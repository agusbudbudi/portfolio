import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useSnackbarStore } from '../../../store/useSnackbarStore';
import { confirmAction } from '../../../store/useConfirmStore';
import { CARD_ACTION_DANGER } from '../../admin/components/shared/DashboardCardHeader';
import ManualTransferForm from './ManualTransferForm';
import { cancelOrder, fetchPaymentMethods, uploadOrderProof } from '../lib/ordersApi';
import { formatReviewDate } from '../../portfolio-review/lib/reviewProgress';
import { ORDER_CANCELLABLE_STATUSES, ORDER_UPLOAD_STATUSES } from '../../../lib/orders';
import { track } from '../../../lib/analytics';
import type { OrderDetail } from '../../../types/commerce';
import type { ReviewPaymentMethod } from '../../../types/portfolioReview';

// Pay an order by manual transfer, or cancel it. One place for every product
// (kit page and Pesanan detail); an online checkout tab joins here later.

const errorText = (err: unknown, fallback: string) => (err instanceof Error && err.message ? err.message : fallback);

interface Props {
  order: OrderDetail;
  token: string;
  onChange: (order: OrderDetail) => void;
  /** Narrow card (product page): cancel becomes a quiet text button under `footer`. */
  compact?: boolean;
  /** Extra actions shown above the cancel action (e.g. "Lihat di Pesanan"). */
  footer?: React.ReactNode;
}

const OrderPaymentPanel: React.FC<Props> = ({ order, token, onChange, compact = false, footer }) => {
  const showSnackbar = useSnackbarStore((s) => s.show);
  const [methods, setMethods] = useState<ReviewPaymentMethod[] | null>(null);
  const canUpload = ORDER_UPLOAD_STATUSES.includes(order.status);
  const canCancel = ORDER_CANCELLABLE_STATUSES.includes(order.status);

  useEffect(() => {
    if (!canUpload) return;
    fetchPaymentMethods(token).then(setMethods).catch(() => setMethods([]));
  }, [canUpload, token]);

  const submit = async (methodId: string, file: File, sender: string) => {
    try {
      const updated = await uploadOrderProof(order.id, methodId, file, sender, token);
      track('order_payment_uploaded', { product_id: order.productId, offer: order.offer, attempt: updated.payments.length });
      showSnackbar('Bukti transfer terkirim. Admin akan mengecek dalam 12 jam.', 'success');
      onChange(updated);
    } catch (err) {
      showSnackbar(errorText(err, 'Gagal mengunggah bukti.'), 'error');
    }
  };

  const cancel = async () => {
    const sentProof = order.status === 'payment_submitted';
    if (!(await confirmAction({
      title: 'Batalkan pesanan?',
      description: sentProof
        ? 'Bukti transfermu sudah terkirim. Setelah dibatalkan, admin mengembalikan danamu penuh ke rekening pengirim.'
        : 'Pesanan dibatalkan dan kamu bisa membuat pesanan baru kapan saja.',
      confirmLabel: 'Ya, batalkan',
    }))) return;
    try {
      onChange(await cancelOrder(order.id, token));
      showSnackbar('Pesanan dibatalkan.', 'success');
    } catch (err) {
      showSnackbar(errorText(err, 'Gagal membatalkan.'), 'error');
    }
  };

  if (!canUpload && !canCancel) return footer ? <>{footer}</> : null;
  return (
    <div className="flex flex-col gap-4">
      {order.status === 'payment_rejected' && (
        <p role="alert" className="m-0 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
          Bukti sebelumnya ditolak: {order.rejectReason}. Upload ulang bukti yang benar.
        </p>
      )}
      {canUpload && methods === null && <p className="m-0 text-sm text-ld-fog">Memuat metode pembayaran…</p>}
      {canUpload && methods !== null && methods.length === 0 && (
        <p className="m-0 text-sm text-ld-slate">Metode pembayaran belum tersedia. Hubungi admin Mentor.QA.</p>
      )}
      {canUpload && methods !== null && methods.length > 0 && (
        <ManualTransferForm
          methods={methods}
          price={order.amount}
          onSubmit={submit}
          intro={<>Transfer lalu upload bukti sebelum {order.expiresAt ? formatReviewDate(order.expiresAt, true) : '48 jam'}. Admin mengecek dalam 12 jam.</>}
          footnote={<>
            Pesanan bisa dibatalkan sebelum pembayaran dikonfirmasi. Kalau kamu sudah transfer, dana dikembalikan penuh.{' '}
            <Link to="/syarat-ketentuan#pembatalan" target="_blank" rel="noopener noreferrer" className="text-ld-violet">Aturan pembatalan</Link>
          </>}
        />
      )}
      {footer}
      {canCancel && (compact ? (
        <button
          type="button"
          onClick={cancel}
          className="self-center p-1 border-none bg-transparent text-[13px] font-medium text-ld-slate cursor-pointer hover:text-red-600 hover:underline underline-offset-2"
        >
          Batalkan pesanan
        </button>
      ) : (
        <div className="flex pt-4 border-t border-ld-frost">
          <button type="button" className={`${CARD_ACTION_DANGER} justify-center w-full sm:w-auto`} onClick={cancel}>Batalkan pesanan</button>
        </div>
      ))}
    </div>
  );
};

export default OrderPaymentPanel;
