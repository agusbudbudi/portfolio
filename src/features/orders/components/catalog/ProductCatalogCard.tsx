import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Check, Info } from 'lucide-react';
import { formatRupiah } from '../../../../lib/portfolioReview';
import { formatDateWib } from '../../../../lib/orders';
import { shortBullet, type CatalogItem } from '../../../../lib/productCatalog';
import { OFFER_ICON } from './offerIcons';
import ReviewCardIllustration from './ReviewCardIllustration';
import { trackCatalogCard } from './catalogAnalytics';

// One product on /produk. Everything comes from the product row: cover = the
// first gallery image (16:9), name, subheadline, price, 3 bullets. `wide` = the
// only card of its group: side by side on desktop instead of a lonely column.
// A product the buyer already holds (one per buyer) opens their order.

/** "Simulator-mu" never splits at its hyphen: U+2011 is a hyphen that doesn't break. */
const keepHyphenated = (text: string) => text.replace(/(\p{L})-(\p{L})/gu, '$1\u2011$2');

const dateWib = (iso: string) => new Date(iso).toLocaleDateString('id-ID', { day: 'numeric', month: 'long', timeZone: 'Asia/Jakarta' });

const Badge: React.FC<{ tone: 'blue' | 'amber' | 'green'; children: React.ReactNode }> = ({ tone, children }) => (
  <span className={`inline-flex items-center rounded-full px-2.5 py-1 text-xs font-semibold ${
    tone === 'blue' ? 'bg-ld-violet text-white' : tone === 'amber' ? 'bg-amber-50 text-amber-800 ring-1 ring-amber-200' : 'bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200'
  }`}>{children}</span>
);

interface Props {
  item: CatalogItem;
  position: number;
  note?: string;
  /** Order id when the buyer already holds this product. */
  heldOrderId?: string;
  wide?: boolean;
}

const ProductCatalogCard: React.FC<Props> = ({ item, position, note, heldOrderId, wide = false }) => {
  const { product: p, saleState } = item;
  const c = p.content;
  const Icon = OFFER_ICON[p.offer];
  const cover = c.images?.[0];
  // Only the point of each bullet; the full text is on the product page.
  const bullets = (c.includes?.length ? c.includes : c.features ?? []).slice(0, 3).map(shortBullet);
  const highlighted = !!c.highlighted;
  const to = heldOrderId ? `/dashboard/pesanan/${heldOrderId}` : `/produk/${p.slug}`;
  const onOpen = () => trackCatalogCard({ product_id: p.id, offer: p.offer, position, owned: !!heldOrderId });

  const badges = (
    <>
      {heldOrderId && <Badge tone="green">Sudah kamu pesan</Badge>}
      {!heldOrderId && highlighted && <Badge tone="blue">Rekomendasi</Badge>}
      {saleState === 'preorder' && <Badge tone="amber">Pre-order{p.deliveryDate ? ` · dibuka ${formatDateWib(p.deliveryDate)}` : ''}</Badge>}
      {saleState === 'upcoming' && <Badge tone="amber">Segera dibuka{p.saleStartsAt ? ` ${dateWib(p.saleStartsAt)}` : ''}</Badge>}
    </>
  );
  const hasBadges = !!heldOrderId || highlighted || saleState === 'preorder' || saleState === 'upcoming';

  const media = cover ? (
    // The whole picture, never cropped: a 16:9 frame (the gallery's ratio), contained.
    <div className={`relative ${wide ? 'lg:flex lg:w-[52%] lg:shrink-0 lg:items-center lg:p-5 lg:pr-0' : ''}`}>
      <div className={`relative aspect-video w-full overflow-hidden bg-ld-cloud ${wide ? 'lg:rounded-xl lg:ring-1 lg:ring-ld-frost' : ''}`}>
        <img
          src={cover.url}
          alt={cover.alt}
          width={1600}
          height={900}
          loading="lazy"
          decoding="async"
          className="absolute inset-0 h-full w-full object-contain transition-transform duration-500 group-hover:scale-[1.02] motion-reduce:transition-none"
        />
      </div>
    </div>
  ) : wide && p.offer === 'portfolio_review' ? (
    // No image, but this offer has its own art: what the buyer gets back from the mentor.
    // Same blue panel as the other no-image cards; two floating cards in the top-left corner.
    <div className="relative flex flex-col justify-between gap-4 overflow-hidden bg-gradient-to-br from-ld-lilac via-[#f5faff] to-white p-5 sm:p-6 lg:w-[46%] lg:shrink-0">
      <ReviewCardIllustration className="self-start" />
      {c.headline && <p className="m-0 font-ld-display text-xl sm:text-2xl font-semibold leading-snug tracking-[-0.02em] text-ld-onyx text-balance">{keepHyphenated(c.headline)}</p>}
    </div>
  ) : wide ? (
    // No image on a wide card: the product's own headline on a soft panel.
    <div className="relative flex flex-col justify-between gap-6 overflow-hidden bg-gradient-to-br from-ld-lilac via-[#f5faff] to-white p-6 sm:p-8 lg:w-[46%] lg:shrink-0">
      <Icon size={56} />
      {c.headline && <p className="m-0 font-ld-display text-xl sm:text-2xl font-semibold leading-snug tracking-[-0.02em] text-ld-onyx text-balance">{keepHyphenated(c.headline)}</p>}
    </div>
  ) : null;

  return (
    <article
      className={`group relative flex h-full overflow-hidden rounded-2xl bg-white transition-shadow hover:shadow-[0_18px_40px_-20px_rgba(30,27,75,0.25)] ${
        highlighted && !heldOrderId ? 'ring-2 ring-ld-violet' : 'ring-1 ring-ld-frost'
      } ${wide ? 'flex-col lg:flex-row' : 'flex-col'}`}
    >
      {media}
      <div className={`flex flex-1 flex-col p-5 sm:p-6 ${wide ? 'lg:px-8 lg:py-6' : ''}`}>
        {hasBadges && <div className="mb-3 flex flex-wrap gap-1.5">{badges}</div>}
        <div className="flex items-start gap-3">
          {!cover && !wide && <Icon size={44} className="shrink-0" />}
          <div className="min-w-0">
            <h3 className={`m-0 font-semibold leading-snug tracking-[-0.01em] text-ld-onyx ${wide ? "text-xl sm:text-2xl" : "text-lg"}`}>
              {/* Whole card is clickable through this link (stretched). */}
              <Link to={to} onClick={onOpen} className="text-inherit no-underline after:absolute after:inset-0 after:content-[''] focus-visible:outline-none">
                {p.name}
              </Link>
            </h3>
          </div>
        </div>

        <p className="m-0 mt-4 flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
          {item.from && <span className="text-sm text-ld-slate">Mulai</span>}
          <span className="text-2xl font-semibold tracking-[-0.02em] text-ld-onyx tabular-nums">{formatRupiah(item.price)}</span>
          {p.compareAtPrice && !item.from && <span className="text-sm text-ld-fog line-through tabular-nums">{formatRupiah(p.compareAtPrice)}</span>}
          {p.unit && <span className="text-sm text-ld-slate">{p.unit}</span>}
        </p>

        {bullets.length > 0 && (
          <ul className="m-0 mt-4 flex list-none flex-col gap-2.5 p-0">
            {bullets.map((b) => (
              <li key={b} className="flex gap-2.5 text-sm leading-relaxed text-ld-graphite">
                <Check size={16} strokeWidth={2.5} aria-hidden="true" className="mt-0.5 shrink-0 text-ld-violet" />
                <span>{b}</span>
              </li>
            ))}
          </ul>
        )}

        {note && (
          <p className="m-0 mt-4 flex items-start gap-2 rounded-lg bg-ld-cloud px-3 py-2 text-[13px] leading-relaxed text-ld-graphite">
            <Info size={14} aria-hidden="true" className="mt-0.5 shrink-0 text-ld-steel" />
            {note}
          </p>
        )}

        <span
          aria-hidden="true"
          className={`mt-auto pt-5 ${wide ? 'lg:max-w-[240px]' : ''}`}
        >
          <span className={`flex h-11 w-full items-center justify-center gap-2 rounded-xl text-sm font-semibold transition-colors ${
            highlighted && !heldOrderId ? 'bg-ld-violet text-white group-hover:bg-[#1f87e6]' : 'bg-ld-midnight text-white group-hover:bg-ld-onyx'
          }`}>
            {heldOrderId ? 'Lihat pesanan' : 'Lihat detail'}
            <ArrowRight size={16} className="transition-transform group-hover:translate-x-0.5" />
          </span>
        </span>
      </div>
    </article>
  );
};

export default ProductCatalogCard;
