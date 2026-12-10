import test from 'node:test';
import assert from 'node:assert/strict';
import {
  DEFAULT_SITE_URL,
  GOOGLE_SITE_VERIFICATION,
  GOOGLE_SITE_VERIFICATIONS,
  resolveCanonicalUrl,
  resolveSiteUrl,
} from '../src/lib/site.js';

test('resolveSiteUrl defaults to the zero-cost workers.dev production origin', () => {
  const url = resolveSiteUrl();
  assert.equal(DEFAULT_SITE_URL, 'https://nutrition-blog.adevdam.workers.dev');
  assert.equal(url.origin, DEFAULT_SITE_URL);
});

test('GOOGLE_SITE_VERIFICATIONS exposes Search Console verification tokens for authorized owners', () => {
  assert.equal(GOOGLE_SITE_VERIFICATION, 'sxv_V2LlD2SEswQlWM008OH3d9cbU2ENL3mZu7xrR-0');
  assert.deepEqual(GOOGLE_SITE_VERIFICATIONS, [
    'sxv_V2LlD2SEswQlWM008OH3d9cbU2ENL3mZu7xrR-0',
    'WZJSNdErCctQWihhGiJMx5ddZig1Tp2UMzMSV2eKveI',
  ]);
});

test('resolveSiteUrl preserves an explicit site URL when configured', () => {
  const custom = new URL('https://example.com/subpath');
  assert.equal(resolveSiteUrl(custom), custom);
});

test('resolveCanonicalUrl drops non-root trailing slashes to match Cloudflare drop-trailing-slash and sitemap.xml', () => {
  assert.equal(resolveCanonicalUrl('/'), `${DEFAULT_SITE_URL}/`);
  assert.equal(resolveCanonicalUrl('/blog/'), `${DEFAULT_SITE_URL}/blog`);
  assert.equal(
    resolveCanonicalUrl('/blog/la-importancia-del-desayuno/'),
    `${DEFAULT_SITE_URL}/blog/la-importancia-del-desayuno`
  );
  assert.equal(resolveCanonicalUrl('/servicios'), `${DEFAULT_SITE_URL}/servicios`);
});
