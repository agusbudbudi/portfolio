// Deeper content for the most searched Glosarium QA terms (SEO: "apa itu X"
// pages need more than a definition to rank). Merged into GLOSSARY_TERMS by
// slug in glossary.ts; every field is optional and the page hides empty
// sections. Keep free of browser-only imports (also read by the bot HTML).
// Copy rules: Bahasa Indonesia, no em dash, concrete examples from the
// simulator products (SplitBill, DompetKu, TokoKita).

export interface GlossaryStep { title: string; detail: string }

export interface GlossaryCompare {
  /** The other term's slug when it has its own page. */
  slug?: string;
  /** Name of the other term (column header). */
  other: string;
  rows: { aspect: string; self: string; other: string }[];
}

export interface GlossaryFaq { q: string; a: string }

export interface GlossaryDetail {
  /** "Kenapa penting": one point per item. */
  why?: string[];
  /** "Cara melakukannya" (or the stages, for process terms). */
  steps?: GlossaryStep[];
  /** Heading for `steps` when "Cara melakukannya" doesn't fit (e.g. "Tahapan STLC"). */
  stepsTitle?: string;
  mistakes?: string[];
  compare?: GlossaryCompare;
  faqs?: GlossaryFaq[];
}

export const GLOSSARY_DETAILS: Record<string, GlossaryDetail> = {
  'test-case': {
    why: [
      'Siapa pun yang menjalankan test case yang sama akan sampai ke kesimpulan yang sama, jadi hasil testing bisa dipercaya tim.',
      'Test case menjadi bukti coverage: requirement mana yang sudah diuji dan mana yang belum.',
      'Test case yang rapi bisa dipakai ulang di setiap regression dan menjadi dasar saat fitur diotomasi.',
    ],
    steps: [
      { title: 'Baca requirement dan acceptance criteria', detail: 'Tentukan perilaku apa yang harus dibuktikan. Kalau ada aturan yang ambigu, tulis pertanyaan klarifikasi dulu sebelum menulis test case.' },
      { title: 'Pecah menjadi skenario, lalu kasus', detail: 'Dari satu skenario, turunkan kasus positif, negatif, dan batas. Teknik seperti equivalence partitioning dan boundary value analysis membantu memilih kasus tanpa berlebihan.' },
      { title: 'Tulis judul yang spesifik', detail: 'Judul menjawab apa yang diuji, dalam kondisi apa, dan hasilnya. Contoh: "Transfer ditolak saat nominal melebihi saldo".' },
      { title: 'Isi precondition dan data uji yang konkret', detail: 'Tulis angka dan akun yang dipakai, misalnya saldo Rp50.000 dan nominal Rp60.000, bukan "saldo cukup".' },
      { title: 'Buat langkah yang singkat', detail: 'Satu aksi per langkah. Hindari detail klik demi klik yang membuat test case sulit dirawat saat UI berubah.' },
      { title: 'Tulis expected result yang bisa diverifikasi', detail: 'Sebutkan angka, pesan, atau status yang harus muncul. "Sistem berjalan normal" tidak bisa dinilai lulus atau gagal.' },
      { title: 'Beri prioritas dan tautkan ke requirement', detail: 'Prioritas membantu memilih test saat waktu sempit, dan tautan ke requirement menjaga traceability.' },
    ],
    mistakes: [
      'Expected result kabur, seperti "berhasil" atau "sesuai", tanpa angka atau pesan yang dicek.',
      'Satu test case menguji banyak hal sekaligus, sehingga saat gagal tidak jelas bagian mana yang rusak.',
      'Data uji tidak ditulis, sehingga orang lain tidak bisa mengulang hasilnya.',
      'Hanya menguji happy path dan melewatkan input salah, batas, dan kondisi error.',
    ],
    compare: {
      slug: 'test-scenario',
      other: 'Test Scenario',
      rows: [
        { aspect: 'Tingkat detail', self: 'Langkah, data uji, dan expected result yang konkret', other: 'Satu kalimat tentang apa yang diuji' },
        { aspect: 'Jumlah', self: 'Banyak test case untuk satu skenario', other: 'Satu skenario mencakup beberapa test case' },
        { aspect: 'Dipakai untuk', self: 'Eksekusi, regression, dan automation', other: 'Merencanakan coverage di awal' },
        { aspect: 'Contoh', self: 'Saldo Rp50.000, transfer Rp60.000, muncul pesan "Saldo tidak cukup"', other: 'Uji validasi nominal transfer' },
      ],
    },
    faqs: [
      { q: 'Apa saja komponen test case?', a: 'Komponen umum test case adalah ID, judul, precondition, langkah, data uji, expected result, dan prioritas. Saat dijalankan, ditambah actual result dan status lulus atau gagal.' },
      { q: 'Berapa banyak test case untuk satu fitur?', a: 'Tidak ada angka pasti. Jumlahnya ditentukan oleh banyaknya aturan dan besarnya risiko fitur. Teknik test design seperti boundary value analysis dan decision table membantu menjaga jumlahnya cukup tanpa berlebihan.' },
      { q: 'Apakah test case harus ditulis di tools khusus?', a: 'Tidak harus. Spreadsheet masih banyak dipakai. Tools seperti TestRail, Qase, atau Xray membantu saat jumlah test case sudah ratusan dan perlu laporan eksekusi per rilis.' },
    ],
  },

  'regression-testing': {
    why: [
      'Perubahan kecil di satu tempat bisa merusak fitur lain yang memakai kode atau data yang sama.',
      'Bug pada fitur yang dulu berjalan baik paling cepat menurunkan kepercayaan pengguna.',
      'Tim yang rilis sering butuh cara cepat untuk yakin bahwa rilis baru tidak mundur kualitasnya.',
    ],
    steps: [
      { title: 'Pahami apa yang berubah', detail: 'Baca release notes, tiket, atau diskusikan dengan developer: modul, API, dan data apa yang disentuh.' },
      { title: 'Petakan area terdampak', detail: 'Masukkan area yang berubah langsung, area yang berbagi komponen atau data dengannya, dan integrasi ke sistem lain.' },
      { title: 'Tambahkan alur kritis bisnis', detail: 'Login, pembayaran, dan alur utama produk selalu ikut, karena dampaknya paling besar kalau rusak.' },
      { title: 'Pilih test case berdasarkan risiko', detail: 'Ambil dari regression suite yang relevan, bukan menjalankan semuanya. Catat area yang sengaja dilewati.' },
      { title: 'Jalankan, otomatis dulu', detail: 'Bagian yang sudah diotomasi dijalankan lebih dulu, sisanya manual. Bug yang ditemukan dilaporkan dengan konteks perubahan.' },
      { title: 'Laporkan hasil dan sisa risiko', detail: 'Ringkas apa yang lulus, apa yang gagal, dan apa yang tidak diuji sebagai bahan keputusan rilis.' },
    ],
    mistakes: [
      'Menjalankan seluruh suite setiap rilis tanpa prioritas, sampai waktu habis sebelum area berisiko tersentuh.',
      'Hanya menguji fitur yang diubah. Itu retest, bukan regression.',
      'Regression suite tidak pernah dirawat, sehingga berisi test usang untuk fitur yang sudah berubah.',
      'Tidak mencatat area yang sengaja tidak diuji, sehingga risiko rilis tidak terlihat.',
    ],
    compare: {
      slug: 'retest',
      other: 'Retest',
      rows: [
        { aspect: 'Tujuan', self: 'Memastikan fitur lama tidak rusak oleh perubahan', other: 'Memastikan bug yang diperbaiki benar-benar beres' },
        { aspect: 'Cakupan', self: 'Area luas di sekitar perubahan', other: 'Test case yang sebelumnya gagal' },
        { aspect: 'Kapan', self: 'Setiap ada perubahan atau rilis', other: 'Setelah developer memperbaiki bug' },
        { aspect: 'Automation', self: 'Kandidat utama karena dijalankan berulang', other: 'Jarang, biasanya manual' },
      ],
    },
    faqs: [
      { q: 'Apa beda regression testing dan retest?', a: 'Retest memastikan bug yang diperbaiki sudah beres. Regression testing memastikan perbaikan atau fitur baru itu tidak merusak bagian lain yang sebelumnya berjalan baik.' },
      { q: 'Apakah regression testing harus otomatis?', a: 'Tidak wajib, tapi karena dijalankan berulang setiap rilis, regression adalah bagian yang paling hemat untuk diotomasi. Mulai dari alur paling kritis, lalu tambah bertahap.' },
      { q: 'Bagaimana kalau waktu regression tidak cukup?', a: 'Pilih test case berdasarkan risiko: area yang berubah, area yang terhubung, dan alur bisnis utama. Sampaikan area yang tidak sempat diuji sebagai risiko di laporan rilis.' },
    ],
  },

  'smoke-testing': {
    why: [
      'Build yang rusak ditolak dalam hitungan menit, bukan setelah tim menghabiskan waktu berjam-jam menguji hal lain.',
      'Smoke test memberi sinyal cepat bagi developer bahwa deploy mereka aman untuk diuji lebih lanjut.',
      'Di pipeline CI/CD, smoke test menjadi gerbang pertama sebelum regression dan testing fitur.',
    ],
    steps: [
      { title: 'Daftar alur paling kritis', detail: 'Pilih 10 sampai 30 alur yang membuat produk tidak bisa dipakai kalau gagal, misalnya login, halaman utama, pencarian, checkout, dan pembayaran.' },
      { title: 'Satu test per alur, happy path saja', detail: 'Smoke test tidak menguji edge case. Cukup buktikan alur utama bisa berjalan dari awal sampai akhir.' },
      { title: 'Jalankan setiap build baru', detail: 'Idealnya otomatis setiap deploy ke staging, sehingga hasilnya keluar sebelum orang mulai testing.' },
      { title: 'Gagal berarti berhenti', detail: 'Kalau smoke test gagal, build dikembalikan ke developer. Tidak ada gunanya lanjut ke test case lain.' },
      { title: 'Lolos berarti lanjut', detail: 'Setelah smoke lulus, baru lanjut ke testing fitur baru dan regression.' },
    ],
    mistakes: [
      'Smoke suite terus bertambah sampai menjadi regression kecil yang butuh waktu lama.',
      'Memasukkan edge case dan validasi detail ke smoke test.',
      'Tetap melanjutkan testing walaupun smoke test gagal.',
      'Tidak memperbarui smoke suite saat alur kritis produk berubah.',
    ],
    compare: {
      slug: 'sanity-testing',
      other: 'Sanity Testing',
      rows: [
        { aspect: 'Tujuan', self: 'Memastikan build stabil secara umum', other: 'Memastikan perubahan atau perbaikan tertentu masuk akal' },
        { aspect: 'Cakupan', self: 'Lebar tapi dangkal', other: 'Sempit tapi lebih dalam di area yang berubah' },
        { aspect: 'Kapan', self: 'Setiap build baru', other: 'Setelah perbaikan bug atau perubahan kecil' },
        { aspect: 'Pelaksanaan', self: 'Sering otomatis', other: 'Sering manual dan tidak terdokumentasi formal' },
      ],
    },
    faqs: [
      { q: 'Berapa jumlah test yang ideal untuk smoke testing?', a: 'Umumnya 10 sampai 30 test yang selesai dalam hitungan menit. Kalau smoke test butuh lebih dari itu, kemungkinan isinya sudah bercampur dengan regression.' },
      { q: 'Apakah smoke testing sama dengan build verification test?', a: 'Ya. Build verification test (BVT) adalah nama lain smoke testing, karena tujuannya memverifikasi bahwa build layak diuji.' },
      { q: 'Siapa yang menjalankan smoke testing?', a: 'QA, atau pipeline otomatis setiap kali build baru di-deploy ke environment testing.' },
    ],
  },

  uat: {
    why: [
      'Fitur bisa lulus semua test case tapi tetap tidak menyelesaikan masalah pengguna. UAT menangkap celah ini.',
      'UAT memberi bisnis atau klien keputusan resmi bahwa fitur layak dirilis.',
      'Salah paham requirement lebih murah ditemukan saat UAT daripada setelah fitur dipakai banyak orang.',
    ],
    steps: [
      { title: 'Sepakati kriteria penerimaan', detail: 'Bersama bisnis atau klien, tentukan apa yang membuat fitur dianggap diterima. Biasanya berangkat dari acceptance criteria.' },
      { title: 'Siapkan skenario berbasis alur kerja', detail: 'Skenario UAT ditulis dari sudut pandang pekerjaan pengguna, bukan langkah teknis. Contoh: "Admin keuangan merekap transaksi hari ini".' },
      { title: 'Siapkan environment dan data realistis', detail: 'Environment mirip produksi dengan data yang menyerupai kondisi nyata, supaya pengguna bisa menilai dengan benar.' },
      { title: 'Dampingi pelaksanaan', detail: 'Pengguna menjalankan skenario, QA mendampingi, menjawab pertanyaan, dan mencatat setiap temuan.' },
      { title: 'Pilah temuan', detail: 'Bedakan bug, permintaan perubahan, dan salah paham. Tidak semua temuan UAT harus diperbaiki sebelum rilis.' },
      { title: 'Minta sign-off tertulis', detail: 'Persetujuan tertulis menjadi dasar keputusan Go / No-Go dan catatan kalau ada pertanyaan di kemudian hari.' },
    ],
    mistakes: [
      'Memakai UAT sebagai pengganti testing oleh QA, sehingga pengguna menemukan bug dasar.',
      'Data uji tidak realistis, sehingga pengguna tidak bisa menilai alur kerja mereka yang sebenarnya.',
      'Semua temuan dicatat sebagai bug, padahal sebagian adalah permintaan fitur baru.',
      'Tidak ada sign-off yang jelas, sehingga keputusan rilis menggantung.',
    ],
    compare: {
      other: 'System testing oleh QA',
      rows: [
        { aspect: 'Pelaksana', self: 'Pengguna atau perwakilan bisnis', other: 'QA' },
        { aspect: 'Pertanyaan utama', self: 'Apakah fitur menyelesaikan kebutuhan?', other: 'Apakah fitur sesuai spesifikasi?' },
        { aspect: 'Dasar pengujian', self: 'Alur kerja nyata dan kriteria penerimaan', other: 'Requirement dan test case' },
        { aspect: 'Waktu', self: 'Tahap akhir sebelum rilis', other: 'Sebelum UAT' },
      ],
    },
    faqs: [
      { q: 'Siapa yang melakukan UAT?', a: 'Pengguna akhir, klien, atau perwakilan bisnis seperti product owner. QA biasanya menyiapkan skenario, data, dan environment, lalu mendampingi.' },
      { q: 'Apa beda UAT dengan alpha dan beta testing?', a: 'Alpha testing dilakukan internal sebelum rilis, beta testing melibatkan sebagian pengguna nyata di produksi. UAT lebih ke penerimaan formal oleh bisnis atau klien sebelum fitur dirilis.' },
      { q: 'Apa peran QA saat UAT?', a: 'Menyiapkan skenario dan data, memastikan environment siap, mendampingi pengguna, mencatat temuan, dan membantu memilah mana bug dan mana permintaan perubahan.' },
    ],
  },

  severity: {
    why: [
      'Severity membantu tim memperbaiki bug yang dampaknya paling besar lebih dulu.',
      'Jumlah bug critical dan major yang masih terbuka menjadi bahan utama keputusan Go / No-Go.',
      'Skala yang disepakati membuat QA, developer, dan PM memakai bahasa yang sama.',
    ],
    stepsTitle: 'Cara menentukan severity',
    steps: [
      { title: 'Fungsi utama tidak bisa dipakai, atau data dan uang rusak?', detail: 'Masuk critical. Contoh: pembayaran gagal untuk semua pengguna, atau saldo terpotong dua kali.' },
      { title: 'Fungsi penting terganggu, tapi ada jalan lain?', detail: 'Masuk major. Contoh: filter riwayat transaksi tidak berfungsi, tapi transaksi tetap bisa dicari manual.' },
      { title: 'Masalah kecil di fungsi yang tidak kritis?', detail: 'Masuk minor. Contoh: urutan sort daftar kontak salah.' },
      { title: 'Hanya tampilan atau teks?', detail: 'Masuk trivial. Contoh: salah ketik di footer atau ikon sedikit tidak sejajar.' },
      { title: 'Pertimbangkan jangkauan dan workaround', detail: 'Bug yang mengenai semua pengguna lebih parah daripada yang hanya muncul di satu perangkat lama. Tulis alasanmu singkat di bug report.' },
    ],
    mistakes: [
      'Menyamakan severity dengan priority.',
      'Menandai hampir semua bug sebagai critical, sehingga label itu kehilangan arti.',
      'Menilai dari seberapa mengganggu bagi QA, bukan dampaknya ke pengguna dan bisnis.',
      'Tim tidak punya definisi bersama, sehingga bug yang mirip diberi severity berbeda.',
    ],
    compare: {
      slug: 'priority',
      other: 'Priority',
      rows: [
        { aspect: 'Pertanyaan', self: 'Seberapa parah dampaknya?', other: 'Seberapa cepat harus diperbaiki?' },
        { aspect: 'Biasanya ditentukan', self: 'QA', other: 'PM atau product owner bersama tim' },
        { aspect: 'Dasar penilaian', self: 'Dampak ke fungsi, data, dan pengguna', other: 'Urgensi bisnis dan jadwal rilis' },
        { aspect: 'Contoh beda', self: 'Logo salah di halaman utama: severity rendah', other: 'Logo yang sama: priority tinggi karena terlihat semua orang' },
      ],
    },
    faqs: [
      { q: 'Apa saja level severity bug?', a: 'Skala yang umum dipakai: critical (kadang disebut blocker), major, minor, dan trivial. Nama levelnya bisa berbeda di tiap tim, yang penting definisinya disepakati.' },
      { q: 'Bisakah bug severity rendah tapi priority tinggi?', a: 'Bisa. Contohnya salah ketik nama brand di halaman utama: dampak teknisnya kecil, tapi harus segera diperbaiki karena terlihat semua pengunjung.' },
      { q: 'Siapa yang menentukan severity?', a: 'Biasanya QA saat menulis bug report, karena QA yang paling paham dampaknya. Priority biasanya diputuskan PM atau product owner.' },
    ],
  },

  'bug-report': {
    why: [
      'Bug yang tidak bisa direproduksi developer jarang diperbaiki.',
      'Laporan yang lengkap menghemat waktu tanya jawab bolak-balik antara QA dan developer.',
      'Kumpulan bug report menjadi data kualitas dan bahan keputusan rilis.',
    ],
    steps: [
      { title: 'Reproduksi ulang', detail: 'Ulangi bug beberapa kali dan catat kondisi yang membuatnya muncul. Kalau tidak selalu muncul, catat frekuensinya.' },
      { title: 'Tulis judul yang spesifik', detail: 'Judul menjawab apa, di mana, dan kapan. Contoh: "Total tagihan salah saat diskon melebihi subtotal di halaman ringkasan".' },
      { title: 'Catat environment', detail: 'Versi aplikasi, perangkat, OS atau browser, akun yang dipakai, dan environment (staging atau produksi).' },
      { title: 'Tulis langkah reproduksi bernomor', detail: 'Langkah minimal yang cukup untuk memunculkan bug, lengkap dengan data uji.' },
      { title: 'Bandingkan actual dan expected', detail: 'Actual result adalah yang terjadi, expected result adalah yang seharusnya terjadi menurut requirement.' },
      { title: 'Lampirkan bukti', detail: 'Screenshot, video singkat, log, atau request dan response API.' },
      { title: 'Usulkan severity dan priority', detail: 'Sertakan alasan singkat supaya tim bisa menilai urutan perbaikan.' },
    ],
    mistakes: [
      'Judul terlalu umum, seperti "Error" atau "Tidak bisa bayar".',
      'Langkah reproduksi melompat atau berasumsi developer tahu konteksnya.',
      'Menggabungkan beberapa bug dalam satu laporan.',
      'Tidak menulis expected result, atau menulis opini dan menyalahkan orang.',
    ],
    faqs: [
      { q: 'Apa saja isi bug report yang baik?', a: 'Judul yang spesifik, environment, langkah reproduksi, data uji, actual result, expected result, bukti seperti screenshot atau log, serta severity dan priority.' },
      { q: 'Bagaimana melaporkan bug yang tidak selalu muncul?', a: 'Tulis frekuensinya (misalnya 3 dari 10 percobaan), kondisi saat bug muncul, dan lampirkan log atau rekaman. Informasi ini membantu developer menemukan pola.' },
      { q: 'Apa yang dilakukan kalau developer bilang itu bukan bug?', a: 'Rujuk ke requirement atau acceptance criteria. Kalau requirement-nya memang tidak jelas, bawa ke PM untuk diputuskan, lalu perbarui dokumentasinya.' },
    ],
  },

  'api-testing': {
    why: [
      'Bug di backend berdampak ke semua aplikasi sekaligus: web, Android, dan iOS.',
      'API test lebih cepat dan lebih stabil daripada test lewat UI, sehingga cocok untuk regression.',
      'Aturan bisnis dan keamanan bisa di-bypass tanpa UI. API testing memastikan backend tetap menolaknya.',
    ],
    steps: [
      { title: 'Baca kontrak API', detail: 'Dari dokumentasi atau Swagger: endpoint, method, field wajib, tipe data, aturan bisnis, dan format error.' },
      { title: 'Uji happy path', detail: 'Kirim request yang valid, lalu cek status code, isi body, skema, dan header.' },
      { title: 'Uji validasi', detail: 'Field wajib kosong, tipe data salah, nilai di batas, dan teks yang terlalu panjang. Pastikan pesan error jelas.' },
      { title: 'Uji autentikasi dan otorisasi', detail: 'Request tanpa token harus 401, request dengan token pengguna lain ke data yang bukan miliknya harus 403 atau 404.' },
      { title: 'Cek efek samping', detail: 'Pastikan data benar-benar tersimpan, berubah, atau terhapus, misalnya saldo berkurang sesuai transfer.' },
      { title: 'Uji request berulang dan bersamaan', detail: 'Kirim request yang sama dua kali atau bersamaan untuk menguji idempotency dan race condition.' },
      { title: 'Simpan untuk regression', detail: 'Simpan sebagai collection atau automation supaya bisa dijalankan ulang setiap rilis.' },
    ],
    mistakes: [
      'Hanya mengecek status code 200 tanpa memeriksa isi response.',
      'Tidak menguji pesan error dan response untuk input salah.',
      'Lupa menguji akses ke data milik pengguna lain.',
      'Tidak memeriksa efek samping di data atau endpoint lain.',
    ],
    compare: {
      other: 'UI testing',
      rows: [
        { aspect: 'Lapisan', self: 'Request dan response ke backend', other: 'Layar aplikasi seperti yang dilihat pengguna' },
        { aspect: 'Kecepatan', self: 'Cepat dan stabil', other: 'Lebih lambat dan lebih mudah rusak saat UI berubah' },
        { aspect: 'Menangkap', self: 'Logika bisnis, data, dan keamanan', other: 'Tampilan, alur, dan pengalaman pengguna' },
        { aspect: 'Tools', self: 'Postman, Bruno, REST Assured, Playwright request', other: 'Playwright, Selenium, Cypress' },
      ],
    },
    faqs: [
      { q: 'Tools apa yang cocok untuk belajar API testing?', a: 'Postman adalah pilihan paling umum untuk mulai. Bruno dan Insomnia juga bisa dipakai. Setelah paham dasarnya, lanjut ke automation dengan REST Assured atau Playwright.' },
      { q: 'Apakah API testing butuh coding?', a: 'Untuk mulai tidak. Postman bisa dipakai tanpa coding. Untuk automation, dasar JavaScript, Python, atau Java akan sangat membantu.' },
      { q: 'Apa yang dicek selain status code?', a: 'Isi body dan skemanya, header, pesan error, efek samping di data, akses dengan token yang salah, serta perilaku saat request diulang atau dikirim bersamaan.' },
    ],
  },

  'boundary-value-analysis': {
    why: [
      'Kesalahan memilih < atau <= sangat umum, dan hanya terlihat saat nilai tepat di batas diuji.',
      'BVA menghemat test case: cukup beberapa nilai di tepi, tidak perlu menguji semua angka.',
      'BVA adalah salah satu teknik yang paling sering ditanyakan saat interview QA.',
    ],
    steps: [
      { title: 'Temukan aturan yang punya batas', detail: 'Nominal minimum dan maksimum, panjang karakter, tanggal, umur, atau jumlah item.' },
      { title: 'Tentukan kelompok nilai', detail: 'Pakai equivalence partitioning untuk membagi nilai valid dan tidak valid.' },
      { title: 'Ambil nilai di setiap tepi', detail: 'Untuk setiap batas: nilai tepat di batas, satu langkah di bawah, dan satu langkah di atas.' },
      { title: 'Tentukan satuan satu langkah', detail: 'Sesuaikan dengan sistem: Rp1 untuk nominal, 1 karakter untuk teks, 1 hari untuk tanggal.' },
      { title: 'Tulis expected result tiap nilai', detail: 'Nilai mana yang diterima dan mana yang ditolak, lengkap dengan pesan error yang diharapkan.' },
      { title: 'Tambahkan nilai khusus', detail: 'Kosong, nol, dan negatif kalau relevan dengan field tersebut.' },
    ],
    mistakes: [
      'Hanya menguji nilai di tengah rentang, misalnya Rp500.000, yang hampir pasti lulus.',
      'Salah menentukan satu langkah, misalnya memakai Rp1.000 padahal sistem menerima satuan Rp1.',
      'Lupa menguji batas atas.',
      'Tidak mengecek aturan yang saling terkait, seperti saldo dan limit harian sekaligus.',
    ],
    compare: {
      slug: 'equivalence-partitioning',
      other: 'Equivalence Partitioning',
      rows: [
        { aspect: 'Fokus', self: 'Tepi setiap kelompok nilai', other: 'Kelompok nilai yang diperlakukan sama oleh sistem' },
        { aspect: 'Nilai yang diuji', self: 'Min - 1, min, maks, maks + 1', other: 'Satu perwakilan per kelompok' },
        { aspect: 'Menangkap', self: 'Salah operator perbandingan di batas', other: 'Aturan kelompok yang salah' },
        { aspect: 'Dipakai', self: 'Hampir selalu bersama EP', other: 'Langkah pertama sebelum BVA' },
      ],
    },
    faqs: [
      { q: 'Apa beda BVA 2 nilai dan 3 nilai?', a: 'BVA 2 nilai menguji nilai batas dan tetangga di luar batas. BVA 3 nilai menambah tetangga di dalam batas, misalnya untuk minimum 8: 7, 8, dan 9.' },
      { q: 'Contoh BVA untuk password 8 sampai 20 karakter?', a: 'Uji 7 karakter (ditolak), 8 karakter (diterima), 20 karakter (diterima), dan 21 karakter (ditolak). Dengan BVA 3 nilai, tambahkan 9 dan 19 karakter.' },
      { q: 'Apakah BVA termasuk black box testing?', a: 'Ya. BVA disusun dari spesifikasi tanpa melihat kode, sehingga termasuk teknik black box.' },
    ],
  },

  stlc: {
    why: [
      'STLC memastikan testing direncanakan sejak awal, bukan dikerjakan terburu-buru di akhir.',
      'Setiap tahap punya hasil yang jelas, sehingga progres testing mudah dilihat tim.',
      'Pertanyaan tentang STLC sering muncul di interview QA, terutama untuk posisi junior.',
    ],
    stepsTitle: 'Tahapan STLC',
    steps: [
      { title: 'Analisis requirement', detail: 'Baca PRD dan user story, tentukan apa yang bisa dites, dan tulis pertanyaan klarifikasi untuk bagian yang ambigu.' },
      { title: 'Test planning', detail: 'Tentukan scope, risiko, pendekatan, jadwal, dan pembagian tugas. Hasilnya test plan.' },
      { title: 'Test design', detail: 'Susun test scenario, test case, dan data uji berdasarkan requirement dan risiko.' },
      { title: 'Persiapan environment', detail: 'Siapkan staging, akun uji, data, dan tools yang dibutuhkan.' },
      { title: 'Eksekusi test', detail: 'Jalankan test case, catat hasil, laporkan bug, lalu lakukan retest dan regression setelah perbaikan.' },
      { title: 'Test closure', detail: 'Ringkas hasil testing, bug yang masih terbuka, dan rekomendasi Go / No-Go, serta catat pelajaran untuk rilis berikutnya.' },
    ],
    mistakes: [
      'QA baru dilibatkan saat eksekusi, sehingga masalah requirement terlambat ditemukan.',
      'Dokumen dibuat lengkap tapi tidak pernah dipakai.',
      'Melewatkan test closure, sehingga keputusan rilis diambil tanpa data.',
    ],
    compare: {
      other: 'SDLC',
      rows: [
        { aspect: 'Cakupan', self: 'Aktivitas testing', other: 'Seluruh proses pengembangan software' },
        { aspect: 'Tahapan', self: 'Analisis, planning, design, environment, eksekusi, closure', other: 'Requirement, desain, coding, testing, deploy, maintenance' },
        { aspect: 'Pelaku utama', self: 'QA', other: 'Seluruh tim produk dan engineering' },
        { aspect: 'Hubungan', self: 'Berjalan paralel di dalam SDLC', other: 'Menjadi kerangka besar tempat STLC berjalan' },
      ],
    },
    faqs: [
      { q: 'Ada berapa tahap STLC?', a: 'Umumnya enam: analisis requirement, test planning, test design, persiapan environment, eksekusi test, dan test closure.' },
      { q: 'Bagaimana STLC di tim agile?', a: 'Tahapannya tetap ada, tapi berulang dalam skala kecil setiap sprint. Dokumennya lebih ringkas, yang penting setiap tahap punya hasil yang jelas.' },
      { q: 'Apa beda STLC dan SDLC?', a: 'SDLC adalah siklus pengembangan software secara keseluruhan. STLC adalah siklus khusus aktivitas testing yang berjalan di dalam SDLC.' },
    ],
  },

  'test-plan': {
    why: [
      'Saat waktu terbatas, test plan membuat tim sepakat lebih awal tentang apa yang paling penting diuji.',
      'Risiko utama terlihat sejak awal, bukan baru ketahuan menjelang rilis.',
      'Exit criteria di test plan menjadi dasar objektif kapan testing dianggap selesai.',
    ],
    steps: [
      { title: 'Tulis scope', detail: 'Fitur dan area yang diuji, serta yang sengaja tidak diuji beserta alasannya.' },
      { title: 'Petakan risiko utama', detail: 'Nilai setiap area dengan likelihood dan impact, lalu urutkan prioritas pengujian.' },
      { title: 'Tentukan pendekatan', detail: 'Level dan jenis testing yang dipakai, serta bagian mana yang manual dan mana yang otomatis.' },
      { title: 'Siapkan environment dan data', detail: 'Environment, akun uji, data, dan dependensi ke tim atau layanan lain.' },
      { title: 'Atur jadwal dan pembagian tugas', detail: 'Kapan testing dimulai, siapa mengerjakan apa, dan kapan laporan diberikan.' },
      { title: 'Tetapkan entry dan exit criteria', detail: 'Syarat untuk mulai testing dan syarat testing dianggap selesai, misalnya tidak ada bug critical yang terbuka.' },
      { title: 'Review bersama tim', detail: 'Diskusikan dengan PM dan developer supaya scope dan risikonya disepakati.' },
    ],
    mistakes: [
      'Menyalin template tebal yang tidak pernah dibaca siapa pun.',
      'Tidak menulis apa yang tidak diuji, sehingga ekspektasi tim berbeda.',
      'Tidak ada exit criteria, sehingga testing selesai karena waktu habis.',
      'Membuat test plan setelah testing berjalan hanya untuk formalitas.',
    ],
    compare: {
      other: 'Test Strategy',
      rows: [
        { aspect: 'Cakupan', self: 'Satu fitur, rilis, atau proyek', other: 'Produk atau organisasi secara keseluruhan' },
        { aspect: 'Isi', self: 'Scope, risiko, jadwal, dan exit criteria rilis ini', other: 'Pendekatan umum, standar, dan tools' },
        { aspect: 'Frekuensi', self: 'Dibuat setiap rilis atau proyek', other: 'Jarang berubah' },
      ],
    },
    faqs: [
      { q: 'Apa saja isi test plan?', a: 'Minimal scope dan out of scope, risiko utama, pendekatan testing, environment dan data uji, jadwal, pembagian tugas, serta entry dan exit criteria.' },
      { q: 'Apakah test plan harus mengikuti template IEEE 829?', a: 'Tidak harus. Banyak tim memakai test plan satu halaman. Yang penting isinya dibaca dan disepakati tim.' },
      { q: 'Siapa yang membuat test plan?', a: 'Biasanya QA atau QA lead, lalu direview bersama PM dan developer supaya scope dan risikonya disepakati.' },
    ],
  },
};
