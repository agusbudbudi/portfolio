import { useEffect, useMemo, useState } from 'react';
import { useAdminAuthStore } from '../../../../../store/useAdminAuthStore';
import { fetchAdminProducts } from '../../../../orders/lib/ordersApi';
import { FAQ_LANDINGS, FAQ_LANDING_META, isProductFaqLanding, productFaqLanding, type FaqLanding } from '../../../../../types/faq';
import type { Product } from '../../../../../types/commerce';

export interface FaqLandingOption {
  value: FaqLanding;
  label: string;
  path: string;
}

// Where an FAQ can show: the fixed landings plus every product page that is not
// archived (/produk/:slug, landing `product:<id>`). One fetch per admin session.
let productsCache: Promise<Product[]> | null = null;

export function useFaqLandingOptions(): { options: FaqLandingOption[]; labelOf: (l: FaqLanding) => string } {
  const token = useAdminAuthStore((s) => s.token);
  const [products, setProducts] = useState<Product[]>([]);

  useEffect(() => {
    if (!token) return;
    if (!productsCache) productsCache = fetchAdminProducts(token).catch(() => { productsCache = null; return []; });
    let cancelled = false;
    productsCache.then((list) => { if (!cancelled) setProducts(list); });
    return () => { cancelled = true; };
  }, [token]);

  return useMemo(() => {
    const options: FaqLandingOption[] = [
      ...FAQ_LANDINGS.map((l) => ({ value: l as FaqLanding, label: FAQ_LANDING_META[l].label, path: FAQ_LANDING_META[l].path })),
      ...products.filter((p) => p.status !== 'archived').map((p) => ({
        value: productFaqLanding(p.id), label: `Produk: ${p.name}`, path: `/produk/${p.slug}`,
      })),
    ];
    const byValue = new Map(options.map((o) => [o.value, o.label]));
    const labelOf = (l: FaqLanding) => byValue.get(l) ?? (isProductFaqLanding(l) ? `Produk: ${l.slice('product:'.length)}` : l);
    return { options, labelOf };
  }, [products]);
}
