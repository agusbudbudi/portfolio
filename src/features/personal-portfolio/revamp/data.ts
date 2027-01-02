// Kinds of the ProofIcon illustrations (components/ProofIcon.tsx). Defined here, not in the
// component, so the API (api/_lib/pageImages.ts) can import this file without JSX.
export type ProofIconKind = 'ai-check' | 'timer' | 'automation' | 'bug';
// Copy for the revamped /personal-portfolio. Every number here comes from
// ../data/experience.json. Keep them in sync instead of inventing new ones.

/** Hero status pill ("open to work") and the matching headline greeting line.
 *  `show: false` hides both without losing the copy. */
export const OPEN_TO = { show: false, role: 'Senior QA Engineer', location: 'Jakarta' };
export const CV_URL = '/personal-portfolio/assets/CV_Agus_Budiman_QA_Engineer.pdf';
export const EMAIL = 'agus.buddiman@gmail.com';
export const LINKEDIN_URL = 'https://linkedin.com/in/agus-budiman';
export const GITHUB_URL = 'https://github.com/agusbudbudi';
export const CASE_STUDY_PATH = '/personal-portfolio/case-studies/diri-care-automation';
export const CASE_STUDY_MENTORQA_PATH = '/personal-portfolio/case-studies/mentor-qa-test-strategy';

const CASE_STUDY_DIR = '/personal-portfolio/case-studies';

export interface CaseStudyRef {
  /** Key of the case study content in caseStudies.ts (the Diri Care and Mentor.QA ones have their own pages). */
  slug: string;
  /** "CS-01"…, from the position in CASE_STUDIES: reorder the list and every page follows. */
  code: string;
  title: string;
  path: string;
}

// Reading order of every case study: drives the CS-0n codes, "CS-0n of 0N" and the previous/next links.
// Paths must also be listed in App.tsx, pageSeo.ts, middleware.ts, vercel.json and the sitemap.
export const CASE_STUDIES: CaseStudyRef[] = [
  { slug: 'agentic-qa', title: 'Agentic QA: one AI agent per testing phase, with a human in the loop', path: `${CASE_STUDY_DIR}/agentic-qa` },
  { slug: 'diri-care-automation', title: 'From a 3-hour manual sanity check to a 30-minute automated run', path: CASE_STUDY_PATH },
  { slug: 'mentor-qa-test-strategy', title: 'Mentor.QA: testing a product I own', path: CASE_STUDY_MENTORQA_PATH },
  { slug: 'testgen-qa-workspace', title: 'TestGen: from a test case generator to a QA workspace', path: `${CASE_STUDY_DIR}/testgen-qa-workspace` },
  { slug: 'allure-google-chat-report', title: 'Allure + Google Chat: test results the team actually sees', path: `${CASE_STUDY_DIR}/allure-google-chat-report` },
  { slug: 'splitbill', title: 'SplitBill: money math where every rupiah has to add up', path: `${CASE_STUDY_DIR}/splitbill` },
  { slug: 'gous-studio', title: 'Gous Studio: orders and QRIS payments that survive edge cases', path: `${CASE_STUDY_DIR}/gous-studio` },
].map((c, i) => ({ ...c, code: `CS-${String(i + 1).padStart(2, '0')}` }));

export const caseStudyCode = (slug: string): string => {
  const ref = CASE_STUDIES.find((c) => c.slug === slug);
  if (!ref) throw new Error(`Unknown case study: ${slug}`);
  return ref.code;
};

export const caseStudyPath = (slug: string): string => {
  const ref = CASE_STUDIES.find((c) => c.slug === slug);
  if (!ref) throw new Error(`Unknown case study: ${slug}`);
  return ref.path;
};
export const ABOUT_PATH = '/personal-portfolio/about';

export interface ProofStat {
  icon: ProofIconKind;
  value: string;
  label: string;
  source: string;
}

export const PROOF_STATS: ProofStat[] = [
  { icon: 'ai-check', value: '98%', label: 'AI-drafted test cases accepted in QA review', source: 'Fit Hub agentic QA · 2026' },
  { icon: 'timer', value: '3h → 30m', label: 'Sanity test cycle', source: 'Diri Care · 2023–26' },
  { icon: 'automation', value: '~89%', label: 'Sanity test cases automated', source: 'Diri Care · 2023–26' },
  { icon: 'bug', value: '+15%', label: 'Defect detection rate', source: 'Pegipegi · 2022–23' },
];

export interface ExperienceHighlight {
  period: string;
  role: string;
  company: string;
  logo: string;
  highlight: string;
  /** Shown under the period when a short stint needs a reason (contract, layoff), so it doesn't read as a quit. */
  note?: string;
}

const LOGO_DIR = '/personal-portfolio/img/company';

export const EXPERIENCE: ExperienceHighlight[] = [
  {
    period: 'Aug 2026 – now',
    role: 'QA Engineer',
    company: 'Fit Hub',
    logo: `${LOGO_DIR}/fithub-logo.webp`,
    highlight:
      'Own the full test cycle from grooming to release. Set the risk-based test strategy; build Playwright, WebdriverIO + Appium and API automation, plus agentic QA testing.',
  },
  {
    period: 'Feb 2023 – Aug 2026',
    role: 'QA Engineer',
    company: 'Diri Care',
    logo: `${LOGO_DIR}/diricare-logo.webp`,
    highlight: 'Led QA for web and mobile web. Built the Cypress + Allure framework; sanity cycle 3h → 30m.',
  },
  {
    period: 'Sep 2022 – Jan 2023',
    role: 'Software QA',
    company: 'Pegipegi',
    logo: `${LOGO_DIR}/pegipegi-logo.webp`,
    highlight: 'Raised defect detection by 15% by bringing QA into Agile ceremonies; onboarded new QA hires.',
    note: 'Ended by company layoff',
  },
  {
    period: 'Sep 2021 – Sep 2022',
    role: 'QA Engineer',
    company: 'Traveloka',
    logo: `${LOGO_DIR}/traveloka-logo.webp`,
    note: 'Contract',
    highlight: 'Financial Services domain. Led end-to-end Android and iOS testing, working with SDETs on automation coverage.',
  },
  {
    period: 'Sep 2019 – Sep 2021',
    role: 'Software QA',
    company: 'PT Mitratex Konsultan',
    logo: `${LOGO_DIR}/mitratex-logo.webp`,
    highlight: 'Insurance, banking and edutech platforms. Ran UAT sessions and trained end users.',
  },
];

export interface Artifact {
  kind: 'plan' | 'bug' | 'report';
  title: string;
  description: string;
  /** Section of the Mentor.QA case study holding the real example. */
  anchor: string;
}

export const ARTIFACTS: Artifact[] = [
  {
    kind: 'plan',
    title: 'Test plan',
    description: 'Risks first: what could hurt users, how badly, and the safeguard that catches it.',
    anchor: 'test-plan',
  },
  {
    kind: 'bug',
    title: 'Bug report',
    description: 'Reproducible in one read: steps, evidence, impact and severity.',
    anchor: 'bug-report',
  },
  {
    kind: 'report',
    title: 'Test summary report',
    description: 'Go / no-go in one page: pass rate, open risks, what was not tested.',
    anchor: 'test-summary',
  },
];

export interface Quote {
  text: string;
  name: string;
  context: string;
  linkedin: string;
  photo: string;
}

const PROFILE_DIR = '/personal-portfolio/img/profile';

// Excerpts from ../data/endorsements.json (LinkedIn recommendations).
export const MAIN_QUOTE: Quote = {
  text: 'He is also an excellent communicator and can articulate complex issues to non-technical stakeholders in a clear and concise manner.',
  name: 'Ajuna Kaliantiga',
  context: 'Manager at Pegipegi, managed Agus directly',
  linkedin: 'https://www.linkedin.com/in/ajuna-kaliantiga/',
  photo: `${PROFILE_DIR}/ajuna-profile.webp`,
};

export const SHORT_QUOTES: Quote[] = [
  {
    text: 'His strong analysis skills displayed on the test cases and test plan he made.',
    name: 'Devi Alfiani',
    context: 'Manager at Traveloka',
    linkedin: 'https://www.linkedin.com/in/devialfiani/',
    photo: `${PROFILE_DIR}/devi-profile.webp`,
  },
  {
    text: 'He managed to plan & execute the tests so well that the project could be done timely.',
    name: 'Rizky Ayu Riani Putri',
    context: 'Senior colleague at Mitratex',
    linkedin: 'https://www.linkedin.com/in/rizkyarputri/',
    photo: `${PROFILE_DIR}/rizky-profile.webp`,
  },
];

export interface Tool {
  name: string;
  /** No file yet: the chip shows a monogram until a logo lands in TOOL_DIR. */
  logo?: string;
  /** The logo already spells the name (Cypress, Postman…): show it alone. Square icons get a label. */
  wordmark: boolean;
  /** Extra classes for a logo file that isn't a clean icon (e.g. crop a banner down to its mark). */
  imgClass?: string;
}

const TOOL_DIR = '/personal-portfolio/img/tools';
const tool = (name: string, file: string | null, wordmark: boolean, imgClass?: string): Tool => ({
  name,
  logo: file ? `${TOOL_DIR}/${file}` : undefined,
  wordmark: file ? wordmark : false,
  imgClass,
});

// Logos: the previous Skills & Tools set, plus brand marks from Simple Icons
// (CC0, simple-icons@15.0.0, filled with each brand's hex) and, for Braze and
// Testmo, the files on their own sites. Groups: the old set (no self-rated levels), plus
// the stack behind SplitBill, Mentor.QA and TestGen.
export interface ToolGroup {
  group: string;
  tools: Tool[];
}

// Main: what I use day to day and can go deep on in an interview. Shown open.
// Playwright has no logo file yet (monogram chip): drop playwright-logo.svg in TOOL_DIR and pass it here.
export const TOOLKIT: ToolGroup[] = [
  {
    group: 'Automation',
    tools: [
      tool('Playwright', null, false),
      tool('Cypress', 'cypress-logo.svg', true),
      tool('WebdriverIO', 'webdriver-io-logo.webp', false),
      tool('Appium', 'appium-logo.webp', true),
      tool('Allure Report', 'allure-logo.webp', false),
    ],
  },
  {
    group: 'Languages',
    tools: [
      tool('JavaScript', 'javascript-logo.webp', false),
      tool('TypeScript', 'typescript-logo.svg', false),
      tool('SQL', 'sql-logo.webp', true),
    ],
  },
  {
    group: 'API & performance',
    tools: [
      tool('Postman', 'postman-logo.webp', true),
      tool('REST API', 'rest-api-logo.webp', true),
      tool('JMeter', 'jmeter-logo.webp', true),
    ],
  },
  {
    group: 'Mobile',
    tools: [
      tool('Android', 'android-logo.webp', true),
      // The iOS mark is the word itself.
      tool('iOS', 'ios-logo.svg', true, 'h-7'),
    ],
  },
  {
    group: 'Test management',
    tools: [
      tool('Jira', 'jira-logo.webp', true),
      tool('TestRail', 'testrail-logo.webp', true),
      tool('Testmo', 'testmo-logo.webp', false),
    ],
  },
  {
    group: 'CI & version control',
    tools: [
      tool('Jenkins', 'jenkins-logo.svg', true, 'h-8 max-w-[120px]'),
      tool('Git', 'git-logo.svg', false),
      tool('GitHub', 'github-logo.webp', true),
    ],
  },
  {
    group: 'AI in my workflow',
    tools: [
      tool('Claude Code', 'claude-logo.svg', false),
      tool('OpenAI', 'open-ai-logo.webp', true),
      tool('Gemini', 'googlegemini-logo.svg', false),
    ],
  },
];

// Secondary: used on the job or in my own products. Behind a closed accordion
// so the main list stays scannable.
export const TOOLKIT_MORE: ToolGroup[] = [
  {
    group: 'Debugging',
    tools: [
      // Avatar of the ChromeDevTools GitHub org, the DevTools team's own mark.
      tool('Chrome DevTools', 'chrome-devtools-logo.webp', false, 'rounded'),
      // Square app icon; charles-proxy-logo.webp is the wide banner the old page still uses.
      tool('Charles Proxy', 'charles-proxy-icon.webp', false),
      tool('Proxyman', 'proxyman-logo.webp', false),
      tool('Crashlytics', 'crashlytics-logo.webp', false),
    ],
  },
  {
    group: 'Databases',
    tools: [
      tool('PostgreSQL', 'postgresql-logo.svg', false),
      tool('MySQL', 'mysql-logo.svg', false),
      tool('MongoDB', 'mongodb-logo.svg', false),
      tool('Firestore', 'firebase-logo.svg', false),
      tool('DBeaver', 'dbeaver-logo.webp', true),
    ],
  },
  {
    group: 'Collaboration',
    tools: [
      tool('Confluence', 'confluence-logo.svg', false),
      tool('Adaptavist', 'adaptavist-logo.webp', true),
      tool('Asana', 'asana-logo.webp', true),
      tool('Figma', 'figma-logo-new.svg', false),
    ],
  },
  {
    group: 'Delivery & dev tools',
    tools: [
      tool('GitLab', 'gitlab-logo.webp', true),
      tool('App Center', 'appcenter-logo.webp', false),
      // Wide wordmark with a lot of padding in the file: give it more room.
      tool('Vercel', 'vercel-logo.svg', true, 'h-10 max-w-[96px] -mx-2'),
      tool('Netlify', 'netlify-logo.svg', false),
      tool('Node.js', 'node-js-logo.webp', true),
      tool('VS Code', 'vsc-logo.webp', false),
      tool('Sourcetree', 'sourcetree-logo.webp', true),
    ],
  },
  {
    group: 'Analytics & engagement',
    tools: [
      tool('Google Analytics', 'googleanalytics-logo.svg', false),
      tool('PostHog', 'posthog-logo.svg', false),
      tool('Braze', 'braze-logo.webp', true),
    ],
  },
  {
    group: 'Building products',
    tools: [
      tool('React', 'react-logo.webp', false),
      tool('Next.js', 'nextdotjs-logo.svg', false),
      tool('Tailwind CSS', 'tailwind-logo.webp', false),
    ],
  },
];

export const TEACHING_OFFERS: { title: string; description: string; to: string }[] = [
  { title: '1-on-1 mentoring', description: 'Career, CV and interview prep with a working QA.', to: '/mentoring' },
  { title: 'QA Course', description: 'Free course from zero: manual, automation and API testing.', to: '/courses' },
  { title: 'QA Simulator', description: 'Practise real QA work on a staging app.', to: '/qa-simulator' },
];

export const PROJECTS_PATH = '/personal-portfolio/projects';

/** The four project cards of the home bento, in order (also listed for Googlebot in api/_lib/pageImages.ts). */
export const HOME_PROJECT_IDS = ['agentic-qa', 'cs-01', 'mentorqa', 'testgen'];

export interface StackItem {
  name: string;
  /** Square icon only; wordmark logos read badly at pill size, so those show the name alone. */
  icon?: string;
}

const stack = (name: string, iconFile?: string): StackItem => ({ name, icon: iconFile ? `${TOOL_DIR}/${iconFile}` : undefined });

export interface ProjectLink {
  label: string;
  href: string;
  /** In-app route (react-router) rather than an external site. */
  internal?: boolean;
}

export interface Project {
  id: string;
  kind: 'work' | 'product';
  tag: string;
  title: string;
  summary: string;
  highlights: string[];
  stack: StackItem[];
  /** Old 16:9 text banner, edge to edge in the card's 16:9 media (ProjectMedia). Without one (and no
   *  thumbnail) the card draws a visual: the agent chain, or (default) the Diri Care pipeline. */
  image?: string;
  /** Thumbnail (npm run portfolio:thumbs → <id>-thumb.webp), edge to edge. Takes precedence over `image`. */
  thumbnail?: string;
  visual?: 'agents';
  links: ProjectLink[];
}

// Rewritten for the revamp from ../data/projects.json (whose stacks and
// descriptions went stale) and ../data/experience.json. Unsourced impact
// claims from the old copy were left out.
export const PROJECTS: Project[] = [
  {
    id: 'agentic-qa',
    kind: 'work',
    tag: 'Fit Hub · Agentic AI',
    title: 'Agentic QA',
    summary: 'A system of AI agents, one per STLC phase, from PRD review to the test summary report. Human review on everything that leaves QA, and evals on real features.',
    highlights: [
      '18 agents talking through versioned JSON contracts, with full requirement-to-defect traceability',
      'Autonomy levels per action (suggest, draft, act & notify, autonomous), raised only with eval data',
      '98% of 106 drafted test cases accepted; 80% precision on requirement questions',
    ],
    stack: [stack('TypeScript', 'typescript-logo.svg'), stack('Claude Code', 'claude-logo.svg'), stack('MCP'), stack('Playwright'), stack('Appium')],
    thumbnail: '/personal-portfolio/img/banner/agentic-thumb.webp',
    visual: 'agents',
    links: [{ label: 'Read the case study', href: caseStudyPath('agentic-qa'), internal: true }],
  },
  {
    id: 'cs-01',
    kind: 'work',
    tag: 'Diri Care · Case study',
    title: 'Cypress + Allure automation framework',
    summary: 'Built from scratch to replace a ~3 hour manual sanity pass before every release.',
    highlights: [
      'Sanity cycle cut from ~3 hours to ~30 minutes (~83% faster)',
      '~89% of sanity test cases automated, ~95% pass rate',
      'Weekly sanity runs in CI, results posted to Google Chat',
    ],
    stack: [stack('Cypress'), stack('JavaScript', 'javascript-logo.webp'), stack('Allure', 'allure-logo.webp'), stack('CI/CD')],
    links: [{ label: 'Read the case study', href: CASE_STUDY_PATH, internal: true }],
  },
  {
    id: 'allure-gchat',
    kind: 'work',
    tag: 'Diri Care · QA tooling',
    title: 'Allure + Google Chat report',
    summary: 'Every automated run reports itself in the team chat, so failures get seen without anyone opening CI.',
    highlights: [
      'Automatic Google Chat message when a run finishes',
      'Pass/fail summary right in the message',
      'One click from the message to the full Allure report',
    ],
    stack: [
      stack('Cypress'),
      stack('Allure', 'allure-logo.webp'),
      stack('Google Chat', 'google-chat-logo.webp'),
      stack('Webhooks', 'webhooks-logo.webp'),
    ],
    image: '/personal-portfolio/img/banner/allure-banner.webp',
    links: [{ label: 'Read the case study', href: caseStudyPath('allure-google-chat-report'), internal: true }],
  },
  {
    id: 'testgen',
    kind: 'work',
    tag: 'AI in QA',
    title: 'TestGen: AI test case generator',
    summary: 'Started as an AI test case generator and grew into a QA workspace. Part of the AI-assisted workflow that lifted my productivity by ~25% at Diri Care.',
    highlights: [
      'Test cases from a user story or a Jira URL, in Given-When-Then',
      'AC analyzer, test case review and bug report generator',
      'Test runs, an automation dashboard and Jira QA task creation',
    ],
    stack: [
      stack('React', 'react-logo.webp'),
      stack('TypeScript', 'typescript-logo.svg'),
      stack('OpenAI'),
      stack('MongoDB', 'mongodb-logo.svg'),
      stack('Vercel'),
    ],
    image: '/personal-portfolio/img/banner/testgen-banner.webp',
    thumbnail: '/personal-portfolio/img/banner/testgen-thumb.webp',
    links: [
      { label: 'Read the case study', href: caseStudyPath('testgen-qa-workspace'), internal: true },
      { label: 'Open TestGen', href: 'https://testgen-diri.vercel.app/generate' },
    ],
  },
  {
    id: 'splitbill',
    kind: 'product',
    tag: 'Fintech · PWA',
    title: 'SplitBill',
    summary: 'A bill-splitting app I design, build and test end to end, from requirements to release.',
    highlights: [
      'Split by item, equally, or with proportional tax and service charge',
      'Receipt scanning with Gemini to fill items automatically',
      'Wallet for payment methods, shared savings goals, invoices and money collection',
      'Installable PWA',
    ],
    stack: [
      stack('Next.js', 'nextdotjs-logo.svg'),
      stack('TypeScript', 'typescript-logo.svg'),
      stack('Tailwind CSS', 'tailwind-logo.webp'),
      stack('Gemini', 'googlegemini-logo.svg'),
      stack('MongoDB', 'mongodb-logo.svg'),
      stack('Netlify', 'netlify-logo.svg'),
    ],
    thumbnail: '/personal-portfolio/img/banner/splitbill-thumb.webp',
    image: '/personal-portfolio/img/banner/splitbill-banner.webp',
    links: [
      { label: 'Read the case study', href: caseStudyPath('splitbill'), internal: true },
      { label: 'Open SplitBill', href: 'https://splitbill-alpha.vercel.app/' },
    ],
  },
  {
    id: 'mentorqa',
    kind: 'product',
    tag: 'EdTech platform',
    title: 'Mentor.QA',
    summary: 'The learning platform this portfolio lives on. I own it end to end, including a risk-based test strategy with 185 unit tests.',
    highlights: [
      '1-on-1 mentoring with online booking',
      'Free QA Course and a QA Simulator on a staging app',
      'QA Library articles and a portfolio builder for QA engineers',
    ],
    stack: [
      stack('React', 'react-logo.webp'),
      stack('TypeScript', 'typescript-logo.svg'),
      stack('Tailwind CSS', 'tailwind-logo.webp'),
      stack('Vercel'),
      stack('PostHog', 'posthog-logo.svg'),
    ],
    image: '/shared/img/og/home.png',
    thumbnail: '/personal-portfolio/img/banner/mentorqa-thumb.webp',
    links: [
      { label: 'Read the case study', href: CASE_STUDY_MENTORQA_PATH, internal: true },
      { label: 'Visit Mentor.QA', href: '/', internal: true },
    ],
  },
  {
    id: 'gous-studio',
    kind: 'product',
    tag: 'Side project',
    title: 'Gous Studio',
    summary: 'Company profile, ordering and QRIS payments for a creative studio, with a CMS for the owner.',
    highlights: [
      'Pricelist, ordering and QRIS payment, with a client portal behind a magic link',
      'Payment webhook hardened against partial, repeated and late payments',
      'CMS for orders (kanban and timeline), clients, vouchers and content',
    ],
    stack: [
      stack('React', 'react-logo.webp'),
      stack('TypeScript', 'typescript-logo.svg'),
      stack('Tailwind CSS', 'tailwind-logo.webp'),
      stack('Turso'),
      stack('Vercel'),
    ],
    thumbnail: '/personal-portfolio/img/banner/gousstudio-thumb.webp',
    image: '/personal-portfolio/img/banner/gousstudio-banner.webp',
    links: [
      { label: 'Read the case study', href: caseStudyPath('gous-studio'), internal: true },
      { label: 'Open Gous Studio', href: 'https://gousstudio.vercel.app/' },
    ],
  },
];

export interface Partner {
  name: string;
  href: string;
  /** No logo file yet: the chip shows the name as a wordmark. */
  logo?: string;
}

// Same logos the /mentoring page uses for its mentor platforms.
export const MENTORING_PLATFORMS: Partner[] = [
  { name: 'Dealls', href: 'https://dealls.com', logo: '/admin/img/logo-dealls.webp' },
  { name: 'Digital Skola', href: 'https://digitalskola.com', logo: '/admin/img/logo-digitalskola.webp' },
];

export const COLLABORATIONS: Partner[] = [
  { name: 'Dibimbing', href: 'https://dibimbing.id', logo: '/personal-portfolio/img/company/dibimbing-logo.webp' },
];
