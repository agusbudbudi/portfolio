// Booking status pill: one label and tone everywhere a booking shows
// (Booking Saya, Sesi Mentoring, Pesanan detail).
import type { BookingStatus } from '../../../types/mentoring';
import type { StatusBadgeTone } from '../../admin/components/shared/StatusBadge';

export const BOOKING_STATUS_TONE: Record<BookingStatus, StatusBadgeTone> = {
  booked: 'sky',
  confirmed: 'emerald',
  completed: 'slate',
  canceled: 'red',
};

export const BOOKING_STATUS_LABEL: Record<BookingStatus, string> = {
  booked: 'Booked',
  confirmed: 'Confirmed',
  completed: 'Completed',
  canceled: 'Canceled',
};

export const DEFAULT_MENTOR_AVATAR = '/admin/img/default-avatar-mentor.webp';
