import { describe, expect, it } from 'vitest';
import { PDFDocument } from 'pdf-lib';
import { certificateFileName, formatIssued, renderCertificate } from './certificateRender';
import type { PublicCertificate } from '../../src/types/certificate';

const cert: PublicCertificate = {
  code: '7K2P9X',
  kind: 'simulator',
  programId: 'splitbill',
  recipientName: 'Rania Putri Maharani',
  issuedAt: '2026-12-08T03:00:00.000Z',
  updatedAt: '2026-12-08T03:00:00.000Z',
  revoked: false,
  portfolioPath: null,
  snapshot: {
    title: 'SplitBill',
    subtitle: 'Biaya Tambahan & Metode Pembagian',
    items: ['Requirement Analysis', 'Test Scenario & Test Case Design', 'Test Execution & Bug Reporting'],
    assignmentCount: 6,
    projectId: 'splitbill',
  },
};

const PNG_SIGNATURE = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
const pngSize = (png: Buffer) => ({ width: png.readUInt32BE(16), height: png.readUInt32BE(20) });

describe('renderCertificate', () => {
  it('renders the download PNG at 2x of A4 landscape', async () => {
    const { body, contentType } = await renderCertificate(cert, 'png');
    expect(contentType).toBe('image/png');
    expect(body.subarray(0, 8).equals(PNG_SIGNATURE)).toBe(true);
    expect(pngSize(body)).toEqual({ width: 2246, height: 1588 });
  });

  it('renders the 1200x627 share preview', async () => {
    const { body } = await renderCertificate({ ...cert, kind: 'course' }, 'og');
    expect(pngSize(body)).toEqual({ width: 1200, height: 627 });
  });

  it('renders a one-page PDF', async () => {
    const { body, contentType } = await renderCertificate(cert, 'pdf');
    expect(contentType).toBe('application/pdf');
    expect(body.subarray(0, 5).toString()).toBe('%PDF-');
    const doc = await PDFDocument.load(body);
    expect(doc.getPageCount()).toBe(1);
    const { width, height } = doc.getPage(0).getSize();
    expect([Math.round(width), Math.round(height)]).toEqual([842, 595]);
  }, 20_000);
});

describe('file names and dates', () => {
  it('names downloads after the program and credential ID', () => {
    expect(certificateFileName(cert, 'pdf')).toBe('Sertifikat-SplitBill-MQA-SIM-7K2P9X.pdf');
    expect(certificateFileName({ ...cert, kind: 'course', snapshot: { ...cert.snapshot, title: 'Junior QA Ready' } }, 'png'))
      .toBe('Sertifikat-Junior-QA-Ready-MQA-CRS-7K2P9X.png');
  });

  it('prints the issue date in Jakarta time', () => {
    expect(formatIssued('2026-12-08T03:00:00.000Z')).toBe('8 December 2026');
    expect(formatIssued('2026-12-31T18:00:00.000Z')).toBe('1 January 2027');
  });
});
