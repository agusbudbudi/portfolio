// Structured data and crawler HTML for the /produk catalog, shared by the SPA
// (<Seo jsonLd>) and api/qa-library-og.ts (bots, Googlebot included, never run
// the SPA). Products come from the same buildCatalog() the page uses, copy from
// catalogContent.ts, so the two can't drift. Keep free of browser-only imports
// and keep runtime imports `.js` (the API runs this as Node ESM).
import { SITE_URL } from '../../../lib/pageSeo.js';
import { faqAnswerToPlainText, faqPageJsonLd } from '../../../lib/faqValidation.js';
import { formatRupiah } from '../../../lib/portfolioReview.js';
import type { CatalogGroup, CatalogItem } from '../../../lib/productCatalog';
import type { PublicFaq } from '../../../types/faq';
import { CATALOG_FINAL, CATALOG_FREE, CATALOG_GROUP_COPY, CATALOG_HERO, CATALOG_STEPS } from './catalogContent.js';

export const CATALOG_PATH = '/produk';

/** Sale state → schema.org availability (only listed states occur). */
const AVAILABILITY: Partial<Record<CatalogItem['saleState'], string>> = {
  open: 'https://schema.org/InStock',
  preorder: 'https://schema.org/PreOrder',
  upcoming: 'https://schema.org/PreSale',
};
const PAGE_URL = `${SITE_URL}${CATALOG_PATH}`;

const escapeHtml = (s: string) =>
  s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

/** "Rp49.000 / project", with "Mulai" for variants and per-project prices. */
export function catalogPriceLabel(item: Pick<CatalogItem, 'price' | 'from'> & { product: { unit: string | null } }): string {
  return `${item.from ? 'Mulai ' : ''}${formatRupiah(item.price)}${item.product.unit ? ` ${item.product.unit}` : ''}`;
}

export function catalogJsonLd(description: string, groups: CatalogGroup[], faqs: Pick<PublicFaq, 'question' | 'answer'>[] = []): Record<string, unknown>[] {
  const items = groups.flatMap((g) => g.items);
  return [
    ...(items.length
      ? [{
        '@context': 'https://schema.org',
        '@type': 'ItemList',
        name: 'Produk Mentor.QA',
        description,
        url: PAGE_URL,
        itemListElement: items.map(({ product: p, price, from, saleState }, i) => {
          const url = `${SITE_URL}/produk/${p.slug}`;
          const image = p.content.images?.[0]?.url ?? p.ogImageUrl ?? undefined;
          return {
            '@type': 'ListItem',
            position: i + 1,
            url,
            item: {
              '@type': 'Product',
              name: p.name,
              description: p.seoDescription ?? p.content.subheadline ?? p.name,
              ...(image ? { image } : {}),
              brand: { '@type': 'Brand', name: 'Mentor.QA' },
              url,
              // "Mulai" prices (variants, review per project) are a lowest price, not one fixed price.
              offers: from
                ? { '@type': 'AggregateOffer', priceCurrency: 'IDR', lowPrice: price, url }
                : { '@type': 'Offer', priceCurrency: 'IDR', price, url, availability: AVAILABILITY[saleState] ?? 'https://schema.org/InStock' },
            },
          };
        }),
      }]
      : []),
    {
      '@context': 'https://schema.org',
      '@type': 'BreadcrumbList',
      itemListElement: [
        { '@type': 'ListItem', position: 1, name: 'Mentor.QA', item: SITE_URL },
        { '@type': 'ListItem', position: 2, name: 'Produk', item: PAGE_URL },
      ],
    },
    ...(faqs.length ? [faqPageJsonLd(faqs)] : []),
  ];
}

/** The page's text for crawlers: hero, every group with its products and prices, comparison, steps, free path, FAQ. */
export function catalogBotHtml(groups: CatalogGroup[], faqs: Pick<PublicFaq, 'question' | 'answer'>[] = []): string {
  const e = escapeHtml;
  const heroHtml = `<h1>${e(CATALOG_HERO.headline.map((row) => row.map((w) => w.text).join(' ')).join(' '))}</h1><p>${e(CATALOG_HERO.sub)}</p>`;

  const groupsHtml = groups.map((g) => {
    const copy = CATALOG_GROUP_COPY[g.offer];
    return `<section id="${e(copy.anchor)}"><h2>${e(copy.title)}</h2><p>${e(copy.intro)}</p>${copy.cardNote ? `<p>${e(copy.cardNote)}</p>` : ''}${
      g.items.map((item) => {
        const p = item.product;
        const bullets = (p.content.includes?.length ? p.content.includes : p.content.features ?? []).slice(0, 3);
        const image = p.content.images?.[0];
        return `<article><h3><a href="${SITE_URL}/produk/${e(p.slug)}">${e(p.name)}</a></h3>${
          image ? `<img src="${e(image.url)}" alt="${e(image.alt)}" />` : ''
        }${p.content.subheadline ? `<p>${e(p.content.subheadline)}</p>` : ''}<p>${e(catalogPriceLabel(item))}</p>${
          bullets.length ? `<ul>${bullets.map((b) => `<li>${e(b)}</li>`).join('')}</ul>` : ''
        }</article>`;
      }).join('')
    }</section>`;
  }).join('');

  const compareHtml = groups.length > 1
    ? `<section><h2>Mana yang cocok?</h2><table><thead><tr><th></th>${groups.map((g) => `<th>${e(CATALOG_GROUP_COPY[g.offer].compare.label)}</th>`).join('')}</tr></thead><tbody>${
      ([['Format', 'format'], ['Hasil', 'time'], ['Syarat', 'needs'], ['Cocok kalau', 'bestFor']] as const).map(([label, key]) =>
        `<tr><th>${label}</th>${groups.map((g) => `<td>${e(CATALOG_GROUP_COPY[g.offer].compare[key])}</td>`).join('')}</tr>`).join('')
    }<tr><th>Harga mulai</th>${groups.map((g) => `<td>${e(formatRupiah(g.fromPrice))}</td>`).join('')}</tr></tbody></table></section>`
    : '';

  const stepsHtml = `<section><h2>Cara membeli</h2><ol>${CATALOG_STEPS.map((s) => `<li><h3>${e(s.title)}</h3><p>${e(s.description)}</p></li>`).join('')}</ol></section>`;

  const freeHtml = `<section><h2>${e(CATALOG_FREE.title)}</h2><p>${e(CATALOG_FREE.description)}</p><ul>${
    CATALOG_FREE.items.map((i) => `<li><a href="${SITE_URL}${i.to}">${e(i.title)}</a>: ${e(i.description)}</li>`).join('')
  }</ul></section>`;

  const faqHtml = faqs.length
    ? `<section id="faq"><h2>Pertanyaan umum</h2>${faqs.map((f) => `<h3>${e(f.question)}</h3><p>${e(faqAnswerToPlainText(f.answer))}</p>`).join('')}</section>`
    : '';

  const finalHtml = `<section><h2>${e(CATALOG_FINAL.title)}</h2><p>${e(CATALOG_FINAL.description)}</p></section>`;

  return `<main>${heroHtml}${groupsHtml}${compareHtml}${stepsHtml}${freeHtml}${faqHtml}${finalHtml}</main>`;
}
