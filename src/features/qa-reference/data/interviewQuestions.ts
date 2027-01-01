// Pertanyaan interview QA (/interview-qa): one page per question with why
// it is asked, a sample answer, key points and common mistakes. Plain data,
// read by the SPA pages and by api/qa-library-og.ts. Keep free of
// browser-only imports. Slugs are URLs: keep them stable.
// Rules (checked in referenceSeo.test.ts): unique slugs, every `terms` /
// `articles` / `practice` reference exists, no em dash in the copy.

import type { PracticeProjectId } from './articleLinks.js';

export const INTERVIEW_CATEGORIES = ['dasar', 'test-design', 'bug', 'api', 'proses', 'automation', 'situasional'] as const;
export type InterviewCategory = (typeof INTERVIEW_CATEGORIES)[number];

export const INTERVIEW_CATEGORY_LABEL: Record<InterviewCategory, string> = {
  dasar: 'Dasar QA',
  'test-design': 'Test design',
  bug: 'Bug & prioritas',
  api: 'API testing',
  proses: 'Proses & rilis',
  automation: 'Automation',
  situasional: 'Situasional',
};

export type InterviewLevel = 'junior' | 'mid';
export const INTERVIEW_LEVEL_LABEL: Record<InterviewLevel, string> = { junior: 'Junior', mid: 'Mid-level' };

export interface InterviewQuestion {
  slug: string;
  question: string;
  category: InterviewCategory;
  level: InterviewLevel;
  /** What the interviewer wants to learn (meta description, cards). */
  intent: string;
  /** Sample answer, first person, paragraphs. */
  answer: string[];
  /** What a strong answer covers. */
  points: string[];
  /** Answers that lose points. */
  mistakes: string[];
  terms: string[];
  articles?: string[];
  practice?: PracticeProjectId;
}

export const INTERVIEW_QUESTIONS: InterviewQuestion[] = [
  // ---- Dasar -------------------------------------------------------------
  {
    slug: 'apa-itu-qa-dan-perannya-di-tim',
    question: 'Apa itu QA dan apa perannya di tim produk?',
    category: 'dasar',
    level: 'junior',
    intent: 'Pewawancara ingin tahu apakah kamu melihat QA sebagai "pencari bug di akhir" atau sebagai peran yang menjaga kualitas sejak awal.',
    answer: [
      'Menurut saya QA bertugas memastikan tim membangun hal yang benar dengan cara yang benar. Bug tetap dicari, tapi pekerjaan QA dimulai lebih awal: membaca PRD, menanyakan kasus yang belum dijelaskan, lalu menyusun test berdasarkan risiko.',
      'Di akhir sprint, QA memberi informasi yang jujur ke tim: apa yang sudah diuji, bug apa yang tersisa, dan risiko apa yang masih ada, supaya keputusan rilis punya dasar.',
    ],
    points: ['QA mencegah, bukan hanya menemukan', 'Terlibat sejak requirement', 'Memberi informasi risiko untuk keputusan rilis'],
    mistakes: ['Menjawab "QA itu yang ngetes aplikasi" saja', 'Menggambarkan QA sebagai penjaga gerbang yang memutuskan rilis sendirian'],
    terms: ['quality-assurance', 'quality-control', 'shift-left-testing'],
    articles: ['cara-membaca-prd-sebagai-qa'],
  },
  {
    slug: 'beda-qa-qc-dan-testing',
    question: 'Apa beda QA, QC, dan testing?',
    category: 'dasar',
    level: 'junior',
    intent: 'Pertanyaan definisi yang hampir selalu muncul di interview junior. Yang dinilai: kamu paham bedanya proses dan produk.',
    answer: [
      'QA fokus pada proses supaya cacat tidak terjadi, misalnya review requirement dan standar test case. QC fokus pada produk, memeriksa hasilnya untuk menemukan cacat. Testing adalah salah satu aktivitas QC: menjalankan aplikasi dan membandingkan hasilnya dengan yang diharapkan.',
      'Dalam praktik, QA Engineer biasanya mengerjakan ketiganya.',
    ],
    points: ['QA = proses, pencegahan', 'QC = produk, deteksi', 'Testing = aktivitas di dalam QC'],
    mistakes: ['Menganggap ketiganya sama', 'Menghafal definisi tanpa contoh'],
    terms: ['quality-assurance', 'quality-control', 'software-testing'],
  },
  {
    slug: 'beda-test-scenario-dan-test-case',
    question: 'Apa beda test scenario dan test case?',
    category: 'dasar',
    level: 'junior',
    intent: 'Mengecek apakah kamu bisa menurunkan test dari level besar ke detail, dan tahu kapan memakai masing-masing.',
    answer: [
      'Test scenario adalah satu kalimat tentang situasi yang diuji, misalnya "pengguna membagi tagihan dengan service charge". Test case adalah turunannya yang spesifik: precondition, langkah, data, dan expected result.',
      'Saya biasanya menulis scenario dulu untuk direview bersama PM supaya cakupannya disepakati, baru memecahnya menjadi test case.',
    ],
    points: ['Scenario = apa yang diuji, test case = bagaimana mengujinya', 'Satu scenario bisa punya banyak test case', 'Scenario berguna untuk review cakupan'],
    mistakes: ['Memberi definisi tanpa contoh', 'Bilang test case tidak perlu expected result'],
    terms: ['test-scenario', 'test-case', 'test-suite'],
    articles: ['test-scenario-vs-test-case', 'menulis-test-case-yang-jelas'],
    practice: 'splitbill',
  },
  {
    slug: 'apa-isi-test-case-yang-baik',
    question: 'Apa saja isi test case yang baik?',
    category: 'test-design',
    level: 'junior',
    intent: 'Pewawancara ingin melihat apakah test case kamu bisa dijalankan orang lain tanpa bertanya.',
    answer: [
      'Test case yang baik punya judul yang menjelaskan apa yang diuji, precondition, langkah yang singkat, data uji yang spesifik, dan expected result yang bisa diverifikasi. Saya juga menambahkan prioritas dan requirement yang diacu.',
      'Ukurannya sederhana: kalau rekan lain menjalankan test case saya, dia mendapat kesimpulan lulus atau gagal yang sama dengan saya.',
    ],
    points: ['Judul spesifik', 'Data uji konkret, bukan "isi nominal valid"', 'Expected result terukur', 'Satu test case, satu tujuan'],
    mistakes: ['Expected result "sistem berjalan normal"', 'Satu test case menguji banyak hal sekaligus'],
    terms: ['test-case', 'acceptance-criteria', 'requirement-traceability-matrix'],
    articles: ['menulis-test-case-yang-jelas'],
    practice: 'splitbill',
  },

  // ---- Test design -------------------------------------------------------
  {
    slug: 'test-case-untuk-field-nominal-transfer',
    question: 'Bagaimana kamu menentukan test case untuk field nominal transfer?',
    category: 'test-design',
    level: 'junior',
    intent: 'Pertanyaan praktik untuk melihat apakah kamu memakai teknik (EP dan BVA) atau menebak-nebak.',
    answer: [
      'Saya mulai dari aturannya, misalnya minimal Rp10.000, maksimal Rp10.000.000, dan tidak boleh melebihi saldo. Dengan equivalence partitioning saya bagi kelompoknya: valid, di bawah minimum, di atas maksimum, melebihi saldo, dan bukan angka atau kosong.',
      'Lalu boundary value analysis untuk tepinya: Rp9.999, Rp10.000, Rp10.000.000, Rp10.000.001, serta nominal persis sama dengan saldo. Terakhir saya tambah kasus format: desimal, angka nol di depan, tempel teks dengan titik ribuan.',
    ],
    points: ['Sebut aturan dulu, atau tanyakan kalau belum jelas', 'Equivalence partitioning untuk kelompok', 'Boundary value untuk batas', 'Kasus saldo dan format input'],
    mistakes: ['Langsung menyebut nilai acak tanpa alasan', 'Lupa kasus negatif'],
    terms: ['equivalence-partitioning', 'boundary-value-analysis', 'test-case'],
    articles: ['equivalence-partitioning-dan-boundary-value-analysis'],
    practice: 'ewallet',
  },
  {
    slug: 'cara-testing-halaman-login',
    question: 'Bagaimana kamu menguji halaman login?',
    category: 'test-design',
    level: 'junior',
    intent: 'Klasik. Yang dinilai bukan jumlah test case, tapi apakah kamu berpikir di luar jalur bahagia: keamanan, error, dan pengalaman pengguna.',
    answer: [
      'Saya kelompokkan: fungsi (login benar, password salah, akun tidak terdaftar, field kosong), keamanan (pesan error tidak membocorkan apakah email terdaftar, batas percobaan gagal, password tidak muncul di URL atau log), dan pengalaman (tombol show password, enter untuk submit, fokus ke field yang salah).',
      'Lalu kasus tepi: email dengan huruf besar, spasi di awal atau akhir, sesi yang sudah login membuka halaman login lagi, dan koneksi putus saat submit.',
    ],
    points: ['Positif dan negatif', 'Keamanan dasar', 'Aksesibilitas dan UX', 'Kasus jaringan dan sesi'],
    mistakes: ['Hanya menyebut "login benar dan login salah"', 'Tidak bertanya dulu tentang aturan bisnisnya (SSO, OTP, lockout)'],
    terms: ['test-case', 'black-box-testing', 'accessibility-testing'],
    articles: ['menulis-test-case-yang-jelas'],
  },
  {
    slug: 'kapan-memakai-decision-table',
    question: 'Kapan kamu memakai decision table?',
    category: 'test-design',
    level: 'mid',
    intent: 'Mengecek apakah kamu punya lebih dari satu teknik dan tahu kapan masing-masing cocok.',
    answer: [
      'Saya pakai decision table saat hasil bergantung pada kombinasi beberapa kondisi, misalnya aturan voucher: pengguna baru, minimal belanja, dan metode bayar. Tiga kondisi ya/tidak berarti 8 kombinasi. Tabel membuat kombinasi yang belum dijelaskan PRD langsung terlihat.',
      'Kalau kombinasinya meledak, saya gabungkan kolom yang hasilnya sama, atau pakai pairwise untuk kombinasi yang risikonya rendah.',
    ],
    points: ['Aturan bisnis dengan banyak kondisi', 'Menemukan kombinasi yang terlupa di PRD', 'Cara mengecilkan tabel'],
    mistakes: ['Menjelaskan definisinya saja tanpa contoh', 'Tidak tahu cara mengatasi kombinasi yang terlalu banyak'],
    terms: ['decision-table', 'pairwise-testing', 'state-transition-testing'],
    articles: ['decision-table-untuk-aturan-promo'],
    practice: 'ecommerce',
  },
  {
    slug: 'apa-yang-dilakukan-saat-requirement-ambigu',
    question: 'Apa yang kamu lakukan kalau requirement-nya ambigu?',
    category: 'test-design',
    level: 'junior',
    intent: 'Pewawancara ingin tahu apakah kamu berani bertanya dan bisa bertanya dengan efektif, bukan mengasumsikan sendiri.',
    answer: [
      'Saya tulis pertanyaannya sespesifik mungkin, dengan contoh kasus dan pilihan jawaban, lalu kirim ke PM sebelum sprint berjalan jauh. Misalnya: "Kalau diskon lebih besar dari subtotal, total jadi Rp0 atau diskon dibatasi sebesar subtotal?"',
      'Sambil menunggu jawaban, saya catat asumsi saya di test case supaya kalau jawabannya berbeda, test case mudah diubah. Jawaban yang disepakati saya minta masuk ke PRD atau acceptance criteria.',
    ],
    points: ['Bertanya lebih awal', 'Pertanyaan dengan contoh dan pilihan', 'Catat asumsi', 'Jawaban masuk ke dokumen'],
    mistakes: ['Menebak sendiri lalu menguji berdasarkan tebakan', 'Pertanyaan umum seperti "maksudnya bagaimana?"'],
    terms: ['prd', 'acceptance-criteria', 'shift-left-testing'],
    articles: ['menulis-pertanyaan-klarifikasi-untuk-pm', 'kasus-gagal-yang-sering-hilang-dari-prd'],
    practice: 'splitbill',
  },
  {
    slug: 'exploratory-testing-dan-kapan-dipakai',
    question: 'Apa itu exploratory testing dan kapan kamu memakainya?',
    category: 'test-design',
    level: 'mid',
    intent: 'Mengecek apakah kamu bisa menemukan bug yang tidak tercakup test case, dengan cara yang tetap terstruktur.',
    answer: [
      'Exploratory testing adalah merancang dan menjalankan test sekaligus, dipandu charter dan batas waktu. Saya memakainya setelah test case utama lulus, untuk area yang risikonya tinggi atau yang baru berubah, dan saat requirement masih tipis.',
      'Saya tetap mencatat: apa yang dicoba, bug yang ditemukan, dan pertanyaan baru. Bug yang ditemukan sering saya jadikan test case regression.',
    ],
    points: ['Charter + timebox', 'Melengkapi, bukan mengganti test case', 'Catatan sesi', 'Temuan jadi test case baru'],
    mistakes: ['Menyamakan dengan testing asal klik', 'Tidak bisa menjelaskan cara melaporkan cakupannya'],
    terms: ['exploratory-testing', 'ad-hoc-testing', 'test-case'],
    articles: ['exploratory-testing-dengan-charter'],
    practice: 'splitbill',
  },

  // ---- Bug ---------------------------------------------------------------
  {
    slug: 'beda-severity-dan-priority',
    question: 'Apa beda severity dan priority? Beri contohnya.',
    category: 'bug',
    level: 'junior',
    intent: 'Hampir pasti ditanya. Jawaban yang kuat memberi contoh saat keduanya tidak sejalan.',
    answer: [
      'Severity adalah dampak bug ke fungsi atau pengguna, priority adalah seberapa cepat harus diperbaiki menurut bisnis. Biasanya QA mengusulkan severity, PM menentukan priority.',
      'Contoh severity rendah tapi priority tinggi: logo salah di halaman kampanye yang tayang besok. Contoh severity tinggi tapi priority sedang: aplikasi crash di fitur ekspor yang dipakai segelintir admin dan ada cara lain.',
    ],
    points: ['Definisi keduanya', 'Siapa yang menentukan', 'Contoh saat keduanya berbeda'],
    mistakes: ['Menganggap severity tinggi selalu priority tinggi', 'Contoh yang tidak realistis'],
    terms: ['severity', 'priority', 'bug-report'],
    articles: ['severity-vs-priority'],
    practice: 'splitbill',
  },
  {
    slug: 'apa-isi-bug-report-yang-baik',
    question: 'Apa saja isi bug report yang baik?',
    category: 'bug',
    level: 'junior',
    intent: 'Pewawancara ingin tahu apakah developer bisa langsung memperbaiki bug dari laporanmu.',
    answer: [
      'Judul yang spesifik, environment (build, device, browser), langkah reproduksi yang bernomor, data uji, actual result, expected result beserta sumbernya, bukti berupa screenshot, video, atau log, serta severity.',
      'Sebelum mengirim, saya coba reproduksi sekali lagi dan cari langkah paling pendek. Kalau bug hanya muncul kadang-kadang, saya tulis seberapa sering muncul.',
    ],
    points: ['Judul apa + di mana + kapan', 'Langkah minimal yang bisa diulang', 'Expected result dengan acuan', 'Bukti'],
    mistakes: ['Judul "Error di checkout"', 'Tidak menyertakan data dan environment'],
    terms: ['bug-report', 'bug', 'severity'],
    articles: ['anatomi-bug-report-yang-baik'],
    practice: 'splitbill',
  },
  {
    slug: 'developer-bilang-bukan-bug',
    question: 'Developer bilang temuanmu bukan bug. Apa yang kamu lakukan?',
    category: 'bug',
    level: 'junior',
    intent: 'Pertanyaan komunikasi. Yang dinilai: kamu bisa berdiskusi dengan data, tanpa ngotot dan tanpa langsung mengalah.',
    answer: [
      'Saya cek dulu acuannya: PRD, desain, atau acceptance criteria. Kalau acuannya jelas, saya tunjukkan bagian itu dan bukti reproduksi. Kalau acuannya tidak ada, mungkin memang bukan bug tapi celah requirement, jadi saya bawa ke PM untuk diputuskan.',
      'Yang penting keputusannya tercatat, entah bug diperbaiki, dianggap sesuai desain, atau ditunda, supaya tidak muncul lagi sebagai perdebatan yang sama.',
    ],
    points: ['Kembali ke acuan', 'Bukti, bukan opini', 'Libatkan PM kalau acuan tidak ada', 'Keputusan dicatat'],
    mistakes: ['"Saya akan tetap ngotot karena itu tugas QA"', 'Langsung menutup bug tanpa diskusi'],
    terms: ['bug', 'bug-life-cycle', 'prd'],
  },

  // ---- API ---------------------------------------------------------------
  {
    slug: 'apa-yang-dicek-saat-api-testing',
    question: 'Selain status code, apa saja yang kamu cek saat API testing?',
    category: 'api',
    level: 'mid',
    intent: 'Membedakan kandidat yang hanya melihat "200 OK" dengan yang benar-benar memeriksa perilaku backend.',
    answer: [
      'Isi body dan skemanya (field wajib, tipe data, format tanggal dan uang), header, pesan error yang jelas dan konsisten, serta efek samping: apakah data benar-benar tersimpan, saldo berubah sesuai, dan tidak ada data lain yang ikut berubah.',
      'Saya juga menguji otorisasi (bisa tidak mengakses data milik pengguna lain), validasi input, idempotency saat request diulang, dan perilaku saat dua request datang bersamaan.',
    ],
    points: ['Body + skema', 'Efek samping di data', 'Otorisasi', 'Idempotency dan konkurensi'],
    mistakes: ['Berhenti di status code', 'Tidak menyebut kasus negatif'],
    terms: ['api-testing', 'http-status-code', 'idempotency'],
    articles: ['menyusun-api-test-case', 'dasar-http-untuk-qa'],
    practice: 'ewallet',
  },
  {
    slug: 'beda-status-code-401-dan-403',
    question: 'Apa beda status code 401 dan 403?',
    category: 'api',
    level: 'junior',
    intent: 'Pertanyaan cepat untuk mengecek dasar HTTP.',
    answer: [
      '401 Unauthorized berarti server tidak tahu siapa kamu: belum login, token hilang, atau token kedaluwarsa. 403 Forbidden berarti server tahu siapa kamu, tapi kamu tidak punya izin untuk aksi itu.',
      'Saat testing, saya cek keduanya dikembalikan di kasus yang benar, karena salah memakai kode bisa membuat aplikasi meminta login ulang padahal masalahnya izin.',
    ],
    points: ['401 = identitas', '403 = izin', 'Dampaknya ke perilaku aplikasi'],
    mistakes: ['Menganggap keduanya sama', 'Tidak tahu kapan 404 dipakai untuk menyembunyikan resource'],
    terms: ['http-status-code', 'api-testing'],
    articles: ['dasar-http-untuk-qa'],
    practice: 'ewallet',
  },
  {
    slug: 'cara-menguji-double-submit-pembayaran',
    question: 'Bagaimana kamu menguji pembayaran supaya tidak terpotong dua kali?',
    category: 'api',
    level: 'mid',
    intent: 'Pertanyaan khas fintech dan e-commerce. Yang dinilai: kamu paham idempotency dan race condition.',
    answer: [
      'Saya uji dari UI dan API. Dari UI: klik tombol bayar dua kali cepat, tekan back lalu bayar lagi, dan matikan koneksi tepat setelah submit lalu coba ulang. Dari API: kirim request yang sama dua kali dengan idempotency key yang sama, kirim bersamaan, dan kirim key sama dengan isi berbeda.',
      'Expected-nya: hanya satu transaksi tercatat, saldo terpotong sekali, dan request kedua mengembalikan hasil transaksi pertama atau ditolak dengan jelas.',
    ],
    points: ['Double click, retry, timeout', 'Idempotency key', 'Request bersamaan', 'Verifikasi saldo dan riwayat'],
    mistakes: ['Hanya mengandalkan tombol yang di-disable di UI', 'Tidak memeriksa data setelah test'],
    terms: ['idempotency', 'race-condition', 'api-testing'],
    articles: ['idempotency-side-effect-dan-bug-report-api', 'race-condition-dan-double-submit'],
    practice: 'ewallet',
  },

  // ---- Proses & rilis ----------------------------------------------------
  {
    slug: 'waktu-testing-sedikit-apa-diuji-duluan',
    question: 'Waktu testing tinggal sedikit. Apa yang kamu uji duluan, dan kenapa?',
    category: 'proses',
    level: 'mid',
    intent: 'Situasi yang pasti terjadi di pekerjaan nyata. Pewawancara ingin melihat cara kamu memprioritaskan berdasarkan risiko.',
    answer: [
      'Saya urutkan berdasarkan risiko: area yang berubah di rilis ini, area yang menyangkut uang atau data, dan alur utama pengguna. Itu diuji paling dalam. Area lain cukup smoke test.',
      'Yang tidak sempat diuji saya tulis terang-terangan di laporan beserta risikonya, supaya tim memutuskan rilis dengan informasi lengkap, bukan mengira semuanya sudah dites.',
    ],
    points: ['Likelihood × impact', 'Area berubah + alur kritis dulu', 'Transparan soal yang tidak diuji'],
    mistakes: ['"Saya akan lembur supaya semua teruji"', 'Menguji urut sesuai daftar tanpa prioritas'],
    terms: ['risk-based-testing', 'smoke-testing', 'go-no-go'],
    articles: ['risk-based-testing-likelihood-impact', 'test-plan-satu-halaman'],
    practice: 'ewallet',
  },
  {
    slug: 'beda-retest-dan-regression',
    question: 'Apa beda retest dan regression testing?',
    category: 'proses',
    level: 'junior',
    intent: 'Pertanyaan definisi yang sering tertukar. Yang dinilai: kamu tahu tujuan masing-masing.',
    answer: [
      'Retest memastikan bug yang sudah diperbaiki benar-benar hilang, dengan menjalankan ulang test yang tadinya gagal. Regression memastikan perbaikan atau fitur baru tidak merusak fungsi lain yang sebelumnya berjalan.',
      'Urutannya biasanya retest dulu, lalu regression pada area yang terdampak.',
    ],
    points: ['Retest = bug yang sama', 'Regression = dampak ke area lain', 'Urutan pengerjaan'],
    mistakes: ['Menganggap keduanya sama', 'Regression = menjalankan ulang semua test tanpa pemilihan'],
    terms: ['retest', 'regression-testing', 'sanity-testing'],
    articles: ['retest-vs-regression-dan-membaca-release-notes', 'memilih-regression-suite'],
    practice: 'ewallet',
  },
  {
    slug: 'kapan-fitur-belum-siap-rilis',
    question: 'Kapan kamu bilang sebuah fitur belum siap rilis?',
    category: 'proses',
    level: 'mid',
    intent: 'Pewawancara ingin tahu apakah keputusan rilismu berdasar kriteria, bukan perasaan.',
    answer: [
      'Saya kembali ke exit criteria yang disepakati di awal. Contohnya: ada bug critical yang belum ditutup, alur utama belum lulus, atau ada area berisiko tinggi yang belum sempat diuji sama sekali.',
      'Rekomendasi saya bukan hanya "No-Go". Saya sebutkan apa yang kurang dan opsinya: tunda, rilis dengan feature flag, rilis bertahap, atau rilis tanpa bagian tertentu. Keputusan akhirnya diambil bersama tim.',
    ],
    points: ['Exit criteria', 'Bug critical dan alur utama', 'Beri opsi, bukan hanya menolak', 'Keputusan bersama'],
    mistakes: ['"Kalau masih ada bug, belum siap"', 'Memposisikan QA sebagai satu-satunya pengambil keputusan'],
    terms: ['go-no-go', 'entry-exit-criteria', 'severity'],
    articles: ['release-sign-off-go-no-go', 'severity-vs-priority'],
    practice: 'splitbill',
  },
  {
    slug: 'apa-isi-test-plan',
    question: 'Apa saja isi test plan?',
    category: 'proses',
    level: 'mid',
    intent: 'Mengecek apakah kamu bisa merencanakan testing, bukan hanya menjalankannya.',
    answer: [
      'Scope (yang diuji dan yang tidak, dengan alasan), risiko utama, pendekatan testing per area, environment dan data uji, pembagian tugas dan jadwal, serta entry dan exit criteria.',
      'Saya lebih suka versi satu halaman yang benar-benar dibaca tim daripada dokumen panjang yang tidak dibuka. Isi pentingnya disepakati di awal sprint.',
    ],
    points: ['Scope in dan out', 'Risiko', 'Environment dan data', 'Entry dan exit criteria'],
    mistakes: ['Menyebut template panjang tanpa tahu fungsinya', 'Lupa bagian yang tidak diuji'],
    terms: ['test-plan', 'entry-exit-criteria', 'risk-based-testing'],
    articles: ['test-plan-satu-halaman', 'entry-exit-criteria-dan-level-pengujian'],
    practice: 'ewallet',
  },

  // ---- Automation --------------------------------------------------------
  {
    slug: 'test-apa-yang-sebaiknya-diotomasi',
    question: 'Test apa yang sebaiknya diotomasi, dan apa yang tidak?',
    category: 'automation',
    level: 'mid',
    intent: 'Pewawancara ingin melihat apakah kamu menilai automation dari nilai bisnisnya, bukan sekadar tools.',
    answer: [
      'Yang saya otomasi dulu: regression alur kritis yang stabil, smoke test setiap deploy, dan pengecekan API karena cepat dan jarang rapuh. Kriterianya: dijalankan berulang, hasilnya jelas lulus atau gagal, dan fiturnya tidak sering berubah.',
      'Yang tetap manual: fitur yang masih berubah setiap sprint, exploratory testing, dan penilaian visual atau pengalaman pengguna.',
    ],
    points: ['Berulang + stabil + deterministik', 'Mulai dari API dan smoke', 'Test pyramid', 'Yang tetap manual'],
    mistakes: ['"Semua sebaiknya diotomasi"', 'Langsung membahas tools tanpa alasan'],
    terms: ['test-automation', 'test-pyramid', 'regression-testing'],
  },
  {
    slug: 'cara-menangani-flaky-test',
    question: 'Bagaimana kamu menangani flaky test?',
    category: 'automation',
    level: 'mid',
    intent: 'Pertanyaan untuk kandidat automation. Yang dinilai: kamu mencari akar masalah, tidak sekadar menambah retry.',
    answer: [
      'Pertama saya karantina test itu supaya pipeline tetap dipercaya, tapi tetap dijalankan dan dicatat. Lalu cari polanya: gagal di langkah yang sama? hanya saat dijalankan paralel? hanya di jam tertentu?',
      'Penyebab yang paling sering saya temui: sleep tetap yang diganti dengan wait berbasis kondisi, data uji yang dipakai bersama test lain, dan ketergantungan pada layanan eksternal yang bisa diganti mock.',
    ],
    points: ['Karantina, bukan hapus', 'Cari pola kegagalan', 'Perbaiki timing, data, dan dependensi'],
    mistakes: ['Menambah retry tanpa mencari penyebab', 'Menghapus test yang flaky'],
    terms: ['flaky-test', 'test-automation', 'race-condition'],
  },

  // ---- Situasional -------------------------------------------------------
  {
    slug: 'bug-lolos-ke-production',
    question: 'Ada bug yang lolos ke production. Apa yang kamu lakukan?',
    category: 'situasional',
    level: 'mid',
    intent: 'Menguji sikap dan proses: tanggung jawab tanpa saling menyalahkan, dan belajar dari kejadian.',
    answer: [
      'Pertama bantu tim mengatasi dampaknya: reproduksi, ukur seberapa banyak pengguna terdampak, dan bantu verifikasi hotfix atau rollback. Setelah tenang, saya cari kenapa bug itu lolos: tidak ada test-nya, test-nya ada tapi data uji berbeda dengan production, atau risikonya sudah diketahui tapi diterima.',
      'Hasilnya saya jadikan perbaikan nyata, misalnya test case regression baru, data uji yang lebih mirip production, atau monitoring. Tujuannya bug sejenis tidak lolos lagi, bukan mencari siapa yang salah.',
    ],
    points: ['Atasi dampak dulu', 'Analisis akar masalah', 'Perbaikan proses yang konkret', 'Tanpa saling menyalahkan'],
    mistakes: ['Menyalahkan developer', 'Hanya bilang "saya akan lebih teliti"'],
    terms: ['regression-testing', 'go-no-go', 'risk-based-testing'],
    articles: ['monitoring-dan-rollback-hari-h'],
  },
  {
    slug: 'ceritakan-bug-paling-menarik',
    question: 'Ceritakan bug paling menarik yang pernah kamu temukan.',
    category: 'situasional',
    level: 'junior',
    intent: 'Pewawancara ingin bukti pengalaman nyata dan cara kamu berpikir saat mencari bug. Siapkan cerita sebelum interview.',
    answer: [
      'Saya pakai struktur situasi, cara menemukan, dampak, dan tindak lanjut. Contoh bentuk ceritanya (ganti dengan temuanmu sendiri): saat menguji fitur bagi tagihan, diskon yang lebih besar dari subtotal membuat total per orang menjadi negatif.',
      'Saya menemukannya karena menguji nilai batas pada diskon, bukan hanya nominal biasa. Saya laporkan dengan langkah reproduksi dan expected result dari PRD, lalu usulkan test case baru untuk regression.',
    ],
    points: ['Cerita singkat dan konkret', 'Teknik yang dipakai untuk menemukannya', 'Dampak ke pengguna', 'Tindak lanjut'],
    mistakes: ['Tidak punya contoh', 'Cerita panjang tanpa menjelaskan dampak'],
    terms: ['bug-report', 'boundary-value-analysis', 'exploratory-testing'],
    practice: 'splitbill',
  },
  {
    slug: 'kenapa-ingin-jadi-qa-engineer',
    question: 'Kenapa kamu ingin jadi QA Engineer?',
    category: 'situasional',
    level: 'junior',
    intent: 'Pertanyaan pembuka untuk kandidat career switcher dan fresh graduate. Yang dicari: motivasi yang spesifik dan bukti usaha.',
    answer: [
      'Jawab dengan alasan yang spesifik dan bukti. Misalnya: saya suka mencari celah dan memastikan hal berjalan benar, dan saya sudah membuktikannya dengan menyelesaikan project simulasi QA, menulis test case dan bug report, lalu menyusunnya menjadi portfolio.',
      'Tutup dengan arah ke depan: ingin memperdalam API testing dan automation di peran ini.',
    ],
    points: ['Motivasi spesifik', 'Bukti usaha (portfolio, project)', 'Rencana belajar'],
    mistakes: ['"Karena QA lebih gampang dari developer"', 'Jawaban umum tanpa bukti'],
    terms: ['quality-assurance', 'software-testing'],
  },
];

const BY_SLUG = new Map(INTERVIEW_QUESTIONS.map((q) => [q.slug, q]));

export function findInterviewQuestion(slug: string): InterviewQuestion | null {
  return BY_SLUG.get(slug) ?? null;
}
