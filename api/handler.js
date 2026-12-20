/* Media Madrasah — satu fungsi API untuk Vercel (Neon Postgres + Vercel Blob).
 * Semua rahasia (DATABASE_URL, SESSION_SECRET, BLOB_READ_WRITE_TOKEN, SETUP_TOKEN) hanya dibaca dari
 * environment variable server. Browser tidak pernah memegang kunci database atau kunci Blob. */
import crypto from 'node:crypto';
import { Readable } from 'node:stream';

const PDF_MAX = 500 * 1024 * 1024;
const COVER_MAX = 5 * 1024 * 1024;
const SESSION_SECONDS = 8 * 3600;
const COOKIE = 'mm_session';
const UUID = '[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}';
const PDF_PATH = new RegExp(`^pdfs/${UUID}\\.pdf$`);
const COVER_PATH = new RegExp(`^covers/${UUID}\\.jpg$`);
const ID_RE = new RegExp(`^${UUID}$`);
const USERNAME_RE = /^[A-Za-z0-9._-]{3,64}$/;
const TYPES = ['work', 'magazine_issue'];
const STATUSES = ['draft', 'published'];
const STAGES = ['review', 'editing', 'published'];
const PUBLIC_COLUMNS = 'id,title,slug,description,publication_type,semester,theme,status,published_at,display_order,cover_path';

class HttpError extends Error {
  constructor(status, message) { super(message); this.status = status; }
}

/* ---------- Utilitas murni (diekspor untuk pengujian) ---------- */
export const toSlug = (title) => (String(title).normalize('NFKD').replace(/[̀-ͯ]/g, '').toLowerCase()
  .replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 180).replace(/-+$/g, '') || 'publikasi');

export function passwordProblem(password) {
  if (typeof password !== 'string' || password.length < 12) return 'Password baru harus memiliki minimal 12 karakter.';
  if (Buffer.byteLength(password) > 72) return 'Password maksimal 72 karakter.';
  return '';
}

const scrypt = (password, salt, n, r, p) => new Promise((resolve, reject) => {
  crypto.scrypt(password, salt, 64, { N: n, r, p, maxmem: 128 * n * r * 2 }, (err, key) => (err ? reject(err) : resolve(key)));
});

export async function hashPassword(password) {
  const salt = crypto.randomBytes(16);
  const key = await scrypt(password, salt, 16384, 8, 1);
  return `scrypt$16384$8$1$${salt.toString('base64url')}$${key.toString('base64url')}`;
}

export async function verifyPassword(password, stored) {
  const [kind, n, r, p, salt, hash] = String(stored).split('$');
  if (kind !== 'scrypt' || !hash) return false;
  const want = Buffer.from(hash, 'base64url');
  const got = await scrypt(password, Buffer.from(salt, 'base64url'), +n, +r, +p);
  return want.length === got.length && crypto.timingSafeEqual(want, got);
}

const secret = () => {
  const s = process.env.SESSION_SECRET;
  if (!s || s.length < 32) throw new HttpError(500, 'SESSION_SECRET belum diatur di server (minimal 32 karakter).');
  return s;
};
const sign = (data) => crypto.createHmac('sha256', secret()).update(data).digest('base64url');

export function makeSessionToken(admin, now = Date.now()) {
  const payload = Buffer.from(JSON.stringify({ id: admin.id, v: admin.session_version, exp: Math.floor(now / 1000) + SESSION_SECONDS })).toString('base64url');
  return `${payload}.${sign(payload)}`;
}

export function readSessionToken(header, now = Date.now()) {
  const raw = String(header || '').split(';').map((c) => c.trim()).find((c) => c.startsWith(`${COOKIE}=`));
  if (!raw) return null;
  const [payload, mac] = raw.slice(COOKIE.length + 1).split('.');
  if (!payload || !mac) return null;
  const want = Buffer.from(sign(payload));
  const got = Buffer.from(mac);
  if (want.length !== got.length || !crypto.timingSafeEqual(want, got)) return null;
  try {
    const data = JSON.parse(Buffer.from(payload, 'base64url').toString());
    if (typeof data.id !== 'string' || !ID_RE.test(data.id) || !Number.isInteger(data.v) || data.exp * 1000 < now) return null;
    return data;
  } catch { return null; }
}

const cookieHeader = (value, maxAge) => `${COOKIE}=${value}; Path=/; HttpOnly; Secure; SameSite=Strict; Max-Age=${maxAge}`;
const digest = (v) => crypto.createHash('sha256').update(String(v)).digest();
const safeEqual = (a, b) => crypto.timingSafeEqual(digest(a), digest(b));
const clientIp = (req) => String(req.headers['x-real-ip'] || String(req.headers['x-forwarded-for'] || '').split(',')[0] || 'unknown').trim().slice(0, 64);

const text = (v, max, label, { required = false } = {}) => {
  if (v === undefined || v === null || v === '') {
    if (required) throw new HttpError(400, `${label} wajib diisi.`);
    return null;
  }
  if (typeof v !== 'string') throw new HttpError(400, `${label} tidak valid.`);
  const t = v.trim();
  if (required && !t) throw new HttpError(400, `${label} wajib diisi.`);
  if (t.length > max) throw new HttpError(400, `${label} maksimal ${max} karakter.`);
  return t || null;
};
const escapeHtml = (value) => String(value ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
const escapeXml = escapeHtml;
const siteUrl = (req) => {
  const configured = String(process.env.PUBLIC_SITE_URL || '').trim().replace(/\/+$/, '');
  if (configured) {
    try { const u = new URL(configured); if (u.protocol === 'https:' || u.protocol === 'http:') return u.origin; } catch { /* gunakan asal permintaan */ }
  }
  const host = String(req.headers['x-forwarded-host'] || req.headers.host || '').split(',')[0].trim();
  if (host) return `https://${host}`;
  return 'https://project-name.vercel.app';
};
const isPreview = (req) => process.env.VERCEL_ENV !== 'production' || process.env.NODE_ENV !== 'production';
const oneOf = (v, list, label) => {
  if (!list.includes(v)) throw new HttpError(400, `${label} tidak valid.`);
  return v;
};

/* ---------- Dependensi nyata (malas dimuat supaya mudah diuji) ---------- */
let sqlClient;
let tokenCache;
export function realDeps() {
  return {
    async q(query, params = []) {
      if (!sqlClient) {
        const { neon } = await import('@neondatabase/serverless');
        if (!process.env.DATABASE_URL) throw new HttpError(500, 'DATABASE_URL belum diatur di server.');
        sqlClient = neon(process.env.DATABASE_URL);
      }
      return sqlClient.query(query, params);
    },
    async blobGet(pathname) { const { get } = await import('@vercel/blob'); return get(pathname, { access: 'private' }); },
    async blobDel(paths) { const { del } = await import('@vercel/blob'); return del(paths); },
    async signUrl(pathname, ttlMs) {
      const { issueSignedToken, presignUrl } = await import('@vercel/blob');
      if (!tokenCache || tokenCache.validUntil - Date.now() < 3600e3) {
        tokenCache = await issueSignedToken({ pathname: '*', operations: ['get'], validUntil: Date.now() + 6 * 3600e3 });
      }
      const { presignedUrl } = await presignUrl(tokenCache, { operation: 'get', pathname, access: 'private', validUntil: Date.now() + ttlMs });
      return presignedUrl;
    },
    async handleUpload(options) { const { handleUpload } = await import('@vercel/blob/client'); return handleUpload(options); },
  };
}

/* ---------- Pembuat handler ---------- */
export function createHandler(deps = realDeps()) {
  const { q } = deps;

  const send = (res, status, body, headers = {}) => {
    res.statusCode = status;
    res.setHeader('Cache-Control', 'no-store');
    res.setHeader('X-Content-Type-Options', 'nosniff');
    for (const [k, v] of Object.entries(headers)) res.setHeader(k, v);
    res.setHeader('Content-Type', 'application/json; charset=utf-8');
    res.end(JSON.stringify(body));
  };
  const sendText = (res, status, body, contentType, headers = {}) => {
    res.statusCode = status;
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Content-Type', contentType);
    for (const [k, v] of Object.entries(headers)) res.setHeader(k, v);
    res.end(body);
  };

  const sameOrigin = (req) => {
    try { return !!req.headers.origin && new URL(req.headers.origin).host === req.headers.host; } catch { return false; }
  };

  async function currentAdmin(req) {
    const s = readSessionToken(req.headers.cookie);
    if (!s) return null;
    const rows = await q('select id, username, role, is_active, session_version from admins where id = $1', [s.id]);
    const a = rows[0];
    if (!a || !a.is_active || a.session_version !== s.v) return null;
    return a;
  }
  async function requireAdmin(req, { superOnly = false } = {}) {
    const a = await currentAdmin(req);
    if (!a) throw new HttpError(401, 'Sesi admin tidak valid. Silakan masuk kembali.');
    if (superOnly && a.role !== 'super_admin') throw new HttpError(403, 'Hanya super admin yang boleh melakukan ini.');
    return a;
  }
  const publicAdmin = (a) => ({ id: a.id, username: a.username, role: a.role });

  /* Pembatas percobaan: kunci per nama pengguna dan per alamat IP. */
  async function guardAttempts(keys, limit) {
    const rows = await q("select key, fails from login_attempts where key = any($1::text[]) and window_start > now() - interval '15 minutes'", [keys]);
    if (rows.some((r) => r.fails >= limit(r.key))) throw new HttpError(429, 'Terlalu banyak percobaan. Silakan coba lagi beberapa saat.');
  }
  const recordFail = (keys) => q(`insert into login_attempts (key, fails, window_start) select k, 1, now() from unnest($1::text[]) as k
    on conflict (key) do update set
      fails = case when login_attempts.window_start < now() - interval '15 minutes' then 1 else login_attempts.fails + 1 end,
      window_start = case when login_attempts.window_start < now() - interval '15 minutes' then now() else login_attempts.window_start end`, [keys]);
  const clearFails = (keys) => q('delete from login_attempts where key = any($1::text[])', [keys]);
  const limitFor = (key) => (key.startsWith('i:') ? 30 : 10);

  let dummyHash;

  async function coverUrl(row, mode) {
    if (!row.cover_path) return null;
    return mode === 'proxy' ? `/api/publications/${row.id}/cover` : deps.signUrl(row.cover_path, 2 * 3600e3);
  }

  /* Periksa berkas yang sudah diunggah langsung ke Blob: ada, ukuran wajar, dan isinya benar. */
  async function inspectBlob(pathname, max, magic, label) {
    let r;
    try { r = await deps.blobGet(pathname); } catch { r = null; }
    if (!r || r.statusCode !== 200) throw new HttpError(400, `${label} belum ditemukan di penyimpanan. Ulangi unggahan.`);
    const size = Number(r.blob.size);
    if (!size || size > max) { try { await r.stream.cancel(); } catch { /* abaikan */ } throw new HttpError(400, `Ukuran ${label.toLowerCase()} tidak valid.`); }
    const reader = r.stream.getReader();
    let head = new Uint8Array(0);
    while (head.length < magic.length) {
      const { value, done } = await reader.read();
      if (done) break;
      const merged = new Uint8Array(head.length + value.length);
      merged.set(head); merged.set(value, head.length);
      head = merged;
    }
    try { await reader.cancel(); } catch { /* abaikan */ }
    if (!magic.every((b, i) => head[i] === b)) throw new HttpError(400, `Isi ${label.toLowerCase()} bukan berkas yang valid.`);
    return size;
  }
  const PDF_MAGIC = [0x25, 0x50, 0x44, 0x46, 0x2d];
  const JPG_MAGIC = [0xff, 0xd8, 0xff];

  const uniqueError = (e) => {
    if (e && e.code === '23505') {
      const c = String(e.constraint || '');
      if (c.includes('slug')) return new HttpError(409, 'Publikasi dengan judul ini sudah ada.');
      if (c.includes('username')) return new HttpError(409, 'Username sudah dipakai.');
      if (c.includes('order')) return new HttpError(409, 'Urutan sedang berubah. Coba lagi.');
      return new HttpError(409, 'Berkas ini sudah dipakai oleh publikasi lain.');
    }
    return e;
  };

  /* ---------- Rute ---------- */
  const routes = [];
  const on = (method, pattern, fn) => routes.push({ method, pattern, fn });

  on('GET', /^\/robots\.txt$/, async ({ req, res }) => {
    const base = siteUrl(req);
    const preview = isPreview(req);
    const body = preview
      ? 'User-agent: *\nDisallow: /\n'
      : `User-agent: *\nAllow: /\nDisallow: /admin\nDisallow: /api/\n\nSitemap: ${base}/sitemap.xml\n`;
    sendText(res, 200, body, 'text/plain; charset=utf-8', {
      'Cache-Control': preview ? 'no-store' : 'public, max-age=3600, s-maxage=3600',
      ...(preview ? { 'X-Robots-Tag': 'noindex, nofollow, noarchive' } : {})
    });
  });

  on('GET', /^\/sitemap\.xml$/, async ({ req, res }) => {
    const base = siteUrl(req);
    if (isPreview(req)) {
      sendText(res, 200, '<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"></urlset>', 'application/xml; charset=utf-8', { 'Cache-Control': 'no-store', 'X-Robots-Tag': 'noindex, nofollow, noarchive' });
      return;
    }
    const rows = await q("select id,title,slug,publication_type,status,published_at,updated_at,cover_path from publications where status = 'published' order by coalesce(updated_at, published_at) desc, display_order, id limit 50000");
    const seen = new Set();
    const urls = [
      { loc: `${base}/`, lastmod: null },
      { loc: `${base}/about`, lastmod: null },
      { loc: `${base}/karya`, lastmod: null },
      { loc: `${base}/majalah`, lastmod: null }
    ];
    for (const p of rows) {
      if (!p.slug) continue;
      const loc = `${base}/${p.publication_type === 'magazine_issue' ? 'majalah' : 'karya'}/${encodeURIComponent(p.slug)}`;
      if (seen.has(loc)) continue;
      seen.add(loc);
      const date = p.updated_at || p.published_at;
      urls.push({ loc, lastmod: date ? new Date(date).toISOString() : null });
    }
    const xml = ['<?xml version="1.0" encoding="UTF-8"?>', '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">'];
    for (const u of urls) {
      xml.push('  <url>', `    <loc>${escapeXml(u.loc)}</loc>`, u.lastmod ? `    <lastmod>${escapeXml(u.lastmod)}</lastmod>` : null, '  </url>');
    }
    xml.push('</urlset>');
    sendText(res, 200, xml.filter((v) => v !== null).join('\n'), 'application/xml; charset=utf-8', { 'Cache-Control': 'public, max-age=300, s-maxage=300' });
  });

  on('GET', /^\/session$/, async ({ req, res }) => {
    const a = await currentAdmin(req);
    let needs = false;
    if (!a && process.env.SETUP_TOKEN) {
      const r = await q("select not exists (select 1 from admins where role = 'super_admin') as needs");
      needs = !!r[0]?.needs;
    }
    send(res, 200, { admin: a ? publicAdmin(a) : null, needs_setup: needs });
  });

  on('POST', /^\/login$/, async ({ req, res, body }) => {
    const username = text(body.username, 64, 'Username', { required: true });
    const password = typeof body.password === 'string' ? body.password : '';
    if (!password || password.length > 200) throw new HttpError(400, 'Kata sandi wajib diisi.');
    const keys = [`u:${username.toLowerCase()}`, `i:${clientIp(req)}`];
    await guardAttempts(keys, limitFor);
    const rows = await q('select id, username, role, is_active, session_version, password_hash from admins where lower(username) = lower($1)', [username]);
    const a = rows[0];
    dummyHash ||= await hashPassword(crypto.randomBytes(12).toString('hex'));
    const valid = await verifyPassword(password, a ? a.password_hash : dummyHash);
    if (!a || !valid || !a.is_active) {
      await recordFail(keys);
      throw new HttpError(401, 'Kredensial tidak valid. Silakan periksa kembali nama pengguna dan kata sandi.');
    }
    await clearFails(keys);
    q("delete from login_attempts where window_start < now() - interval '1 day'").catch(() => {});
    send(res, 200, { admin: publicAdmin(a) }, { 'Set-Cookie': cookieHeader(makeSessionToken(a), SESSION_SECONDS) });
  });

  on('POST', /^\/logout$/, async ({ res }) => send(res, 200, { ok: true }, { 'Set-Cookie': cookieHeader('', 0) }));

  /* Super admin pertama: hanya bila belum ada, dan hanya dengan SETUP_TOKEN dari environment server. */
  on('POST', /^\/setup$/, async ({ req, res, body }) => {
    const expected = process.env.SETUP_TOKEN;
    if (!expected || expected.length < 16) throw new HttpError(404, 'Pengaturan awal tidak aktif. Isi SETUP_TOKEN (minimal 16 karakter) di Vercel.');
    const keys = [`s:${clientIp(req)}`];
    await guardAttempts(keys, () => 10);
    if (typeof body.token !== 'string' || !safeEqual(body.token, expected)) {
      await recordFail(keys);
      throw new HttpError(403, 'Kode pengaturan awal salah.');
    }
    const username = text(body.username, 64, 'Username', { required: true });
    if (!USERNAME_RE.test(username)) throw new HttpError(400, 'Username 3–64 karakter: huruf, angka, titik, garis bawah, atau tanda hubung.');
    const problem = passwordProblem(body.password);
    if (problem) throw new HttpError(400, problem);
    const hash = await hashPassword(body.password);
    let rows;
    try {
      rows = await q("insert into admins (username, password_hash, role) select $1, $2, 'super_admin' where not exists (select 1 from admins where role = 'super_admin') returning id", [username, hash]);
    } catch (e) { throw uniqueError(e); }
    if (!rows.length) throw new HttpError(409, 'Super admin sudah ada. Pengaturan awal tidak dapat diulang.');
    send(res, 200, { ok: true });
  });

  on('GET', /^\/publications$/, async ({ req, res }) => {
    const admin = await currentAdmin(req);
    const rows = admin
      ? await q('select * from publications order by display_order, id limit 5000')
      : await q(`select ${PUBLIC_COLUMNS} from publications where status = 'published' order by display_order, id limit 5000`);
    const mode = process.env.FILE_MODE;
    const out = [];
    for (const r of rows) {
      const cover_url = await coverUrl(r, mode);
      if (admin) out.push({ ...r, cover_url });
      else { const { cover_path, ...pub } = r; out.push({ ...pub, cover_url }); }
    }
    send(res, 200, { publications: out });
  });

  async function fileTarget(req, id) {
    if (!ID_RE.test(id)) throw new HttpError(404, 'Publikasi tidak ditemukan.');
    const rows = await q('select status, storage_path, cover_path, original_filename from publications where id = $1', [id]);
    const p = rows[0];
    if (!p) throw new HttpError(404, 'Publikasi tidak ditemukan.');
    if (p.status !== 'published' && !(await currentAdmin(req))) throw new HttpError(404, 'Publikasi tidak ditemukan.');
    return p;
  }

  on('GET', /^\/publications\/([^/]+)\/file$/, async ({ req, res, params }) => {
    const p = await fileTarget(req, params[0]);
    const url = process.env.FILE_MODE === 'proxy' ? `/api/publications/${params[0]}/download` : await deps.signUrl(p.storage_path, 2 * 3600e3);
    send(res, 200, { url });
  });

  async function stream(res, pathname, contentType, filename) {
    const r = await deps.blobGet(pathname);
    if (!r || r.statusCode !== 200) throw new HttpError(404, 'Berkas tidak ditemukan.');
    res.statusCode = 200;
    res.setHeader('Content-Type', contentType);
    res.setHeader('Content-Length', String(r.blob.size));
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Cache-Control', 'private, no-cache');
    res.setHeader('Content-Disposition', `inline; filename="${filename}"`);
    Readable.fromWeb(r.stream).pipe(res);
  }
  on('GET', /^\/publications\/([^/]+)\/download$/, async ({ req, res, params }) => {
    const p = await fileTarget(req, params[0]);
    await stream(res, p.storage_path, 'application/pdf', 'publikasi.pdf');
  });
  on('GET', /^\/publications\/([^/]+)\/cover$/, async ({ req, res, params }) => {
    const p = await fileTarget(req, params[0]);
    if (!p.cover_path) throw new HttpError(404, 'Sampul tidak ada.');
    await stream(res, p.cover_path, 'image/jpeg', 'sampul.jpg');
  });

  /* Token unggahan langsung dari browser ke Blob. Hanya admin yang sedang masuk. */
  on('POST', /^\/blob$/, async ({ req, res, body }) => {
    const json = await deps.handleUpload({
      body, request: req,
      onBeforeGenerateToken: async (pathname) => {
        if (!sameOrigin(req)) throw new HttpError(403, 'Asal permintaan tidak diizinkan.');
        const admin = await requireAdmin(req);
        const pdf = PDF_PATH.test(pathname);
        if (!pdf && !COVER_PATH.test(pathname)) throw new HttpError(400, 'Nama berkas tidak diizinkan.');
        return {
          allowedContentTypes: pdf ? ['application/pdf'] : ['image/jpeg'],
          maximumSizeInBytes: pdf ? PDF_MAX : COVER_MAX,
          addRandomSuffix: false, allowOverwrite: false,
          tokenPayload: JSON.stringify({ admin: admin.id }),
        };
      },
      onUploadCompleted: async () => {},
    });
    send(res, 200, json);
  });

  on('POST', /^\/admin\/publications$/, async ({ req, res, body }) => {
    await requireAdmin(req);
    const title = text(body.title, 200, 'Judul', { required: true });
    const type = oneOf(body.publication_type, TYPES, 'Jenis publikasi');
    const status = oneOf(body.status ?? 'draft', STATUSES, 'Status');
    const description = text(body.description, 5000, 'Deskripsi') || `${type === 'magazine_issue' ? 'Arsip edisi majalah' : 'Karya digital santri'} berjudul "${title}".`;
    const semester = text(body.semester, 100, 'Semester');
    const theme = text(body.theme, 200, 'Tema');
    const filename = text(body.original_filename, 200, 'Nama berkas', { required: true });
    if (!/\.pdf$/i.test(filename)) throw new HttpError(400, 'Nama berkas harus berakhiran .pdf.');
    if (!PDF_PATH.test(body.pdf_path) || !COVER_PATH.test(body.cover_path)) throw new HttpError(400, 'Lokasi berkas tidak valid.');
    const size = await inspectBlob(body.pdf_path, PDF_MAX, PDF_MAGIC, 'Berkas PDF');
    await inspectBlob(body.cover_path, COVER_MAX, JPG_MAGIC, 'Gambar sampul');
    let row;
    for (let attempt = 0; attempt < 3 && !row; attempt++) {
      try {
        [row] = await q(`insert into publications (title, slug, description, publication_type, semester, theme, original_filename, storage_path, file_size_bytes, status, editorial_stage, published_at, cover_path, display_order)
          values ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, case when $10 = 'published' then now() else null end, $12, (select coalesce(min(display_order), 1) - 1 from publications))
          returning id, slug`,
        [title, toSlug(title), description, type, semester, theme, filename, body.pdf_path, size, status, status === 'published' ? 'published' : 'review', body.cover_path]);
      } catch (e) {
        const err = uniqueError(e);
        if (!(err.status === 409 && /Urutan/.test(err.message) && attempt < 2)) throw err;
      }
    }
    send(res, 201, { id: row.id, slug: row.slug });
  });

  on('PATCH', /^\/admin\/publications\/([^/]+)$/, async ({ req, res, params, body }) => {
    await requireAdmin(req);
    if (!ID_RE.test(params[0])) throw new HttpError(404, 'Publikasi tidak ditemukan.');
    const cur = (await q('select * from publications where id = $1', [params[0]]))[0];
    if (!cur) throw new HttpError(404, 'Publikasi tidak ditemukan.');
    const sets = [];
    const args = [];
    const set = (col, value) => { args.push(value); sets.push(`${col} = $${args.length}`); };
    if (body.title !== undefined) set('title', text(body.title, 200, 'Judul', { required: true }));
    if (body.description !== undefined) set('description', text(body.description, 5000, 'Deskripsi', { required: true }));
    if (body.publication_type !== undefined) set('publication_type', oneOf(body.publication_type, TYPES, 'Jenis publikasi'));
    if (body.semester !== undefined) set('semester', text(body.semester, 100, 'Semester'));
    if (body.theme !== undefined) set('theme', text(body.theme, 200, 'Tema'));
    let status = cur.status;
    let stage = cur.editorial_stage;
    if (body.editorial_stage !== undefined) {
      stage = oneOf(body.editorial_stage, STAGES, 'Tahap editorial');
      status = stage === 'published' ? 'published' : 'draft';
    }
    if (body.status !== undefined) {
      status = oneOf(body.status, STATUSES, 'Status');
      stage = status === 'published' ? 'published' : (stage === 'published' ? 'review' : stage);
    }
    if (status !== cur.status || stage !== cur.editorial_stage) {
      set('status', status);
      set('editorial_stage', stage);
      sets.push(status === 'published' ? 'published_at = coalesce(published_at, now())' : 'published_at = null');
    }
    let newCover = null;
    if (body.cover_path !== undefined) {
      if (!COVER_PATH.test(body.cover_path)) throw new HttpError(400, 'Lokasi sampul tidak valid.');
      await inspectBlob(body.cover_path, COVER_MAX, JPG_MAGIC, 'Gambar sampul');
      newCover = body.cover_path;
      set('cover_path', newCover);
    }
    if (!sets.length) throw new HttpError(400, 'Tidak ada perubahan.');
    sets.push('updated_at = now()');
    args.push(params[0]);
    let rows;
    try { rows = await q(`update publications set ${sets.join(', ')} where id = $${args.length} returning id`, args); }
    catch (e) { throw uniqueError(e); }
    if (!rows.length) throw new HttpError(404, 'Publikasi tidak ditemukan.');
    if (newCover && cur.cover_path && cur.cover_path !== newCover) deps.blobDel([cur.cover_path]).catch(() => {});
    send(res, 200, { ok: true });
  });

  on('DELETE', /^\/admin\/publications\/([^/]+)$/, async ({ req, res, params }) => {
    await requireAdmin(req);
    if (!ID_RE.test(params[0])) throw new HttpError(404, 'Publikasi tidak ditemukan.');
    const rows = await q('delete from publications where id = $1 returning storage_path, cover_path', [params[0]]);
    if (!rows.length) throw new HttpError(404, 'Publikasi tidak ditemukan.');
    let cleaned = true;
    try { await deps.blobDel([rows[0].storage_path, rows[0].cover_path].filter(Boolean)); } catch { cleaned = false; }
    send(res, 200, { ok: true, files_cleaned: cleaned });
  });

  on('POST', /^\/admin\/publications\/([^/]+)\/move$/, async ({ req, res, params, body }) => {
    await requireAdmin(req);
    if (!ID_RE.test(params[0])) throw new HttpError(404, 'Publikasi tidak ditemukan.');
    const dir = oneOf(body.direction, ['up', 'down'], 'Arah');
    const up = dir === 'up';
    await q(`with cur as (select id, display_order from publications where id = $1),
      nb as (select p.id, p.display_order from publications p, cur where p.display_order ${up ? '<' : '>'} cur.display_order order by p.display_order ${up ? 'desc' : 'asc'} limit 1)
      update publications set display_order = case when id = (select id from cur) then (select display_order from nb) else (select display_order from cur) end, updated_at = now()
      where id in (select id from cur) or id in (select id from nb)`, [params[0]]);
    send(res, 200, { ok: true });
  });

  /* Bersihkan berkas yang terlanjur diunggah tetapi gagal didaftarkan. Berkas yang dipakai publikasi tidak disentuh. */
  on('POST', /^\/admin\/discard$/, async ({ req, res, body }) => {
    await requireAdmin(req);
    const paths = (Array.isArray(body.paths) ? body.paths : []).filter((p) => PDF_PATH.test(p) || COVER_PATH.test(p)).slice(0, 4);
    if (paths.length) {
      const used = await q('select storage_path, cover_path from publications where storage_path = any($1::text[]) or cover_path = any($1::text[])', [paths]);
      const taken = new Set(used.flatMap((r) => [r.storage_path, r.cover_path]));
      const free = paths.filter((p) => !taken.has(p));
      if (free.length) { try { await deps.blobDel(free); } catch { /* abaikan */ } }
    }
    send(res, 200, { ok: true });
  });

  on('POST', /^\/password$/, async ({ req, res, body }) => {
    const a = await requireAdmin(req);
    const keys = [`p:${a.id}`];
    await guardAttempts(keys, () => 10);
    const row = (await q('select password_hash from admins where id = $1', [a.id]))[0];
    if (typeof body.current !== 'string' || !(await verifyPassword(body.current, row.password_hash))) {
      await recordFail(keys);
      throw new HttpError(400, 'Password saat ini tidak benar.');
    }
    const problem = passwordProblem(body.next);
    if (problem) throw new HttpError(400, problem);
    if (body.next === body.current) throw new HttpError(400, 'Password baru harus berbeda.');
    await q('update admins set password_hash = $1, session_version = session_version + 1, updated_at = now() where id = $2', [await hashPassword(body.next), a.id]);
    await clearFails(keys);
    send(res, 200, { ok: true }, { 'Set-Cookie': cookieHeader('', 0) });
  });

  /* Ringkasan kelengkapan SEO. Status ini hanya konfigurasi lokal, bukan bukti indexing. */
  on('GET', /^\/admin\/seo$/, async ({ req, res }) => {
    await requireAdmin(req);
    const base = siteUrl(req);
    const rows = await q("select id,title,slug,description,status,publication_type,published_at,cover_path from publications order by display_order, id limit 5000");
    const slugs = new Map();
    for (const p of rows) slugs.set(p.slug, (slugs.get(p.slug) || 0) + 1);
    const published = rows.filter((p) => p.status === 'published');
    send(res, 200, {
      production_site_url: process.env.PUBLIC_SITE_URL || null,
      resolved_site_url: base,
      sitemap_url: `${base}/sitemap.xml`,
      robots_url: `${base}/robots.txt`,
      google_verification_configured: !!String(process.env.GOOGLE_SITE_VERIFICATION || '').trim(),
      published_count: published.length,
      missing_seo_description: published.filter((p) => !String(p.description || '').trim()).length,
      missing_cover: published.filter((p) => !p.cover_path).length,
      duplicate_slugs: [...slugs.entries()].filter(([, count]) => count > 1).map(([slug]) => slug),
      incomplete_metadata: published.filter((p) => !p.title || !p.slug || !p.description || !p.cover_path).map((p) => ({ id: p.id, title: p.title, slug: p.slug }))
    });
  });

  /* Akun admin biasa — hanya super admin. */
  on('GET', /^\/admin\/accounts$/, async ({ req, res }) => {
    await requireAdmin(req, { superOnly: true });
    send(res, 200, { accounts: await q("select id, username, is_active, created_at from admins where role = 'admin' order by created_at desc limit 500") });
  });
  on('POST', /^\/admin\/accounts$/, async ({ req, res, body }) => {
    await requireAdmin(req, { superOnly: true });
    const username = text(body.username, 64, 'Username', { required: true });
    if (!USERNAME_RE.test(username)) throw new HttpError(400, 'Username 3–64 karakter: huruf, angka, titik, garis bawah, atau tanda hubung.');
    const problem = passwordProblem(body.password);
    if (problem) throw new HttpError(400, problem);
    try { await q("insert into admins (username, password_hash, role) values ($1, $2, 'admin')", [username, await hashPassword(body.password)]); }
    catch (e) { throw uniqueError(e); }
    send(res, 201, { ok: true });
  });
  on('PATCH', /^\/admin\/accounts\/([^/]+)$/, async ({ req, res, params, body }) => {
    await requireAdmin(req, { superOnly: true });
    if (!ID_RE.test(params[0]) || typeof body.is_active !== 'boolean') throw new HttpError(400, 'Permintaan tidak valid.');
    const rows = await q("update admins set is_active = $1, session_version = session_version + 1, updated_at = now() where id = $2 and role = 'admin' returning id", [body.is_active, params[0]]);
    if (!rows.length) throw new HttpError(404, 'Akun tidak ditemukan.');
    send(res, 200, { ok: true });
  });
  on('POST', /^\/admin\/accounts\/([^/]+)\/password$/, async ({ req, res, params, body }) => {
    await requireAdmin(req, { superOnly: true });
    if (!ID_RE.test(params[0])) throw new HttpError(404, 'Akun tidak ditemukan.');
    const problem = passwordProblem(body.password);
    if (problem) throw new HttpError(400, problem);
    const rows = await q("update admins set password_hash = $1, session_version = session_version + 1, updated_at = now() where id = $2 and role = 'admin' returning id", [await hashPassword(body.password), params[0]]);
    if (!rows.length) throw new HttpError(404, 'Akun tidak ditemukan.');
    send(res, 200, { ok: true });
  });

  /* ---------- Penerima permintaan ---------- */
  return async function handler(req, res) {
    try {
      const url = new URL(req.url, 'http://localhost');
      const p = url.searchParams.getAll('p').pop() || '';
      if (p === '__seo') {
        const routePath = url.searchParams.get('path') || '/';
        const base = siteUrl(req);
        const preview = isPreview(req);
        let title = 'Media Madrasah — Membaca Dan Berkarya';
        let description = 'Platform publikasi majalah dan karya digital santri.';
        let canonical = `${base}${routePath === '/' ? '/' : routePath}`;
        let type = 'website';
        let image = `${base}/logo.svg`;
        let bodyMain = '<h1>Media Madrasah</h1><p>Publikasi majalah dan karya digital santri.</p>';
        let jsonLd = [];
        const matchWork = routePath.match(/^\/karya\/([^/]+)$/);
        const matchMag = routePath.match(/^\/majalah\/([^/]+)$/);
        const pub = matchWork || matchMag
          ? (await q("select * from publications where status = 'published' and slug = $1 and publication_type = $2 limit 1", [decodeURIComponent((matchWork || matchMag)[1]), matchWork ? 'work' : 'magazine_issue']))[0]
          : null;

        if (matchWork || matchMag) {
          if (!pub) {
            canonical = `${base}${routePath}`;
            title = 'Publikasi Tidak Ditemukan | Media Madrasah';
            description = 'Publikasi yang dicari belum tersedia atau tautan telah dipindahkan.';
            bodyMain = '<h1>Publikasi Tidak Ditemukan</h1><p>Tautan belum diterbitkan atau telah dipindahkan.</p>';
          } else {
            title = `${pub.title} | Media Madrasah`;
            description = pub.description || `${pub.title}. Publikasi Media Madrasah.`;
            canonical = `${base}${matchMag ? '/majalah' : '/karya'}/${encodeURIComponent(pub.slug)}`;
            type = 'article';
            const cover = await coverUrl(pub, process.env.FILE_MODE);
            if (cover) image = cover.startsWith('http') ? cover : `${base}${cover}`;
            bodyMain = `<article><nav aria-label="Breadcrumb"><a href="/">Beranda</a> / <a href="${matchMag ? '/majalah' : '/karya'}">${matchMag ? 'Majalah' : 'Karya Digital'}</a></nav><h1>${escapeHtml(pub.title)}</h1><p>${escapeHtml(pub.description || '')}</p><p><strong>Dokumen publikasi:</strong> <a href="${canonical}">Buka atau unduh dokumen ${escapeHtml(pub.title)}</a></p></article>`;
            jsonLd.push({ '@context': 'https://schema.org', '@type': 'Article', headline: pub.title, description: description, image: [image], datePublished: pub.published_at || undefined, dateModified: pub.updated_at || pub.published_at || undefined, author: { '@type': 'Organization', name: 'Media Madrasah' }, publisher: { '@type': 'Organization', name: 'Media Madrasah', logo: { '@type': 'ImageObject', url: `${base}/logo.svg` } }, mainEntityOfPage: { '@type': 'WebPage', '@id': canonical } });
          }
        } else if (routePath === '/about') {
          title = 'Tentang Media Madrasah';
          description = 'Profil, prinsip, dan komitmen Media Madrasah dalam publikasi karya tulis serta majalah santri.';
          canonical = `${base}/about`;
          bodyMain = '<h1>Tentang Media Madrasah</h1><p>Media Madrasah adalah platform publikasi digital santri yang menyebarkan gagasan bermanfaat melalui tulisan.</p><h2>Prinsip dan Komitmen Publikasi</h2><p>Dakwah melalui tulisan, tema relevan, dan akses terbuka untuk seluruh pembaca.</p>';
        } else if (routePath === '/karya') {
          title = 'Karya Digital Santri | Media Madrasah';
          description = 'Kumpulan naskah pemikiran, risalah adab, dan catatan reflektif karya para santri.';
          canonical = `${base}/karya`;
          const works = await q("select title,slug,description from publications where status = 'published' and publication_type = 'work' order by display_order, id limit 100");
          bodyMain = `<h1>Karya Digital Santri</h1><p>Kumpulan naskah karya santri yang dapat dibaca dan diunduh.</p><section>${works.map((p) => `<article><h2><a href="/karya/${escapeHtml(p.slug)}">${escapeHtml(p.title)}</a></h2><p>${escapeHtml(p.description || '')}</p></article>`).join('')}</section>`;
        } else if (routePath === '/majalah') {
          title = 'Arsip Edisi Majalah | Media Madrasah';
          description = 'Arsip edisi majalah Media Madrasah setiap semester dalam format digital.';
          canonical = `${base}/majalah`;
          const mags = await q("select title,slug,description,semester,theme from publications where status = 'published' and publication_type = 'magazine_issue' order by display_order, id limit 100");
          bodyMain = `<h1>Arsip Edisi Majalah Media Madrasah</h1><p>Dokumentasi terbitan majalah Media Madrasah dalam format digital.</p><section>${mags.map((p) => `<article><h2><a href="/majalah/${escapeHtml(p.slug)}">${escapeHtml(p.title)}</a></h2><p>${escapeHtml(p.description || '')}</p></article>`).join('')}</section>`;
        } else {
          canonical = `${base}/`;
          const latest = await q("select title,slug,publication_type,description from publications where status = 'published' order by display_order, id limit 12");
          bodyMain = `<h1>Karya tulis dan majalah santri</h1><p>Media Madrasah menerbitkan karya tulis dan arsip majalah untuk dibaca publik tanpa akun.</p><nav aria-label="Navigasi utama"><a href="/karya">Karya Digital</a><a href="/majalah">Arsip Majalah</a><a href="/about">Tentang</a></nav><section><h2>Publikasi Terbaru</h2>${latest.map((p) => `<article><h3><a href="/${p.publication_type === 'magazine_issue' ? 'majalah' : 'karya'}/${escapeHtml(p.slug)}">${escapeHtml(p.title)}</a></h3><p>${escapeHtml(p.description || '')}</p></article>`).join('')}</section>`;
          jsonLd.push({ '@context': 'https://schema.org', '@type': 'Organization', name: 'Media Madrasah', url: base, description: 'Platform publikasi majalah dan karya digital santri.', logo: `${base}/logo.svg`, image: `${base}/logo.svg` });
          jsonLd.push({ '@context': 'https://schema.org', '@type': 'WebSite', name: 'Media Madrasah', url: base, inLanguage: 'id-ID', publisher: { '@type': 'Organization', name: 'Media Madrasah' } });
        }

        if (matchWork || matchMag) {
          jsonLd.push({ '@context': 'https://schema.org', '@type': 'BreadcrumbList', itemListElement: [{ '@type': 'ListItem', position: 1, name: 'Beranda', item: `${base}/` }, { '@type': 'ListItem', position: 2, name: matchMag ? 'Majalah' : 'Karya Digital', item: `${base}${matchMag ? '/majalah' : '/karya'}` }, ...(pub ? [{ '@type': 'ListItem', position: 3, name: pub.title, item: canonical }] : [])] });
        }

        const robots = preview ? 'noindex, nofollow, noarchive' : ((matchWork || matchMag) && !pub ? 'noindex, follow' : 'index, follow');
        const verification = String(process.env.GOOGLE_SITE_VERIFICATION || '').trim();
        const jsonScripts = jsonLd.length ? jsonLd.map((schema) => `<script type="application/ld+json">${JSON.stringify(schema).replace(/</g, '\\u003c')}</script>`).join('\n') : '';
        const html = `<!doctype html><html lang="id"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width, initial-scale=1.0"><title>${escapeHtml(title)}</title><meta name="description" content="${escapeHtml(description)}"><link rel="canonical" href="${escapeHtml(canonical)}"><meta name="robots" content="${robots}"><meta property="og:type" content="${type}"><meta property="og:title" content="${escapeHtml(title)}"><meta property="og:description" content="${escapeHtml(description)}"><meta property="og:image" content="${escapeHtml(image)}"><meta property="og:url" content="${escapeHtml(canonical)}"><meta name="twitter:card" content="summary_large_image"><meta name="twitter:title" content="${escapeHtml(title)}"><meta name="twitter:description" content="${escapeHtml(description)}"><meta name="twitter:image" content="${escapeHtml(image)}">${verification ? `<meta name="google-site-verification" content="${escapeHtml(verification)}">` : ''}<link rel="icon" type="image/svg+xml" href="/logo.svg"><link rel="stylesheet" href="/style.css"><link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin><link href="https://fonts.googleapis.com/css2?family=Amiri:ital,wght@0,400;0,700;1,400&family=Open+Sans:ital,wght@0,300..800;1,300..800&family=Outfit:wght@400;500;600;700;800;900&family=Playfair+Display:ital,wght@0,400..900;1,400..900&display=swap" rel="stylesheet">${jsonScripts}</head><body><header><nav aria-label="Navigasi utama"><a href="/">Beranda</a> <a href="/karya">Karya</a> <a href="/majalah">Majalah</a> <a href="/about">Tentang</a></nav></header><main id="seo-shell">${bodyMain}</main><div id="app"></div><script src="/blob-client.js"></script><script src="/app.js"></script><script src="/admin.js"></script></body></html>`;
        sendText(res, (matchWork || matchMag) && !pub ? 404 : 200, html, 'text/html; charset=utf-8', { 'Cache-Control': preview ? 'no-store' : 'public, max-age=60, s-maxage=300', 'X-Robots-Tag': robots });
        return;
      }
      const path = `/${p.replace(/^\/+|\/+$/g, '')}`;
      const method = req.method === 'HEAD' ? 'GET' : req.method;
      const route = routes.find((r) => r.method === method && r.pattern.test(path));
      if (!route) {
        if (routes.some((r) => r.pattern.test(path))) throw new HttpError(405, 'Metode tidak diizinkan.');
        throw new HttpError(404, 'Tidak ditemukan.');
      }
      const isBlobCallbackCapable = path === '/blob'; // asal diperiksa di dalam onBeforeGenerateToken
      if (method !== 'GET' && !isBlobCallbackCapable && !sameOrigin(req)) throw new HttpError(403, 'Asal permintaan tidak diizinkan.');
      let body = req.body;
      if (typeof body === 'string' || Buffer.isBuffer(body)) { try { body = JSON.parse(String(body)); } catch { body = {}; } }
      if (!body || typeof body !== 'object') body = {};
      let params;
      try { params = path.match(route.pattern).slice(1).map(decodeURIComponent); } catch { throw new HttpError(404, 'Tidak ditemukan.'); }
      await route.fn({ req, res, body, params });
    } catch (e) {
      const err = e instanceof HttpError ? e : null;
      if (!err) console.error('[api]', e && e.message ? e.message : e);
      if (res.headersSent) { res.end(); return; }
      const status = err ? err.status : (e && /not authorized|Unauthorized/i.test(e.message || '') ? 401 : 500);
      send(res, status, { error: err ? err.message : (status === 401 ? 'Tidak diizinkan.' : 'Terjadi kesalahan pada server.') });
    }
  };
}

export default createHandler();
