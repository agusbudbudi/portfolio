export type CommunityVisibility = 'admin' | 'public';

export type MembershipStatus = 'pending' | 'approved' | 'rejected' | 'left' | 'removed' | 'banned';

export type CommunityMemberAction = 'approve' | 'reject' | 'remove' | 'ban' | 'unban';

/** GET /api/community. `visible: false` = this account must not see the menu at all. */
export type CommunityInfo =
  | { visible: false }
  | {
      visible: true;
      name: string;
      /** null = never requested (or the request was cancelled). Admins are always 'approved'. */
      status: MembershipStatus | null;
      isAdmin: boolean;
      /** ISO time from which a rejected/removed user may request again. */
      canRequestAt: string | null;
      joinedAt: string | null;
      /** False until an approved member has opened the menu once. */
      seen: boolean;
      /** Approved members only; null for everyone else. */
      memberCount: number | null;
      /** Up to 3 latest approved members, newest first; empty for everyone else. */
      recentMembers: CommunityMemberPreview[];
      /** Messages from others since this member or admin last read; 0 for non-members. */
      unreadCount: number;
      /** Why the admin turned the request down; only set while status is 'rejected'. */
      rejectionReason: string | null;
      /** Set while an approved member may read but not send. */
      mutedUntil: string | null;
      /** Admin only: reports nobody has handled. */
      reportCount: number | null;
      /** Admin only. */
      pendingCount: number | null;
      /** Admin only. */
      visibility: CommunityVisibility | null;
    };

/** What members may see about each other: never email. */
export interface CommunityMemberPreview {
  name: string;
  avatarUrl: string | null;
}

/** Admin list row. Carries email: never send this shape to members. */
export interface CommunityMemberRecord {
  userId: string;
  name: string;
  email: string;
  avatarUrl: string | null;
  status: MembershipStatus;
  joinAnswer: string;
  requestedAt: string;
  decidedAt: string | null;
  mutedUntil: string | null;
}

export interface CommunityAuthor {
  id: string;
  name: string;
  avatarUrl: string | null;
  isAdmin: boolean;
}

/** A message as members receive it. A deleted one has an empty body. Never carries email. */
export interface CommunityLinkPreview {
  url: string;
  title: string;
  description: string | null;
  /** https only. */
  thumbnail: string | null;
  source: string;
}

export interface CommunityReaction {
  emoji: string;
  count: number;
  /** The viewer reacted with this one. */
  mine: boolean;
  /** Display names, for the tooltip. */
  names: string[];
}

export interface CommunityMessage {
  id: number;
  /** Set only on the viewer's own messages, to match optimistic sends. */
  clientId: string | null;
  threadRootId: number | null;
  author: CommunityAuthor;
  body: string;
  deletedBy: 'self' | 'admin' | null;
  linkPreview: CommunityLinkPreview | null;
  reactions: CommunityReaction[];
  createdAt: string;
  /** Set once the author has changed the text. */
  editedAt: string | null;
  replyCount: number;
  lastReplyAt: string | null;
  rev: number;
  mine: boolean;
}

export interface CommunityTimeline {
  messages: CommunityMessage[];
  /** Position to poll from. */
  rev: number;
  hasMore: boolean;
  mutedUntil?: string | null;
  pinned?: CommunityMessage | null;
  /** Oldest unread timeline message from someone else, even if not in this page. */
  firstUnreadId?: number | null;
  /** Newest message of any kind, thread replies included: what "read" marks. */
  latestId?: number;
}

export type CommunityChanges =
  | { reset: false; messages: CommunityMessage[]; rev: number; mutedUntil?: string | null; pinned?: CommunityMessage | null }
  /** Too far behind: reload the latest page. */
  | { reset: true };

/** Admin only. Includes the text even if the message has since been deleted. */
export interface CommunityReport {
  id: number;
  reason: string;
  createdAt: string;
  reporterName: string;
  messageId: number;
  /** As it was when reported. */
  body: string;
  editedSinceReport: boolean;
  messageDeleted: boolean;
  authorId: string;
  authorName: string;
  authorAvatarUrl: string | null;
}
