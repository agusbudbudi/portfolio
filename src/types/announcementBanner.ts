// Site-wide top banner (event / promo strip above the header), edited by the
// admin in /dashboard/top-banner and stored as one `config_documents` row
// (key `announcement-banner`). Shared by the API and the app: keep it free of
// browser-only imports.

/** Text + button colour on the banner. `auto` picks the one with better contrast. */
export type BannerTextTone = 'auto' | 'light' | 'dark';

export interface AnnouncementBanner {
  /** Show / hide switch. The banner also needs a title and to be inside its schedule. */
  enabled: boolean;
  /** Transparent icon or illustration (Blob URL); fixed height, width follows its ratio. */
  iconUrl?: string;
  title: string;
  subtitle?: string;
  /** Button text; shown only together with `ctaUrl`. */
  ctaLabel?: string;
  /** `/path` (same tab) or `https://…` (new tab). */
  ctaUrl?: string;
  /** Gradient start and end, `#rrggbb`. Same value twice = solid colour. */
  colorFrom: string;
  colorTo: string;
  /** CSS linear-gradient angle in degrees (90 = left to right). */
  angle: number;
  textTone: BannerTextTone;
  /** Optional schedule (ISO). Outside it the banner stays hidden even when enabled. */
  startsAt?: string;
  endsAt?: string;
}

export interface AnnouncementBannerDocument {
  banner: AnnouncementBanner;
  /** Absent until the first admin save. Also the dismiss version: a new save shows the banner again. */
  updatedAt?: string;
}
