// JSON-LD for a product page (/produk/:slug), shared by the page and the
// crawler HTML (api/qa-library-og.ts). Keep free of browser-only imports.
import type { PublicProduct } from '../../../types/commerce';
import { SITE_URL } from '../../../lib/pageSeo.js';

export function productJsonLd(product: Pick<PublicProduct, 'name' | 'price' | 'variants' | 'content' | 'ogImageUrl' | 'seoDescription' | 'preorderUntil' | 'fulfillment'>, path: string, nowMs = Date.now()): Record<string, unknown>[] {
  const url = `${SITE_URL}${path}`;
  // Gallery images first (16:9), then ebook covers, then the link preview image; Google may pick any.
  const images = [
    ...(product.content.images ?? []).map((im) => im.url),
    ...(product.content.previews ?? []).map((p) => p.url),
    ...(product.ogImageUrl ? [product.ogImageUrl] : []),
  ]
    .filter((u, i, all) => all.indexOf(u) === i);
  const prices = product.variants.length ? product.variants.map((v) => v.price) : [product.price];
  const preorder = product.fulfillment === 'digital_delivery' && !!product.preorderUntil && nowMs < Date.parse(product.preorderUntil);
  const offers = prices.length > 1
    ? { '@type': 'AggregateOffer', priceCurrency: 'IDR', lowPrice: Math.min(...prices), highPrice: Math.max(...prices), offerCount: prices.length, url }
    : { '@type': 'Offer', priceCurrency: 'IDR', price: prices[0], url, availability: preorder ? 'https://schema.org/PreOrder' : 'https://schema.org/InStock' };
  return [
    {
      '@context': 'https://schema.org',
      '@type': 'Product',
      name: product.name,
      description: product.seoDescription ?? product.content.subheadline ?? product.name,
      ...(images.length ? { image: images } : {}),
      brand: { '@type': 'Brand', name: 'Mentor.QA' },
      offers,
    },
    {
      '@context': 'https://schema.org',
      '@type': 'BreadcrumbList',
      itemListElement: [
        { '@type': 'ListItem', position: 1, name: 'Mentor.QA', item: SITE_URL },
        { '@type': 'ListItem', position: 2, name: 'Produk', item: `${SITE_URL}/produk` },
        { '@type': 'ListItem', position: 3, name: product.name, item: url },
      ],
    },
  ];
}
