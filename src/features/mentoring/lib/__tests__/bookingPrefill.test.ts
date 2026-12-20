import { describe, expect, it } from 'vitest';
import { bookingMentorUrl, bookingPrefillUrl, mergePrefillTopic, readBookingPrefill } from '../bookingPrefill';

const TOPICS = ['fundamental-qa', 'review-portfolio'];

describe('readBookingPrefill', () => {
  it('reads a known topic and builds the simulator introduction', () => {
    const p = readBookingPrefill(new URLSearchParams('topik=review-portfolio&dari=simulator&nama=SplitBill'), TOPICS);
    expect(p.topicId).toBe('review-portfolio');
    expect(p.introduction).toContain('QA Simulator SplitBill');
  });

  it('builds the course introduction', () => {
    const p = readBookingPrefill(new URLSearchParams('dari=course&nama=Junior%20QA%20Ready'), TOPICS);
    expect(p.topicId).toBeNull();
    expect(p.introduction).toContain('QA Course Junior QA Ready');
  });

  it('ignores unknown topics, unknown sources and empty names', () => {
    expect(readBookingPrefill(new URLSearchParams('topik=nope&dari=other&nama=X'), TOPICS)).toEqual({ topicId: null, introduction: null, mentorId: null });
    expect(readBookingPrefill(new URLSearchParams('dari=simulator&nama=%20%20'), TOPICS).introduction).toBeNull();
  });

  it('caps and collapses the name', () => {
    const p = readBookingPrefill(new URLSearchParams({ dari: 'simulator', nama: `  a   b ${'x'.repeat(200)}` }), TOPICS);
    expect(p.introduction).toContain('QA Simulator a b x');
    expect(p.introduction!.length).toBeLessThan(260);
  });
});

describe('mentor prefill', () => {
  const MENTORS = ['agus', 'dimas'];

  it('reads a known mentor', () => {
    expect(readBookingPrefill(new URLSearchParams('mentor=dimas'), TOPICS, MENTORS).mentorId).toBe('dimas');
  });

  it('ignores unknown mentors and works without a mentor list', () => {
    expect(readBookingPrefill(new URLSearchParams('mentor=nope'), TOPICS, MENTORS).mentorId).toBeNull();
    expect(readBookingPrefill(new URLSearchParams('mentor=agus'), TOPICS).mentorId).toBeNull();
  });

  it('bookingMentorUrl round-trips', () => {
    const url = bookingMentorUrl('agus');
    expect(url).toBe('/mentoring/booking?mentor=agus');
    expect(readBookingPrefill(new URL(url, 'https://x.test').searchParams, TOPICS, MENTORS).mentorId).toBe('agus');
  });
});

describe('bookingPrefillUrl', () => {
  it('round-trips through readBookingPrefill', () => {
    const url = bookingPrefillUrl('simulator', 'Split & Bill');
    const p = readBookingPrefill(new URL(url, 'https://x.test').searchParams, TOPICS);
    expect(p.topicId).toBe('review-portfolio');
    expect(p.introduction).toContain('Split & Bill');
  });
});

describe('mergePrefillTopic', () => {
  it('puts the topic first and respects the limit', () => {
    expect(mergePrefillTopic([], 't', 3)).toEqual(['t']);
    expect(mergePrefillTopic(['a', 'b', 'c'], 't', 3)).toEqual(['t', 'a', 'b']);
    expect(mergePrefillTopic(['a', 't'], 't', 3)).toEqual(['a', 't']);
  });

  it('adds the mentor to a prefill link when given', () => {
    const url = bookingPrefillUrl('simulator', 'TokoKita', undefined, 'agus');
    const params = new URLSearchParams(url.split('?')[1]);
    expect(params.get('mentor')).toBe('agus');
    expect(readBookingPrefill(params, ['review-portfolio'], ['agus'])).toMatchObject({ topicId: 'review-portfolio', mentorId: 'agus' });
  });
});
