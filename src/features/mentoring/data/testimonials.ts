// Mentoring testimonials on /mentoring ("Cerita peserta").
//
// SAMPLES are made up, only there to design the layout: they show on the dev
// server only (no visible label) and are left out of production builds entirely,
// same rule as /career-path (features/home/career-path/data/testimonials.ts).
// Add real stories, with the mentee's permission to publish, to REAL; the
// section then appears in production on its own.

export interface MentoringTestimonial {
  name: string;
  role: string;
  /** Topic of the session, shown next to the role. */
  topic: string;
  before: string;
  after: string;
  sample?: boolean;
}

const REAL: MentoringTestimonial[] = [];

const SAMPLES: MentoringTestimonial[] = import.meta.env.DEV ? [
  {
    name: 'Dina', role: 'Career switcher', topic: 'Fundamental QA', sample: true,
    before: 'Belajar sendiri dari video, tapi bingung test case yang benar itu seperti apa.',
    after: 'Test case pertamaku direview baris per baris. Sekarang tahu cara menulis negative case dan boundary.',
  },
  {
    name: 'Raka', role: 'Manual QA', topic: 'API Testing', sample: true,
    before: 'Sudah kerja jadi manual QA, mau mulai API testing tapi tidak tahu harus mulai dari mana.',
    after: 'Pulang dengan collection Postman pertama dan urutan belajar yang jelas untuk sebulan ke depan.',
  },
  {
    name: 'Sinta', role: 'Fresh graduate', topic: 'Interview Prep', sample: true,
    before: 'Beberapa kali gagal di technical interview, selalu gugup saat diminta studi kasus.',
    after: 'Latihan mock interview bikin lebih tenang. CV dan portfolio juga dirapikan sebelum melamar lagi.',
  },
] : [];

export const VISIBLE_MENTORING_TESTIMONIALS: MentoringTestimonial[] = REAL.length ? REAL : SAMPLES;
