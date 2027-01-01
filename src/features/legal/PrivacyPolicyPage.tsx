import React from 'react';
import { Link } from 'react-router-dom';
import LegalDocument, { type LegalChange, type LegalSection } from './components/LegalDocument';
import { LEGAL_CONTACT_EMAIL, LEGAL_DOMICILE } from './legalContact';

// Public privacy policy (/kebijakan-privasi), written against UU No. 27 Tahun
// 2022 tentang Pelindungan Data Pribadi (UU PDP). Every statement here
// describes what the app actually does. Update it (and UPDATED_AT) when data
// handling changes: new third party, new data collected, different retention,
// new public surface.

const UPDATED_AT = '31 Desember 2026';
const CONTACT_EMAIL = LEGAL_CONTACT_EMAIL;

const SUMMARY: string[] = [
  'Kami mengumpulkan data yang kamu berikan saat memakai Mentor.QA, data dari akun Google saat kamu masuk, dan data pemakaian situs.',
  'Data dipakai untuk menjalankan layanan, menjaga keamanan, mengirim info dan pengingat belajar, serta memperbaiki produk. Kami tidak menjual data pribadi kamu.',
  'Yang tampil publik hanya yang kamu pilih untuk dipublikasikan: portfolio, link hasil QA Simulator yang kamu bagikan, testimoni yang kamu izinkan tampil, dan sertifikat yang bisa diverifikasi.',
  'Kamu bisa mengakses, memperbaiki, menghapus, dan menarik persetujuan kapan saja. Kirim permintaan ke email di bagian Kontak.',
];

// Newest first. Add an entry (and bump UPDATED_AT) on every change.
const CHANGELOG: LegalChange[] = [
  {
    date: '31 Desember 2026',
    changes: [
      'Ditambahkan data pesanan untuk semua pembelian (produk, nominal, status, bukti transfer) dan data pre-order produk digital, termasuk perkiraan jadwal interview yang boleh kamu isi.',
      'Ditambahkan Mayar sebagai penyedia pembayaran online Review Portfolio, beserta data yang dikirim ke Mayar dan yang kami terima kembali.',
      'Ditambahkan catatan akses kit (waktu buka, file diunduh, hash IP dan perangkat) dan tanda nama serta email di halaman kit dan file PDF.',
    ],
  },
  {
    date: '28 Desember 2026',
    changes: ['Ditambahkan data dari halaman Testimoni (/testimoni), yang bisa diisi dengan atau tanpa akun.'],
  },
  {
    date: '26 Desember 2026',
    changes: [
      'Kebijakan ditulis ulang agar sesuai dengan seluruh fitur Mentor.QA dan UU Nomor 27 Tahun 2022 tentang Pelindungan Data Pribadi.',
      'Ditambahkan rincian data per fitur, tujuan dan dasar pemrosesan, pihak ketiga, transfer data ke luar negeri, masa simpan, serta cara memakai hak kamu.',
      'Alamat IP tidak lagi disimpan oleh layanan analitik.',
    ],
  },
  { date: '9 Desember 2026', changes: ['Versi pertama Kebijakan Privasi.'] },
];

const SECTIONS: LegalSection[] = [
  {
    id: 'pengendali',
    title: 'Siapa kami',
    intro:
      `Mentor.QA (mentorqa.com), berdomisili di ${LEGAL_DOMICILE}, adalah platform belajar Quality Assurance: QA Course, QA Simulator, QA Library, mentoring 1:1, Review Portfolio, sertifikat, dan pembuat portfolio. Untuk data pribadi yang diproses lewat platform ini, Mentor.QA bertindak sebagai Pengendali Data Pribadi sebagaimana dimaksud dalam Undang-Undang Nomor 27 Tahun 2022 tentang Pelindungan Data Pribadi (UU PDP). Kebijakan ini berlaku untuk semua halaman dan fitur di mentorqa.com.`,
  },
  {
    id: 'data',
    title: 'Data yang kami kumpulkan',
    intro: 'Kami hanya mengumpulkan data yang dibutuhkan fitur yang kamu pakai. Sebagian besar kamu isi sendiri; sebagian tercatat otomatis saat kamu memakai situs.',
    groups: [
      {
        title: 'Akun dan profil',
        items: [
          'Dari Google saat kamu masuk: nama, alamat email, foto profil, dan ID akun Google. Kami tidak pernah menerima atau menyimpan password Google kamu.',
          'Nama tampilan yang kamu ubah sendiri, beserta nama asli dari Google sebagai cadangan.',
          'CV yang kamu unggah di halaman Profil atau editor portfolio.',
          'Peran akun (peserta, mentor, admin) dan tanggal pendaftaran.',
        ],
      },
      {
        title: 'Onboarding',
        items: ['Jawaban kuesioner awal, skor, dan rekomendasi program yang dihasilkan dari jawaban itu.'],
      },
      {
        title: 'Belajar',
        items: [
          'Progres QA Course: materi yang kamu tandai selesai.',
          'Progres dan hasil kerja di QA Simulator, termasuk test case, laporan bug, dan jawaban lain yang kamu tulis.',
          'Jawaban feedback di checkpoint course, lama waktu pengisian, dan pilihan izin testimoni.',
          'Sertifikat: nama penerima, program, tanggal terbit, kode verifikasi, dan riwayat perubahan nama (maksimal 3 kali).',
        ],
      },
      {
        title: 'Testimoni',
        items: [
          'Yang kamu kirim di halaman /testimoni: rating, isi testimoni, pekerjaan atau posisi (jika diisi), pilihan izin tampil, dan sumber kunjungan (misalnya email). Jika kamu masuk, nama dan email akunmu ikut tersimpan; jika tidak, hanya nama yang kamu tulis.',
          'Untuk pengiriman tanpa akun, kode tersamar (hash) dari alamat IP dipakai untuk membatasi jumlah kiriman. Alamat IP-nya sendiri tidak kami simpan.',
        ],
      },
      {
        title: 'Mentoring 1:1',
        items: [
          'Saat booking: nama, email, nomor WhatsApp, mentor, topik, jadwal, deskripsi materi yang ingin dibahas, dan status sesi.',
          'Nomor WhatsApp terakhir juga diingat di browser kamu supaya tidak perlu diketik ulang.',
        ],
      },
      {
        title: 'Review Portfolio (berbayar)',
        items: [
          'Salinan hasil kerja QA Simulator yang kamu ajukan untuk direview, dibekukan saat permintaan dibuat, dan salinan revisinya jika kamu mengajukan revisi.',
          'Bukti transfer yang kamu unggah (bisa memuat nama pengirim, bank atau e-wallet, nomor rekening, nominal, dan waktu transfer) serta metode pembayaran yang kamu pilih.',
          'Jika kamu membayar online: nama dan email akunmu, nominal, dan ID pengajuan kami kirim ke Mayar untuk membuat tagihan. Dari Mayar kami menerima ID transaksi, status, waktu, dan metode pembayaran (misalnya QRIS atau virtual account). Data rekening, kartu, atau akun e-wallet yang kamu masukkan di halaman Mayar diproses oleh Mayar dan tidak kami terima.',
          'Hasil review dari mentor, item tindak lanjut yang kamu centang, rating, dan pengaturan tampil atau tidaknya lencana "Direview mentor".',
        ],
      },
      {
        title: 'Pesanan dan produk digital (berbayar)',
        items: [
          'Untuk setiap pembelian: produk yang dipesan, harga saat pemesanan, status pesanan, waktu bayar, kirim, batal, atau pengembalian dana, dan catatan pengembalian dana.',
          'Bukti transfer yang kamu unggah (bisa memuat nama pengirim, bank atau e-wallet, nomor rekening, nominal, dan waktu transfer), nama pengirim, dan metode pembayaran yang kamu pilih, untuk setiap percobaan pembayaran.',
          'Untuk QA Interview Kit: perkiraan jadwal interview jika kamu memilih mengisinya, untuk membantu kami memprioritaskan pengiriman.',
          'Saat kamu membuka kit di Kit Saya: waktu kamu membuka kit, bagian yang dibaca, file yang diunduh, serta sidik acak (hash) dari alamat IP dan jenis perangkat/browser. Alamat IP aslinya tidak disimpan. Data ini dipakai untuk melindungi isi kit dari pemakaian akun bersama. Nama dan email akunmu ditampilkan samar di halaman kit dan dicetak pada file yang kamu unduh.',
          'Pesanan Review Portfolio juga tampil di daftar Pesanan, dengan data yang sama seperti di bagian Review Portfolio.',
        ],
      },
      {
        title: 'Portfolio',
        items: [
          'Semua isi yang kamu masukkan: profil, pengalaman kerja, pendidikan, proyek, sertifikasi, keahlian, tools, tautan media sosial, username GitHub, foto, logo, dan gambar yang kamu unggah, serta tema tampilan yang kamu pilih.',
        ],
      },
      {
        title: 'Mentor',
        items: [
          'Saat mendaftar jadi mentor: nomor WhatsApp, bio, profil lengkap, foto, pengalaman kerja, keahlian, jadwal, dan platform yang kamu cantumkan, beserta status verifikasi dan alasan jika pengajuan ditolak.',
        ],
      },
      {
        title: 'Email',
        items: [
          'Email yang kami kirim ke kamu, status pengirimannya (terkirim, gagal, ditandai spam), dan pilihan berhenti berlangganan.',
        ],
      },
      {
        title: 'Pemakaian situs dan perangkat',
        items: [
          'Halaman yang dibuka, tombol yang diklik, sumber kunjungan, jenis perangkat dan browser, perkiraan lokasi (kota atau negara), serta rekaman layar sesi. Sejak 26 Desember 2026, alamat IP tidak disimpan oleh layanan analitik kami. Isian formulir disamarkan dalam rekaman.',
          'Laporan error dari aplikasi untuk membantu kami memperbaiki masalah.',
          'Setelah kamu login, data pemakaian ini terhubung dengan ID, nama, email, dan peran akunmu.',
          'Catatan teknis keamanan, misalnya jumlah permintaan per akun dalam periode tertentu untuk mencegah penyalahgunaan.',
        ],
      },
    ],
    outro:
      'Kami tidak meminta data pribadi yang bersifat spesifik menurut UU PDP, seperti data kesehatan, biometrik, atau catatan kejahatan. Mohon tidak menuliskannya di kolom isian bebas, portfolio, atau hasil kerja.',
  },
  {
    id: 'penggunaan',
    title: 'Untuk apa data dipakai dan dasar hukumnya',
    intro: 'Setiap pemrosesan punya tujuan yang jelas dan dasar pemrosesan sesuai Pasal 20 UU PDP:',
    table: {
      head: ['Tujuan', 'Dasar pemrosesan'],
      rows: [
        { term: 'Membuat akun, menjaga kamu tetap masuk, dan menjalankan fitur yang kamu pakai (course, simulator, portfolio, sertifikat, booking, Review Portfolio).', detail: 'Pemenuhan perjanjian layanan dengan kamu.' },
        { term: 'Meneruskan data booking dan hasil kerja yang direview ke mentor yang kamu pilih atau yang ditugaskan.', detail: 'Pemenuhan perjanjian layanan.' },
        { term: 'Memverifikasi pembayaran (Review Portfolio dan pesanan lain), mengirim produk digital, dan menyimpan catatan transaksi.', detail: 'Pemenuhan perjanjian dan kewajiban hukum (pembukuan dan perpajakan).' },
        { term: 'Mengirim email layanan, misalnya status pembayaran, review selesai, atau revisi.', detail: 'Pemenuhan perjanjian layanan.' },
        { term: 'Mengirim email info fitur baru dan pengingat belajar.', detail: 'Kepentingan yang sah untuk membantu kamu menyelesaikan program. Kamu bisa berhenti kapan saja lewat link di setiap email.' },
        { term: 'Memberi rekomendasi program dari jawaban onboarding.', detail: 'Pemenuhan perjanjian layanan.' },
        { term: 'Menampilkan jawaban feedback atau testimoni yang kamu kirim, beserta nama, foto profil akun, pekerjaan, dan rating, di halaman Mentor.QA.', detail: 'Persetujuan kamu, yang ditanyakan terpisah dan bisa ditarik.' },
        { term: 'Menyusun ringkasan feedback tanpa nama ("Kata peserta") di halaman course.', detail: 'Kepentingan yang sah. Yang ditampilkan hanya persentase dan rata-rata, tanpa nama dan tanpa jawaban teks.' },
        { term: 'Memahami fitur mana yang dipakai atau bermasalah, termasuk lewat rekaman sesi dan laporan error.', detail: 'Kepentingan yang sah untuk memperbaiki layanan. Kamu bisa mengajukan keberatan.' },
        { term: 'Mengkurasi mentor, mencegah kecurangan, membatasi permintaan berlebihan, dan menangani penyalahgunaan.', detail: 'Kepentingan yang sah untuk menjaga keamanan layanan.' },
        { term: 'Menanggapi permintaan aparat atau perintah pengadilan.', detail: 'Kewajiban hukum.' },
      ],
    },
    outro: 'Kami tidak menjual atau menyewakan data pribadi kamu, dan tidak memakainya untuk iklan pihak lain.',
  },
  {
    id: 'otomatis',
    title: 'Keputusan otomatis',
    intro:
      'Rekomendasi program dari onboarding dan penilaian kelengkapan progres (misalnya syarat terbit sertifikat) dihitung otomatis oleh sistem. Hasilnya hanya saran atau status belajar dan tidak menimbulkan akibat hukum bagi kamu. Jika kamu keberatan dengan hasil yang diproses otomatis, hubungi kami dan kami akan meninjaunya secara manual.',
  },
  {
    id: 'terlihat',
    title: 'Siapa yang bisa melihat datamu',
    groups: [
      {
        title: 'Publik (siapa saja yang membuka link)',
        items: [
          'Portfolio yang kamu publikasikan. Portfolio publik bisa muncul di mesin pencari. Kamu bisa menjadikannya draft lagi kapan saja dari editor portfolio.',
          'Hasil QA Simulator yang kamu bagikan lewat link. Mematikan berbagi langsung membuat link lama tidak berlaku.',
          'Sertifikat di halaman verifikasi (/c/kode): nama penerima, program, tanggal terbit, dan status. Halaman ini tidak diindeks mesin pencari, tetapi bisa dibuka siapa saja yang punya kodenya.',
          'Lencana "Direview mentor" (nama mentor dan bulan) di portfolio dan sertifikat, kecuali kamu menyembunyikannya. Isi review tidak pernah dipublikasikan.',
          'Testimoni yang kamu izinkan untuk ditampilkan: nama, foto profil akun (jika dikirim dengan akun), pekerjaan, rating, dan isinya. Email tidak pernah ditampilkan.',
          'Profil mentor yang sudah diverifikasi.',
          'File yang diunggah ke penyimpanan publik (foto, logo, gambar portfolio, CV) punya URL acak yang bisa dibuka siapa saja yang mengetahui URL-nya. Bukti transfer tidak termasuk; file itu disimpan di penyimpanan privat.',
        ],
      },
      {
        title: 'Mentor',
        items: [
          'Mentor yang kamu pilih untuk booking melihat nama, email, nomor WhatsApp, topik, jadwal, dan deskripsi materi.',
          'Mentor yang ditugaskan untuk Review Portfolio melihat nama, foto profil, dan salinan hasil kerja yang kamu ajukan. Mentor tidak bisa melihat bukti transfer.',
          'Mentor dapat melihat CV dan portfolio peserta yang terkait dengan sesi atau review mereka.',
        ],
      },
      {
        title: 'Admin Mentor.QA',
        items: [
          'Admin bisa melihat data akun, booking, progres, feedback, Review Portfolio, dan pesanan (termasuk bukti transfer) untuk keperluan pengelolaan, verifikasi pembayaran, dan dukungan. Akses dibatasi berdasarkan peran akun.',
        ],
      },
    ],
  },
  {
    id: 'pihak-ketiga',
    title: 'Layanan pihak ketiga',
    intro:
      'Kami memakai penyedia layanan berikut untuk menjalankan Mentor.QA. Mereka memproses data atas nama kami sebatas fungsi yang disebutkan, dengan standar keamanan dan ketentuan pelindungan data masing-masing.',
    items: [
      'Google: masuk dengan akun Google. Tombol masuk dimuat dari server Google.',
      'Vercel: hosting situs, fungsi server, dan penyimpanan file unggahan (publik dan privat).',
      'Turso: database utama.',
      'PostHog: analitik produk, rekaman layar sesi, dan pelacakan error. Server di Amerika Serikat; permintaan dikirim lewat domain mentorqa.com.',
      'Resend: pengiriman email layanan, info, dan pengingat.',
      'Mayar: pembayaran online Review Portfolio (halaman pembayaran, QRIS, virtual account, e-wallet). Mayar menerima data tagihan yang disebutkan di bagian data di atas dan data pembayaran yang kamu masukkan di halamannya, sesuai kebijakan privasi Mayar.',
      'GitHub: jika portfolio menampilkan bagian GitHub, browser pengunjung mengambil data profil publik dan grafik kontribusi langsung dari GitHub dan layanan grafik kontribusi, sehingga layanan itu menerima alamat IP pengunjung.',
      'Situs lain yang kamu tautkan: gambar atau thumbnail yang berasal dari situs luar dimuat langsung dari situs itu oleh browser pengunjung.',
      'WhatsApp dan LinkedIn: hanya jika kamu memilih menghubungi kami, membagikan sertifikat, atau menambahkannya ke profil LinkedIn. Data dikirim dari aplikasi atau akunmu sendiri.',
    ],
  },
  {
    id: 'transfer',
    title: 'Transfer data ke luar Indonesia',
    intro:
      'Sebagian penyedia di atas menyimpan atau memproses data di server di luar wilayah Indonesia, antara lain di Amerika Serikat. Sesuai Pasal 56 UU PDP, kami memilih penyedia yang menerapkan standar pelindungan data yang memadai, membatasi data yang dikirim sesuai kebutuhan fungsi, dan mengenkripsi data saat dikirim. Dengan memakai Mentor.QA, kamu memahami bahwa data dapat diproses di luar Indonesia sesuai kebijakan ini.',
  },
  {
    id: 'penyimpanan-browser',
    title: 'Penyimpanan di browser',
    intro:
      'Browser kamu menyimpan sesi login (berlaku 24 jam), draft isian (misalnya booking dan portfolio), progres tamu sebelum login, nomor WhatsApp terakhir, dan pengaturan tampilan seperti banner yang sudah ditutup. Layanan analitik menyimpan penanda untuk mengenali browser yang sama, dan Google dapat memasang cookie saat kamu memakai tombol masuk Google. Kamu bisa menghapus semuanya lewat pengaturan browser; setelah itu kamu perlu masuk lagi dan draft yang belum dikirim akan hilang.',
  },
  {
    id: 'email',
    title: 'Email dari Mentor.QA',
    items: [
      'Email layanan (pembayaran, review, revisi) dikirim selama berkaitan dengan layanan yang sedang kamu pakai.',
      'Setelah mendaftar, kamu juga bisa menerima email info fitur baru dan pengingat belajar di alamat email akunmu.',
      'Setiap email info dan pengingat punya link berhenti berlangganan. Setelah berhenti, kamu tidak menerimanya lagi, dan bisa berlangganan lagi kapan saja.',
      'Alamat yang gagal menerima atau menandai email kami sebagai spam tidak dikirimi lagi.',
      'Link di email diberi penanda kampanye supaya kami tahu kunjungan ke situs datang dari email yang mana.',
    ],
  },
  {
    id: 'retensi',
    title: 'Berapa lama data disimpan',
    items: [
      'Akun, profil, portfolio, progres belajar, sertifikat, booking, dan feedback: selama akunmu aktif, atau sampai kamu meminta penghapusan.',
      'Testimoni, termasuk yang dikirim tanpa akun: sampai kamu meminta penghapusan atau kami tidak lagi membutuhkannya.',
      'Sertifikat yang pernah terbit tetap tercatat supaya verifikasinya bisa dipertanggungjawabkan. Jika akun dihapus, sertifikatmu ikut dihapus sehingga kodenya tidak bisa diverifikasi lagi.',
      'Bukti transfer, catatan pembayaran online, dan catatan transaksi (Review Portfolio dan pesanan lain): selama diperlukan untuk pembukuan dan kewajiban perpajakan sesuai peraturan perundang-undangan.',
      'Riwayat pengiriman email dan daftar alamat yang tidak boleh dikirimi lagi: selama diperlukan untuk memastikan kami menghormati pilihan berhenti berlangganan.',
      'Data analitik dan laporan error: paling lama 1 tahun. Rekaman layar sesi: paling lama 30 hari. Setelah itu terhapus otomatis.',
      'Catatan pembatasan permintaan: ditimpa setiap periode waktu dan tidak dipakai untuk tujuan lain.',
    ],
    outro:
      'Setelah masa simpan berakhir atau permintaan penghapusan disetujui, data dihapus atau dimusnahkan. Salinan cadangan database ikut terhapus mengikuti siklus cadangan penyedia.',
  },
  {
    id: 'keamanan',
    title: 'Cara kami menjaga data',
    items: [
      'Seluruh koneksi ke mentorqa.com memakai HTTPS (terenkripsi).',
      'Masuk hanya lewat Google, jadi kami tidak menyimpan password. Sesi login ditandatangani secara kriptografis dan kedaluwarsa setelah 24 jam.',
      'Akses data dibatasi berdasarkan peran: peserta hanya melihat datanya sendiri, mentor hanya data sesi dan review yang ditugaskan, admin untuk pengelolaan.',
      'Bukti transfer disimpan di penyimpanan privat dan hanya bisa dibuka pemiliknya dan admin.',
      'File unggahan diperiksa jenis dan ukurannya, permintaan dibatasi untuk mencegah penyalahgunaan, dan situs memakai Content Security Policy.',
    ],
    outro:
      'Tidak ada sistem yang sepenuhnya aman. Jika terjadi kegagalan pelindungan data pribadi, kami akan memberi tahu kamu dan lembaga yang berwenang secara tertulis paling lambat 3 x 24 jam, sesuai Pasal 46 UU PDP, termasuk data apa yang terdampak, kapan dan bagaimana terjadinya, serta langkah penanganan dan pemulihan yang kami lakukan.',
  },
  {
    id: 'hak',
    title: 'Hak kamu sebagai Subjek Data Pribadi',
    intro: 'Sesuai UU PDP, kamu berhak untuk:',
    items: [
      'Mendapatkan informasi tentang identitas kami, tujuan, dasar, dan cara pemrosesan data pribadimu.',
      'Mengakses dan mendapatkan salinan data pribadimu.',
      'Melengkapi, memperbarui, atau memperbaiki data yang salah atau tidak akurat.',
      'Mengakhiri pemrosesan, menghapus, atau memusnahkan data pribadimu, termasuk menghapus akun.',
      'Menarik kembali persetujuan yang pernah kamu berikan.',
      'Mengajukan keberatan atas keputusan yang hanya didasarkan pada pemrosesan otomatis.',
      'Menunda atau membatasi pemrosesan data pribadimu.',
      'Mendapatkan dan memindahkan data pribadimu dalam format yang umum dipakai dan dapat dibaca sistem.',
      'Menggugat dan menerima ganti rugi atas pelanggaran pemrosesan data pribadimu sesuai peraturan perundang-undangan.',
    ],
    outro:
      'Hak tertentu dapat dibatasi sesuai Pasal 15 UU PDP, misalnya bila data masih wajib disimpan untuk kewajiban hukum atau proses penegakan hukum. Jika itu terjadi, kami jelaskan alasannya.',
  },
  {
    id: 'cara',
    title: 'Cara menggunakan hakmu',
    groups: [
      {
        title: 'Bisa langsung kamu lakukan sendiri',
        items: [
          'Ubah nama atau ganti dan hapus CV di halaman Profil (/dashboard/profil).',
          'Ubah, publikasikan, atau jadikan draft portfolio di editor portfolio.',
          'Matikan link berbagi hasil QA Simulator.',
          'Sembunyikan lencana "Direview mentor".',
          'Ubah nama di sertifikat (maksimal 3 kali).',
          'Berhenti berlangganan email info dan pengingat lewat link di email.',
          'Hapus data di browser lewat pengaturan browser.',
        ],
      },
      {
        title: 'Lewat permintaan ke kami',
        items: [
          `Kirim email ke ${CONTACT_EMAIL} dari alamat email akunmu, sebutkan hak yang ingin kamu gunakan (misalnya salinan data, penghapusan akun, atau penarikan persetujuan).`,
          'Kami bisa meminta konfirmasi tambahan untuk memastikan permintaan benar dari pemilik akun.',
          'Kami menindaklanjuti permintaan paling lambat 3 x 24 jam setelah identitasmu terverifikasi, sesuai batas waktu dalam UU PDP. Jika ada bagian yang butuh waktu lebih lama, misalnya penghapusan dari salinan cadangan, kami kabari perkembangannya.',
          'Permintaan tidak dikenai biaya.',
        ],
      },
    ],
    outro:
      'Menarik persetujuan atau menghapus akun bisa membuat sebagian fitur tidak bisa dipakai lagi, misalnya progres belajar dan sertifikat. Pemrosesan yang sudah dilakukan sebelum penarikan tetap sah.',
  },
  {
    id: 'anak',
    title: 'Pengguna di bawah 18 tahun',
    intro:
      'Mentor.QA ditujukan untuk pengguna berusia 18 tahun ke atas. Sesuai Pasal 25 UU PDP, pemrosesan data pribadi anak memerlukan persetujuan orang tua atau wali. Jika kamu berusia di bawah 18 tahun, pastikan orang tua atau walimu sudah menyetujui sebelum mendaftar. Jika kami mengetahui ada data anak yang diproses tanpa persetujuan tersebut, orang tua atau wali dapat menghubungi kami untuk menghapusnya.',
  },
  {
    id: 'perubahan',
    title: 'Perubahan kebijakan',
    intro:
      'Kebijakan ini diperbarui saat fitur, penyedia layanan, atau cara kami mengelola data berubah. Tanggal di bagian atas menunjukkan versi terbaru. Untuk perubahan penting, misalnya data baru yang dikumpulkan atau tujuan baru, kami beri tahu lewat email atau pemberitahuan di situs sebelum berlaku.',
  },
  {
    id: 'pengaduan',
    title: 'Pengaduan',
    intro:
      'Jika kamu merasa data pribadimu diproses tidak sesuai kebijakan ini atau UU PDP, hubungi kami lebih dulu supaya bisa segera kami selesaikan. Kamu juga berhak menyampaikan pengaduan kepada lembaga penyelenggara pelindungan data pribadi atau Kementerian Komunikasi dan Digital Republik Indonesia.',
  },
];

const PrivacyPolicyPage: React.FC = () => (
  <LegalDocument
    title="Kebijakan Privasi"
    updatedAt={UPDATED_AT}
    changelog={CHANGELOG}
    intro={
      <p className="m-0">
        Kebijakan ini menjelaskan data pribadi apa yang dikumpulkan Mentor.QA, untuk apa dipakai, dengan siapa dibagikan, berapa lama disimpan,
        dan hak yang kamu punya sesuai Undang-Undang Nomor 27 Tahun 2022 tentang Pelindungan Data Pribadi serta peraturan terkait di Indonesia.
        Dengan memakai Mentor.QA, kamu menyatakan sudah membaca dan memahami kebijakan ini. Lihat juga{' '}
        <Link to="/syarat-ketentuan" className="text-ld-violet hover:underline">Syarat &amp; Ketentuan</Link>.
      </p>
    }
    summary={SUMMARY}
    sections={SECTIONS}
    contact={
      <p className="m-0">
        Untuk pertanyaan, permintaan terkait hak data pribadi, atau laporan dugaan kebocoran data, hubungi pengelola data pribadi Mentor.QA di{' '}
        <a href={`mailto:${CONTACT_EMAIL}`} className="text-ld-violet hover:underline">{CONTACT_EMAIL}</a>.
        Sertakan email akunmu supaya permintaan bisa kami proses lebih cepat.
      </p>
    }
  />
);

export default PrivacyPolicyPage;
