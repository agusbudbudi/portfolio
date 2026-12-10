// Sharing a certificate: LinkedIn "Add to profile", a LinkedIn post, and the
// copy that goes with them. Pure, so it is unit tested.
import type { CertificateKind, CertificateSnapshot } from '../../../types/certificate';
import { certificatePath, credentialId } from '../../../lib/certificate';
import { SITE_URL } from '../../../lib/pageSeo';

export const ISSUER_NAME = 'Mentor.QA';

export interface ShareableCertificate {
  code: string;
  kind: CertificateKind;
  snapshot: CertificateSnapshot;
  issuedAt: string;
}

export const verifyUrl = (code: string) => `${SITE_URL}${certificatePath(code)}`;

/** Name shown under Licenses & certifications, e.g. "QA Simulator: SplitBill". */
export function certificateTitle(cert: Pick<ShareableCertificate, 'kind' | 'snapshot'>): string {
  return `${cert.kind === 'simulator' ? 'QA Simulator' : 'QA Course'}: ${cert.snapshot.title}`;
}

/**
 * LinkedIn's Add to Profile link, prefilled. With a LinkedIn company page id
 * the entry shows the Mentor.QA logo; without one it shows the issuer as text.
 */
export function linkedInAddToProfileUrl(cert: ShareableCertificate, organizationId?: string): string {
  const issued = new Date(cert.issuedAt);
  const params = new URLSearchParams({ startTask: 'CERTIFICATION_NAME', name: certificateTitle(cert) });
  if (organizationId) params.set('organizationId', organizationId);
  else params.set('organizationName', ISSUER_NAME);
  params.set('issueYear', String(issued.getUTCFullYear()));
  params.set('issueMonth', String(issued.getUTCMonth() + 1));
  params.set('certUrl', verifyUrl(cert.code));
  params.set('certId', credentialId(cert.kind, cert.code));
  return `https://www.linkedin.com/profile/add?${params.toString()}`;
}

/** LinkedIn's share dialog only takes a URL; the post text goes via the clipboard. */
export function linkedInShareUrl(code: string): string {
  return `https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(verifyUrl(code))}`;
}

/** Ready-to-paste post for LinkedIn and other networks. */
export function sharePostText(cert: ShareableCertificate): string {
  const s = cert.snapshot;
  const program = cert.kind === 'simulator'
    ? `simulasi kerja QA ${s.title}${s.subtitle ? ` (${s.subtitle})` : ''}`
    : `QA Course ${s.title}`;
  const lines = [
    `Saya baru menyelesaikan ${program} di Mentor.QA.`,
    '',
    s.items.length > 0 ? `Yang saya kerjakan: ${s.items.join(', ')}.` : '',
    '',
    `Sertifikat dan verifikasinya: ${verifyUrl(cert.code)}`,
    '',
    '#QualityAssurance #SoftwareTesting #QAEngineer',
  ];
  return lines.filter((line, i, all) => !(line === '' && all[i - 1] === '')).join('\n').trim();
}
