import React from 'react';
import { Link } from 'react-router-dom';
import LegalDocument, { type LegalChange, type LegalSection } from './components/LegalDocument';
import { LEGAL_CONTACT_EMAIL, LEGAL_DOMICILE } from './legalContact';
import { ADMIN_WHATSAPP_NUMBER, adminWhatsAppUrl } from '../../lib/contact';

// Public terms of service (/syarat-ketentuan). Written against Indonesian law:
// UU ITE, PP 71/2019 (PSTE), PP 80/2019 (PMSE), UU 8/1999 (Perlindungan
// Konsumen: no clause may refuse refunds outright or bind users to later
// one-sided changes during a paid service), UU 28/2014 (Hak Cipta), UU 27/2022
// (PDP) and UU 24/2009 (Bahasa Indonesia). Every rule here must match what the
// app does: payment window, mentor deadlines, revision window, rename limit.
// Update UPDATED_AT on every change.

const UPDATED_AT = '31 Desember 2026';
const CONTACT_EMAIL = LEGAL_CONTACT_EMAIL;
const WHATSAPP_DISPLAY = `+${ADMIN_WHATSAPP_NUMBER.slice(0, 2)} ${ADMIN_WHATSAPP_NUMBER.slice(2, 5)}-${ADMIN_WHATSAPP_NUMBER.slice(5, 9)}-${ADMIN_WHATSAPP_NUMBER.slice(9)}`;

const SUMMARY: string[] = [
  'Dengan membuat akun atau memakai Mentor.QA, kamu setuju dengan ketentuan ini dan Kebijakan Privasi.',
  'QA Course, QA Simulator, QA Library, sertifikat, dan pembuat portfolio bisa dipakai gratis. Mentoring 1:1, Review Portfolio, dan produk digital seperti QA Interview Kit berbayar, dengan harga yang selalu ditampilkan sebelum kamu memesan.',
  'Kamu bisa membatalkan pesanan dan mendapat pengembalian dana sesuai aturan di bagian Pembatalan dan pengembalian dana.',
  'Isi yang kamu buat tetap milikmu. Materi Mentor.QA hanya untuk dipakai belajar sendiri, bukan untuk disebarkan atau dijual ulang.',
  'Sertifikat Mentor.QA adalah sertifikat penyelesaian program, bukan ijazah atau sertifikasi kompetensi resmi.',
];

// Newest first. Add an entry (and bump UPDATED_AT) on every change.
const CHANGELOG: LegalChange[] = [
  {
    date: '31 Desember 2026',
    changes: [
      'Ditambahkan produk digital (pertama: QA Interview & Portfolio Kit), termasuk pre-order, pengiriman lewat email, dan aturan pengembalian dananya.',
      'Kit dibuka di menu Kit Saya dengan akun pembeli, dengan lisensi pribadi, tanda nama dan email di halaman dan file, dan aturan jika isinya dibagikan.',
      'Semua pembelian kini tercatat sebagai pesanan dan bisa dipantau di menu Pesanan di dashboard.',
    ],
  },
  {
    date: '27 Desember 2026',
    changes: [
      'Review Portfolio bisa dibayar online lewat Mayar (QRIS, virtual account, e-wallet) dan langsung terkonfirmasi otomatis, selain transfer manual.',
      'Ditambahkan aturan untuk pembayaran online yang masuk setelah pengajuan dibatalkan atau kedaluwarsa.',
    ],
  },
  { date: '26 Desember 2026', changes: ['Versi pertama Syarat & Ketentuan.'] },
];

const SECTIONS: LegalSection[] = [
  {
    id: 'tentang',
    title: 'Tentang ketentuan ini',
    items: [
      'Syarat & Ketentuan ini adalah perjanjian antara kamu dan Mentor.QA (mentorqa.com) yang mengatur pemakaian seluruh situs, fitur, dan layanan Mentor.QA.',
      'Dengan membuat akun, masuk, atau memakai layanan, kamu menyatakan sudah membaca, memahami, dan menyetujui ketentuan ini serta Kebijakan Privasi, yang merupakan bagian tidak terpisahkan dari ketentuan ini. Jika tidak setuju, mohon tidak memakai Mentor.QA.',
      'Ketentuan ini disusun dengan mengacu pada peraturan yang berlaku di Indonesia, antara lain UU Nomor 11 Tahun 2008 tentang Informasi dan Transaksi Elektronik beserta perubahannya, PP Nomor 71 Tahun 2019 tentang Penyelenggaraan Sistem dan Transaksi Elektronik, PP Nomor 80 Tahun 2019 tentang Perdagangan Melalui Sistem Elektronik, UU Nomor 8 Tahun 1999 tentang Perlindungan Konsumen, UU Nomor 28 Tahun 2014 tentang Hak Cipta, dan UU Nomor 27 Tahun 2022 tentang Pelindungan Data Pribadi.',
      'Persetujuan secara elektronik ini sah dan mengikat sebagaimana perjanjian tertulis, sesuai UU ITE.',
      'Ketentuan khusus yang ditampilkan saat memesan layanan tertentu (misalnya harga, jadwal, atau tenggat) berlaku bersama ketentuan ini. Jika ada perbedaan, ketentuan khusus untuk pesanan itu yang berlaku.',
    ],
  },
  {
    id: 'definisi',
    title: 'Definisi',
    items: [
      `Mentor.QA atau kami: pengelola platform mentorqa.com, berdomisili di ${LEGAL_DOMICILE}.`,
      'Layanan: seluruh situs, fitur, materi, dan layanan yang disediakan Mentor.QA, gratis maupun berbayar.',
      'Pengguna atau kamu: siapa saja yang mengakses atau memakai Layanan, dengan atau tanpa akun.',
      'Peserta: Pengguna yang memakai Layanan untuk belajar, termasuk memesan mentoring atau Review Portfolio.',
      'Mentor: praktisi yang sudah diverifikasi Mentor.QA untuk memberi sesi mentoring atau Review Portfolio.',
      'Konten Mentor.QA: materi yang dibuat atau disediakan Mentor.QA, termasuk artikel QA Library, QA Course, proyek dan kunci jawaban QA Simulator, desain, logo, dan kode situs.',
      'Konten Pengguna: isi yang kamu buat atau unggah, misalnya portfolio, CV, hasil kerja simulator, jawaban feedback, dan file yang kamu unggah.',
    ],
  },
  {
    id: 'usia',
    title: 'Usia dan kecakapan',
    items: [
      'Layanan ditujukan untuk Pengguna yang berusia 18 tahun ke atas dan cakap melakukan perbuatan hukum.',
      'Jika kamu berusia di bawah 18 tahun, kamu hanya boleh memakai Layanan dengan izin dan pengawasan orang tua atau wali. Pemesanan layanan berbayar harus dilakukan atau disetujui oleh orang tua atau wali.',
    ],
  },
  {
    id: 'akun',
    title: 'Akun',
    items: [
      'Akun dibuat dengan masuk lewat akun Google. Kamu bertanggung jawab menjaga keamanan akun Google dan perangkat yang kamu pakai.',
      'Satu akun untuk satu orang. Akun tidak boleh dipinjamkan, dijual, atau dipakai bersama.',
      'Data yang kamu isi, termasuk nama dan nomor WhatsApp, harus benar dan milikmu sendiri. Nama tampilan harus 2 sampai 60 karakter dan tidak boleh meniru orang lain.',
      'Kamu bertanggung jawab atas semua aktivitas yang dilakukan melalui akunmu. Jika ada dugaan akunmu dipakai tanpa izin, segera beri tahu kami.',
      'Sesi login berlaku 24 jam, setelah itu kamu perlu masuk lagi.',
    ],
  },
  {
    id: 'layanan',
    title: 'Layanan Mentor.QA',
    groups: [
      {
        title: 'Layanan gratis',
        items: [
          'QA Library: artikel dan materi belajar QA.',
          'QA Course: jalur belajar berisi materi dan misi praktik. Materi dibuka berurutan, dan sebagian memerlukan login.',
          'QA Simulator: proyek simulasi kerja QA dengan tugas, penilaian, dan portfolio hasil kerja yang bisa dibagikan.',
          'Pembuat portfolio: halaman portfolio publik di mentorqa.com/portfolio dengan pilihan tema.',
          'Sertifikat penyelesaian untuk QA Course dan proyek QA Simulator yang sudah selesai.',
        ],
      },
      {
        title: 'Layanan berbayar',
        items: [
          'Mentoring 1:1: sesi diskusi daring selama 60 menit dengan Mentor pilihanmu.',
          'Review Portfolio: Mentor mereview satu proyek QA Simulator yang sudah selesai, termasuk akses kunci jawaban lengkap proyek itu.',
          'Produk digital: materi belajar siap pakai, misalnya QA Interview & Portfolio Kit, yang dibuka di menu Kit Saya di dashboard atau dikirim lewat email.',
        ],
      },
    ],
    outro:
      'Kami terus mengembangkan Layanan, sehingga fitur bisa ditambah, diubah, atau dihentikan. Layanan gratis disediakan sebagaimana adanya tanpa jaminan selalu tersedia. Untuk layanan berbayar yang sudah kamu bayar, perubahan tidak boleh mengurangi apa yang sudah dijanjikan saat pemesanan.',
  },
  {
    id: 'mentoring',
    title: 'Mentoring 1:1',
    items: [
      'Booking dilakukan lewat halaman booking: pilih Mentor, topik, jadwal, dan jelaskan materi yang ingin dibahas. Booking memerlukan akun dan nomor WhatsApp aktif.',
      'Biaya sesi ditampilkan sebelum kamu mengirim booking. Harga yang berlaku adalah harga yang tampil saat booking dikirim.',
      'Setelah booking dikirim, Mentor atau admin menghubungimu lewat WhatsApp untuk mengonfirmasi jadwal dan cara pembayaran. Jadwal dianggap pasti setelah dikonfirmasi.',
      'Sesi berlangsung 60 menit secara daring melalui media yang disepakati. Status booking bisa dipantau di dashboard.',
      'Sesi tidak direkam oleh Mentor.QA. Merekam sesi hanya boleh dilakukan dengan persetujuan kedua pihak.',
      'Isi sesi adalah pendapat dan pengalaman profesional Mentor sebagai bahan belajar, bukan jaminan hasil tertentu.',
      'Jika Mentor berhalangan, kami menawarkan jadwal pengganti, Mentor lain, atau pengembalian dana penuh, sesuai pilihanmu.',
    ],
  },
  {
    id: 'review-portfolio',
    title: 'Review Portfolio',
    items: [
      'Review Portfolio bisa diajukan untuk satu proyek QA Simulator yang sudah kamu selesaikan. Satu proyek hanya bisa punya satu pengajuan aktif dalam satu waktu.',
      'Harga per proyek dan cara bayar yang tersedia (pembayaran online lewat Mayar, atau transfer manual ke rekening, e-wallet, atau QRIS) ditampilkan sebelum kamu membayar. Hasil kerjamu disalin saat pengajuan dibuat, dan salinan itulah yang direview.',
      'Pembayaran harus diselesaikan dalam 48 jam sejak pengajuan dibuat (atau sejak bukti transfer sebelumnya ditolak). Jika lewat, pengajuan otomatis kedaluwarsa dan kamu bisa mengajukan ulang.',
      'Pembayaran online terkonfirmasi otomatis setelah Mayar menyatakannya lunas. Untuk transfer manual, admin memeriksa bukti transfer; jika ditolak, kamu diberi tahu alasannya dan bisa mengunggah bukti yang benar.',
      'Setelah pembayaran dikonfirmasi, Mentor mengirim hasil review paling lambat 3 hari kerja (WIB). Jika Mentor diganti, tenggat dihitung ulang dari penggantian.',
      'Hasil review berisi catatan per tugas, penilaian, ringkasan, dan daftar tindak lanjut. Setelah pembayaran dikonfirmasi, kamu juga mendapat akses kunci jawaban lengkap proyek tersebut.',
      'Dalam 14 hari sejak review dikirim, kamu bisa mengajukan satu kali revisi. Mentor memeriksa revisi paling lambat 2 hari kerja. Jika tidak ada revisi dalam 14 hari, review otomatis ditutup.',
      'Setelah review ditutup, kamu bisa memberi rating satu kali dan menampilkan lencana "Direview mentor" di portfolio dan sertifikat. Isi review tidak pernah dipublikasikan.',
    ],
  },
  {
    id: 'produk-digital',
    title: 'Produk digital',
    items: [
      'Produk digital dipesan dari halaman produknya. Isi, harga, dan tanggal kirim ditampilkan sebelum kamu memesan, dan yang berlaku adalah yang tampil saat pesanan dibuat.',
      'Pre-order dikirim paling lambat pada tanggal kirim yang tertera. Pesanan setelah masa pre-order dikirim paling lambat 1 hari kerja setelah pembayaran dikonfirmasi.',
      'Pembayaran harus diselesaikan dalam 48 jam sejak pesanan dibuat (atau sejak bukti transfer sebelumnya ditolak). Jika lewat, pesanan kedaluwarsa dan kamu bisa memesan ulang.',
      'Produk dikirim ke email akunmu dalam bentuk tautan. Untuk produk berupa kit, tautan itu membuka halaman kit yang hanya bisa dibaca setelah kamu masuk dengan akun yang membelinya.',
      'Kamu mendapat lisensi pribadi untuk memakai isi produk digital untuk belajar sendiri. Isinya, termasuk file PDF, tidak boleh dibagikan, diunggah ulang, atau dijual. Halaman kit dan setiap file yang kamu unduh diberi nama dan email akunmu.',
      'Jika ada tanda kuat akun atau isi kit dibagikan ke orang lain (misalnya akun dibuka dari banyak tempat dalam waktu singkat), kami bisa menghubungimu dan, bila terbukti, mencabut akses kit tersebut.',
      'Satu akun hanya bisa punya satu pesanan aktif atau lunas untuk produk yang sama, kecuali halaman produknya menyatakan lain.',
      'Produk digital membantu persiapanmu, tetapi tidak menjamin hasil tertentu seperti lolos seleksi kerja.',
      'Semua pesanan dan statusnya bisa dilihat di menu Pesanan di dashboard.',
    ],
  },
  {
    id: 'pembayaran',
    title: 'Harga dan pembayaran',
    items: [
      'Semua harga dalam Rupiah dan ditampilkan sebelum kamu memesan. Harga promo berlaku sesuai periode dan syarat yang ditampilkan.',
      'Pembayaran online diproses oleh Mayar sebagai penyedia jasa pembayaran, di halaman pembayaran Mayar yang dibuka dari dashboard Mentor.QA. Kamu membayar sebesar harga yang ditampilkan; Mentor.QA tidak menambahkan biaya. Ketentuan Mayar juga berlaku untuk transaksi tersebut.',
      'Transfer manual dilakukan ke rekening, e-wallet, atau QRIS atas nama yang ditampilkan di halaman pembayaran atau dikonfirmasi admin. Jangan membayar ke rekening lain di luar itu. Biaya transfer antarbank atau biaya dari penyedia pembayaranmu ditanggung pengirim.',
      'Mentor.QA tidak meminta dan tidak menyimpan data kartu, PIN, password, atau kode OTP. Jangan pernah membagikannya kepada siapa pun yang mengaku dari Mentor.QA.',
      'Bukti transfer disimpan secara privat dan hanya dipakai untuk verifikasi pembayaran dan pembukuan.',
      'Bukti pembayaran atau rincian transaksi bisa kamu minta lewat email kontak.',
    ],
  },
  {
    id: 'pembatalan',
    title: 'Pembatalan dan pengembalian dana',
    groups: [
      {
        title: 'Review Portfolio',
        items: [
          'Sebelum pembayaran terkonfirmasi (otomatis untuk pembayaran online, oleh admin untuk transfer manual), kamu bisa membatalkan pengajuan sendiri dari dashboard. Jika sudah transfer, dana dikembalikan penuh.',
          'Jika pembayaran online masuk setelah pengajuan kedaluwarsa, pengajuan dilanjutkan otomatis bila proyek yang sama belum punya pengajuan aktif lain. Jika pembayaran masuk setelah pengajuan dibatalkan, atau tidak bisa dilanjutkan, dana dikembalikan penuh.',
          'Setelah pembayaran dikonfirmasi tetapi Mentor belum mulai mereview, kamu bisa meminta pembatalan lewat email kontak dan dana dikembalikan penuh.',
          'Jika Mentor sudah mulai mereview, pembatalan atas permintaanmu tidak lagi disertai pengembalian dana, kecuali ada alasan yang wajar yang kami nilai kasus per kasus.',
          'Jika review tidak dikirim dalam tenggat, kamu bisa memilih menunggu, meminta Mentor lain, atau meminta pengembalian dana penuh.',
          'Jika Mentor.QA membatalkan pengajuan yang sudah dibayar, dana dikembalikan penuh.',
        ],
      },
      {
        title: 'Produk digital',
        items: [
          'Sebelum pembayaran dikonfirmasi admin, kamu bisa membatalkan pesanan sendiri dari dashboard. Jika sudah transfer, dana dikembalikan penuh.',
          'Setelah pembayaran dikonfirmasi tetapi produk belum dikirim, kamu bisa meminta pembatalan lewat email kontak dan dana dikembalikan penuh.',
          'Jika Mentor.QA membatalkan pesanan atau tidak mengirim produk sampai tanggal kirim yang dijanjikan, dana dikembalikan penuh.',
          'Setelah produk dikirim, dana dikembalikan penuh jika isinya tidak sesuai dengan yang dijelaskan di halaman produk. Ajukan lewat email kontak paling lambat 7 hari setelah produk dikirim.',
        ],
      },
      {
        title: 'Mentoring 1:1',
        items: [
          'Booking bisa dibatalkan dari dashboard sebelum sesi berlangsung.',
          'Pembatalan paling lambat 24 jam sebelum jadwal: dana dikembalikan penuh, atau sesi dijadwalkan ulang jika kamu memilihnya.',
          'Pembatalan kurang dari 24 jam sebelum jadwal: sesi bisa dijadwalkan ulang satu kali sesuai ketersediaan Mentor.',
          'Jika kamu tidak hadir tanpa kabar sampai 15 menit setelah jadwal dimulai, sesi dianggap sudah berlangsung.',
          'Jika Mentor tidak hadir atau membatalkan, kamu bisa memilih jadwal ulang atau pengembalian dana penuh.',
        ],
      },
      {
        title: 'Proses pengembalian dana',
        items: [
          'Ajukan lewat email kontak dengan menyebutkan pesanan dan rekening tujuan atas nama pembayar.',
          'Pengembalian dana diproses paling lambat 14 hari kerja setelah disetujui, ke rekening atau e-wallet atas nama pembayar. Biaya transfer pengembalian ditanggung Mentor.QA.',
          'Jika ada pembayaran ganda atau kelebihan bayar, kelebihannya dikembalikan penuh.',
        ],
      },
    ],
    outro:
      'Ketentuan ini tidak mengurangi hakmu sebagai konsumen menurut UU Perlindungan Konsumen, termasuk hak atas kompensasi atau penggantian jika layanan yang diterima tidak sesuai dengan yang dijanjikan.',
  },
  {
    id: 'sertifikat',
    title: 'Sertifikat',
    items: [
      'Sertifikat diterbitkan otomatis saat kamu menyelesaikan seluruh materi dan misi QA Course atau seluruh fase proyek QA Simulator, sesuai syarat yang tampil di program.',
      'Sertifikat Mentor.QA menyatakan bahwa kamu sudah menyelesaikan program di platform ini. Sertifikat ini bukan ijazah, bukan gelar akademik, dan bukan sertifikasi kompetensi resmi dari lembaga sertifikasi profesi atau BNSP.',
      'Nama di sertifikat bisa diubah maksimal 3 kali dan hanya dengan huruf Latin. Isi program yang tercantum dibekukan saat sertifikat terbit.',
      'Setiap sertifikat punya kode yang bisa diverifikasi publik di mentorqa.com/c.',
      'Kami berhak mencabut sertifikat jika terbukti diperoleh dengan kecurangan, memakai akun orang lain, atau melanggar ketentuan ini. Sertifikat yang dicabut ditandai di halaman verifikasinya.',
    ],
  },
  {
    id: 'hki',
    title: 'Hak kekayaan intelektual Mentor.QA',
    items: [
      'Konten Mentor.QA dilindungi UU Hak Cipta dan peraturan terkait. Seluruh haknya dimiliki Mentor.QA atau pemberi lisensinya.',
      'Kamu mendapat izin terbatas, tidak eksklusif, dan tidak dapat dialihkan untuk mengakses dan memakai Konten Mentor.QA untuk belajar secara pribadi.',
      'Tanpa izin tertulis, kamu tidak boleh menyalin, menyebarkan, menjual, menyewakan, mengunggah ulang, atau membuat karya turunan untuk tujuan komersial dari Konten Mentor.QA, termasuk materi course, soal dan kunci jawaban simulator, serta hasil review.',
      'Mengutip sebagian kecil materi untuk diskusi atau ulasan diperbolehkan dengan menyebutkan Mentor.QA sebagai sumber.',
      'Nama dan logo Mentor.QA tidak boleh dipakai untuk kesan bahwa kami bekerja sama dengan atau mendukung pihak lain tanpa persetujuan tertulis.',
    ],
  },
  {
    id: 'konten-pengguna',
    title: 'Konten Pengguna',
    items: [
      'Konten Pengguna tetap milikmu.',
      'Agar Layanan bisa berjalan, kamu memberi Mentor.QA izin yang tidak eksklusif dan bebas royalti untuk menyimpan, memproses, menampilkan, dan menyesuaikan format Konten Pengguna, sebatas untuk menjalankan dan menampilkan Layanan. Izin ini berakhir saat konten dihapus, kecuali salinan yang wajib disimpan menurut hukum.',
      'Portfolio yang kamu publikasikan dan link yang kamu bagikan bisa dilihat publik dan diindeks mesin pencari. Kamu bisa menariknya kapan saja.',
      'Jawaban feedback hanya ditampilkan sebagai testimoni jika kamu mengizinkannya. Ringkasan tanpa nama bisa ditampilkan di halaman course.',
      'Kamu menjamin punya hak atas konten yang kamu unggah dan konten itu tidak melanggar hak orang lain, termasuk hak cipta, merek, dan data pribadi orang lain.',
      'Jangan mengunggah informasi rahasia perusahaan tempatmu bekerja atau data pribadi orang lain tanpa izin ke portfolio, CV, atau hasil kerja simulator.',
      'Kami berhak menurunkan Konten Pengguna yang melanggar hukum atau ketentuan ini, termasuk atas laporan pihak yang haknya dilanggar.',
    ],
  },
  {
    id: 'mentor',
    title: 'Ketentuan untuk Mentor',
    items: [
      'Siapa saja yang memenuhi syarat bisa mengajukan diri jadi Mentor. Mentor.QA berhak menerima atau menolak pengajuan, dengan memberi alasan jika ditolak.',
      'Profil Mentor (nama, foto, bio, pengalaman, dan keahlian) harus benar dan akan ditampilkan publik setelah diverifikasi.',
      'Mentor adalah mitra independen, bukan karyawan Mentor.QA. Besaran dan cara pembayaran fee Mentor diatur dalam kesepakatan terpisah.',
      'Mentor wajib bersikap profesional, hadir sesuai jadwal, memenuhi tenggat Review Portfolio, dan memberi masukan yang jujur dan membangun.',
      'Data Peserta yang diterima Mentor (nama, kontak, hasil kerja, CV) hanya boleh dipakai untuk sesi atau review yang bersangkutan, wajib dijaga kerahasiaannya, dan tidak boleh disalin, dibagikan, atau dipakai untuk tujuan lain, sesuai UU Pelindungan Data Pribadi.',
      'Mentor tidak boleh meminta pembayaran langsung dari Peserta di luar cara yang ditetapkan Mentor.QA untuk layanan yang dipesan lewat platform.',
    ],
  },
  {
    id: 'larangan',
    title: 'Hal yang dilarang',
    intro: 'Saat memakai Layanan, kamu tidak boleh:',
    items: [
      'Melanggar hukum yang berlaku di Indonesia, termasuk menyebarkan konten yang melanggar kesusilaan, perjudian, penghinaan atau pencemaran nama baik, pemerasan, berita bohong, atau ujaran kebencian berdasarkan SARA.',
      'Melecehkan, mengancam, atau merendahkan Pengguna, Mentor, atau admin.',
      'Menyamar sebagai orang lain atau sebagai Mentor.QA, atau memakai akun orang lain.',
      'Mengunggah bukti transfer palsu atau hasil suntingan. Pemalsuan bukti pembayaran dapat dilaporkan kepada aparat penegak hukum.',
      'Membagikan, menjual, atau menyebarkan kunci jawaban, materi berbayar, atau hasil review.',
      'Mencurangi progres, penilaian, atau syarat sertifikat, termasuk memakai skrip atau banyak akun.',
      'Mengakses sistem tanpa izin, menguji celah keamanan tanpa izin tertulis, menyebarkan malware, atau mengganggu kinerja Layanan.',
      'Mengambil data secara otomatis (scraping), membebani server dengan permintaan berlebihan, atau menghindari pembatasan yang kami pasang.',
      'Mengirim spam, promosi tanpa izin, atau memakai Layanan untuk merekrut Peserta ke layanan berbayar lain.',
    ],
    outro:
      'Jika menemukan celah keamanan, laporkan ke email kontak. Kami menghargai laporan yang disampaikan dengan itikad baik dan tidak disalahgunakan.',
  },
  {
    id: 'pelanggaran',
    title: 'Pelanggaran dan penangguhan akun',
    items: [
      'Jika kamu melanggar ketentuan ini, kami dapat memberi peringatan, menurunkan konten, membatasi fitur, mencabut sertifikat, menangguhkan, atau menutup akun, sesuai beratnya pelanggaran.',
      'Kecuali untuk pelanggaran berat atau yang perlu segera dihentikan, kami memberi tahu alasannya terlebih dahulu dan memberi kesempatan untuk menjelaskan.',
      'Kamu bisa mengajukan keberatan atas tindakan kami lewat email kontak.',
      'Jika akun ditutup bukan karena kecurangan atau pelanggaran berat, layanan berbayar yang belum diberikan akan diselesaikan atau dananya dikembalikan.',
      'Kami dapat melaporkan pelanggaran yang diduga tindak pidana kepada aparat penegak hukum dan memenuhi permintaan yang sah dari pihak berwenang.',
    ],
  },
  {
    id: 'penghapusan',
    title: 'Menghentikan pemakaian dan menghapus akun',
    items: [
      'Kamu bisa berhenti memakai Layanan kapan saja.',
      'Untuk menghapus akun, kirim permintaan dari email akunmu ke email kontak. Setelah dihapus, progres belajar, portfolio, dan sertifikat ikut dihapus dan tidak bisa dipulihkan.',
      'Data yang wajib disimpan menurut hukum, misalnya catatan transaksi, tetap disimpan sesuai Kebijakan Privasi.',
      'Ketentuan yang menurut sifatnya tetap berlaku setelah akun dihapus (misalnya hak kekayaan intelektual, batasan tanggung jawab, dan penyelesaian sengketa) tetap berlaku.',
    ],
  },
  {
    id: 'pihak-ketiga',
    title: 'Layanan dan tautan pihak ketiga',
    items: [
      'Beberapa fitur memakai layanan pihak ketiga, seperti Google untuk login, WhatsApp untuk komunikasi, LinkedIn untuk membagikan sertifikat, dan GitHub untuk bagian portfolio. Pemakaiannya tunduk pada ketentuan masing-masing penyedia.',
      'Tautan ke situs lain disediakan untuk kemudahan. Kami tidak bertanggung jawab atas isi atau praktik situs tersebut.',
    ],
  },
  {
    id: 'tanggung-jawab',
    title: 'Batasan tanggung jawab',
    items: [
      'Layanan bertujuan membantu kamu belajar dan menyiapkan karier. Mentor.QA tidak menjamin kamu mendapat pekerjaan, lolos seleksi, atau mencapai hasil tertentu.',
      'Masukan dari Mentor adalah pendapat profesional pribadi Mentor. Keputusan yang kamu ambil berdasarkan masukan itu adalah tanggung jawabmu.',
      'Kami berupaya menjaga Layanan tetap tersedia, aman, dan akurat, tetapi tidak menjamin Layanan bebas gangguan atau kesalahan. Gangguan bisa terjadi karena pemeliharaan atau hal di luar kendali kami.',
      'Sejauh diizinkan hukum, Mentor.QA tidak bertanggung jawab atas kerugian tidak langsung, seperti kehilangan kesempatan atau keuntungan, yang timbul dari pemakaian Layanan.',
      'Untuk layanan berbayar, tanggung jawab Mentor.QA paling banyak sebesar jumlah yang kamu bayar untuk layanan yang bersangkutan.',
      'Batasan ini tidak berlaku untuk kerugian yang timbul dari kesengajaan atau kelalaian berat Mentor.QA, dan tidak mengurangi hak konsumen yang dijamin peraturan perundang-undangan.',
    ],
  },
  {
    id: 'kahar',
    title: 'Keadaan kahar',
    intro:
      'Mentor.QA tidak dianggap lalai jika tidak dapat menjalankan kewajibannya karena keadaan di luar kendali yang wajar, seperti bencana alam, wabah, kerusuhan, gangguan listrik atau internet yang meluas, gangguan penyedia layanan pihak ketiga, atau kebijakan pemerintah. Dalam keadaan itu, kami akan memberi tahu kamu secepatnya dan menawarkan penjadwalan ulang atau pengembalian dana untuk layanan berbayar yang terdampak.',
  },
  {
    id: 'perubahan',
    title: 'Perubahan ketentuan',
    items: [
      'Ketentuan ini bisa diperbarui saat Layanan atau peraturan berubah. Tanggal di bagian atas menunjukkan versi terbaru.',
      'Untuk perubahan penting, kami memberi tahu lewat email atau pemberitahuan di situs sebelum berlaku.',
      'Pesanan berbayar yang sudah kamu buat tetap mengikuti ketentuan yang berlaku saat pesanan dibuat.',
      'Jika tidak setuju dengan perubahan, kamu bisa berhenti memakai Layanan dan meminta penghapusan akun. Dengan tetap memakai Layanan setelah perubahan berlaku, kamu dianggap menyetujuinya.',
    ],
  },
  {
    id: 'sengketa',
    title: 'Hukum yang berlaku dan penyelesaian sengketa',
    items: [
      'Ketentuan ini tunduk pada dan ditafsirkan berdasarkan hukum Negara Republik Indonesia.',
      'Jika ada keluhan atau perselisihan, hubungi kami lebih dulu lewat email kontak. Kami menanggapi pengaduan paling lambat 3 hari kerja dan berupaya menyelesaikannya secara musyawarah dalam 30 hari.',
      'Jika musyawarah tidak mencapai kesepakatan, sengketa dapat diselesaikan melalui Badan Penyelesaian Sengketa Konsumen (BPSK) atau pengadilan negeri yang berwenang sesuai peraturan perundang-undangan.',
    ],
  },
  {
    id: 'lain-lain',
    title: 'Ketentuan lain',
    items: [
      'Ketentuan ini dibuat dalam Bahasa Indonesia sesuai UU Nomor 24 Tahun 2009. Jika ada terjemahan, versi Bahasa Indonesia yang berlaku.',
      'Jika ada bagian dari ketentuan ini yang dinyatakan tidak sah atau tidak dapat dilaksanakan, bagian lainnya tetap berlaku.',
      'Tidak menjalankan suatu hak berdasarkan ketentuan ini tidak berarti kami melepaskan hak tersebut.',
      'Kamu tidak boleh mengalihkan hak dan kewajibanmu berdasarkan ketentuan ini kepada pihak lain tanpa persetujuan kami.',
    ],
  },
];

const TermsPage: React.FC = () => (
  <LegalDocument
    title="Syarat & Ketentuan"
    updatedAt={UPDATED_AT}
    changelog={CHANGELOG}
    intro={
      <p className="m-0">
        Syarat & Ketentuan ini mengatur hak dan kewajiban kamu dan Mentor.QA saat memakai mentorqa.com, termasuk layanan gratis, mentoring 1:1,
        dan Review Portfolio. Mohon dibaca dengan saksama. Cara kami mengelola data pribadimu dijelaskan di{' '}
        <Link to="/kebijakan-privasi" className="text-ld-violet hover:underline">Kebijakan Privasi</Link>.
      </p>
    }
    summary={SUMMARY}
    sections={SECTIONS}
    contact={
      <>
        <p className="m-0">
          Pertanyaan, pengaduan, permintaan pembatalan atau pengembalian dana, dan laporan pelanggaran bisa dikirim ke:
        </p>
        <ul className="m-0 mt-3 pl-5 space-y-1.5 list-disc">
          <li>
            Email: <a href={`mailto:${CONTACT_EMAIL}`} className="text-ld-violet hover:underline">{CONTACT_EMAIL}</a>
          </li>
          <li>
            WhatsApp: <a href={adminWhatsAppUrl()} target="_blank" rel="noopener noreferrer" className="text-ld-violet hover:underline">{WHATSAPP_DISPLAY}</a>
          </li>
          <li>Domisili: {LEGAL_DOMICILE}</li>
        </ul>
        <p className="m-0 mt-3">Sertakan email akunmu dan detail pesanan supaya bisa kami proses lebih cepat.</p>
      </>
    }
  />
);

export default TermsPage;
