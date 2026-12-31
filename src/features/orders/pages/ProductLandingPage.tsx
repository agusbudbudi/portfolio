import React, { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowRight, Info, Loader2 } from 'lucide-react';
import LandingFaqSection from '../../faq/components/LandingFaqSection';
import { FAQ_LANDINGS, type FaqLanding } from '../../../types/faq';
import { GlassCareerIcon, GlassChatIcon, GlassChecklistIcon, GlassSimulatorIcon } from '../../../components/illustration/GlassProgramIcons';
import { CARD_ACTION_SECONDARY } from '../../admin/components/shared/DashboardCardHeader';
import LoadingState from '../../../components/common/LoadingState';
import HeroBadge from '../../../components/common/HeroBadge';
import { useAdminAuthStore } from '../../../store/useAdminAuthStore';
import { useSnackbarStore } from '../../../store/useSnackbarStore';
import GoogleSignInButton from '../../../components/common/GoogleSignInButton';
import { OrdersIcon } from '../../../components/illustration/ProductIcons';
import { useOfferViewed } from '../../../hooks/useOfferViewed';
import { track } from '../../../lib/analytics';
import { formatRupiah } from '../../../lib/portfolioReview';
import { formatDateWib, INTERVIEW_WINDOW_LABELS, ORDER_UPLOAD_STATUSES, orderCode, orderNextStep } from '../../../lib/orders';
import OrderStatusChip from '../components/OrderStatusChip';
import OrderPaymentPanel from '../components/OrderPaymentPanel';
import { createOrder, fetchOrderForProduct, fetchProduct, type ProductPage } from '../lib/ordersApi';
import type { InterviewWindow, OrderDetail } from '../../../types/commerce';

// Public page of a product sold through orders (first: the interview kit).
// Every word comes from the product row (Admin › Produk), so copy, price,
// sample and FAQ change without a deploy. The order card handles the whole
// purchase: login (stays on this page), order, transfer proof, status.

const CARD = 'rounded-2xl border border-ld-frost bg-white';
const PRIMARY_BTN = 'w-full inline-flex items-center justify-center gap-2 h-12 px-5 rounded-xl bg-ld-midnight text-white text-[15px] font-semibold border-none cursor-pointer hover:bg-ld-onyx disabled:opacity-60 disabled:cursor-not-allowed';

/** Icons for the "Yang kamu dapat" cards, in order (interview, project, templates, story). */
const INCLUDE_ICONS = [GlassChatIcon, GlassSimulatorIcon, GlassChecklistIcon, GlassCareerIcon];

/** FAQ comes from Admin › Content › FAQ when the product id is a FAQ landing. */
const isFaqLanding = (id: string): id is FaqLanding => (FAQ_LANDINGS as readonly string[]).includes(id);

const errorText = (err: unknown, fallback: string) => (err instanceof Error && err.message ? err.message : fallback);

const OrderCard: React.FC<{ product: ProductPage }> = ({ product }) => {
  const token = useAdminAuthStore((s) => s.token);
  const showSnackbar = useSnackbarStore((s) => s.show);
  const [order, setOrder] = useState<OrderDetail | null | undefined>(token ? undefined : null);
  const [askLogin, setAskLogin] = useState(false);
  const [interviewWindow, setInterviewWindow] = useState<InterviewWindow | null>(null);
  const [busy, setBusy] = useState(false);
  const offerRef = useOfferViewed<HTMLDivElement>(product.offer, 'product_page', { product_id: product.id, state: product.saleState });

  useEffect(() => {
    if (!token) { setOrder(null); return; }
    let cancelled = false;
    fetchOrderForProduct(product.id, token).then((o) => { if (!cancelled) setOrder(o); }).catch(() => { if (!cancelled) setOrder(null); });
    return () => { cancelled = true; };
  }, [token, product.id]);

  const place = useCallback(async () => {
    if (!token) { setAskLogin(true); return; }
    setBusy(true);
    try {
      const created = await createOrder({ productId: product.id, interviewWindow: interviewWindow ?? undefined, source: 'product_page' }, token);
      setOrder(created);
      track('order_cta_clicked', { product_id: product.id, offer: product.offer, preorder: product.saleState === 'preorder' });
    } catch (err) {
      showSnackbar(errorText(err, 'Gagal membuat pesanan.'), 'error');
      // Someone already has one (other tab): show it.
      fetchOrderForProduct(product.id, token).then(setOrder).catch(() => {});
    } finally {
      setBusy(false);
    }
  }, [token, product.id, product.offer, product.saleState, interviewWindow, showSnackbar]);

  const open = product.saleState === 'preorder' || product.saleState === 'open';
  // Same wording an admin previewing a draft will see once it goes live.
  const [now] = useState(() => Date.now());
  const preorder = product.saleState === 'preorder' || (product.saleState === 'draft' && !!product.preorderUntil && now < Date.parse(product.preorderUntil));
  const ctaLabel = product.content.ctaLabel ?? (preorder ? 'Pre-order' : 'Beli sekarang');
  const paying = !!order && ORDER_UPLOAD_STATUSES.includes(order.status);

  return (
    // Sticky only while short: with the transfer form open the card is taller than the screen.
    <div ref={offerRef} className={`${CARD} p-5 sm:p-6 shadow-[0_8px_28px_rgba(30,27,75,0.06)] ${paying ? '' : 'lg:sticky lg:top-[calc(6rem+var(--top-banner-offset,0px))]'}`}>
      <div className="flex items-center gap-3">
        <OrdersIcon size={40} className="shrink-0" />
        <div>
          <p className="m-0 text-sm text-ld-slate">{product.name}</p>
          <p className="m-0 flex flex-wrap items-baseline gap-2">
            <span className="text-2xl font-semibold tracking-[-0.02em] text-ld-onyx tabular-nums">{formatRupiah(product.price)}</span>
            {product.compareAtPrice && <span className="text-sm text-ld-fog line-through tabular-nums">{formatRupiah(product.compareAtPrice)}</span>}
            {product.unit && <span className="text-sm text-ld-slate">{product.unit}</span>}
          </p>
        </div>
      </div>
      {product.deliveryDate && (
        <p className="m-0 mt-3 text-sm text-ld-graphite">
          {preorder ? `Pre-order: dikirim ke email akunmu paling lambat ${formatDateWib(product.deliveryDate)}.` : 'Dikirim ke email akunmu dalam 1 hari kerja setelah pembayaran dikonfirmasi.'}
        </p>
      )}

      <div className="mt-5">
        {order === undefined && <p className="m-0 flex items-center gap-2 text-sm text-ld-fog"><Loader2 size={15} className="animate-spin" /> Memuat…</p>}

        {order && token && (
          <div className="flex flex-col gap-4">
            <div className="rounded-xl bg-ld-cloud/70 px-4 py-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <OrderStatusChip status={order.status} />
                <span className="text-xs font-medium tabular-nums text-ld-slate">{orderCode(order.id)}</span>
              </div>
              <p className="m-0 mt-2 text-sm leading-relaxed text-ld-graphite">{orderNextStep(order).text}</p>
            </div>
            <OrderPaymentPanel
              order={order}
              token={token}
              onChange={setOrder}
              compact
              footer={(
                <Link to={`/dashboard/pesanan/${order.id}`} className={`${CARD_ACTION_SECONDARY} w-full justify-center`}>
                  Lihat di Pesanan <ArrowRight size={16} aria-hidden="true" />
                </Link>
              )}
            />
          </div>
        )}

        {order === null && !open && (
          <p className="m-0 flex items-start gap-2 text-sm text-ld-slate">
            <Info size={15} className="mt-0.5 shrink-0" />
            {product.saleState === 'upcoming' ? 'Penjualan belum dibuka.' : product.saleState === 'draft' ? 'Draft: hanya admin yang melihat halaman ini.' : 'Penjualan sedang ditutup.'}
          </p>
        )}

        {order === null && open && (
          <div className="flex flex-col gap-4">
            {product.content.askInterviewWindow && token && (
              <fieldset className="m-0 p-0 border-none">
                <legend className="mb-2 text-sm font-medium text-ld-graphite">Kapan interview-mu? <span className="font-normal text-ld-slate">(opsional)</span></legend>
                <div className="flex flex-wrap gap-2">
                  {(Object.keys(INTERVIEW_WINDOW_LABELS) as InterviewWindow[]).map((w) => (
                    <button
                      key={w}
                      type="button"
                      aria-pressed={interviewWindow === w}
                      onClick={() => setInterviewWindow(interviewWindow === w ? null : w)}
                      className={`h-9 px-3 rounded-lg border text-[13px] cursor-pointer transition-colors ${interviewWindow === w ? 'border-ld-violet bg-ld-lilac text-ld-onyx font-medium' : 'border-ld-frost bg-white text-ld-graphite hover:bg-ld-cloud'}`}
                    >
                      {INTERVIEW_WINDOW_LABELS[w]}
                    </button>
                  ))}
                </div>
              </fieldset>
            )}
            {askLogin && !token ? (
              <div className="flex flex-col items-start gap-2">
                <p className="m-0 text-sm text-ld-graphite">Masuk dengan Google untuk memesan. Kamu tetap di halaman ini.</p>
                <GoogleSignInButton text="continue_with" onSuccess={() => setAskLogin(false)} onError={(m) => showSnackbar(m, 'error')} />
              </div>
            ) : (
              <button type="button" className={PRIMARY_BTN} disabled={busy} onClick={place}>
                {busy && <Loader2 size={16} className="animate-spin" />} {ctaLabel}
              </button>
            )}
          </div>
        )}
      </div>

      {(product.content.notes ?? []).length > 0 && (
        <ul className="m-0 mt-5 pt-4 border-t border-ld-frost p-0 list-none flex flex-col gap-1.5">
          {product.content.notes!.map((n) => <li key={n} className="text-xs text-ld-slate leading-relaxed">{n}</li>)}
        </ul>
      )}
    </div>
  );
};

const ProductLandingPage: React.FC<{ productId?: string }> = ({ productId }) => {
  const params = useParams();
  const id = productId ?? params.id ?? '';
  const token = useAdminAuthStore((s) => s.token);
  const [product, setProduct] = useState<ProductPage | null | undefined>(undefined);

  useEffect(() => {
    let cancelled = false;
    fetchProduct(id, token).then((p) => { if (!cancelled) setProduct(p); }).catch(() => { if (!cancelled) setProduct(null); });
    return () => { cancelled = true; };
  }, [id, token]);

  if (product === undefined) return <LoadingState label="Memuat produk…" className="min-h-[60vh]" />;
  if (product === null) {
    return (
      <div className="min-h-[60vh] flex flex-col items-center justify-center gap-3 px-4 text-center font-ld-sans">
        <p className="m-0 text-ld-slate">Produk ini belum tersedia.</p>
        <Link to="/" className="text-ld-violet font-medium">Kembali ke beranda</Link>
      </div>
    );
  }
  const c = product.content;
  return (
    <main className="font-ld-sans bg-ld-canvas">
      <div className="max-w-[1120px] mx-auto px-4 sm:px-6 pt-24 md:pt-28 pb-16 md:pb-24 grid gap-8 lg:gap-12 lg:grid-cols-[minmax(0,1fr)_380px] items-start">
        <div className="flex flex-col gap-10">
          <header>
            {(product.saleState === 'preorder' || (product.saleState === 'draft' && product.preorderUntil)) && (
              <HeroBadge className="mb-5">
                <span className="font-semibold">Pre-order</span>
                {product.deliveryDate && <span className="text-ld-graphite">{' · '}Dikirim paling lambat {formatDateWib(product.deliveryDate)}</span>}
              </HeroBadge>
            )}
            <h1 className="m-0 font-ld-display font-semibold text-3xl sm:text-[42px] leading-[1.1] tracking-[-0.03em] text-ld-onyx">{c.headline ?? product.name}</h1>
            {c.subheadline && <p className="m-0 mt-4 text-base sm:text-lg leading-relaxed text-ld-slate max-w-[620px]">{c.subheadline}</p>}
          </header>

          {(c.includes ?? []).length > 0 && (
            <section aria-labelledby="yang-kamu-dapat" className="relative overflow-hidden rounded-3xl border border-ld-violet/15 bg-gradient-to-br from-ld-lilac via-[#f5faff] to-white p-5 sm:p-7">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 id="yang-kamu-dapat" className="m-0 font-semibold text-xl sm:text-2xl tracking-[-0.02em] text-ld-onyx">Yang kamu dapat</h2>
                <span className="px-2.5 py-1 rounded-full bg-white/80 ring-1 ring-ld-violet/15 text-xs font-medium text-ld-graphite">{c.includes!.length} materi, sekali bayar</span>
              </div>
              <ul className="m-0 mt-5 p-0 list-none grid gap-3 sm:grid-cols-2">
                {c.includes!.map((item, i) => {
                  const Icon = INCLUDE_ICONS[i % INCLUDE_ICONS.length];
                  return (
                    <li key={item} className="flex gap-3.5 rounded-2xl bg-white p-4 shadow-[0_6px_20px_rgba(59,158,255,0.08)] ring-1 ring-ld-frost/70">
                      <Icon size={40} className="shrink-0" />
                      <span className="text-[15px] font-medium leading-relaxed text-ld-onyx">{item}</span>
                    </li>
                  );
                })}
              </ul>
            </section>
          )}

          {c.sample && (
            <section aria-labelledby="contoh-isi" className={`${CARD} p-5 sm:p-6`}>
              <p id="contoh-isi" className="m-0 text-xs font-semibold uppercase tracking-wider text-ld-steel">{c.sample.title}</p>
              <p className="m-0 mt-3 font-semibold text-lg text-ld-onyx">“{c.sample.question}”</p>
              <div className="mt-3 flex flex-col gap-3">
                {c.sample.answer.map((para) => <p key={para.slice(0, 40)} className="m-0 text-[15px] leading-relaxed text-ld-graphite">{para}</p>)}
              </div>
            </section>
          )}

          {isFaqLanding(product.id) && (
            <LandingFaqSection
              landing={product.id}
              sectionClassName=""
              containerClassName=""
              listClassName="max-w-none"
              showViewAll={false}
              defaultOpen={null}
              header={<h2 className="m-0 mb-4 font-semibold text-xl text-ld-onyx">Pertanyaan umum</h2>}
            />
          )}
        </div>

        <aside className="lg:self-stretch">
          <OrderCard product={product} />
        </aside>
      </div>
    </main>
  );
};

export default ProductLandingPage;
