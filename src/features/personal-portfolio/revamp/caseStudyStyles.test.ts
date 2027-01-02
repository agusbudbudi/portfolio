import { describe, expect, it } from 'vitest';
import { sentenceLabel } from './caseStudyStyles';

describe('sentenceLabel', () => {
  it('turns an all-caps section label into sentence case, keeping the number', () => {
    expect(sentenceLabel('02 WHERE THE MATH BREAKS')).toBe('02 Where the math breaks');
  });
  it('keeps acronyms and month names in their usual form', () => {
    expect(sentenceLabel('04 BUG REPORT · NOV 2026')).toBe('04 Bug report · Nov 2026');
    expect(sentenceLabel('02 TEST PLAN · RISK BASED')).toBe('02 Test plan · Risk based');
    expect(sentenceLabel('03 QA IN CI')).toBe('03 QA in CI');
  });
  it('keeps "I" capital and treats MAY as a word', () => {
    expect(sentenceLabel('03 WHAT I TESTED')).toBe('03 What I tested');
    expect(sentenceLabel('02 WHAT MAY BREAK')).toBe('02 What may break');
  });
  it('handles single words and already sentence-case text', () => {
    expect(sentenceLabel('ROLE')).toBe('Role');
    expect(sentenceLabel('01 Context')).toBe('01 Context');
  });
});
