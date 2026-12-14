import { describe, expect, it } from 'vitest';
import type { PortfolioData } from '../types/portfolio';
import {
  EMPTY_PORTFOLIO_DATA, normalizePortfolioForSave, partHasError, partsHaveError, portfolioChecks, withPortfolioDefaults,
} from './portfolioSections';

const base = (patch: Partial<PortfolioData> = {}): PortfolioData => ({
  ...EMPTY_PORTFOLIO_DATA,
  profile: { ...EMPTY_PORTFOLIO_DATA.profile, name: 'Rina', bio: 'QA Engineer' },
  ...patch,
});

describe('partHasError', () => {
  it('profile needs name, bio and a valid slug', () => {
    expect(partHasError('profile', base(), 'rina')).toBe(false);
    expect(partHasError('profile', base(), '')).toBe(true);
    expect(partHasError('profile', base(), 'Not A Slug')).toBe(true);
    expect(partHasError('profile', base({ profile: { ...base().profile, bio: '  ' } }), 'rina')).toBe(true);
  });

  it('experience needs an end date unless current', () => {
    const exp = { id: 'e1', company: 'A', position: 'QA', jobDesc: 'Test', startDate: '2024-01', endDate: '', isCurrent: false };
    expect(partHasError('experience', base({ experience: [exp] }))).toBe(true);
    expect(partHasError('experience', base({ experience: [{ ...exp, isCurrent: true }] }))).toBe(false);
  });

  it('CTA fields are only required while a CTA button is on', () => {
    expect(partHasError('cta', base())).toBe(false);
    expect(partHasError('cta', base({ cta: { ...EMPTY_PORTFOLIO_DATA.cta, showViewCv: true } }))).toBe(true);
  });

  it('LinkedIn is required by the Connect LinkedIn button', () => {
    const data = base({ cta: { title: 'Hai', description: 'Ayo', showViewCv: false, showConnectLinkedin: true } });
    expect(partHasError('socials', data)).toBe(true);
    expect(partHasError('socials', { ...data, socials: { ...data.socials, linkedin: 'https://linkedin.com/in/rina' } })).toBe(false);
  });

  it('only checks the parts asked for', () => {
    const data = base({ articles: [{ title: '', url: 'nope' } as PortfolioData['articles'][number]] });
    expect(partsHaveError(['experience', 'projects'], data, 'rina')).toBe(false);
    expect(partsHaveError(['articles'], data, 'rina')).toBe(true);
  });
});

describe('portfolioChecks', () => {
  it('has 9 checks pointing at editor sections', () => {
    const checks = portfolioChecks(base());
    expect(checks).toHaveLength(9);
    expect(checks.filter((c) => c.done)).toHaveLength(0);
    expect(checks.map((c) => c.section)).toContain('contact');
  });
});

describe('withPortfolioDefaults / normalizePortfolioForSave', () => {
  it('fills sections an older document lacks', () => {
    const old = { ...base(), certifications: undefined, githubRepos: undefined } as unknown as PortfolioData;
    const full = withPortfolioDefaults(old);
    expect(full.certifications).toEqual([]);
    expect(full.githubRepos).toEqual([]);
  });

  it('turns blank optional profile fields into undefined', () => {
    const out = normalizePortfolioForSave(base({ profile: { ...base().profile, role: '  ', photo: '' } }));
    expect(out.profile.role).toBeUndefined();
    expect(out.profile.photo).toBeUndefined();
  });
});
