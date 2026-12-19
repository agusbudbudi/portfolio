// One width for the right-hand column on every Review Mentor screen (request
// wizard, request status, result, request details, revision check, mentor
// workspace), so the side panels line up from page to page.

/** Two columns from lg: content + the 380px side column. */
export const REVIEW_SPLIT = 'grid gap-3 md:gap-4 lg:grid-cols-[minmax(0,1fr)_380px]';

/** Flex item width of the side column where a flex row is used (the mentor workspace). */
export const REVIEW_ASIDE_FLEX = 'flex-[1_1_320px] lg:flex-[0_0_380px]';
