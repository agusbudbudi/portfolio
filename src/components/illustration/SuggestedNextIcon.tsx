import React from 'react';
import { C } from './illustrationKit';

// "Disarankan berikutnya": a signpost whose blue sign points the way, with a
// small spark. Brand icon style (Graphite outlines, one Sky Blue focal
// element), drawn to stay legible at badge size (14–20px). Decorative.
const SuggestedNextIcon: React.FC<{ size?: number; className?: string }> = ({ size = 16, className }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" className={className} aria-hidden="true">
    <path d="M9 21V4" stroke={C.graphite} strokeWidth="1.8" strokeLinecap="round" />
    <path d="M6 21h6" stroke={C.graphite} strokeWidth="1.8" strokeLinecap="round" />
    <path d="M9 6.5h8.5l3 3-3 3H9z" fill={C.blue} stroke={C.graphite} strokeWidth="1.6" strokeLinejoin="round" />
    <path d="M11.5 9.5h4.5" stroke={C.white} strokeWidth="1.5" strokeLinecap="round" />
    <path d="M4.5 1.8l.9 2 2 .9-2 .9-.9 2-.9-2-2-.9 2-.9z" fill={C.blue} />
  </svg>
);

export default SuggestedNextIcon;
