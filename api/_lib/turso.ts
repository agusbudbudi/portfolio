// Turso (libSQL) client + schema bootstrap. Talks over HTTP, not a native
// binding, so it's safe in Vercel's serverless Node runtime.
import { createClient, type Client } from '@libsql/client';
import type { MentorConfig } from '../../src/types/mentoring';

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
      // Community group chat (docs: PRD Community Chat). One row today; the
      // model allows more. visibility 'admin' hides the menu from everyone else.
      `CREATE TABLE IF NOT EXISTS communities (
        id TEXT PRIMARY KEY,
        name TEXT NOT NULL,
        access_type TEXT NOT NULL DEFAULT 'free',
        visibility TEXT NOT NULL DEFAULT 'admin',
        created_at TEXT NOT NULL
      )`,
      `CREATE TABLE IF NOT EXISTS community_members (
        community_id TEXT NOT NULL,
        user_id TEXT NOT NULL,
        status TEXT NOT NULL,
        join_answer TEXT NOT NULL,
        guidelines_version INTEGER NOT NULL,
        guidelines_accepted_at TEXT NOT NULL,
        requested_at TEXT NOT NULL,
        decided_at TEXT,
        decided_by TEXT,
        last_seen_at TEXT,
        PRIMARY KEY (community_id, user_id)
      )`,
      `CREATE INDEX IF NOT EXISTS community_members_status ON community_members(community_id, status)`,
      // `rev` is bumped (from communities.last_rev) on every change to a row,
      // so clients can ask for "everything after rev N", unsends included.
      `CREATE TABLE IF NOT EXISTS community_messages (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        community_id TEXT NOT NULL,
        user_id TEXT NOT NULL,
        client_id TEXT NOT NULL,
        body TEXT NOT NULL,
        thread_root_id INTEGER,
        reply_count INTEGER NOT NULL DEFAULT 0,
        last_reply_at TEXT,
        link_preview TEXT,
        rev INTEGER NOT NULL,
        created_at TEXT NOT NULL,
        deleted_at TEXT,
        deleted_by TEXT
      )`,
      `CREATE UNIQUE INDEX IF NOT EXISTS community_messages_client ON community_messages(user_id, client_id)`,
      `CREATE INDEX IF NOT EXISTS community_messages_rev ON community_messages(community_id, rev)`,
      `CREATE INDEX IF NOT EXISTS community_messages_thread ON community_messages(community_id, thread_root_id, id)`,
      // Admins are members by role and have no community_members row, so their
      // read position lives here.
      `CREATE TABLE IF NOT EXISTS community_admin_reads (
        community_id TEXT NOT NULL,
        user_id TEXT NOT NULL,
        last_read_message_id INTEGER NOT NULL,
        PRIMARY KEY (community_id, user_id)
      )`,
      `CREATE TABLE IF NOT EXISTS community_reactions (
        message_id INTEGER NOT NULL,
        user_id TEXT NOT NULL,
        emoji TEXT NOT NULL,
        created_at TEXT NOT NULL,
        PRIMARY KEY (message_id, user_id, emoji)
      )`,
      `CREATE TABLE IF NOT EXISTS community_reports (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        community_id TEXT NOT NULL,
        message_id INTEGER NOT NULL,
        reporter_id TEXT NOT NULL,
        reason TEXT NOT NULL,
        status TEXT NOT NULL DEFAULT 'open',
        created_at TEXT NOT NULL,
        resolved_at TEXT,
        resolved_by TEXT
      )`,
      `CREATE UNIQUE INDEX IF NOT EXISTS community_reports_once ON community_reports(message_id, reporter_id)`,
      `CREATE INDEX IF NOT EXISTS community_reports_status ON community_reports(community_id, status)`,
    ],
    'write'
  );

  await ensureColumn(db, 'portfolios', 'owner_id', 'TEXT');
  // Visible time from the first question to Kirim (first submission only).
  await ensureColumn(db, 'feedback_responses', 'duration_ms', 'INTEGER');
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
  // Public share link for a finished QA Simulator portfolio. NULL = private
  // (the default); a random token = anyone with the link can view it. Turning
  // sharing off clears it, turning it back on mints a new token, so a leaked
  // old link stays dead.
  await ensureColumn(db, 'qa_simulator_progress', 'share_id', 'TEXT');
  await db.execute(
    'CREATE UNIQUE INDEX IF NOT EXISTS qa_simulator_progress_share_id ON qa_simulator_progress(share_id) WHERE share_id IS NOT NULL'
  );

  await ensureColumn(db, 'communities', 'last_rev', 'INTEGER NOT NULL DEFAULT 0');
  await ensureColumn(db, 'community_members', 'last_read_message_id', 'INTEGER');
  await ensureColumn(db, 'community_members', 'muted_until', 'TEXT');
  await ensureColumn(db, 'community_members', 'decision_reason', 'TEXT');
  await ensureColumn(db, 'communities', 'pinned_message_id', 'INTEGER');
  await ensureColumn(db, 'community_messages', 'edited_at', 'TEXT');
  // The text as it was reported, so a later edit can't hide it from the admin.
  await ensureColumn(db, 'community_reports', 'body_snapshot', 'TEXT');
  await db.execute({
    sql: `INSERT OR IGNORE INTO communities (id, name, created_at) VALUES ('main', 'Mentor.QA Community', ?)`,
    args: [new Date().toISOString()],
  });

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
