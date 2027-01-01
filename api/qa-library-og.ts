import type { VercelRequest, VercelResponse } from '@vercel/node';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { readQaLibraryArticleBySlug } from './_lib/qaLibraryStore.js';
import { publicArticleView } from './_lib/qaLibraryPublic.js';
import { listQaCourses, readQaCourseBySlug } from './_lib/qaCourseStore.js';
import { readPublicByShareId, SHARE_ID_PATTERN } from './_lib/simulatorStore.js';
import { listMentors } from './_lib/mentorStore.js';
import { readPortfolioBySlug } from './_lib/portfolioStore.js';
import { readPublicCertificate } from './_lib/certificateStore.js';
import { certificateFileUrl, credentialId, normalizeCertificateCode } from '../src/lib/certificate.js';
import { DEFAULT_OG_IMAGE, SITE_URL, findPageSeo, ogImageUrl } from '../src/lib/pageSeo.js';
import { partnershipBotHtml, partnershipJsonLd } from '../src/features/partnership/data/partnershipSeo.js';
import { simulatorBotHtml, simulatorJsonLd, validSeoProjects, type SimSeoProject } from '../src/features/qa-simulator/data/simulatorSeo.js';
import { coursesBotHtml, coursesJsonLd } from '../src/features/qa-course/data/coursesSeo.js';
import { courseHeroImage } from '../src/features/qa-course/data/courseHeroImages.js';
import { readReviewSettings } from './_lib/portfolioReviewStore.js';
import { lowestReviewPrice } from '../src/lib/portfolioReview.js';
import { mayarConfigured } from './_lib/mayar.js';
import { listPublishedFaqs } from './_lib/faqStore.js';
import { faqAnswerToPlainText, faqPageJsonLd, faqsForLanding } from '../src/lib/faqValidation.js';
import { listProducts, readProductBySlug } from './_lib/productStore.js';
import { buildCatalog } from '../src/lib/productCatalog.js';
import { catalogBotHtml, catalogJsonLd } from '../src/features/orders/data/catalogSeo.js';
import { productJsonLd } from '../src/features/orders/lib/productSeo.js';
import { productFaqLanding } from '../src/types/faq.js';
import { formatRupiah } from '../src/lib/portfolioReview.js';
import { absoluteImageUrl, pageImages, type BotImage } from './_lib/pageImages.js';
import { HOME_VIDEO, homeVideoJsonLd } from '../src/features/home/data/homeVideo.js';
import {
  findGlossaryTerm, findInterviewQuestion, glossaryIndexBotHtml, glossaryIndexJsonLd, glossaryIndexSeo,
  glossaryTermBotHtml, glossaryTermJsonLd, glossaryTermSeo, interviewIndexBotHtml, interviewIndexJsonLd,
  interviewIndexSeo, interviewQuestionBotHtml, interviewQuestionJsonLd, interviewQuestionSeo,
} from '../src/features/qa-reference/data/referenceSeo.js';
import { salaryBotHtml, salaryJsonLd, salarySeo } from '../src/features/qa-salary/data/salarySeo.js';

// Bot-only HTML shell for /qa-library/:slug — vercel.json rewrites requests
// whose User-Agent matches a known crawler (social preview bots + search
// engines) here before they'd hit the SPA's static index.html. Non-JS
// crawlers never run react-helmet-async, so without this they'd see the
// generic site-wide OG tags baked into index.html instead of the article's
// own title/description/thumbnail. Real browsers never match the rewrite
// and get the normal React app.

function escapeHtml(s: string): string {
  return s
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

// Social platforms (LinkedIn, Facebook, WhatsApp, X) don't render SVG as a
// preview image, so an SVG thumbnail falls back to the site's default card.
function ogImage(...candidates: (string | undefined)[]): string {
  const usable = candidates.find((u) => u && !/\.svg(\?|$)/i.test(u));
  return usable ?? DEFAULT_OG_IMAGE;
}

// Real <img> tags with alt text: Googlebot reads this HTML, never the SPA, so
// these are the only page images Google Images can see (besides og:image).
// SVGs are skipped (Google Images doesn't index them as photos).
function imagesHtml(images: (BotImage | null | undefined | false | '')[]): string {
  const usable = images.filter((i): i is BotImage => !!i && !!i.src && !/\.svg(\?|$)/i.test(i.src));
  if (!usable.length) return '';
  return usable
    .map((i) => `<figure><img src="${escapeHtml(absoluteImageUrl(i.src))}" alt="${escapeHtml(i.alt)}" loading="lazy" /></figure>`)
    .join('');
}

interface OgPage {
  url: string;
  title: string;
  description: string;
  /** og:/twitter: copy; falls back to title/description. */
  shareTitle?: string;
  shareDescription?: string;
  image: string;
  type: 'article' | 'website' | 'profile';
  noindex?: boolean;
  jsonLd?: object | object[];
  bodyHtml: string;
}

function renderOgHtml(p: OgPage): string {
  const title = escapeHtml(p.title);
  const description = escapeHtml(p.description);
  const shareTitle = escapeHtml(p.shareTitle ?? p.title);
  const shareDescription = escapeHtml(p.shareDescription ?? p.description);
  const image = escapeHtml(p.image);
  return `<!doctype html>
<html lang="id">
<head>
<meta charset="UTF-8" />
<meta name="viewport" content="width=device-width, initial-scale=1.0" />
<title>${title}</title>
<meta name="description" content="${description}" />
${p.noindex ? '<meta name="robots" content="noindex, nofollow" />\n' : ''}<link rel="canonical" href="${p.url}" />
<meta property="og:type" content="${p.type}" />
<meta property="og:site_name" content="Mentor.QA | QA Engineer" />
<meta property="og:title" content="${shareTitle}" />
<meta property="og:description" content="${shareDescription}" />
<meta property="og:url" content="${p.url}" />
<meta property="og:image" content="${image}" />
<meta property="og:locale" content="id_ID" />
<meta name="twitter:card" content="summary_large_image" />
<meta name="twitter:title" content="${shareTitle}" />
<meta name="twitter:description" content="${shareDescription}" />
<meta name="twitter:image" content="${image}" />
${p.jsonLd ? `<script type="application/ld+json">${JSON.stringify(p.jsonLd).replace(/</g, '\\u003c')}</script>\n` : ''}</head>
<body>
${p.bodyHtml}
</body>
</html>`;
}

function sendHtml(res: VercelResponse, status: number, html: string, cache: string) {
  res.setHeader('Content-Type', 'text/html; charset=utf-8');
  res.setHeader('Cache-Control', cache);
  return res.status(status).send(html);
}

const firstParam = (v: unknown) => (typeof v === 'string' ? v : Array.isArray(v) ? String(v[0] ?? '') : '');

// /courses/:slug for bots: the course's own title, description and card.
async function handleCourse(res: VercelResponse, slug: string) {
  const course = slug ? await readQaCourseBySlug(slug) : null;
  if (!course || course.status !== 'published') return sendHtml(res, 404, notFoundHtml(), 'no-store');
  const url = `${SITE_URL}/courses/${course.slug}`;
  const description = course.seoMetaDescription || course.description;
  return sendHtml(res, 200, renderOgHtml({
    url,
    title: course.seoMetaTitle || `${course.title} | QA Course`,
    description,
    image: ogImage(course.seoOgImage, course.thumbnailUrl, ogImageUrl('courses')),
    type: 'website',
    jsonLd: {
      '@context': 'https://schema.org',
      '@type': 'Course',
      name: course.title,
      description: course.description,
      url,
      inLanguage: 'id',
      isAccessibleForFree: true,
      provider: { '@type': 'Organization', name: 'Mentor.QA', url: SITE_URL },
    },
    bodyHtml: `<main><h1>${escapeHtml(course.title)}</h1>${imagesHtml([
      course.thumbnailUrl && { src: course.thumbnailUrl, alt: `Thumbnail ${course.title}` },
      // the page's hero cut-out (per course, else the default photo)
      { src: courseHeroImage(course.slug).src, alt: courseHeroImage(course.slug).alt },
    ])}<p>${escapeHtml(description)}</p><ol>${course.modules
      .map((m) => `<li>${escapeHtml(m.title)}</li>`)
      .join('')}</ol></main>`,
  }), 'public, max-age=0, s-maxage=300, stale-while-revalidate=3600');
}

// Shared simulator portfolio for bots (LinkedIn preview of a learner's link):
// owner + project name, never indexed. Project titles live in static JSON,
// read from this deployment's own origin.
async function handleShare(req: VercelRequest, res: VercelResponse, shareId: string) {
  const found = SHARE_ID_PATTERN.test(shareId) ? await readPublicByShareId(shareId) : null;
  if (!found) return sendHtml(res, 404, notFoundHtml(), 'no-store');
  const { portfolio } = found;
  let product = portfolio.projectId;
  let projectTitle = '';
  try {
    const host = req.headers['x-forwarded-host'] ?? req.headers.host;
    const proto = req.headers['x-forwarded-proto'] ?? 'https';
    const r = await fetch(`${proto}://${host}/qa-simulator/config/${encodeURIComponent(portfolio.projectId)}.json`);
    if (r.ok) {
      const project = (await r.json()) as { product?: string; title?: string };
      product = project.product ?? product;
      projectTitle = project.title ?? '';
    }
  } catch {
    // Fall back to the project id; the preview still works.
  }
  const url = `${SITE_URL}/qa-simulator/${portfolio.projectId}/portfolio/${portfolio.shareId}`;
  const title = `Portfolio QA: ${portfolio.owner.name} · ${product}`;
  const description = `QA case study ${projectTitle ? `"${projectTitle}" ` : ''}oleh ${portfolio.owner.name}: analisis PRD, test case, dan bug report yang dikerjakan di QA Simulator Mentor.QA.`;
  return sendHtml(res, 200, renderOgHtml({
    url,
    title,
    description,
    image: ogImageUrl('qa-simulator'),
    type: 'profile',
    noindex: true,
    bodyHtml: `<main><h1>${escapeHtml(title)}</h1><p>${escapeHtml(description)}</p></main>`,
  }), 'public, max-age=0, s-maxage=10');
}

const CACHE_PUBLIC = 'public, max-age=0, s-maxage=300, stale-while-revalidate=3600';
const clip = (s: string, n = 200) => (s.length > n ? `${s.slice(0, n - 1).trimEnd()}…` : s);

function homeVideoHtml(): string {
  return `<section><h2>${escapeHtml(HOME_VIDEO.title)}</h2><p>${escapeHtml(HOME_VIDEO.description)}</p>`
    + `<video controls preload="none" src="${escapeHtml(absoluteImageUrl(HOME_VIDEO.src))}" poster="${escapeHtml(absoluteImageUrl(HOME_VIDEO.poster))}"></video></section>`;
}

// Static public pages (/, /courses, /mentoring, ...): copy + image from
// src/lib/pageSeo.ts, the same map the SPA's <Seo> reads.
function handlePage(res: VercelResponse, path: string) {
  const seo = findPageSeo(path);
  if (!seo) return sendHtml(res, 404, notFoundHtml(), 'no-store');
  return sendHtml(res, 200, renderOgHtml({
    url: `${SITE_URL}${seo.path === '/' ? '/' : seo.path}`,
    title: seo.title,
    description: seo.description,
    shareTitle: seo.shareTitle,
    shareDescription: seo.shareDescription,
    image: seo.image,
    noindex: seo.noindex,
    type: seo.path.startsWith('/personal-portfolio') ? 'profile' : 'website',
    // /kerjasama: full offer list + FAQ and its structured data (Googlebot reads this HTML).
    ...(seo.path === '/kerjasama'
      ? { jsonLd: partnershipJsonLd(seo.title, seo.description), bodyHtml: partnershipBotHtml(seo.title, seo.description) + imagesHtml(pageImages(seo.path)) }
      : seo.path === '/'
      // home: the "Cara belajar" video as a VideoObject + a <video> Google can find
      ? { jsonLd: homeVideoJsonLd, bodyHtml: `<main><h1>${escapeHtml(seo.title)}</h1><p>${escapeHtml(seo.description)}</p>${homeVideoHtml()}${imagesHtml(pageImages(seo.path))}</main>` }
      : { bodyHtml: `<main><h1>${escapeHtml(seo.title)}</h1><p>${escapeHtml(seo.description)}</p>${imagesHtml(pageImages(seo.path))}</main>` }),
  }), CACHE_PUBLIC);
}

// /glosarium-qa[/:slug] and /interview-qa[/:slug]: static data in
// src/features/qa-reference/data, the same copy the SPA renders.
const CACHE_REFERENCE = 'public, max-age=0, s-maxage=3600, stale-while-revalidate=86400';

function handleReference(res: VercelResponse, kind: 'glossary' | 'interview', slug: string) {
  if (kind === 'glossary') {
    const term = slug ? findGlossaryTerm(slug) : null;
    if (slug && !term) return sendHtml(res, 404, notFoundHtml(), 'no-store');
    const seo = term ? glossaryTermSeo(term) : glossaryIndexSeo();
    return sendHtml(res, 200, renderOgHtml({
      url: `${SITE_URL}${seo.path}`, title: seo.title, description: seo.description,
      shareTitle: seo.shareTitle, shareDescription: seo.shareDescription, image: seo.image,
      type: term ? 'article' : 'website',
      jsonLd: term ? glossaryTermJsonLd(term) : glossaryIndexJsonLd(),
      bodyHtml: term ? glossaryTermBotHtml(term) : glossaryIndexBotHtml(),
    }), CACHE_REFERENCE);
  }
  const question = slug ? findInterviewQuestion(slug) : null;
  if (slug && !question) return sendHtml(res, 404, notFoundHtml(), 'no-store');
  const seo = question ? interviewQuestionSeo(question) : interviewIndexSeo();
  return sendHtml(res, 200, renderOgHtml({
    url: `${SITE_URL}${seo.path}`, title: seo.title, description: seo.description,
    shareTitle: seo.shareTitle, shareDescription: seo.shareDescription, image: seo.image,
    type: question ? 'article' : 'website',
    jsonLd: question ? interviewQuestionJsonLd(question) : interviewIndexJsonLd(),
    bodyHtml: question ? interviewQuestionBotHtml(question) : interviewIndexBotHtml(),
  }), CACHE_REFERENCE);
}

// /gaji-qa: static survey data in src/features/qa-salary/data (ISQA 2026).
function handleSalary(res: VercelResponse) {
  const seo = salarySeo();
  return sendHtml(res, 200, renderOgHtml({
    url: `${SITE_URL}${seo.path}`, title: seo.title, description: seo.description,
    shareTitle: seo.shareTitle, shareDescription: seo.shareDescription, image: seo.image,
    type: 'article', jsonLd: salaryJsonLd(), bodyHtml: salaryBotHtml(),
  }), CACHE_REFERENCE);
}

// /mentor/:slug — same visibility as the public page (verified mentors only).
async function handleMentor(res: VercelResponse, id: string) {
  const mentor = id ? (await listMentors({ verifiedOnly: true })).find((m) => m.id === id) : undefined;
  if (!mentor) return sendHtml(res, 404, notFoundHtml(), 'no-store');
  const description = clip(mentor.bio || `Mentor QA di Mentor.QA. Keahlian: ${mentor.expertise.join(', ')}.`);
  return sendHtml(res, 200, renderOgHtml({
    url: `${SITE_URL}/mentor/${encodeURIComponent(mentor.id)}`,
    title: `${mentor.name} - Mentor QA | Mentor.QA`,
    description,
    shareTitle: `Mentoring QA 1-on-1 bareng ${mentor.name}`,
    image: ogImageUrl('mentoring'),
    type: 'profile',
    bodyHtml: `<main><h1>${escapeHtml(mentor.name)}</h1>${imagesHtml([
      mentor.avatar && { src: mentor.avatar, alt: `${mentor.name}, mentor QA di Mentor.QA` },
    ])}<p>${escapeHtml(description)}</p></main>`,
  }), CACHE_PUBLIC);
}

// /portfolio/:slug — published portfolios only; the owner's photo when it's
// a raster image, else the Portfolio QA card.
async function handlePortfolio(res: VercelResponse, slug: string) {
  const portfolio = slug ? await readPortfolioBySlug(slug) : null;
  if (!portfolio || portfolio.status !== 'published') return sendHtml(res, 404, notFoundHtml(), 'no-store');
  const { profile } = portfolio.data;
  const description = clip(profile.bio || `${profile.role ?? 'QA Engineer'}. Lihat project, skill, dan sertifikasinya di Mentor.QA.`);
  return sendHtml(res, 200, renderOgHtml({
    url: `${SITE_URL}/portfolio/${encodeURIComponent(portfolio.slug)}`,
    title: `${profile.name} - Portfolio QA | Mentor.QA`,
    description,
    shareTitle: `${profile.name}${profile.role ? `, ${profile.role}` : ''} | Portfolio QA`,
    image: ogImage(profile.photo, ogImageUrl('portfolio')),
    type: 'profile',
    bodyHtml: `<main><h1>${escapeHtml(profile.name)}</h1>${imagesHtml([
      profile.photo && { src: profile.photo, alt: `${profile.name}${profile.role ? `, ${profile.role}` : ''}` },
    ])}<p>${escapeHtml(description)}</p></main>`,
  }), CACHE_PUBLIC);
}

// The simulator's project list is static JSON on this deployment (not bundled
// into this function), read over HTTP from the same host. [] on any failure.
async function fetchSimulatorProjects(req: VercelRequest): Promise<SimSeoProject[]> {
  try {
    const host = req.headers['x-forwarded-host'] ?? req.headers.host;
    const proto = req.headers['x-forwarded-proto'] ?? 'https';
    const r = await fetch(`${proto}://${host}/qa-simulator/config/index.json`);
    if (!r.ok) return [];
    const index = (await r.json()) as { projects?: unknown };
    return validSeoProjects(index.projects);
  } catch {
    return [];
  }
}

// /qa-simulator landing: the full landing copy (projects, tasks, how a phase
// runs, case study, what comes after, interview questions, FAQ) plus Course /
// FAQPage structured data, from the same data the SPA renders
// (simulatorSeo.ts). Each part that can't load (index, FAQ DB, review
// settings) is left out, never the whole page. `known` = projects a caller
// already fetched (handleProject's fallback), so the index isn't read twice.
async function handleSimulatorLanding(req: VercelRequest, res: VercelResponse, known?: SimSeoProject[]) {
  const seo = findPageSeo('/qa-simulator');
  if (!seo) return sendHtml(res, 404, notFoundHtml(), 'no-store');
  const [projects, faqs, reviewsOpen] = await Promise.all([
    known ?? fetchSimulatorProjects(req),
    listPublishedFaqs().then((all) => faqsForLanding(all, 'qa-simulator')).catch(() => []),
    // same rule as the SPA's "Setelah simulasi" (public pricing endpoint)
    // online payment counts only when the gateway is configured here (offerSettings in the API)
    readReviewSettings().then(({ settings }) => lowestReviewPrice({ ...settings, onlinePayment: settings.onlinePayment && mayarConfigured() }) !== null).catch(() => false),
  ]);
  return sendHtml(res, 200, renderOgHtml({
    url: `${SITE_URL}${seo.path}`,
    title: seo.title,
    description: seo.description,
    shareTitle: seo.shareTitle,
    shareDescription: seo.shareDescription,
    image: seo.image,
    noindex: seo.noindex,
    type: 'website',
    jsonLd: simulatorJsonLd(seo.description, projects, faqs),
    bodyHtml: simulatorBotHtml(seo.description, projects, faqs, { reviewsOpen }) + imagesHtml(pageImages(seo.path)),
  }), CACHE_PUBLIC);
}

// /courses landing: hero, the published courses in learning-path order (with
// links), how it works, the comparison, FAQ, plus Course ItemList / breadcrumb
// / FAQPage structured data, from the same copy the SPA renders
// (qa-course/data/landingContent.ts via coursesSeo.ts). A part that can't load
// (course list, FAQ DB) is left out, never the whole page.
async function handleCoursesLanding(res: VercelResponse) {
  const seo = findPageSeo('/courses');
  if (!seo) return sendHtml(res, 404, notFoundHtml(), 'no-store');
  const [courses, faqs] = await Promise.all([
    listQaCourses({ publishedOnly: true }).catch(() => []),
    listPublishedFaqs().then((all) => faqsForLanding(all, 'courses')).catch(() => []),
  ]);
  return sendHtml(res, 200, renderOgHtml({
    url: `${SITE_URL}${seo.path}`,
    title: seo.title,
    description: seo.description,
    shareTitle: seo.shareTitle,
    shareDescription: seo.shareDescription,
    image: seo.image,
    noindex: seo.noindex,
    type: 'website',
    jsonLd: coursesJsonLd(seo.description, courses, faqs),
    bodyHtml: coursesBotHtml(courses, faqs) + imagesHtml([
      ...pageImages(seo.path),
      // course thumbnails, like the course pages' own bot HTML
      ...courses.map((c) => c.thumbnailUrl && { src: c.thumbnailUrl, alt: `Thumbnail ${c.title}` }),
    ]),
  }), CACHE_PUBLIC);
}

// /produk catalog: every listed product (same buildCatalog() rules as the SPA:
// active, not closed, Portfolio Review only while reviews are open) with price
// and link, the comparison, how buying works, FAQ, plus ItemList / breadcrumb /
// FAQPage. A part that can't load is left out, never the whole page.
async function handleProductCatalog(res: VercelResponse) {
  const seo = findPageSeo('/produk');
  if (!seo) return sendHtml(res, 404, notFoundHtml(), 'no-store');
  const [products, faqs, reviewFrom] = await Promise.all([
    listProducts().catch(() => []),
    listPublishedFaqs().then((all) => faqsForLanding(all, 'produk')).catch(() => []),
    readReviewSettings().then(({ settings }) => lowestReviewPrice({ ...settings, onlinePayment: settings.onlinePayment && mayarConfigured() })).catch(() => null),
  ]);
  const groups = buildCatalog(products, { nowMs: Date.now(), reviewFrom });
  return sendHtml(res, 200, renderOgHtml({
    url: `${SITE_URL}${seo.path}`,
    title: seo.title,
    description: seo.description,
    shareTitle: seo.shareTitle,
    shareDescription: seo.shareDescription,
    image: seo.image,
    noindex: seo.noindex,
    type: 'website',
    jsonLd: catalogJsonLd(seo.description, groups, faqs),
    bodyHtml: catalogBotHtml(groups, faqs) + imagesHtml(pageImages(seo.path)),
  }), CACHE_PUBLIC);
}

// /qa-simulator/:projectId
async function handleProject(req: VercelRequest, res: VercelResponse, projectId: string) {
  const projects = await fetchSimulatorProjects(req);
  const project = projects.find((p) => p.id === projectId);
  if (!project) return handleSimulatorLanding(req, res, projects);
  const description = clip(project.summary);
  return sendHtml(res, 200, renderOgHtml({
    url: `${SITE_URL}/qa-simulator/${encodeURIComponent(project.id)}`,
    title: `${project.title} | QA Simulator`,
    description,
    shareTitle: `Simulasi QA: ${project.title}`,
    image: ogImageUrl('qa-simulator'),
    type: 'website',
    bodyHtml: `<main><h1>${escapeHtml(project.title)}</h1><p>${escapeHtml(description)}</p></main>`,
  }), CACHE_PUBLIC);
}

// /c/:code for bots: the LinkedIn / WhatsApp preview of a certificate's
// verification link, with the rendered certificate card as og:image.
async function handleCertificate(res: VercelResponse, rawCode: string) {
  const code = normalizeCertificateCode(rawCode);
  const cert = code ? await readPublicCertificate(code) : null;
  if (!cert) return sendHtml(res, 404, notFoundHtml(), 'no-store');
  const url = `${SITE_URL}/c/${cert.code}`;
  const program = cert.kind === 'simulator' ? `QA Simulator ${cert.snapshot.title}` : `QA Course ${cert.snapshot.title}`;
  if (cert.revoked) {
    return sendHtml(res, 200, renderOgHtml({
      url, title: 'Sertifikat tidak berlaku | Mentor.QA', description: 'Sertifikat ini sudah dicabut oleh Mentor.QA.',
      image: DEFAULT_OG_IMAGE, type: 'website', noindex: true, bodyHtml: '<main><h1>Sertifikat tidak berlaku</h1></main>',
    }), 'public, max-age=0, s-maxage=300');
  }
  const title = `${cert.recipientName} menyelesaikan ${program} | Mentor.QA`;
  const description = `Certificate of Completion ${credentialId(cert.kind, cert.code)}: ${cert.snapshot.items.join(', ')}. Diverifikasi Mentor.QA.`;
  return sendHtml(res, 200, renderOgHtml({
    url,
    title,
    description,
    shareTitle: `Certificate of Completion: ${cert.recipientName}`,
    shareDescription: `${program}. ${cert.snapshot.items.join(', ')}.`,
    image: `${SITE_URL}${certificateFileUrl(cert.code, 'og.png', cert.updatedAt)}`,
    type: 'website',
    noindex: true,
    bodyHtml: `<main><h1>${escapeHtml(title)}</h1><p>${escapeHtml(description)}</p></main>`,
  }), 'public, max-age=0, s-maxage=300, stale-while-revalidate=600');
}

const CERTIFICATE_FILE_FORMATS = { 'og': 'og', 'png': 'png', 'pdf': 'pdf' } as const;

// /c/:code/{og.png,certificate.png,certificate.pdf} (rewritten here by
// vercel.json): the certificate rendered on demand. The renderer (satori,
// resvg, pdf-lib) is imported lazily so the other bot previews served by this
// function don't pay for it on a cold start.
async function handleCertificateFile(req: VercelRequest, res: VercelResponse) {
  const code = normalizeCertificateCode(firstParam(req.query.code));
  const formatParam = firstParam(req.query.format);
  const format = Object.hasOwn(CERTIFICATE_FILE_FORMATS, formatParam)
    ? CERTIFICATE_FILE_FORMATS[formatParam as keyof typeof CERTIFICATE_FILE_FORMATS]
    : null;
  const cert = code && format ? await readPublicCertificate(code) : null;
  if (!cert || cert.revoked || !format) {
    res.setHeader('Cache-Control', 'public, s-maxage=60');
    return res.status(404).json({ error: 'not_found' });
  }
  const { renderCertificate, certificateFileName } = await import('./_lib/certificateRender.js');
  const { body, contentType } = await renderCertificate(cert, format);
  res.setHeader('Content-Type', contentType);
  // A versioned URL (?v= = template version + updated_at) never changes
  // content, but a revoke must still take effect: cache for a day at the edge
  // (an hour in browsers), not for good. Unversioned URLs refresh in minutes.
  res.setHeader('Cache-Control', firstParam(req.query.v)
    ? 'public, max-age=3600, s-maxage=86400'
    : 'public, max-age=0, s-maxage=300');
  if (format !== 'og') {
    const disposition = firstParam(req.query.download) === '1' ? 'attachment' : 'inline';
    res.setHeader('Content-Disposition', `${disposition}; filename="${certificateFileName(cert, format)}"`);
  }
  return res.status(200).send(body);
}

function notFoundHtml(): string {
  return '<!doctype html><html lang="id"><head><meta charset="UTF-8" /><meta name="robots" content="noindex, nofollow" /><title>Halaman tidak ditemukan | Mentor.QA</title></head><body>Halaman tidak ditemukan.</body></html>';
}

// Product page (/produk/:slug) for bots: real title, description, price,
// what's included and its FAQ, plus Product + FAQPage JSON-LD. Active only.
async function handleProduct(res: VercelResponse, slug: string) {
  const product = slug ? await readProductBySlug(slug).catch(() => null) : null;
  if (!product || product.status !== 'active') return sendHtml(res, 404, notFoundHtml(), 'no-store');
  const path = `/produk/${product.slug}`;
  const url = `${SITE_URL}${path}`;
  const c = product.content;
  const description = product.seoDescription || c.subheadline || product.name;
  const faqs = await listPublishedFaqs().then((all) => faqsForLanding(all, productFaqLanding(product.id))).catch(() => []);
  const bullets = c.includes?.length ? c.includes : c.features ?? [];
  const prices = product.variants.length
    ? `<ul>${product.variants.map((v) => `<li>${escapeHtml(v.label)}: ${escapeHtml(formatRupiah(v.price))}</li>`).join('')}</ul>`
    : `<p>Harga: ${escapeHtml(formatRupiah(product.price))}${product.unit ? ` ${escapeHtml(product.unit)}` : ''}</p>`;
  return sendHtml(res, 200, renderOgHtml({
    url,
    title: product.seoTitle || `${product.name} | Mentor.QA`,
    description,
    image: ogImage(product.ogImageUrl ?? c.images?.[0]?.url, DEFAULT_OG_IMAGE),
    type: 'website',
    jsonLd: [...productJsonLd(product, path), ...(faqs.length ? [faqPageJsonLd(faqs)] : [])],
    bodyHtml: `<main><h1>${escapeHtml(c.headline || product.name)}</h1><p>${escapeHtml(description)}</p>${imagesHtml((c.images ?? []).map((im) => ({ src: im.url, alt: im.alt })))}${prices}${
      bullets.length ? `<h2>Yang kamu dapat</h2><ul>${bullets.map((b) => `<li>${escapeHtml(b)}</li>`).join('')}</ul>` : ''
    }${c.sample ? `<h2>${escapeHtml(c.sample.title)}</h2><p>${escapeHtml(c.sample.question)}</p>${c.sample.answer.map((a) => `<p>${escapeHtml(a)}</p>`).join('')}` : ''}${
      c.previews?.length ? `<h2>${escapeHtml(c.previewsTitle || 'Preview ebook di dalam kit')}</h2>${c.previews.map((p) => `<h3>${escapeHtml(p.title)}</h3>${imagesHtml([{ src: p.url, alt: p.title }])}${p.description ? `<p>${escapeHtml(p.description)}</p>` : ''}`).join('')}` : ''
    }${
      faqs.length ? `<h2>Pertanyaan umum</h2>${faqs.map((f) => `<h3>${escapeHtml(f.question)}</h3><p>${escapeHtml(faqAnswerToPlainText(f.answer))}</p>`).join('')}` : ''
    }</main>`,
  }), 'public, max-age=0, s-maxage=300, stale-while-revalidate=3600');
}

export default async function handler(req: VercelRequest, res: VercelResponse) {
  // One function serves every bot-only preview (Hobby plan function cap):
  // ?type=course&slug=… · ?type=share&shareId=… · ?type=page&path=… ·
  // ?type=mentor&slug=… · ?type=portfolio&slug=… · ?type=project&id=… ·
  // ?type=certificate&code=… · ?type=certificate-file&code=…&format=og|png|pdf ·
  // ?type=glossary[&slug=…] · ?type=interview[&slug=…] · ?type=product&slug=… ·
  // default: library article.
  const type = firstParam(req.query.type);
  if (type === 'course') return handleCourse(res, firstParam(req.query.slug));
  if (type === 'share') return handleShare(req, res, firstParam(req.query.shareId));
  if (type === 'page') {
    const path = firstParam(req.query.path);
    const page = path.replace(/^\/+|\/+$/g, '');
    if (page === 'qa-simulator') return handleSimulatorLanding(req, res);
    if (page === 'courses') return handleCoursesLanding(res);
    if (page === 'produk') return handleProductCatalog(res);
    return handlePage(res, path);
  }
  if (type === 'mentor') return handleMentor(res, firstParam(req.query.slug));
  if (type === 'portfolio') return handlePortfolio(res, firstParam(req.query.slug));
  if (type === 'project') return handleProject(req, res, firstParam(req.query.id));
  if (type === 'certificate') return handleCertificate(res, firstParam(req.query.code));
  if (type === 'certificate-file') return handleCertificateFile(req, res);
  if (type === 'glossary' || type === 'interview') return handleReference(res, type, firstParam(req.query.slug));
  if (type === 'salary') return handleSalary(res);
  if (type === 'product') return handleProduct(res, firstParam(req.query.slug));

  const slugParam = req.query.slug;
  const slug = typeof slugParam === 'string' ? slugParam : Array.isArray(slugParam) ? slugParam[0] : '';
  const stored = slug ? await readQaLibraryArticleBySlug(slug) : null;

  if (!stored || stored.status !== 'published') {
    res.setHeader('Content-Type', 'text/html; charset=utf-8');
    res.setHeader('Cache-Control', 'no-store');
    return res.status(404).send(notFoundHtml());
  }

  // Same content readers get: a course-only article is cut to its preview,
  // so crawlers never see (or index) the locked part.
  const article = await publicArticleView(stored, undefined);
  const course = article.preview?.courses[0];
  const url = `${SITE_URL}/qa-library/${article.slug}`;
  const title = escapeHtml(article.seoMetaTitle || `${article.title} | QA Library`);
  const description = escapeHtml(article.seoMetaDescription || article.excerpt);
  const image = escapeHtml(ogImage(article.seoOgImage, article.thumbnailUrl, ogImageUrl('qa-library')));
  const bodyHtml = renderToStaticMarkup(React.createElement(ReactMarkdown, { remarkPlugins: [remarkGfm] }, article.body))
    + (course
      ? `<p>Lanjutan artikel ini ada di course <a href="${SITE_URL}/courses/${escapeHtml(course.slug)}">${escapeHtml(course.title)}</a> (lesson ${course.lessonNumber} dari ${course.totalLessons}).</p>`
      : '');

  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'Article',
    headline: article.title,
    description: article.excerpt,
    image: article.thumbnailUrl ? [article.thumbnailUrl] : undefined,
    datePublished: article.createdAt,
    dateModified: article.updatedAt,
    author: { '@type': 'Person', name: article.authorName },
    mainEntityOfPage: { '@type': 'WebPage', '@id': url },
    isPartOf: course ? { '@type': 'Course', name: course.title, url: `${SITE_URL}/courses/${course.slug}` } : undefined,
  };

  const html = `<!doctype html>
<html lang="id">
<head>
<meta charset="UTF-8" />
<meta name="viewport" content="width=device-width, initial-scale=1.0" />
<title>${title}</title>
<meta name="description" content="${description}" />
<link rel="canonical" href="${url}" />
<meta property="og:type" content="article" />
<meta property="og:site_name" content="Mentor.QA | QA Engineer" />
<meta property="og:title" content="${title}" />
<meta property="og:description" content="${description}" />
<meta property="og:url" content="${url}" />
<meta property="og:image" content="${image}" />
<meta property="og:locale" content="id_ID" />
<meta name="twitter:card" content="summary_large_image" />
<meta name="twitter:title" content="${title}" />
<meta name="twitter:description" content="${description}" />
<meta name="twitter:image" content="${image}" />
<script type="application/ld+json">${JSON.stringify(jsonLd).replace(/</g, '\\u003c')}</script>
</head>
<body>
<article>
<h1>${escapeHtml(article.title)}</h1>
${imagesHtml([article.thumbnailUrl && { src: article.thumbnailUrl, alt: article.title }])}
<p>${description}</p>
${bodyHtml}
</article>
</body>
</html>`;

  res.setHeader('Content-Type', 'text/html; charset=utf-8');
  res.setHeader('Cache-Control', 'public, max-age=0, s-maxage=300, stale-while-revalidate=3600');
  return res.status(200).send(html);
}
