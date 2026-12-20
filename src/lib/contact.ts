// Mentor.QA admin contact, shared by the footer and the FAQ page.
export const ADMIN_WHATSAPP_NUMBER = '6285559496968';

export function adminWhatsAppUrl(text?: string): string {
  return `https://wa.me/${ADMIN_WHATSAPP_NUMBER}${text ? `?text=${encodeURIComponent(text)}` : ''}`;
}

export const ADMIN_EMAIL = 'agus.buddiman@gmail.com';

export function adminEmailUrl(subject?: string, body?: string): string {
  const params = new URLSearchParams();
  if (subject) params.set('subject', subject);
  if (body) params.set('body', body);
  // URLSearchParams encodes spaces as "+", which mail clients show literally.
  const query = params.toString().replace(/\+/g, '%20');
  return `mailto:${ADMIN_EMAIL}${query ? `?${query}` : ''}`;
}
