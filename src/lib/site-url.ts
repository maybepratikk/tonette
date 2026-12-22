// Apart from site.ts, which the package takes in too: there's no `process` in
// people's browsers.

const host = process.env.VERCEL_PROJECT_PRODUCTION_URL;

/** Where the site lives. Vercel gives its domain, also to previews. */
export const siteUrl =
  process.env.SITE_URL ?? (host ? `https://${host}` : "http://localhost:3000");
