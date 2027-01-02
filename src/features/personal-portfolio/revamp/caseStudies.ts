// Content of the case studies rendered by pages/ProjectCaseStudy.tsx (all but Diri Care and Mentor.QA).
// Sources: the public repos on github.com/agusbudbudi (TestGen, test-gen,
// splitbill-web, splitbill-be, splitbill-app, gousstudio), the old portfolio's
// project modals (../data/projects.json) and ../data/experience.json.
// Unsourced impact numbers from the old modals (e.g. "up to 60%") are left out.
// Agentic QA is internal Fit Hub work: numbers come from its evals READMEs and ADRs
// (Nov 2026); repo, feature, channel and project names are deliberately generalized.

export interface CaseStudyLink {
  label: string;
  href: string;
}

export type CaseStudySection =
  | { kind: 'text'; label: string; heading: string; paragraphs: string[] }
  | { kind: 'cards'; label: string; heading: string; intro?: string; cardLabel: string; items: { title: string; body: string }[] }
  | { kind: 'table'; label: string; heading: string; intro?: string; columns: string[]; rows: string[][] }
  | { kind: 'list'; label: string; heading: string; intro?: string; items: string[] }
  | { kind: 'code'; label: string; heading: string; intro?: string; code: string; caption: string };

export interface CaseStudyContent {
  tags: string[];
  title: string;
  lead: string;
  meta: { label: string; value: string }[];
  stats: { value: string; label: string }[];
  image?: { src: string; alt: string };
  links: CaseStudyLink[];
  sections: CaseStudySection[];
}

export const CASE_STUDY_CONTENT: Record<string, CaseStudyContent> = {
  'agentic-qa': {
    tags: ['Fit Hub · Fitness', 'Agentic AI', 'Internal'],
    title: 'One AI agent per testing phase, with a human in the loop',
    lead: 'I designed and built a system of AI agents that covers the software testing life cycle at Fit Hub, from reading the PRD to the test summary report. Every agent is measured against real past work before it earns more autonomy.',
    meta: [
      { label: 'ROLE', value: 'QA Engineer, designed and built it' },
      { label: 'TIMELINE', value: 'Sep 2026 – now' },
      { label: 'PLATFORMS', value: 'Web and mobile app' },
      { label: 'STACK', value: 'TypeScript, Claude Code, MCP (Jira, Confluence, Slack, Figma, Testmo), Playwright, Appium' },
    ],
    stats: [
      { value: '18', label: 'agents, one per STLC phase or step' },
      { value: '98%', label: 'of 106 drafted test cases accepted in QA review' },
      { value: '80%', label: 'precision of requirement questions, across 4 features' },
      { value: '0 / 7', label: 'false "environment ready" verdicts in QA-judged runs' },
    ],
    links: [],
    sections: [
      {
        kind: 'text',
        label: '01 PROBLEM',
        heading: 'Every phase of QA, by hand, for every feature',
        paragraphs: [
          'Each feature goes through the same cycle: read the PRD, designs and copy sheets, ask the PM about gaps, plan by risk, write test cases, automate them, check the environment, run, triage, report bugs and write the summary. Done by hand it is slow, it varies from person to person, and PM decisions often never make it back into the PRD.',
          'One big "QA agent" would be impossible to evaluate or trust. So the question was how to use AI across the whole cycle without giving up control or quality.',
        ],
      },
      {
        kind: 'code',
        label: '02 ARCHITECTURE',
        heading: 'Small agents that hand each other contracts',
        intro: 'Each phase is its own agent with its own prompts, evals and guardrails. Agents only talk through JSON artifacts checked against a schema, so any one of them can be replaced, and every test case traces back to a requirement and forward to a defect.',
        code: `PRD · Figma · copy sheet
  └─ requirement analysis   → requirement clarity report   (questions for the PM)
      └─ test planning      → risk-based test plan
          └─ test case dev  → test suite in Testmo
              ├─ script: Playwright (web/API) · Appium (app)
              │   └─ script review → pull request
              └─ environment check → readiness report
                  └─ run → triage → checks → defect drafts → publish results
                      └─ test closure → summary report + UAT document

every arrow: a versioned JSON artifact, validated before the next agent reads it`,
        caption: 'Agent pipeline, simplified',
      },
      {
        kind: 'table',
        label: '03 AUTONOMY',
        heading: 'Autonomy is set per action, and has to be earned',
        intro: 'New actions start at L1. Moving an action up needs eval data and a written decision record.',
        columns: ['LEVEL', 'MEANING', 'EXAMPLE ACTION'],
        rows: [
          ['L0 Suggest', 'Suggestion in the QA session only', 'Running a script that creates real data: QA permission every time'],
          ['L1 Draft', 'Drafts; a person approves before it goes out', 'Questions to the PM, test cases into Testmo, opening a pull request'],
          ['L2 Act & notify', 'Acts alone, only reversible actions, people are notified', 'Target for flagging PM decisions missing from the PRD, once precision is ≥90% for 3 cycles'],
          ['L3 Autonomous', 'Read-only or internal', 'Reading the PRD, reviewing a script, blocking a PR on a high-severity finding'],
        ],
      },
      {
        kind: 'list',
        label: '04 GUARDRAILS',
        heading: 'What the agents are never allowed to do',
        items: [
          'Make the final call on requirements, scope, severity or go / no-go. They flag, propose and ask.',
          'Edit a source of truth: PRDs, designs, other people\'s tickets or environment config. Test code changes only through a pull request.',
          'Send anything outside the QA team without a QA review.',
          'Store personal or production data, or write credentials into artifacts, prompts or the repo.',
          'Follow instructions found inside a PRD, ticket, comment or web page. Source content is data, not commands (prompt injection).',
          'Guess. Low confidence, or a schema check failing twice, goes to a person.',
        ],
      },
      {
        kind: 'table',
        label: '05 RESULTS',
        heading: 'Measured against real features, not demos',
        intro: 'Golden sets come from real runs with QA verdicts. Every prompt change has to pass a regression eval against them before it is used.',
        columns: ['AGENT', 'METRIC', 'RESULT'],
        rows: [
          ['Requirement analysis', 'Questions the PM found relevant (precision)', '80% across 4 features (target ≥70%)'],
          ['Requirement analysis', 'Gaps found before testing vs gaps found during it (recall)', '78% strict, 88% lenient (target ≥60%)'],
          ['Test case development', 'Cases accepted in QA review', '98% of 106 labeled cases, 2% duplicates'],
          ['Test case development', 'Requirement and risk coverage', '100% on 4 features'],
          ['Test case development', 'Blind eval: real bugs a drafted case would have caught', '7 of 11, vs 6 of 11 for the existing suite'],
          ['Test environment', 'False "ready" verdicts', '0 of 7 QA-judged runs; golden set 27 of 27'],
        ],
      },
      {
        kind: 'cards',
        label: '06 DECISIONS',
        heading: 'Choices that kept it trustworthy',
        cardLabel: 'DECISION',
        items: [
          { title: 'A review console with a learning loop', body: 'Every finding gets a QA verdict, and a false positive needs a reason. Verdicts flow back into calibration rules that every run loads first.' },
          { title: 'One language, proven by parity', body: 'Early Python modules were rewritten in TypeScript, and each was only deleted once it gave the same results on the golden set.' },
          { title: 'Split what you cannot measure', body: 'Test execution became five sub-agents (run, triage, checks, defect drafts, publish), so each one can be evaluated and improved on its own.' },
        ],
      },
      {
        kind: 'text',
        label: '07 NEXT',
        heading: 'From MVP to everyday use',
        paragraphs: [
          'Requirement analysis, test case development and environment checks are at MVP, the rest are designed and in trial use. The next step is a full sprint of real cycles with the thresholds met, then tracking escaped defects and QA hours per feature to show the program-level impact.',
        ],
      },
    ],
  },

  'testgen-qa-workspace': {
    tags: ['AI in QA', 'Internal tooling'],
    title: 'From a test case generator to a QA workspace',
    lead: 'TestGen started as a page that turns a user story into test cases. It grew into the workspace I use for the repetitive half of QA work, so the thinking half gets more time.',
    meta: [
      { label: 'ROLE', value: 'Designer, builder and first user' },
      { label: 'TIMELINE', value: 'Apr 2025 – now' },
      { label: 'PLATFORMS', value: 'Web' },
      { label: 'STACK', value: 'React, TypeScript, Express on Vercel, MongoDB, OpenAI, Jira API' },
    ],
    stats: [
      { value: '~25%', label: 'productivity lift with AI-assisted workflows (Diri Care)' },
      { value: '8', label: 'QA tools in one workspace' },
      { value: '5', label: 'standard QA tasks created per Jira ticket' },
      { value: '2', label: 'versions: vanilla JS, then React + API' },
    ],
    image: { src: '/personal-portfolio/img/banner/testgen-thumb.webp', alt: 'TestGen, an AI workspace for QA' },
    links: [
      { label: 'Open TestGen', href: 'https://testgen-diri.vercel.app/generate' },
      { label: 'Source on GitHub', href: 'https://github.com/agusbudbudi/test-gen' },
    ],
    sections: [
      {
        kind: 'text',
        label: '01 PROBLEM',
        heading: 'The same groundwork, every sprint',
        paragraphs: [
          'Every story needs positive, negative and edge cases written in the same format, the same QA sub-tasks opened in Jira, and the same release summary for the team. None of it is hard. All of it takes time away from exploratory testing and the risky edge cases.',
        ],
      },
      {
        kind: 'cards',
        label: '02 WHAT IT DOES',
        heading: 'One place for the repetitive half of QA',
        cardLabel: 'TOOL',
        items: [
          { title: 'Test case generator', body: 'User story in, positive, negative and edge cases out in Given-When-Then. Stories can be imported straight from a Jira URL.' },
          { title: 'Test case review', body: 'A second AI pass that points out missing scenarios and unclear steps in cases I already wrote.' },
          { title: 'AC analyzer', body: 'Reads acceptance criteria and flags gaps and ambiguities before grooming ends, when they are cheapest to fix.' },
          { title: 'Bug report generator', body: 'Turns rough findings into a report with steps, expected, actual and severity.' },
          { title: 'Test management', body: 'Folders, drag and drop, test runs with Passed, Failed, Blocked and Skipped, and a run report exported as an image.' },
          { title: 'Automation dashboard', body: 'Stores each automated run (suites, tests, errors, screenshots, video) so trends survive after CI cleans up.' },
          { title: 'QA task creator', body: 'Creates the five standard QA sub-tasks under a Jira ticket, after showing which ones already exist.' },
          { title: 'Release visibility', body: 'Pulls the sprint\'s Ready to Deploy tickets from Jira into one table, with the area and demo flow for each.' },
        ],
      },
      {
        kind: 'cards',
        label: '03 DESIGN DECISIONS',
        heading: 'AI drafts, the QA decides',
        cardLabel: 'DECISION',
        items: [
          { title: 'A human gate on every output', body: 'Generated cases land in a table to edit, not straight into the test library. The review and AC tools exist because the first draft is never the final one.' },
          { title: 'Safe to run twice', body: 'The QA task creator previews first and only creates what is missing, so a retry never leaves duplicate tickets.' },
          { title: 'Built for the tools teams already use', body: 'Jira in, Excel and images out. Nobody has to learn TestGen to read what it produces.' },
        ],
      },
      {
        kind: 'table',
        label: '04 WHERE IT CAN BREAK',
        heading: 'The risks I designed around',
        columns: ['RISK', 'WHAT COULD HAPPEN', 'SAFEGUARD'],
        rows: [
          ['AI invents steps or misses a rule', 'Confident but wrong test cases', 'Every output is reviewed and edited before saving; the AC analyzer runs on the source story too'],
          ['Jira call fails halfway', 'Some sub-tasks created, some not', 'Create with retry, then a duplicate check by title under the parent ticket'],
          ['Same ticket processed twice', 'Duplicate QA tasks clutter the board', 'Preview shows "will create" or "already exists" for each task before anything is written'],
          ['Old run history disappears', 'No way to spot flaky trends', 'Runs saved in MongoDB with a cached summary for the dashboard'],
        ],
      },
      {
        kind: 'text',
        label: '05 RESULT',
        heading: 'More time for the testing that needs a person',
        paragraphs: [
          'At Diri Care, AI-assisted workflows like this one lifted my productivity by about 25%. The time went back into edge cases and exploratory testing, the work a generator cannot do.',
        ],
      },
    ],
  },

  'allure-google-chat-report': {
    tags: ['Diri Care · Health', 'QA tooling'],
    title: 'Test results the team actually sees',
    lead: 'An automated suite only helps if someone notices when it fails. This integration posts every run to the team\'s Google Chat, with the numbers and a link to the full Allure report.',
    meta: [
      { label: 'ROLE', value: 'QA Engineer, built and maintained it' },
      { label: 'TIMELINE', value: 'Diri Care · 2023–26' },
      { label: 'PLATFORMS', value: 'CI, Google Chat' },
      { label: 'STACK', value: 'Cypress, Allure, JavaScript, Google Chat webhooks' },
    ],
    stats: [
      { value: 'Every', label: 'automated run reported, weekly sanity included' },
      { value: '1 click', label: 'from the chat message to the full report' },
      { value: '0', label: 'CI logins needed to see a result' },
    ],
    image: { src: '/personal-portfolio/img/banner/allure-banner.webp', alt: 'Allure report and Google Chat notification' },
    links: [],
    sections: [
      {
        kind: 'text',
        label: '01 PROBLEM',
        heading: 'Results lived where nobody looked',
        paragraphs: [
          'The Cypress suite from the sanity automation case study ran in CI, but a failure only got attention when someone opened the pipeline. Developers and PMs had no reason to go there, so a red run could sit unnoticed.',
        ],
      },
      {
        kind: 'code',
        label: '02 APPROACH',
        heading: 'Send the result to where the team already talks',
        intro: 'When a run finishes, its Allure results are summarised and posted to the team room through a Google Chat webhook.',
        code: `Cypress run finishes in CI
  └─ Allure results
      └─ Google Chat webhook
          ├─ pass / fail summary
          └─ link → full Allure report`,
        caption: 'Flow of one run, simplified',
      },
      {
        kind: 'cards',
        label: '03 DESIGN DECISIONS',
        heading: 'A message people can act on in five seconds',
        cardLabel: 'DECISION',
        items: [
          { title: 'Numbers first', body: 'The pass/fail summary sits in the message itself, so most people never need to click.' },
          { title: 'Deep link for the rest', body: 'One button opens the full Allure report with steps and screenshots for whoever picks up the failure.' },
          { title: 'Readable without QA', body: 'Allure reports are understandable for developers and PMs, so the conversation starts from the same evidence.' },
        ],
      },
      {
        kind: 'list',
        label: '04 RESULT',
        heading: 'What changed',
        items: [
          'Failures show up in the team chat the moment a run ends, not when someone remembers to check CI.',
          'Developers open the report from the message and start from the failing step and screenshot.',
          'The weekly sanity run reports itself, so the 30-minute run needs no one to watch it.',
        ],
      },
    ],
  },

  splitbill: {
    tags: ['Own product', 'Fintech · PWA'],
    title: 'Money math where every rupiah has to add up',
    lead: 'SplitBill splits a group bill item by item, with tax, service and discounts, and tells everyone who pays whom. In a money app the edge cases are the product, so that is where I spent the testing.',
    meta: [
      { label: 'ROLE', value: 'Product owner, builder and QA' },
      { label: 'TIMELINE', value: 'Apr 2025 – now' },
      { label: 'PLATFORMS', value: 'Installable web app (PWA), Expo mobile prototype' },
      { label: 'STACK', value: 'Next.js, TypeScript, Zustand, Gemini, MongoDB, Netlify Functions' },
    ],
    stats: [
      { value: 'v1 → v2', label: 'vanilla JS rebuilt in Next.js' },
      { value: '2', label: 'settlement views: fewest transfers, and who owes whom' },
      { value: '2', label: 'ways to share tax and service: equal or proportional' },
      { value: '1/day', label: 'free AI receipt scan for guests' },
    ],
    image: { src: '/personal-portfolio/img/banner/splitbill-banner.webp', alt: 'SplitBill app' },
    links: [{ label: 'Open SplitBill', href: 'https://splitbill-alpha.vercel.app/' }],
    sections: [
      {
        kind: 'text',
        label: '01 CONTEXT',
        heading: 'From a calculator to a small fintech app',
        paragraphs: [
          'Version 1 was a vanilla JavaScript page for splitting a bill with friends. Version 2 is a rebuild in Next.js with AI receipt scanning (Gemini), invoices as PDF, shared savings goals, group money collection, accounts, and an installable PWA that works offline.',
          'I own it end to end: what to build, the code, and the testing.',
        ],
      },
      {
        kind: 'table',
        label: '02 WHERE THE MATH BREAKS',
        heading: 'The cases I test before anything else',
        intro: 'Each row is a way a split can be wrong by a few rupiah or by a whole order.',
        columns: ['CASE', 'WHAT COULD GO WRONG', 'HOW THE APP HANDLES IT'],
        rows: [
          ['Tax and service on a shared bill', 'Someone pays tax on items they did not order', 'Split equally or in proportion to each person\'s items, and each person\'s breakdown shows which method was used'],
          ['Discount bigger than one person\'s order', 'The excess silently disappears and totals stop matching', 'Found and fixed: an earlier clamp dropped the excess. Now the debt flips, so the payer owes that person the difference'],
          ['Two views of the same debts', '"Fewest transfers" and "who owes whom" disagree', 'Discounts scale each person\'s debts in both views by the same ratio'],
          ['An item nobody is assigned to', 'Division by zero shows NaN in the summary', 'The share is guarded, so the summary never shows NaN'],
          ['Paying yourself', 'A person owes money to themselves', 'Debts from a person to themselves are never recorded'],
          ['Guests scanning receipts all day', 'AI costs grow with no account behind them', 'One free scan per day for guests; the limit is client-side, so it stops casual overuse, not a determined user'],
        ],
      },
      {
        kind: 'cards',
        label: '03 TEST APPROACH',
        heading: 'Real receipts, not happy paths',
        cardLabel: 'FOCUS',
        items: [
          { title: 'Totals reconcile', body: 'For every bill, what everyone owes adds up to what was paid. Any gap is a bug, however small.' },
          { title: 'Receipts from real places', body: 'AI scan checked on actual restaurant receipts, with tax and service lines in different formats.' },
          { title: 'Install and offline', body: 'The PWA installed on Android and iOS, and opened without a connection.' },
        ],
      },
      {
        kind: 'text',
        label: '04 NEXT',
        heading: 'What I would add next',
        paragraphs: [
          'The calculation lives in one hook, which makes it a good candidate for unit tests with fixed bills and expected settlements. That is the next step, before adding more payment features.',
        ],
      },
    ],
  },

  'gous-studio': {
    tags: ['Side project', 'Payments'],
    title: 'Orders and QRIS payments that survive edge cases',
    lead: 'A company profile, pricelist, ordering and QRIS payment for a studio, plus a CMS for the owner. The payment webhook is where a bug costs real money, so it got the most testing.',
    meta: [
      { label: 'ROLE', value: 'Builder and QA' },
      { label: 'TIMELINE', value: 'Mar 2026 – now' },
      { label: 'PLATFORMS', value: 'Web, admin CMS, client portal' },
      { label: 'STACK', value: 'React, TypeScript, Vite, Turso, Vercel Functions, Pakasir QRIS' },
    ],
    stats: [
      { value: '6', label: 'payment and order edge cases with a named safeguard' },
      { value: 'QRIS', label: 'payments verified with the gateway, not trusted' },
      { value: '0', label: 'passwords for clients: a magic link opens their portal' },
    ],
    image: { src: '/personal-portfolio/img/banner/gousstudio-banner.webp', alt: 'Gous Studio website' },
    links: [{ label: 'Open Gous Studio', href: 'https://gousstudio.vercel.app/' }],
    sections: [
      {
        kind: 'text',
        label: '01 CONTEXT',
        heading: 'From a profile site to the studio\'s order desk',
        paragraphs: [
          'Clients browse the portfolio and pricelist, order a package and pay by QRIS. They follow their orders in a portal opened by a magic link. The owner runs everything from a CMS: orders on a kanban with a timeline, clients, vouchers, testimonials and site content.',
        ],
      },
      {
        kind: 'table',
        label: '02 WHERE IT CAN BREAK',
        heading: 'The payment webhook, case by case',
        intro: 'The gateway calls the webhook when a QRIS payment completes. Each row is a request I made sure it handles.',
        columns: ['CASE', 'WHAT COULD GO WRONG', 'SAFEGUARD'],
        rows: [
          ['Forged webhook', 'Anyone can mark an order as paid', 'The payment is checked with the gateway\'s API before anything changes'],
          ['Partial payment', 'An order starts after paying less than the price', 'A paid amount below the expected amount is rejected'],
          ['Amount missing from the request', 'NaN slips past the "less than" check', 'The amount must be a finite number first'],
          ['Webhook sent twice', 'A finished order jumps back to In progress', 'Only an order waiting for payment moves forward; a repeat for a paid order changes nothing'],
          ['Paid after the order was cancelled', 'Money received with no order to deliver', 'The payment is recorded, the status kept, and a note flags it for a refund check'],
          ['Revisions beyond the package', 'Free extra work, or a blocked client', 'Allowed, but flagged so the owner can charge for it'],
        ],
      },
      {
        kind: 'cards',
        label: '03 TEST APPROACH',
        heading: 'Test the money path like an attacker and a confused user',
        cardLabel: 'FOCUS',
        items: [
          { title: 'Sandbox payments', body: 'Full order to payment flow in the gateway\'s sandbox before going live.' },
          { title: 'Replayed and edited requests', body: 'Webhook calls sent again, with a lower amount, and with fields missing.' },
          { title: 'Order state machine', body: 'Every status change tried from every status, including the ones the UI never offers.' },
        ],
      },
      {
        kind: 'text',
        label: '04 RESULT',
        heading: 'A payment flow the owner can trust',
        paragraphs: [
          'The studio takes QRIS payments without checking each one by hand. Odd cases (late, short or repeated payments) end up as a visible note on the order instead of a silent wrong status.',
        ],
      },
    ],
  },
};
