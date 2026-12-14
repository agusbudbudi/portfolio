import React from 'react';
import { C } from '../../../../../components/illustration/illustrationKit';
import { Frame, QaSimulatorIcon, type IconProps } from '../../../../../components/illustration/ProductIcons';

// Icons for the portfolio editor's section cards, in the brand icon style
// of the dashboard sidebar (ProductIcons): Whisper tile, white shapes with
// Graphite outlines, Ash details, one Sky Blue focal element. 48×48 viewBox,
// decorative (pair with the visible title).

export type SectionIconComponent = React.FC<IconProps>;

const line = { fill: C.white, stroke: C.graphite, strokeWidth: 2, strokeLinejoin: 'round', strokeLinecap: 'round' } as const;
const stroke = { fill: 'none', stroke: C.graphite, strokeWidth: 2, strokeLinejoin: 'round', strokeLinecap: 'round' } as const;

/** Profile: ID card on a lanyard clip, blue avatar. */
const ProfileIcon: SectionIconComponent = (p) => (
  <Frame {...p}>
    <rect x="9" y="13" width="30" height="23" rx="4" {...line} />
    <rect x="20.5" y="9.5" width="7" height="3.5" rx="1.75" fill={C.graphite} />
    <circle cx="17.5" cy="22" r="3.6" fill={C.blue} />
    <path d="M12.3 31.5a5.2 4 0 0 1 10.4 0z" fill={C.blue} />
    <rect x="26" y="19.5" width="9" height="2.4" rx="1.2" fill={C.graphite} />
    <rect x="26" y="24.2" width="7" height="2.2" rx="1.1" fill={C.ash} />
    <rect x="26" y="28.6" width="8" height="2.2" rx="1.1" fill={C.ash} />
  </Frame>
);

/** Work experience: briefcase with a blue clasp. */
const ExperienceIcon: SectionIconComponent = (p) => (
  <Frame {...p}>
    <path d="M19 15v-2.5a2.5 2.5 0 0 1 2.5-2.5h5a2.5 2.5 0 0 1 2.5 2.5V15" {...stroke} />
    <rect x="9" y="15" width="30" height="22" rx="4" {...line} />
    <path d="M10 24.5h10M28 24.5h10" {...stroke} />
    <rect x="20.5" y="21.5" width="7" height="6" rx="1.8" fill={C.blue} />
  </Frame>
);

/** Project: folder holding a blue app screen. */
const ProjectIcon: SectionIconComponent = (p) => (
  <Frame {...p}>
    <path d="M9 16a3 3 0 0 1 3-3h7l3 3.5h14a3 3 0 0 1 3 3V34a3 3 0 0 1-3 3H12a3 3 0 0 1-3-3z" {...line} />
    <rect x="15" y="21.5" width="18" height="11" rx="2.5" fill={C.blue} />
    <rect x="18" y="24.8" width="8" height="2" rx="1" fill={C.white} />
    <rect x="18" y="28.4" width="5" height="2" rx="1" fill={C.white} opacity="0.75" />
  </Frame>
);

/** Skills: three level bars, the strongest in blue. */
const SkillsIcon: SectionIconComponent = (p) => (
  <Frame {...p}>
    <rect x="10" y="12" width="28" height="6.5" rx="3.25" {...line} />
    <rect x="10" y="12" width="21" height="6.5" rx="3.25" fill={C.blue} />
    <rect x="10" y="21" width="28" height="6.5" rx="3.25" {...line} />
    <rect x="11" y="22" width="15" height="4.5" rx="2.25" fill={C.ash} />
    <rect x="10" y="30" width="28" height="6.5" rx="3.25" {...line} />
    <rect x="11" y="31" width="9" height="4.5" rx="2.25" fill={C.ash} />
  </Frame>
);

/** Education: graduation cap with a blue band. */
const EducationIcon: SectionIconComponent = (p) => (
  <Frame {...p}>
    <path d="M16 22.3v5.4c0 2 3.6 3.8 8 3.8s8-1.8 8-3.8v-5.4L24 26z" fill={C.blue} />
    <path d="M24 11L8 18.5 24 26l16-7.5z" {...line} />
    <path d="M38 19.5v8" {...stroke} />
    <circle cx="38" cy="29.5" r="2.2" fill={C.graphite} />
  </Frame>
);

/** Certification: medal on ribbons, blue seal with a tick. */
const CertificationIcon: SectionIconComponent = (p) => (
  <Frame {...p}>
    <path d="M18.5 27L16 38.5l5-2.6 3 3 3-3 5 2.6L29.5 27" {...line} />
    <circle cx="24" cy="20" r="9.5" {...line} />
    <circle cx="24" cy="20" r="5.5" fill={C.blue} />
    <path d="M21.7 20.1l1.6 1.6 3-3.2" fill="none" stroke={C.white} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
  </Frame>
);

/** Endorsement: speech bubble with blue quote marks. */
const EndorsementIcon: SectionIconComponent = (p) => (
  <Frame {...p}>
    <path d="M10 14a4 4 0 0 1 4-4h20a4 4 0 0 1 4 4v12a4 4 0 0 1-4 4H22l-6.5 5.5V30H14a4 4 0 0 1-4-4z" {...line} />
    <path d="M16.5 15.5h5v4.6c0 2.6-1.4 4.3-3.9 5l-.8-1.7c1.3-.6 1.9-1.5 2-2.8h-2.3zM26 15.5h5v4.6c0 2.6-1.4 4.3-3.9 5l-.8-1.7c1.3-.6 1.9-1.5 2-2.8H26z" fill={C.blue} />
  </Frame>
);

/** QA documents: page with a blue verified badge. */
const DeliverablesIcon: SectionIconComponent = (p) => (
  <Frame {...p}>
    <path d="M14 9h13l8 8v18a3 3 0 0 1-3 3H14a3 3 0 0 1-3-3V12a3 3 0 0 1 3-3z" {...line} />
    <path d="M27 9v8h8" {...stroke} />
    <rect x="15" y="21" width="10" height="2.2" rx="1.1" fill={C.graphite} />
    <rect x="15" y="25.6" width="7" height="2.2" rx="1.1" fill={C.ash} />
    <circle cx="34" cy="34" r="6" fill={C.blue} stroke={C.whisper} strokeWidth="2" />
    <path d="M31.6 34.1l1.6 1.6 3-3.2" fill="none" stroke={C.white} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
  </Frame>
);

/** Article: written page and a blue pen. */
const ArticleIcon: SectionIconComponent = (p) => (
  <Frame {...p}>
    <rect x="10" y="9" width="22" height="30" rx="3.5" {...line} />
    <rect x="14" y="14" width="12" height="2.4" rx="1.2" fill={C.graphite} />
    <rect x="14" y="19.4" width="14" height="2.2" rx="1.1" fill={C.ash} />
    <rect x="14" y="24" width="10" height="2.2" rx="1.1" fill={C.ash} />
    <rect x="14" y="28.6" width="12" height="2.2" rx="1.1" fill={C.ash} />
    <path d="M37.4 17.6a2.1 2.1 0 0 1 3 3L29.5 31.5l-4.3 1.3 1.3-4.3z" fill={C.blue} />
  </Frame>
);

/** GitHub: code window, the slash in blue (not the GitHub logo). */
const GithubIcon: SectionIconComponent = (p) => (
  <Frame {...p}>
    <rect x="9" y="11" width="30" height="26" rx="4" {...line} />
    <path d="M9 17.5h30" {...stroke} />
    <circle cx="13.5" cy="14.3" r="1.2" fill={C.ash} />
    <circle cx="17.3" cy="14.3" r="1.2" fill={C.ash} />
    <circle cx="21.1" cy="14.3" r="1.2" fill={C.ash} />
    <path d="M18.5 23l-4 4 4 4M29.5 23l4 4-4 4" {...stroke} />
    <path d="M26.2 21.5l-4.4 11" fill="none" stroke={C.blue} strokeWidth="2.6" strokeLinecap="round" />
  </Frame>
);

/** Contact & CTA: envelope with a blue send button. */
const ContactIcon: SectionIconComponent = (p) => (
  <Frame {...p}>
    <rect x="8" y="12" width="26" height="19" rx="3.5" {...line} />
    <path d="M9.5 14l11.5 8.5L32.5 14" {...stroke} />
    <circle cx="33.5" cy="32" r="7" fill={C.blue} stroke={C.whisper} strokeWidth="2" />
    <path d="M30.3 32h6.2M34 29.4l2.6 2.6-2.6 2.6" fill="none" stroke={C.white} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
  </Frame>
);

/** Work status: calendar with the chosen day in blue. */
const AvailabilityIcon: SectionIconComponent = (p) => (
  <Frame {...p}>
    <rect x="9" y="12" width="30" height="26" rx="4" {...line} />
    <path d="M9 19h30M17 9.5v5M31 9.5v5" {...stroke} />
    <rect x="14" y="23" width="5" height="4" rx="1.2" fill={C.ash} />
    <rect x="21.5" y="23" width="5" height="4" rx="1.2" fill={C.ash} />
    <rect x="29" y="23" width="5" height="4" rx="1.2" fill={C.ash} />
    <rect x="14" y="29.5" width="5" height="4" rx="1.2" fill={C.ash} />
    <rect x="21.5" y="29.5" width="5" height="4" rx="1.2" fill={C.ash} />
    <rect x="28.5" y="28.5" width="6" height="6" rx="1.6" fill={C.blue} />
  </Frame>
);

/** Section order: stacked rows, the moving one in blue, with an up/down arrow. */
const OrderIcon: SectionIconComponent = (p) => (
  <Frame {...p}>
    <rect x="17" y="10" width="22" height="7.5" rx="2.5" {...line} />
    <rect x="17" y="20.25" width="22" height="7.5" rx="2.5" fill={C.blue} />
    <rect x="21" y="23" width="9" height="2" rx="1" fill={C.white} />
    <rect x="17" y="30.5" width="22" height="7.5" rx="2.5" {...line} />
    <path d="M10.5 12v24M8 14.5l2.5-2.5 2.5 2.5M8 33.5l2.5 2.5 2.5-2.5" {...stroke} />
  </Frame>
);

export const SECTION_ICONS = {
  profile: ProfileIcon,
  experience: ExperienceIcon,
  projects: ProjectIcon,
  skills: SkillsIcon,
  education: EducationIcon,
  qaSimulator: QaSimulatorIcon,
  certifications: CertificationIcon,
  endorsements: EndorsementIcon,
  qaDeliverables: DeliverablesIcon,
  articles: ArticleIcon,
  github: GithubIcon,
  contact: ContactIcon,
  availability: AvailabilityIcon,
  order: OrderIcon,
} as const;
