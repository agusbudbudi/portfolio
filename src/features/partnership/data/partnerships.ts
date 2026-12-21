// Partnership offers shown on /kerjasama, grouped by audience. Each offer id
// is also its anchor (/kerjasama#training-perusahaan) and the `type` sent with
// the partnership_contact_clicked event, so keep ids stable.

export type PartnershipId =
  | 'mentor'
  | 'kontributor-konten'
  | 'training-perusahaan'
  | 'hiring-partner'
  | 'kolaborasi-brand'
  | 'kampus-bootcamp'
  | 'komunitas-event';

export type PartnershipIconKey = 'mentor' | 'doc' | 'layers' | 'search' | 'star' | 'course' | 'calendar';

export interface PartnershipOffer {
  id: PartnershipId;
  title: string;
  icon: PartnershipIconKey;
  summary: string;
  points: string[];
  /** In-app primary action instead of WhatsApp (the mentor application). */
  primaryLink?: { label: string; to: string };
}

export interface PartnershipGroup {
  id: 'praktisi' | 'perusahaan' | 'institusi';
  /** Tab label. */
  label: string;
  /** Short headline of the tab, centred under the tabs. */
  headline: string;
  /** Supporting line under the headline. */
  description: string;
  /** Square image on the sticky art card (1:1, ~900px). */
  image: string;
  /** Alt text of the image (describes the photo; also used in the bot HTML). */
  imageAlt: string;
  /** 'cutout' (default): transparent PNG/WebP standing on the brand gradient;
   *  'photo': full-bleed photo covering the card. */
  imageKind?: 'cutout' | 'photo';
  offers: PartnershipOffer[];
}

export const PARTNERSHIP_GROUPS: PartnershipGroup[] = [
  {
    id: 'praktisi',
    image: '/kerjasama/img/praktisi.webp',
    imageAlt: 'Mentor QA membimbing dua peserta yang sedang mengerjakan tugas di laptop',
    imageKind: 'photo',
    label: 'Praktisi QA',
    headline: 'Bagikan pengalamanmu, bantu QA baru tumbuh',
    description: 'Jadi mentor 1-on-1 atau kontributor konten. Waktu dan topik kamu yang atur, sesuai keahlianmu.',
    offers: [
      {
        id: 'mentor',
        title: 'Jadi Mentor',
        icon: 'mentor',
        summary: 'Bimbing mentee lewat sesi 1-on-1 dan review portfolio QA Simulator, dengan jadwal dan topik yang kamu atur sendiri.',
        points: [
          'Pilih topik keahlian dan jadwal sendiri',
          'Mentoring 1-on-1 dan review portfolio berbayar',
          'Profil mentor publik di Mentor.QA',
        ],
        primaryLink: { label: 'Ajukan Jadi Mentor', to: '/dashboard/mentor' },
      },
      {
        id: 'kontributor-konten',
        title: 'Kontributor Konten',
        icon: 'doc',
        summary: 'Tulis artikel QA Library atau bantu menyusun studi kasus QA Simulator dan materi QA Course.',
        points: [
          'Artikel tampil dengan nama dan profilmu',
          'Co-create project simulasi kerja QA',
          'Review materi course sesuai keahlianmu',
        ],
      },
    ],
  },
  {
    id: 'perusahaan',
    image: '/kerjasama/img/perusahaan.webp',
    imageAlt: 'Trainer QA mempresentasikan materi manual testing, automation testing, dan API testing di depan tim perusahaan',
    imageKind: 'photo',
    label: 'Perusahaan',
    headline: 'Tim QA lebih kuat, rekrutmen lebih tepat',
    description: 'Training untuk timmu, kandidat yang skill-nya terbukti lewat simulasi, dan ruang untuk mengenalkan produkmu ke komunitas QA.',
    offers: [
      {
        id: 'training-perusahaan',
        title: 'Training Perusahaan',
        icon: 'layers',
        summary: 'Upskill tim QA atau engineer kamu dengan materi QA Course dan praktik langsung di QA Simulator.',
        points: [
          'Workshop manual, automation, atau API testing',
          'Materi disesuaikan dengan domain tim (fintech, e-commerce, dll.)',
          'Sertifikat penyelesaian untuk tiap peserta',
        ],
      },
      {
        id: 'hiring-partner',
        title: 'Hiring Partner',
        icon: 'search',
        summary: 'Temukan kandidat QA yang sudah membuktikan skill lewat project simulasi, bukan cuma lewat CV.',
        points: [
          'Rekomendasi lulusan yang bersedia dihubungi',
          'Portfolio dan sertifikat yang bisa diverifikasi',
          'Challenge rekrutmen berbasis QA Simulator',
        ],
      },
      {
        id: 'kolaborasi-brand',
        title: 'Kolaborasi Brand',
        icon: 'star',
        summary: 'Kenalkan tool atau produk kamu ke QA Engineer Indonesia lewat konten dan program belajar.',
        points: [
          'Artikel edukasi dan tutorial tool di QA Library',
          'Integrasi tool ke project QA Simulator',
          'Sponsor webinar atau program belajar',
        ],
      },
    ],
  },
  {
    id: 'institusi',
    image: '/kerjasama/img/institusi.webp',
    imageAlt: 'Mentor QA mendampingi mahasiswa belajar QA di laptop, dengan banner Mentor.QA di belakang',
    imageKind: 'photo',
    label: 'Kampus & komunitas',
    headline: 'Bawa praktik QA industri ke kelas dan komunitas',
    description: 'Guest lecture dan akses belajar untuk satu angkatan, sampai co-host webinar dan meetup bareng mentor Mentor.QA.',
    offers: [
      {
        id: 'kampus-bootcamp',
        title: 'Kampus & Bootcamp',
        icon: 'course',
        summary: 'Lengkapi kurikulum dengan materi QA dari praktisi dan akses belajar untuk satu angkatan.',
        points: [
          'Guest lecture dan workshop dari praktisi QA',
          'Akses QA Course dan QA Simulator per kelas',
          'Portfolio dan sertifikat untuk tiap peserta',
        ],
      },
      {
        id: 'komunitas-event',
        title: 'Komunitas & Event',
        icon: 'calendar',
        summary: 'Co-host webinar, meetup, atau kelas singkat bareng Mentor.QA.',
        points: [
          'Pembicara dari mentor Mentor.QA',
          'Co-branding dan promosi ke audiens Mentor.QA',
          'Studi kasus QA Simulator untuk sesi hands-on',
        ],
      },
    ],
  },
];

export const PARTNERSHIP_OFFERS: PartnershipOffer[] = PARTNERSHIP_GROUPS.flatMap((g) => g.offers);

/** Prefilled WhatsApp / email text: the topic plus blanks to fill in. */
export function partnershipMessage(offer?: PartnershipOffer): string {
  const topic = offer ? `kerjasama ${offer.title}` : 'kerjasama dengan Mentor.QA';
  return `Halo Mentor.QA, saya tertarik ${topic}.\n\nNama:\nInstansi / perusahaan:\nKebutuhan singkat:`;
}

export function partnershipEmailSubject(offer?: PartnershipOffer): string {
  return offer ? `Kerjasama: ${offer.title}` : 'Kerjasama dengan Mentor.QA';
}
