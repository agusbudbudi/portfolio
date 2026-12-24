// Copy of the /qa-simulator landing that both the SPA and the crawler HTML
// (api/qa-library-og.ts via simulatorSeo.ts) use, so what Google reads is the
// same text visitors see. Plain data only: no React, no browser APIs, runtime
// imports with `.js` (the API runs this as Node ESM). Components add their
// icons by id (landing/simTasks.ts, landing/simFeatures.ts).
import { LOWEST_MENTORING_PRICE } from '../../../lib/pageSeo.js';

export type SimProjectKey = 'splitbill' | 'ewallet' | 'ecommerce';

export const SIM_PRODUCT: Record<SimProjectKey, string> = { splitbill: 'SplitBill', ewallet: 'DompetKu', ecommerce: 'TokoKita' };

// ---- "Tugas di simulator" -------------------------------------------------
// Every kind of task across the simulator projects. Taken from the phases and
// assignments in public/qa-simulator/config/*.json: keep in line with them
// when a phase or assignment is added or renamed.

export interface SimTaskContent {
  id: string;
  title: string;
  body: string;
  projects: SimProjectKey[];
  /** assignments of this kind, as named in the simulator */
  steps: string[];
  /** wide bento tile (the tasks every project shares) */
  wide?: boolean;
}

export const SIM_TASK_CONTENT: SimTaskContent[] = [
  {
    id: 'requirement',
    title: 'Requirement Analysis',
    body: 'Baca PRD dengan kacamata QA. Temukan gap, ambiguitas, dan edge case, lalu klarifikasi ke PM sebelum tim mulai coding.',
    projects: ['splitbill', 'ewallet', 'ecommerce'],
    steps: ['Temukan gap & tulis pertanyaan klarifikasi', 'Tulis ringkasan pemahaman fitur', 'Buat peta risiko rilis'],
    wide: true,
  },
  {
    id: 'test-case',
    title: 'Test Scenario & Test Case',
    body: 'Ubah requirement yang sudah diklarifikasi jadi skenario dan test case dengan precondition, langkah, dan expected result yang bisa dieksekusi orang lain.',
    projects: ['splitbill', 'ewallet', 'ecommerce'],
    steps: ['Susun daftar test scenario', 'Tulis test case detail', 'Susun API test case', 'Susun & jalankan test case voucher'],
  },
  {
    id: 'test-plan',
    title: 'Test Plan & Risk Analysis',
    body: 'Susun test plan berbasis risiko: tentukan scope, level pengujian, environment, serta kriteria masuk dan keluar.',
    projects: ['ewallet', 'ecommerce'],
    steps: ['Tulis scope & strategi pengujian', 'Buat analisis risiko', 'Buat peta risiko rilis 11.11'],
  },
  {
    id: 'api',
    title: 'API Testing',
    body: 'Uji kontrak API top up dan transfer: status code, body response, validasi, autentikasi, dan idempotency.',
    projects: ['ewallet'],
    steps: ['Susun API test case', 'Laporkan bug API yang kamu temukan'],
  },
  {
    id: 'bug',
    title: 'Bug Reporting',
    body: 'Eksekusi test di aplikasi staging yang punya bug tersembunyi, lalu laporkan dengan steps to reproduce, severity, priority, dan bukti.',
    projects: ['splitbill', 'ewallet', 'ecommerce'],
    steps: ['Laporkan bug yang kamu temukan', 'Laporkan bug API', 'Laporkan bug regresi', 'Laporkan bug voucher & harga'],
  },
  {
    id: 'regression',
    title: 'Regression Testing',
    body: 'Retest bug yang sudah di-fix dan jalankan regression di area yang tersentuh perubahan sebelum rilis.',
    projects: ['ewallet'],
    steps: ['Jalankan regression suite', 'Laporkan bug regresi'],
  },
  {
    id: 'design-review',
    title: 'Design Review',
    body: 'Bandingkan build staging dengan file desain: temukan deviasi visual, state yang hilang, dan masalah aksesibilitas.',
    projects: ['ecommerce'],
    steps: ['Catat deviasi desain vs implementasi', 'Tulis pertanyaan untuk desainer', 'Tulis ringkasan design QA'],
  },
  {
    id: 'voucher',
    title: 'Voucher & Pricing',
    body: 'Uji logika voucher dan harga: minimal belanja, batas diskon, gratis ongkir, kode voucher, perubahan jumlah barang, dan kuota.',
    projects: ['ecommerce'],
    steps: ['Susun & jalankan test case voucher', 'Laporkan bug voucher & harga'],
  },
  {
    id: 'performance',
    title: 'Load Test & Analytics',
    body: 'Baca hasil load test 6× traffic dan validasi event analytics yang dipakai untuk mengukur success metrics.',
    projects: ['ecommerce'],
    steps: ['Analisis hasil load test', 'Validasi event analytics'],
  },
  {
    id: 'release',
    title: 'Release Decision Go / No-Go',
    body: 'Rangkum hasil testing jadi test summary, beri sign-off, dan bela rekomendasi rilismu di depan tim.',
    projects: ['splitbill', 'ewallet', 'ecommerce'],
    steps: ['Test summary & rekomendasi Go / No-Go', 'Tulis release sign-off', 'Rekomendasi Go / No-Go 11.11'],
    wide: true,
  },
];

// ---- "Cara kerja": one phase, step by step --------------------------------

export const SIM_PHASE_STEPS: { title: string; body: string }[] = [
  { title: 'Brief dari tim', body: 'PM, Engineering Lead, atau QA Lead mengirim pesan: konteks, PRD, dan apa yang mereka butuhkan darimu.' },
  { title: 'Materi singkat', body: 'Tujuan belajar dan poin kunci teknik yang dipakai, cukup untuk mulai. Bukan video satu jam.' },
  { title: 'Kerjakan assignment', body: 'Tulis jawabanmu di workspace simulator. Di phase testing, uji langsung aplikasi staging-nya.' },
  { title: 'Nilai dengan rubrik', body: 'Cek hasilmu per kriteria rubrik QA Lead, lalu bandingkan dengan poin awal kunci jawaban. Kunci lengkap terbuka lewat Review Portfolio.' },
];

// ---- "Bonus: portfolio studi kasus": what the case study contains -----------

export const SIM_PORTFOLIO_CONTENTS: { id: 'context' | 'questions' | 'tests' | 'release'; title: string; body: string }[] = [
  { id: 'context', title: 'Konteks project', body: 'Produk, fitur, dan PRD yang kamu uji, ditulis seperti studi kasus.' },
  { id: 'questions', title: 'Pertanyaan klarifikasi', body: 'Gap dan ambiguitas yang kamu temukan sebelum tim mulai coding.' },
  { id: 'tests', title: 'Test case & bug report', body: 'Skenario, test case, dan bug yang kamu laporkan lengkap dengan severity.' },
  { id: 'release', title: 'Rekomendasi rilis', body: 'Test summary dan keputusan Go / No-Go beserta alasannya.' },
];

// ---- "Setelah simulasi" ---------------------------------------------------

export type SimFeatureId = 'certificate' | 'share' | 'review' | 'mentoring';

export interface SimFeatureContent {
  id: SimFeatureId;
  title: string;
  /** one line under the title in the modal */
  body: string;
  points: string[];
  cta: { to: string; label: string };
}

export const SIM_FEATURE_CONTENT: SimFeatureContent[] = [
  {
    id: 'certificate',
    title: 'Sertifikat yang bisa diverifikasi',
    body: 'Selesaikan semua phase satu project, sertifikat atas namamu langsung terbit. Recruiter bisa mengeceknya sendiri.',
    points: [
      'Download PDF atau PNG',
      'Tambahkan ke profil LinkedIn dalam satu klik',
      'Kode unik + QR, dicek di mentorqa.com/c',
      'Gratis, satu sertifikat per project',
    ],
    cta: { to: '/c', label: 'Coba verifikasi sertifikat' },
  },
  {
    id: 'share',
    title: 'Portfolio publik siap dibagikan',
    body: 'Hasil kerjamu tersusun jadi halaman studi kasus. Bagikan link-nya di CV, lamaran, atau LinkedIn.',
    points: [
      'Pertanyaan klarifikasi, test case, bug report, dan rekomendasi rilis buatanmu',
      'Sertifikat tampil di samping portfolio',
      'Link bisa dimatikan kapan saja',
      'Bisa dicetak jadi PDF A4',
    ],
    cta: { to: '/qa-simulator/splitbill', label: 'Mulai dari project pertama' },
  },
  {
    id: 'review',
    title: 'Review portfolio oleh mentor',
    body: 'Mentor praktisi membaca hasil kerjamu dan menulis catatan tertulis. Tanpa jadwal sesi.',
    points: [
      'Catatan per assignment + skor rubric',
      'Selesai dalam 3 hari kerja',
      'Daftar perbaikan dan 1x revisi',
      'Badge "Direview mentor" di portfolio',
      'Membuka kunci jawaban lengkap project itu',
    ],
    cta: { to: '/dashboard/reviews', label: 'Lihat review portfolio' },
  },
  {
    id: 'mentoring',
    title: 'Sesi 1-on-1 dengan mentor',
    body: 'Mau bahas langsung? Booking video call dan bedah hasil simulasimu bareng mentor praktisi.',
    points: [
      'Video call 60 menit',
      'Bahas test case, bug report, CV, dan persiapan interview',
      'Pilih mentor dan jadwal sendiri',
      `Mulai ${LOWEST_MENTORING_PRICE} per sesi`,
    ],
    cta: { to: '/mentoring', label: 'Lihat mentor' },
  },
];

// ---- "Siap interview" -----------------------------------------------------

export const SIM_INTERVIEW_QUESTIONS: { question: string; taskId: string }[] = [
  { question: 'Apa yang kamu lakukan kalau requirement-nya ambigu?', taskId: 'requirement' },
  { question: 'Bagaimana kamu menentukan test case untuk field nominal transfer?', taskId: 'test-case' },
  { question: 'Apa beda severity dan priority? Beri contoh dari bug yang kamu temukan.', taskId: 'bug' },
  { question: 'Waktu testing tinggal sedikit. Apa yang kamu uji duluan, dan kenapa?', taskId: 'test-plan' },
  { question: 'Selain status code, apa saja yang kamu cek saat API testing?', taskId: 'api' },
  { question: 'Kapan kamu bilang sebuah fitur belum siap rilis?', taskId: 'release' },
];
