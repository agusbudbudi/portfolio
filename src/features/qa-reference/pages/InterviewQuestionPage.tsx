import React from 'react';
import { useParams } from 'react-router-dom';
import {
  GlassAlertIcon, GlassBulbIcon, GlassChatIcon, GlassCheckIcon, GlassSearchIcon,
} from '../../../components/illustration/GlassProgramIcons';
import { AMBER_HUE } from '../../portfolio-review/lib/reviewHues';
import Seo from '../../../components/common/Seo';
import NotFoundState from '../../../components/common/NotFoundState';
import { track } from '../../../lib/analytics';
import { INTERVIEW_CATEGORY_LABEL, findInterviewQuestion } from '../data/interviewQuestions';
import {
  INTERVIEW_PATH, articleLinks, interviewQuestionJsonLd, interviewQuestionPath,
  interviewQuestionSeo, relatedQuestions, relatedTerms,
} from '../data/referenceSeo';
import {
  ArticleCards, Breadcrumb, JumpNav, LevelBadge, MentorPracticeCard, PracticeCard, QuestionCards, ReferenceClosing, SectionHeading,
  TermChips,
} from '../components/ReferenceUi';

// /interview-qa/:slug: one question, ordered for scanning: what the
// interviewer looks for → the points that score (checklist) → a sample answer
// → answers to avoid → further reading. Section headings + a jump row in the
// hero so a reader can skip straight to the part they need.

const CARD = 'rounded-xl border border-ld-frost bg-white';

const InterviewQuestionPage: React.FC = () => {
  const { slug = '' } = useParams();
  const q = findInterviewQuestion(slug);

  if (!q) {
    return (
      <div className="w-full bg-white font-ld-sans px-4 pt-28 pb-20 max-w-xl mx-auto">
        <Seo title="Pertanyaan tidak ditemukan | Interview QA" description="Pertanyaan ini belum ada." path={interviewQuestionPath(slug)} noindex />
        <NotFoundState
          title="Pertanyaan tidak ditemukan"
          description="Pertanyaan ini belum ada. Lihat daftar lengkap pertanyaan interview QA."
          actionTo={INTERVIEW_PATH}
          actionLabel="Buka Interview QA"
        />
      </div>
    );
  }

  const terms = relatedTerms(q.terms);
  const articles = articleLinks(q.articles);
  const others = relatedQuestions(q);
  const minutes = Math.max(1, Math.round([q.intent, ...q.answer, ...q.points, ...q.mistakes].join(' ').split(/\s+/).length / 200));

  const jumps = [
    { id: 'yang-dicari', label: 'Yang dicari' },
    { id: 'poin-dinilai', label: 'Poin yang dinilai' },
    { id: 'contoh-jawaban', label: 'Contoh jawaban' },
    { id: 'hindari', label: 'Hindari' },
    ...(terms.length || articles.length ? [{ id: 'pelajari', label: 'Pelajari lagi' }] : []),
  ];

  return (
    <div className="w-full bg-white font-ld-sans">
      <Seo {...interviewQuestionSeo(q)} jsonLd={interviewQuestionJsonLd(q)} />

      <div className="bg-white bg-[radial-gradient(ellipse_75%_70%_at_50%_100%,rgba(59,158,255,0.06),rgba(201,228,255,0.14)_45%,transparent_80%)]">
        <div className="max-w-[1200px] mx-auto px-4 sm:px-6 pt-24 md:pt-28 pb-10">
          <Breadcrumb items={[{ label: 'Interview QA', to: INTERVIEW_PATH }, { label: INTERVIEW_CATEGORY_LABEL[q.category] }]} />
          <div className="flex flex-wrap items-center gap-2 text-[13px] text-ld-slate">
            <LevelBadge level={q.level} />
            <span aria-hidden="true" className="text-ld-fog">·</span>
            <span>{INTERVIEW_CATEGORY_LABEL[q.category]}</span>
            <span aria-hidden="true" className="text-ld-fog">·</span>
            <span>{minutes} menit baca</span>
          </div>
          <h1 className="m-0 mt-3 font-ld-display font-semibold text-[28px] sm:text-[36px] lg:text-[40px] leading-[1.12] tracking-[-0.025em] text-ld-graphite max-w-3xl">
            {q.question}
          </h1>
          <JumpNav items={jumps} />
        </div>
      </div>

      <div className="max-w-[1200px] mx-auto px-4 sm:px-6 pt-8 md:pt-10 pb-16 md:pb-20 grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_300px] gap-10 lg:gap-14">
        <article className="min-w-0 max-w-3xl flex flex-col gap-12">
          {/* 1. What the interviewer looks for */}
          <section aria-labelledby="yang-dicari">
            <SectionHeading id="yang-dicari" title="Yang dicari pewawancara" />
            <div className="flex items-start gap-3 sm:gap-4 p-4 sm:p-6 border-0 border-l-4 border-solid border-ld-violet bg-[linear-gradient(135deg,#e3f2ff_0%,#eef7ff_60%,#f6fbff_100%)]">
              <span className="shrink-0 grid place-items-center w-9 h-9 sm:w-11 sm:h-11 rounded-lg sm:rounded-xl bg-white">
                <GlassSearchIcon size={28} className="w-6 h-6 sm:w-7 sm:h-7" />
              </span>
              <p className="m-0 text-base sm:text-[17px] leading-relaxed text-ld-onyx">{q.intent}</p>
            </div>
          </section>

          {/* 2. Points that score: the checklist a skimmer reads first */}
          <section aria-labelledby="poin-dinilai">
            <SectionHeading id="poin-dinilai" title="Poin yang dinilai" hint="Pastikan jawabanmu menyentuh semua poin ini." />
            <ol className="m-0 p-0 list-none grid gap-3 sm:grid-cols-2">
              {q.points.map((p) => (
                <li key={p} className={`${CARD} flex items-start gap-3 p-4`}>
                  <GlassCheckIcon size={24} className="shrink-0" />
                  <span className="text-[15px] font-medium leading-snug text-ld-onyx">{p}</span>
                </li>
              ))}
            </ol>
          </section>

          {/* 3. Sample answer */}
          <section aria-labelledby="contoh-jawaban">
            <SectionHeading id="contoh-jawaban" title="Contoh jawaban" hint="Dari sudut pandang kandidat, siap kamu sesuaikan." />
            <div className={`${CARD} overflow-hidden`}>
              <div className="flex gap-4 px-5 sm:px-6 pt-5 pb-6">
                <GlassChatIcon size={32} className="shrink-0 hidden sm:block" />
                <div className="min-w-0 flex flex-col gap-4">
                  {q.answer.map((p) => (
                    <p key={p.slice(0, 40)} className="m-0 text-[15px] sm:text-base leading-[1.75] text-ld-graphite">{p}</p>
                  ))}
                </div>
              </div>
              <div className="flex items-start gap-2.5 px-5 sm:px-6 py-3.5 bg-ld-canvas border-0 border-t border-solid border-ld-frost">
                <GlassBulbIcon size={22} className="shrink-0" />
                <p className="m-0 text-[13px] leading-relaxed text-ld-slate">Ganti dengan pengalamanmu sendiri. Cerita nyata lebih dihargai daripada jawaban hafalan.</p>
              </div>
            </div>
          </section>

          {/* 4. Answers to avoid */}
          <section aria-labelledby="hindari">
            <SectionHeading id="hindari" title="Jawaban yang sebaiknya dihindari" />
            <ul className="m-0 p-0 list-none flex flex-col gap-2.5">
              {q.mistakes.map((m) => (
                <li key={m} className="flex items-start gap-3 px-4 py-3 rounded-xl border border-amber-100 bg-amber-50/50">
                  <GlassAlertIcon size={22} hue={AMBER_HUE} className="shrink-0" />
                  <span className="text-[15px] leading-snug text-ld-graphite">{m}</span>
                </li>
              ))}
            </ul>
          </section>

          {/* Further reading: terms + articles in one block */}
          {(terms.length > 0 || articles.length > 0) && (
            <section aria-labelledby="pelajari" className="pt-10 border-0 border-t border-solid border-ld-frost">
              <h2 id="pelajari" className="scroll-mt-24 m-0 mb-1 text-lg sm:text-xl font-semibold tracking-[-0.01em] text-ld-graphite">Pelajari lagi</h2>
              <p className="m-0 mb-5 text-[13px] text-ld-slate">Istilah dan materi yang dipakai di jawaban ini.</p>
              {terms.length > 0 && <TermChips terms={terms} onOpen={(t) => track('reference_cta_clicked', { page: 'interview', from: q.slug, target: 'glossary', term: t.slug })} />}
              {articles.length > 0 && <ArticleCards slugs={q.articles} page="interview" from={q.slug} className={terms.length ? 'mt-4' : ''} />}
            </section>
          )}

          {others.length > 0 && (
            <section aria-labelledby="pertanyaan-lain">
              <h2 id="pertanyaan-lain" className="m-0 mb-4 text-lg sm:text-xl font-semibold tracking-[-0.01em] text-ld-graphite">Pertanyaan lain</h2>
              <QuestionCards questions={others} />
            </section>
          )}
        </article>

        {/* sticky only when the column fits the viewport (~700px of cards + header) */}
        <aside className="lg:[@media(min-height:820px)]:sticky lg:top-24 self-start flex flex-col gap-4">
          <PracticeCard projectId={q.practice} page="interview" from={q.slug} />
          <MentorPracticeCard page="interview" from={q.slug} />
        </aside>
      </div>

      <ReferenceClosing page="interview" from={q.slug} />
    </div>
  );
};

export default InterviewQuestionPage;
