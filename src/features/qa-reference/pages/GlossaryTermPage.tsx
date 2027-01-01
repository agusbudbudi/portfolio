import React from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { GlassAlertIcon, GlassBookIcon, GlassBulbIcon, GlassCheckIcon } from '../../../components/illustration/GlassProgramIcons';
import { AMBER_HUE } from '../../portfolio-review/lib/reviewHues';
import FaqAccordion from '../../../components/common/FaqAccordion';
import { useStickyTop } from '../../../hooks/useStickyTop';
import Seo from '../../../components/common/Seo';
import NotFoundState from '../../../components/common/NotFoundState';
import { track } from '../../../lib/analytics';
import { GLOSSARY_CATEGORY_LABEL, findGlossaryTerm } from '../data/glossary';
import {
  GLOSSARY_PATH, articleLinks, compareTitle, glossaryTermJsonLd, glossaryTermPath, glossaryTermSeo, questionsForTerm, relatedTerms,
} from '../data/referenceSeo';
import {
  ArticleCards, Breadcrumb, JumpNav, LearnCta, MentorPracticeCard, PracticeCard, QuestionCards, ReferenceClosing,
  SectionHeading, TermChips,
} from '../components/ReferenceUi';
import { GlossaryCategoryIcon } from '../components/CategoryIcon';

// /glosarium-qa/:slug: one term. Reading order: definition first (featured
// snippet) + explanation → why it matters → how to do it → lead block (course
// + simulator, so phones see it mid-article) → example → common mistakes →
// comparison with the term people confuse it with → interview questions →
// FAQ (FAQPage JSON-LD) → further reading. Every deeper section is optional
// (glossaryDetails.ts); a term without them renders the short layout.

const GlossaryTermPage: React.FC = () => {
  const { slug = '' } = useParams();
  const term = findGlossaryTerm(slug);
  const [stickyRef, stickyStyle] = useStickyTop<HTMLElement>();

  if (!term) {
    return (
      <div className="w-full bg-white font-ld-sans px-4 pt-28 pb-20 max-w-xl mx-auto">
        <Seo title="Istilah tidak ditemukan | Glosarium QA" description="Istilah ini belum ada di Glosarium QA." path={glossaryTermPath(slug)} noindex />
        <NotFoundState
          title="Istilah tidak ditemukan"
          description="Istilah ini belum ada di Glosarium QA. Cari istilah lain di daftar lengkap."
          actionTo={GLOSSARY_PATH}
          actionLabel="Buka Glosarium QA"
        />
      </div>
    );
  }

  const name = term.term.replace(/\s*\(.*\)\s*$/, '');
  const related = relatedTerms(term.related);
  const questions = questionsForTerm(term.slug);
  const articles = articleLinks(term.articles);
  const hasMore = related.length > 0 || articles.length > 0;

  const stepsTitle = term.stepsTitle ?? 'Cara melakukannya';
  const jumps = [
    { id: 'pengertian', label: 'Pengertian' },
    ...(term.why?.length ? [{ id: 'kenapa-penting', label: 'Kenapa penting' }] : []),
    ...(term.steps?.length ? [{ id: 'cara', label: stepsTitle }] : []),
    ...(term.example ? [{ id: 'contoh', label: 'Contoh' }] : []),
    ...(term.mistakes?.length ? [{ id: 'kesalahan', label: 'Kesalahan umum' }] : []),
    ...(term.compare ? [{ id: 'perbandingan', label: `Beda dengan ${term.compare.other}` }] : []),
    ...(questions.length ? [{ id: 'di-interview', label: 'Di interview' }] : []),
    ...(term.faqs?.length ? [{ id: 'faq', label: 'FAQ' }] : []),
    ...(hasMore ? [{ id: 'pelajari', label: 'Pelajari lagi' }] : []),
  ];
  const cta = (from: string) => () => track('reference_cta_clicked', { page: 'glossary', from: term.slug, target: from });

  return (
    <div className="w-full bg-white font-ld-sans">
      <Seo {...glossaryTermSeo(term)} jsonLd={glossaryTermJsonLd(term)} />

      <div className="bg-white bg-[radial-gradient(ellipse_75%_70%_at_50%_100%,rgba(59,158,255,0.06),rgba(201,228,255,0.14)_45%,transparent_80%)]">
        <div className="max-w-[1200px] mx-auto px-4 sm:px-6 pt-24 md:pt-28 pb-10">
          <Breadcrumb items={[{ label: 'Glosarium QA', to: GLOSSARY_PATH }, { label: GLOSSARY_CATEGORY_LABEL[term.category] }]} />
          <div className="flex flex-wrap items-center gap-2 text-[13px] text-ld-slate">
            <span className="inline-flex items-center gap-1.5 font-medium text-ld-graphite">
              <GlossaryCategoryIcon category={term.category} size={20} />
              {GLOSSARY_CATEGORY_LABEL[term.category]}
            </span>
            {term.aka?.length ? (
              <>
                <span aria-hidden="true" className="text-ld-fog">·</span>
                <span>Disebut juga {term.aka.join(', ')}</span>
              </>
            ) : null}
          </div>
          <h1 className="m-0 mt-3 font-ld-display font-semibold text-[30px] sm:text-[38px] lg:text-[42px] leading-[1.1] tracking-[-0.025em] text-ld-graphite max-w-3xl">
            Apa itu {name}?
          </h1>
          {jumps.length > 1 && <JumpNav items={jumps} />}
        </div>
      </div>

      <div className="max-w-[1200px] mx-auto px-4 sm:px-6 pt-8 md:pt-10 pb-16 md:pb-20 grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_300px] gap-10 lg:gap-14">
        <article className="min-w-0 max-w-3xl flex flex-col gap-12">
          <section aria-labelledby="pengertian">
            <SectionHeading id="pengertian" title={`Pengertian ${name}`} />
            <div className="flex items-start gap-3 sm:gap-4 p-4 sm:p-6 border-0 border-l-4 border-solid border-ld-violet bg-[linear-gradient(135deg,#e3f2ff_0%,#eef7ff_60%,#f6fbff_100%)]">
              <span className="shrink-0 grid place-items-center w-9 h-9 sm:w-11 sm:h-11 rounded-lg sm:rounded-xl bg-white">
                <GlassBookIcon size={28} className="w-6 h-6 sm:w-7 sm:h-7" />
              </span>
              <p className="m-0 text-base sm:text-[17px] leading-relaxed text-ld-onyx">{term.short}</p>
            </div>
            <div className="mt-5 flex flex-col gap-4">
              {term.body.map((p) => (
                <p key={p.slice(0, 40)} className="m-0 text-[15px] sm:text-base leading-[1.75] text-ld-graphite">{p}</p>
              ))}
            </div>
          </section>

          {term.why?.length ? (
            <section aria-labelledby="kenapa-penting">
              <SectionHeading id="kenapa-penting" title={`Kenapa ${name} penting`} />
              <ul className="m-0 p-0 list-none grid gap-3">
                {term.why.map((w) => (
                  <li key={w} className="flex items-start gap-3 p-4 rounded-xl border border-ld-frost bg-white">
                    <GlassCheckIcon size={24} className="shrink-0" />
                    <span className="text-[15px] leading-relaxed text-ld-graphite">{w}</span>
                  </li>
                ))}
              </ul>
            </section>
          ) : null}

          {term.steps?.length ? (
            <section aria-labelledby="cara">
              <SectionHeading id="cara" title={stepsTitle} />
              <ol className="m-0 p-0 list-none flex flex-col">
                {term.steps.map((st, i) => (
                  <li key={st.title} className="relative flex gap-4 pb-6 last:pb-0">
                    {i < term.steps!.length - 1 && <span aria-hidden="true" className="absolute left-[15px] top-9 bottom-1 w-px bg-ld-frost" />}
                    <span className="relative shrink-0 grid place-items-center w-8 h-8 rounded-full bg-ld-lilac text-[13px] font-semibold text-[#1576d6] tabular-nums">{i + 1}</span>
                    <div className="min-w-0 pt-1">
                      <h3 className="m-0 text-[15px] sm:text-base font-semibold text-ld-onyx">{st.title}</h3>
                      <p className="m-0 mt-1 text-[15px] leading-[1.7] text-ld-graphite">{st.detail}</p>
                    </div>
                  </li>
                ))}
              </ol>
            </section>
          ) : null}

          <LearnCta topic={name} projectId={term.practice} page="glossary" from={term.slug} />

          {term.example && (
            <section aria-labelledby="contoh">
              <SectionHeading id="contoh" title="Contoh" hint="Bagaimana istilah ini muncul di pekerjaan sehari-hari." />
              <div className="flex items-start gap-4 p-5 sm:p-6 rounded-xl border border-ld-frost bg-white">
                <GlassBulbIcon size={32} className="shrink-0" />
                <p className="m-0 text-[15px] sm:text-base leading-[1.75] text-ld-graphite">{term.example}</p>
              </div>
            </section>
          )}

          {term.mistakes?.length ? (
            <section aria-labelledby="kesalahan">
              <SectionHeading id="kesalahan" title="Kesalahan umum" hint="Yang sering terjadi, termasuk di jawaban interview." />
              <ul className="m-0 p-0 list-none flex flex-col gap-2.5">
                {term.mistakes.map((m) => (
                  <li key={m} className="flex items-start gap-3 px-4 py-3 rounded-xl border border-amber-100 bg-amber-50/50">
                    <GlassAlertIcon size={22} hue={AMBER_HUE} className="shrink-0" />
                    <span className="text-[15px] leading-snug text-ld-graphite">{m}</span>
                  </li>
                ))}
              </ul>
            </section>
          ) : null}

          {term.compare && (
            <section aria-labelledby="perbandingan">
              <SectionHeading id="perbandingan" title={compareTitle(term)} />
              {/* table from sm; stacked rows on phones */}
              <div className="hidden sm:block rounded-xl border border-ld-frost bg-white overflow-hidden">
                <table className="w-full border-collapse text-[14px]">
                  <thead>
                    <tr className="text-left bg-ld-cloud">
                      <th scope="col" className="w-[22%] px-4 py-3 text-[12px] font-semibold uppercase tracking-wider text-ld-steel">Aspek</th>
                      <th scope="col" className="px-4 py-3 font-semibold text-ld-onyx">{name}</th>
                      <th scope="col" className="px-4 py-3 font-semibold text-ld-onyx">
                        {term.compare.slug
                          ? <Link to={glossaryTermPath(term.compare.slug)} onClick={cta('glossary')} className="text-[#1576d6] no-underline hover:underline">{term.compare.other}</Link>
                          : term.compare.other}
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {term.compare.rows.map((row) => (
                      <tr key={row.aspect} className="border-0 border-t border-solid border-ld-frost align-top">
                        <th scope="row" className="px-4 py-3 text-left font-medium text-ld-slate">{row.aspect}</th>
                        <td className="px-4 py-3 leading-relaxed text-ld-graphite">{row.self}</td>
                        <td className="px-4 py-3 leading-relaxed text-ld-graphite">{row.other}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <div className="sm:hidden flex flex-col gap-3">
                {term.compare.rows.map((row) => (
                  <div key={row.aspect} className="rounded-xl border border-ld-frost bg-white p-4">
                    <p className="m-0 text-[12px] font-semibold uppercase tracking-wider text-ld-steel">{row.aspect}</p>
                    <p className="m-0 mt-2 text-[14px] leading-relaxed text-ld-graphite"><span className="font-semibold text-ld-onyx">{name}:</span> {row.self}</p>
                    <p className="m-0 mt-1.5 text-[14px] leading-relaxed text-ld-graphite"><span className="font-semibold text-ld-onyx">{term.compare!.other}:</span> {row.other}</p>
                  </div>
                ))}
                {term.compare.slug && (
                  <Link to={glossaryTermPath(term.compare.slug)} onClick={cta('glossary')} className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#1576d6] no-underline">
                    Apa itu {term.compare.other}? <ArrowRight size={15} aria-hidden="true" />
                  </Link>
                )}
              </div>
            </section>
          )}

          {questions.length > 0 && (
            <section aria-labelledby="di-interview">
              <SectionHeading id="di-interview" title="Muncul di pertanyaan interview" hint="Latih cara menjelaskan istilah ini dengan contoh jawaban." />
              <QuestionCards
                questions={questions}
                onOpen={(q) => track('reference_cta_clicked', { page: 'glossary', from: term.slug, target: 'interview', question: q.slug })}
              />
            </section>
          )}

          {term.faqs?.length ? (
            <section aria-labelledby="faq">
              <SectionHeading id="faq" title={`Pertanyaan umum tentang ${name}`} />
              <FaqAccordion
                className="!mx-0"
                items={term.faqs.map((f) => ({ q: f.q, a: f.a }))}
                onOpen={(item) => track('faq_opened', { slug: item.q, source: `glossary_${term.slug}` })}
              />
            </section>
          ) : null}

          {hasMore && (
            <section aria-labelledby="pelajari" className="pt-10 border-0 border-t border-solid border-ld-frost">
              <h2 id="pelajari" className="scroll-mt-24 m-0 mb-1 text-lg sm:text-xl font-semibold tracking-[-0.01em] text-ld-graphite">Pelajari lagi</h2>
              <p className="m-0 mb-5 text-[13px] text-ld-slate">Istilah terkait dan materi untuk memperdalam.</p>
              {related.length > 0 && <TermChips terms={related} />}
              {articles.length > 0 && <ArticleCards slugs={term.articles} page="glossary" from={term.slug} className={related.length ? 'mt-4' : ''} />}
            </section>
          )}
          {/* out of the sticky sidebar so the banner + Sesi 1:1 fit a laptop screen */}
          <Link to={GLOSSARY_PATH} className="self-start inline-flex items-center gap-1.5 text-sm font-semibold text-[#1576d6] no-underline hover:underline">
            Lihat semua istilah QA <ArrowRight size={15} aria-hidden="true" />
          </Link>
        </article>

        <aside ref={stickyRef} style={stickyStyle} className="lg:sticky self-start flex flex-col gap-4">
          <PracticeCard projectId={term.practice} page="glossary" from={term.slug} />
          <MentorPracticeCard page="glossary" from={term.slug} />
        </aside>
      </div>

      <ReferenceClosing page="glossary" from={term.slug} />
    </div>
  );
};

export default GlossaryTermPage;
