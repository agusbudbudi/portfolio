import { SECTION_ICONS, type SectionIconComponent } from './sectionIcons';
import type { PortfolioData } from '../../../../../types/portfolio';
import { DEFAULT_SECTION_ORDER } from '../../../../../types/portfolio';
import { partsHaveError, type PortfolioCheckSection, type PortfolioPart } from '../../../../../lib/portfolioSections';

// The member portfolio editor's sections: one card on the hub, one page to
// edit. A section groups one or more form parts (PortfolioPartFields).

export type EditorSectionId =
  | PortfolioCheckSection
  | 'skills' | 'qaSimulator' | 'qaDeliverables' | 'github' | 'availability' | 'order';

export type EditorGroupId = 'start' | 'core' | 'boost' | 'contact';

export const EDITOR_GROUPS: { id: EditorGroupId; label: string }[] = [
  { id: 'start', label: 'Mulai di sini' },
  { id: 'core', label: 'Inti portfolio' },
  { id: 'boost', label: 'Penguat' },
  { id: 'contact', label: 'Kontak & tampilan' },
];

export type SectionTone = 'done' | 'count' | 'empty' | 'error';
export interface SectionStatus { tone: SectionTone; label: string }

export interface EditorSection {
  id: EditorSectionId;
  group: EditorGroupId;
  title: string;
  /** One line on the hub card. */
  description: string;
  /** Guidance at the top of the section page. */
  intro: string;
  /** Brand icon with its own tile (sidebar style). */
  icon: SectionIconComponent;
  /** Form parts on the page; a heading only when there are several. */
  parts: { part: PortfolioPart; heading?: string }[];
  status: (data: PortfolioData) => SectionStatus;
}

const count = (n: number, noun: string): SectionStatus =>
  n > 0 ? { tone: 'count', label: `${n} ${noun}` } : { tone: 'empty', label: 'Belum diisi' };

const DONE: SectionStatus = { tone: 'done', label: 'Lengkap' };

export const EDITOR_SECTIONS: EditorSection[] = [
  {
    id: 'profile', group: 'start', title: 'Profil', icon: SECTION_ICONS.profile,
    description: 'Nama, foto, headline, bio, link, dan CV.',
    intro: 'Bagian pertama yang dilihat recruiter. Foto yang jelas, headline singkat, dan CV terbaru membuat portfolio kamu lebih dipercaya.',
    parts: [{ part: 'profile' }],
    status: (d) => (d.profile.name && d.profile.bio && d.profile.role && d.profile.photo && d.profile.cvUrl
      ? DONE : { tone: 'empty', label: 'Belum lengkap' }),
  },
  {
    id: 'experience', group: 'core', title: 'Pengalaman kerja', icon: SECTION_ICONS.experience,
    description: 'Tempat kerja, posisi, dan apa yang kamu kerjakan.',
    intro: 'Urutkan dari yang terbaru. Tulis hasil kerja, bukan hanya daftar tugas: sebut angka seperti jumlah test case atau bug yang kamu temukan.',
    parts: [{ part: 'experience' }],
    status: (d) => count(d.experience.length, 'pengalaman'),
  },
  {
    id: 'projects', group: 'core', title: 'Project', icon: SECTION_ICONS.projects,
    description: 'Aplikasi yang pernah kamu uji, tools, dan link-nya.',
    intro: 'Belum punya pengalaman kerja sebagai QA? Project adalah tempat terbaik untuk menunjukkan kemampuan kamu, termasuk project latihan.',
    parts: [{ part: 'projects' }],
    status: (d) => count(d.projects.length, 'project'),
  },
  {
    id: 'skills', group: 'core', title: 'Skills', icon: SECTION_ICONS.skills,
    description: 'Skill QA dan tingkat penguasaannya.',
    intro: 'Pilih skill yang benar-benar kamu kuasai. Recruiter lebih percaya daftar yang jujur daripada daftar yang panjang.',
    parts: [{ part: 'skills' }],
    status: (d) => count(d.skillEntries.length, 'skill'),
  },
  {
    id: 'education', group: 'core', title: 'Pendidikan', icon: SECTION_ICONS.education,
    description: 'Kampus, bootcamp, atau kursus yang kamu ikuti.',
    intro: 'Masukkan pendidikan formal dan bootcamp atau kursus QA yang relevan.',
    parts: [{ part: 'education' }],
    status: (d) => count(d.education.length, 'pendidikan'),
  },
  {
    id: 'qaSimulator', group: 'core', title: 'Hasil QA Simulator', icon: SECTION_ICONS.qaSimulator,
    description: 'Tampilkan misi simulator yang sudah kamu selesaikan.',
    intro: 'Pilih project QA Simulator yang sudah selesai untuk tampil sebagai bukti praktik. Link publik portfolio simulatornya harus aktif.',
    parts: [{ part: 'qaSimulator' }],
    status: (d) => count(d.qaSimulator?.projectIds.length ?? 0, 'project'),
  },
  {
    id: 'certifications', group: 'boost', title: 'Sertifikasi', icon: SECTION_ICONS.certifications,
    description: 'Sertifikat dan link kredensialnya.',
    intro: 'Tambahkan sertifikat beserta link kredensial supaya recruiter bisa memverifikasinya.',
    parts: [{ part: 'certifications' }],
    status: (d) => count(d.certifications.length, 'sertifikat'),
  },
  {
    id: 'endorsements', group: 'boost', title: 'Endorsement', icon: SECTION_ICONS.endorsements,
    description: 'Testimoni dari rekan kerja, lead, atau mentor.',
    intro: 'Testimoni singkat dari orang yang pernah bekerja dengan kamu. Minta izin mereka dulu sebelum menampilkannya.',
    parts: [{ part: 'endorsements' }],
    status: (d) => count(d.endorsements.length, 'endorsement'),
  },
  {
    id: 'qaDeliverables', group: 'boost', title: 'Dokumen QA', icon: SECTION_ICONS.qaDeliverables,
    description: 'Test plan, test case, bug report yang bisa dibuka recruiter.',
    intro: 'Tautkan contoh dokumen QA yang kamu buat. Pastikan link-nya bisa dibuka tanpa login dan tidak berisi data rahasia perusahaan.',
    parts: [{ part: 'qaDeliverables' }],
    status: (d) => count(d.qaDeliverables.items.length, 'dokumen'),
  },
  {
    id: 'articles', group: 'boost', title: 'Artikel', icon: SECTION_ICONS.articles,
    description: 'Tulisan kamu di Medium, LinkedIn, atau blog.',
    intro: 'Tulisan tentang testing menunjukkan cara kamu berpikir. Tambahkan artikel yang sudah terbit.',
    parts: [{ part: 'articles' }],
    status: (d) => count(d.articles.length, 'artikel'),
  },
  {
    id: 'github', group: 'boost', title: 'GitHub', icon: SECTION_ICONS.github,
    description: 'Grafik kontribusi dan repo automation pilihan.',
    intro: 'Untuk yang belajar automation: tampilkan grafik kontribusi dan repo terbaik kamu.',
    parts: [{ part: 'githubActivity', heading: 'Aktivitas GitHub' }, { part: 'githubRepos', heading: 'Repo pilihan' }],
    status: (d) => {
      const repos = d.githubRepos.length;
      if (repos > 0) return { tone: 'count', label: `${repos} repo` };
      return d.githubActivity.showActivity ? { tone: 'count', label: 'Aktif' } : { tone: 'empty', label: 'Nonaktif' };
    },
  },
  {
    id: 'contact', group: 'contact', title: 'Kontak & ajakan', icon: SECTION_ICONS.contact,
    description: 'Sosial media dan tombol ajakan di akhir portfolio.',
    intro: 'Cara recruiter menghubungi kamu, dan ajakan di bagian akhir portfolio.',
    parts: [{ part: 'socials', heading: 'Sosial media' }, { part: 'cta', heading: 'Ajakan di akhir portfolio' }],
    status: (d) => {
      const socials = [d.socials.linkedin, d.socials.github, d.socials.whatsapp, d.socials.email, d.socials.portfolioUrl];
      const cta = Boolean(d.cta.title && d.cta.description);
      if (socials.every(Boolean) && cta) return DONE;
      return socials.some(Boolean) || cta ? { tone: 'count', label: 'Sebagian' } : { tone: 'empty', label: 'Belum diisi' };
    },
  },
  {
    id: 'availability', group: 'contact', title: 'Status kerja', icon: SECTION_ICONS.availability,
    description: 'Badge open to work dan preferensi kerja.',
    intro: 'Tampilkan bahwa kamu sedang mencari kerja, dan jenis pekerjaan yang kamu cari.',
    parts: [{ part: 'availability' }],
    status: (d) => (d.availability.showOpenToWork ? { tone: 'count', label: 'Open to work' } : { tone: 'empty', label: 'Tidak ditampilkan' }),
  },
  {
    id: 'order', group: 'contact', title: 'Urutan section', icon: SECTION_ICONS.order,
    description: 'Atur bagian mana yang muncul lebih dulu.',
    intro: 'Recruiter membaca dari atas, jadi taruh bagian terkuat kamu lebih dulu.',
    parts: [{ part: 'order' }],
    status: (d) => (d.sectionOrder.join() === DEFAULT_SECTION_ORDER.join() ? { tone: 'empty', label: 'Urutan default' } : { tone: 'count', label: 'Diatur' }),
  },
];

export function findSection(id: string | undefined): EditorSection | undefined {
  return EDITOR_SECTIONS.find((s) => s.id === id);
}

/** Card status, with saved data that fails the form's checks flagged first. */
export function sectionStatus(section: EditorSection, data: PortfolioData, slug: string): SectionStatus {
  if (partsHaveError(section.parts.map((p) => p.part), data, slug)) return { tone: 'error', label: 'Perlu dicek' };
  return section.status(data);
}

export const EDITOR_BASE_PATH = '/dashboard/portfolios/edit';
export const sectionPath = (id: EditorSectionId) => `${EDITOR_BASE_PATH}/${id}`;
