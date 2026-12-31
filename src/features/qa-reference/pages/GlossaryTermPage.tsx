import React from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { GlassBookIcon, GlassBulbIcon } from '../../../components/illustration/GlassProgramIcons';
import Seo from '../../../components/common/Seo';
import NotFoundState from '../../../components/common/NotFoundState';
import { track } from '../../../lib/analytics';
import { GLOSSARY_CATEGORY_LABEL, findGlossaryTerm } from '../data/glossary';
import {
  GLOSSARY_PATH, articleLinks, glossaryTermJsonLd, glossaryTermPath, glossaryTermSeo, questionsForTerm, relatedTerms,
} from '../data/referenceSeo';
import {
  ArticleCards, Breadcrumb, JumpNav, PracticeCard, QuestionCards, ReferenceClosing, SectionHeading, TermChips,
} from '../components/ReferenceUi';
import { GlossaryCategoryIcon } from '../components/CategoryIcon';

// /glosarium-qa/:slug: one term, same reading order as the interview pages:
// definition first (featured snippet) + explanation → example → interview
// questions that use it → further reading. Section headings + a jump row.

const GlossaryTermPage: React.FC = () => {
  const { slug = '' } = useParams();
  const term = findGlossaryTerm(slug);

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

  const jumps = [
    { id: 'pengertian', label: 'Pengertian' },
    ...(term.example ? [{ id: 'contoh', label: 'Contoh' }] : []),
    ...(questions.length ? [{ id: 'di-interview', label: 'Di interview' }] : []),
    ...(hasMore ? [{ id: 'pelajari', label: 'Pelajari lagi' }] : []),
  ];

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

          {term.example && (
            <section aria-labelledby="contoh">
              <SectionHeading id="contoh" title="Contoh" hint="Bagaimana istilah ini muncul di pekerjaan sehari-hari." />
              <div className="flex items-start gap-4 p-5 sm:p-6 rounded-xl border border-ld-frost bg-white">
                <GlassBulbIcon size={32} className="shrink-0" />
                <p className="m-0 text-[15px] sm:text-base leading-[1.75] text-ld-graphite">{term.example}</p>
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

          {hasMore && (
            <section aria-labelledby="pelajari" className="pt-10 border-0 border-t border-solid border-ld-frost">
              <h2 id="pelajari" className="scroll-mt-24 m-0 mb-1 text-lg sm:text-xl font-semibold tracking-[-0.01em] text-ld-graphite">Pelajari lagi</h2>
              <p className="m-0 mb-5 text-[13px] text-ld-slate">Istilah terkait dan materi untuk memperdalam.</p>
              {related.length > 0 && <TermChips terms={related} />}
              {articles.length > 0 && <ArticleCards slugs={term.articles} page="glossary" from={term.slug} className={related.length ? 'mt-4' : ''} />}
            </section>
          )}
        </article>

        <aside className="lg:sticky lg:top-24 self-start flex flex-col gap-4">
          <PracticeCard projectId={term.practice} page="glossary" from={term.slug} />
          <Link
            to={GLOSSARY_PATH}
            className="flex items-center justify-between gap-2 p-4 rounded-xl border border-ld-frost bg-white text-sm font-medium text-ld-graphite no-underline hover:text-ld-violet transition-[border-color,box-shadow] duration-300 hover:border-ld-lavender hover:shadow-[0_8px_20px_-12px_rgba(16,60,120,0.3)]"
          >
            Semua istilah QA <ArrowRight size={15} aria-hidden="true" />
          </Link>
        </aside>
      </div>

      <ReferenceClosing page="glossary" from={term.slug} />
    </div>
  );
};

export default GlossaryTermPage;
