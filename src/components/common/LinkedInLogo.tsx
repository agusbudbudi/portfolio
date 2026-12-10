import React from 'react';

// LinkedIn's official "In" logo (brand blue #0A66C2, white "in"), geometry as
// published by LinkedIn (via Simple Icons). A white plate sits under the mark
// so the letters stay white on any background, dark ones included. Keep the
// proportions and colour as-is: LinkedIn's brand rules don't allow
// recolouring or redrawing the logo.

export const LINKEDIN_BLUE = '#0A66C2';

const LinkedInLogo: React.FC<{ size?: number; className?: string; title?: string }> = ({ size = 24, className, title }) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 24 24"
    className={className}
    role={title ? 'img' : undefined}
    aria-hidden={title ? undefined : true}
    aria-label={title}
  >
    <rect x="2" y="2" width="20" height="20" fill="#ffffff" />
    <path
      fill={LINKEDIN_BLUE}
      d="M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 4.892v6.299zM5.337 7.433c-1.144 0-2.063-.926-2.063-2.065 0-1.138.92-2.063 2.063-2.063 1.14 0 2.064.925 2.064 2.063 0 1.139-.925 2.065-2.064 2.065zm1.782 13.019H3.555V9h3.564v11.452zM22.225 0H1.771C.792 0 0 .774 0 1.729v20.542C0 23.227.792 24 1.771 24h20.451C23.2 24 24 23.227 24 22.271V1.729C24 .774 23.2 0 22.222 0h.003z"
    />
  </svg>
);

export default LinkedInLogo;
