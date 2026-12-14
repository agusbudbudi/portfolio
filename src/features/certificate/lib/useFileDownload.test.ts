import { describe, expect, it } from 'vitest';
import { fileNameFromDisposition } from './useFileDownload';

describe('fileNameFromDisposition', () => {
  it('reads quoted, plain and RFC 5987 names', () => {
    expect(fileNameFromDisposition('attachment; filename="Sertifikat-SplitBill-MQA-SIM-7K2P9X.pdf"')).toBe('Sertifikat-SplitBill-MQA-SIM-7K2P9X.pdf');
    expect(fileNameFromDisposition('attachment; filename=cert.png')).toBe('cert.png');
    expect(fileNameFromDisposition("attachment; filename*=UTF-8''Sertifikat%20A.pdf")).toBe('Sertifikat A.pdf');
  });

  it('returns null without a name', () => {
    expect(fileNameFromDisposition(null)).toBeNull();
    expect(fileNameFromDisposition('inline')).toBeNull();
  });
});
