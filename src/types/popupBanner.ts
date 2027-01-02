// First-visit popup banner (promo image in a modal over the page), edited by
// the admin in /dashboard/popup-banner and stored as one `config_documents`
// row (key `popup-banner`). Shared by the API and the app: keep it free of
// browser-only imports.

export interface PopupBanner {
  /** Show / hide switch. The popup also needs an image and to be inside its schedule. */
  enabled: boolean;
  /** Promo image (public Blob URL), shown whole at its own ratio. */
  imageUrl?: string;
  /** Alt text: what the image says, for screen readers. */
  imageAlt?: string;
  /** Where a click on the image goes: `/path` (same tab) or `https://…` (new tab). None = image only. */
  linkUrl?: string;
  /** Optional schedule (ISO). Outside it the popup stays hidden even when enabled. */
  startsAt?: string;
  endsAt?: string;
}

export interface PopupBannerDocument {
  popup: PopupBanner;
  /** Absent until the first admin save. Also the "seen" version: a new save shows the popup again. */
  updatedAt?: string;
}
