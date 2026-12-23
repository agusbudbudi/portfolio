import { describe, expect, it } from 'vitest';
import { simulatorBotHtml, simulatorJsonLd, validSeoProjects, type SimSeoProject } from './simulatorSeo';
import { SIM_FEATURE_CONTENT, SIM_INTERVIEW_QUESTIONS, SIM_PHASE_STEPS, SIM_TASK_CONTENT } from './landingContent';

const project = (over: Partial<SimSeoProject> = {}): SimSeoProject => ({
  id: 'splitbill',
  title: 'Split Bill v2',
  summary: 'Uji fitur bagi tagihan.',
  difficulty: 'beginner',
  estimatedHours: 4,
  phaseTitles: ['Requirement Analysis', 'Test Design', 'Bug Hunting'],
  status: 'available',
  product: 'SplitBill',
  domain: 'Fintech',
  ...over,
});

const PROJECTS = [
  project(),
  project({ id: 'ewallet', title: 'DompetKu', difficulty: 'intermediate', estimatedHours: 6 }),
  project({ id: 'soon', title: 'Belum rilis', status: 'coming-soon' }),
];

const FAQS = [{ question: 'Apakah gratis?', answer: 'Ya, **gratis**. Lihat [FAQ](/faq).' }];

const types = (ld: Record<string, unknown>[]) => ld.map((n) => n['@type']);

describe('simulatorJsonLd', () => {
  it('lists one Course per available project with its own level and workload', () => {
    const [list] = simulatorJsonLd('desc', PROJECTS);
    const items = (list.itemListElement as { item: Record<string, unknown> }[]).map((i) => i.item);
    expect(items.map((c) => c.name)).toEqual(['Split Bill v2', 'DompetKu']);
    expect(items[0].educationalLevel).toBe('Beginner');
    expect(items[1].educationalLevel).toBe('Intermediate');
    expect((items[1].hasCourseInstance as Record<string, unknown>).courseWorkload).toBe('PT6H');
    expect(items[0].url).toBe('https://www.mentorqa.com/qa-simulator/splitbill');
  });

  it('lists what each project teaches from the task list', () => {
    const [list] = simulatorJsonLd('desc', PROJECTS);
    const [split, wallet] = (list.itemListElement as { item: { teaches: string[] } }[]).map((i) => i.item.teaches);
    expect(split).toContain('Requirement Analysis');
    expect(split).not.toContain('API Testing');
    expect(wallet).toContain('API Testing');
  });

  it('emits only the breadcrumb before the index loads', () => {
    expect(types(simulatorJsonLd('desc', []))).toEqual(['BreadcrumbList']);
  });

  it('adds FAQPage only when FAQs are given (the SPA renders its own)', () => {
    expect(types(simulatorJsonLd('desc', PROJECTS))).not.toContain('FAQPage');
    expect(types(simulatorJsonLd('desc', PROJECTS, FAQS))).toContain('FAQPage');
  });
});

describe('simulatorBotHtml', () => {
  const html = simulatorBotHtml('Simulasi kerja QA <gratis>', PROJECTS, FAQS);

  it('has the landing h1 and an escaped description', () => {
    expect(html).toContain('<h1>Simulasi Kerja QA Engineer dengan Project Nyata</h1>');
    expect(html).toContain('Simulasi kerja QA &lt;gratis&gt;');
  });

  it('links every available project and leaves the others out', () => {
    expect(html).toContain('<a href="https://www.mentorqa.com/qa-simulator/splitbill">Split Bill v2</a>');
    expect(html).toContain('DompetKu');
    expect(html).not.toContain('Belum rilis');
  });

  it('carries every task, phase step, feature and interview question the SPA shows', () => {
    for (const t of SIM_TASK_CONTENT) expect(html).toContain(`<h3>${t.title.replace(/&/g, '&amp;')}</h3>`);
    for (const s of SIM_PHASE_STEPS) expect(html).toContain(s.title);
    for (const f of SIM_FEATURE_CONTENT.filter((x) => x.id !== 'review')) expect(html).toContain(f.title);
    for (const q of SIM_INTERVIEW_QUESTIONS) expect(html).toContain(q.question);
  });

  it('renders FAQ answers as plain text, and no FAQ section without FAQs', () => {
    expect(html).toContain('<h3>Apakah gratis?</h3><p>Ya, gratis. Lihat FAQ.</p>');
    expect(simulatorBotHtml('d', PROJECTS)).not.toContain('id="faq"');
  });

  it('shows the Portfolio Review feature only while reviews are open, like the SPA', () => {
    expect(html).not.toContain('Review portfolio oleh mentor');
    expect(simulatorBotHtml('d', PROJECTS, [], { reviewsOpen: true })).toContain('Review portfolio oleh mentor');
  });

  it('skips the project section when the index failed to load', () => {
    expect(simulatorBotHtml('d', [])).not.toContain('id="project"');
  });
});

describe('validSeoProjects', () => {
  it('drops malformed index entries instead of failing the page', () => {
    const good = project();
    const out = validSeoProjects([good, { ...good, id: 'x', phaseTitles: undefined }, { ...good, id: 'y', difficulty: 'expert' }, null, 'nope']);
    expect(out.map((p) => p.id)).toEqual(['splitbill']);
    expect(validSeoProjects(undefined)).toEqual([]);
  });
});
