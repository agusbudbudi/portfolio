import React, { useEffect, useState } from 'react';
import { useSimulatorIndex } from '../../qa-simulator/hooks/useSimulatorData';
import { fetchCourses } from '../../qa-course/lib/courseApi';
import { PARTNERSHIP_OFFERS } from '../data/partnerships';

// Fact rail under the hero (same as /mentoring's): the mentor's experience
// plus live counts of what a partner can build on.

const PartnershipFactRail: React.FC = () => {
  const { index } = useSimulatorIndex();
  const [courseCount, setCourseCount] = useState<number | null>(null);

  useEffect(() => {
    let cancelled = false;
    fetchCourses()
      .then((courses) => { if (!cancelled) setCourseCount(courses.length); })
      .catch(() => { /* fact left out */ });
    return () => { cancelled = true; };
  }, []);

  // A count that failed or is still loading is left out rather than guessed.
  const facts = [
    { big: '6+', small: 'tahun pengalaman QA manual & automation dari mentor' },
    ...(courseCount ? [{ big: String(courseCount), small: 'QA Course dengan jalur belajar terstruktur' }] : []),
    ...(index?.projects.length ? [{ big: String(index.projects.length), small: 'project simulasi kerja di QA Simulator' }] : []),
    { big: String(PARTNERSHIP_OFFERS.length), small: 'bentuk kerjasama, dari mentor sampai kampus' },
  ];

  return (
    <section aria-label="Fakta Mentor.QA" className="bg-ld-canvas border-b border-ld-frost font-ld-sans">
      <ul className={`m-0 list-none max-w-[1200px] mx-auto px-4 sm:px-6 py-6 lg:py-8 grid grid-cols-2 gap-x-6 gap-y-5 ${facts.length === 4 ? 'lg:grid-cols-4' : 'lg:grid-cols-3'}`}>
        {facts.map((f) => (
          <li key={f.small} className="flex items-baseline gap-3">
            <span className="text-3xl sm:text-[40px] font-semibold tracking-[-0.03em] leading-none text-ld-onyx tabular-nums">{f.big}</span>
            <span className="text-[13px] sm:text-sm leading-snug text-ld-slate">{f.small}</span>
          </li>
        ))}
      </ul>
    </section>
  );
};

export default PartnershipFactRail;
