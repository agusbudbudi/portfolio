import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { anchorItemsToPrd, headingMatchesTag, splitPrd } from './prdAnchors';

describe('headingMatchesTag', () => {
  it('matches story ids, words and initials', () => {
    expect(headingMatchesTag('US-01 — Input peserta', 'US-01')).toBe(true);
    expect(headingMatchesTag('US-01 — Input peserta', 'US-02')).toBe(false);
    expect(headingMatchesTag('3. Scope', 'Scope')).toBe(true);
    expect(headingMatchesTag('6. Non-Functional Requirements', 'NFR')).toBe(true);
    expect(headingMatchesTag('7. Analytics', 'Analytics')).toBe(true);
    expect(headingMatchesTag('2. Tujuan & Success Metrics', 'Scope')).toBe(false);
  });
});

describe('splitPrd', () => {
  it('splits at ## and ###, keeps code fences whole', () => {
    const s = splitPrd('Intro\n\n## A\ntext\n```\n## not a heading\n```\n### B\nmore');
    expect(s.map((x) => x.heading)).toEqual(['', 'A', 'B']);
    expect(s[1].markdown).toContain('## not a heading');
  });
});

describe('anchorItemsToPrd on the SplitBill PRD', () => {
  it('places every requirement gap on its PRD section', () => {
    const project = JSON.parse(readFileSync('public/qa-simulator/config/splitbill.json', 'utf8'));
    const keys = JSON.parse(readFileSync('content/qa-simulator/answer-keys/splitbill.json', 'utf8'));
    const { sections, unplaced } = anchorItemsToPrd(project.prd.markdown, keys['ra-gaps'].items);
    expect(unplaced).toEqual([]);
    const byHeading = Object.fromEntries(sections.filter((s) => s.items.length).map((s) => [s.heading.slice(0, 5), s.items.length]));
    expect(byHeading['US-01']).toBe(4);
    expect(sections.find((s) => s.heading.includes('Non-Functional'))?.items.length).toBe(2);
    expect(sections.find((s) => s.heading.includes('Contoh'))?.items.length).toBe(1);
  });

  it('places test cases on the v1.1 addendum section when the addendum follows the PRD', () => {
    const project = JSON.parse(readFileSync('public/qa-simulator/config/splitbill.json', 'utf8'));
    const keys = JSON.parse(readFileSync('content/qa-simulator/answer-keys/splitbill.json', 'utf8'));
    const addendum = project.phases.find((p: { prdAddendum?: unknown }) => p.prdAddendum).prdAddendum.markdown;
    const md = `${project.prd.markdown}\n\n## Addendum v1.1\n\n${addendum}`;
    const { sections, unplaced } = anchorItemsToPrd(md, keys['td-cases'].items);
    expect(unplaced).toEqual([]);
    const tc03 = sections.find((s) => s.items.includes(2));
    expect(tc03?.heading).toContain('Pembagian & pembulatan');
  });
});
