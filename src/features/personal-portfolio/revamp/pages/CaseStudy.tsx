import React from 'react';
import { CaseStudyNextBand } from '../components/CaseStudyNav';
import { CaseH2, CaseHero, CaseLabel, CaseSideNav, CaseStats } from '../components/CaseStudyKit';
import { CS_CARD, CS_CARD_LABEL, CS_PRE, CS_ROW_BORDER, CS_TH } from '../caseStudyStyles';
import { caseStudyCode } from '../data';

const META = [
  { label: 'ROLE', value: 'QA Engineer, framework owner' },
  { label: 'TIMELINE', value: 'Feb 2023 – Aug 2026' },
  { label: 'PLATFORMS', value: 'Web and mobile web, Agile/Scrum' },
  { label: 'STACK', value: 'Cypress, JavaScript, Allure, CI, Google Chat webhooks' },
];

const HEADLINE_STATS = [
  { value: '~83%', label: 'faster sanity cycle (3h → 30m)', accent: true },
  { value: '~89%', label: 'of sanity test cases automated', accent: false },
  { value: 'Weekly', label: 'sanity runs in CI, results in Google Chat', accent: false },
  { value: '~25%', label: 'more productive with AI-assisted workflows', accent: false },
];

const DECISIONS = [
  {
    title: 'Start from grooming',
    body: 'Requirement analysis in grooming fed the test plan, so automation covered the flows that matter for regression, functional and end-to-end testing, not just the easy ones.',
  },
  {
    title: 'Cypress + Allure',
    body: 'A Cypress framework built from scratch for the web app, with Allure reports that non-QA teammates can read without help.',
  },
  {
    title: 'Results where people already are',
    body: 'CI runs the sanity suite weekly and posts a pass/fail summary to Google Chat with a link to the full Allure report.',
  },
];

const RESULTS = [
  { metric: 'Sanity cycle', result: '~3 hours manual → ~30 minutes automated' },
  { metric: 'Sanity test cases automated', result: '~89%' },
  { metric: 'Pass rate', result: '~95%' },
  { metric: 'Productivity', result: '~25% up with AI-assisted workflows' },
];

const SECTIONS = ['01 Context', '02 Problem', '03 Approach', '04 Results'];

const CaseStudy: React.FC = () => (
  <article>
    <CaseHero
      slug="diri-care-automation"
      code={caseStudyCode('diri-care-automation')}
      tags={['Diri Care · Health', 'Web automation']}
      title="From a 3-hour manual sanity check to a 30-minute automated run"
      meta={META}
    />

    <div className="max-w-[1200px] mx-auto px-3 sm:px-6 pb-20 sm:pb-24">
      <CaseStats stats={HEADLINE_STATS} />
    </div>

    <div className="max-w-[1200px] mx-auto px-3 sm:px-6 pb-20 sm:pb-24 grid grid-cols-1 lg:grid-cols-[220px_minmax(0,1fr)] gap-12 lg:gap-16">
      <CaseSideNav items={SECTIONS.map((label, i) => ({ id: `cs-${i + 1}`, label }))} />

      <div className="min-w-0 flex flex-col gap-16">
        <section id="cs-1" className="scroll-mt-24 flex flex-col gap-4 max-w-[720px]">
          <CaseLabel>01 CONTEXT</CaseLabel>
          <CaseH2>A health platform shipping every sprint, tested by hand</CaseH2>
          <p className="m-0 text-[17px] leading-[1.7] text-ld-slate">
            Diri Care ships web and mobile web releases in Agile/Scrum sprints. I led QA for both platforms: requirement
            analysis in grooming, test plans, and structured test cases for regression, functional and end-to-end testing.
          </p>
        </section>

        <section id="cs-2" className="scroll-mt-24 flex flex-col gap-4 max-w-[720px]">
          <CaseLabel>02 PROBLEM</CaseLabel>
          <CaseH2>~3 hours of repeat checks before every release</CaseH2>
          <p className="m-0 text-[17px] leading-[1.7] text-ld-slate">
            Each release needed a full manual sanity pass of about three hours across web and mobile web, repeated every
            sprint.
          </p>
        </section>

        <section id="cs-3" className="scroll-mt-24 flex flex-col gap-5">
          <CaseLabel>03 APPROACH</CaseLabel>
          <CaseH2>A framework the whole team could read, run and trust</CaseH2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {DECISIONS.map((d, i) => (
              <div key={d.title} className={CS_CARD}>
                <span className={CS_CARD_LABEL}>Decision {i + 1}</span>
                <span className="text-base font-semibold text-white">{d.title}</span>
                <span className="text-sm leading-relaxed text-ld-slate">{d.body}</span>
              </div>
            ))}
          </div>
          <figure className="m-0 flex flex-col gap-2">
            <pre className={CS_PRE}>
{`cypress/
├── e2e/            # specs grouped by user flow
├── support/        # custom commands, auth helpers
├── fixtures/       # test data
└── reports/        # allure-results → allure-report
ci/                 # weekly sanity schedule
notify/             # Google Chat webhook summary`}
            </pre>
            <figcaption className="text-[13px] text-ld-steel">Simplified project layout</figcaption>
          </figure>
          <img
            src="/personal-portfolio/img/banner/allure-banner.webp"
            alt="Allure report and Google Chat notification"
            loading="lazy"
            decoding="async"
            className="w-full rounded-2xl border border-white/10 block"
          />
        </section>

        <section id="cs-4" className="scroll-mt-24 flex flex-col gap-5">
          <CaseLabel>04 RESULTS</CaseLabel>
          <CaseH2>What changed</CaseH2>
          <div className="pp-card overflow-hidden">
            <table className="w-full border-collapse text-[15px]">
              <thead>
                <tr>
                  <th className={CS_TH}>Metric</th>
                  <th className={CS_TH}>Result</th>
                </tr>
              </thead>
              <tbody>
                {RESULTS.map((r, i) => (
                  <tr key={r.metric}>
                    <td className={`px-5 py-3.5 align-top text-white ${i < RESULTS.length - 1 ? CS_ROW_BORDER : ''}`}>{r.metric}</td>
                    <td className={`px-5 py-3.5 text-[var(--pp-ok-ink)] font-medium ${i < RESULTS.length - 1 ? CS_ROW_BORDER : ''}`}>{r.result}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      </div>
    </div>

    <CaseStudyNextBand slug="diri-care-automation" />
  </article>
);

export default CaseStudy;
