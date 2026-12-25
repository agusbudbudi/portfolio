import { describe, expect, it } from 'vitest';
import { ACCOUNT_NAME_MAX, normalizeAccountName, validateAccountName, validateCvUrl } from './accountName';

describe('validateAccountName', () => {
  it('accepts a normal name and tidies whitespace', () => {
    expect(validateAccountName('  Rina   Pratama ')).toEqual({ ok: true, name: 'Rina Pratama' });
  });

  it('accepts non-Latin scripts and punctuation', () => {
    expect(validateAccountName('Nguyễn Văn A')).toMatchObject({ ok: true });
    expect(validateAccountName('李小龍')).toMatchObject({ ok: true });
    expect(validateAccountName('Rina Pratama, S.Kom')).toMatchObject({ ok: true });
  });

  it('treats tabs and newlines as spaces', () => {
    expect(validateAccountName('Rina\n\tPratama')).toEqual({ ok: true, name: 'Rina Pratama' });
  });

  it('refuses non-strings and too short names', () => {
    expect(validateAccountName(undefined)).toMatchObject({ ok: false });
    expect(validateAccountName(42)).toMatchObject({ ok: false });
    expect(validateAccountName(' a ')).toMatchObject({ ok: false });
    expect(validateAccountName('   ')).toMatchObject({ ok: false });
  });

  it('counts characters, not UTF-16 units, for the max length', () => {
    expect(validateAccountName('a'.repeat(ACCOUNT_NAME_MAX))).toMatchObject({ ok: true });
    expect(validateAccountName('a'.repeat(ACCOUNT_NAME_MAX + 1))).toMatchObject({ ok: false });
    expect(validateAccountName('😀'.repeat(ACCOUNT_NAME_MAX))).toMatchObject({ ok: true });
  });

  it('refuses control and invisible formatting characters', () => {
    expect(validateAccountName('Rina\u0000Pratama')).toMatchObject({ ok: false });
    expect(validateAccountName('Rina​Pratama')).toMatchObject({ ok: false });
    expect(validateAccountName('‮anirR')).toMatchObject({ ok: false });
  });
});

describe('normalizeAccountName', () => {
  it('NFC-normalizes composed characters', () => {
    expect(normalizeAccountName('José')).toBe('José');
  });
});

describe('validateCvUrl', () => {
  const blob = 'https://abc123.public.blob.vercel-storage.com/CV/rina%40example.com/cv-x1y2.pdf';

  it('accepts a PDF from our public Blob store, and null to remove', () => {
    expect(validateCvUrl(blob)).toEqual({ ok: true, url: blob });
    expect(validateCvUrl(null)).toEqual({ ok: true, url: null });
  });

  it('refuses other hosts and plain http', () => {
    expect(validateCvUrl('https://evil.example.com/cv.pdf')).toMatchObject({ ok: false });
    expect(validateCvUrl('https://abc.public.blob.vercel-storage.com.evil.com/cv.pdf')).toMatchObject({ ok: false });
    expect(validateCvUrl(blob.replace('https:', 'http:'))).toMatchObject({ ok: false });
    expect(validateCvUrl('javascript:alert(1)')).toMatchObject({ ok: false });
    expect(validateCvUrl(undefined)).toMatchObject({ ok: false });
    expect(validateCvUrl('')).toMatchObject({ ok: false });
  });
});
