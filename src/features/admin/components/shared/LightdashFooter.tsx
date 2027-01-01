import React from 'react';
import { Link } from 'react-router-dom';
import { ExternalLink, Linkedin, Mail } from 'lucide-react';
import WhatsAppIcon from '../../../../components/illustration/WhatsAppIcon';
import { adminEmailUrl, adminWhatsAppUrl } from '../../../../lib/contact';

const SOCIAL_LINKS = [
  { name: 'LinkedIn', icon: Linkedin, url: 'https://linkedin.com/in/agus-budiman' },
  { name: 'Email', icon: Mail, url: adminEmailUrl() },
  { name: 'WhatsApp', icon: WhatsAppIcon, url: adminWhatsAppUrl() },
];

// Footer link groups. In-app routes use <Link>; `external` opens a new tab.
const LINK_GROUPS: { title: string; links: { label: string; to: string; external?: boolean }[] }[] = [
  {
    title: 'Program',
    links: [
      { label: 'QA Course', to: '/courses' },
      { label: 'QA Simulator', to: '/qa-simulator' },
      { label: 'QA Library', to: '/qa-library' },
      { label: 'Portfolio QA', to: '/portfolio' },
      { label: 'Mentoring 1-on-1', to: '/mentoring' },
      { label: 'Semua produk', to: '/produk' },
    ],
  },
  {
    // free SEO reference pages (static data, no login)
    title: 'Referensi QA',
    links: [
      { label: 'Glosarium QA', to: '/glosarium-qa' },
      { label: 'Interview QA', to: '/interview-qa' },
      { label: 'Gaji QA 2026', to: '/gaji-qa' },
    ],
  },
  {
    title: 'Mentoring',
    links: [
      { label: 'Booking sesi', to: '/mentoring/booking' },
      { label: 'Mentor', to: '/mentoring#mentor' },
      { label: 'Topik', to: '/mentoring#topics' },
      { label: 'Harga', to: '/mentoring#pricing' },
      { label: 'FAQ', to: '/faq#mentoring' },
    ],
  },
  {
    title: 'Kerjasama',
    links: [
      { label: 'Semua kerjasama', to: '/kerjasama' },
      { label: 'Jadi mentor', to: '/kerjasama#mentor' },
      { label: 'Training perusahaan', to: '/kerjasama#training-perusahaan' },
      { label: 'Hiring partner', to: '/kerjasama#hiring-partner' },
      { label: 'Kampus & komunitas', to: '/kerjasama#institusi' },
    ],
  },
  {
    title: 'Akun',
    links: [
      { label: 'Masuk / Daftar', to: '/login' },
      { label: 'Dashboard', to: '/dashboard' },
      { label: 'Contoh portfolio', to: '/portfolio/agus-budiman' },
      { label: 'Verifikasi sertifikat', to: '/c' },
      { label: 'FAQ', to: '/faq' },
    ],
  },
];

const LightdashFooter: React.FC = () => {
  return (
    <footer className="bg-ld-canvas border-t border-ld-frost font-ld-sans print:hidden">
      <div className="max-w-[1200px] mx-auto px-4 sm:px-6 pt-12 sm:pt-16 pb-8">
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-[minmax(0,1.7fr)_repeat(5,minmax(0,1fr))] gap-x-6 gap-y-10">
          {/* brand */}
          <div className="col-span-2 sm:col-span-3 lg:col-span-1 flex flex-col gap-4 max-w-sm lg:pr-4">
            <Link to="/" className="flex items-center gap-2 text-lg font-medium text-ld-graphite tracking-tight no-underline">
              <img
                src="/shared/img/mentor-logo-96.webp"
                alt="Mentor.QA"
                width={28}
                height={28}
                loading="lazy"
                decoding="async"
                className="w-7 h-7 object-contain"
              />
              <span>Mentor<span className="text-ld-violet">.QA</span></span>
            </Link>
            <p className="m-0 text-sm text-ld-slate leading-relaxed">
              Platform karier QA Engineer: belajar terarah di QA Course, praktik lewat simulasi kerja QA, bangun portfolio, dan dibimbing mentor 1-on-1.
            </p>
            <div className="flex items-center gap-2">
              {SOCIAL_LINKS.map(({ name, icon: Icon, url }) => (
                <a
                  key={name}
                  href={url}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={name}
                  className="w-9 h-9 flex items-center justify-center rounded-lg border border-ld-frost text-ld-slate hover:text-ld-violet hover:border-ld-violet transition-colors"
                >
                  <Icon size={16} />
                </a>
              ))}
            </div>
          </div>

          {/* link groups */}
          {LINK_GROUPS.map((group) => (
            <nav key={group.title} aria-label={group.title} className="flex flex-col gap-3">
              <p className="m-0 text-xs font-semibold uppercase tracking-widest text-ld-fog">{group.title}</p>
              <ul className="flex flex-col gap-2.5 list-none p-0 m-0">
                {group.links.map((l) => (
                  <li key={l.label}>
                    {l.external ? (
                      <a href={l.to} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1.5 text-sm text-ld-slate hover:text-ld-violet transition-colors no-underline">
                        {l.label} <ExternalLink size={11} />
                      </a>
                    ) : (
                      <Link to={l.to} className="text-sm text-ld-slate hover:text-ld-violet transition-colors no-underline">{l.label}</Link>
                    )}
                  </li>
                ))}
              </ul>
            </nav>
          ))}
        </div>

        <div className="mt-12 pt-6 border-t border-ld-frost flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-ld-fog">
          <p className="m-0">&copy; {new Date().getFullYear()} Mentor.QA &middot; Platform karier QA Engineer Indonesia</p>
          <span className="flex items-center gap-4">
            <Link to="/syarat-ketentuan" className="text-ld-fog hover:text-ld-violet no-underline transition-colors">Syarat &amp; Ketentuan</Link>
            <Link to="/kebijakan-privasi" className="text-ld-fog hover:text-ld-violet no-underline transition-colors">Kebijakan Privasi</Link>
          </span>
          <a href="/personal-portfolio" target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 text-ld-fog hover:text-ld-violet no-underline transition-colors">
            Dibuat oleh Agus Budiman <ExternalLink size={11} />
          </a>
        </div>
      </div>
    </footer>
  );
};

export default LightdashFooter;
