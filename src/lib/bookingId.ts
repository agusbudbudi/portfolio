// Booking ids: M[yyyymmdd][3 random alphanumeric chars], shared by the public
// booking wizard and the member dashboard form.
export function generateBookingId(): string {
  const ymd = new Date().toISOString().slice(0, 10).replace(/-/g, '');
  const chars = 'abcdefghijklmnopqrstuvwxyz0123456789';
  let suffix = '';
  for (let i = 0; i < 3; i++) suffix += chars[Math.floor(Math.random() * chars.length)];
  return `M${ymd}${suffix}`;
}
