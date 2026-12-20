import { track } from '../../../lib/analytics';
import { adminEmailUrl, adminWhatsAppUrl } from '../../../lib/contact';
import { partnershipEmailSubject, partnershipMessage, type PartnershipOffer } from '../data/partnerships';

// Contact links + analytics shared by every /kerjasama section.

export type ContactChannel = 'whatsapp' | 'email' | 'mentor_apply';
export type ContactPlacement = 'hero' | 'path' | 'faq' | 'final';

export function trackPartnershipContact(channel: ContactChannel, placement: ContactPlacement, offer?: PartnershipOffer) {
  track('partnership_contact_clicked', { type: offer?.id ?? 'general', channel, placement });
}

export const partnershipWhatsAppUrl = (offer?: PartnershipOffer) => adminWhatsAppUrl(partnershipMessage(offer));

export const partnershipEmailUrl = (offer?: PartnershipOffer) =>
  adminEmailUrl(partnershipEmailSubject(offer), partnershipMessage(offer));
