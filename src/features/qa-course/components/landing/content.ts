export const COURSE_PATH = '/courses';

// Planned courses (PRD roadmap, phase 3): shown after the live ones on the
// /courses list and in the header Courses drawer. A placeholder hides itself
// once a real course with its slug ships.
export const COMING_SOON = [
  {
    slug: 'api-dan-regression',
    level: 'Menengah',
    title: 'API & Regression',
    description: 'Untuk manual QA yang ingin naik level: uji API langsung dan jalankan regression di skenario fintech.',
    productId: undefined as string | undefined,
    productPath: undefined as string | undefined,
  },
  {
    slug: 'persiapan-interview',
    level: 'Semua level',
    title: 'Persiapan Interview',
    description: 'Latihan studi kasus interview QA dan portfolio yang siap dibagikan ke recruiter.',
    // Once this product is active in Admin › Produk, the card links to its page ("Pre-order" / "Lihat kit").
    productId: 'interview-kit',
    productPath: '/kit-interview-qa',
  },
];
