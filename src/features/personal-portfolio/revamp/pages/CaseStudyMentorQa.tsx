import React from 'react';
import { CaseStudyNextBand } from '../components/CaseStudyNav';
import { CaseH2, CaseHero, CaseLabel, CaseSideNav, CaseStats } from '../components/CaseStudyKit';
import { CS_CARD, CS_CARD_LABEL, CS_PRE, CS_ROW_BORDER, CS_TABLE_WRAP, CS_TH, sentenceLabel } from '../caseStudyStyles';
import { caseStudyCode } from '../data';
import { ArrowUpRight } from 'lucide-react';

// Mentor.QA case study: the product this portfolio lives on. Every fact here comes
// from this repo: the test files, the bookings_slot_unique index in
// api/_lib/turso.ts, and the in-app browser login fixes (commits 3fb6633,
// fe8a9ea). Re-run `npm test` and update TEST_RUN when the suite changes.

const TEST_RUN = { files: 25, tests: 185, failed: 0, duration: '1.4s', date: 'Dec 2026' };

const META = [
  { label: 'ROLE', value: 'Product owner, builder and the only QA' },
  { label: 'TIMELINE', value: 'Feb 2026 – now' },
  { label: 'PLATFORMS', value: 'Web, mobile web, in-app browsers' },
  { label: 'STACK', value: 'React, TypeScript, Vercel Functions, Turso, Vitest, PostHog' },
];

const RISKS = [
  {
    risk: 'Two mentees book the same mentor, date and time',
    impact: 'A paid session the mentor cannot keep',
    safeguard:
      'Unique index on (mentor, date, time) for active bookings, so the database refuses the second one. The wizard hides taken slots and shows a conflict with "Ganti jadwal".',
  },
  {
    risk: 'Two admins save the mentoring config at once',
    impact: 'One edit silently overwrites the other',
    safeguard: 'Compare-and-swap on updated_at. The second save gets a 409 and has to reload.',
  },
  {
    risk: 'A learner claims a certificate without finishing',
    impact: 'Certificates stop meaning anything',
    safeguard: 'Eligibility rules shared by the app and the API, covered by unit tests. The API re-checks before issuing.',
  },
  {
    risk: 'Course lessons unlock out of order, or progress is wrong',
    impact: 'Learners skip ahead or lose their place',
    safeguard: 'Unit tests on lesson locking, checkpoints and the graduation rule.',
  },
  {
    risk: 'Google login fails inside social apps',
    impact: 'Visitors from Threads and Instagram cannot sign in or book',
    safeguard: 'Exploratory testing in the real apps, then unit tests on in-app browser detection. See the bug report below.',
  },
  {
    risk: 'Shared links show the wrong title or image',
    impact: 'Bad first impression on WhatsApp and LinkedIn',
    safeguard: 'Unit tests on the page SEO table.',
  },
];

const HEADLINE_STATS = [
  { value: String(TEST_RUN.tests), label: `unit tests across ${TEST_RUN.files} files` },
  { value: TEST_RUN.duration, label: 'for the whole suite' },
  { value: String(RISKS.length), label: 'risks with a named safeguard' },
  { value: '3', label: 'roles checked on the server' },
];

const LAYERS = [
  {
    title: 'Unit tests on the rules',
    body: 'Vitest on pure logic: lesson locking, course completion, certificate eligibility inputs, form validation, booking deep links, SEO. Fast enough to run on every change.',
  },
  {
    title: 'The database as the last line',
    body: 'Rules that must never break live in the schema, not only in the UI: unique slots, one portfolio per owner, compare-and-swap saves.',
  },
  {
    title: 'Exploratory testing before release',
    body: 'Each feature walked through on phone and desktop, as a guest and logged in, against the risks above.',
  },
  {
    title: 'Watching production',
    body: 'PostHog error tracking catches uncaught errors and failed promises. Funnel events (booking step completed, login prompted) show where people drop off.',
  },
];

const COVERED = ['Course lesson locking and graduation', 'Feedback and course validation', 'Booking deep links', 'Login in in-app browsers', 'Page SEO', 'Email templates and signing'];
const NOT_COVERED = ['End-to-end flows in a browser (booking, login)', 'Visual regression', 'Tests running on every pull request'];

// Ids double as deep links from the home page's "How I work" cards.
const SECTIONS = [
  { id: 'context', label: '01 Context' },
  { id: 'test-plan', label: '02 Test plan' },
  { id: 'strategy', label: '03 Strategy' },
  { id: 'bug-report', label: '04 Bug report' },
  { id: 'test-summary', label: '05 Test summary' },
  { id: 'next', label: '06 Next' },
];

const P: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <p className="m-0 text-[17px] leading-[1.7] text-ld-slate">{children}</p>
);

const BugField: React.FC<{ label: string; children: React.ReactNode }> = ({ label, children }) => (
  <div className="grid grid-cols-1 sm:grid-cols-[120px_minmax(0,1fr)] gap-1 sm:gap-4 px-5 sm:px-6 py-3.5 border-t border-white/[0.07]">
    <span className="text-[13px] text-ld-steel sm:pt-[3px]">{sentenceLabel(label)}</span>
    <div className="text-[15px] leading-relaxed text-white/85">{children}</div>
  </div>
);

const CaseStudyMentorQa: React.FC = () => (
  <article>
    <CaseHero
      slug="mentor-qa-test-strategy"
      code={caseStudyCode('mentor-qa-test-strategy')}
      tags={['Mentor.QA · EdTech', 'Test strategy']}
      title="Testing a product I own, from risk list to release"
      lead="The test plan, a real bug report and the test summary below are from Mentor.QA, so you can see how I work without anything confidential from an employer."
      meta={META}
    />

    <div className="max-w-[1200px] mx-auto px-4 sm:px-6 pb-20 sm:pb-24">
      <CaseStats stats={HEADLINE_STATS} />
    </div>

    <div className="max-w-[1200px] mx-auto px-4 sm:px-6 pb-20 sm:pb-24 grid grid-cols-1 lg:grid-cols-[220px_minmax(0,1fr)] gap-12 lg:gap-16">
      <CaseSideNav items={SECTIONS} />

      <div className="min-w-0 flex flex-col gap-16">
        <section id="context" className="scroll-mt-24 flex flex-col gap-4 max-w-[720px]">
          <CaseLabel>01 CONTEXT</CaseLabel>
          <CaseH2>Real users, real money, one person on the team</CaseH2>
          <P>
            Mentor.QA helps people start a QA career: a free course, a QA Simulator, paid 1-on-1 mentoring with online
            booking, and certificates anyone can verify. People sign in with Google and pay for sessions, so a bug costs
            someone time or money.
          </P>
          <P>
            I am the product owner, the developer and the only QA. I build with Claude Code as a pair programmer; the
            requirements, the test strategy and every release decision are mine.
          </P>
          <a
            href="/"
            className="inline-flex items-center gap-2 text-[15px] font-medium text-[var(--pp-ink)] hover:text-white no-underline w-fit"
          >
            Visit Mentor.QA <ArrowUpRight size={16} />
          </a>
        </section>

        <section id="test-plan" className="scroll-mt-24 flex flex-col gap-5">
          <CaseLabel>02 TEST PLAN · RISK BASED</CaseLabel>
          <CaseH2>Start from what would hurt users most</CaseH2>
          <div className="max-w-[720px]">
            <P>Before testing a feature I list what could go wrong, how bad it would be, and the one safeguard that catches it.</P>
          </div>
          <div className={CS_TABLE_WRAP}>
            <table className="w-full min-w-[720px] border-collapse text-[15px]">
              <thead>
                <tr>
                  {['Risk', 'Impact', 'Safeguard'].map((h) => (
                    <th key={h} className={CS_TH}>
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {RISKS.map((r, i) => {
                  const border = i < RISKS.length - 1 ? CS_ROW_BORDER : '';
                  return (
                    <tr key={r.risk}>
                      <td className={`px-5 py-3.5 align-top font-medium text-white w-[28%] ${border}`}>{r.risk}</td>
                      <td className={`px-5 py-3.5 align-top text-ld-slate w-[24%] ${border}`}>{r.impact}</td>
                      <td className={`px-5 py-3.5 align-top text-ld-slate ${border}`}>{r.safeguard}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>

        <section id="strategy" className="scroll-mt-24 flex flex-col gap-5">
          <CaseLabel>03 STRATEGY</CaseLabel>
          <CaseH2>Four layers, each catching what the others miss</CaseH2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {LAYERS.map((l, i) => (
              <div key={l.title} className={CS_CARD}>
                <span className={CS_CARD_LABEL}>Layer {i + 1}</span>
                <span className="text-base font-semibold text-white">{l.title}</span>
                <span className="text-sm leading-relaxed text-ld-slate">{l.body}</span>
              </div>
            ))}
          </div>
        </section>

        <section id="bug-report" className="scroll-mt-24 flex flex-col gap-5">
          <CaseLabel>04 BUG REPORT · NOV 2026</CaseLabel>
          <CaseH2>Google login does nothing inside the Threads app</CaseH2>
          <div className="pp-card overflow-hidden">
            <div className="px-5 sm:px-6 py-4 flex flex-wrap items-center gap-2.5">
              <span className="px-2 py-0.5 rounded bg-[var(--pp-bad-bg)] text-[var(--pp-bad-ink)] text-xs font-medium">High</span>
              <span className="px-2 py-0.5 rounded bg-white/10 text-ld-slate text-xs">Auth</span>
              <span className="px-2 py-0.5 rounded bg-[var(--pp-ok-bg)] text-[var(--pp-ok-ink)] text-xs">Fixed</span>
            </div>
            <BugField label="ENVIRONMENT">Threads in-app browser on iOS and Android. Instagram and Facebook webviews affected too.</BugField>
            <BugField label="STEPS">
              <ol className="m-0 pl-5 flex flex-col gap-1">
                <li>Open a mentorqa.com link from a Threads post.</li>
                <li>Tap the Google sign-in button.</li>
              </ol>
            </BugField>
            <BugField label="EXPECTED">Google sign-in, then back on the same page, logged in.</BugField>
            <BugField label="ACTUAL">A blank popup opens and never returns. The visitor stays logged out with no message.</BugField>
            <BugField label="IMPACT">Visitors from social posts cannot log in, so they cannot book mentoring or save progress.</BugField>
            <BugField label="ROOT CAUSE">
              The Google sign-in popup cannot report back from inside an app's webview. Google itself does not block sign-in
              there.
            </BugField>
            <BugField label="FIX">
              Detect in-app browsers and use a same-tab redirect to Google instead of the popup, with state and nonce checked
              on return. An "open in your browser" notice stays as a fallback.
            </BugField>
            <BugField label="REGRESSION">
              Unit tests on browser detection: Threads on iOS and Android, Instagram, Facebook, a generic Android WebView, and
              normal Safari and Chrome left alone.
            </BugField>
          </div>
        </section>

        <section id="test-summary" className="scroll-mt-24 flex flex-col gap-5">
          <CaseLabel>{`05 TEST SUMMARY · ${TEST_RUN.date}`}</CaseLabel>
          <CaseH2>Go, with the gaps written down</CaseH2>
          <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] gap-4">
            <pre className={CS_PRE}>
{`$ npm test

 Test Files  ${TEST_RUN.files} passed (${TEST_RUN.files})
      Tests  ${TEST_RUN.tests} passed (${TEST_RUN.tests})
   Failed    ${TEST_RUN.failed}
   Duration  ${TEST_RUN.duration}`}
            </pre>
            <div className="pp-card p-5 sm:p-6 grid grid-cols-1 sm:grid-cols-2 gap-5">
              <div className="flex flex-col gap-2.5">
                <span className="text-[13px] font-medium text-[var(--pp-ok-ink)]">Covered</span>
                <ul className="m-0 pl-4 flex flex-col gap-1.5 text-sm leading-relaxed text-ld-graphite">
                  {COVERED.map((c) => (
                    <li key={c}>{c}</li>
                  ))}
                </ul>
              </div>
              <div className="flex flex-col gap-2.5">
                <span className="text-[13px] font-medium text-[var(--pp-bad-ink)]">Not covered yet</span>
                <ul className="m-0 pl-4 flex flex-col gap-1.5 text-sm leading-relaxed text-ld-graphite">
                  {NOT_COVERED.map((c) => (
                    <li key={c}>{c}</li>
                  ))}
                </ul>
              </div>
            </div>
          </div>
        </section>

        <section id="next" className="scroll-mt-24 flex flex-col gap-4 max-w-[720px]">
          <CaseLabel>06 NEXT</CaseLabel>
          <CaseH2>What I would add next</CaseH2>
          <P>
            The unit tests protect the rules, but nothing yet clicks through the booking and login flows in a real browser.
            Next: Playwright end-to-end tests for those two flows, and running the whole suite on every pull request so a
            red test blocks the merge.
          </P>
        </section>
      </div>
    </div>

    <CaseStudyNextBand slug="mentor-qa-test-strategy" />
  </article>
);

export default CaseStudyMentorQa;
