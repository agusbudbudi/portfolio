import React from 'react';
import { CaseStudyNextBand } from '../components/CaseStudyNav';
import { CaseH2, CaseHero, CaseLabel, CaseSideNav, CaseStats } from '../components/CaseStudyKit';
import { CS_CARD, CS_CARD_LABEL, CS_PRE, CS_ROW_BORDER, CS_TABLE_WRAP, CS_TH, sentenceLabel } from '../caseStudyStyles';
import { CASE_STUDIES } from '../data';
import { CASE_STUDY_CONTENT, type CaseStudySection } from '../caseStudies';

// Shared layout for CS-03 onwards; content lives in ../caseStudies.ts.
// Same look as the hand-written Diri Care and Mentor.QA pages (components/CaseStudyKit).

const Intro: React.FC<{ text?: string }> = ({ text }) =>
  text ? <p className="m-0 text-[17px] leading-[1.7] text-ld-slate max-w-[720px]">{text}</p> : null;

const sectionId = (i: number) => `section-${i + 1}`;

const Section: React.FC<{ s: CaseStudySection; id: string }> = ({ s, id }) => {
  const wide = s.kind === 'table' || s.kind === 'cards' || s.kind === 'code';
  return (
    <section id={id} className={`scroll-mt-24 flex flex-col gap-5 ${wide ? '' : 'max-w-[720px]'}`}>
      <CaseLabel>{s.label}</CaseLabel>
      <CaseH2>{s.heading}</CaseH2>

      {s.kind === 'text' &&
        s.paragraphs.map((p) => (
          <p key={p} className="m-0 text-[17px] leading-[1.7] text-ld-slate">
            {p}
          </p>
        ))}

      {s.kind === 'list' && (
        <>
          <Intro text={s.intro} />
          <ul className="m-0 pl-5 flex flex-col gap-2.5 text-[17px] leading-[1.6] text-ld-slate list-disc marker:text-ld-ash">
            {s.items.map((it) => (
              <li key={it}>{it}</li>
            ))}
          </ul>
        </>
      )}

      {s.kind === 'cards' && (
        <>
          <Intro text={s.intro} />
          <div className={`grid grid-cols-1 md:grid-cols-2 ${s.items.length % 3 === 0 ? 'lg:grid-cols-3' : ''} gap-4`}>
            {s.items.map((c, i) => (
              <div key={c.title} className={CS_CARD}>
                <span className={CS_CARD_LABEL}>
                  {sentenceLabel(s.cardLabel)} {i + 1}
                </span>
                <span className="text-base font-semibold text-white">{c.title}</span>
                <span className="text-sm leading-relaxed text-ld-slate">{c.body}</span>
              </div>
            ))}
          </div>
        </>
      )}

      {s.kind === 'table' && (
        <>
          <Intro text={s.intro} />
          <div className={CS_TABLE_WRAP}>
            <table className="w-full min-w-[720px] border-collapse text-[15px]">
              <thead>
                <tr>
                  {s.columns.map((h) => (
                    <th key={h} className={CS_TH}>
                      {sentenceLabel(h)}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {s.rows.map((row, i) => {
                  const border = i < s.rows.length - 1 ? CS_ROW_BORDER : '';
                  return (
                    <tr key={row[0]}>
                      {row.map((cell, j) => (
                        <td
                          key={j}
                          className={`px-5 py-3.5 align-top ${border} ${j === 0 ? 'font-medium text-white w-[26%]' : 'text-ld-slate'} ${j === 1 ? 'w-[28%]' : ''}`}
                        >
                          {cell}
                        </td>
                      ))}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </>
      )}

      {s.kind === 'code' && (
        <>
          <Intro text={s.intro} />
          <figure className="m-0 flex flex-col gap-2">
            <pre className={CS_PRE}>{s.code}</pre>
            <figcaption className="text-xs text-ld-steel">{s.caption}</figcaption>
          </figure>
        </>
      )}
    </section>
  );
};

const ProjectCaseStudy: React.FC<{ slug: string }> = ({ slug }) => {
  const c = CASE_STUDY_CONTENT[slug];
  const ref = CASE_STUDIES.find((r) => r.slug === slug);
  if (!c || !ref) throw new Error(`Unknown case study: ${slug}`);

  return (
    <article>
      <CaseHero slug={slug} code={ref.code} tags={c.tags} title={c.title} lead={c.lead} links={c.links} meta={c.meta} />

      <div className="max-w-[1200px] mx-auto px-4 sm:px-6 pb-12 flex flex-col gap-6">
        <CaseStats stats={c.stats} />
        {c.image && (
          <img
            src={c.image.src}
            alt={c.image.alt}
            loading="lazy"
            decoding="async"
            className="w-full aspect-video object-cover rounded-2xl border border-white/10 bg-ld-canvas block"
          />
        )}
      </div>

      <div className="max-w-[1200px] mx-auto px-4 sm:px-6 pt-8 pb-20 sm:pb-24 grid grid-cols-1 lg:grid-cols-[220px_minmax(0,1fr)] gap-12 lg:gap-16">
        <CaseSideNav items={c.sections.map((s, i) => ({ id: sectionId(i), label: s.label }))} />
        <div className="min-w-0 flex flex-col gap-16">
          {c.sections.map((s, i) => (
            <Section key={s.label} s={s} id={sectionId(i)} />
          ))}
        </div>
      </div>

      <CaseStudyNextBand slug={slug} />
    </article>
  );
};

export default ProjectCaseStudy;
