// Mentor.QA admin contact, shared by the footer and the FAQ page.
export const ADMIN_WHATSAPP_NUMBER = '6285559496968';

export function adminWhatsAppUrl(text?: string): string {
  return `https://wa.me/${ADMIN_WHATSAPP_NUMBER}${text ? `?text=${encodeURIComponent(text)}` : ''}`;
}
