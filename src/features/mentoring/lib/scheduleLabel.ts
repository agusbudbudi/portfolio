// "Weekday 19:00 - 21:00 WIB" on the mentor cards: from the first slot's start
// to the last slot's end. Slots are start times, so a single 14:00 slot reads
// "14:00 - 15:00 WIB", never "14:00 - 14:00".

const toMinutes = (hhmm: string) => {
  const [h, m] = hhmm.split(':').map(Number);
  return h * 60 + m;
};

const toHhmm = (minutes: number) => {
  const m = ((minutes % 1440) + 1440) % 1440;
  return `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;
};

export function scheduleRangeLabel(slots: string[], sessionMinutes = 60): string | null {
  const valid = [...new Set(slots)].filter((s) => /^\d{1,2}:\d{2}$/.test(s)).sort((a, b) => toMinutes(a) - toMinutes(b));
  if (!valid.length) return null;
  const start = toHhmm(toMinutes(valid[0]));
  const end = toHhmm(toMinutes(valid[valid.length - 1]) + (sessionMinutes > 0 ? sessionMinutes : 60));
  return `${start} - ${end} WIB`;
}
