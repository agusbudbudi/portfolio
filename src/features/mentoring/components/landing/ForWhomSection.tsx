import React, { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowRight, Check, X } from 'lucide-react';
import { Link } from 'react-router-dom';
import TabToggle from '../../../../components/common/TabToggle';
import PixelMosaic from '../../../../components/illustration/PixelMosaic';
import { MENTORING_PLANS } from '../../data/pricingPlans';

// "Untuk siapa" (Mentoring Revamp mockup): three learner situations in a tab
// toggle; the panel shows that learner's photo on the left (cut-out on the
// blue-to-white gradient + the pixel mosaic of the /career-path journey cards, cross-fades on tab change; segments without their own photo
// yet fall back to the old before/after image) and, on the right, where they are now, what changes after mentoring
// and the suggested plan (name + price read from MENTORING_PLANS).

type SegmentId = 'starter' | 'upskill' | 'interview';

interface Segment {
  id: SegmentId;
  tab: string;
  who: string;
  title: string;
  now: string[];
  after: string[];
  planName: string;
  /** Transparent cut-out (public/mentoring/img/for-whom/). */
  image: string;
  imageAlt: string;
  /** Height class for the cut-out: each file has a different empty margin
   *  above the head, so each is sized for the same gap under the panel top. */
  imageHeight?: string;
}

const SEGMENTS: Segment[] = [
  {
    id: 'starter',
    tab: 'Mau masuk QA',
    who: 'Fresh graduate · career switcher',
    title: 'Mau masuk ke dunia QA, tapi bingung mulai dari mana.',
    now: ['Belajar sendiri, sering stuck', 'Belum tahu test case yang baik', 'Belum punya portfolio'],
    after: ['Urutan belajar yang jelas', 'Test case pertamamu direview', 'Tahu isi portfolio yang dicari'],
    planName: 'Paket 3 Sesi',
    image: '/mentoring/img/for-whom/starter.webp',
    imageAlt: 'Lulusan baru memegang toga dan CV, bingung memulai karier QA',
    imageHeight: 'h-[104%]',
  },
  {
    id: 'upskill',
    tab: 'Mau naik ke automation',
    who: 'Manual QA · Junior QA',
    title: 'Sudah kerja sebagai QA, mau naik ke API & automation.',
    now: ['Mau mulai API testing atau Cypress', 'Tidak ada yang review script-mu', 'Workflow testing masih manual'],
    after: ['Mulai dari kasus di kerjaanmu', 'Script dan collection direview', 'Rencana belajar automation'],
    planName: 'Single Session',
    image: '/mentoring/img/for-whom/upskill.webp',
    imageAlt: 'QA Engineer menunjukkan hasil automation test di laptop',
    imageHeight: 'h-[106%]',
  },
  {
    id: 'interview',
    tab: 'Mau lolos interview',
    who: 'Siap melamar · mau pindah kerja',
    title: 'Sudah siap melamar, mau lolos interview QA.',
    now: ['Gugup saat technical interview', 'CV dan portfolio kurang menonjol', 'Tidak tahu pertanyaan yang keluar'],
    after: ['Latihan mock interview teknikal', 'CV dan portfolio direview', 'Feedback jawaban interviewmu'],
    planName: 'Interview Preparation',
    image: '/mentoring/img/for-whom/interview.webp',
    imageAlt: 'Kandidat QA berjas membawa CV, siap interview kerja',
    imageHeight: 'h-[98%]',
  },
];

const ForWhomSection: React.FC = () => {
  const [active, setActive] = useState<SegmentId>('starter');
  const seg = SEGMENTS.find((s) => s.id === active) ?? SEGMENTS[0];
  const plan = MENTORING_PLANS.find((p) => p.name === seg.planName);

  return (
    <section id="untuk-siapa" className="scroll-mt-16 py-12 md:py-24 bg-ld-canvas font-ld-sans">
      <div className="max-w-[1200px] mx-auto px-4 sm:px-6">
        <div className="text-center mb-8 sm:mb-14">
          <h2 className="font-semibold text-3xl sm:text-4xl tracking-[-0.02em] text-ld-graphite mb-4">
            Dari Posisimu Sekarang, ke Langkah Berikutnya
          </h2>
          <p className="text-ld-slate max-w-2xl mx-auto text-base leading-relaxed mb-6">
            Pilih kondisi yang paling mirip denganmu dan lihat apa yang berubah setelah mentoring.
          </p>
          <div className="flex sm:justify-center max-w-full overflow-x-auto scrollbar-none">
            <TabToggle
              label="Pilih kondisimu"
              value={active}
              onChange={setActive}
              options={SEGMENTS.map((s) => ({ value: s.id, label: s.tab }))}
            />
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)] rounded-3xl overflow-hidden border border-ld-frost bg-ld-cloud">
          {/* the learner for this tab, cross-fading on change */}
          <div
            className="relative overflow-hidden min-h-[260px] sm:min-h-[320px] lg:min-h-0"
            style={{
              // Brand blue on the left fading to white on the right (into the text panel).
              background: 'linear-gradient(90deg, #9ccbff 0%, #c9e4ff 40%, #e3f2ff 70%, #ffffff 100%)',
            }}
          >
            {/* Pixel mosaics matched to the gradient: white tiles on the blue
                left edge, blue tiles on the white right edge. */}
            <PixelMosaic variant="white" className="absolute bottom-8 left-8 w-[70%] max-w-[260px] -scale-100" />
            <PixelMosaic variant="blue" className="absolute top-8 right-8 w-[45%] max-w-[180px] opacity-50" />
            <AnimatePresence initial={false}>
              <motion.img
                key={seg.id}
                src={seg.image}
                alt={seg.imageAlt}
                loading="lazy"
                decoding="async"
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.35, ease: [0.4, 0, 0.2, 1] }}
                className={`absolute inset-x-0 bottom-0 mx-auto w-auto max-w-none object-contain object-bottom ${seg.imageHeight ?? 'h-[92%]'} ${seg.image ? '' : 'mix-blend-multiply'}`}
              />
            </AnimatePresence>
          </div>

          <div role="tabpanel" aria-label={seg.tab} className="bg-white p-6 sm:p-8 flex flex-col gap-5">
            <div>
              <p className="m-0 mb-1.5 text-[13px] font-semibold text-ld-steel">{seg.who}</p>
              <h3 className="m-0 text-xl sm:text-2xl leading-[1.25] tracking-[-0.02em] font-semibold text-ld-onyx text-balance">
                {seg.title}
              </h3>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="rounded-2xl bg-ld-cloud p-4">
                <p className="m-0 mb-2 text-[13px] font-semibold text-ld-steel">Sekarang</p>
                <ul className="m-0 p-0 list-none flex flex-col gap-2">
                  {seg.now.map((item) => (
                    <li key={item} className="flex gap-2 text-sm leading-snug text-ld-slate">
                      <X size={16} className="mt-0.5 shrink-0 text-ld-fog" aria-hidden="true" />
                      {item}
                    </li>
                  ))}
                </ul>
              </div>
              <div className="rounded-2xl bg-ld-lilac p-4">
                <p className="m-0 mb-2 text-[13px] font-semibold text-ld-violet">Setelah mentoring</p>
                <ul className="m-0 p-0 list-none flex flex-col gap-2">
                  {seg.after.map((item) => (
                    <li key={item} className="flex gap-2 text-sm leading-snug text-ld-onyx">
                      <Check size={16} className="mt-0.5 shrink-0 text-ld-violet" aria-hidden="true" />
                      {item}
                    </li>
                  ))}
                </ul>
              </div>
            </div>

            {plan && (
              <div className="mt-auto flex flex-col sm:flex-row lg:flex-col xl:flex-row sm:items-center lg:items-stretch xl:items-center justify-between gap-4 rounded-2xl border border-ld-ash px-5 py-4">
                <span>
                  <span className="block text-[13px] text-ld-steel">Paket yang disarankan</span>
                  <span className="block mt-0.5 text-lg font-semibold text-ld-onyx">
                    {plan.name} · {plan.price}
                  </span>
                </span>
                <Link
                  to="/mentoring/booking"
                  className="inline-flex items-center justify-center gap-2 px-6 py-3 whitespace-nowrap bg-ld-violet text-white text-sm font-semibold rounded-lg no-underline hover:bg-[#1f87e6] transition-colors"
                >
                  Booking sekarang
                  <ArrowRight size={16} />
                </Link>
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
};

export default ForWhomSection;
