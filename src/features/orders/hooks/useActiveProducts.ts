import { useEffect, useState } from 'react';
import { fetchProducts } from '../lib/ordersApi';
import type { PublicProduct } from '../../../types/commerce';

// Active products from the public catalog (GET /api/products, edge-cached ~60s),
// one request per page load shared by every caller. null while loading or on error.
let cache: Promise<PublicProduct[] | null> | null = null;

function load(): Promise<PublicProduct[] | null> {
  if (!cache) cache = fetchProducts().catch(() => { cache = null; return null; });
  return cache;
}

export function useActiveProducts(): PublicProduct[] | null {
  const [products, setProducts] = useState<PublicProduct[] | null>(null);
  useEffect(() => {
    let cancelled = false;
    load().then((list) => { if (!cancelled) setProducts(list); });
    return () => { cancelled = true; };
  }, []);
  return products;
}

export function useActiveProduct(id: string | undefined): PublicProduct | null {
  const products = useActiveProducts();
  return (id && products?.find((p) => p.id === id)) || null;
}
