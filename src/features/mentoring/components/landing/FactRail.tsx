import React from 'react';
import { useConfig } from '../../../../hooks/useConfig';

// Credibility numbers right under the hero (the "fact rail" in the Mentoring
// Revamp mockup): a big number with a short caption beside it, four across on
// desktop, 2×2 on phones. Company and topic counts come from the live config;
// the experience figure matches the hero copy ("berpengalaman 6+ tahun").

const FactRail: React.FC = () => {
  const { config } = useConfig();
  const mentor = config?.mentors[0];
  const companies = mentor?.workExperience?.length ?? 0;
  const topicCount = config?.topics.length ?? 8;

  const facts = [
    { big: '6+', small: 'tahun pengalaman QA manual & automation' },
    ...(companies > 0 ? [{ big: String(companies), small: 'perusahaan tempat mentor pernah bekerja' }] : []),
    { big: String(topicCount), small: 'topik, dari fundamental sampai automation' },
    { big: '1:1', small: 'kamu dan mentor, bukan kelas ramai' },
  ];

  return (
    <section aria-label="Fakta mentoring" className="bg-ld-canvas border-b border-ld-frost font-ld-sans">
      <ul
        className={`m-0 list-none max-w-[1200px] mx-auto px-4 sm:px-6 py-6 lg:py-8 grid grid-cols-2 gap-x-6 gap-y-5 ${
          facts.length === 4 ? 'lg:grid-cols-4' : 'lg:grid-cols-3'
        }`}
      >
        {facts.map((f) => (
          <li key={f.small} className="flex items-baseline gap-3">
            <span className="text-3xl sm:text-[40px] font-semibold tracking-[-0.03em] leading-none text-ld-onyx">{f.big}</span>
            <span className="text-[13px] sm:text-sm leading-snug text-ld-slate">{f.small}</span>
          </li>
        ))}
      </ul>
    </section>
  );
};

export default FactRail;
