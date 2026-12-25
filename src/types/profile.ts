// Own account, as returned by GET /api/profile (Profile page).
export interface AccountProfile {
  id: string;
  name: string;
  email: string;
  avatarUrl: string | null;
  roles: string[];
  createdAt: string;
  /** Latest name from Google; null until the first login since Profile shipped. */
  googleName: string | null;
  /** True once the user chose their own name (login then keeps it). */
  nameEdited: boolean;
  /** CV (public Blob URL); the same file the portfolio shows. */
  cvUrl: string | null;
}
