import React from 'react';
import { VISIBLE_MENTORING_TESTIMONIALS, type MentoringTestimonial } from '../../data/testimonials';

// "Cerita peserta" on /mentoring, full-width band under the mentor section.
// Centered title like the other sections, then a full-width marquee of story
// cards shaped like chat bubbles (before → after the session).
// Renders nothing until there is at least one testimonial (dummy ones are
// dev-only, see data/testimonials.ts).

const StoryCard: React.FC<{ t: MentoringTestimonial }> = ({ t }) => (
  <figure className="m-0 flex h-full flex-col rounded-2xl rounded-bl-md bg-white p-6">
    <blockquote className="m-0 flex flex-col gap-3 text-[15px] leading-relaxed">
      <p className="m-0 text-ld-slate">
        <span className="font-semibold text-ld-graphite">Sebelum: </span>{t.before}
      </p>
      <p className="m-0 text-ld-graphite">
        <span className="font-semibold text-ld-violet">Sesudah: </span>{t.after}
      </p>
    </blockquote>
    <figcaption className="mt-auto flex items-center gap-3 pt-6">
      <span aria-hidden="true" className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-ld-violet text-sm font-semibold text-white">
        {t.name.charAt(0)}
      </span>
      <span>
        <span className="block text-sm font-semibold text-ld-onyx">{t.name}</span>
        <span className="block text-xs text-ld-slate">{t.role} · {t.topic}</span>
      </span>
    </figcaption>
  </figure>
);

const TestimonialsSection: React.FC = () => {
  const items = VISIBLE_MENTORING_TESTIMONIALS;
  if (items.length === 0) return null;
  // Four copies: the track slides by half (two sets), wider than the screen.
  const cards = [0, 1, 2, 3].flatMap((n) => items.map((t) => ({ t, n })));

  return (
    <section id="cerita-peserta" className="scroll-mt-16 py-12 md:py-24 bg-ld-cloud font-ld-sans overflow-hidden">
      <div className="max-w-[1200px] mx-auto px-4 sm:px-6 text-center mb-8 sm:mb-14">
        <h2 className="font-semibold text-3xl sm:text-4xl tracking-[-0.02em] text-ld-graphite mb-4">
          Sebelum dan Sesudah Mentoring
        </h2>
        <p className="text-ld-slate max-w-xl mx-auto text-base leading-relaxed">
          Cerita dari peserta yang membawa masalahnya ke sesi, dan apa yang berubah setelahnya.
        </p>
      </div>

      {/* Full-width looping marquee, faded at both screen edges; holds on hover,
          focus or press. Reduced motion gets a still, swipeable row instead. */}
      <div
        tabIndex={0}
        role="region"
        aria-label="Cerita peserta"
        className="group overflow-hidden motion-reduce:overflow-x-auto [mask-image:linear-gradient(to_right,transparent,black_6%,black_94%,transparent)]"
      >
        <ul className="m-0 p-0 list-none flex w-max py-2 animate-[marquee_40s_linear_infinite] group-hover:[animation-play-state:paused] group-focus-within:[animation-play-state:paused] group-active:[animation-play-state:paused] motion-reduce:animate-none">
          {cards.map(({ t, n }) => (
            // Margin (not gap) keeps both halves of the track equal, so the
            // loop restarts without a jump. Copies are hidden from screen readers.
            <li
              key={`${n}-${t.name}`}
              aria-hidden={n > 0 || undefined}
              className={`mr-4 w-[300px] sm:w-[360px] shrink-0 ${n > 0 ? 'motion-reduce:hidden' : ''}`}
            >
              <StoryCard t={t} />
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
};

export default TestimonialsSection;
