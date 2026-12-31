// Turso (libSQL) client + schema bootstrap. Talks over HTTP, not a native
// binding, so it's safe in Vercel's serverless Node runtime.
import { createClient, type Client } from '@libsql/client';
import type { MentorConfig } from '../../src/types/mentoring';
import { EMAIL_SCHEMA } from './emailSchema.js';

let client: Client | null = null;

export function getClient(): Client {
  if (client) return client;
  const url = process.env.TURSO_DATABASE_URL;
  const authToken = process.env.TURSO_AUTH_TOKEN;
  if (!url || !authToken) {
    throw new Error('TURSO_DATABASE_URL / TURSO_AUTH_TOKEN env vars are not set.');
  }
  client = createClient({ url, authToken });
  return client;
}

let migratePromise: Promise<void> | null = null;

// Idempotent — safe to call on every cold start. Cached per-process so it
// only actually round-trips once per warm instance.
export function migrate(): Promise<void> {
  if (!migratePromise) migratePromise = runMigrate();
  return migratePromise;
}

async function runMigrate(): Promise<void> {
  const db = getClient();
  await db.batch(
    [
      `CREATE TABLE IF NOT EXISTS config_documents (
        key TEXT PRIMARY KEY,
        data TEXT NOT NULL,
        updated_at TEXT
      )`,
      `CREATE TABLE IF NOT EXISTS bookings (
        id TEXT PRIMARY KEY,
        mentee_name TEXT NOT NULL,
        mentee_email TEXT NOT NULL,
        mentee_whatsapp TEXT NOT NULL,
        mentor_id TEXT NOT NULL,
        date TEXT NOT NULL,
        time TEXT NOT NULL,
        notes TEXT NOT NULL,
        status TEXT NOT NULL,
        topics TEXT NOT NULL,
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL
      )`,
      `CREATE UNIQUE INDEX IF NOT EXISTS bookings_slot_unique ON bookings(mentor_id, date, time)
        WHERE status IN ('booked','confirmed','completed')`,
      `CREATE TABLE IF NOT EXISTS bookings_meta (
        key TEXT PRIMARY KEY,
        updated_at TEXT NOT NULL
      )`,
      `CREATE TABLE IF NOT EXISTS portfolios (
        id TEXT PRIMARY KEY,
        slug TEXT NOT NULL UNIQUE,
        mentee_name TEXT NOT NULL,
        status TEXT NOT NULL DEFAULT 'draft',
        data TEXT NOT NULL,
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL
      )`,
      `CREATE TABLE IF NOT EXISTS users (
        id TEXT PRIMARY KEY,
        google_sub TEXT NOT NULL UNIQUE,
        email TEXT NOT NULL UNIQUE,
        name TEXT NOT NULL,
        avatar_url TEXT,
        roles TEXT NOT NULL DEFAULT '["mentee"]',
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL
      )`,
      `CREATE TABLE IF NOT EXISTS rate_limits (
        key TEXT PRIMARY KEY,
        count INTEGER NOT NULL,
        window_start TEXT NOT NULL
      )`,
      `CREATE TABLE IF NOT EXISTS mentors (
        id TEXT PRIMARY KEY,
        user_id TEXT UNIQUE,
        name TEXT NOT NULL,
        whatsapp TEXT NOT NULL,
        bio TEXT NOT NULL,
        detail_profile TEXT,
        avatar TEXT,
        expertise TEXT NOT NULL,
        work_experience TEXT NOT NULL,
        schedule TEXT NOT NULL,
        platforms TEXT,
        verification_status TEXT NOT NULL DEFAULT 'verified',
        rejection_reason TEXT,
        submitted_at TEXT NOT NULL,
        reviewed_at TEXT,
        reviewed_by TEXT,
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL
      )`,
      `CREATE TABLE IF NOT EXISTS qa_library_articles (
        id TEXT PRIMARY KEY,
        slug TEXT NOT NULL UNIQUE,
        title TEXT NOT NULL,
        category_id TEXT NOT NULL,
        excerpt TEXT NOT NULL,
        body TEXT NOT NULL,
        thumbnail_url TEXT,
        doc_url TEXT,
        doc_filename TEXT,
        doc_size_bytes INTEGER,
        tags TEXT NOT NULL DEFAULT '[]',
        author_name TEXT NOT NULL DEFAULT 'Mentor.QA Team',
        reading_time_minutes INTEGER NOT NULL DEFAULT 1,
        status TEXT NOT NULL DEFAULT 'draft',
        seo_meta_title TEXT,
        seo_meta_description TEXT,
        seo_og_image TEXT,
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL
      )`,
      `CREATE INDEX IF NOT EXISTS qa_library_articles_status_category ON qa_library_articles(status, category_id)`,
      // QA Course: modules + items live as one JSON document per course
      // (always saved whole by the admin, compare-and-swap on updated_at).
      `CREATE TABLE IF NOT EXISTS qa_courses (
        id TEXT PRIMARY KEY,
        slug TEXT NOT NULL UNIQUE,
        title TEXT NOT NULL,
        description TEXT NOT NULL,
        level TEXT NOT NULL,
        estimated_hours REAL NOT NULL,
        thumbnail_url TEXT,
        status TEXT NOT NULL DEFAULT 'draft',
        modules TEXT NOT NULL DEFAULT '[]',
        seo_meta_title TEXT,
        seo_meta_description TEXT,
        seo_og_image TEXT,
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL
      )`,
      // Articles a user marked done inside a course. Mission completion is
      // not stored here: it is read from qa_simulator_progress.
      `CREATE TABLE IF NOT EXISTS qa_course_progress (
        user_id TEXT NOT NULL,
        course_id TEXT NOT NULL,
        article_id TEXT NOT NULL,
        completed_at TEXT NOT NULL,
        PRIMARY KEY (user_id, course_id, article_id)
      )`,
      `CREATE TABLE IF NOT EXISTS qa_simulator_progress (
        user_id TEXT NOT NULL,
        project_id TEXT NOT NULL,
        data TEXT NOT NULL,
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL,
        PRIMARY KEY (user_id, project_id)
      )`,
      `CREATE TABLE IF NOT EXISTS user_onboarding (
        id TEXT PRIMARY KEY,
        user_id TEXT NOT NULL,
        questionnaire_version INTEGER NOT NULL,
        answers TEXT NOT NULL,
        scores TEXT NOT NULL,
        primary_program TEXT NOT NULL,
        secondary_programs TEXT NOT NULL,
        recommendation TEXT NOT NULL,
        created_at TEXT NOT NULL
      )`,
      `CREATE INDEX IF NOT EXISTS user_onboarding_user_created ON user_onboarding(user_id, created_at)`,
      // Feedback Checkpoint: reusable questions (bank), flows that order
      // them, and one response per learner per checkpoint. Responses are
      // generic over context_type so QA Simulator checkpoints (phase 2)
      // need no migration.
      `CREATE TABLE IF NOT EXISTS feedback_questions (
        id TEXT PRIMARY KEY,
        type TEXT NOT NULL,
        prompt TEXT NOT NULL,
        help_text TEXT,
        config TEXT NOT NULL DEFAULT '{}',
        is_system INTEGER NOT NULL DEFAULT 0,
        status TEXT NOT NULL DEFAULT 'active',
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL
      )`,
      `CREATE TABLE IF NOT EXISTS feedback_flows (
        id TEXT PRIMARY KEY,
        name TEXT NOT NULL,
        title TEXT NOT NULL,
        intro TEXT,
        status TEXT NOT NULL DEFAULT 'draft',
        items TEXT NOT NULL DEFAULT '[]',
        ask_consent INTEGER NOT NULL DEFAULT 0,
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL
      )`,
      `CREATE TABLE IF NOT EXISTS feedback_responses (
        id TEXT PRIMARY KEY,
        user_id TEXT NOT NULL,
        context_type TEXT NOT NULL,
        context_id TEXT NOT NULL,
        checkpoint_id TEXT NOT NULL,
        flow_id TEXT NOT NULL,
        status TEXT NOT NULL,
        answers TEXT NOT NULL DEFAULT '{}',
        snapshot TEXT NOT NULL DEFAULT '[]',
        rating INTEGER,
        consent INTEGER NOT NULL DEFAULT 0,
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL
      )`,
      `CREATE UNIQUE INDEX IF NOT EXISTS feedback_responses_unique
        ON feedback_responses(user_id, context_type, context_id, checkpoint_id)`,
      `CREATE INDEX IF NOT EXISTS feedback_responses_context
        ON feedback_responses(context_type, context_id, checkpoint_id)`,
      // Certificate of Completion: one per (user, kind, program). `code` is the
      // public verification code (/c/:code); `snapshot` freezes what the
      // certificate says at issue time.
      `CREATE TABLE IF NOT EXISTS certificates (
        id TEXT PRIMARY KEY,
        code TEXT NOT NULL UNIQUE,
        user_id TEXT NOT NULL,
        kind TEXT NOT NULL,
        program_id TEXT NOT NULL,
        recipient_name TEXT NOT NULL,
        name_history TEXT NOT NULL DEFAULT '[]',
        snapshot TEXT NOT NULL,
        issued_at TEXT NOT NULL,
        updated_at TEXT NOT NULL,
        revoked_at TEXT,
        revoked_reason TEXT
      )`,
      `CREATE UNIQUE INDEX IF NOT EXISTS certificates_owner_program ON certificates(user_id, kind, program_id)`,
      ...EMAIL_SCHEMA,
      // FAQ (Admin > Content > FAQ): feeds /faq and every landing's FAQ
      // section. `landings` = JSON array of landing ids the FAQ shows on.
      `CREATE TABLE IF NOT EXISTS faqs (
        id TEXT PRIMARY KEY,
        slug TEXT NOT NULL UNIQUE,
        category TEXT NOT NULL,
        question TEXT NOT NULL,
        answer TEXT NOT NULL,
        status TEXT NOT NULL DEFAULT 'draft',
        landings TEXT NOT NULL DEFAULT '[]',
        sort_order INTEGER NOT NULL DEFAULT 0,
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL
      )`,
      `CREATE INDEX IF NOT EXISTS faqs_category_order ON faqs(category, sort_order)`,
      // Testimonials from /testimoni (guests and accounts), reviewed by an
      // admin before a landing page may show them. user_id NULL = guest;
      // UNIQUE allows many NULLs but one row per account.
      `CREATE TABLE IF NOT EXISTS testimonials (
        id TEXT PRIMARY KEY,
        user_id TEXT UNIQUE,
        name TEXT NOT NULL,
        email TEXT,
        role TEXT,
        rating INTEGER NOT NULL,
        text TEXT NOT NULL,
        consent INTEGER NOT NULL DEFAULT 0,
        status TEXT NOT NULL DEFAULT 'pending',
        show_on_landing INTEGER NOT NULL DEFAULT 0,
        source TEXT,
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL
      )`,
      // Portfolio Review: a mentor reviews one finished QA Simulator project
      // (see src/lib/portfolioReview.ts). `snapshot` freezes the learner's
      // work at request time; `review` is the mentor-owned JSON (stage 2).
      // The transfer proof lives in a private Blob store, read through the API.
      `CREATE TABLE IF NOT EXISTS portfolio_reviews (
        id TEXT PRIMARY KEY,
        mentee_user_id TEXT NOT NULL,
        mentor_id TEXT NOT NULL,
        project_id TEXT NOT NULL,
        status TEXT NOT NULL,
        source TEXT NOT NULL,
        snapshot TEXT NOT NULL,
        snapshot_revision INTEGER NOT NULL DEFAULT 1,
        mentee_note TEXT NOT NULL DEFAULT '',
        price INTEGER NOT NULL,
        payment_proof_path TEXT,
        payment_proof_type TEXT,
        payment_sender TEXT,
        payment_method TEXT,
        payment_submitted_at TEXT,
        payment_reviewed_by TEXT,
        payment_reviewed_at TEXT,
        payment_reject_reason TEXT,
        review TEXT,
        actions_done TEXT NOT NULL DEFAULT '{}',
        revision_snapshot TEXT,
        revision_submitted_at TEXT,
        revision_result TEXT,
        sla_due_at TEXT,
        submitted_at TEXT,
        reviewed_at TEXT,
        closed_at TEXT,
        rating INTEGER,
        rating_comment TEXT,
        badge_hidden INTEGER NOT NULL DEFAULT 0,
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL
      )`,
      `CREATE INDEX IF NOT EXISTS portfolio_reviews_mentor_status ON portfolio_reviews(mentor_id, status)`,
      `CREATE INDEX IF NOT EXISTS portfolio_reviews_mentee ON portfolio_reviews(mentee_user_id, created_at)`,
      `CREATE UNIQUE INDEX IF NOT EXISTS portfolio_reviews_active_unique ON portfolio_reviews(mentee_user_id, project_id)
        WHERE status IN ('awaiting_payment','payment_submitted','payment_rejected','submitted','in_review','reviewed','revision_submitted')`,
      // Online payments through the gateway (Mayar; src/lib/onlinePayment.ts).
      // One row per checkout; `purpose` + `ref_id` point at what is being paid
      // (phase 1: a portfolio review). `fulfilled_at` = the paid thing was
      // granted; paid but never fulfilled = refund by hand.
      `CREATE TABLE IF NOT EXISTS payments (
        id TEXT PRIMARY KEY,
        user_id TEXT NOT NULL,
        purpose TEXT NOT NULL,
        ref_id TEXT NOT NULL,
        amount INTEGER NOT NULL,
        status TEXT NOT NULL,
        provider TEXT NOT NULL,
        provider_payment_id TEXT,
        provider_tx_id TEXT,
        checkout_url TEXT,
        payment_method TEXT,
        expires_at TEXT NOT NULL,
        paid_at TEXT,
        fulfilled_at TEXT,
        last_checked_at TEXT,
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL
      )`,
      `CREATE UNIQUE INDEX IF NOT EXISTS payments_provider_unique ON payments(provider, provider_payment_id)`,
      `CREATE INDEX IF NOT EXISTS payments_provider_tx ON payments(provider, provider_tx_id)`,
      `CREATE INDEX IF NOT EXISTS payments_ref ON payments(purpose, ref_id, created_at)`,
      // Commerce (src/types/commerce.ts): one catalog, one order list for every
      // paid thing. Products are seeded once from src/lib/productSeed.ts and then
      // edited in Admin › Produk (CAS on updated_at).
      `CREATE TABLE IF NOT EXISTS products (
        id TEXT PRIMARY KEY,
        name TEXT NOT NULL,
        offer TEXT NOT NULL,
        fulfillment TEXT NOT NULL,
        status TEXT NOT NULL,
        price INTEGER NOT NULL,
        compare_at_price INTEGER,
        unit TEXT,
        variants TEXT NOT NULL DEFAULT '[]',
        max_per_user INTEGER,
        sale_starts_at TEXT,
        sale_ends_at TEXT,
        preorder_until TEXT,
        delivery_date TEXT,
        content TEXT NOT NULL DEFAULT '{}',
        delivery_url TEXT,
        sort_order INTEGER NOT NULL DEFAULT 0,
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL
      )`,
      // One row per purchase. `snapshot` freezes name/price/terms at order time.
      // `active_key` = user:product:variant while the order holds a one-per-user
      // slot (products.max_per_user = 1), NULL otherwise, so the database itself
      // refuses a second active order (two tabs included). `ref_type`/`ref_id`
      // point at the fulfilled record (a portfolio_reviews row, later a booking).
      `CREATE TABLE IF NOT EXISTS orders (
        id TEXT PRIMARY KEY,
        user_id TEXT NOT NULL,
        product_id TEXT NOT NULL,
        variant_key TEXT NOT NULL DEFAULT '',
        offer TEXT NOT NULL,
        fulfillment TEXT NOT NULL,
        snapshot TEXT NOT NULL,
        amount INTEGER NOT NULL,
        status TEXT NOT NULL,
        active_key TEXT,
        ref_type TEXT,
        ref_id TEXT,
        source TEXT,
        details TEXT NOT NULL DEFAULT '{}',
        expires_at TEXT,
        reject_reason TEXT,
        paid_at TEXT,
        fulfilled_at TEXT,
        cancelled_at TEXT,
        refunded_at TEXT,
        refund_note TEXT,
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL
      )`,
      `CREATE UNIQUE INDEX IF NOT EXISTS orders_active_key ON orders(active_key) WHERE active_key IS NOT NULL`,
      `CREATE UNIQUE INDEX IF NOT EXISTS orders_ref ON orders(ref_type, ref_id) WHERE ref_id IS NOT NULL`,
      `CREATE INDEX IF NOT EXISTS orders_user ON orders(user_id, created_at)`,
      `CREATE INDEX IF NOT EXISTS orders_product_status ON orders(product_id, status)`,
      // What a paid order gives the buyer; access checks read this, not products.
      `CREATE TABLE IF NOT EXISTS entitlements (
        id TEXT PRIMARY KEY,
        user_id TEXT NOT NULL,
        kind TEXT NOT NULL,
        order_id TEXT NOT NULL,
        granted_at TEXT NOT NULL,
        used_at TEXT,
        revoked_at TEXT
      )`,
      `CREATE UNIQUE INDEX IF NOT EXISTS entitlements_order_kind ON entitlements(order_id, kind)`,
      `CREATE INDEX IF NOT EXISTS entitlements_user_kind ON entitlements(user_id, kind)`,
      // Kits (src/types/kit.ts): paid content a product opens (products.kit_id).
      `CREATE TABLE IF NOT EXISTS kits (
        id TEXT PRIMARY KEY,
        slug TEXT NOT NULL UNIQUE,
        title TEXT NOT NULL,
        description TEXT NOT NULL DEFAULT '',
        status TEXT NOT NULL,
        sections TEXT NOT NULL,
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL
      )`,
      // Every kit read and PDF download, for spotting shared accounts.
      `CREATE TABLE IF NOT EXISTS kit_access (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        kit_id TEXT NOT NULL,
        user_id TEXT NOT NULL,
        action TEXT NOT NULL,
        item_id TEXT,
        ip_hash TEXT,
        ua_hash TEXT,
        created_at TEXT NOT NULL
      )`,
      `CREATE INDEX IF NOT EXISTS kit_access_kit_user ON kit_access(kit_id, user_id, created_at)`,
    ],
    'write'
  );

  await ensureColumn(db, 'portfolios', 'owner_id', 'TEXT');
  // Visible time from the first question to Kirim (first submission only).
  await ensureColumn(db, 'feedback_responses', 'duration_ms', 'INTEGER');
  // Statement for the public answer summary on the course page (NULL = not public).
  await ensureColumn(db, 'feedback_questions', 'public_label', 'TEXT');
  // A database that ran an early version of the branch has the table without it.
  await ensureColumn(db, 'testimonials', 'show_on_landing', 'INTEGER NOT NULL DEFAULT 0');
  await db.execute('CREATE UNIQUE INDEX IF NOT EXISTS portfolios_owner_id_unique ON portfolios(owner_id)');
  await ensureColumn(db, 'bookings', 'mentee_user_id', 'TEXT');
  await ensureColumn(db, 'qa_library_articles', 'author_user_id', 'TEXT');
  await ensureColumn(db, 'qa_library_articles', 'author_avatar_url', 'TEXT');
  await ensureColumn(db, 'qa_library_articles', 'view_count', 'INTEGER NOT NULL DEFAULT 0');
  await ensureColumn(db, 'qa_library_articles', 'visibility', "TEXT NOT NULL DEFAULT 'library'");
  // Deliberately no DEFAULT: rows that existed before onboarding shipped stay
  // NULL and are read as 'completed' (they never see onboarding); new users
  // are inserted with 'pending' explicitly in userStore.
  await ensureColumn(db, 'users', 'onboarding_status', 'TEXT');
  await ensureColumn(db, 'users', 'onboarding_completed_at', 'TEXT');
  // Editable account name (Profile): google_name = the latest name from
  // Google, refreshed on every login; name_edited_at set = the user chose
  // their own `name`, so login stops overwriting it. NULL = follow Google.
  await ensureColumn(db, 'users', 'google_name', 'TEXT');
  await ensureColumn(db, 'users', 'name_edited_at', 'TEXT');
  // The account's CV (public Blob URL): the one source for Profile and the
  // portfolio. portfolioStore reads it into data.profile.cvUrl and writes it
  // back here; rows saved before this keep their old copy in the portfolio
  // JSON as a fallback until the next save.
  await ensureColumn(db, 'users', 'cv_url', 'TEXT');
  // One /send batch per campaign at a time (see emailStore.acquireSendLock).
  await ensureColumn(db, 'email_campaigns', 'send_lock_until', 'TEXT');
  // Public share link for a finished QA Simulator portfolio. NULL = private
  // (the default); a random token = anyone with the link can view it. Turning
  // sharing off clears it, turning it back on mints a new token, so a leaked
  // old link stays dead.
  await ensureColumn(db, 'qa_simulator_progress', 'share_id', 'TEXT');
  await db.execute(
    'CREATE UNIQUE INDEX IF NOT EXISTS qa_simulator_progress_share_id ON qa_simulator_progress(share_id) WHERE share_id IS NOT NULL'
  );

  // Portfolio Review stage 2: action items the learner ticked (learner-owned,
  // kept apart from the mentor-owned `review` JSON).
  await ensureColumn(db, 'portfolio_reviews', 'actions_done', "TEXT NOT NULL DEFAULT '{}'");
  // Stage 3: the revision round (resubmitted work + the mentor's check).
  await ensureColumn(db, 'portfolio_reviews', 'revision_snapshot', 'TEXT');
  await ensureColumn(db, 'portfolio_reviews', 'revision_submitted_at', 'TEXT');
  await ensureColumn(db, 'portfolio_reviews', 'revision_result', 'TEXT');
  // Which payment method the proof was for (snapshot: id, kind, name).
  await ensureColumn(db, 'portfolio_reviews', 'payment_method', 'TEXT');

  // payments: manual transfer attempts of an order live next to online checkouts
  // (provider 'manual_transfer', purpose 'order', ref_id = order id). Statuses:
  // online pending → paid | expired | cancelled; manual submitted → paid | rejected.
  await ensureColumn(db, 'payments', 'proof_path', 'TEXT');
  await ensureColumn(db, 'payments', 'proof_type', 'TEXT');
  await ensureColumn(db, 'payments', 'sender', 'TEXT');
  await ensureColumn(db, 'payments', 'method', 'TEXT');
  await ensureColumn(db, 'payments', 'submitted_at', 'TEXT');
  await ensureColumn(db, 'payments', 'reviewed_by', 'TEXT');
  await ensureColumn(db, 'payments', 'reviewed_at', 'TEXT');
  await ensureColumn(db, 'payments', 'reject_reason', 'TEXT');

  // Product pages are /produk/<slug>; the id stays the stable key. Rows seeded
  // before slugs existed get slug = id; a product that is or was active has
  // published_at set (locks the slug).
  await ensureColumn(db, 'products', 'slug', 'TEXT');
  await ensureColumn(db, 'products', 'seo_title', 'TEXT');
  await ensureColumn(db, 'products', 'seo_description', 'TEXT');
  await ensureColumn(db, 'products', 'og_image_url', 'TEXT');
  await ensureColumn(db, 'products', 'published_at', 'TEXT');
  await db.execute('UPDATE products SET slug = id WHERE slug IS NULL');
  await db.execute("UPDATE products SET published_at = updated_at WHERE published_at IS NULL AND status = 'active'");
  await db.execute('CREATE UNIQUE INDEX IF NOT EXISTS products_slug ON products(slug) WHERE slug IS NOT NULL');
  // Bookings remember which mentoring product (plan) was booked; NULL = before plans were products.
  await ensureColumn(db, 'bookings', 'product_id', 'TEXT');
  await ensureColumn(db, 'products', 'kit_id', 'TEXT');

  await carryOverLegacyMentors(db);
}

// ALTER TABLE ADD COLUMN has no "IF NOT EXISTS" — re-running it on an
// already-migrated table errors, so check PRAGMA table_info first.
async function ensureColumn(db: Client, table: string, column: string, ddlType: string): Promise<void> {
  const info = await db.execute(`PRAGMA table_info(${table})`);
  const exists = info.rows.some((row) => row.name === column);
  if (!exists) await db.execute(`ALTER TABLE ${table} ADD COLUMN ${column} ${ddlType}`);
}

// One-time carryover from the pre-Phase-2 whole-document `mentors` key in
// config_documents into the new per-row table, so existing mentor content
// isn't lost when the storage model changes. Self-terminating: once the
// mentors table has any rows, this never runs again.
async function carryOverLegacyMentors(db: Client): Promise<void> {
  const countResult = await db.execute('SELECT COUNT(*) as count FROM mentors');
  const count = Number(countResult.rows[0]?.count ?? 0);
  if (count > 0) return;

  const legacyResult = await db.execute({
    sql: 'SELECT data FROM config_documents WHERE key = ?',
    args: ['mentors'],
  });
  const legacyRow = legacyResult.rows[0];
  if (!legacyRow) return;

  const legacyMentors = JSON.parse(legacyRow.data as string) as MentorConfig[];
  if (legacyMentors.length === 0) return;

  const now = new Date().toISOString();
  await db.batch(
    legacyMentors.map((mentor) => ({
      sql: `INSERT INTO mentors
              (id, name, whatsapp, bio, detail_profile, avatar, expertise, work_experience, schedule, platforms,
               verification_status, submitted_at, created_at, updated_at)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'verified', ?, ?, ?)`,
      args: [
        mentor.id, mentor.name, mentor.whatsapp, mentor.bio,
        mentor.detailProfile ?? null, mentor.avatar ?? null,
        JSON.stringify(mentor.expertise), JSON.stringify(mentor.workExperience ?? []), JSON.stringify(mentor.schedule),
        mentor.platforms ? JSON.stringify(mentor.platforms) : null,
        mentor.updatedAt ?? now, mentor.updatedAt ?? now, mentor.updatedAt ?? now,
      ],
    })),
    'write'
  );
}
