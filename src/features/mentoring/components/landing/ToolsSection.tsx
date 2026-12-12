import React from 'react';
import { SquareTerminal, type LucideIcon } from 'lucide-react';

// Compact tools band: centered title + one line, then the tool chips in
// centred, balanced rows (max 5 each).

// `logo` = image file; `icon` = Lucide fallback when the repo has no logo.
const tools: { name: string; category: string; logo?: string; icon?: LucideIcon }[] = [
  { name: 'Cypress', category: 'Web automation', logo: '/personal-portfolio/img/tools/cypress-logo.svg' },
  { name: 'Postman', category: 'API testing', logo: '/personal-portfolio/img/tools/postman-logo.webp' },
  { name: 'SQL / DBeaver', category: 'Database & query', logo: '/personal-portfolio/img/tools/dbeaver-logo.webp' },
  { name: 'Jira', category: 'Bug tracking', logo: '/personal-portfolio/img/tools/jira-logo.webp' },
  { name: 'Browser DevTools', category: 'Debugging', icon: SquareTerminal },
  { name: 'Git / GitHub', category: 'Version control', logo: '/personal-portfolio/img/tools/github-logo.webp' },
  { name: 'Appium', category: 'Mobile automation', logo: '/personal-portfolio/img/tools/appium-logo.webp' },
];

// At most 5 per row, rows balanced (7 → 4 + 3, 15 → 5 + 5 + 5); split
// explicitly since chip widths vary.
const ROW_COUNT = Math.ceil(tools.length / 5);
const PER_ROW = Math.ceil(tools.length / ROW_COUNT);
const ROWS = Array.from({ length: ROW_COUNT }, (_, i) => tools.slice(i * PER_ROW, i * PER_ROW + PER_ROW));

const ToolsSection: React.FC = () => (
  <section className="bg-ld-canvas font-ld-sans py-10 md:py-14">
    <div className="max-w-[1200px] mx-auto px-4 sm:px-6 text-center mb-6 sm:mb-8">
      <h2 className="font-semibold text-3xl sm:text-4xl tracking-[-0.02em] text-ld-graphite mb-2">
        Tools yang Akan Dipelajari
      </h2>
      <p className="text-ld-slate max-w-xl sm:max-w-none mx-auto text-sm sm:text-base leading-relaxed">
        Praktik langsung pakai {tools.length} tools yang dipakai QA Engineer di industri setiap hari.
      </p>
    </div>

    {/* Centred, balanced rows (see ROWS).
        On phones each row wraps further. */}
    <div className="max-w-[1200px] mx-auto px-4 sm:px-6 flex flex-col items-center gap-3">
      {ROWS.map((row, r) => (
        <ul key={r} className="m-0 p-0 list-none flex flex-wrap justify-center gap-3">
          {row.map((t) => (
            <li key={t.name}>
              <span className="flex items-center gap-3 h-16 pl-3 pr-5 rounded-xl bg-ld-canvas border border-ld-ash">
                <span className="flex items-center justify-center w-10 h-10 shrink-0">
                  {t.logo ? (
                    <img
                      src={t.logo}
                      alt=""
                      loading="lazy"
                      decoding="async"
                      className="max-w-full max-h-8 object-contain"
                    />
                  ) : t.icon ? (
                    <span className="flex items-center justify-center w-9 h-9 rounded-lg bg-ld-lilac text-ld-violet">
                      <t.icon size={20} />
                    </span>
                  ) : null}
                </span>
                <span className="text-left">
                  <span className="block text-sm font-medium text-ld-graphite tracking-[-0.01em] whitespace-nowrap">
                    {t.name}
                  </span>
                  <span className="block text-xs text-ld-steel whitespace-nowrap">{t.category}</span>
                </span>
              </span>
            </li>
          ))}
        </ul>
      ))}
    </div>
  </section>
);

export default ToolsSection;
