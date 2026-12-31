import React from 'react';
import {
  GlassCertificateIcon,
  GlassCourseIcon,
  GlassLibraryIcon,
  GlassMentoringIcon,
  GlassSimulatorIcon,
  type GlassIconProps,
} from '../../../components/illustration/GlassProgramIcons';
import PixelMosaic from '../../../components/illustration/PixelMosaic';

// Dark band (same place in the rhythm as /mentoring's "Kenapa Mentor.QA
// Berbeda?"): what already runs on Mentor.QA and which partnerships use it,
// so a partner sees they plug into a working product, not a plan.
// Icons: the duotone glass set (GlassProgramIcons), as on the homepage.

const ASSETS: { icon: React.FC<GlassIconProps>; title: string; text: string; usedBy: string[] }[] = [
  {
    icon: GlassCourseIcon,
    title: 'QA Course',
    text: 'Jalur belajar terstruktur dari dasar sampai siap kerja, per domain produk.',
    usedBy: ['Training', 'Kampus'],
  },
  {
    icon: GlassSimulatorIcon,
    title: 'QA Simulator',
    text: 'Simulasi kerja QA pada aplikasi fintech dan e-commerce, lengkap dengan misi per fase.',
    usedBy: ['Training', 'Hiring', 'Kampus'],
  },
  {
    icon: GlassCertificateIcon,
    title: 'Portfolio & sertifikat',
    text: 'Bukti hasil belajar yang bisa dibagikan, sertifikat bisa diverifikasi online.',
    usedBy: ['Hiring', 'Kampus'],
  },
  {
    icon: GlassMentoringIcon,
    title: 'Mentor praktisi',
    text: 'Mentoring 1-on-1 dan review portfolio dari QA yang aktif di industri.',
    usedBy: ['Training', 'Komunitas'],
  },
  {
    icon: GlassLibraryIcon,
    title: 'QA Library',
    text: 'Artikel praktis seputar testing, tool, dan karier QA dalam Bahasa Indonesia.',
    usedBy: ['Brand', 'Kontributor'],
  },
];

const PartnershipEcosystemSection: React.FC = () => (
  <section className="relative bg-ld-onyx font-ld-sans overflow-hidden py-12 md:py-24">
    <PixelMosaic
      variant="white"
      className="absolute -top-2 right-0 opacity-[0.12] pointer-events-none"
      style={{ width: 'min(50vw, 460px)' }}
    />
    <div className="relative max-w-[1200px] mx-auto px-4 sm:px-6">
      <div className="max-w-2xl mb-10 md:mb-14">
        <h2 className="font-semibold text-3xl sm:text-5xl tracking-[-0.03em] text-white leading-[1.05] mb-4">
          Bukan Mulai dari Nol
        </h2>
        <p className="m-0 text-ld-fog text-base sm:text-lg leading-relaxed">
          Kerjasama berjalan di atas ekosistem yang sudah jalan: course, simulator, portfolio dan sertifikat. Tinggal pilih bagian yang kamu butuhkan.
        </p>
      </div>

      <ul className="m-0 p-0 list-none grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-4">
        {ASSETS.map(({ icon: Icon, title, text, usedBy }, i) => (
          <li
            key={title}
            // 3 + 2 on desktop: first row three cards (2 cols each), second row two wider cards (3 cols each).
            className={`flex flex-col rounded-2xl bg-white/[0.04] ring-1 ring-inset ring-white/10 p-6 ${i < 3 ? 'lg:col-span-2' : 'lg:col-span-3'}`}
          >
            <Icon size={44} />
            <p className="m-0 mt-4 text-base font-semibold text-white">{title}</p>
            <p className="m-0 mt-1.5 text-sm leading-relaxed text-ld-fog">{text}</p>
            <p className="m-0 mt-auto pt-5 flex flex-wrap items-center gap-1.5">
              <span className="text-xs text-ld-steel mr-1">Dipakai untuk</span>
              {usedBy.map((u) => (
                <span key={u} className="px-2 py-0.5 rounded-md bg-ld-violet/15 text-[12px] font-medium text-[#8cc6ff]">
                  {u}
                </span>
              ))}
            </p>
          </li>
        ))}
      </ul>
    </div>
  </section>
);

export default PartnershipEcosystemSection;
