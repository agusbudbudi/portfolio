import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, Navigate, useParams } from 'react-router-dom';
import { ArrowRight, Info, Loader2 } from 'lucide-react';
import LandingFaqSection from '../../faq/components/LandingFaqSection';
import { productFaqLanding } from '../../../types/faq';
import Seo from '../../../components/common/Seo';
import NotFoundState from '../../../components/common/NotFoundState';
import { useActiveProducts } from '../hooks/useActiveProducts';
import { fetchReviewPriceList, type ReviewPriceItem } from '../../portfolio-review/lib/portfolioReviewApi';
import { productJsonLd } from '../lib/productSeo';
import { GlassCareerIcon, GlassChatIcon, GlassChecklistIcon, GlassSimulatorIcon } from '../../../components/illustration/GlassProgramIcons';
import { CARD_ACTION_SECONDARY } from '../../admin/components/shared/DashboardCardHeader';
import HeroBadge from '../../../components/common/HeroBadge';
import ProductGallery from '../components/ProductGallery';
import { useAdminAuthStore } from '../../../store/useAdminAuthStore';
import { useSnackbarStore } from '../../../store/useSnackbarStore';
import GoogleSignInButton from '../../../components/common/GoogleSignInButton';
import { OrdersIcon } from '../../../components/illustration/ProductIcons';
import { useOfferViewed } from '../../../hooks/useOfferViewed';
import { track } from '../../../lib/analytics';
import { formatRupiah } from '../../../lib/portfolioReview';
import { formatDateWib, INTERVIEW_WINDOW_LABELS, ORDER_UPLOAD_STATUSES, orderCode, orderNextStep, productSaleState } from '../../../lib/orders';
import OrderStatusChip from '../components/OrderStatusChip';
import OrderPaymentPanel from '../components/OrderPaymentPanel';
import { createOrder, fetchOrderForProduct, fetchProduct, type ProductPage } from '../lib/ordersApi';
import type { InterviewWindow, OrderDetail, PublicProduct } from '../../../types/commerce';

// /produk/:slug: one page for every product. Every word comes from the product
// row (Admin › Produk) and its FAQ landing (Admin › Content › FAQ); an empty
// section is left out. The card depends on how the product is bought: an
// order (digital), the booking wizard (mentoring) or the review flow.
// It doubles as the product's price list (variants, other plans, per project).

const CARD = 'rounded-2xl border border-ld-frost bg-white';
const PRIMARY_BTN = 'w-full inline-flex items-center justify-center gap-2 h-12 px-5 rounded-xl bg-ld-midnight text-white text-[15px] font-semibold border-none cursor-pointer hover:bg-ld-onyx disabled:opacity-60 disabled:cursor-not-allowed';

/** Icons for the "Yang kamu dapat" cards, in order (interview, project, templates, story). */
const INCLUDE_ICONS = [GlassChatIcon, GlassSimulatorIcon, GlassChecklistIcon, GlassCareerIcon];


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
          {product.kitId
            ? (preorder ? `Pre-order: kit bisa dibuka di menu Kit Saya mulai ${formatDateWib(product.deliveryDate)}.` : 'Kit langsung bisa dibuka di menu Kit Saya setelah pembayaran dikonfirmasi.')
            : (preorder ? `Pre-order: dikirim ke email akunmu paling lambat ${formatDateWib(product.deliveryDate)}.` : 'Dikirim ke email akunmu dalam 1 hari kerja setelah pembayaran dikonfirmasi.')}
        </p>
      )}

      <div className="mt-5">
        {order === undefined && <CardBodySkeleton />}

        {order && token && (
          <div className="flex flex-col gap-4">
            <div className="rounded-xl bg-ld-cloud/70 px-4 py-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <OrderStatusChip status={order.status} fulfillment={order.fulfillment} />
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

/** Price, struck price and unit, at the top of every product card. */
const PriceHeader: React.FC<{ product: ProductPage; prefix?: string; price?: number }> = ({ product, prefix, price }) => (
  <div className="flex items-center gap-3">
    <OrdersIcon size={40} className="shrink-0" />
    <div>
      <p className="m-0 text-sm text-ld-slate">{product.name}</p>
      <p className="m-0 flex flex-wrap items-baseline gap-2">
        {prefix && <span className="text-sm text-ld-slate">{prefix}</span>}
        <span className="text-2xl font-semibold tracking-[-0.02em] text-ld-onyx tabular-nums">{formatRupiah(price ?? product.price)}</span>
        {product.compareAtPrice && <span className="text-sm text-ld-fog line-through tabular-nums">{formatRupiah(product.compareAtPrice)}</span>}
        {product.unit && <span className="text-sm text-ld-slate">{product.unit}</span>}
      </p>
    </div>
  </div>
);

/** Mentoring plan: priced here, booked in the booking wizard with this plan preselected. */
const BookingCard: React.FC<{ product: ProductPage }> = ({ product }) => {
  const offerRef = useOfferViewed<HTMLDivElement>(product.offer, 'product_page', { product_id: product.id, state: product.saleState });
  const open = product.saleState === 'open' || product.saleState === 'preorder';
  return (
    <div ref={offerRef} className={`${CARD} p-5 sm:p-6 shadow-[0_8px_28px_rgba(30,27,75,0.06)] lg:sticky lg:top-[calc(6rem+var(--top-banner-offset,0px))]`}>
      <PriceHeader product={product} />
      <p className="m-0 mt-3 text-sm text-ld-graphite">Pilih mentor, topik, dan jadwal di halaman booking. Sesi 1-on-1 lewat video call.</p>
      <div className="mt-5">
        {open ? (
          <Link to={`/mentoring/booking?paket=${encodeURIComponent(product.slug)}`} className={`${PRIMARY_BTN} no-underline`} onClick={() => track('order_cta_clicked', { product_id: product.id, offer: product.offer, preorder: false })}>
            {product.content.ctaLabel ?? 'Booking sesi'} <ArrowRight size={16} aria-hidden="true" />
          </Link>
        ) : (
          <p className="m-0 flex items-start gap-2 text-sm text-ld-slate"><Info size={15} className="mt-0.5 shrink-0" />{product.saleState === 'draft' ? 'Draft: hanya admin yang melihat halaman ini.' : 'Paket ini sedang tidak tersedia.'}</p>
        )}
      </div>
      {(product.content.notes ?? []).length > 0 && <Notes notes={product.content.notes!} />}
    </div>
  );
};

/** Portfolio Review: price per project comes from Review settings; the request starts in the dashboard. */
const ReviewCard: React.FC<{ product: ProductPage; prices: ReviewPriceItem[] | null }> = ({ product, prices }) => {
  const offerRef = useOfferViewed<HTMLDivElement>(product.offer, 'product_page', { product_id: product.id, state: product.saleState });
  const from = prices && prices.length ? Math.min(...prices.map((p) => p.price)) : null;
  return (
    <div ref={offerRef} className={`${CARD} p-5 sm:p-6 shadow-[0_8px_28px_rgba(30,27,75,0.06)] lg:sticky lg:top-[calc(6rem+var(--top-banner-offset,0px))]`}>
      <PriceHeader product={product} prefix={from !== null ? 'Mulai' : undefined} price={from ?? undefined} />
      <p className="m-0 mt-3 text-sm text-ld-graphite">Untuk 1 project QA Simulator yang sudah kamu selesaikan. Mentor membaca hasil kerjamu dan menulis catatan per tugas.</p>
      <div className="mt-5 flex flex-col gap-2">
        {prices === null ? (
          <CardBodySkeleton />
        ) : prices.length === 0 ? (
          <p className="m-0 flex items-start gap-2 text-sm text-ld-slate"><Info size={15} className="mt-0.5 shrink-0" />Review Portfolio sedang ditutup. Coba lagi nanti.</p>
        ) : (
          <>
            <Link to="/dashboard/reviews" className={`${PRIMARY_BTN} no-underline`} onClick={() => track('portfolio_review_cta_clicked', { placement: 'product_page', project_id: null })}>
              {product.content.ctaLabel ?? 'Minta review'} <ArrowRight size={16} aria-hidden="true" />
            </Link>
            <Link to="/qa-simulator" className={`${CARD_ACTION_SECONDARY} w-full justify-center`}>Lihat project QA Simulator</Link>
          </>
        )}
      </div>
      {(product.content.notes ?? []).length > 0 && <Notes notes={product.content.notes!} />}
    </div>
  );
};

const Notes: React.FC<{ notes: string[] }> = ({ notes }) => (
  <ul className="m-0 mt-5 pt-4 border-t border-ld-frost p-0 list-none flex flex-col gap-1.5">
    {notes.map((n) => <li key={n} className="text-xs text-ld-slate leading-relaxed">{n}</li>)}
  </ul>
);

interface PriceRow { key: string; label: string; detail?: string; price: number; compareAt?: number | null; href?: string; current?: boolean }

/** "Daftar harga": variants, the other mentoring plans, or review price per project. Hidden with fewer than two rows. */
const PriceList: React.FC<{ rows: PriceRow[]; title: string }> = ({ rows, title }) => {
  if (rows.length < 2) return null;
  return (
    <section aria-labelledby="daftar-harga">
      <h2 id="daftar-harga" className="m-0 mb-4 font-semibold text-xl text-ld-onyx">{title}</h2>
      <ul className={`${CARD} m-0 p-0 list-none divide-y divide-ld-frost overflow-hidden`}>
        {rows.map((r) => {
          const inner = (
            <>
              <span className="flex-1 min-w-0">
                <span className="flex flex-wrap items-center gap-2 text-[15px] font-medium text-ld-onyx">
                  {r.label}
                  {r.current && <span className="px-2 py-0.5 rounded-full bg-ld-lilac text-[11px] font-semibold text-ld-violet">Halaman ini</span>}
                </span>
                {r.detail && <span className="block mt-0.5 text-xs text-ld-slate">{r.detail}</span>}
              </span>
              <span className="text-right">
                <span className="block text-[15px] font-semibold tabular-nums text-ld-onyx">{formatRupiah(r.price)}</span>
                {r.compareAt && <span className="block text-xs text-ld-fog line-through tabular-nums">{formatRupiah(r.compareAt)}</span>}
              </span>
              {r.href && !r.current && <ArrowRight size={16} className="shrink-0 text-ld-fog" aria-hidden="true" />}
            </>
          );
          return (
            <li key={r.key} className={r.current ? 'bg-[#f5faff]' : ''}>
              {r.href && !r.current
                ? <Link to={r.href} className="flex items-center gap-4 px-4 py-3.5 no-underline hover:bg-ld-cloud/60">{inner}</Link>
                : <div className="flex items-center gap-4 px-4 py-3.5">{inner}</div>}
            </li>
          );
        })}
      </ul>
    </section>
  );
};

/** Unknown, draft or archived product: the shared 404 plus the products on sale now. */
const ProductNotFound: React.FC<{ slug: string; products: PublicProduct[] | null }> = ({ slug, products }) => {
  const others = (products ?? []).filter((p) => p.slug !== slug).slice(0, 6);
  return (
    <main className="w-full bg-ld-canvas font-ld-sans px-4 sm:px-6 pt-28 pb-20">
      <Seo title="Produk tidak ditemukan | Mentor.QA" description="Produk ini belum tersedia atau sudah tidak dijual." path={`/produk/${slug}`} noindex />
      <NotFoundState
        className="max-w-xl mx-auto"
        title="Produk tidak ditemukan"
        description="Produk ini belum tersedia atau sudah tidak dijual. Lihat produk lain yang bisa kamu pakai sekarang."
        actionTo="/produk"
        actionLabel="Lihat semua produk"
      />
      {others.length > 0 && (
        <section aria-labelledby="produk-lain" className="max-w-[880px] mx-auto mt-14">
          <h2 id="produk-lain" className="m-0 mb-4 text-center font-semibold text-lg text-ld-onyx">Produk yang tersedia</h2>
          <ul className="m-0 p-0 list-none grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {others.map((p) => (
              <li key={p.id}>
                <Link to={`/produk/${p.slug}`} className={`${CARD} group flex h-full flex-col gap-2 p-4 no-underline hover:border-ld-violet/40 transition-colors`}>
                  <span className="flex items-center gap-3">
                    <OrdersIcon size={36} className="shrink-0" />
                    <span className="min-w-0">
                      <span className="block text-[15px] font-semibold text-ld-onyx truncate">{p.name}</span>
                      <span className="block text-sm tabular-nums text-ld-graphite">
                        {p.variants.length ? 'Mulai ' : ''}{formatRupiah(p.variants.length ? Math.min(...p.variants.map((v) => v.price)) : p.price)}
                        {p.unit ? <span className="text-ld-slate"> {p.unit}</span> : null}
                      </span>
                    </span>
                  </span>
                  {p.content.subheadline && <span className="text-[13px] leading-relaxed text-ld-slate line-clamp-2">{p.content.subheadline}</span>}
                  <span className="mt-auto inline-flex items-center gap-1 pt-1 text-[13px] font-medium text-ld-violet">Lihat <ArrowRight size={14} aria-hidden="true" className="transition-transform group-hover:translate-x-0.5" /></span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}
    </main>
  );
};

const Bone: React.FC<{ className: string }> = ({ className }) => <span className={`block rounded-md bg-ld-frost/80 ${className}`} />;

/** Same layout as the loaded page (hero, "Yang kamu dapat", card), so nothing jumps when it arrives. */
const ProductPageSkeleton: React.FC = () => (
  <main className="font-ld-sans bg-ld-canvas" aria-busy="true" aria-label="Memuat produk">
    <div className="max-w-[1120px] mx-auto px-4 sm:px-6 pt-24 md:pt-28 pb-16 md:pb-24 grid gap-8 lg:gap-12 lg:grid-cols-[minmax(0,1fr)_380px] items-start animate-pulse motion-reduce:animate-none">
      <div className="flex flex-col gap-10">
        <div>
          <Bone className="h-7 w-56 rounded-full" />
          <Bone className="mt-5 h-10 w-full max-w-[560px]" />
          <Bone className="mt-3 h-10 w-3/4 max-w-[420px]" />
          <Bone className="mt-5 h-4 w-full max-w-[600px]" />
          <Bone className="mt-2 h-4 w-2/3 max-w-[460px]" />
        </div>
        <div className="rounded-3xl border border-ld-frost bg-white/70 p-5 sm:p-7">
          <Bone className="h-6 w-44" />
          <div className="mt-5 grid gap-3 sm:grid-cols-2">
            {[0, 1, 2, 3].map((i) => (
              <div key={i} className="flex gap-3.5 rounded-2xl bg-white p-4 ring-1 ring-ld-frost/70">
                <Bone className="h-10 w-10 shrink-0 rounded-xl" />
                <span className="flex-1">
                  <Bone className="h-4 w-full" />
                  <Bone className="mt-2 h-4 w-2/3" />
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>
      <div className={`${CARD} p-5 sm:p-6`}>
        <div className="flex items-center gap-3">
          <Bone className="h-10 w-10 shrink-0 rounded-xl" />
          <span className="flex-1">
            <Bone className="h-3.5 w-32" />
            <Bone className="mt-2 h-7 w-40" />
          </span>
        </div>
        <Bone className="mt-4 h-4 w-full" />
        <Bone className="mt-2 h-4 w-4/5" />
        <Bone className="mt-6 h-12 w-full rounded-xl" />
        <div className="mt-6 pt-4 border-t border-ld-frost">
          <Bone className="h-3 w-full" />
          <Bone className="mt-2 h-3 w-3/4" />
        </div>
      </div>
    </div>
  </main>
);

/** Inside a card while its own data loads (order status, review prices). */
const CardBodySkeleton: React.FC = () => (
  <div className="flex flex-col gap-3 animate-pulse motion-reduce:animate-none" aria-busy="true" aria-label="Memuat">
    <Bone className="h-16 w-full rounded-xl" />
    <Bone className="h-12 w-full rounded-xl" />
  </div>
);

const DIFFICULTY_LABEL: Record<string, string> = { beginner: 'Pemula', intermediate: 'Menengah', advanced: 'Lanjutan' };

const ProductLandingPage: React.FC = () => {
  const { slug = '' } = useParams();
  const token = useAdminAuthStore((s) => s.token);
  const isAdmin = useAdminAuthStore((s) => !!s.user?.roles.includes('admin'));
  const [fetched, setFetched] = useState<{ slug: string; product: ProductPage | null } | null>(null);
  const catalog = useActiveProducts();
  const [reviewPrices, setReviewPrices] = useState<ReviewPriceItem[] | null>(null);
  const [now] = useState(() => Date.now());

  useEffect(() => {
    let cancelled = false;
    fetchProduct(slug, token, isAdmin)
      .then((p) => { if (!cancelled) setFetched({ slug, product: p }); })
      .catch(() => { if (!cancelled) setFetched({ slug, product: null }); });
    return () => { cancelled = true; };
  }, [slug, token, isAdmin]);

  // Show the catalog's copy at once (opened from a card, a pricing section or
  // a 404 suggestion); the detail request then refreshes it.
  const fromCatalog = useMemo((): ProductPage | undefined => {
    const p = (catalog ?? []).find((x) => x.slug === slug || x.id === slug);
    return p ? { ...p, saleState: productSaleState(p, now) } : undefined;
  }, [catalog, slug, now]);
  const product: ProductPage | null | undefined = fetched?.slug === slug ? (fetched.product ?? fromCatalog ?? null) : fromCatalog;

  const isReview = product?.fulfillment === 'portfolio_review';
  useEffect(() => {
    if (!isReview) return;
    let cancelled = false;
    fetchReviewPriceList().then((items) => { if (!cancelled) setReviewPrices(items); });
    return () => { cancelled = true; };
  }, [isReview]);

  const priceRows = useMemo((): PriceRow[] => {
    if (!product) return [];
    if (product.variants.length) return product.variants.map((v) => ({ key: v.key, label: v.label, price: v.price }));
    if (product.fulfillment === 'mentoring_booking') {
      return (catalog ?? []).filter((p) => p.fulfillment === 'mentoring_booking').map((p) => ({
        key: p.id, label: p.name, detail: p.content.subheadline, price: p.price, compareAt: p.compareAtPrice,
        href: `/produk/${p.slug}`, current: p.id === product.id,
      }));
    }
    if (product.fulfillment === 'portfolio_review') {
      return (reviewPrices ?? []).map((r) => ({ key: r.projectId, label: r.title, detail: DIFFICULTY_LABEL[r.difficulty] ?? r.difficulty, price: r.price }));
    }
    return [];
  }, [product, catalog, reviewPrices]);

  if (product === undefined) return <ProductPageSkeleton />;
  if (product === null) return <ProductNotFound slug={slug} products={catalog} />;
  // An old link by id (or a renamed draft): show the canonical address.
  if (product.slug !== slug) return <Navigate to={`/produk/${product.slug}`} replace />;

  const c = product.content;
  const bullets = c.includes?.length ? c.includes : c.features ?? [];
  const isDigital = product.fulfillment === 'digital_delivery';
  const path = `/produk/${product.slug}`;
  const title = product.seoTitle ?? `${product.name} | Mentor.QA`;
  const description = product.seoDescription ?? c.subheadline ?? product.name;
  return (
    <main className="font-ld-sans bg-ld-canvas">
      <Seo
        title={title}
        description={description}
        path={path}
        image={product.ogImageUrl ?? c.images?.[0]?.url ?? undefined}
        noindex={product.saleState === 'draft'}
        jsonLd={productJsonLd(product, path)}
      />
      <div className={`max-w-[1120px] mx-auto px-4 sm:px-6 ${c.images?.length ? 'pt-16' : 'pt-24'} sm:pt-24 md:pt-28 pb-16 md:pb-24 grid gap-8 lg:gap-12 lg:grid-cols-[minmax(0,1fr)_380px] items-start`}>
        <div className="min-w-0 flex flex-col gap-8 sm:gap-10">
          {/* visible breadcrumb, same trail as the BreadcrumbList JSON-LD; links back to the catalog */}
          <nav aria-label="Breadcrumb" className="-mb-4 sm:-mb-6 text-sm">
            <ol className="m-0 p-0 list-none flex flex-wrap items-center gap-1.5 text-ld-slate">
              <li><Link to="/produk" className="text-ld-slate no-underline hover:text-ld-violet">Produk</Link></li>
              <li aria-hidden="true" className="text-ld-ash">/</li>
              <li aria-current="page" className="min-w-0 truncate font-medium text-ld-graphite">{product.name}</li>
            </ol>
          </nav>
          {c.images && c.images.length > 0 && <ProductGallery images={c.images} productId={product.id} />}
          <header>
            {isDigital && (product.saleState === 'preorder' || (product.saleState === 'draft' && product.preorderUntil)) && (
              <HeroBadge className="mb-5">
                <span className="font-semibold">Pre-order</span>
                {product.deliveryDate && <span className="text-ld-graphite">{' · '}{product.kitId ? 'Dibuka' : 'Dikirim paling lambat'} {formatDateWib(product.deliveryDate)}</span>}
              </HeroBadge>
            )}
            <h1 className="m-0 font-ld-display font-semibold text-3xl sm:text-[42px] leading-[1.1] tracking-[-0.03em] text-ld-onyx">{c.headline ?? product.name}</h1>
            {c.subheadline && <p className="m-0 mt-4 text-base sm:text-lg leading-relaxed text-ld-slate max-w-[620px]">{c.subheadline}</p>}
          </header>

          {bullets.length > 0 && (
            // Same blue block as the reference pages' "Dari teori ke praktik" (LearnCta in qa-reference/ReferenceUi).
            <section aria-labelledby="yang-kamu-dapat" className="rounded-xl p-4 sm:p-5 bg-[linear-gradient(135deg,#e3f2ff_0%,#eef7ff_60%,#f6fbff_100%)]">
              <div className="mb-3 flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
                <h2 id="yang-kamu-dapat" className="m-0 text-sm font-semibold text-[#1f6fbf]">Yang kamu dapat</h2>
                {isDigital && <span className="text-[13px] font-medium text-ld-steel">{bullets.length} materi, sekali bayar</span>}
              </div>
              <ul className="m-0 p-0 list-none grid gap-3 sm:grid-cols-2">
                {bullets.map((item, i) => {
                  const Icon = INCLUDE_ICONS[i % INCLUDE_ICONS.length];
                  return (
                    <li key={item} className="flex gap-3.5 rounded-xl border border-ld-frost bg-white p-4">
                      <Icon size={36} className="shrink-0" />
                      <span className="text-[15px] font-medium leading-relaxed text-ld-onyx">{item}</span>
                    </li>
                  );
                })}
              </ul>
            </section>
          )}

          <PriceList rows={priceRows} title={product.fulfillment === 'portfolio_review' ? 'Harga per project' : product.fulfillment === 'mentoring_booking' ? 'Pilihan paket mentoring' : 'Daftar harga'} />

          {c.sample && (
            <section aria-labelledby="contoh-isi" className={`${CARD} p-5 sm:p-6`}>
              <p id="contoh-isi" className="m-0 text-xs font-semibold uppercase tracking-wider text-ld-steel">{c.sample.title}</p>
              <p className="m-0 mt-3 font-semibold text-lg text-ld-onyx">“{c.sample.question}”</p>
              <div className="mt-3 flex flex-col gap-3">
                {c.sample.answer.map((para) => <p key={para.slice(0, 40)} className="m-0 text-[15px] leading-relaxed text-ld-graphite">{para}</p>)}
              </div>
            </section>
          )}

          {c.previews && c.previews.length > 0 && (
            <section aria-labelledby="preview-ebook">
              <h2 id="preview-ebook" className="m-0 font-semibold text-xl sm:text-2xl tracking-[-0.02em] text-ld-onyx">{c.previewsTitle ?? 'Preview ebook di dalam kit'}</h2>
              <ul className="m-0 mt-4 p-0 list-none grid gap-4 sm:grid-cols-2">
                {c.previews.map((p) => (
                  <li key={p.url} className={`${CARD} flex gap-4 p-4 sm:flex-col sm:gap-0 sm:p-0 sm:overflow-hidden`}>
                    {/* The cover at its own ratio (never cropped), on a soft panel like a book on a table. */}
                    <div className="shrink-0 sm:flex sm:justify-center sm:bg-ld-cloud sm:px-6 sm:pt-6 sm:pb-5">
                      <img
                        src={p.url}
                        alt={p.title}
                        loading="lazy"
                        className="block w-[96px] h-auto sm:w-[58%] shadow-[0_14px_28px_-10px_rgba(26,27,37,0.4),0_0_0_1px_rgba(26,27,37,0.08)]"
                      />
                    </div>
                    <div className="min-w-0 sm:p-5">
                      <h3 className="m-0 font-semibold text-base sm:text-lg text-ld-onyx">{p.title}</h3>
                      {p.description && <p className="m-0 mt-1.5 text-sm sm:text-[15px] leading-relaxed text-ld-slate">{p.description}</p>}
                    </div>
                  </li>
                ))}
              </ul>
            </section>
          )}

          <LandingFaqSection
            landing={productFaqLanding(product.id)}
            sectionClassName=""
            containerClassName=""
            showViewAll={false}
            defaultOpen={null}
            header={<h2 className="m-0 mb-4 font-semibold text-xl text-ld-onyx">Pertanyaan umum</h2>}
          />
        </div>

        <aside className="lg:self-stretch">
          {isDigital && <OrderCard product={product} />}
          {product.fulfillment === 'mentoring_booking' && <BookingCard product={product} />}
          {product.fulfillment === 'portfolio_review' && <ReviewCard product={product} prices={reviewPrices} />}
        </aside>
      </div>
    </main>
  );
};

export default ProductLandingPage;
