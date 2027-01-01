import React, { useEffect, useMemo, useState } from 'react';
import Seo from '../../../components/common/Seo';
import LandingFaqSection from '../../faq/components/LandingFaqSection';
import { pageSeo } from '../../../lib/pageSeo';
import { buildCatalog, heldOrders } from '../../../lib/productCatalog';
import { useAdminAuthStore } from '../../../store/useAdminAuthStore';
import { loadReviewFrom, readCatalogSnapshot, writeCatalogSnapshot } from '../lib/catalogData';
import { useActiveProducts } from '../hooks/useActiveProducts';
import { fetchMyOrders } from '../lib/ordersApi';
import { catalogJsonLd } from '../data/catalogSeo';
import CatalogHero from '../components/catalog/CatalogHero';
import CatalogSteps from '../components/catalog/CatalogSteps';
import CatalogGroupSection from '../components/catalog/CatalogGroupSection';
import { CatalogCompareSection, CatalogFactRail, CatalogFaqHeader, CatalogFinalCta, CatalogFreeBand } from '../components/catalog/CatalogSections';
import type { Order } from '../../../types/commerce';

// /produk: every paid product from the catalog (Admin › Produk), grouped by
// need, in the /mentoring section rhythm: dark hero, fact rail, groups,
// comparison, how buying works, free path, FAQ, dark closing
// band. Which products show and at what price = src/lib/productCatalog.ts
// (shared with the crawler HTML): active, not closed, Portfolio Review only
// while reviews are open. A product set to Aktif appears here by itself.
//
// No background here on purpose: every section paints its own (see MentoringPage).
const SEO = pageSeo('/produk');

const CatalogSkeleton: React.FC = () => (
  <div className="py-10 md:py-14 animate-pulse motion-reduce:animate-none" aria-busy="true" aria-label="Memuat produk">
    <div>
      <span className="block h-7 w-56 rounded bg-ld-frost" />
      <span className="mt-3 block h-4 w-full max-w-lg rounded bg-ld-frost" />
    </div>
    <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
      {[0, 1, 2].map((i) => <div key={i} className="h-80 rounded-2xl bg-ld-frost/70" />)}
    </div>
  </div>
);

const ProductCatalogPage: React.FC = () => {
  // Repeat visits paint the last catalog at once (localStorage), then the live answers replace it.
  const [snapshot] = useState(() => readCatalogSnapshot(Date.now()));
  const liveProducts = useActiveProducts();
  // undefined = loading; null = reviews not open (the review card is left out)
  const [liveReviewFrom, setLiveReviewFrom] = useState<number | null | undefined>(undefined);
  const products = liveProducts ?? snapshot?.products ?? null;
  const reviewFrom = liveReviewFrom !== undefined ? liveReviewFrom : snapshot ? snapshot.reviewFrom : undefined;
  const token = useAdminAuthStore((s) => s.token);
  // Keyed by token, so a logout drops the held badges without a reset effect.
  const [ordersOf, setOrdersOf] = useState<{ token: string; list: Order[] } | null>(null);
  const orders = useMemo(() => (token && ordersOf?.token === token ? ordersOf.list : []), [token, ordersOf]);
  const [now] = useState(() => Date.now());

  useEffect(() => {
    let cancelled = false;
    loadReviewFrom().then((from) => { if (!cancelled) setLiveReviewFrom(from); });
    return () => { cancelled = true; };
  }, []);

  // Keep the newest complete answer for the next visit.
  useEffect(() => {
    if (liveProducts && liveReviewFrom !== undefined) writeCatalogSnapshot({ products: liveProducts, reviewFrom: liveReviewFrom, at: Date.now() });
  }, [liveProducts, liveReviewFrom]);

  useEffect(() => {
    if (!token) return;
    let cancelled = false;
    fetchMyOrders(token).then((list) => { if (!cancelled) setOrdersOf({ token, list }); }).catch(() => { /* no held badges */ });
    return () => { cancelled = true; };
  }, [token]);

  const groups = useMemo(
    () => (products && reviewFrom !== undefined ? buildCatalog(products, { nowMs: now, reviewFrom }) : null),
    [products, reviewFrom, now],
  );
  const held = useMemo(() => heldOrders(orders, products ?? []), [orders, products]);
  const jsonLd = useMemo(() => catalogJsonLd(SEO.description, groups ?? []), [groups]);
  // Card positions run across groups (analytics), 1-based.
  const starts = useMemo(() => {
    const list: number[] = [];
    let next = 1;
    for (const g of groups ?? []) { list.push(next); next += g.items.length; }
    return list;
  }, [groups]);

  return (
    <div className="w-full">
      <Seo {...SEO} jsonLd={jsonLd} />
      <CatalogHero groups={groups} />
      {groups && <CatalogFactRail groups={groups} />}

      <div className="bg-ld-canvas font-ld-sans">
        <div className="mx-auto max-w-[1200px] px-4 sm:px-6">
          {groups === null && <CatalogSkeleton />}
          {groups?.length === 0 && (
            <p className="m-0 py-16 text-center text-ld-slate">Belum ada produk yang dijual saat ini. Mulai dari program gratis di bawah dulu, ya.</p>
          )}
          {groups?.map((g, i) => (
            <CatalogGroupSection key={g.offer} group={g} startPosition={starts[i]} held={held} first={i === 0} />
          ))}
        </div>
      </div>

      {groups && <CatalogCompareSection groups={groups} />}
      <CatalogSteps />
      <CatalogFreeBand />
      <LandingFaqSection
        landing="produk"
        sectionClassName="py-12 md:py-24 bg-ld-canvas font-ld-sans"
        containerClassName="max-w-[1200px] mx-auto px-4 sm:px-6 grid grid-cols-1 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] gap-8 lg:gap-16 items-start"
        header={<CatalogFaqHeader />}
        defaultOpen={null}
        showViewAll={false}
        listClassName="max-w-none! mx-0! w-full"
      />
      <CatalogFinalCta hasCompare={(groups?.length ?? 0) >= 2} />
    </div>
  );
};

export default ProductCatalogPage;
