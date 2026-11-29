import React from 'react';

// Filled green circle with a white check: the "done" mark across the member
// dashboard (lesson/module/phase complete, portfolio complete, booking sent).
// Same props as a lucide icon (size + className) so it can stand in for one.
const SolidCheckIcon: React.FC<{ size?: number; className?: string; 'aria-label'?: string }> = ({ size = 18, className = '', ...rest }) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 24 24"
    className={`shrink-0 ${className}`}
    role={rest['aria-label'] ? 'img' : undefined}
    aria-hidden={rest['aria-label'] ? undefined : true}
    {...rest}
  >
    <circle cx="12" cy="12" r="12" fill="#10b981" />
    <path d="M7 12.4l3.2 3.2L17 8.8" fill="none" stroke="#fff" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

export default SolidCheckIcon;
