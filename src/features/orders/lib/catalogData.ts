import type { PublicProduct } from '../../../types/commerce';
import { fetchReviewPricing } from '../../portfolio-review/lib/portfolioReviewApi';
import { loadActiveProducts } from '../hooks/useActiveProducts';

// Data behind /produk, made fast on three levels:
// 1. the API answers are edge-cached (products 60s, review pricing 5 min);
// 2. one request each per page load, shared (useActiveProducts, loadReviewFrom);
// 3. the last answer is kept in localStorage, so a repeat visit paints the
//    catalog at once and refreshes it in the background (same idea as the top
//    banner store). Only public catalog data is stored.
// prefetchCatalog() warms the page chunk and both requests from the header link.

const KEY = 'produk-catalog-v1';
/** Older snapshots are ignored: prices may have changed since. */
export const CATALOG_SNAPSHOT_MAX_AGE_MS = 7 * 24 * 60 * 60 * 1000;

export interface CatalogSnapshot {
  products: PublicProduct[];
  /** Lowest Portfolio Review price, null = reviews not open. */
  reviewFrom: number | null;
  at: number;
}

/** A stored snapshot worth showing: right shape and recent enough. */
export function usableSnapshot(value: unknown, nowMs: number): CatalogSnapshot | null {
  if (!value || typeof value !== 'object') return null;
  const s = value as Partial<CatalogSnapshot>;
  if (!Array.isArray(s.products) || typeof s.at !== 'number') return null;
  if (s.reviewFrom !== null && typeof s.reviewFrom !== 'number') return null;
  if (nowMs - s.at > CATALOG_SNAPSHOT_MAX_AGE_MS || s.at > nowMs + 60_000) return null;
  return { products: s.products, reviewFrom: s.reviewFrom, at: s.at };
}

export function readCatalogSnapshot(nowMs: number): CatalogSnapshot | null {
  try {
    const raw = localStorage.getItem(KEY);
    return raw ? usableSnapshot(JSON.parse(raw), nowMs) : null;
  } catch {
    return null;
  }
}

export function writeCatalogSnapshot(snapshot: CatalogSnapshot): void {
  try { localStorage.setItem(KEY, JSON.stringify(snapshot)); } catch { /* the network answers next time */ }
}

let reviewFrom: Promise<number | null> | null = null;

/** This page load's review pricing request (shared; never rejects). */
export function loadReviewFrom(): Promise<number | null> {
  reviewFrom ??= fetchReviewPricing();
  return reviewFrom;
}

/** Warm /produk before it opens (header link hover/focus/touch): page chunk + both requests. */
export function prefetchCatalog(): void {
  void import('../pages/ProductCatalogPage').catch(() => {});
  void loadActiveProducts();
  void loadReviewFrom();
}
