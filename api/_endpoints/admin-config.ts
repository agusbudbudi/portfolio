import type { VercelRequest, VercelResponse } from '@vercel/node';
import { resolveAdminSession, resolveSession } from '../_lib/auth.js';
import {
  readAnnouncementBanner, readPopupBanner, readBookingRules, readQaLibraryCategories, readSkills, readTools, readTopics,
  writeAnnouncementBanner, writePopupBanner, writeBookingRules, writeQaLibraryCategories, writeSkills, writeTools, writeTopics,
} from '../_lib/configStore.js';
import { listMentors } from '../_lib/mentorStore.js';
import { isCategoryInUse } from '../_lib/qaLibraryStore.js';
import { validateBookingRules, validateTopics } from '../../src/lib/configValidation.js';
import { validateSkills, validateTools } from '../../src/lib/portfolioValidation.js';
import { validateQaLibraryCategories } from '../../src/lib/qaLibraryValidation.js';
import { validateAnnouncementBanner } from '../../src/lib/announcementBanner.js';
import { validatePopupBanner } from '../../src/lib/popupBanner.js';

async function handleTopicsGet(_req: VercelRequest, res: VercelResponse) {
  const doc = await readTopics();
  res.setHeader('Cache-Control', 'public, max-age=0, s-maxage=60, stale-while-revalidate=300');
  return res.status(200).json(doc);
}

async function handleTopicsPut(req: VercelRequest, res: VercelResponse) {
  if (!(await resolveAdminSession(req, res))) return;

  const result = validateTopics(req.body);
  if (!result.ok) {
    return res.status(400).json({ error: 'invalid_topics', errors: result.errors });
  }

  // Referential integrity across resources: block dropping a topic id that a
  // mentor's expertise still references, even though mentors live in a
  // different document now.
  const nextIds = new Set(result.topics.map((t) => t.id));
  const mentors = await listMentors();
  const stillUsed = mentors.filter((m) => m.expertise.some((id) => !nextIds.has(id)));
  if (stillUsed.length > 0) {
    return res.status(400).json({
      error: 'topic_in_use',
      errors: [`Topic dipakai sebagai expertise oleh: ${stillUsed.map((m) => m.name).join(', ')}. Hapus dari mentor dulu.`],
    });
  }

  // Optimistic concurrency: client echoes the updatedAt it loaded, applied
  // atomically as part of the write itself (see writeTopics).
  const clientVersion = req.headers['x-topics-updated-at'];
  const write = await writeTopics({ topics: result.topics }, typeof clientVersion === 'string' ? clientVersion : undefined);
  if (!write.ok) {
    return res.status(409).json({ error: 'conflict', current: write.current });
  }

  res.setHeader('Cache-Control', 'no-store');
  return res.status(200).json(write.doc);
}

async function handleTopics(req: VercelRequest, res: VercelResponse) {
  if (req.method === 'GET') return handleTopicsGet(req, res);
  if (req.method === 'PUT') return handleTopicsPut(req, res);
  res.setHeader('Allow', 'GET, PUT');
  return res.status(405).json({ error: 'method_not_allowed' });
}

async function handleToolsGet(_req: VercelRequest, res: VercelResponse) {
  const doc = await readTools();
  res.setHeader('Cache-Control', 'public, max-age=0, s-maxage=60, stale-while-revalidate=300');
  return res.status(200).json(doc);
}

async function handleToolsPut(req: VercelRequest, res: VercelResponse) {
  // Any authenticated user can extend the shared tools list (needed for portfolio building).
  if (!(await resolveSession(req, res))) return;

  const result = validateTools(req.body);
  if (!result.ok) {
    return res.status(400).json({ error: 'invalid_tools', errors: result.errors });
  }

  // Optimistic concurrency: client echoes the updatedAt it loaded, applied
  // atomically as part of the write itself (see writeTools).
  const clientVersion = req.headers['x-tools-updated-at'];
  const write = await writeTools({ tools: result.tools }, typeof clientVersion === 'string' ? clientVersion : undefined);
  if (!write.ok) {
    return res.status(409).json({ error: 'conflict', current: write.current });
  }

  res.setHeader('Cache-Control', 'no-store');
  return res.status(200).json(write.doc);
}

async function handleTools(req: VercelRequest, res: VercelResponse) {
  if (req.method === 'GET') return handleToolsGet(req, res);
  if (req.method === 'PUT') return handleToolsPut(req, res);
  res.setHeader('Allow', 'GET, PUT');
  return res.status(405).json({ error: 'method_not_allowed' });
}

async function handleSkillsGet(_req: VercelRequest, res: VercelResponse) {
  const doc = await readSkills();
  res.setHeader('Cache-Control', 'public, max-age=0, s-maxage=60, stale-while-revalidate=300');
  return res.status(200).json(doc);
}

async function handleSkillsPut(req: VercelRequest, res: VercelResponse) {
  // Any authenticated user can extend the shared skills list (needed for portfolio building).
  if (!(await resolveSession(req, res))) return;

  const result = validateSkills(req.body);
  if (!result.ok) {
    return res.status(400).json({ error: 'invalid_skills', errors: result.errors });
  }

  // Optimistic concurrency: client echoes the updatedAt it loaded, applied
  // atomically as part of the write itself (see writeSkills).
  const clientVersion = req.headers['x-skills-updated-at'];
  const write = await writeSkills({ skills: result.skills }, typeof clientVersion === 'string' ? clientVersion : undefined);
  if (!write.ok) {
    return res.status(409).json({ error: 'conflict', current: write.current });
  }

  res.setHeader('Cache-Control', 'no-store');
  return res.status(200).json(write.doc);
}

async function handleSkills(req: VercelRequest, res: VercelResponse) {
  if (req.method === 'GET') return handleSkillsGet(req, res);
  if (req.method === 'PUT') return handleSkillsPut(req, res);
  res.setHeader('Allow', 'GET, PUT');
  return res.status(405).json({ error: 'method_not_allowed' });
}

async function handleBookingRulesGet(_req: VercelRequest, res: VercelResponse) {
  const doc = await readBookingRules();
  res.setHeader('Cache-Control', 'public, max-age=0, s-maxage=60, stale-while-revalidate=300');
  return res.status(200).json(doc);
}

async function handleBookingRulesPut(req: VercelRequest, res: VercelResponse) {
  if (!(await resolveAdminSession(req, res))) return;

  const result = validateBookingRules(req.body);
  if (!result.ok) {
    return res.status(400).json({ error: 'invalid_booking_rules', errors: result.errors });
  }

  // Optimistic concurrency: client echoes the updatedAt it loaded, applied
  // atomically as part of the write itself (see writeBookingRules).
  const clientVersion = req.headers['x-booking-rules-updated-at'];
  const write = await writeBookingRules(
    { metadata: result.metadata, availableDays: result.availableDays, bookingRules: result.bookingRules },
    typeof clientVersion === 'string' ? clientVersion : undefined
  );
  if (!write.ok) {
    return res.status(409).json({ error: 'conflict', current: write.current });
  }

  res.setHeader('Cache-Control', 'no-store');
  return res.status(200).json(write.doc);
}

async function handleBookingRules(req: VercelRequest, res: VercelResponse) {
  if (req.method === 'GET') return handleBookingRulesGet(req, res);
  if (req.method === 'PUT') return handleBookingRulesPut(req, res);
  res.setHeader('Allow', 'GET, PUT');
  return res.status(405).json({ error: 'method_not_allowed' });
}

async function handleQaLibraryCategoriesGet(_req: VercelRequest, res: VercelResponse) {
  const doc = await readQaLibraryCategories();
  res.setHeader('Cache-Control', 'public, max-age=0, s-maxage=60, stale-while-revalidate=300');
  return res.status(200).json(doc);
}

async function handleQaLibraryCategoriesPut(req: VercelRequest, res: VercelResponse) {
  // Admin-only, unlike tools/skills — categories are curated taxonomy for
  // article organization, not a shared self-serve lookup.
  if (!(await resolveAdminSession(req, res))) return;

  const result = validateQaLibraryCategories(req.body);
  if (!result.ok) {
    return res.status(400).json({ error: 'invalid_categories', errors: result.errors });
  }

  // Referential integrity: block dropping a category id that a published or
  // draft article still references (mirrors handleTopicsPut's mentor check).
  const nextIds = new Set(result.categories.map((c) => c.id));
  const { categories: currentCategories } = await readQaLibraryCategories();
  const removedIds = currentCategories.map((c) => c.id).filter((id) => !nextIds.has(id));
  for (const removedId of removedIds) {
    if (await isCategoryInUse(removedId)) {
      return res.status(400).json({
        error: 'category_in_use',
        errors: [`Category "${removedId}" masih dipakai oleh artikel. Hapus/ganti kategori artikel itu dulu.`],
      });
    }
  }

  // Optimistic concurrency: client echoes the updatedAt it loaded, applied
  // atomically as part of the write itself (see writeQaLibraryCategories).
  const clientVersion = req.headers['x-qa-library-categories-updated-at'];
  const write = await writeQaLibraryCategories(
    { categories: result.categories },
    typeof clientVersion === 'string' ? clientVersion : undefined
  );
  if (!write.ok) {
    return res.status(409).json({ error: 'conflict', current: write.current });
  }

  res.setHeader('Cache-Control', 'no-store');
  return res.status(200).json(write.doc);
}

async function handleQaLibraryCategories(req: VercelRequest, res: VercelResponse) {
  if (req.method === 'GET') return handleQaLibraryCategoriesGet(req, res);
  if (req.method === 'PUT') return handleQaLibraryCategoriesPut(req, res);
  res.setHeader('Allow', 'GET, PUT');
  return res.status(405).json({ error: 'method_not_allowed' });
}

// Site-wide top banner. GET is public (every page reads it, edge-cached ~60s
// like the other config docs); PUT is admin-only with the same CAS header.
async function handleAnnouncementBanner(req: VercelRequest, res: VercelResponse) {
  if (req.method === 'GET') {
    const doc = await readAnnouncementBanner();
    res.setHeader('Cache-Control', 'public, max-age=0, s-maxage=60, stale-while-revalidate=300');
    return res.status(200).json(doc);
  }
  if (req.method === 'PUT') {
    if (!(await resolveAdminSession(req, res))) return;
    const body = typeof req.body === 'object' && req.body !== null ? (req.body as { banner?: unknown }) : {};
    const result = validateAnnouncementBanner(body.banner);
    if (!result.ok) return res.status(400).json({ error: 'invalid_banner', errors: result.errors });
    const clientVersion = req.headers['x-announcement-banner-updated-at'];
    const write = await writeAnnouncementBanner(result.banner, typeof clientVersion === 'string' ? clientVersion : undefined);
    if (!write.ok) return res.status(409).json({ error: 'conflict', current: write.current });
    res.setHeader('Cache-Control', 'no-store');
    return res.status(200).json(write.doc);
  }
  res.setHeader('Allow', 'GET, PUT');
  return res.status(405).json({ error: 'method_not_allowed' });
}

// First-visit popup banner: same contract as the top banner (public GET,
// edge-cached ~60s; admin PUT with its own CAS header).
async function handlePopupBanner(req: VercelRequest, res: VercelResponse) {
  if (req.method === 'GET') {
    const doc = await readPopupBanner();
    res.setHeader('Cache-Control', 'public, max-age=0, s-maxage=60, stale-while-revalidate=300');
    return res.status(200).json(doc);
  }
  if (req.method === 'PUT') {
    if (!(await resolveAdminSession(req, res))) return;
    const body = typeof req.body === 'object' && req.body !== null ? (req.body as { popup?: unknown }) : {};
    const result = validatePopupBanner(body.popup);
    if (!result.ok) return res.status(400).json({ error: 'invalid_popup', errors: result.errors });
    const clientVersion = req.headers['x-popup-banner-updated-at'];
    const write = await writePopupBanner(result.popup, typeof clientVersion === 'string' ? clientVersion : undefined);
    if (!write.ok) return res.status(409).json({ error: 'conflict', current: write.current });
    res.setHeader('Cache-Control', 'no-store');
    return res.status(200).json(write.doc);
  }
  res.setHeader('Allow', 'GET, PUT');
  return res.status(405).json({ error: 'method_not_allowed' });
}

export default async function handler(req: VercelRequest, res: VercelResponse) {
  const { resource } = req.query;

  if (resource === 'topics') return handleTopics(req, res);
  if (resource === 'tools') return handleTools(req, res);
  if (resource === 'skills') return handleSkills(req, res);
  if (resource === 'booking-rules') return handleBookingRules(req, res);
  if (resource === 'qa-library-categories') return handleQaLibraryCategories(req, res);
  if (resource === 'announcement-banner') return handleAnnouncementBanner(req, res);
  if (resource === 'popup-banner') return handlePopupBanner(req, res);
  return res.status(404).json({ error: 'not_found' });
}
