// Content of the order service emails (every product except Portfolio Review,
// which keeps its own emails). Pure, unit tested; the layout is renderEmail.
import { FONT, escapeHtml } from './email/template.js';
import { b, callout, details, formatWib, h1, p, pill } from './portfolioReviewEmailContent.js';
import { formatRupiah } from '../../src/lib/portfolioReview.js';
import { formatDateWib, kitAccessText, orderCode } from '../../src/lib/orders.js';
import type { Order } from '../../src/types/commerce.js';

export type OrderEmailEvent = 'payment_confirmed' | 'payment_rejected' | 'refunded' | 'delivered';

export interface OrderEmailMessage {
  subject: string;
  preheader: string;
  bodyHtml: string;
  bodyText: string;
  ctaLabel: string;
  /** Absolute (delivery link) or a site path. */
  cta: string;
}

const e = escapeHtml;

function orderRows(order: Order): [string, string][] {
  const name = order.snapshot.variantLabel ? `${order.snapshot.productName} (${order.snapshot.variantLabel})` : order.snapshot.productName;
  return [
    ['Pesanan', e(orderCode(order.id))],
    ['Produk', e(name)],
    ['Total', e(formatRupiah(order.amount))],
  ];
}

export function orderEmailMessage(event: OrderEmailEvent, order: Order, extra: { deliveryUrl?: string | null; kitPage?: boolean } = {}): OrderEmailMessage {
  const product = order.snapshot.productName;
  const orderPath = `/dashboard/pesanan/${order.id}`;
  const wrap = (blocks: string[]) => `<div style="font-family:${FONT}">${blocks.join('\n')}</div>`;

  switch (event) {
    case 'payment_confirmed': {
      const when = order.snapshot.preorder && order.snapshot.deliveryDate
        ? `paling lambat ${formatDateWib(order.snapshot.deliveryDate)}`
        : 'dalam 1 hari kerja';
      const isDigital = order.fulfillment === 'digital_delivery';
      if (isDigital && order.snapshot.hasKit) {
        const access = kitAccessText(order.snapshot);
        return {
          subject: `Pembayaran ${product} dikonfirmasi`,
          preheader: access,
          bodyHtml: wrap([
            pill('success', 'Lunas'),
            h1('Pembayaranmu sudah kami terima'),
            p(`Terima kasih. ${e(access)} Login dengan akun yang kamu pakai saat membeli.`),
            details(orderRows(order)),
          ]),
          bodyText: [`Pembayaran ${product} dikonfirmasi.`, access, `Pesanan ${orderCode(order.id)}, total ${formatRupiah(order.amount)}.`].join('\n\n'),
          ctaLabel: 'Buka Kit Saya',
          cta: "/dashboard/kit",
        };
      }
      return {
        subject: `Pembayaran ${product} dikonfirmasi`,
        preheader: isDigital ? `Kit dikirim ke email ini ${when}.` : 'Pesananmu sedang diproses.',
        bodyHtml: wrap([
          pill('success', 'Lunas'),
          h1('Pembayaranmu sudah kami terima'),
          p(isDigital ? `Terima kasih. ${b(product)} akan dikirim ke email ini ${e(when)}.` : `Terima kasih. ${b(product)} sedang kami proses.`),
          details(orderRows(order)),
        ]),
        bodyText: [`Pembayaran ${product} dikonfirmasi.`, isDigital ? `Dikirim ke email ini ${when}.` : 'Pesananmu sedang diproses.', `Pesanan ${orderCode(order.id)}, total ${formatRupiah(order.amount)}.`].join('\n\n'),
        ctaLabel: 'Lihat pesanan',
        cta: orderPath,
      };
    }
    case 'payment_rejected':
      return {
        subject: `Bukti transfer ${product} belum bisa dikonfirmasi`,
        preheader: 'Upload ulang bukti yang benar dalam 48 jam.',
        bodyHtml: wrap([
          pill('warning', 'Bukti ditolak'),
          h1('Bukti transfermu belum bisa dikonfirmasi'),
          callout('warning', 'Alasan', e(order.rejectReason ?? '-')),
          p(`Upload ulang bukti yang benar sebelum ${b(formatWib(order.expiresAt))}. Setelah itu pesanan kedaluwarsa.`),
          details(orderRows(order)),
        ]),
        bodyText: [`Bukti transfer ${product} belum bisa dikonfirmasi.`, `Alasan: ${order.rejectReason ?? '-'}`, `Upload ulang sebelum ${formatWib(order.expiresAt)}.`].join('\n\n'),
        ctaLabel: 'Upload ulang bukti',
        cta: orderPath,
      };
    case 'refunded':
      return {
        subject: `Dana ${product} sudah dikembalikan`,
        preheader: 'Pengembalian dana pesananmu sudah kami catat.',
        bodyHtml: wrap([
          pill('brand', 'Dana dikembalikan'),
          h1('Dana pesananmu sudah dikembalikan'),
          p(`Kami sudah mengembalikan ${b(formatRupiah(order.amount))} untuk ${b(product)}.`),
          ...(order.refundNote ? [callout('brand', 'Catatan', e(order.refundNote))] : []),
          details(orderRows(order)),
        ]),
        bodyText: [`Dana ${formatRupiah(order.amount)} untuk ${product} sudah dikembalikan.`, order.refundNote ?? ''].filter(Boolean).join('\n\n'),
        ctaLabel: 'Lihat pesanan',
        cta: orderPath,
      };
    case 'delivered':
      return {
        subject: `${product} kamu sudah siap`,
        preheader: 'Buka link di email ini untuk mengakses isinya.',
        bodyHtml: wrap([
          pill('success', 'Dikirim'),
          h1(`${product} kamu sudah siap`),
          p(extra.kitPage
            ? 'Buka tombol di bawah, lalu login dengan akun Google yang kamu pakai saat membeli. Isinya hanya bisa dibuka dari akunmu.'
            : 'Buka tombol di bawah untuk mengakses isinya. Link ini untuk kamu pribadi, jangan dibagikan.'),
          details(orderRows(order)),
        ]),
        bodyText: [`${product} kamu sudah siap.`, extra.deliveryUrl ? `Buka: ${extra.deliveryUrl}` : ''].filter(Boolean).join('\n\n'),
        ctaLabel: 'Buka kit',
        cta: extra.deliveryUrl ?? orderPath,
      };
  }
}
