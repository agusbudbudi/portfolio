import React from 'react';

// Jira's "Bug" issue-type glyph (red tile, white dot), drawn small for the
// simulator's Jira-style bug form. Part of the practice-tool mimicry, so it
// keeps Jira's colour instead of the brand palette. Decorative.
const JiraBugIcon: React.FC<{ size?: number }> = ({ size = 16 }) => (
  <svg width={size} height={size} viewBox="0 0 16 16" aria-hidden="true" className="shrink-0">
    <rect width="16" height="16" rx="3" fill="#e2483d" />
    <circle cx="8" cy="8" r="3.5" fill="#fff" />
  </svg>
);

export default JiraBugIcon;
