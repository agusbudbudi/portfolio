import React, { useMemo, useRef, useState } from 'react';
import { ArrowRight, BadgeCheck, Building2, ChevronLeft, ChevronRight } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useConfig } from '../../../../hooks/useConfig';
import LoadingState from '../../../../components/common/LoadingState';

const DEFAULT_AVATAR = '/admin/img/default-avatar-mentor.webp';
// Same for every mentor for now (MentorConfig has no quote field yet).
const MENTOR_QUOTE = 'Yang kita bahas adalah cara kerja di tim produk sungguhan, bukan teori dari slide.';

const mentorPlatforms = [
  { key: 'digitalSkola' as const, name: 'Digital Skola', logo: '/admin/img/logo-digitalskola.webp' },
  { key: 'dealls' as const, name: 'Dealls', logo: 'https://i.imgur.com/uRMmt6z.jpeg' },
];

const weekdays = ['monday', 'tuesday', 'wednesday', 'thursday', 'friday'];
const weekend = ['saturday', 'sunday'];

function deriveSchedule(schedule: Record<string, string[]>) {
  const weekdaySlots = weekdays.flatMap(d => schedule[d] ?? []);
  const weekendSlots = weekend.flatMap(d => schedule[d] ?? []);

  const fmt = (slots: string[]) => {
    if (!slots.length) return null;
    const sorted = [...new Set(slots)].sort();
    return `${sorted[0]} - ${sorted[sorted.length - 1]} WIB`;
  };

  return { weekday: fmt(weekdaySlots), weekend: fmt(weekendSlots) };
}

const InfoLabel: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <dt className="m-0 text-[10px] font-semibold uppercase tracking-[0.08em] text-ld-steel">{children}</dt>
);

const SLIDE_GAP = 48; // px between mentor slides

const navBtn =
  'w-11 h-11 rounded-full border border-ld-ash bg-white text-ld-graphite items-center justify-center cursor-pointer transition-colors hover:border-ld-steel disabled:opacity-40 disabled:cursor-default';

// One wide slide per mentor (photo on a soft blue block + details). With more
// than one mentor the slides sit in a scroll-snap slider (swipe on touch,
// arrows + dots elsewhere). Layout follows the "Mentoring Revamp" mockup
// minus the career timeline.
const MentorProfileSection: React.FC = () => {
  const { config, loading } = useConfig();
  const mentors = config?.mentors ?? [];
  const isSlider = mentors.length > 1;
  const trackRef = useRef<HTMLDivElement>(null);
  const [active, setActive] = useState(0);

  const topicLabelMap = useMemo(
    () => Object.fromEntries((config?.topics ?? []).map(topic => [topic.id, topic.label])),
    [config]
  );

  const goTo = (i: number) => {
    const el = trackRef.current;
    if (!el) return;
    const idx = Math.max(0, Math.min(mentors.length - 1, i));
    const slide = el.children[idx] as HTMLElement | undefined;
    if (slide) el.scrollTo({ left: slide.offsetLeft - el.offsetLeft, behavior: 'smooth' });
  };
  // Slides are full width plus a gap, so the active one is the nearest step.
  const onScroll = () => {
    const el = trackRef.current;
    const first = el?.children[0] as HTMLElement | undefined;
    if (el && first) setActive(Math.round(el.scrollLeft / (first.offsetWidth + SLIDE_GAP)));
  };

  return (
    <section id="mentor" className="scroll-mt-16 py-12 md:py-24 bg-ld-canvas font-ld-sans">
      <div className="max-w-[1200px] mx-auto px-4 sm:px-6">
        {/* Visually hidden: the mentor card speaks for itself, but the section
            keeps its H2 (heading outline for screen readers and crawlers). */}
        <div className="sr-only">
          <h2>Belajar Langsung dari Praktisi</h2>
          <p>Bukan instruktur generik. Mentor adalah QA Engineer aktif yang masih bekerja di industri.</p>
        </div>

        {loading && <LoadingState className="py-16" />}

        {!loading && mentors.length > 0 && (
          <div
            ref={trackRef}
            onScroll={isSlider ? onScroll : undefined}
            style={isSlider ? { gap: SLIDE_GAP } : undefined}
            className={isSlider ? 'relative flex overflow-x-auto overflow-y-hidden snap-x snap-mandatory scroll-smooth scrollbar-none' : ''}
          >
            {mentors.map((mentor, index) => {
              const sched = deriveSchedule(mentor.schedule);
              const workExperience = mentor.workExperience ?? [];
              const activePlatforms = mentorPlatforms.filter(p => mentor.platforms?.[p.key]);

              return (
                <article
                  key={mentor.id}
                  aria-roledescription={isSlider ? 'slide' : undefined}
                  aria-label={isSlider ? `${index + 1} dari ${mentors.length}: ${mentor.name}` : undefined}
                  className={`grid grid-cols-1 lg:grid-cols-[360px_minmax(0,1fr)] gap-10 lg:gap-16 items-center ${isSlider ? 'w-full shrink-0 snap-start pb-6' : ''}`}
                >
                  {/* left: photo on an offset blue block, platforms under it */}
                  <div className="w-full max-w-[300px] sm:max-w-[360px] mx-auto lg:mx-0">
                    <div className="relative">
                      <div className="absolute inset-0 translate-x-5 translate-y-5 rounded-2xl bg-ld-lilac" aria-hidden="true" />
                      <img
                        src={mentor.avatar || DEFAULT_AVATAR}
                        alt={mentor.name}
                        loading="lazy"
                        decoding="async"
                        onError={(e) => { if (!e.currentTarget.src.endsWith(DEFAULT_AVATAR)) e.currentTarget.src = DEFAULT_AVATAR; }}
                        className="relative w-full aspect-square object-cover object-top rounded-2xl bg-white shadow-[0_0_0_1px_rgba(39,40,53,0.08)]"
                      />
                      {/* verified badge pinned to the photo's bottom-right corner */}
                      {mentor.verificationStatus === 'verified' && (
                        <div className="absolute right-3 bottom-3 inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-white border-2 border-blue-600 shadow-[2px_2px_0_0_#2563eb]">
                          <BadgeCheck size={14} className="text-blue-500" fill="currentColor" stroke="white" />
                          <span className="text-[11px] font-medium text-ld-graphite">Verified by</span>
                          <img src="/shared/img/mentor-logo-96.webp" alt="Mentor.QA" width={12} height={12} loading="lazy" decoding="async" className="w-3 h-3 object-contain" />
                          <span className="text-[11px] font-semibold text-ld-graphite">Mentor<span className="text-ld-violet">.QA</span></span>
                        </div>
                      )}
                    </div>

                    {activePlatforms.length > 0 && (
                      <div className="mt-10 flex items-center flex-wrap gap-x-3 gap-y-1.5">
                        <span className="text-sm font-medium text-ld-graphite">Aktif mentoring di</span>
                        {activePlatforms.map(p => (
                          <img key={p.key} src={p.logo} alt={p.name} loading="lazy" decoding="async" className="h-5 w-auto object-contain" />
                        ))}
                      </div>
                    )}
                  </div>

                  <div className="min-w-0">
                    <blockquote className="m-0 font-semibold text-2xl sm:text-[34px] leading-[1.2] tracking-[-0.02em] text-ld-onyx text-balance">
                      “{MENTOR_QUOTE}”
                    </blockquote>
                    <div className="mt-5 flex flex-wrap items-baseline gap-x-3 gap-y-1">
                      <h3 className="m-0 text-lg font-semibold text-ld-onyx">{mentor.name}</h3>
                      {mentor.bio && <p className="m-0 text-base text-ld-slate">{mentor.bio}</p>}
                    </div>

                    <p className="m-0 mt-4 text-sm leading-relaxed text-ld-graphite">
                      <span className="font-semibold text-ld-onyx">Area keahlian: </span>
                      {mentor.expertise.slice(0, 3).map(id => topicLabelMap[id] ?? id).join(', ')}
                      {mentor.expertise.length > 3 && (
                        <span className="text-ld-slate">, +{mentor.expertise.length - 3} lainnya</span>
                      )}
                    </p>

                    {/* work history + schedule: one bordered row, two cells */}
                    <dl
                      className={`m-0 mt-6 rounded-xl border border-ld-frost overflow-hidden grid grid-cols-1 divide-y divide-ld-frost ${
                        workExperience.length > 0 ? 'sm:grid-cols-2 sm:divide-y-0 sm:divide-x' : ''
                      }`}
                    >
                      {workExperience.length > 0 && (
                        <div className="px-3.5 py-2.5">
                          <InfoLabel>Pernah bekerja di</InfoLabel>
                          <dd className="m-0 mt-2 flex flex-wrap items-center gap-2">
                            {workExperience.map(entry => (
                              entry.companyLogo ? (
                                <img
                                  key={entry.id}
                                  src={entry.companyLogo}
                                  alt={entry.company}
                                  title={entry.company}
                                  loading="lazy"
                                  decoding="async"
                                  className="h-8 w-auto rounded-md object-contain"
                                />
                              ) : (
                                <span
                                  key={entry.id}
                                  title={entry.company}
                                  className="h-8 w-8 rounded-md bg-ld-violet flex items-center justify-center"
                                >
                                  <Building2 size={16} className="text-white" />
                                </span>
                              )
                            ))}
                          </dd>
                        </div>
                      )}

                      <div className="px-3.5 py-2.5">
                        <InfoLabel>Jadwal tersedia</InfoLabel>
                        <dd className="m-0 mt-1.5">
                          {sched.weekday && (
                            <p className="m-0 text-xs text-ld-slate">
                              Weekday <span className="font-medium text-ld-graphite">{sched.weekday}</span>
                            </p>
                          )}
                          {sched.weekend && (
                            <p className="m-0 mt-0.5 text-xs text-ld-slate">
                              Weekend <span className="font-medium text-ld-graphite">{sched.weekend}</span>
                            </p>
                          )}
                          {!sched.weekday && !sched.weekend && (
                            <p className="m-0 text-xs text-ld-slate italic">Belum ada jadwal yang tersedia</p>
                          )}
                        </dd>
                      </div>
                    </dl>

                    <div className="mt-8 flex flex-col sm:flex-row sm:items-center gap-3 sm:gap-6">
                      <Link
                        to="/mentoring/booking"
                        className="inline-flex items-center justify-center gap-2 px-6 py-3 bg-ld-violet text-white text-sm font-semibold rounded-lg no-underline hover:bg-[#1f87e6] transition-colors"
                      >
                        Booking sesi dengan {mentor.name.split(' ')[0]}
                        <ArrowRight size={16} />
                      </Link>
                      <Link
                        to={`/mentor/${mentor.id}`}
                        className="inline-flex items-center justify-center min-h-11 text-sm font-semibold text-ld-violet no-underline hover:text-[#1f87e6] hover:underline underline-offset-4"
                      >
                        Lihat profil lengkap
                      </Link>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}

        {!loading && isSlider && (
          <div className="mt-6 flex items-center justify-center gap-3">
            <button type="button" className={`${navBtn} hidden sm:flex`} onClick={() => goTo(active - 1)} disabled={active === 0} aria-label="Mentor sebelumnya">
              <ChevronLeft size={18} />
            </button>
            <div className="flex items-center gap-1" aria-label="Pilih mentor">
            {mentors.map((mentor, i) => (
              <button
                key={mentor.id}
                type="button"
                onClick={() => goTo(i)}
                aria-label={`Lihat ${mentor.name}`}
                aria-current={i === active ? 'true' : undefined}
                className="w-8 h-8 flex items-center justify-center bg-transparent border-none cursor-pointer"
              >
                <span className={`block h-2 rounded-full transition-all duration-300 ${i === active ? 'w-6 bg-ld-violet' : 'w-2 bg-ld-ash'}`} />
              </button>
            ))}
            </div>
            <button type="button" className={`${navBtn} hidden sm:flex`} onClick={() => goTo(active + 1)} disabled={active === mentors.length - 1} aria-label="Mentor berikutnya">
              <ChevronRight size={18} />
            </button>
          </div>
        )}
      </div>
    </section>
  );
};

export default MentorProfileSection;
