// Snapshot of the FAQ content, in display order (category, then order inside
// it). Two jobs:
//   1. `npm run seed:faq` writes it into the `faqs` table once (idempotent by slug).
//   2. The public pages fall back to it when GET /api/faqs fails, so an FAQ
//      section is never empty.
// The database is the source of truth after seeding: edit FAQs in
// Admin > Content > FAQ, not here. Refresh this file from the live data with
// `npm run seed:faq -- --snapshot` when it drifts too far.
import type { PublicFaq } from '../../../types/faq';

export const FAQ_SNAPSHOT: PublicFaq[] = [
  // ---- Umum ----
  {
    slug: 'apa-itu-mentor-qa',
    category: 'umum',
    question: 'Apa itu Mentor.QA?',
    answer: 'Mentor.QA adalah platform karier untuk QA Engineer. Di sini kamu bisa belajar terarah lewat QA Course, membaca materi di QA Library, praktik lewat QA Simulator dengan project nyata, membangun Portfolio QA online, dan mendapat bimbingan langsung lewat Mentoring 1-on-1.',
    landings: ['home'],
  },
  {
    slug: 'apakah-mentor-qa-gratis',
    category: 'umum',
    question: 'Apakah Mentor.QA gratis?',
    answer: 'QA Course, QA Simulator, QA Library, dan Portfolio QA bisa dipakai gratis. Mentoring 1-on-1 bersama praktisi QA adalah layanan berbayar.',
    landings: ['home', 'programs'],
  },
  {
    slug: 'apakah-cocok-untuk-pemula',
    category: 'umum',
    question: 'Apakah cocok untuk pemula atau fresh graduate?',
    answer: 'Cocok. Kalau bingung mulai dari mana, ikuti QA Course: materi disusun berurutan dari fundamental testing, diselingi misi praktik di QA Simulator, dan kamu lulus dengan portfolio. Kamu bisa mulai dari nol tanpa pengalaman kerja.',
    landings: ['home'],
  },
  {
    slug: 'apakah-harus-login-untuk-mencoba',
    category: 'umum',
    question: 'Apakah harus login untuk mencoba?',
    answer: 'Tidak. Lesson pertama QA Course, phase pertama QA Simulator, dan semua artikel QA Library bisa diakses tanpa login. Login gratis dengan Google dibutuhkan untuk menyimpan progress course dan simulasi, serta membuat portfolio.',
    landings: ['home', 'programs'],
  },
  {
    slug: 'apakah-perlu-bisa-coding',
    category: 'umum',
    question: 'Apakah perlu bisa coding untuk belajar QA di sini?',
    answer: 'Tidak wajib. QA Course, QA Simulator, dan Portfolio QA tidak membutuhkan coding. Kalau ingin belajar automation testing, tersedia artikel di QA Library dan topik automation di sesi mentoring.',
    landings: ['home', 'programs'],
  },

  // ---- QA Course ----
  {
    slug: 'apakah-qa-course-gratis',
    category: 'qa-course',
    question: 'Apakah QA Course gratis?',
    answer: 'Ya. Semua materi dan misi praktik di QA Course gratis. Kamu hanya perlu login dengan akun Google supaya progress tersimpan.',
    landings: ['courses'],
  },
  {
    slug: 'belum-pernah-belajar-qa-bisa-ikut',
    category: 'qa-course',
    question: 'Saya belum pernah belajar QA sama sekali. Bisa ikut?',
    answer: 'Bisa. Course Junior QA Ready dirancang untuk pemula, career switcher, dan fresh graduate. Materinya dimulai dari cara membaca PRD, lalu test design, sampai menulis bug report.',
    landings: ['courses'],
  },
  {
    slug: 'beda-qa-course-dan-qa-simulator',
    category: 'qa-course',
    question: 'Apa bedanya QA Course dengan QA Simulator?',
    answer: 'QA Simulator untuk yang sudah punya dasar teori dan ingin langsung praktik. QA Course menyusun materi dan misi simulator secara berurutan: baca materinya dulu, lalu praktik. Misi di QA Course memakai QA Simulator, jadi progress-nya tercatat di keduanya.',
    landings: ['courses'],
  },
  {
    slug: 'qa-course-harus-login',
    category: 'qa-course',
    question: 'Apakah harus login?',
    answer: 'Lesson pertama setiap course bisa dibaca tanpa login. Untuk lanjut ke lesson berikutnya dan mengerjakan misi praktik, kamu perlu login supaya progress tersimpan dan bisa dilanjutkan dari perangkat mana pun.',
    landings: ['courses'],
  },
  {
    slug: 'berapa-lama-menyelesaikan-satu-course',
    category: 'qa-course',
    question: 'Berapa lama menyelesaikan satu course?',
    answer: 'Setiap artikel bisa dibaca dalam 5 sampai 10 menit. Misi praktik di QA Simulator butuh waktu lebih lama. Estimasi total jam tertulis di setiap course, dan kamu bisa belajar dengan kecepatanmu sendiri.',
    landings: ['courses'],
  },
  {
    slug: 'apakah-qa-course-memberi-sertifikat',
    category: 'qa-course',
    question: 'Apakah saya mendapat sertifikat?',
    answer: 'Ya. Setelah semua lesson selesai, kamu mendapat Certificate of Completion yang bisa diunduh sebagai PDF atau gambar dan dipasang di profil LinkedIn. Setiap sertifikat punya link verifikasi, jadi recruiter bisa mengecek keasliannya. Yang lebih penting, kamu juga lulus dengan portfolio studi kasus berisi test case, bug report, dan rekomendasi rilis yang kamu kerjakan sendiri.',
    landings: ['courses'],
  },
  {
    slug: 'bisa-belajar-dari-hp',
    category: 'qa-course',
    question: 'Bisa belajar dari HP?',
    answer: 'Bisa. Semua artikel nyaman dibaca di HP. Untuk misi praktik, layar laptop lebih nyaman karena ada PRD dan aplikasi staging yang perlu dibuka berdampingan.',
    landings: ['courses'],
  },

  // ---- QA Simulator ----
  {
    slug: 'apa-itu-qa-simulator',
    category: 'qa-simulator',
    question: 'Apa itu QA Simulator?',
    answer: 'QA Simulator adalah simulasi kerja QA Engineer berbasis project. Kamu masuk ke satu sprint fiktif di produk nyata, membaca PRD, berdiskusi dengan PM, menulis test case, mencari bug di aplikasi staging, sampai memberi rekomendasi rilis Go / No-Go.',
    landings: ['qa-simulator'],
  },
  {
    slug: 'apakah-qa-simulator-gratis',
    category: 'qa-simulator',
    question: 'Apakah QA Simulator gratis?',
    answer: 'Ya, gratis. Phase 1 (Requirement Analysis) bisa langsung dicoba tanpa login. Untuk lanjut ke phase berikutnya dan menyimpan progress, cukup login dengan akun Google, juga gratis.',
    landings: ['qa-simulator'],
  },
  {
    slug: 'belum-pernah-kerja-sebagai-qa-cocok',
    category: 'qa-simulator',
    question: 'Saya belum pernah kerja sebagai QA. Apakah cocok?',
    answer: 'Cocok. Project pertama berlevel pemula dan setiap phase diawali materi singkat: cara membaca PRD, boundary value analysis, cara menulis bug report yang baik, dan lainnya. Simulasi ini memang dibuat untuk fresh graduate, career switcher, dan peserta bootcamp yang butuh pengalaman praktik.',
    landings: ['qa-simulator'],
  },
  {
    slug: 'berapa-lama-waktu-simulasi',
    category: 'qa-simulator',
    question: 'Berapa lama waktu yang dibutuhkan?',
    answer: 'Project SplitBill (pemula) butuh sekitar 4 jam, project DompetKu (menengah) sekitar 6 jam. Kamu tidak harus menyelesaikannya sekaligus. Progress tersimpan otomatis, jadi bisa dilanjutkan kapan saja.',
    landings: ['qa-simulator'],
  },
  {
    slug: 'apakah-ada-kunci-jawaban',
    category: 'qa-simulator',
    question: 'Apakah ada kunci jawaban atau feedback?',
    answer: 'Ada. Setelah submit setiap tugas, kamu bisa membandingkan jawabanmu dengan kunci jawaban dari QA Lead dan menilai diri sendiri dengan rubrik yang sama seperti yang dipakai saat review di kantor.',
    landings: ['qa-simulator'],
  },
  {
    slug: 'portfolio-setelah-simulasi',
    category: 'qa-simulator',
    question: 'Apakah saya dapat portfolio setelah menyelesaikan simulasi?',
    answer: 'Ya. Setelah semua phase selesai, hasil kerjamu (pertanyaan klarifikasi, test case, bug report, dan test summary) otomatis tersusun jadi portfolio studi kasus QA lengkap dengan skor per phase. Portfolio ini bisa di-download sebagai PDF untuk dilampirkan di lamaran dan jadi bahan cerita saat interview. Kamu juga mendapat Certificate of Completion dengan link verifikasi yang bisa dipasang di profil LinkedIn.',
    landings: ['qa-simulator'],
  },
  {
    slug: 'qa-simulator-perlu-skill-coding',
    category: 'qa-simulator',
    question: 'Apakah perlu skill coding?',
    answer: 'Tidak. Project SplitBill fokus pada manual testing: requirement analysis, test design, eksekusi, dan bug reporting. Project DompetKu menambah test plan, API testing lewat API Console di browser (tanpa install Postman), dan regression testing. Semuanya tanpa coding.',
    landings: ['qa-simulator'],
  },

  // ---- Portfolio QA ----
  {
    slug: 'portfolio-untuk-fresh-graduate',
    category: 'portfolio',
    question: 'Cocok untuk fresh graduate yang belum punya pengalaman kerja?',
    answer: 'Tentu bisa. Isi dengan capstone project, automation practice, API testing, atau project bootcamp. Recruiter lebih peduli pada bukti kerja nyata daripada status pengalaman.',
    landings: ['portfolio'],
  },
  {
    slug: 'apakah-portfolio-gratis',
    category: 'portfolio',
    question: 'Apakah benar-benar gratis?',
    answer: 'Ya, membuat dan mempublikasikan portfolio QA di Mentor.QA sepenuhnya gratis, tanpa biaya tersembunyi.',
    landings: ['portfolio'],
  },
  {
    slug: 'portfolio-belum-pernah-automation',
    category: 'portfolio',
    question: 'Bagaimana kalau saya belum pernah membuat automation?',
    answer: 'Tidak masalah. Mulai dari manual testing dan test case yang sudah pernah kamu kerjakan. Automation bisa ditambahkan begitu kamu mulai belajar.',
    landings: ['portfolio'],
  },
  {
    slug: 'project-bootcamp-boleh-dimasukkan',
    category: 'portfolio',
    question: 'Apakah project dari bootcamp boleh dimasukkan ke portfolio?',
    answer: 'Boleh banget. Project bootcamp, capstone, atau latihan pribadi tetap valid ditampilkan, selama menunjukkan proses dan hasil kerjamu sebagai QA.',
    landings: ['portfolio'],
  },
  {
    slug: 'portfolio-perlu-skill-desain-atau-coding',
    category: 'portfolio',
    question: 'Perlu skill desain atau coding?',
    answer: 'Tidak perlu. Cukup isi profil, proyek, sertifikasi, dan pengalaman kerja. Tampilan portfolio sudah didesain untuk kamu.',
    landings: ['portfolio'],
  },
  {
    slug: 'berapa-lama-membuat-portfolio',
    category: 'portfolio',
    question: 'Berapa lama waktu yang dibutuhkan?',
    answer: 'Sekitar 5-10 menit kalau data sudah siap. Kamu juga bisa simpan draft dan lanjutkan kapan saja.',
    landings: ['portfolio'],
  },
  {
    slug: 'portfolio-bisa-diedit-setelah-publish',
    category: 'portfolio',
    question: 'Bisa diedit setelah dipublish?',
    answer: 'Bisa, kapan saja. Perubahan langsung tampil di link yang sama, jadi link yang sudah kamu tempel di CV dan LinkedIn tetap berlaku.',
    landings: ['portfolio'],
  },
  {
    slug: 'portfolio-disembunyikan-dari-publik',
    category: 'portfolio',
    question: 'Bisa disembunyikan dulu dari publik?',
    answer: 'Bisa. Simpan sebagai draft dan link publiknya tidak bisa dibuka siapa pun. Kalau sudah siap, tinggal publish. Portfolio yang sudah tayang juga bisa dijadikan draft lagi.',
    landings: ['portfolio'],
  },
  {
    slug: 'portfolio-ditemukan-di-google',
    category: 'portfolio',
    question: 'Apakah portfolio saya bisa ditemukan di Google?',
    answer: 'Bisa. Portfolio yang sudah dipublish punya judul dan deskripsi sendiri, jadi namamu bisa muncul saat recruiter mencari di Google. Portfolio draft tidak tampil di mana pun.',
    landings: ['portfolio'],
  },

  // ---- Mentoring ----
  {
    slug: 'cara-booking-mentoring',
    category: 'mentoring',
    question: 'Bagaimana cara booking mentoring 1-on-1?',
    answer: 'Buka halaman Mentoring, pilih topik, mentor, tanggal, dan jam yang tersedia, lalu kirim booking. Sesi berlangsung personal satu lawan satu, dan detailnya dikonfirmasi lewat WhatsApp.',
    landings: ['home'],
  },
  {
    slug: 'durasi-sesi-mentoring',
    category: 'mentoring',
    question: 'Berapa lama durasi satu sesi mentoring?',
    answer: 'Setiap sesi berlangsung selama 60 menit. Waktu ini mencakup diskusi topik, tanya jawab, dan review kode/test case jika diperlukan.',
    landings: ['mentoring'],
  },
  {
    slug: 'apakah-mentoring-berbayar',
    category: 'mentoring',
    question: 'Apakah mentoring ini berbayar?',
    answer: 'Ya, berbayar. Single session Rp99.000 (promo dari Rp150.000) dan paket 3 sesi Rp400.000. Lihat detail lengkap di bagian Harga Mentoring. Konfirmasi pembayaran dilakukan via WhatsApp setelah booking.',
    landings: ['mentoring'],
  },
  {
    slug: 'platform-sesi-mentoring',
    category: 'mentoring',
    question: 'Platform apa yang digunakan untuk sesi?',
    answer: 'Sesi mentoring dilakukan via video call (Google Meet atau platform lain sesuai kesepakatan). Koordinasi booking dan konfirmasi jadwal dilakukan via WhatsApp.',
    landings: ['mentoring'],
  },
  {
    slug: 'memilih-lebih-dari-satu-topik',
    category: 'mentoring',
    question: 'Bisakah saya memilih lebih dari satu topik?',
    answer: 'Ya, kamu bisa memilih hingga 2-3 topik dalam satu sesi. Namun, disarankan untuk fokus pada 1-2 topik agar sesi lebih efektif dan mendalam.',
    landings: ['mentoring'],
  },
  {
    slug: 'reschedule-sesi-mentoring',
    category: 'mentoring',
    question: 'Bagaimana jika saya perlu reschedule?',
    answer: 'Reschedule bisa dilakukan dengan menghubungi mentor langsung via WhatsApp minimal 24 jam sebelum sesi dijadwalkan. Mentor akan membantu mencari waktu pengganti yang sesuai.',
    landings: ['mentoring'],
  },
  {
    slug: 'persiapan-sebelum-mentoring',
    category: 'mentoring',
    question: 'Apakah ada persiapan yang perlu saya lakukan?',
    answer: 'Disarankan untuk menyiapkan pertanyaan spesifik atau kasus nyata yang ingin didiskusikan. Semakin spesifik pertanyaanmu, semakin efektif sesinya. Untuk topik coding, siapkan environment lokal yang sudah terinstall.',
    landings: ['mentoring'],
  },
];
