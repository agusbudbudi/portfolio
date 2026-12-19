import React from 'react';
import { PROJECT_MOCKUPS } from './landing/projectMockupMap';

// A simulator project's phone mockup on its own panel colour, cropped by the
// box (the lower part of the phone runs off the edge). One component for every
// thumbnail: projects drawer, dashboard "Lanjutkan belajar", Review Mentor.
// The box size comes from the caller; the mockup is 164×340 before scaling.

interface Props {
  projectId: string;
  /** Size and layout of the box, e.g. "w-[108px] self-stretch min-h-[104px]". */
  className?: string;
  /** Tailwind scale for the mockup, e.g. "scale-[0.5]" or "scale-[0.42] sm:scale-50". */
  scaleClassName?: string;
  /** Distance of the phone's top from the box top, e.g. "top-3" or "top-[14%]". */
  topClassName?: string;
  /** Greyed out (unavailable project). */
  dim?: boolean;
  /** Lift the phone a little when the surrounding `.group` is hovered. */
  lift?: boolean;
}

const ProjectPhoneThumb: React.FC<Props> = ({
  projectId, className = 'w-[108px] self-stretch min-h-[104px]', scaleClassName = 'scale-[0.5]', topClassName = 'top-3', dim = false, lift = true,
}) => {
  const mock = PROJECT_MOCKUPS[projectId];
  return (
    <div aria-hidden="true" className={`relative shrink-0 overflow-hidden ${mock && !dim ? mock.bg : 'bg-ld-cloud'} ${className}`}>
      {mock && (
        <div className={`absolute left-1/2 -translate-x-1/2 ${topClassName} ${lift ? 'transition-transform duration-300 ease-out group-hover:-translate-y-1' : ''} ${dim ? 'opacity-60 grayscale' : ''}`}>
          <div className={`${scaleClassName} origin-top`}><mock.Mockup /></div>
        </div>
      )}
    </div>
  );
};

export default ProjectPhoneThumb;
