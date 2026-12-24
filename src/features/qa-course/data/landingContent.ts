// Copy of the /courses landing, read by both the React sections (which only
// add icons, images and layout) and the crawler HTML (coursesSeo.ts, served
// to bots by api/qa-library-og.ts). Edit copy here, not in the components.
// Keep free of browser-only imports (the API runs this as Node ESM).

export const COURSE_HERO = {
  eyebrow: 'QA Course · Gratis untuk pemula & fresh graduate',
  eyebrowShort: 'QA Course · Gratis untuk pemula',
  title: 'Course QA Engineer',
  titleAccent: 'yang lulusannya bawa portfolio',
  body: 'Jalur belajar software testing dari artikel singkat dan misi QA Simulator. Hasilnya test case, bug report, dan analisis PRD yang bisa kamu kirim ke recruiter.',
  assurances: ['Lesson pertama tanpa login', 'Gratis', 'Sertifikat terverifikasi'],
} as const;

export const COURSE_LIST_HEADING = 'Jalur belajar yang bisa kamu ikuti';

export const COURSE_STEPS_HEADING = {
  title: 'Belajar, praktik, lalu buktikan',
  body: 'Setiap modul mengulang tiga langkah ini, sampai semua skill dasar QA terkumpul jadi satu portfolio.',
} as const;

// Each step's screen (image/alt/url) is shown in a browser frame on the page.
// Alt text = api/_lib/pageImages.ts.
export const COURSE_STEPS = [
  {
    image: '/qa-course/screen-lesson.webp', width: 1200, height: 749, url: 'mentorqa.com/qa-library/cara-membaca-prd-sebagai-qa',
    alt: 'Halaman lesson QA Course Junior QA Ready: daftar modul di kiri, materi Cara Membaca PRD sebagai QA di kanan',
    title: 'Belajar', body: 'Materi singkat 5 sampai 10 menit per topik, ditulis praktisi dengan contoh dari aplikasi sehari-hari.',
  },
  {
    image: '/qa-course/screen-mission.webp', width: 1200, height: 749, url: 'mentorqa.com/qa-simulator/splitbill',
    alt: 'Misi QA Simulator SplitBill: phase Requirement Analysis, chat dari QA Lead, dan PRD di panel kanan',
    title: 'Praktik', body: 'Setiap modul diakhiri misi di QA Simulator: PRD, tim, dan aplikasi staging yang benar-benar bisa kamu tes.',
  },
  {
    image: '/qa-course/screen-certificate.webp', width: 1200, height: 849, url: 'mentorqa.com/c/K7Q2MX',
    alt: 'Contoh sertifikat QA Course Junior QA Ready yang bisa diverifikasi di mentorqa.com',
    title: 'Bukti', body: 'Hasil misi tersusun jadi portfolio studi kasus, plus sertifikat terverifikasi. Bagikan lewat link publik atau unduh PDF.',
  },
] as const;

export const COURSE_COMPARE_HEADING = {
  title: 'Sertifikat saja tidak cukup',
  body: 'Recruiter ingin melihat cara kamu bekerja. Karena itu sertifikat QA Course selalu terhubung ke bukti kerjamu, bukan ke nilai kuis.',
} as const;

export const COURSE_COMPARE = [
  { id: 'format', label: 'Format belajar', typical: 'Video panjang', ours: 'Materi singkat yang nyaman dibaca di HP' },
  { id: 'practice', label: 'Latihan', typical: 'Kuis pilihan ganda', ours: 'Misi kerja QA dengan PRD dan aplikasi staging' },
  { id: 'result', label: 'Hasil akhir', typical: 'Sertifikat saja', ours: 'Sertifikat terverifikasi plus portfolio berisi test case dan bug report buatanmu' },
  { id: 'context', label: 'Konteks', typical: 'Contoh generik', ours: 'Studi kasus produk lokal: fintech dan e-commerce' },
] as const;

export const COURSE_PROOF = {
  title: 'Bisa dicek siapa saja, bukan sekadar PDF',
  body: 'Setiap sertifikat punya kode unik dan halaman verifikasi publik. Recruiter bisa membukanya, lalu lanjut ke portfolio hasil misimu.',
} as const;

export const COURSE_FINAL_CTA = {
  title: 'Langkah pertamamu jadi QA dimulai dari satu artikel',
  body: 'Baca lesson pertama sekarang tanpa daftar. Login gratis kapan pun kamu siap untuk menyimpan progress dan lanjut ke misi praktik.',
} as const;
