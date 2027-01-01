// QA Library articles the glossary and interview pages link to (internal
// links for SEO). Slugs come from content/qa-course/*/ frontmatter; every
// one is a published library article. Keep titles in line with the article.
// Keep free of browser-only imports (also read by api/qa-library-og.ts).

export const ARTICLE_TITLES: Record<string, string> = {
  'cara-membaca-prd-sebagai-qa': 'Cara Membaca PRD sebagai QA',
  'menulis-pertanyaan-klarifikasi-untuk-pm': 'Menulis Pertanyaan Klarifikasi yang Langsung Dijawab PM',
  'acceptance-criteria-yang-bisa-dites': 'Acceptance Criteria yang Bisa Dites',
  'test-scenario-vs-test-case': 'Test Scenario vs Test Case',
  'equivalence-partitioning-dan-boundary-value-analysis': 'Equivalence Partitioning dan Boundary Value Analysis',
  'menulis-test-case-yang-jelas': 'Menulis Test Case yang Jelas',
  'exploratory-testing-dengan-charter': 'Exploratory Testing dengan Charter',
  'anatomi-bug-report-yang-baik': 'Anatomi Bug Report yang Baik',
  'severity-vs-priority': 'Severity vs Priority, dan Rekomendasi Go / No-Go',
  'membaca-prd-fitur-uang-dengan-kacamata-risiko': 'Membaca PRD Fitur Uang dengan Kacamata Risiko',
  'kasus-gagal-yang-sering-hilang-dari-prd': 'Kasus Gagal yang Sering Hilang dari PRD',
  'test-plan-satu-halaman': 'Test Plan Satu Halaman',
  'risk-based-testing-likelihood-impact': 'Risk-Based Testing: Likelihood × Impact',
  'entry-exit-criteria-dan-level-pengujian': 'Entry/Exit Criteria dan Memilih Level Pengujian',
  'dasar-http-untuk-qa': 'Dasar HTTP untuk QA: Method, Status Code, Header, Body',
  'menyusun-api-test-case': 'Menyusun API Test Case',
  'idempotency-side-effect-dan-bug-report-api': 'Idempotency, Side Effect, dan Bug Report API',
  'retest-vs-regression-dan-membaca-release-notes': 'Retest vs Regression, dan Membaca Release Notes',
  'memilih-regression-suite': 'Memilih Regression Suite Berdasarkan Perubahan dan Risiko',
  'release-sign-off-go-no-go': 'Release Sign-off yang Bisa Dipertanggungjawabkan',
  'design-review-untuk-qa': 'Design Review untuk QA: Sistematis dan Terukur',
  'state-yang-sering-hilang-dari-desain': 'State yang Sering Hilang dari Desain',
  'aksesibilitas-dasar-untuk-qa': 'Aksesibilitas Dasar untuk QA',
  'decision-table-untuk-aturan-promo': 'Decision Table untuk Aturan Promo',
  'state-transition-testing-promo': 'State Transition Testing: Promo yang Berubah Status',
  'race-condition-dan-double-submit': 'Menguji Race Condition dan Double Submit',
  'kasus-ramai-kuota-stok-dan-klik-dobel': 'Kasus Ramai: Kuota, Stok, dan Klik Dobel',
  'membaca-prd-promo-dan-kampanye': 'Membaca PRD Promo dan Kampanye',
  'membaca-hasil-load-test': 'Membaca Hasil Load Test sebagai QA',
  'validasi-event-analytics': 'Validasi Event Analytics sebelum Rilis',
  'monitoring-dan-rollback-hari-h': 'Go / No-Go Kampanye: Monitoring dan Rollback Hari H',
  'peta-risiko-rilis-kampanye': 'Peta Risiko Rilis Kampanye',
};

/** Simulator projects a page can point to for practice (ids from public/qa-simulator/config/index.json). */
export const PRACTICE_PROJECTS: Record<string, { title: string; level: string }> = {
  splitbill: { title: 'SplitBill: biaya tambahan & metode pembagian', level: 'Pemula' },
  ewallet: { title: 'DompetKu: top up & transfer saldo', level: 'Menengah' },
  ecommerce: { title: 'TokoKita: checkout & voucher promo', level: 'Lanjut' },
};

export type PracticeProjectId = keyof typeof PRACTICE_PROJECTS;
