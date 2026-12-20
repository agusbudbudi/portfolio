// /kerjasama FAQ. Static on purpose: partnership terms are agreed per deal,
// so these answers stay general. Used by the FAQ section, the FAQPage JSON-LD
// and the bot HTML (partnershipSeo.ts). Answers are light markdown.
// Move them to Admin > Content > FAQ (a "kerjasama" landing) if they start
// changing often. No imports: the API loads this file too.

export interface PartnershipFaq { id: string; q: string; a: string }

export const PARTNERSHIP_FAQS: PartnershipFaq[] = [
  {
    id: 'biaya',
    q: 'Apakah kerjasama dengan Mentor.QA berbayar?',
    a: 'Tergantung bentuknya. Training perusahaan, akses belajar untuk kampus, dan kolaborasi brand dibahas sesuai kebutuhan. Jadi mentor dan kontributor konten tidak dipungut biaya, dan mentor mendapat fee dari sesi mentoring dan review portfolio yang dijalankan.',
  },
  {
    id: 'syarat-mentor',
    q: 'Apa syarat untuk jadi mentor?',
    a: 'Punya pengalaman kerja sebagai QA dan mau berbagi. Masuk dengan akun Google, buka **Ajukan Jadi Mentor** di dashboard, lengkapi profil, keahlian, dan jadwal, lalu admin akan meninjau aplikasimu.',
  },
  {
    id: 'materi-custom',
    q: 'Bisakah materi training disesuaikan dengan produk perusahaan kami?',
    a: 'Bisa. Kami mulai dari kebutuhan tim dan domain produkmu (misalnya fintech atau e-commerce), lalu memilih materi QA Course dan project QA Simulator yang paling relevan.',
  },
  {
    id: 'format',
    q: 'Training dan kelas berjalan online atau offline?',
    a: 'Format, durasi, dan jumlah peserta disepakati saat diskusi kebutuhan, menyesuaikan tim atau kelasmu.',
  },
  {
    id: 'kandidat',
    q: 'Bagaimana hiring partner mendapatkan kandidat?',
    a: 'Kami hanya merekomendasikan lulusan yang bersedia dihubungi. Portfolio mereka bisa dibuka langsung, dan sertifikatnya bisa dicek keasliannya di halaman verifikasi sertifikat Mentor.QA.',
  },
  {
    id: 'mulai',
    q: 'Berapa lama sampai kerjasama bisa dimulai?',
    a: 'Tergantung bentuk kerjasamanya. Setelah diskusi kebutuhan, kami kirim proposal dan jadwal yang disepakati bersama.',
  },
];
