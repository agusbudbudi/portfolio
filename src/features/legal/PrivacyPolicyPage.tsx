import React from 'react';

// Public privacy policy (/kebijakan-privasi). Every statement here describes
// what the app actually does — update it (and UPDATED_AT) when data handling
// changes: new third party, new data collected, different retention.

const UPDATED_AT = '9 Desember 2026';
// Same inbox that broadcast emails use as Reply-To.
const CONTACT_EMAIL = 'mentorqa.id@gmail.com';

const SECTIONS: { id: string; title: string; intro?: string; items?: string[]; outro?: string }[] = [
  {
    id: 'data',
    title: 'Data yang kami kumpulkan',
    items: [
      'Akun: nama, alamat email, foto profil, dan ID akun Google saat kamu masuk dengan Google. Kami tidak menerima atau menyimpan password Google kamu.',
      'Onboarding: jawaban kuesioner dan rekomendasi program yang dihasilkan.',
      'Booking mentoring: nama, email, nomor WhatsApp, mentor, topik, jadwal, dan catatan yang kamu isi.',
      'Pendaftaran mentor: nomor WhatsApp, bio, pengalaman kerja, keahlian, dan jadwal.',
      'Portfolio: semua isi yang kamu masukkan, termasuk gambar yang kamu unggah.',
      'Belajar: progres QA Course, progres dan hasil kerja di QA Simulator, serta jawaban feedback.',
      'Community: jawaban saat request bergabung, pesan, balasan, reaction, report, dan posisi pesan yang sudah dibaca.',
      'Email: email info dan pengingat yang kami kirim ke kamu, status pengirimannya, dan pilihan berhenti berlangganan.',
      'Pemakaian situs: halaman yang dibuka, tombol yang diklik, informasi perangkat dan browser, serta rekaman layar sesi. Setelah kamu login, data ini terhubung dengan nama, email, dan peran akunmu.',
    ],
  },
  {
    id: 'penggunaan',
    title: 'Untuk apa data dipakai',
    items: [
      'Membuat akun dan menjaga kamu tetap masuk.',
      'Menjalankan fitur yang kamu pakai: booking, portfolio, course, simulator, dan community.',
      'Mengkurasi member community dan mentor, serta menangani report dan penyalahgunaan.',
      'Mengirim email info fitur baru dan pengingat belajar, misalnya melanjutkan course atau memulai QA Simulator.',
      'Memahami fitur mana yang dipakai atau bermasalah supaya bisa diperbaiki.',
      'Membatasi permintaan berlebihan untuk menjaga keamanan layanan.',
    ],
    outro: 'Kami tidak menjual data pribadi kamu.',
  },
  {
    id: 'terlihat',
    title: 'Siapa yang bisa melihat datamu',
    items: [
      'Portfolio yang kamu publikasikan dan tautan hasil QA Simulator yang kamu bagikan bisa dibuka siapa saja yang punya link, dan portfolio bisa muncul di mesin pencari.',
      'Gambar atau dokumen yang diunggah disimpan dengan URL publik.',
      'Data booking dilihat oleh admin Mentor.QA dan mentor yang kamu pilih.',
      'Profil mentor yang sudah diverifikasi ditampilkan secara publik.',
      'Di community, member lain melihat nama, foto profil, pesan, dan reaction kamu. Email tidak ditampilkan ke member lain.',
      'Admin Mentor.QA bisa melihat data akun, jawaban request community, dan report untuk keperluan pengelolaan.',
      'Jawaban feedback hanya dipakai sebagai testimoni jika kamu mengizinkannya.',
    ],
  },
  {
    id: 'community',
    title: 'Pesan di community',
    items: [
      'Member bisa membaca seluruh riwayat chat, termasuk pesan sebelum mereka bergabung.',
      'Pesan yang di-unsend atau dihapus admin tidak lagi tampil untuk member. Isinya disimpan 30 hari untuk moderasi, atau lebih lama selama masih ada report yang belum ditangani.',
      'Pesan yang diedit diberi label "diedit" dan teks lamanya tidak disimpan. Jika pesan dilaporkan, salinan teks saat itu disimpan untuk moderasi sampai 30 hari setelah report ditangani.',
      'Keluar dari community tidak menghapus pesan yang sudah kamu kirim.',
      'Isi chat tidak ikut dalam rekaman layar sesi.',
      'Jika pesanmu berisi tautan, server kami membuka halaman tersebut untuk membuat preview.',
    ],
  },
  {
    id: 'email',
    title: 'Email dari Mentor.QA',
    items: [
      'Setelah mendaftar, kamu bisa menerima email info fitur baru dan pengingat belajar di alamat email akunmu.',
      'Setiap email punya link berhenti berlangganan. Setelah berhenti, kamu tidak menerima email info dan pengingat lagi, dan bisa berlangganan lagi kapan saja.',
      'Kami mencatat status pengiriman setiap email. Alamat yang gagal menerima atau menandai email kami sebagai spam tidak dikirimi lagi.',
      'Link di email diberi penanda kampanye, supaya kami tahu kunjungan ke situs datang dari email yang mana.',
    ],
  },
  {
    id: 'pihak-ketiga',
    title: 'Layanan pihak ketiga',
    intro: 'Kami memakai layanan berikut untuk menjalankan Mentor.QA. Sebagian memproses data di server di luar Indonesia.',
    items: [
      'Google: masuk dengan akun Google.',
      'Vercel: hosting situs dan penyimpanan file unggahan.',
      'Turso: database.',
      'PostHog: analitik dan rekaman layar sesi. Isian formulir disamarkan dalam rekaman.',
      'Resend: mengirim email info dan pengingat.',
      'Telegram: memberi tahu admin ada request atau report baru, tanpa nama atau isi pesan.',
      'WhatsApp: jika kamu memilih menghubungi kami lewat WhatsApp, pesan dikirim dari aplikasimu sendiri.',
    ],
  },
  {
    id: 'penyimpanan',
    title: 'Penyimpanan di browser',
    intro: 'Browser kamu menyimpan sesi login, draft tulisan, progres, dan pengaturan tampilan. Layanan analitik juga menyimpan penanda untuk mengenali browser yang sama. Kamu bisa menghapusnya lewat pengaturan browser; setelah itu kamu perlu masuk lagi.',
  },
  {
    id: 'hak',
    title: 'Hak kamu',
    intro: 'Kamu bisa meminta untuk melihat, memperbaiki, atau menghapus data pribadimu, termasuk menghapus akun, serta menarik persetujuan yang pernah diberikan. Kirim permintaan dari email akunmu ke alamat di bawah. Kami menyimpan data selama akunmu aktif atau selama diperlukan untuk menjalankan layanan dan memenuhi kewajiban hukum.',
  },
  {
    id: 'perubahan',
    title: 'Perubahan kebijakan',
    intro: 'Kebijakan ini bisa diperbarui saat fitur atau cara kami mengelola data berubah. Tanggal di bagian atas menunjukkan versi terbaru.',
  },
];

const TEXT = 'm-0 text-sm sm:text-[15px] leading-relaxed text-ld-graphite';

const PrivacyPolicyPage: React.FC = () => (
  <article className="max-w-[720px] mx-auto px-4 sm:px-6 pt-24 sm:pt-28 pb-16 font-ld-sans">
    <h1 className="m-0 font-ld-display font-semibold text-3xl sm:text-4xl text-ld-onyx">Kebijakan Privasi</h1>
    <p className="m-0 mt-2 text-xs text-ld-slate">Terakhir diperbarui {UPDATED_AT}</p>
    <p className={`${TEXT} mt-6`}>
      Halaman ini menjelaskan data apa yang dikumpulkan Mentor.QA (mentorqa.com), untuk apa dipakai, dan pilihan yang kamu punya.
    </p>

    {SECTIONS.map((section) => (
      <section key={section.id} id={section.id} aria-labelledby={`${section.id}-title`} className="mt-8 scroll-mt-24">
        <h2 id={`${section.id}-title`} className="m-0 mb-3 text-lg font-semibold text-ld-onyx">{section.title}</h2>
        {section.intro && <p className={TEXT}>{section.intro}</p>}
        {section.items && (
          <ul className={`m-0 pl-5 space-y-2 list-disc ${section.intro ? 'mt-3' : ''}`}>
            {section.items.map((item) => <li key={item} className={TEXT}>{item}</li>)}
          </ul>
        )}
        {section.outro && <p className={`${TEXT} mt-3`}>{section.outro}</p>}
      </section>
    ))}

    <section className="mt-8">
      <h2 className="m-0 mb-3 text-lg font-semibold text-ld-onyx">Kontak</h2>
      <p className={TEXT}>
        Pertanyaan atau permintaan soal data pribadi: <a href={`mailto:${CONTACT_EMAIL}`} className="text-ld-violet">{CONTACT_EMAIL}</a>
      </p>
    </section>
  </article>
);

export default PrivacyPolicyPage;
