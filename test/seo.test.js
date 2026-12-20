import test from 'node:test';
import assert from 'node:assert/strict';
import { toSlug, passwordProblem, makeSessionToken, readSessionToken, createHandler } from '../api/handler.js';

test('toSlug produces a crawlable lowercase slug', () => {
  assert.equal(toSlug('Pentingnya Literasi Islam!'), 'pentingnya-literasi-islam');
  assert.equal(toSlug('  Pendidikan Santri  '), 'pendidikan-santri');
});

test('password policy requires at least 12 characters', () => {
  assert.match(passwordProblem('pendek'), /minimal 12 karakter/);
  assert.equal(passwordProblem('password-aman-123'), '');
});

test('session token can be read by the signing secret', () => {
  const old = process.env.SESSION_SECRET;
  process.env.SESSION_SECRET = 'test-session-secret-minimum-32-characters';
  const token = makeSessionToken({ id: '123e4567-e89b-12d3-a456-426614174000', session_version: 1 }, 1000);
  assert.deepEqual(readSessionToken(`mm_session=${token}`, 2000), {
    id: '123e4567-e89b-12d3-a456-426614174000', v: 1, exp: 28801
  });
  if (old === undefined) delete process.env.SESSION_SECRET; else process.env.SESSION_SECRET = old;
});

function responseMock() {
  return {
    statusCode: 200,
    headers: {},
    setHeader(name, value) { this.headers[name.toLowerCase()] = value; },
    get headersSent() { return this.finished === true; },
    end(body = '') { this.finished = true; this.body = body; }
  };
}

async function invoke(handler, url) {
  const req = { method: 'GET', url, headers: { host: 'media.example.test' } };
  const res = responseMock();
  await handler(req, res);
  return res;
}

test('production robots exposes sitemap and allows public crawling', async () => {
  const oldEnv = { VERCEL_ENV: process.env.VERCEL_ENV, NODE_ENV: process.env.NODE_ENV, PUBLIC_SITE_URL: process.env.PUBLIC_SITE_URL };
  process.env.VERCEL_ENV = 'production'; process.env.NODE_ENV = 'production'; process.env.PUBLIC_SITE_URL = 'https://example.vercel.app';
  const handler = createHandler({ q: async () => [] });
  const res = await invoke(handler, '/api/handler?p=robots.txt');
  assert.equal(res.statusCode, 200);
  assert.match(res.body, /Allow: \/\nDisallow: \/admin/);
  assert.match(res.body, /Sitemap: https:\/\/example\.vercel\.app\/sitemap\.xml/);
  for (const [key, value] of Object.entries(oldEnv)) if (value === undefined) delete process.env[key]; else process.env[key] = value;
});

test('sitemap includes only returned published rows and has valid XML structure', async () => {
  const oldEnv = { VERCEL_ENV: process.env.VERCEL_ENV, NODE_ENV: process.env.NODE_ENV, PUBLIC_SITE_URL: process.env.PUBLIC_SITE_URL };
  process.env.VERCEL_ENV = 'production'; process.env.NODE_ENV = 'production'; process.env.PUBLIC_SITE_URL = 'https://example.vercel.app';
  const rows = [{ id: '1', title: 'Literasi', slug: 'literasi-islam', publication_type: 'work', published_at: '2026-12-20T00:00:00Z', updated_at: '2026-12-20T00:00:00Z' }];
  const handler = createHandler({ q: async () => rows });
  const res = await invoke(handler, '/api/handler?p=sitemap.xml');
  assert.equal(res.statusCode, 200);
  assert.equal(res.headers['content-type'], 'application/xml; charset=utf-8');
  assert.match(res.body, /<urlset xmlns="http:\/\/www\.sitemaps\.org\/schemas\/sitemap\/0\.9">/);
  assert.match(res.body, /https:\/\/example\.vercel\.app\/karya\/literasi-islam/);
  assert.doesNotMatch(res.body, /\/admin/);
  for (const [key, value] of Object.entries(oldEnv)) if (value === undefined) delete process.env[key]; else process.env[key] = value;
});

test('public SEO shell contains canonical and article JSON-LD', async () => {
  const oldEnv = { VERCEL_ENV: process.env.VERCEL_ENV, NODE_ENV: process.env.NODE_ENV, PUBLIC_SITE_URL: process.env.PUBLIC_SITE_URL };
  process.env.VERCEL_ENV = 'production'; process.env.NODE_ENV = 'production'; process.env.PUBLIC_SITE_URL = 'https://example.vercel.app';
  const pub = { title: 'Literasi Islam', slug: 'literasi-islam', description: 'Literasi untuk santri.', publication_type: 'work', published_at: '2026-12-20T00:00:00Z', updated_at: '2026-12-20T00:00:00Z', cover_path: null };
  const handler = createHandler({ q: async (query) => /from publications where status = 'published' and slug/.test(query) ? [pub] : [], signUrl: async () => null, blobGet: async () => null });
  const res = await invoke(handler, '/api/handler?p=__seo&path=/karya/literasi-islam');
  assert.equal(res.statusCode, 200);
  assert.match(res.body, /<link rel="canonical" href="https:\/\/example\.vercel\.app\/karya\/literasi-islam"\>/);
  assert.match(res.body, /"@type":"Article"/);
  assert.match(res.body, /<h1>Literasi Islam<\/h1>/);
  for (const [key, value] of Object.entries(oldEnv)) if (value === undefined) delete process.env[key]; else process.env[key] = value;
});
