import React, { useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import { STATUS_PRIMARY, STATUS_SECONDARY } from '../../components/common/StatusState';
import TestimonialSentIllustration from '../../components/illustration/TestimonialSentIllustration';

const PHONE_BUTTON = 'max-sm:h-12 max-sm:rounded-xl max-sm:text-base';

/** Thank-you view after the form; actions are pinned to the bottom on phones, like the form's send button. */
const TestimonialSent: React.FC<{ loggedIn: boolean; consent: boolean }> = ({ loggedIn, consent }) => {
  const heading = useRef<HTMLHeadingElement>(null);
  // The form is gone: move focus here so screen readers announce the result.
  useEffect(() => { heading.current?.focus({ preventScroll: true }); }, []);

  return (
    <div className="bg-white bg-[radial-gradient(ellipse_75%_45%_at_50%_0%,rgba(59,158,255,0.06),rgba(201,228,255,0.14)_45%,transparent_80%)] font-ld-sans min-h-svh flex flex-col justify-center">
      <section className="w-full max-w-[560px] mx-auto px-4 sm:px-6 pt-20 pb-44 sm:pt-28 sm:pb-20 text-center">
        <TestimonialSentIllustration className="block w-full max-w-[260px] sm:max-w-[310px] h-auto mx-auto" />
        <h1 ref={heading} tabIndex={-1} className="m-0 mt-6 font-ld-display font-semibold text-2xl sm:text-[30px] leading-tight tracking-[-0.02em] text-ld-onyx text-balance outline-none">
          Terima kasih, testimonimu terkirim
        </h1>
        <p className="m-0 mt-3 mx-auto max-w-[44ch] text-base leading-relaxed text-ld-slate text-pretty">
          {consent
            ? 'Ceritamu membantu kami memperbaiki Mentor.QA, dan membantu calon QA lain yang masih ragu untuk mulai.'
            : 'Ceritamu membantu kami memperbaiki Mentor.QA. Sesuai pilihanmu, hanya tim kami yang membacanya.'}
        </p>
        <div className="fixed inset-x-0 bottom-0 z-40 flex flex-col gap-2.5 border-t border-ld-frost bg-white px-4 pt-3 pb-[max(12px,env(safe-area-inset-bottom))] sm:static sm:mt-8 sm:flex-row sm:justify-center sm:border-none sm:bg-transparent sm:p-0">
          {loggedIn && <Link to="/dashboard" className={`${STATUS_PRIMARY} ${PHONE_BUTTON}`}>Lanjut belajar</Link>}
          <Link to="/courses" className={`${loggedIn ? STATUS_SECONDARY : STATUS_PRIMARY} ${PHONE_BUTTON}`}>Lihat QA Course</Link>
        </div>
      </section>
    </div>
  );
};

export default TestimonialSent;
