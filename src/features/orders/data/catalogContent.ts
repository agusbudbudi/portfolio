// Copy of the /produk catalog page, read by the React sections (which only add
// icons and layout) and by the crawler HTML (catalogSeo.ts). Edit copy here.
// Products themselves (names, prices, bullets) come from the products table.
import type { ProductOffer } from '../../../types/commerce';

export interface CatalogGroupCopy {
  /** Anchor on the page (#siap-interview); keep stable, hero chips and links use it. */
  anchor: string;
  /** Hero chip label. */
  chip: string;
  title: string;
  intro: string;
  /** Shown on every card of the group (a prerequisite), optional. */
  cardNote?: string;
  /** "Mana yang cocok?" column. */
  compare: { label: string; format: string; time: string; needs: string; bestFor: string };
}

export const CATALOG_GROUP_COPY: Record<ProductOffer, CatalogGroupCopy> = {
  kit: {
    anchor: 'siap-interview',
    chip: 'Mau interview',
    title: 'Siap interview',
    intro: 'Bahan persiapan yang kamu pelajari sendiri, kapan saja. Contoh jawaban, project yang dikerjakan lengkap, dan template.',
    compare: {
      label: 'Kit',
      format: 'Materi digital, dipelajari sendiri',
      time: 'Dibuka di Kit Saya setelah pembayaran dikonfirmasi',
      needs: 'Tidak ada',
      bestFor: 'Interview sudah dekat dan kamu butuh contoh jawaban',
    },
  },
  portfolio_review: {
    anchor: 'feedback-portfolio',
    chip: 'Butuh feedback portfolio',
    title: 'Feedback portfolio',
    intro: 'Mentor praktisi membaca hasil kerjamu di QA Simulator dan menulis catatan per tugas. Tanpa jadwal sesi.',
    cardNote: 'Syarat: satu project QA Simulator sudah selesai.',
    compare: {
      label: 'Review Portfolio',
      format: 'Review tertulis, tanpa jadwal sesi',
      time: 'Paling lambat 3 hari kerja',
      needs: 'Satu project QA Simulator selesai',
      bestFor: 'Kamu ingin tahu kualitas test case dan bug report-mu',
    },
  },
  mentoring: {
    anchor: 'sesi-mentor',
    chip: 'Butuh arahan mentor',
    title: 'Sesi 1-on-1 dengan mentor',
    intro: 'Video call 60 menit dengan praktisi QA. Bawa masalahmu sendiri: test case, API testing, CV, atau rencana karier.',
    compare: {
      label: 'Mentoring 1-on-1',
      format: 'Video call 60 menit',
      time: 'Sesuai jadwal yang kamu pilih',
      needs: 'Tidak ada',
      bestFor: 'Kamu butuh jawaban langsung atau latihan interview',
    },
  },
  bundle: {
    anchor: 'paket-hemat',
    chip: 'Paket hemat',
    title: 'Paket hemat',
    intro: 'Beberapa produk dalam satu pembelian, lebih murah dibanding beli satuan.',
    compare: {
      label: 'Paket',
      format: 'Gabungan beberapa produk',
      time: 'Sesuai isi paket',
      needs: 'Sesuai isi paket',
      bestFor: 'Kamu sudah yakin butuh lebih dari satu',
    },
  },
};

export const CATALOG_HERO = {
  eyebrow: 'Produk Mentor.QA',
  // H1 carries the search terms (kit interview QA, review portfolio, mentoring QA); the promise moves to the sub line.
  headline: [
    [{ text: 'Kit' }, { text: 'interview,' }],
    [{ text: 'review' }, { text: 'portfolio,' }],
    [{ text: 'dan', accent: true }, { text: 'mentoring', accent: true }, { text: 'QA.', accent: true }],
  ],
  sub: 'Bantuan mentor praktisi saat belajar sendiri belum cukup. Pilih sesuai yang sedang kamu butuhkan.',
  chipsLabel: 'Aku sedang:',
};

export const CATALOG_STEPS_COPY = {
  title: 'Cara Membeli',
  intro: 'Tiga langkah, semuanya tercatat di dashboard. Tidak ada biaya langganan.',
};

export const CATALOG_STEPS: { title: string; summary: string; description: string; tags: string[] }[] = [
  { title: 'Pilih produk', summary: 'Lihat isi, harga, dan syaratnya', description: 'Buka halaman produknya untuk melihat isi, harga, dan syaratnya. Login dengan Google saat mau membeli.', tags: ['Login Google'] },
  { title: 'Bayar', summary: 'Transfer bank, e-wallet, atau QRIS', description: 'Transfer bank, e-wallet, atau QRIS sesuai petunjuk di halaman produk. Pesanan kit dan review yang belum dibayar batal otomatis setelah 48 jam.', tags: ['Batas bayar 48 jam'] },
  { title: 'Mulai pakai', summary: 'Semuanya ada di dashboard', description: 'Setelah pembayaran dikonfirmasi, semuanya ada di dashboard.', tags: ['Pesanan', 'Kit Saya', 'Review', 'Booking'] },
];

export const CATALOG_FREE = {
  title: 'Belum siap bayar? Mulai gratis',
  description: 'Belajar dari nol di QA Course, lalu praktik di QA Simulator. Project yang kamu selesaikan di sana bisa direview mentor nanti.',
  items: [
    { key: 'course' as const, step: 'Belajar', title: 'QA Course', description: 'Jalur belajar terstruktur dari nol, lulus bawa portfolio.', facts: ['Materi singkat berurutan', 'Sertifikat kelulusan', 'Portfolio studi kasus'], to: '/courses', cta: 'Lihat QA Course' },
    { key: 'simulator' as const, step: 'Praktik', title: 'QA Simulator', description: 'Simulasi kerja QA di aplikasi staging sungguhan.', facts: ['Analisis PRD sampai Go / No-Go', 'Test case dan bug report', 'Bisa direview mentor nanti'], to: '/qa-simulator', cta: 'Coba QA Simulator' },
  ],
};

export const CATALOG_FINAL = {
  title: 'Masih ragu mana yang cocok?',
  description: 'Ceritakan posisimu sekarang dan targetmu. Kami bantu pilih, termasuk kalau ternyata yang gratis sudah cukup.',
  whatsappText: 'Halo Mentor.QA, saya mau tanya produk yang cocok untuk saya.',
  cardTitle: 'Cara cepat memilih',
  shortcuts: {
    compare: { title: 'Bandingkan produk', description: 'Format, hasil, syarat, dan harga dalam satu tabel' },
    whatsapp: { title: 'Tanya via WhatsApp', description: 'Ceritakan targetmu, kami bantu pilih' },
    faq: { title: 'Baca FAQ pembelian', description: 'Pembayaran, akses, dan refund' },
  },
};
