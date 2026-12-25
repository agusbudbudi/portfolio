// Shared paths of the /qa-simulator landing. The landing's copy lives in
// data/landingContent.ts; search engines never run the SPA (vercel.json sends
// them to api/qa-library-og.ts), they read that copy through
// data/simulatorSeo.ts. The FAQ comes from Admin > Content > FAQ.

export const FEATURED_PROJECT_ID = 'splitbill';
export const FEATURED_PROJECT_PATH = `/qa-simulator/${FEATURED_PROJECT_ID}`;
