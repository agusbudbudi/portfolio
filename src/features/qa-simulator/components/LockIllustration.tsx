import React, { useId } from 'react';
import { C } from '../../../components/illustration/illustrationKit';
import { Shadow } from '../../../components/illustration/IllustrationParts';

// Static padlock for locked states in the Labs workspace (locked phase,
// portfolio not ready, login prompt): a document with a solid Sky Blue
// padlock and Graphite shackle in front of it. Intentionally still: these
// are blocking states, motion would only distract.
// House style: docs/ILLUSTRATION.md (small object, 120×96).

const LockIllustration: React.FC<{ className?: string }> = ({ className = '' }) => {
  const shadowId = `lk-sh-${useId().replace(/:/g, '')}`;

  return (
    <svg viewBox="0 0 120 96" className={className} fill="none" aria-hidden="true">
      <defs>
        <Shadow id={shadowId} />
      </defs>

      <circle cx="60" cy="48" r="40" fill={C.whisper} />

      {/* the locked document */}
      <g filter={`url(#${shadowId})`}>
        <rect x="30" y="18" width="50" height="62" rx="7" fill={C.white} stroke={C.ash} />
      </g>
      <rect x="38" y="27" width="24" height="4.5" rx="2.25" fill={C.ash} />
      <rect x="38" y="37" width="32" height="3" rx="1.5" fill={C.frost} />
      <rect x="38" y="44" width="26" height="3" rx="1.5" fill={C.frost} />
      <rect x="38" y="51" width="18" height="3" rx="1.5" fill={C.frost} />

      {/* padlock */}
      <path d="M64 52v-9a11 11 0 0 1 22 0v9" stroke={C.graphite} strokeWidth="5.5" strokeLinecap="round" />
      <g filter={`url(#${shadowId})`}>
        <rect x="56" y="49" width="38" height="32" rx="8" fill={C.blue} />
      </g>
      <rect x="56" y="49" width="38" height="8" rx="4" fill={C.white} opacity="0.18" />
      <circle cx="75" cy="62" r="4.3" fill={C.white} />
      <rect x="73.5" y="63" width="3" height="8" rx="1.5" fill={C.white} />
    </svg>
  );
};

export default LockIllustration;
