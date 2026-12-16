// Resolve an article author to a registered user, the same snapshot the admin
// form's author picker stores (authorUserId + name + avatar at save time).
import { listUsers } from '../../api/_lib/userStore.js';

/** Default author for course content: the Mentor QA Indonesia account's users.id. */
export const DEFAULT_AUTHOR_ID = '74754';

export interface ResolvedAuthor {
  authorName: string;
  authorUserId: string;
  authorAvatarUrl?: string;
}

export async function resolveAuthor(userId: string = DEFAULT_AUTHOR_ID): Promise<ResolvedAuthor> {
  const u = (await listUsers()).find((x) => x.id === userId.trim());
  if (!u) throw new Error(`User dengan id "${userId}" tidak ditemukan di tabel users.`);
  return { authorName: u.name, authorUserId: u.id, authorAvatarUrl: u.avatarUrl ?? undefined };
}
