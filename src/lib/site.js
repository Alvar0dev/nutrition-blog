/**
 * Canonical public production origin on Cloudflare Workers Static Assets (zero-cost tier).
 */
export const DEFAULT_SITE_URL = 'https://nutrition-blog.adevdam.workers.dev';

/**
 * Resolves the effective site URL from Astro's `site` configuration with a single shared fallback.
 *
 * @param {URL | undefined} site
 * @returns {URL}
 */
export function resolveSiteUrl(site) {
  return site ?? new URL(DEFAULT_SITE_URL);
}

/**
 * Builds the canonical URL without trailing slashes on non-root paths, matching
 * `sitemap.xml` and Cloudflare `htmlHandling: 'drop-trailing-slash'`.
 *
 * @param {string} pathname
 * @param {URL | undefined} [site]
 * @returns {string}
 */
export function resolveCanonicalUrl(pathname, site) {
  const normalizedPath = pathname && pathname !== '/' ? pathname.replace(/\/+$/, '') : '/';
  return new URL(normalizedPath, resolveSiteUrl(site)).href;
}
