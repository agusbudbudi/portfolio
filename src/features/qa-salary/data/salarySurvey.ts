// /gaji-qa: QA salary in Indonesia, from the ISQA Annual Survey 2026.
// Numbers are copied exactly from https://isqa.or.id/survey-2026/ (aggregates
// only, the survey publishes no per-respondent data). Reuse policy on that
// page: "Gratis, boleh dikutip asal mencantumkan sumber". Keep the citation
// (SOURCE) visible wherever these numbers are shown, quote key numbers only
// and redraw charts (no screenshots). Next survey: update this file, keep the
// URL /gaji-qa (the title carries the year).
// Keep free of browser-only imports (also read by api/qa-library-og.ts).

export const SURVEY_YEAR = 2026;

export const SOURCE = {
  publisher: 'ISQA (Indonesia Software Quality Assurance)',
  title: 'ISQA Annual Survey 2026: State of QA in Indonesia',
  url: 'https://isqa.or.id/survey-2026/',
  /** og:image of the source page (their logo), shown hotlinked as the link preview, never copied. */
  ogImage: 'https://isqa.or.id/wp-content/uploads/2025/09/1-e1758549502931.png',
  domain: 'isqa.or.id',
  /** Citation format given on the source page. */
  citation: 'ISQA (2026). ISQA Annual Survey 2026: State of QA in Indonesia. https://isqa.or.id/survey-2026/',
  period: '4 November - 11 Desember 2026',
  respondents: 365,
  salaryRespondents: 327,
  contact: 'info@isqa.or.id',
} as const;

/** Last edit of this page's data (dateModified). */
export const UPDATED_AT = '2026-12-31';

export interface Bar { label: string; value: number; n?: number }

/** Take-home pay per month (after tax and BPJS, without bonus/THR), Rp juta. n = 327. */
export const THP_DISTRIBUTION: Bar[] = [
  { label: '< Rp5 jt', value: 6.4 },
  { label: 'Rp5-8 jt', value: 29.4 },
  { label: 'Rp8-11 jt', value: 24.2 },
  { label: 'Rp11-16 jt', value: 16.8 },
  { label: 'Rp16-21 jt', value: 11.0 },
  { label: 'Rp21-31 jt', value: 6.7 },
  { label: 'Rp31-51 jt', value: 4.6 },
  { label: 'Rp51-100 jt', value: 0.9 },
];
/** Index in THP_DISTRIBUTION that holds the median. */
export const MEDIAN_BUCKET = 2;

export type ExperienceKey = 'lt1' | '1-2' | '3-5' | '6-10' | 'gt10';

export interface ExperienceBand {
  key: ExperienceKey;
  label: string;
  /** Median THP range as stated by the survey. */
  median: string;
  /** Lower / upper bound of that range in Rp juta (chart). */
  low: number;
  high: number;
  n: number;
  /** Our reading of this stage (Mentor.QA, not ISQA). */
  focus: string;
  /** Where to go next on Mentor.QA. */
  next: { label: string; to: string; target: 'course' | 'practice' | 'interview' | 'glossary' | 'mentoring' };
}

export const EXPERIENCE_BANDS: ExperienceBand[] = [
  {
    key: 'lt1', label: '< 1 tahun', median: 'Rp5-8 juta', low: 5, high: 8, n: 15,
    focus: 'Di tahap ini yang dinilai adalah dasar: menulis test case yang jelas, bug report yang bisa direproduksi, dan bisa membaca requirement. Portfolio dengan contoh kerja nyata membantu menonjol dari kandidat lain.',
    next: { label: 'Mulai QA Course gratis', to: '/courses', target: 'course' },
  },
  {
    key: '1-2', label: '1-2 tahun', median: 'Rp5-8 juta', low: 5, high: 8, n: 43,
    focus: 'Median masih sama dengan tahun pertama. Yang membedakan untuk naik ke rentang berikutnya biasanya API testing, test design yang rapi (BVA, decision table), dan mulai menulis automation.',
    next: { label: 'Latihan di QA Simulator', to: '/qa-simulator', target: 'practice' },
  },
  {
    key: '3-5', label: '3-5 tahun', median: 'Rp8-11 juta', low: 8, high: 11, n: 142,
    focus: 'Grup terbesar di survey. Di sini automation mulai terlihat pengaruhnya: responden yang menulis automation lebih sering ada di Rp11 juta ke atas. Saat pindah kerja, siapkan cerita konkret soal risiko dan keputusan rilis.',
    next: { label: 'Siapkan jawaban interview', to: '/interview-qa', target: 'interview' },
  },
  {
    key: '6-10', label: '6-10 tahun', median: 'Rp11-16 juta', low: 11, high: 16, n: 98,
    focus: 'Lompatan median terbesar ada di sini. Jalur lead dan perusahaan dengan kantor pusat di luar negeri paling sering di rentang atas. Kemampuan memimpin strategi test dan membimbing tim jadi pembeda.',
    next: { label: 'Diskusi karier dengan mentor', to: '/mentoring', target: 'mentoring' },
  },
  {
    key: 'gt10', label: '> 10 tahun', median: 'Rp16-21 juta', low: 16, high: 21, n: 29,
    focus: 'Median tertinggi di survey. Pada level ini peran biasanya sudah menyentuh strategi kualitas lintas tim, proses rilis, dan keputusan tools.',
    next: { label: 'Jadi mentor di Mentor.QA', to: '/kerjasama#mentor', target: 'mentoring' },
  },
];

export interface FactorGroup {
  id: string;
  title: string;
  /** n of the whole chart, when the source states it. */
  n?: number;
  bars: Bar[];
  note?: string;
}

/** Share of respondents with THP Rp11 juta+ per group (overall 40%, 131 of 327). */
export const OVERALL_ABOVE_11 = { value: 40, count: 131, n: 327 };

// Paired for the two-column grid (same bar count side by side); regression
// sits next to the correlation note.
export const FACTORS: FactorGroup[] = [
  {
    id: 'kantor-pusat', title: 'Kantor pusat perusahaan / klien', n: 327,
    bars: [{ label: 'Luar negeri', value: 67, n: 82 }, { label: 'Indonesia', value: 31, n: 245 }],
  },
  {
    id: 'automation', title: 'Menulis & maintain automation script', n: 327,
    bars: [{ label: 'Ya', value: 51, n: 185 }, { label: 'Tidak', value: 25, n: 142 }],
  },
  {
    id: 'cara-kerja', title: 'Cara kerja', n: 327,
    bars: [{ label: 'Full remote', value: 59, n: 64 }, { label: 'Hybrid', value: 39, n: 126 }, { label: 'Full onsite (WFO)', value: 32, n: 137 }],
  },
  {
    id: 'status-kerja', title: 'Status kerja', n: 319,
    bars: [{ label: 'Karyawan tetap', value: 48, n: 159 }, { label: 'Outsourcing / vendor', value: 36, n: 84 }, { label: 'Kontrak', value: 28, n: 76 }],
    note: 'Freelance dan magang tidak ditampilkan (kurang dari 10 responden).',
  },
  {
    id: 'jalur-karier', title: 'Jalur karier', n: 322,
    bars: [{ label: 'Lead / managerial', value: 67, n: 46 }, { label: 'Individual contributor', value: 36, n: 276 }],
  },
  {
    id: 'gender', title: 'Gender',
    bars: [{ label: 'Laki-laki', value: 44, n: 230 }, { label: 'Perempuan', value: 26, n: 84 }],
    note: 'Di pengalaman yang sama selisihnya tetap ada: 30% vs 13% untuk 3-5 tahun, 75% vs 61% untuk 6-10 tahun.',
  },
  {
    id: 'regression', title: 'Regression test yang sudah di-automate', n: 298,
    bars: [{ label: '> 50%', value: 60, n: 101 }, { label: '26-50%', value: 34, n: 70 }, { label: '1-25%', value: 39, n: 72 }, { label: '0%', value: 22, n: 55 }],
    note: 'Tidak termasuk 26 orang yang menjawab tidak tahu dan 3 yang tidak menjawab.',
  },
];

/** Salary raise in the past 12 months. n = 328. */
export const RAISES: Bar[] = [
  { label: 'Tidak naik', value: 31 },
  { label: '< 5%', value: 32 },
  { label: '5-10%', value: 20 },
  { label: '11-20%', value: 3 },
  { label: '> 20% (termasuk pindah kerja)', value: 4 },
  { label: 'Baru kerja < 12 bulan', value: 11 },
];

/** Benefits besides base pay (multi-select, may add up past 100%). n = 329. */
export const BENEFITS: Bar[] = [
  { label: 'THR', value: 86 },
  { label: 'Asuransi kesehatan swasta', value: 43 },
  { label: 'Bonus kinerja', value: 39 },
  { label: 'Budget training / sertifikasi', value: 17 },
  { label: 'Tunjangan internet / WFH', value: 16 },
  { label: 'Saham / ESOP', value: 3 },
  { label: 'Tidak ada', value: 9 },
];

export const SATISFACTION = { average: '3,1', scale: 5, n: 322, low: '2,3', lowLabel: 'THP di bawah Rp5 juta', high: '3,5', highLabel: 'THP Rp11-16 juta' };

/** 2024 vs 2026 (the source calls the comparison approximate). */
export const TRENDS: { label: string; before: string; after: string }[] = [
  { label: 'THP Rp11 juta ke atas', before: '38%', after: '40%' },
  { label: 'Gaji di bawah Rp5 juta', before: '12%', after: '6%' },
  { label: 'Pakai Playwright untuk web automation', before: '11%', after: '59%' },
  { label: 'Pakai Java untuk automation', before: '63%', after: '25%' },
  { label: 'Belum ada CI/CD', before: '34%', after: '14%' },
  { label: 'Punya sertifikasi testing berbasis ujian', before: '4,5%', after: '12,6%' },
];

/** Job market and skills context (n per item as stated). */
export const MARKET: { value: string; label: string }[] = [
  { value: '16%', label: 'kena layoff dalam 12 bulan terakhir' },
  { value: '29%', label: 'dari yang sedang cari kerja belum dapat offer' },
  { value: '71%', label: 'pakai AI tools untuk kerjaan QA hampir tiap hari' },
  { value: '59%', label: 'pakai Playwright untuk web automation' },
  { value: '79%', label: 'pakai Postman untuk API testing' },
  { value: '58%', label: 'masih mengelola test case di spreadsheet' },
];

/** Who answered: experience and level (n = 346). */
export const RESPONDENT_FACTS: string[] = [
  '365 responden valid: 346 praktisi dan 17 pelajar.',
  'Level terbanyak: mid (41%), senior (28%), junior (16%).',
  'Lokasi: Jabodetabek 64%, Yogyakarta 10%, Bandung 8%, Surabaya 5%.',
  'Industri teratas: banking & fintech 24%, IT consulting / software house 22%, SaaS / produk B2B 13%.',
];

export const METHOD_NOTES: string[] = [
  'Gaji = take-home pay per bulan setelah pajak dan BPJS, tidak termasuk bonus dan THR, diisi dalam bentuk rentang.',
  'Persentase dihitung dari responden yang menjawab tiap pertanyaan (n di tiap grafik).',
  'Sampel komunitas (Telegram dan LinkedIn), bukan sampel acak. Angkanya menggambarkan responden, bukan seluruh QA di Indonesia.',
  'Hubungan yang terlihat (misalnya gaji dan remote) adalah korelasi, bukan sebab-akibat.',
  'Survey tidak merilis gaji per kota, per level, atau per jenis perusahaan.',
];

export interface SalaryFaq { q: string; a: string }

export const SALARY_FAQS: SalaryFaq[] = [
  {
    q: 'Berapa gaji QA Engineer di Indonesia tahun 2026?',
    a: 'Menurut ISQA Annual Survey 2026 (327 responden yang mengisi gaji), median take-home pay QA ada di rentang Rp8-11 juta per bulan. 40% responden menerima Rp11 juta ke atas.',
  },
  {
    q: 'Berapa gaji QA fresh graduate atau pemula?',
    a: 'Responden dengan pengalaman kurang dari 1 tahun dan 1-2 tahun sama-sama punya median take-home pay Rp5-8 juta per bulan. Jumlah responden di grup kurang dari 1 tahun kecil (15 orang), jadi angkanya perlu dibaca hati-hati.',
  },
  {
    q: 'Kapan gaji QA naik signifikan?',
    a: 'Lompatan terbesar terlihat dari grup 3-5 tahun (median Rp8-11 juta) ke grup 6-10 tahun (median Rp11-16 juta). Responden dengan pengalaman lebih dari 10 tahun punya median Rp16-21 juta.',
  },
  {
    q: 'Apakah QA automation digaji lebih tinggi dari QA manual?',
    a: 'Di survey ini, 51% responden yang menulis dan maintain automation script menerima Rp11 juta ke atas, dibanding 25% yang tidak. Ini korelasi: pengalaman dan jenis perusahaan juga berpengaruh.',
  },
  {
    q: 'Apakah kerja remote atau di perusahaan luar negeri berpengaruh ke gaji QA?',
    a: '67% responden yang perusahaan atau kliennya berkantor pusat di luar negeri menerima Rp11 juta ke atas, dibanding 31% untuk kantor pusat di Indonesia. Untuk cara kerja: full remote 59%, hybrid 39%, full onsite 32%.',
  },
  {
    q: 'Apakah angka ini termasuk bonus dan THR?',
    a: 'Tidak. Angka gaji di survey adalah take-home pay per bulan setelah pajak dan BPJS, tanpa bonus dan THR.',
  },
  {
    q: 'Dari mana data gaji QA ini?',
    a: 'Dari ISQA Annual Survey 2026: State of QA in Indonesia oleh komunitas ISQA (Indonesia Software Quality Assurance), dikumpulkan 4 November sampai 11 Desember 2026 dari 365 responden. Laporan lengkapnya ada di isqa.or.id/survey-2026.',
  },
];
