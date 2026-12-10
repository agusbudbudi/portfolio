import React from 'react';
import { C } from '../../../../components/illustration/illustrationKit';

// Fee banner illustration on the booking confirmation: a wallet passing a
// coin, with a heart above it: paying the mentor directly is support for
// their time and knowledge. Brand palette only (docs/DESIGN.md). Decorative.
const SupportMentorIllustration: React.FC<{ className?: string }> = ({ className }) => (
  <svg viewBox="0 0 72 64" className={className} aria-hidden="true" fill="none">
    {/* heart */}
    <path
      d="M46 6.5c-1.9-2-5-2-6.9 0l-.6.6-.6-.6c-1.9-2-5-2-6.9 0-1.9 2-1.9 5.2 0 7.2l7.5 7.8 7.5-7.8c1.9-2 1.9-5.2 0-7.2z"
      fill={C.blue}
    />
    <path d="M33.6 9.2c.5-1 1.4-1.6 2.4-1.7" stroke={C.white} strokeWidth="1.4" strokeLinecap="round" opacity="0.8" />
    {/* sparkles */}
    <path d="M58 14v5M55.5 16.5h5" stroke={C.wash} strokeWidth="2" strokeLinecap="round" />
    <circle cx="16" cy="16" r="2" fill={C.wash} />
    {/* wallet */}
    <rect x="10" y="26" width="46" height="32" rx="6" fill={C.white} stroke={C.graphite} strokeWidth="2" />
    <path d="M10 33h40a6 6 0 0 1 6 6" stroke={C.graphite} strokeWidth="2" />
    <rect x="40" y="38" width="20" height="12" rx="4" fill={C.whisper} stroke={C.graphite} strokeWidth="2" />
    <circle cx="47" cy="44" r="2" fill={C.graphite} />
    {/* coin going in */}
    <circle cx="26" cy="27" r="8.5" fill={C.blue} stroke={C.graphite} strokeWidth="2" />
    <circle cx="26" cy="27" r="5" stroke={C.white} strokeWidth="1.4" opacity="0.7" />
    <path d="M26 24v6" stroke={C.white} strokeWidth="1.8" strokeLinecap="round" />
  </svg>
);

export default SupportMentorIllustration;
