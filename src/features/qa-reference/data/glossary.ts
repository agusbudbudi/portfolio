// Glosarium QA (/glosarium-qa): one page per term. Plain data, read by the
// SPA pages and by api/qa-library-og.ts (bots get the same copy as HTML).
// Keep free of browser-only imports. Slugs are URLs: keep them stable.
// Rules (checked in referenceSeo.test.ts): unique slugs, every `related` /
// `articles` / `practice` reference exists, no em dash in the copy.

import type { PracticeProjectId } from './articleLinks.js';
import { GLOSSARY_DETAILS, type GlossaryDetail } from './glossaryDetails.js';

export const GLOSSARY_CATEGORIES = ['dasar', 'teknik', 'jenis', 'bug', 'api', 'proses', 'automation'] as const;
export type GlossaryCategory = (typeof GLOSSARY_CATEGORIES)[number];

export const GLOSSARY_CATEGORY_LABEL: Record<GlossaryCategory, string> = {
  dasar: 'Dasar QA',
  teknik: 'Teknik test design',
  jenis: 'Jenis & level testing',
  bug: 'Bug & defect',
  api: 'API & backend',
  proses: 'Proses & rilis',
  automation: 'Automation',
};

/** Deeper sections (why, steps, mistakes, compare, faqs) live in glossaryDetails.ts. */
export interface GlossaryTerm extends GlossaryDetail {
  slug: string;
  term: string;
  /** Other names people search for (shown under the title). */
  aka?: string[];
  category: GlossaryCategory;
  /** One or two sentences: the definition (meta description, DefinedTerm, cards). */
  short: string;
  /** Explanation paragraphs. */
  body: string[];
  /** A concrete example from a real product. */
  example?: string;
  related: string[];
  articles?: string[];
  practice?: PracticeProjectId;
}

const BASE_TERMS: GlossaryTerm[] = [
  // ---- Dasar QA ----------------------------------------------------------
  {
    slug: 'quality-assurance',
    term: 'Quality Assurance (QA)',
    aka: ['QA', 'Penjaminan kualitas'],
    category: 'dasar',
    short: 'Quality Assurance adalah rangkaian aktivitas untuk memastikan produk dibangun dengan proses yang benar sehingga hasilnya sesuai kebutuhan pengguna dan bisnis.',
    body: [
      'QA tidak hanya soal mencari bug di akhir. QA ikut dari awal: membaca PRD, menanyakan hal yang ambigu, menyusun strategi testing, sampai memberi rekomendasi rilis. Tujuannya mencegah masalah, bukan sekadar menemukannya.',
      'Di banyak perusahaan di Indonesia, jabatan "QA Engineer" mencakup QA dan QC sekaligus: merancang test, menjalankannya, melaporkan bug, dan menjaga proses supaya kualitas terukur di setiap sprint.',
    ],
    example: 'Sebelum developer mulai coding fitur transfer, QA menemukan bahwa PRD belum menjelaskan apa yang terjadi kalau saldo kurang. Pertanyaan itu dijawab PM di awal, jadi bug tidak sempat dibuat.',
    related: ['quality-control', 'software-testing', 'shift-left-testing'],
    articles: ['cara-membaca-prd-sebagai-qa'],
    practice: 'splitbill',
  },
  {
    slug: 'quality-control',
    term: 'Quality Control (QC)',
    aka: ['QC'],
    category: 'dasar',
    short: 'Quality Control adalah pemeriksaan hasil produk untuk menemukan cacat sebelum sampai ke pengguna. Fokusnya pada produk, bukan proses.',
    body: [
      'Kalau QA bertanya "apakah cara kita membangun sudah benar?", QC bertanya "apakah hasilnya sudah benar?". Menjalankan test case, mencoba fitur di staging, dan memverifikasi perbaikan bug termasuk aktivitas QC.',
      'Keduanya saling melengkapi. Proses yang baik (QA) mengurangi jumlah cacat, pemeriksaan yang teliti (QC) menangkap cacat yang tetap lolos.',
    ],
    example: 'QC menjalankan 40 test case checkout di staging dan menemukan total harga salah saat voucher dan ongkir gratis dipakai bersamaan.',
    related: ['quality-assurance', 'software-testing', 'test-case'],
  },
  {
    slug: 'software-testing',
    term: 'Software Testing',
    aka: ['Pengujian perangkat lunak', 'Testing'],
    category: 'dasar',
    short: 'Software testing adalah proses menjalankan atau memeriksa aplikasi untuk membandingkan perilaku sebenarnya dengan perilaku yang diharapkan.',
    body: [
      'Testing memberi informasi tentang risiko: bagian mana yang sudah terbukti bekerja, mana yang bermasalah, dan mana yang belum sempat diuji. Testing tidak bisa membuktikan aplikasi bebas bug, hanya menurunkan kemungkinan bug penting lolos.',
      'Testing bisa statis (membaca PRD, desain, atau kode tanpa menjalankannya) atau dinamis (menjalankan aplikasi). Keduanya dikerjakan QA.',
    ],
    related: ['quality-assurance', 'black-box-testing', 'test-case'],
    articles: ['test-scenario-vs-test-case'],
  },
  {
    slug: 'stlc',
    term: 'STLC (Software Testing Life Cycle)',
    aka: ['Siklus hidup testing'],
    category: 'dasar',
    short: 'STLC adalah urutan tahapan testing: analisis requirement, perencanaan, desain test, persiapan environment, eksekusi, dan penutupan.',
    body: [
      'STLC berjalan berdampingan dengan SDLC (siklus pengembangan). Saat tim menulis PRD, QA sudah di tahap analisis requirement. Saat developer coding, QA menyiapkan test case dan data uji.',
      'Di tim agile, STLC berulang setiap sprint dalam skala kecil. Yang penting bukan formalitas dokumennya, tapi setiap tahap punya hasil yang jelas: pertanyaan klarifikasi, test plan, test case, hasil eksekusi, dan laporan rilis.',
    ],
    related: ['test-plan', 'entry-exit-criteria', 'shift-left-testing'],
    articles: ['test-plan-satu-halaman'],
  },
  {
    slug: 'prd',
    term: 'PRD (Product Requirements Document)',
    aka: ['Dokumen requirement', 'Spesifikasi produk'],
    category: 'dasar',
    short: 'PRD adalah dokumen dari product manager yang menjelaskan masalah, tujuan, alur, dan aturan sebuah fitur. Bagi QA, PRD adalah sumber utama untuk menyusun test.',
    body: [
      'QA membaca PRD dengan pertanyaan: apa yang terjadi kalau input salah, koneksi putus, atau pengguna menekan tombol dua kali? Bagian yang tidak menjawab pertanyaan itu adalah risiko yang perlu diklarifikasi.',
      'PRD yang baik punya acceptance criteria yang bisa dites. Kalau belum ada, QA bisa membantu merumuskannya.',
    ],
    example: 'PRD promo menulis "voucher berlaku untuk pengguna baru". QA bertanya: pengguna baru dihitung sejak daftar atau sejak transaksi pertama?',
    related: ['acceptance-criteria', 'user-story', 'requirement-traceability-matrix'],
    articles: ['cara-membaca-prd-sebagai-qa', 'menulis-pertanyaan-klarifikasi-untuk-pm', 'kasus-gagal-yang-sering-hilang-dari-prd'],
    practice: 'splitbill',
  },
  {
    slug: 'user-story',
    term: 'User Story',
    category: 'dasar',
    short: 'User story adalah kebutuhan yang ditulis dari sudut pandang pengguna, biasanya dengan format "Sebagai <peran>, saya ingin <aksi>, supaya <manfaat>".',
    body: [
      'User story sengaja singkat. Detail perilakunya ada di acceptance criteria. QA memakai keduanya untuk menurunkan test scenario dan test case.',
      'Story yang terlalu besar sulit dites dalam satu sprint. QA sering jadi orang pertama yang menyadari sebuah story perlu dipecah.',
    ],
    example: 'Sebagai pengguna, saya ingin membagi tagihan sesuai pesanan masing-masing, supaya tidak ada yang membayar lebih.',
    related: ['acceptance-criteria', 'prd', 'test-scenario'],
    articles: ['acceptance-criteria-yang-bisa-dites'],
  },
  {
    slug: 'acceptance-criteria',
    term: 'Acceptance Criteria',
    aka: ['AC', 'Kriteria penerimaan'],
    category: 'dasar',
    short: 'Acceptance criteria adalah syarat yang harus terpenuhi supaya sebuah fitur dianggap selesai. Kriteria yang baik spesifik, terukur, dan bisa dites.',
    body: [
      'Format yang sering dipakai adalah Given / When / Then: kondisi awal, aksi pengguna, hasil yang diharapkan. Setiap kriteria minimal punya satu test case.',
      'Kriteria seperti "halaman harus cepat" belum bisa dites. Versi yang bisa dites: "halaman tampil dalam 2 detik di koneksi 4G untuk 95% request".',
    ],
    example: 'Given saldo Rp50.000, When pengguna transfer Rp60.000, Then transfer ditolak dengan pesan "Saldo tidak cukup" dan saldo tidak berubah.',
    related: ['user-story', 'test-case', 'prd'],
    articles: ['acceptance-criteria-yang-bisa-dites'],
  },
  {
    slug: 'test-scenario',
    term: 'Test Scenario',
    aka: ['Skenario test'],
    category: 'dasar',
    short: 'Test scenario adalah gambaran besar hal yang akan diuji, satu kalimat tentang satu situasi, tanpa langkah detail.',
    body: [
      'Satu scenario bisa melahirkan beberapa test case. Scenario membantu memastikan cakupan lengkap sebelum masuk ke detail langkah dan data.',
      'Scenario cocok untuk review cepat bersama PM dan developer karena mudah dibaca orang non-QA.',
    ],
    example: 'Scenario: "Pengguna membagi tagihan dengan service charge." Test case turunannya: service charge 0%, 5%, 10%, dan saat diskon lebih besar dari subtotal.',
    related: ['test-case', 'test-suite', 'user-story'],
    articles: ['test-scenario-vs-test-case'],
    practice: 'splitbill',
  },
  {
    slug: 'test-case',
    term: 'Test Case',
    aka: ['Kasus uji'],
    category: 'dasar',
    short: 'Test case adalah langkah uji yang spesifik: kondisi awal, langkah, data, dan hasil yang diharapkan, sehingga siapa pun bisa menjalankannya dan mendapat kesimpulan yang sama.',
    body: [
      'Komponen umum test case: ID, judul, precondition, langkah, data uji, expected result, dan prioritas. Judul yang baik langsung menjelaskan apa yang diuji, misalnya "Transfer ditolak saat nominal melebihi saldo".',
      'Test case yang jelas bisa dijalankan ulang di regression, dipakai orang lain, dan menjadi dasar automation.',
    ],
    example: 'TC-012 Transfer dengan nominal minimum. Precondition: saldo Rp100.000. Langkah: isi nominal Rp10.000, tekan Kirim. Expected: transfer berhasil, saldo jadi Rp90.000.',
    related: ['test-scenario', 'test-suite', 'acceptance-criteria'],
    articles: ['menulis-test-case-yang-jelas', 'test-scenario-vs-test-case'],
    practice: 'splitbill',
  },
  {
    slug: 'test-suite',
    term: 'Test Suite',
    category: 'dasar',
    short: 'Test suite adalah kumpulan test case yang dijalankan bersama untuk satu tujuan, misalnya smoke suite atau regression suite.',
    body: [
      'Suite dikelompokkan berdasarkan fitur, prioritas, atau waktu eksekusi. Smoke suite pendek dan dijalankan setiap build, regression suite lebih panjang dan dijalankan sebelum rilis.',
      'Memilih isi suite adalah keputusan risiko: test mana yang paling mungkin menangkap bug di area yang berubah.',
    ],
    related: ['test-case', 'regression-testing', 'smoke-testing'],
    articles: ['memilih-regression-suite'],
  },
  {
    slug: 'test-plan',
    term: 'Test Plan',
    aka: ['Rencana pengujian'],
    category: 'dasar',
    short: 'Test plan adalah dokumen yang menjelaskan apa yang akan diuji, apa yang tidak, bagaimana caranya, siapa yang mengerjakan, dan kapan testing dianggap selesai.',
    body: [
      'Test plan tidak harus tebal. Versi satu halaman sudah cukup kalau memuat scope, risiko utama, pendekatan testing, environment, data uji, jadwal, serta entry dan exit criteria.',
      'Nilai test plan ada pada diskusinya: tim sepakat lebih awal tentang apa yang paling penting diuji ketika waktu terbatas.',
    ],
    related: ['entry-exit-criteria', 'risk-based-testing', 'stlc'],
    articles: ['test-plan-satu-halaman', 'entry-exit-criteria-dan-level-pengujian'],
    practice: 'ewallet',
  },
  {
    slug: 'requirement-traceability-matrix',
    term: 'Requirement Traceability Matrix (RTM)',
    aka: ['RTM', 'Traceability matrix'],
    category: 'dasar',
    short: 'RTM adalah tabel yang memetakan setiap requirement ke test case yang mengujinya, sehingga terlihat requirement mana yang belum tercakup.',
    body: [
      'Kolom umumnya: ID requirement, deskripsi, ID test case, status eksekusi, dan bug terkait. Saat requirement berubah, RTM membantu menemukan test case yang perlu diperbarui.',
      'Di tim kecil RTM bisa sesederhana kolom "AC terkait" di spreadsheet test case.',
    ],
    related: ['test-coverage', 'acceptance-criteria', 'test-case'],
  },
  {
    slug: 'test-coverage',
    term: 'Test Coverage',
    aka: ['Cakupan test'],
    category: 'dasar',
    short: 'Test coverage adalah ukuran seberapa banyak bagian produk (requirement, alur, atau kode) yang sudah diuji.',
    body: [
      'Coverage requirement menghitung requirement yang punya test case. Coverage kode menghitung baris atau cabang kode yang dijalankan test otomatis. Keduanya berguna, tapi angka tinggi tidak menjamin kualitas kalau test-nya dangkal.',
      'Pertanyaan yang lebih berguna: risiko apa yang belum tercakup?',
    ],
    related: ['requirement-traceability-matrix', 'risk-based-testing', 'unit-testing'],
  },

  // ---- Teknik test design ------------------------------------------------
  {
    slug: 'equivalence-partitioning',
    term: 'Equivalence Partitioning',
    aka: ['EP', 'Partisi ekuivalen'],
    category: 'teknik',
    short: 'Equivalence partitioning adalah teknik membagi input ke beberapa kelompok yang diperlakukan sama oleh sistem, lalu menguji satu nilai dari setiap kelompok.',
    body: [
      'Kalau sistem memperlakukan nominal Rp10.000 sampai Rp10.000.000 dengan cara yang sama, menguji Rp50.000 dan Rp2.000.000 memberi informasi yang hampir sama. Cukup satu wakil per kelompok.',
      'Jangan lupa kelompok tidak valid: di bawah minimum, di atas maksimum, bukan angka, dan kosong.',
    ],
    example: 'Field umur pendaftaran (17 sampai 60): kelompok valid 17-60, tidak valid di bawah 17, tidak valid di atas 60, dan bukan angka.',
    related: ['boundary-value-analysis', 'decision-table', 'black-box-testing'],
    articles: ['equivalence-partitioning-dan-boundary-value-analysis'],
    practice: 'splitbill',
  },
  {
    slug: 'boundary-value-analysis',
    term: 'Boundary Value Analysis (BVA)',
    aka: ['BVA', 'Analisis nilai batas'],
    category: 'teknik',
    short: 'Boundary value analysis adalah teknik menguji nilai tepat di batas, sedikit di bawah, dan sedikit di atas batas, karena di situlah bug paling sering muncul.',
    body: [
      'Developer sering salah memilih < atau <=. BVA menangkap kesalahan itu dengan menguji nilai minimum, minimum - 1, maksimum, dan maksimum + 1.',
      'BVA hampir selalu dipakai bersama equivalence partitioning: EP menentukan kelompok, BVA menguji tepi setiap kelompok.',
    ],
    example: 'Transfer minimum Rp10.000 dan maksimum Rp10.000.000: uji Rp9.999, Rp10.000, Rp10.000.000, dan Rp10.000.001.',
    related: ['equivalence-partitioning', 'test-case', 'black-box-testing'],
    articles: ['equivalence-partitioning-dan-boundary-value-analysis'],
    practice: 'ewallet',
  },
  {
    slug: 'decision-table',
    term: 'Decision Table Testing',
    aka: ['Tabel keputusan'],
    category: 'teknik',
    short: 'Decision table adalah teknik menyusun semua kombinasi kondisi dan hasil yang diharapkan dalam tabel, cocok untuk aturan bisnis yang punya banyak syarat.',
    body: [
      'Setiap kolom adalah satu kombinasi kondisi (ya / tidak) dan satu hasil. Tabel membuat kombinasi yang terlupa jadi terlihat, misalnya pengguna baru yang juga memakai metode pembayaran tertentu.',
      'Kalau kombinasinya terlalu banyak, gabungkan kolom yang hasilnya sama atau pakai pairwise testing.',
    ],
    example: 'Voucher berlaku jika pengguna baru, belanja minimal Rp100.000, dan bayar dengan e-wallet. Tiga kondisi ya/tidak menghasilkan 8 kombinasi untuk dicek.',
    related: ['state-transition-testing', 'pairwise-testing', 'equivalence-partitioning'],
    articles: ['decision-table-untuk-aturan-promo'],
    practice: 'ecommerce',
  },
  {
    slug: 'state-transition-testing',
    term: 'State Transition Testing',
    aka: ['Pengujian transisi status'],
    category: 'teknik',
    short: 'State transition testing adalah teknik menguji perpindahan status sebuah objek, termasuk perpindahan yang seharusnya tidak boleh terjadi.',
    body: [
      'Gambar dulu diagram status dan panahnya: dari status apa, karena kejadian apa, ke status apa. Lalu uji setiap panah yang valid dan coba panah yang tidak valid.',
      'Teknik ini cocok untuk pesanan, pembayaran, promo, akun, dan apa pun yang punya siklus hidup.',
    ],
    example: 'Pesanan: menunggu pembayaran, dibayar, dikirim, selesai. Apa yang terjadi kalau pembatalan dikirim saat status sudah "dikirim"?',
    related: ['decision-table', 'bug-life-cycle', 'test-case'],
    articles: ['state-transition-testing-promo'],
    practice: 'ecommerce',
  },
  {
    slug: 'pairwise-testing',
    term: 'Pairwise Testing',
    aka: ['All-pairs testing'],
    category: 'teknik',
    short: 'Pairwise testing adalah teknik memilih kombinasi input sehingga setiap pasangan nilai muncul minimal sekali, jauh lebih sedikit dari semua kombinasi.',
    body: [
      'Banyak bug dipicu oleh interaksi dua faktor, jarang tiga atau lebih. Dengan pairwise, 3 browser × 3 OS × 4 metode bayar (36 kombinasi) bisa dicakup dengan sekitar 12 test.',
      'Pairwise bukan pengganti analisis risiko. Kombinasi yang penting bagi bisnis tetap diuji meski sudah tercakup.',
    ],
    related: ['decision-table', 'equivalence-partitioning', 'risk-based-testing'],
  },
  {
    slug: 'exploratory-testing',
    term: 'Exploratory Testing',
    aka: ['Testing eksploratif'],
    category: 'teknik',
    short: 'Exploratory testing adalah testing yang merancang, menjalankan, dan belajar sekaligus, dipandu oleh tujuan (charter) dan batas waktu, bukan skrip langkah.',
    body: [
      'Charter menjawab: area apa, dengan sumber daya apa, untuk mencari informasi apa. Contoh: "Jelajahi pembagian tagihan dengan diskon besar untuk menemukan pembulatan yang salah", 45 menit.',
      'Exploratory testing bukan testing asal klik. Catat apa yang dicoba, apa yang ditemukan, dan pertanyaan baru yang muncul.',
    ],
    related: ['ad-hoc-testing', 'black-box-testing', 'bug-report'],
    articles: ['exploratory-testing-dengan-charter'],
    practice: 'splitbill',
  },
  {
    slug: 'ad-hoc-testing',
    term: 'Ad Hoc Testing',
    category: 'teknik',
    short: 'Ad hoc testing adalah testing informal tanpa rencana atau dokumentasi, mengandalkan intuisi penguji untuk menemukan bug dengan cepat.',
    body: [
      'Ad hoc berguna untuk pengecekan kilat, tapi hasilnya sulit diulang dan sulit dilaporkan cakupannya. Karena itu tim lebih sering memakai exploratory testing yang punya charter dan catatan.',
    ],
    related: ['exploratory-testing', 'smoke-testing'],
  },
  {
    slug: 'black-box-testing',
    term: 'Black-box Testing',
    aka: ['Pengujian kotak hitam'],
    category: 'teknik',
    short: 'Black-box testing menguji aplikasi dari luar berdasarkan input dan output, tanpa melihat kode di dalamnya.',
    body: [
      'Sebagian besar pekerjaan QA manual adalah black-box: membaca requirement, memberi input, dan membandingkan hasil. EP, BVA, decision table, dan state transition semuanya teknik black-box.',
      'Kebalikannya, white-box testing dirancang dari struktur kode, misalnya memastikan setiap cabang if dijalankan.',
    ],
    related: ['white-box-testing', 'equivalence-partitioning', 'boundary-value-analysis'],
  },
  {
    slug: 'white-box-testing',
    term: 'White-box Testing',
    aka: ['Pengujian kotak putih', 'Glass-box testing'],
    category: 'teknik',
    short: 'White-box testing merancang test berdasarkan struktur kode: cabang, kondisi, dan jalur eksekusi.',
    body: [
      'White-box umumnya dikerjakan developer lewat unit test. QA yang bisa membaca kode memakai pengetahuan ini untuk menemukan kondisi yang tidak terlihat dari requirement.',
    ],
    related: ['black-box-testing', 'unit-testing', 'test-coverage'],
  },

  // ---- Jenis & level testing ---------------------------------------------
  {
    slug: 'smoke-testing',
    term: 'Smoke Testing',
    aka: ['Build verification test'],
    category: 'jenis',
    short: 'Smoke testing adalah pengecekan cepat fungsi paling penting untuk memastikan build cukup stabil sebelum testing yang lebih dalam dimulai.',
    body: [
      'Kalau login, halaman utama, atau checkout tidak jalan, tidak ada gunanya lanjut ke ratusan test case. Smoke test menghemat waktu dengan menolak build rusak lebih awal.',
      'Smoke suite biasanya 10 sampai 30 test dan dijalankan otomatis di setiap deploy ke staging.',
    ],
    related: ['sanity-testing', 'regression-testing', 'test-suite'],
  },
  {
    slug: 'sanity-testing',
    term: 'Sanity Testing',
    category: 'jenis',
    short: 'Sanity testing adalah pengecekan sempit pada area yang baru diperbaiki atau diubah untuk memastikan perubahannya masuk akal sebelum testing lanjut.',
    body: [
      'Smoke luas tapi dangkal (seluruh aplikasi), sanity sempit tapi lebih dalam (satu area). Sanity sering dijalankan setelah bug fix sebelum regression penuh.',
    ],
    related: ['smoke-testing', 'retest', 'regression-testing'],
  },
  {
    slug: 'regression-testing',
    term: 'Regression Testing',
    aka: ['Uji regresi'],
    category: 'jenis',
    short: 'Regression testing adalah pengujian ulang fitur yang sudah ada untuk memastikan perubahan baru tidak merusak yang sebelumnya berjalan baik.',
    body: [
      'Setiap perubahan kode bisa berdampak ke tempat lain. Regression suite dipilih berdasarkan area yang berubah, area yang terhubung, dan alur paling kritis bagi bisnis.',
      'Regression adalah kandidat utama automation karena dijalankan berulang setiap rilis.',
    ],
    example: 'Tim mengubah cara hitung biaya admin transfer. Regression mencakup transfer, top up, riwayat transaksi, dan struk, karena semuanya memakai perhitungan biaya.',
    related: ['retest', 'test-suite', 'test-automation'],
    articles: ['retest-vs-regression-dan-membaca-release-notes', 'memilih-regression-suite'],
    practice: 'ewallet',
  },
  {
    slug: 'retest',
    term: 'Retest',
    aka: ['Confirmation testing'],
    category: 'jenis',
    short: 'Retest adalah menjalankan ulang test yang sebelumnya gagal untuk memastikan bug-nya sudah benar-benar diperbaiki.',
    body: [
      'Retest fokus pada satu bug, regression fokus pada dampak perbaikannya ke area lain. Setelah retest lulus, bug ditutup. Setelah regression lulus, build siap dipertimbangkan untuk rilis.',
    ],
    related: ['regression-testing', 'bug-life-cycle', 'sanity-testing'],
    articles: ['retest-vs-regression-dan-membaca-release-notes'],
  },
  {
    slug: 'unit-testing',
    term: 'Unit Testing',
    category: 'jenis',
    short: 'Unit testing menguji bagian terkecil kode, seperti satu fungsi, secara terpisah dari bagian lain. Biasanya ditulis developer dan berjalan otomatis.',
    body: [
      'Unit test cepat dan murah, jadi jumlahnya paling banyak di test pyramid. QA tidak selalu menulisnya, tapi perlu tahu apa yang sudah dicakup unit test supaya tidak mengulang di level lain.',
    ],
    related: ['integration-testing', 'test-pyramid', 'white-box-testing'],
    articles: ['entry-exit-criteria-dan-level-pengujian'],
  },
  {
    slug: 'integration-testing',
    term: 'Integration Testing',
    aka: ['Uji integrasi'],
    category: 'jenis',
    short: 'Integration testing menguji apakah beberapa komponen atau layanan bekerja dengan benar saat digabung, misalnya aplikasi dengan payment gateway.',
    body: [
      'Banyak bug muncul di sambungan: format data berbeda, timeout, atau satu layanan gagal sementara layanan lain sudah mencatat transaksi. API testing sering menjadi bagian dari integration testing.',
    ],
    related: ['unit-testing', 'end-to-end-testing', 'api-testing'],
    articles: ['entry-exit-criteria-dan-level-pengujian'],
  },
  {
    slug: 'end-to-end-testing',
    term: 'End-to-End Testing (E2E)',
    aka: ['E2E testing'],
    category: 'jenis',
    short: 'End-to-end testing menguji alur pengguna lengkap dari awal sampai akhir melewati semua komponen yang terlibat, seperti daftar, belanja, bayar, sampai pesanan diterima.',
    body: [
      'E2E paling mirip pengalaman pengguna, tapi paling lambat dan rapuh kalau diotomasi. Karena itu jumlahnya dibatasi pada alur paling kritis.',
    ],
    related: ['integration-testing', 'test-pyramid', 'test-automation'],
  },
  {
    slug: 'uat',
    term: 'UAT (User Acceptance Testing)',
    aka: ['User acceptance testing'],
    category: 'jenis',
    short: 'UAT adalah tahap pengujian oleh pengguna atau perwakilan bisnis untuk memastikan fitur memenuhi kebutuhan nyata sebelum dirilis.',
    body: [
      'QA menguji apakah fitur sesuai spesifikasi, UAT menguji apakah fitur benar-benar menyelesaikan masalah pengguna. QA biasanya menyiapkan skenario, data, dan environment untuk UAT.',
    ],
    related: ['acceptance-criteria', 'go-no-go', 'end-to-end-testing'],
  },
  {
    slug: 'performance-testing',
    term: 'Performance Testing',
    aka: ['Load testing', 'Stress testing'],
    category: 'jenis',
    short: 'Performance testing mengukur kecepatan dan stabilitas aplikasi di bawah beban tertentu. Load test memakai beban yang diharapkan, stress test mendorong melewati batas.',
    body: [
      'Angka yang dibaca QA: response time (terutama p95 dan p99, bukan rata-rata), throughput, dan error rate. Rata-rata yang bagus bisa menyembunyikan 5% pengguna yang menunggu lama.',
    ],
    example: 'Sebelum flash sale, tim menjalankan load test 2.000 checkout per menit dan menemukan p99 naik ke 8 detik saat stok hampir habis.',
    related: ['race-condition', 'go-no-go', 'risk-based-testing'],
    articles: ['membaca-hasil-load-test'],
    practice: 'ecommerce',
  },
  {
    slug: 'accessibility-testing',
    term: 'Accessibility Testing',
    aka: ['Uji aksesibilitas', 'a11y testing'],
    category: 'jenis',
    short: 'Accessibility testing memastikan aplikasi bisa dipakai semua orang, termasuk pengguna screen reader, keyboard saja, atau penglihatan terbatas.',
    body: [
      'Pengecekan dasar yang bisa dilakukan QA: kontras warna, label pada input, urutan fokus keyboard, teks alternatif gambar, dan pesan error yang tidak hanya mengandalkan warna.',
    ],
    related: ['black-box-testing', 'end-to-end-testing'],
    articles: ['aksesibilitas-dasar-untuk-qa'],
    practice: 'ecommerce',
  },

  // ---- Bug & defect ------------------------------------------------------
  {
    slug: 'bug',
    term: 'Bug / Defect',
    aka: ['Defect', 'Cacat'],
    category: 'bug',
    short: 'Bug adalah perbedaan antara perilaku aplikasi dan perilaku yang diharapkan, yang bisa merugikan pengguna atau bisnis.',
    body: [
      'Yang dianggap "diharapkan" bisa berasal dari requirement, desain, standar umum, atau akal sehat pengguna. Kalau requirement tidak menjelaskan, laporkan sebagai pertanyaan, bukan langsung sebagai bug.',
    ],
    related: ['bug-report', 'severity', 'bug-life-cycle'],
    articles: ['anatomi-bug-report-yang-baik'],
  },
  {
    slug: 'bug-report',
    term: 'Bug Report',
    aka: ['Laporan bug', 'Defect report'],
    category: 'bug',
    short: 'Bug report adalah laporan yang menjelaskan sebuah bug dengan cukup jelas sehingga developer bisa mereproduksi dan memperbaikinya tanpa bertanya lagi.',
    body: [
      'Isi minimum: judul yang spesifik, environment, langkah reproduksi, data uji, actual result, expected result, bukti (screenshot, video, log), serta severity dan priority.',
      'Judul yang baik menjawab apa, di mana, dan kapan: "Total tagihan salah saat diskon melebihi subtotal di halaman ringkasan".',
    ],
    related: ['bug', 'severity', 'priority'],
    articles: ['anatomi-bug-report-yang-baik', 'idempotency-side-effect-dan-bug-report-api'],
    practice: 'splitbill',
  },
  {
    slug: 'severity',
    term: 'Severity',
    aka: ['Tingkat keparahan'],
    category: 'bug',
    short: 'Severity adalah seberapa besar dampak sebuah bug terhadap fungsi atau pengguna. Biasanya ditentukan QA.',
    body: [
      'Skala umum: critical (fitur utama tidak bisa dipakai atau data/uang rusak), major, minor, dan trivial. Severity menilai dampak teknis, bukan urgensi bisnis.',
    ],
    example: 'Saldo terpotong dua kali saat transfer: critical. Salah ketik di footer: trivial.',
    related: ['priority', 'bug-report', 'go-no-go'],
    articles: ['severity-vs-priority'],
    practice: 'splitbill',
  },
  {
    slug: 'priority',
    term: 'Priority',
    aka: ['Prioritas bug'],
    category: 'bug',
    short: 'Priority adalah seberapa cepat bug harus diperbaiki menurut kebutuhan bisnis. Biasanya diputuskan PM atau tim bersama.',
    body: [
      'Severity dan priority tidak selalu sejalan. Logo yang salah di halaman kampanye punya severity rendah tapi priority tinggi karena kampanye tayang besok. Crash di fitur yang jarang dipakai bisa severity tinggi tapi priority sedang.',
    ],
    related: ['severity', 'bug-report', 'bug-life-cycle'],
    articles: ['severity-vs-priority'],
  },
  {
    slug: 'bug-life-cycle',
    term: 'Bug Life Cycle',
    aka: ['Defect life cycle', 'Siklus hidup bug'],
    category: 'bug',
    short: 'Bug life cycle adalah urutan status sebuah bug dari dilaporkan sampai ditutup, misalnya New, Assigned, In Progress, Fixed, Retest, Closed, atau Reopened.',
    body: [
      'Status lain yang umum: Rejected (bukan bug), Duplicate, dan Deferred (ditunda ke rilis berikutnya). Alur yang jelas mencegah bug hilang di antara QA dan developer.',
    ],
    related: ['bug-report', 'retest', 'state-transition-testing'],
  },
  {
    slug: 'flaky-test',
    term: 'Flaky Test',
    category: 'automation',
    short: 'Flaky test adalah test otomatis yang kadang lulus dan kadang gagal tanpa ada perubahan kode, biasanya karena timing, data, atau ketergantungan antar test.',
    body: [
      'Flaky test merusak kepercayaan pada pipeline: tim mulai mengabaikan kegagalan. Penyebab umum: menunggu dengan sleep tetap, data uji dipakai bersama, urutan test, dan layanan eksternal yang lambat.',
      'Tangani dengan karantina sementara, perbaiki penyebabnya, dan pakai wait berbasis kondisi.',
    ],
    related: ['test-automation', 'race-condition', 'end-to-end-testing'],
  },

  // ---- API & backend -----------------------------------------------------
  {
    slug: 'api-testing',
    term: 'API Testing',
    aka: ['Pengujian API'],
    category: 'api',
    short: 'API testing menguji layanan backend langsung lewat request dan response, tanpa antarmuka pengguna, untuk memeriksa logika, data, dan penanganan error.',
    body: [
      'Yang dicek bukan hanya status code. Periksa isi body, skema, header, pesan error, efek samping di database, dan perilaku saat request diulang atau dikirim bersamaan.',
      'Alat yang sering dipakai: Postman, Bruno, curl, dan library automation seperti REST Assured atau Playwright request.',
    ],
    related: ['http-status-code', 'idempotency', 'integration-testing'],
    articles: ['dasar-http-untuk-qa', 'menyusun-api-test-case'],
    practice: 'ewallet',
  },
  {
    slug: 'http-status-code',
    term: 'HTTP Status Code',
    aka: ['Status code'],
    category: 'api',
    short: 'HTTP status code adalah angka tiga digit di response yang menunjukkan hasil request: 2xx berhasil, 4xx kesalahan dari sisi klien, 5xx kesalahan di server.',
    body: [
      'Yang sering ditemui QA: 200 OK, 201 Created, 400 Bad Request, 401 Unauthorized (belum login), 403 Forbidden (tidak punya akses), 404 Not Found, 409 Conflict, 422 validasi gagal, 429 terlalu banyak request, dan 500 Internal Server Error.',
      'Bug umum: error validasi dikembalikan sebagai 200 atau 500. Klien jadi salah mengambil keputusan.',
    ],
    related: ['api-testing', 'idempotency'],
    articles: ['dasar-http-untuk-qa'],
    practice: 'ewallet',
  },
  {
    slug: 'idempotency',
    term: 'Idempotency',
    aka: ['Idempoten'],
    category: 'api',
    short: 'Sebuah request idempoten kalau dikirim berkali-kali hasilnya sama dengan dikirim sekali. Penting untuk pembayaran supaya retry tidak memotong uang dua kali.',
    body: [
      'API pembayaran biasanya memakai idempotency key: klien mengirim ID unik per transaksi, server menolak atau mengembalikan hasil lama kalau ID yang sama datang lagi.',
      'Uji dengan mengirim request yang sama dua kali, saat timeout, dan dengan key yang sama tapi isi berbeda.',
    ],
    example: 'Pengguna menekan "Bayar", koneksi putus, aplikasi mengirim ulang. Tanpa idempotency, saldo terpotong dua kali.',
    related: ['race-condition', 'api-testing', 'http-status-code'],
    articles: ['idempotency-side-effect-dan-bug-report-api'],
    practice: 'ewallet',
  },
  {
    slug: 'race-condition',
    term: 'Race Condition',
    category: 'api',
    short: 'Race condition terjadi saat hasil bergantung pada urutan dua proses yang berjalan bersamaan, misalnya dua pembeli mengambil stok terakhir di detik yang sama.',
    body: [
      'Gejalanya: stok minus, kuota voucher terpakai melebihi batas, atau saldo tidak konsisten. Cara menguji: kirim beberapa request bersamaan, klik tombol dua kali dengan cepat, atau buka dua tab.',
    ],
    example: 'Voucher kuota 100 terpakai 104 kali karena pengecekan kuota dan pencatatan pemakaian tidak dikunci bersama.',
    related: ['idempotency', 'performance-testing', 'flaky-test'],
    articles: ['race-condition-dan-double-submit', 'kasus-ramai-kuota-stok-dan-klik-dobel'],
    practice: 'ecommerce',
  },

  // ---- Proses & rilis ----------------------------------------------------
  {
    slug: 'risk-based-testing',
    term: 'Risk-Based Testing',
    aka: ['Testing berbasis risiko'],
    category: 'proses',
    short: 'Risk-based testing adalah pendekatan memprioritaskan testing berdasarkan risiko, yaitu kemungkinan sebuah area gagal dikali dampaknya kalau gagal.',
    body: [
      'Waktu testing selalu terbatas. Dengan memberi skor likelihood × impact pada setiap area, tim tahu mana yang diuji paling dalam, mana yang cukup smoke, dan mana yang sengaja tidak diuji (dengan alasan tertulis).',
    ],
    example: 'Perhitungan biaya transfer: likelihood sedang, impact tinggi (uang), jadi diuji paling dalam. Ganti warna tombol: likelihood rendah, impact rendah.',
    related: ['test-plan', 'go-no-go', 'regression-testing'],
    articles: ['risk-based-testing-likelihood-impact', 'peta-risiko-rilis-kampanye'],
    practice: 'ewallet',
  },
  {
    slug: 'entry-exit-criteria',
    term: 'Entry & Exit Criteria',
    aka: ['Kriteria masuk dan keluar'],
    category: 'proses',
    short: 'Entry criteria adalah syarat sebelum testing dimulai, exit criteria adalah syarat sebelum testing dianggap selesai.',
    body: [
      'Contoh entry: build sudah di staging, data uji siap, smoke test lulus. Contoh exit: semua test prioritas tinggi lulus, tidak ada bug critical terbuka, dan bug major yang tersisa punya keputusan tertulis.',
      'Kriteria ini mencegah dua masalah: testing dimulai di build yang belum siap, dan rilis diputuskan tanpa dasar.',
    ],
    related: ['test-plan', 'go-no-go', 'stlc'],
    articles: ['entry-exit-criteria-dan-level-pengujian'],
    practice: 'ewallet',
  },
  {
    slug: 'go-no-go',
    term: 'Go / No-Go',
    aka: ['Release sign-off', 'Keputusan rilis'],
    category: 'proses',
    short: 'Go / No-Go adalah keputusan apakah sebuah versi boleh dirilis, berdasarkan hasil testing, bug yang tersisa, dan risiko yang diterima tim.',
    body: [
      'QA memberi rekomendasi, bukan keputusan sepihak. Rekomendasi yang baik menyebut apa yang sudah diuji, bug yang tersisa beserta dampaknya, risiko yang belum tercakup, dan syarat (misalnya rilis bertahap atau feature flag).',
    ],
    example: 'Go dengan syarat: satu bug minor di riwayat transaksi diketahui, rilis ke 10% pengguna dulu, dan rollback disiapkan.',
    related: ['entry-exit-criteria', 'severity', 'risk-based-testing'],
    articles: ['release-sign-off-go-no-go', 'severity-vs-priority', 'monitoring-dan-rollback-hari-h'],
    practice: 'splitbill',
  },
  {
    slug: 'shift-left-testing',
    term: 'Shift-Left Testing',
    category: 'proses',
    short: 'Shift-left testing berarti memindahkan aktivitas testing lebih awal di siklus pengembangan, sejak requirement dan desain, bukan menunggu fitur selesai dibuat.',
    body: [
      'Bug yang ditemukan di PRD hampir gratis diperbaiki, bug yang ditemukan di production mahal. Contoh praktik shift-left: QA ikut refinement, review desain, menulis acceptance criteria bersama, dan menyiapkan test sebelum coding selesai.',
    ],
    related: ['quality-assurance', 'prd', 'acceptance-criteria'],
    articles: ['design-review-untuk-qa', 'cara-membaca-prd-sebagai-qa'],
  },

  // ---- Automation --------------------------------------------------------
  {
    slug: 'test-automation',
    term: 'Test Automation',
    aka: ['Automation testing', 'Otomasi testing'],
    category: 'automation',
    short: 'Test automation adalah menjalankan test dengan skrip dan tools, bukan manual, supaya test yang berulang bisa dijalankan cepat dan konsisten.',
    body: [
      'Kandidat terbaik untuk diotomasi: regression yang stabil, smoke test setiap deploy, dan pengecekan API. Yang kurang cocok: fitur yang masih sering berubah dan penilaian visual atau pengalaman.',
      'Tools populer: Playwright, Cypress, Selenium untuk web, Appium untuk mobile, dan k6 untuk performance.',
    ],
    related: ['test-pyramid', 'flaky-test', 'regression-testing'],
  },
  {
    slug: 'test-pyramid',
    term: 'Test Pyramid',
    aka: ['Piramida testing'],
    category: 'automation',
    short: 'Test pyramid adalah model pembagian test otomatis: banyak unit test di dasar, lebih sedikit integration / API test di tengah, dan sedikit E2E test di puncak.',
    body: [
      'Semakin ke atas, test semakin lambat, mahal dirawat, dan rapuh. Kalau suite didominasi E2E (piramida terbalik atau "ice cream cone"), pipeline lambat dan sering flaky.',
    ],
    related: ['unit-testing', 'integration-testing', 'end-to-end-testing'],
  },
];

/** Every term, with its deeper sections merged in by slug. */
export const GLOSSARY_TERMS: GlossaryTerm[] = BASE_TERMS.map((t) => ({ ...t, ...GLOSSARY_DETAILS[t.slug] }));

const BY_SLUG = new Map(GLOSSARY_TERMS.map((t) => [t.slug, t]));

export function findGlossaryTerm(slug: string): GlossaryTerm | null {
  return BY_SLUG.get(slug) ?? null;
}

/** Terms sorted A-Z by display name (index page, sitemap). */
export function glossaryTermsAZ(): GlossaryTerm[] {
  return [...GLOSSARY_TERMS].sort((a, b) => a.term.localeCompare(b.term, 'id'));
}
