// Social-share link previews (WhatsApp, Instagram DM, Facebook, LinkedIn, Telegram, Slack)
// fetch the raw HTML and never execute JS, so react-helmet-async's per-route
// <title>/og:* tags (set client-side) never reach them — every shared link showed
// the same static index.html title/image. This intercepts known bot user-agents
// only, rewrites the relevant meta tags for the requested path, and serves that.
// Real browsers and Googlebot (which does render JS) are untouched.
// /personal-portfolio/** is not here: vercel.json rewrites those bots to
// api/qa-library-og, which also sends each page's own og:image (this file only
// swaps title and description into the generic index.html).

const BOT_UA = /facebookexternalhit|Facebot|Twitterbot|LinkedInBot|WhatsApp|TelegramBot|Slackbot|Discordbot|Pinterest|redditbot|SkypeUriPreview|Applebot|line-poker|vkShare/i;

interface RouteMeta {
  title: string;
  description: string;
}

const ROUTE_META: Record<string, RouteMeta> = {
  '/': {
    title: 'Mentoring QA & Kursus QA Online 1-on-1 | Mentor.QA',
    description:
      'Mentoring QA Engineer 1-on-1 bareng praktisi 6+ tahun pengalaman. Kursus manual testing, automation testing, API testing. Booking sesi mentor sekarang.',
  },
  '/portfolio': {
    title: 'Buat Portfolio QA Engineer Gratis | Mentor.QA',
    description:
      'Buat portfolio QA Engineer gratis di Mentor.QA: showcase proyek, sertifikasi, dan pengalaman kerja pakai link sendiri. Cocok fresh graduate sampai QA senior.',
  },
  '/mentoring/booking': {
    title: 'Booking Mentoring QA - Pilih Mentor & Jadwal | Mentor.QA',
    description:
      'Booking sesi mentoring QA 1-on-1. Pilih topik, mentor QA berpengalaman, dan jadwal yang sesuai untuk kelas atau kursus QA kamu.',
  },
};

function escapeHtml(s: string): string {
  return s.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

export default async function middleware(request: Request) {
  const ua = request.headers.get('user-agent') || '';
  if (!BOT_UA.test(ua)) return;

  const url = new URL(request.url);
  const meta = ROUTE_META[url.pathname];
  if (!meta) return;

  const origin = await fetch(new URL('/', request.url));
  let html = await origin.text();
  const title = escapeHtml(meta.title);
  const description = escapeHtml(meta.description);

  html = html
    .replace(/<title>.*?<\/title>/, `<title>${title}</title>`)
    .replace(/(name="description" content=")[^"]*(")/, `$1${description}$2`)
    .replace(/(property="og:title" content=")[^"]*(")/, `$1${title}$2`)
    .replace(/(property="og:description" content=")[^"]*(")/, `$1${description}$2`)
    .replace(/(property="og:url" content=")[^"]*(")/, `$1https://www.mentorqa.com${url.pathname}$2`)
    .replace(/(name="twitter:title" content=")[^"]*(")/, `$1${title}$2`)
    .replace(/(name="twitter:description" content=")[^"]*(")/, `$1${description}$2`);

  return new Response(html, { headers: { 'content-type': 'text/html; charset=utf-8' } });
}

export const config = {
  matcher: [
    '/',
    '/portfolio',
    '/mentoring/booking',
  ],
};
