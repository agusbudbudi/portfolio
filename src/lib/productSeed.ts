// First version of the product catalog. Written into `products` once (INSERT
// OR IGNORE by id, see api/_lib/productStore.ts); after that the database is the
// source of truth and admins edit products in Admin › Produk (FAQ: Admin ›
// Content › FAQ, landing "QA Interview Kit"). Also the fallback
// when GET /api/products fails, so pricing never disappears.
// Keep free of browser-only imports (read by the API).
import type { Product } from '../types/commerce';

const SEEDED_AT = '2027-01-01T00:00:00.000Z';

type Seed = Omit<Product, 'createdAt' | 'updatedAt' | 'slug' | 'publishedAt'> & { slug?: string };

const base = {
  compareAtPrice: null, unit: null, variants: [], maxPerUser: null, saleStartsAt: null, saleEndsAt: null,
  preorderUntil: null, deliveryDate: null, deliveryUrl: null, kitId: null, seoTitle: null, seoDescription: null, ogImageUrl: null,
} satisfies Partial<Seed>;

/** Interview kit (PRD 1). Seeded as draft: content is a draft for review, the admin publishes it. */
const INTERVIEW_KIT: Seed = {
  ...base,
  id: 'interview-kit',
  name: 'QA Interview & Portfolio Kit',
  offer: 'kit',
  fulfillment: 'digital_delivery',
  status: 'draft',
  price: 79000,
  unit: 'sekali bayar',
  maxPerUser: 1,
  // Pre-order until 31 Jan 2027 23:59:59 WIB; delivered by 1 Feb 2027.
  preorderUntil: '2027-01-31T16:59:59.999Z',
  deliveryDate: '2027-02-01',
  sortOrder: 10,
  seoTitle: 'QA Interview & Portfolio Kit: Contoh Jawaban Interview | Mentor.QA',
  seoDescription: 'Kit persiapan interview QA junior: 30 pertanyaan dengan contoh jawaban, project SplitBill dikerjakan lengkap, panduan portfolio, dan template test case.',
  ogImageUrl: 'https://www.mentorqa.com/shared/img/og/kit-interview-qa.png',
  content: {
    headline: 'Siap jawab interview QA dengan contoh kerja nyata',
    subheadline: 'Pertanyaan interview dengan contoh jawaban, satu project QA yang dikerjakan lengkap, dan panduan merapikan portfolio, untuk kamu pelajari sebelum bertemu recruiter.',
    includes: [
      '30 pertanyaan interview QA junior dengan contoh jawaban, alasan ditanyakan, pertanyaan lanjutan, dan template jawaban versi kamu',
      'Satu project SplitBill yang dikerjakan lengkap: analisis PRD, test scenario, test case, bug report, dan test summary Go / No-Go, bisa dilihat langsung di PRD dan di aplikasi staging',
      'Panduan merapikan portfolio QA, dengan contoh project terisi dan checklist sebelum melamar',
      'Panduan menceritakan project simulasi saat interview, langkah demi langkah',
      'Template test case dan test plan, plus contoh bug report dan test summary yang sudah terisi',
      'Rencana belajar 7 hari dan checklist hari interview',
    ],
    sample: {
      title: 'Contoh isi kit',
      question: 'Ceritakan project QA yang pernah kamu kerjakan.',
      answer: [
        'Saya mengerjakan project SplitBill di QA Simulator Mentor.QA, aplikasi patungan tagihan dengan fitur pajak, service charge, dan metode pembagian. Tugas saya mengawal kualitasnya dari PRD sampai rekomendasi rilis.',
        'Dari PRD v1.0 saya menemukan 21 gap, misalnya aturan pembulatan saat Rp 100.000 dibagi 3 yang belum ada, lalu menulis pertanyaan ke PM. Setelah PRD v1.1, saya menyusun 22 test scenario dan 16 test case, termasuk perhitungan manual untuk pajak setelah service dan pembulatan.',
        'Di staging saya menemukan 13 bug, 3 di antaranya Critical di kalkulasi, misalnya pajak dihitung dari subtotal sehingga Grand Total kurang Rp 1.000. Karena nominal salah di kasus paling umum, saya merekomendasikan NO-GO dengan syarat Go yang jelas.',
      ],
    },
    notes: [
      'Kit dibuka di menu Kit Saya dengan akun yang membeli. Halaman dan file berisi nama dan emailmu, untuk dipakai sendiri.',
      'Kamu bisa membatalkan dan menerima uang kembali penuh sebelum kit dibuka.',
      'Kit ini membantu persiapan, tetapi tidak menjamin kamu lolos seleksi.',
    ],
    ctaLabel: 'Pre-order kit',
    askInterviewWindow: true,
  },
};

/** Portfolio Review: the review flow owns price (per project, Review settings), payment and delivery; orders mirror it. */
const PORTFOLIO_REVIEW: Seed = {
  ...base,
  id: 'portfolio-review',
  name: 'Review Portfolio',
  offer: 'portfolio_review',
  fulfillment: 'portfolio_review',
  status: 'active',
  price: 49000,
  unit: '/ project',
  sortOrder: 20,
  seoTitle: 'Review Portfolio QA oleh Mentor Praktisi | Mentor.QA',
  seoDescription: 'Mentor praktisi membaca hasil project QA Simulator-mu dan menulis catatan per tugas, skor rubric, dan daftar perbaikan. Termasuk 1x revisi.',
  ogImageUrl: 'https://www.mentorqa.com/shared/img/og/portfolio.png',
  content: {
    headline: 'Hasil project QA Simulator-mu dibaca mentor praktisi',
    subheadline: 'Mentor membaca test case, bug report, dan hasil kerjamu, lalu menulis catatan per tugas. Tanpa jadwal sesi, termasuk 1x revisi.',
    includes: [
      'Catatan per tugas, sampai per baris test case dan bug report',
      'Skor rubric dari mentor, dibandingkan dengan penilaianmu sendiri',
      'Daftar perbaikan prioritas, lalu mentor mengecek 1x revisimu',
      'Kunci jawaban lengkap untuk project yang direview',
      'Badge "Direview mentor" di portfolio dan sertifikatmu',
    ],
    notes: [
      'Mentor mengirim review paling lambat 3 hari kerja setelah pembayaran dikonfirmasi.',
      'Revisi bisa diajukan sekali dalam 14 hari setelah review dikirim.',
      'Pengajuan bisa dibatalkan sebelum pembayaran dikonfirmasi, dan dana dikembalikan penuh.',
    ],
    ctaLabel: 'Minta review',
  },
};

const MENTORING: Seed[] = [
  {
    ...base,
    id: 'mentoring-single',
    name: 'Single Session',
    offer: 'mentoring',
    fulfillment: 'mentoring_booking',
    status: 'active',
    price: 99000,
    compareAtPrice: 150000,
    unit: '/ sesi',
    sortOrder: 30,
    seoTitle: 'Mentoring QA 1-on-1, Single Session | Mentor.QA',
    seoDescription: 'Sesi 60 menit 1-on-1 dengan praktisi QA lewat video call. Bahas test case, bug report, API testing, atau karier QA. Promo Rp99.000 dari Rp150.000.',
    ogImageUrl: 'https://www.mentorqa.com/shared/img/og/mentoring.png',
    content: {
      headline: 'Satu sesi 1-on-1 untuk masalah QA yang sedang kamu hadapi',
      subheadline: 'Cocok buat coba dulu atau bahas 1 topik spesifik.',
      notes: ['Pilih mentor, topik, dan jadwal di halaman booking. Detail sesi dikonfirmasi lewat WhatsApp.', 'Batal paling lambat 24 jam sebelum jadwal: dana dikembalikan penuh, atau sesi dijadwalkan ulang.'],
      features: ['1x sesi 60 menit', '1-on-1 dengan mentor', 'Pilih hingga 2-3 topik per sesi', 'Konfirmasi via WhatsApp'],
      ctaLabel: 'Booking Single Session',
    },
  },
  {
    ...base,
    id: 'mentoring-pack-3',
    name: 'Paket 3 Sesi',
    offer: 'mentoring',
    fulfillment: 'mentoring_booking',
    status: 'active',
    // Must stay below 1 promo session + 2 regular ones (Rp99.000 + 2 × Rp150.000 = Rp399.000).
    price: 375000,
    unit: '/ paket',
    sortOrder: 31,
    seoTitle: 'Paket Mentoring QA 3 Sesi | Mentor.QA',
    seoDescription: 'Tiga sesi 1-on-1 masing-masing 60 menit dengan praktisi QA. Lebih hemat dibanding beli satuan, dan bebas ganti topik di tiap sesi.',
    ogImageUrl: 'https://www.mentorqa.com/shared/img/og/mentoring.png',
    content: {
      headline: 'Tiga sesi mentoring untuk progres belajar QA yang terarah',
      notes: ['Pilih mentor, topik, dan jadwal di halaman booking. Detail sesi dikonfirmasi lewat WhatsApp.', 'Batal paling lambat 24 jam sebelum jadwal: dana dikembalikan penuh, atau sesi dijadwalkan ulang.'],
      subheadline: 'Lebih hemat Rp24.000 dibanding beli 3 sesi satuan. Cocok buat progres berkelanjutan.',
      features: ['3x sesi 60 menit', '1-on-1 dengan mentor', 'Prioritas pilih jadwal', 'Bebas ganti topik tiap sesi', 'Konfirmasi via WhatsApp'],
      ctaLabel: 'Booking Paket 3 Sesi',
      highlighted: true,
    },
  },
  {
    ...base,
    id: 'mentoring-interview-prep',
    name: 'Interview Preparation',
    offer: 'mentoring',
    fulfillment: 'mentoring_booking',
    status: 'active',
    price: 150000,
    unit: '/ sesi',
    sortOrder: 32,
    seoTitle: 'Persiapan Interview QA: Mock Interview 1-on-1 | Mentor.QA',
    seoDescription: 'Mock interview teknikal QA 60 menit dengan praktisi, plus review CV dan portfolio. Tahu yang perlu diperbaiki sebelum bertemu recruiter.',
    ogImageUrl: 'https://www.mentorqa.com/shared/img/og/mentoring.png',
    content: {
      headline: 'Latihan interview QA bareng praktisi sebelum hari H',
      notes: ['Tulis posisi yang kamu lamar dan tempel link CV atau portfolio di catatan booking, supaya mentor bisa membacanya dulu.', 'Batal paling lambat 24 jam sebelum jadwal: dana dikembalikan penuh, atau sesi dijadwalkan ulang.'],
      subheadline: 'Fokus persiapan interview: mock interview & review CV/portfolio QA.',
      features: ['1x sesi 60 menit', '1-on-1 dengan mentor', 'Mock interview teknikal QA', 'Review CV & portfolio', 'Konfirmasi via WhatsApp'],
      ctaLabel: 'Booking Interview Prep',
    },
  },
];

export const PRODUCT_SEED: Product[] = [INTERVIEW_KIT, PORTFOLIO_REVIEW, ...MENTORING].map((p) => ({
  ...p, slug: p.slug ?? p.id, publishedAt: p.status === 'active' ? SEEDED_AT : null, createdAt: SEEDED_AT, updatedAt: SEEDED_AT,
}));

export const MENTORING_PRODUCT_IDS = MENTORING.map((p) => p.id);
export const INTERVIEW_KIT_ID = INTERVIEW_KIT.id;
