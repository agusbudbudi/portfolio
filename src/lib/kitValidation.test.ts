import { describe, expect, it } from 'vitest';
import { formatFileSize, isPrivateBlobPath, kitAvailableFrom, validateKitEdit } from './kitValidation';

const base = { slug: 'kit-interview', title: 'QA Interview Kit', description: '', status: 'draft', sections: [] };

describe('validateKitEdit', () => {
  it('accepts every section kind', () => {
    const r = validateKitEdit({
      ...base,
      status: 'active',
      sections: [
        { id: 'sec000001', kind: 'qa', title: 'Q', items: [{ id: 'q00000001', question: 'Apa?', answer: 'Ini.', level: 'junior', why: '' }] },
        { id: 'sec000002', kind: 'links', title: 'L', items: [{ id: 'l00000001', label: 'Template', url: 'https://docs.google.com/x' }] },
        { id: 'sec000003', kind: 'files', title: 'F', items: [{ id: 'f00000001', label: 'PDF', path: 'https://abc.private.blob.vercel-storage.com/Kit/a.pdf', size: 10 }] },
        { id: 'sec000004', kind: 'guide', title: 'G', steps: [{ id: 's00000001', title: 'Langkah', body: 'Isi' }] },
        { id: 'sec000005', kind: 'worked_project', title: 'W', projectId: 'splitbill' },
      ],
    });
    expect(r.ok).toBe(true);
    if (r.ok) expect(r.value.sections[0]).not.toHaveProperty('why'); // blank optional fields are dropped
  });

  it('keeps a public cover image on a file and refuses any other cover URL', () => {
    const file = (coverUrl: string) => validateKitEdit({
      ...base,
      sections: [{ id: 'sec000003', kind: 'files', title: 'F', items: [{ id: 'f00000001', label: 'PDF', path: 'https://abc.private.blob.vercel-storage.com/Kit/a.pdf', size: 10, coverUrl }] }],
    });
    const ok = file('https://abc.public.blob.vercel-storage.com/Products/cover.webp');
    expect(ok.ok && ok.value.sections[0].kind === 'files' && ok.value.sections[0].items[0].coverUrl).toBe('https://abc.public.blob.vercel-storage.com/Products/cover.webp');
    for (const bad of ['https://evil.com/cover.png', 'https://abc.private.blob.vercel-storage.com/c.png', 'javascript:alert(1)']) {
      const r = file(bad);
      expect(r.ok).toBe(false);
      if (!r.ok) expect(r.errors.join(' ')).toMatch(/gambar cover/);
    }
    const none = file('');
    expect(none.ok && none.value.sections[0].kind === 'files' && 'coverUrl' in none.value.sections[0].items[0]).toBe(false);
  });

  it('refuses unsafe links, public files, duplicate ids, reserved slugs and an empty active kit', () => {
    const r = validateKitEdit({
      ...base,
      slug: 'admin',
      status: 'active',
      sections: [
        { id: 'sec000001', kind: 'links', title: 'L', items: [{ id: 'dupe00001', label: 'x', url: 'javascript:alert(1)' }] },
        { id: 'sec000002', kind: 'files', title: 'F', items: [{ id: 'dupe00001', label: 'x', path: 'https://abc.public.blob.vercel-storage.com/a.pdf', size: 1 }] },
      ],
    });
    expect(r.ok).toBe(false);
    if (!r.ok) {
      expect(r.errors.join(' ')).toMatch(/dipakai sistem/);
      expect(r.errors.join(' ')).toMatch(/https/);
      expect(r.errors.join(' ')).toMatch(/upload ulang/);
      expect(r.errors.join(' ')).toMatch(/dobel/);
    }
    expect(validateKitEdit({ ...base, status: 'active' }).ok).toBe(false);
  });
});

describe('helpers', () => {
  it('opens a pre-order kit at 00:00 WIB on the delivery date', () => {
    expect(kitAvailableFrom('2027-02-01', Date.parse('2027-01-31T16:59:00Z'))).toBe('2027-02-01');
    expect(kitAvailableFrom('2027-02-01', Date.parse('2027-01-31T17:00:00Z'))).toBeNull();
    expect(kitAvailableFrom(null)).toBeNull();
  });
  it('tells private blob paths apart and formats sizes', () => {
    expect(isPrivateBlobPath('https://x.private.blob.vercel-storage.com/a.pdf')).toBe(true);
    expect(isPrivateBlobPath('https://evil.com/x.private.blob.vercel-storage.com')).toBe(false);
    expect(formatFileSize(1_500_000)).toBe('1,4 MB');
    expect(formatFileSize(2048)).toBe('2 KB');
  });
});
