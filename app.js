/* Media Madrasah — inti aplikasi dan halaman publik (tanpa framework). */
'use strict';
(() => {
/* Semua data dan sesi lewat /api (Neon + Vercel Blob di sisi server). */
async function apiCall(path, { method = 'GET', body } = {}) {
  let res;
  busy(1);
  try {
    res = await fetch('/api' + path, {
      method, credentials: 'same-origin',
      headers: body === undefined ? {} : { 'Content-Type': 'application/json' },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
  } catch { busy(-1); throw new Error('Server tidak dapat dihubungi. Periksa koneksi internet.'); }
  busy(-1);
  let data = null;
  try { data = await res.json(); } catch { /* bukan JSON */ }
  if (!res.ok) {
    const err = new Error((data && data.error) || 'Permintaan gagal diproses.');
    err.status = res.status;
    throw err;
  }
  return data;
}

/* ---------- Utilitas ---------- */
const ICONS = {"sun": "<circle cx=\"12\" cy=\"12\" r=\"4\" /> <path d=\"M12 2v2\" /> <path d=\"M12 20v2\" /> <path d=\"m4.93 4.93 1.41 1.41\" /> <path d=\"m17.66 17.66 1.41 1.41\" /> <path d=\"M2 12h2\" /> <path d=\"M20 12h2\" /> <path d=\"m6.34 17.66-1.41 1.41\" /> <path d=\"m19.07 4.93-1.41 1.41\" />", "moon": "<path d=\"M20.985 12.486a9 9 0 1 1-9.473-9.472c.405-.022.617.46.402.803a6 6 0 0 0 8.268 8.268c.344-.215.825-.004.803.401\" />", "menu": "<path d=\"M4 5h16\" /> <path d=\"M4 12h16\" /> <path d=\"M4 19h16\" />", "x": "<path d=\"M18 6 6 18\" /> <path d=\"m6 6 12 12\" />", "book-open": "<path d=\"M12 7v14\" /> <path d=\"M3 18a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1h5a4 4 0 0 1 4 4 4 4 0 0 1 4-4h5a1 1 0 0 1 1 1v13a1 1 0 0 1-1 1h-6a3 3 0 0 0-3 3 3 3 0 0 0-3-3z\" />", "file-text": "<path d=\"M15 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7Z\" /> <path d=\"M14 2v4a2 2 0 0 0 2 2h4\" /> <path d=\"M10 9H8\" /> <path d=\"M16 13H8\" /> <path d=\"M16 17H8\" />", "share-2": "<circle cx=\"18\" cy=\"5\" r=\"3\" /> <circle cx=\"6\" cy=\"12\" r=\"3\" /> <circle cx=\"18\" cy=\"19\" r=\"3\" /> <line x1=\"8.59\" x2=\"15.42\" y1=\"13.51\" y2=\"17.49\" /> <line x1=\"15.41\" x2=\"8.59\" y1=\"6.51\" y2=\"10.49\" />", "bookmark": "<path d=\"m19 21-7-4-7 4V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2v16z\" />", "check": "<path d=\"M20 6 9 17l-5-5\" />", "arrow-up-right": "<path d=\"M7 7h10v10\" /> <path d=\"M7 17 17 7\" />", "arrow-right": "<path d=\"M5 12h14\" /> <path d=\"m12 5 7 7-7 7\" />", "arrow-left": "<path d=\"m12 19-7-7 7-7\" /> <path d=\"M19 12H5\" />", "arrow-up": "<path d=\"m5 12 7-7 7 7\" /> <path d=\"M12 19V5\" />", "arrow-down": "<path d=\"M12 5v14\" /> <path d=\"m19 12-7 7-7-7\" />", "arrow-up-down": "<path d=\"m21 16-4 4-4-4\" /> <path d=\"M17 20V4\" /> <path d=\"m3 8 4-4 4 4\" /> <path d=\"M7 4v16\" />", "chevron-left": "<path d=\"m15 18-6-6 6-6\" />", "chevron-right": "<path d=\"m9 18 6-6-6-6\" />", "clipboard-check": "<rect width=\"8\" height=\"4\" x=\"8\" y=\"2\" rx=\"1\" ry=\"1\" /> <path d=\"M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2\" /> <path d=\"m9 14 2 2 4-4\" />", "pen-line": "<path d=\"M13 21h8\" /> <path d=\"M21.174 6.812a1 1 0 0 0-3.986-3.987L3.842 16.174a2 2 0 0 0-.5.83l-1.321 4.352a.5.5 0 0 0 .623.622l4.353-1.32a2 2 0 0 0 .83-.497z\" />", "pen-square": "<path d=\"M12 3H5a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7\" /> <path d=\"M18.375 2.625a1 1 0 0 1 3 3l-9.013 9.014a2 2 0 0 1-.853.505l-2.873.84a.5.5 0 0 1-.62-.62l.84-2.873a2 2 0 0 1 .506-.852z\" />", "feather": "<path d=\"M12.67 19a2 2 0 0 0 1.416-.588l6.154-6.172a6 6 0 0 0-8.49-8.49L5.586 9.914A2 2 0 0 0 5 11.328V18a1 1 0 0 0 1 1z\" /> <path d=\"M16 8 2 22\" /> <path d=\"M17.5 15H9\" />", "compass": "<path d=\"m16.24 7.76-1.804 5.411a2 2 0 0 1-1.265 1.265L7.76 16.24l1.804-5.411a2 2 0 0 1 1.265-1.265z\" /> <circle cx=\"12\" cy=\"12\" r=\"10\" />", "search": "<path d=\"m21 21-4.34-4.34\" /> <circle cx=\"11\" cy=\"11\" r=\"8\" />", "list": "<path d=\"M3 5h.01\" /> <path d=\"M3 12h.01\" /> <path d=\"M3 19h.01\" /> <path d=\"M8 5h13\" /> <path d=\"M8 12h13\" /> <path d=\"M8 19h13\" />", "layout-grid": "<rect width=\"7\" height=\"7\" x=\"3\" y=\"3\" rx=\"1\" /> <rect width=\"7\" height=\"7\" x=\"14\" y=\"3\" rx=\"1\" /> <rect width=\"7\" height=\"7\" x=\"14\" y=\"14\" rx=\"1\" /> <rect width=\"7\" height=\"7\" x=\"3\" y=\"14\" rx=\"1\" />", "book-marked": "<path d=\"M10 2v8l3-3 3 3V2\" /> <path d=\"M4 19.5v-15A2.5 2.5 0 0 1 6.5 2H19a1 1 0 0 1 1 1v18a1 1 0 0 1-1 1H6.5a1 1 0 0 1 0-5H20\" />", "book-x": "<path d=\"m14.5 7-5 5\" /> <path d=\"M4 19.5v-15A2.5 2.5 0 0 1 6.5 2H19a1 1 0 0 1 1 1v18a1 1 0 0 1-1 1H6.5a1 1 0 0 1 0-5H20\" /> <path d=\"m9.5 7 5 5\" />", "archive": "<rect width=\"20\" height=\"5\" x=\"2\" y=\"3\" rx=\"1\" /> <path d=\"M4 8v11a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8\" /> <path d=\"M10 12h4\" />", "download": "<path d=\"M12 15V3\" /> <path d=\"M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4\" /> <path d=\"m7 10 5 5 5-5\" />", "refresh-cw": "<path d=\"M3 12a9 9 0 0 1 9-9 9.75 9.75 0 0 1 6.74 2.74L21 8\" /> <path d=\"M21 3v5h-5\" /> <path d=\"M21 12a9 9 0 0 1-9 9 9.75 9.75 0 0 1-6.74-2.74L3 16\" /> <path d=\"M8 16H3v5\" />", "loader-circle": "<path d=\"M21 12a9 9 0 1 1-6.219-8.56\" />", "circle-alert": "<circle cx=\"12\" cy=\"12\" r=\"10\" /> <line x1=\"12\" x2=\"12\" y1=\"8\" y2=\"12\" /> <line x1=\"12\" x2=\"12.01\" y1=\"16\" y2=\"16\" />", "triangle-alert": "<path d=\"m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3\" /> <path d=\"M12 9v4\" /> <path d=\"M12 17h.01\" />", "layout-dashboard": "<rect width=\"7\" height=\"9\" x=\"3\" y=\"3\" rx=\"1\" /> <rect width=\"7\" height=\"5\" x=\"14\" y=\"3\" rx=\"1\" /> <rect width=\"7\" height=\"9\" x=\"14\" y=\"12\" rx=\"1\" /> <rect width=\"7\" height=\"5\" x=\"3\" y=\"16\" rx=\"1\" />", "cloud-upload": "<path d=\"M12 13v8\" /> <path d=\"M4 14.899A7 7 0 1 1 15.71 8h1.79a4.5 4.5 0 0 1 2.5 8.242\" /> <path d=\"m8 17 4-4 4 4\" />", "log-out": "<path d=\"m16 17 5-5-5-5\" /> <path d=\"M21 12H9\" /> <path d=\"M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4\" />", "shield-check": "<path d=\"M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1z\" /> <path d=\"m9 12 2 2 4-4\" />", "key-round": "<path d=\"M2.586 17.414A2 2 0 0 0 2 18.828V21a1 1 0 0 0 1 1h3a1 1 0 0 0 1-1v-1a1 1 0 0 1 1-1h1a1 1 0 0 0 1-1v-1a1 1 0 0 1 1-1h.172a2 2 0 0 0 1.414-.586l.814-.814a6.5 6.5 0 1 0-4-4z\" /> <circle cx=\"16.5\" cy=\"7.5\" r=\".5\" fill=\"currentColor\" />", "user": "<path d=\"M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2\" /> <circle cx=\"12\" cy=\"7\" r=\"4\" />", "lock": "<rect width=\"18\" height=\"11\" x=\"3\" y=\"11\" rx=\"2\" ry=\"2\" /> <path d=\"M7 11V7a5 5 0 0 1 10 0v4\" />", "eye": "<path d=\"M2.062 12.348a1 1 0 0 1 0-.696 10.75 10.75 0 0 1 19.876 0 1 1 0 0 1 0 .696 10.75 10.75 0 0 1-19.876 0\" /> <circle cx=\"12\" cy=\"12\" r=\"3\" />", "eye-off": "<path d=\"M10.733 5.076a10.744 10.744 0 0 1 11.205 6.575 1 1 0 0 1 0 .696 10.747 10.747 0 0 1-1.444 2.49\" /> <path d=\"M14.084 14.158a3 3 0 0 1-4.242-4.242\" /> <path d=\"M17.479 17.499a10.75 10.75 0 0 1-15.417-5.151 1 1 0 0 1 0-.696 10.75 10.75 0 0 1 4.446-5.143\" /> <path d=\"m2 2 20 20\" />", "plus": "<path d=\"M5 12h14\" /> <path d=\"M12 5v14\" />", "newspaper": "<path d=\"M15 18h-5\" /> <path d=\"M18 14h-8\" /> <path d=\"M4 22h16a2 2 0 0 0 2-2V4a2 2 0 0 0-2-2H8a2 2 0 0 0-2 2v16a2 2 0 0 1-4 0v-9a2 2 0 0 1 2-2h2\" /> <rect width=\"8\" height=\"4\" x=\"10\" y=\"6\" rx=\"1\" />", "external-link": "<path d=\"M15 3h6v6\" /> <path d=\"M10 14 21 3\" /> <path d=\"M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6\" />", "trash-2": "<path d=\"M10 11v6\" /> <path d=\"M14 11v6\" /> <path d=\"M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6\" /> <path d=\"M3 6h18\" /> <path d=\"M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2\" />", "save": "<path d=\"M15.2 3a2 2 0 0 1 1.4.6l3.8 3.8a2 2 0 0 1 .6 1.4V19a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2z\" /> <path d=\"M17 21v-7a1 1 0 0 0-1-1H8a1 1 0 0 0-1 1v7\" /> <path d=\"M7 3v4a1 1 0 0 0 1 1h7\" />", "user-plus": "<path d=\"M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2\" /> <circle cx=\"9\" cy=\"7\" r=\"4\" /> <line x1=\"19\" x2=\"19\" y1=\"8\" y2=\"14\" /> <line x1=\"22\" x2=\"16\" y1=\"11\" y2=\"11\" />", "user-round-x": "<path d=\"M2 21a8 8 0 0 1 11.873-7\" /> <circle cx=\"10\" cy=\"8\" r=\"5\" /> <path d=\"m17 17 5 5\" /> <path d=\"m22 17-5 5\" />", "user-round-check": "<path d=\"M2 21a8 8 0 0 1 13.292-6\" /> <circle cx=\"10\" cy=\"8\" r=\"5\" /> <path d=\"m16 19 2 2 4-4\" />"};
const icon = (name, cls = 'w-4 h-4') =>
  `<svg class="${cls}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICONS[name]}</svg>`;
const esc = (v) => String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const $ = (sel, root = document) => root.querySelector(sel);
const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];

const state = { pubs: [], loading: true, pubsError: '', admin: null, authError: '', needsSetup: false };
const published = () => state.pubs.filter((p) => p.status === 'published');
const ofType = (t) => published().filter((p) => p.publication_type === t);
const detailPath = (p) => `${p.publication_type === 'magazine_issue' ? '/majalah' : '/karya'}/${p.slug}`;

/* ---------- Data ---------- */
async function loadPublications() {
  try {
    const data = await apiCall('/publications');
    state.pubs = data.publications;
    state.pubsError = '';
  } catch (e) { throw new Error('Publikasi tidak dapat dimuat.' + (e.status === 500 ? ' Periksa pengaturan server (DATABASE_URL).' : '')); }
}

async function refresh() {
  try { await loadPublications(); }
  catch (e) { state.pubsError = e.message; throw e; }
}

async function checkSession() {
  state.authError = '';
  state.admin = null;
  const data = await apiCall('/session');
  state.admin = data.admin || null;
  state.needsSetup = !!data.needs_setup;
}

async function boot() {
  state.loading = true;
  render();
  try { await checkSession(); }
  catch (e) { state.authError = e.message; }
  try { await refresh(); } catch { /* pesan sudah disimpan */ }
  state.loading = false;
  render();
  pageIn();
}

/* ---------- Simpanan lokal ---------- */
const savedIds = () => { try { const v = JSON.parse(localStorage.getItem('mm_saved_publications')); return Array.isArray(v) ? v : []; } catch { return []; } };
function toggleSaved(id) {
  const ids = savedIds();
  const next = ids.includes(id) ? ids.filter((x) => x !== id) : [...ids, id];
  try { localStorage.setItem('mm_saved_publications', JSON.stringify(next)); } catch { /* abaikan */ }
}

/* ---------- Notifikasi ---------- */
const TOASTS = { success: ['check', 'text-emerald-600'], error: ['circle-alert', 'text-red-600'], warning: ['triangle-alert', 'text-amber-600'] };
function toast(message, kind = 'success') {
  let box = $('#toasts');
  if (!box) {
    box = document.createElement('div');
    box.id = 'toasts';
    box.setAttribute('aria-live', 'polite');
    box.className = 'fixed top-4 right-4 z-50 flex w-[calc(100%-2rem)] max-w-sm flex-col gap-2';
    document.body.appendChild(box);
  }
  const color = kind === 'error' ? 'border-red-200 bg-red-50 text-red-800' : kind === 'warning'
    ? 'border-amber-200 bg-amber-50 text-amber-900' : 'border-[#E5E5EB] bg-white text-black';
  const [ico, tone] = TOASTS[kind] || TOASTS.success;
  const el = document.createElement('div');
  el.setAttribute('role', 'status');
  el.title = 'Klik untuk menutup';
  el.className = `toast relative flex items-start gap-2.5 overflow-hidden border rounded-sm p-3 text-xs font-semibold shadow-xl ${color}`;
  el.innerHTML = `<span class="${tone} mt-px shrink-0">${icon(ico, 'h-4 w-4')}</span><span class="flex-1 leading-relaxed"></span><span class="toast-bar absolute inset-x-0 bottom-0 h-0.5 bg-current opacity-30"></span>`;
  el.children[1].textContent = message;
  const close = () => {
    if (!el.isConnected || el.classList.contains('toast-out')) return;
    el.classList.add('toast-out');
    setTimeout(() => el.remove(), 220);
  };
  el.onclick = close;
  box.appendChild(el);
  setTimeout(close, 4200);
}

/* ---------- Indikator memuat (garis merah di atas layar) ---------- */
let pendingCalls = 0;
let topTimer = 0;
function busy(delta) {
  pendingCalls = Math.max(0, pendingCalls + delta);
  if (pendingCalls > 0) {
    const bar = $('#topbar');
    if (bar) bar.classList.remove('done');
    else if (!topTimer) {
      topTimer = setTimeout(() => {
        topTimer = 0;
        if (pendingCalls > 0 && !$('#topbar')) { const el = document.createElement('div'); el.id = 'topbar'; document.body.appendChild(el); }
      }, 150);
    }
  } else {
    clearTimeout(topTimer); topTimer = 0;
    const bar = $('#topbar');
    if (bar) { bar.classList.add('done'); setTimeout(() => { if (pendingCalls === 0) bar.remove(); }, 500); }
  }
}

/* ---------- Router (alamat bersih lewat History API) ---------- */
function currentRoute() {
  const path = location.pathname.replace(/\/index\.html$/, '/').replace(/\/+$/, '') || '/';
  return { path, query: new URLSearchParams(location.search) };
}
let lastPath = '';
let pageTimer = 0;
function pageIn() {
  const app = $('#app');
  if (!app) return;
  app.classList.remove('page-in');
  void app.offsetWidth;
  app.classList.add('page-in');
  clearTimeout(pageTimer);
  pageTimer = setTimeout(() => app.classList.remove('page-in'), 1000);
}
function navigated() {
  api.redraw = null;
  const { path } = currentRoute();
  render();
  if (path !== lastPath) { window.scrollTo(0, 0); pageIn(); }
  lastPath = path;
}
function go(path, replace = false) {
  history[replace ? 'replaceState' : 'pushState'](null, '', path);
  navigated();
}

const routes = [];
const route = (pattern, view) => routes.push({ pattern, view });

function setMeta(name, content, property = false) {
  const attr = property ? 'property' : 'name';
  let el = document.head.querySelector(`meta[${attr}="${name}"]`);
  if (!el) { el = document.createElement('meta'); el.setAttribute(attr, name); document.head.appendChild(el); }
  if (content) el.setAttribute('content', content); else el.remove();
}
function setJsonLd(id, data) {
  let el = document.head.querySelector(`script[data-mm-seo="${id}"]`);
  if (!el) { el = document.createElement('script'); el.type = 'application/ld+json'; el.dataset.mmSeo = id; document.head.appendChild(el); }
  el.textContent = data ? JSON.stringify(data) : '';
}
function applySeoMetadata(path) {
  const base = location.origin;
  const isAdmin = path === '/admin' || path.startsWith('/admin/');
  const workMatch = path.match(/^\/karya\/([^/]+)$/);
  const magMatch = path.match(/^\/majalah\/([^/]+)$/);
  const pub = (workMatch || magMatch)
    ? (published().find((p) => p.slug === decodeURIComponent((workMatch || magMatch)[1]) && p.publication_type === (workMatch ? 'work' : 'magazine_issue')) || published().find((p) => p.slug === decodeURIComponent((workMatch || magMatch)[1])))
    : null;
  let title = 'Media Madrasah — Membaca Dan Berkarya';
  let description = 'Platform publikasi majalah dan karya digital santri.';
  let canonical = `${base}${path}`;
  let type = 'website';
  let image = `${base}/logo.svg`;
  let robots = 'index, follow';

  if (isAdmin) robots = 'noindex, nofollow, noarchive';
  else if (path === '/') canonical = `${base}/`;
  else if (path === '/about') { title = 'Tentang Media Madrasah'; description = 'Profil, prinsip, dan komitmen Media Madrasah dalam publikasi karya tulis serta majalah santri.'; canonical = `${base}/about`; }
  else if (path === '/karya') { title = 'Karya Digital Santri | Media Madrasah'; description = 'Kumpulan naskah pemikiran, risalah adab, dan catatan reflektif karya para santri.'; canonical = `${base}/karya`; }
  else if (path === '/majalah') { title = 'Arsip Edisi Majalah | Media Madrasah'; description = 'Arsip edisi majalah Media Madrasah setiap semester dalam format digital.'; canonical = `${base}/majalah`; }
  else if (workMatch || magMatch) {
    if (!pub) robots = 'noindex, follow';
    else {
      title = `${pub.title} | Media Madrasah`;
      description = pub.description || `${pub.title}. Publikasi Media Madrasah.`;
      canonical = `${base}${magMatch ? '/majalah' : '/karya'}/${encodeURIComponent(pub.slug)}`;
      type = 'article';
      if (pub.cover_url) image = pub.cover_url.startsWith('http') ? pub.cover_url : `${base}${pub.cover_url}`;
    }
  } else robots = 'noindex, follow';

  document.title = title;
  let canonicalEl = document.head.querySelector('link[rel="canonical"]');
  if (!canonicalEl) { canonicalEl = document.createElement('link'); canonicalEl.rel = 'canonical'; document.head.appendChild(canonicalEl); }
  canonicalEl.href = canonical;
  setMeta('robots', robots);
  setMeta('description', description);
  setMeta('og:type', type, true); setMeta('og:title', title, true); setMeta('og:description', description, true); setMeta('og:image', image, true); setMeta('og:url', canonical, true);
  setMeta('twitter:card', 'summary_large_image'); setMeta('twitter:title', title); setMeta('twitter:description', description); setMeta('twitter:image', image);
  setJsonLd('page', null);
}

let renderToken = 0;

function render() {
  const token = ++renderToken;
  const { path, query } = currentRoute();
  const app = $('#app');
  let match;
  const found = routes.find((r) => (match = r.pattern.exec(path)));
  const view = found ? found.view : notFoundPage;
  const params = match ? match.slice(1).map((p) => { try { return decodeURIComponent(p); } catch { return p; } }) : [];
  const alive = () => token === renderToken;
  applySeoMetadata(path);
  view({ app, params, query, path, alive });
}

/* ---------- Kerangka halaman publik ---------- */
const NAV = [['Beranda', '/'], ['Tentang', '/about'], ['Karya Digital', '/karya'], ['Arsip Majalah', '/majalah']];
const isDark = () => document.documentElement.classList.contains('dark');
const themeButton = () => `<button type="button" data-theme class="p-2 text-[#555555] dark:text-[#A0A0A5] hover:text-[#DF2531] rounded-xs transition-colors" aria-label="${isDark() ? 'Beralih ke mode terang' : 'Beralih ke mode gelap'}">${isDark() ? icon('sun', 'w-4 h-4 text-amber-400') : icon('moon')}</button>`;
const logo = (cls) => `<img src="/logo.svg" alt="" aria-hidden="true" class="${cls}">`;

function header(path) {
  const active = (href) => (href === '/' ? path === '/' : path.startsWith(href));
  return `<header class="sticky top-0 z-40 bg-white/95 dark:bg-black/95 backdrop-blur-md border-b border-[#E5E5EB] dark:border-[#242429] transition-colors">
  <div class="max-w-7xl mx-auto px-4 sm:px-6 h-18 flex items-center justify-between gap-3 lg:gap-8">
    <a href="/" class="group flex items-center gap-2.5 sm:gap-3 shrink-0" aria-label="Media Madrasah — Beranda">
      ${logo('h-8 w-10 shrink-0 rounded-xs object-contain')}
      <span class="font-display text-lg lg:text-xl font-bold tracking-tight text-black dark:text-white whitespace-nowrap shrink-0 group-hover:text-[#DF2531] dark:group-hover:text-[#DF2531] transition-colors">Media Madrasah</span>
    </a>
    <nav class="hidden md:flex items-center gap-3.5 lg:gap-6 xl:gap-8 text-xs lg:text-sm font-medium text-[#555555] dark:text-[#A0A0A5] shrink-0">
      ${NAV.map(([label, href]) => `<a href="${href}" class="whitespace-nowrap shrink-0 transition-colors py-1 relative ${active(href) ? 'text-[#DF2531] dark:text-[#DF2531] font-semibold' : 'hover:text-black dark:hover:text-white'}">${label}${active(href) ? '<span class="absolute bottom-0 left-0 right-0 h-0.5 bg-[#DF2531]"></span>' : ''}</a>`).join('')}
    </nav>
    <div class="hidden sm:flex items-center gap-2 lg:gap-4 shrink-0">
      ${themeButton()}
      <a href="/majalah" class="inline-flex items-center gap-1.5 lg:gap-2 px-3 lg:px-4 py-2 text-xs font-semibold tracking-wide text-white bg-[#DF2531] hover:bg-[#C01A25] rounded-xs transition-colors whitespace-nowrap shrink-0 shadow-sm">${icon('book-open', 'w-3.5 h-3.5 shrink-0')}<span>Baca Edisi Terbaru</span></a>
    </div>
    <div class="flex md:hidden items-center gap-1">
      ${themeButton()}
      <button type="button" data-menu class="p-2 text-black dark:text-white hover:bg-[#F6F6F8] dark:hover:bg-[#161618] rounded-xs" aria-label="Buka Menu" aria-expanded="false">${icon('menu', 'w-5 h-5')}</button>
    </div>
  </div>
  <div id="drawer" hidden class="md:hidden border-b border-[#E5E5EB] dark:border-[#242429] bg-white dark:bg-black px-6 py-4 space-y-3">
    ${NAV.map(([label, href]) => `<a href="${href}" class="block py-2 text-sm font-medium ${active(href) ? 'text-[#DF2531] font-semibold' : 'text-[#555555] dark:text-[#A0A0A5]'}">${label}</a>`).join('')}
    <div class="pt-2"><a href="/majalah" class="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 text-xs font-semibold text-white bg-[#DF2531] rounded-xs">${icon('book-open', 'w-3.5 h-3.5')}<span>Baca Edisi Terbaru</span></a></div>
  </div>
</header>`;
}

function footer() {
  const link = (href, label) => `<li><a href="${href}" class="hover:text-[#DF2531] transition-colors">${label}</a></li>`;
  return `<footer class="border-t border-[#E5E5EB] dark:border-[#242429] bg-[#F6F6F8] dark:bg-[#080809] text-[#555555] dark:text-[#9999A0] transition-colors">
  <div class="max-w-7xl mx-auto px-6 py-16">
    <div class="grid grid-cols-1 md:grid-cols-12 gap-12 lg:gap-16">
      <div class="md:col-span-6 space-y-4">
        <div class="flex items-center gap-3">${logo('h-8 w-10 shrink-0 rounded-xs object-contain')}<span class="font-display text-xl font-bold tracking-tight text-black dark:text-white">Media Madrasah</span></div>
        <p class="font-display font-semibold text-base text-[#DF2531]">“Membaca Dan Berkarya”</p>
        <p class="text-sm leading-relaxed text-[#666666] dark:text-[#888890] max-w-md">Platform publikasi digital untuk membaca, menulis, berkarya, dan menyebarkan gagasan bermanfaat.</p>
      </div>
      <div class="md:col-span-3 space-y-3">
        <h4 class="text-xs font-semibold tracking-wider uppercase text-black dark:text-white">Navigasi Halaman</h4>
        <ul class="space-y-2 text-sm">${link('/', 'Beranda')}${link('/about', 'Tentang Media Madrasah')}${link('/karya', 'Katalog Karya Digital')}${link('/majalah', 'Arsip Edisi Majalah')}</ul>
      </div>
      <div class="md:col-span-3 space-y-3">
        <h4 class="text-xs font-semibold tracking-wider uppercase text-black dark:text-white">Untuk Pembaca</h4>
        <p class="text-xs leading-relaxed text-[#666666] dark:text-[#888890]">Karya dan edisi yang terbit dapat dibaca tanpa membuat akun.</p>
      </div>
    </div>
    <div class="mt-12 pt-8 border-t border-[#E5E5EB] dark:border-[#242429] flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-[#77777D]">
      <div>© ${new Date().getFullYear()} Media Madrasah. Membaca Dan Berkarya.</div>
      <button type="button" data-cookie-open class="min-h-11 px-2 text-sm font-medium text-[#555555] underline underline-offset-4 transition-colors hover:text-[#DF2531] dark:text-[#A0A0A5]">Pilihan cookie</button>
    </div>
  </div>
</footer>`;
}

function publicPage(ctx, html, { needsData = true } = {}) {
  const waiting = needsData && state.loading;
  const seoShell = $('#seo-shell');
  if (seoShell) seoShell.remove();
  ctx.app.innerHTML = `<div class="min-h-screen flex flex-col bg-white dark:bg-black text-black dark:text-white transition-colors">
    ${header(ctx.path)}
    ${state.pubsError ? `<p role="alert" class="mx-auto mt-4 w-full max-w-7xl px-6 text-sm text-red-700 dark:text-red-300">${esc(state.pubsError)}</p>` : ''}
    <main class="flex-1">${waiting ? '<div role="status" aria-label="Memuat halaman" class="mx-auto max-w-6xl space-y-5 px-6 py-16"><div class="skeleton h-9 w-1/3"></div><div class="skeleton h-4 w-2/3"></div><div class="grid gap-5 pt-6 sm:grid-cols-2 lg:grid-cols-3"><div class="skeleton h-64"></div><div class="skeleton h-64"></div><div class="skeleton h-64"></div></div></div>' : html()}</main>
    ${footer()}
  </div>`;
  return !waiting;
}

/* ---------- Komponen ---------- */
function card(p, layout = 'standard') {
  const mag = p.publication_type === 'magazine_issue';
  const url = detailPath(p);
  const saved = savedIds().includes(p.id);
  const cover = (h) => `<div class="w-full ${h} bg-[#F6F6F8] dark:bg-[#121214] border border-[#E5E5EB] dark:border-[#242429] rounded-xs flex flex-col items-center justify-center p-6 text-center relative overflow-hidden group-hover:border-[#DF2531]/50 transition-colors">
    ${p.cover_url
      ? `<img src="${esc(p.cover_url)}" alt="Sampul ${mag ? 'majalah' : 'karya'} ${esc(p.title)}" loading="lazy" class="absolute inset-0 h-full w-full object-contain">`
      : `<div class="absolute top-0 inset-x-0 h-1 bg-[#DF2531]"></div>
         <div class="w-12 h-12 rounded-xs bg-white dark:bg-[#1C1C20] border border-[#E5E5EB] dark:border-[#2E2E35] flex items-center justify-center text-[#DF2531] mb-3 shadow-xs">${icon('file-text', 'w-6 h-6')}</div>
         <div class="text-xs font-semibold text-black dark:text-white uppercase tracking-wider font-display">${mag ? 'Edisi Majalah' : 'Karya Digital'}</div>
         <div class="mt-1 line-clamp-2 max-w-full font-display text-sm font-bold text-black dark:text-white">${esc(p.title)}</div>`}
    <div class="absolute top-3 right-3 flex items-center gap-1">
      <button type="button" data-share="${esc(detailPath(p))}" class="p-1.5 rounded-xs bg-white/90 dark:bg-[#1A1A1E]/90 border border-[#E5E5EB] dark:border-[#2E2E35] text-stone-600 dark:text-stone-300 hover:text-[#DF2531] transition-colors shadow-xs" title="Salin Tautan Publikasi">${icon('share-2', 'w-3.5 h-3.5')}</button>
      <button type="button" data-save="${esc(p.id)}" class="p-1.5 rounded-xs border shadow-xs transition-colors ${saved ? 'bg-[#DF2531] text-white border-[#DF2531]' : 'bg-white/90 dark:bg-[#1A1A1E]/90 border-[#E5E5EB] dark:border-[#2E2E35] text-stone-600 dark:text-stone-300 hover:text-[#DF2531]'}" title="${saved ? 'Hapus dari Tersimpan' : 'Simpan untuk Dibaca Nanti'}">${icon('bookmark', 'w-3.5 h-3.5')}</button>
    </div>
  </div>`;

  if (layout === 'featured') {
    return `<article class="group bg-white dark:bg-[#0D0D0E] border border-[#E5E5EB] dark:border-[#242429] rounded-sm overflow-hidden grid grid-cols-1 lg:grid-cols-12 gap-0 hover:border-[#DF2531]/50 transition-all">
      <div class="lg:col-span-5 bg-[#F6F6F8] dark:bg-[#080809] p-6 lg:p-8 flex items-center justify-center">${cover('h-full min-h-[280px]')}</div>
      <div class="lg:col-span-7 p-8 lg:p-10 flex flex-col justify-between">
        <div class="space-y-4">
          <div class="flex flex-wrap items-center gap-2 text-xs text-[#77777D] dark:text-[#9999A0]"><span class="font-semibold text-[#DF2531]">${mag ? 'Edisi Majalah Cetak' : 'Karya Digital Santri'}</span><span aria-hidden="true">·</span><span>${esc(p.semester || 'Semester')}</span><span aria-hidden="true">·</span></div>
          <h3 class="font-display text-2xl lg:text-3xl font-bold text-black dark:text-white leading-tight group-hover:text-[#DF2531] transition-colors"><a href="${esc(url)}">${esc(p.title)}</a></h3>
          ${p.theme ? `<p class="text-sm font-medium text-[#444444] dark:text-[#CCCCCC] italic">Tema: ${esc(p.theme)}</p>` : ''}
          <p class="text-sm leading-relaxed text-[#666666] dark:text-[#9999A0] line-clamp-3">${esc(p.description)}</p>
        </div>
        <div class="pt-6 mt-6 border-t border-[#E5E5EB] dark:border-[#242429] flex items-center justify-between">
          <span class="text-xs text-[#77777D] flex items-center gap-1.5"><span>Terbitan Media Madrasah</span>${saved ? '<span class="text-[#DF2531] font-semibold">· Tersimpan</span>' : ''}</span>
          <a href="${esc(url)}" class="inline-flex items-center gap-2 px-5 py-2.5 text-xs font-semibold text-white bg-[#DF2531] hover:bg-[#C01A25] rounded-xs transition-colors shadow-sm"><span>${mag ? 'Baca edisi' : 'Baca karya'}</span>${icon('arrow-up-right', 'w-3.5 h-3.5')}</a>
        </div>
      </div>
    </article>`;
  }
  return `<article class="group bg-white dark:bg-[#0D0D0E] border border-[#E5E5EB] dark:border-[#242429] rounded-sm overflow-hidden flex flex-col justify-between hover:border-[#DF2531]/50 transition-all">
    <div class="p-4 bg-[#F6F6F8] dark:bg-[#080809]">${cover('h-48')}</div>
    <div class="p-6 flex-1 flex flex-col justify-between space-y-4">
      <div class="space-y-2.5">
        <div class="flex flex-wrap items-center gap-1.5 text-xs text-[#77777D] dark:text-[#9999A0]"><span class="font-semibold text-[#DF2531]">${mag ? 'Edisi Majalah' : 'Karya Digital'}</span><span aria-hidden="true">·</span></div>
        <h3 class="font-display text-lg font-bold text-black dark:text-white leading-snug group-hover:text-[#DF2531] transition-colors"><a href="${esc(url)}">${esc(p.title)}</a></h3>
        <p class="text-xs leading-relaxed text-[#666666] dark:text-[#9999A0] line-clamp-2">${esc(p.description)}</p>
      </div>
      <div class="pt-4 border-t border-[#E5E5EB] dark:border-[#242429] flex items-center justify-between text-xs">
        <span class="text-[#77777D] truncate max-w-[140px]">${esc(p.semester || 'Media Madrasah')}</span>
        <a href="${esc(url)}" class="inline-flex items-center gap-1 font-semibold text-[#DF2531] hover:underline"><span>${mag ? 'Baca edisi' : 'Baca karya'}</span>${icon('arrow-up-right', 'w-3.5 h-3.5')}</a>
      </div>
    </div>
  </article>`;
}

function pagination(page, totalPages, label = `Halaman ${page} dari ${totalPages}`) {
  const btn = (to, disabled, content) => `<button type="button" data-page="${to}" ${disabled ? 'disabled' : ''} class="inline-flex min-h-10 items-center gap-1 rounded-xs px-3 text-xs font-semibold hover:bg-[#F6F6F8] hover:text-[#DF2531] disabled:opacity-40 dark:hover:bg-[#161618]">${content}</button>`;
  return `<nav class="flex justify-center items-center gap-1" aria-label="Navigasi halaman">
    ${btn(page - 1, page <= 1, icon('chevron-left', 'w-3.5 h-3.5') + 'Sebelumnya')}
    <span class="px-2 text-xs tabular-nums text-[#77777D]">${label}</span>
    ${btn(page + 1, page >= totalPages, 'Berikutnya' + icon('chevron-right', 'w-3.5 h-3.5'))}
  </nav>`;
}

const STAGES = [
  ['review', 'Kurasi naskah', 'Redaksi meninjau naskah yang masuk.', 'Setiap naskah ditinjau sebelum masuk tahap penyuntingan.', 'clipboard-check'],
  ['editing', 'Penyuntingan', 'Naskah disiapkan untuk dibaca.', 'Naskah terpilih disunting dan ditata untuk pembaca.', 'pen-line'],
  ['published', 'Terbit', 'Karya tersedia di katalog publik.', 'Terbitan dapat dibaca melalui katalog karya dan majalah.', 'book-open'],
];
function editorialFlow(counts) {
  const admin = !!counts;
  return `<section class="mx-auto max-w-7xl px-6" aria-labelledby="editorial-flow-title">
    <div class="border-t border-[#E5E5EB] pt-12 dark:border-[#242429]">
      <div class="mb-8 max-w-2xl">
        <p class="text-xs font-semibold uppercase tracking-wider text-[#DF2531]">${admin ? 'Pantau tahapan kerja' : 'Dari naskah hingga pembaca'}</p>
        <h2 id="editorial-flow-title" class="mt-2 font-display text-2xl font-bold text-black dark:text-white sm:text-3xl">${admin ? 'Alur editorial' : 'Alur penerbitan'}</h2>
        ${admin ? '<p class="mt-2 text-sm leading-relaxed text-[#555555] dark:text-[#A0A0A5]">Pilih tahap untuk melihat publikasi yang perlu ditangani.</p>' : ''}
      </div>
      <ol class="grid gap-3 md:grid-cols-3">
      ${STAGES.map(([key, label, desc, publicDesc, ic], i) => {
        const inner = `<div class="flex items-start justify-between gap-4">
            <span class="flex h-10 w-10 items-center justify-center bg-[#DF2531]/10 text-[#DF2531]">${icon(ic, 'h-5 w-5')}</span>
            ${i < 2 ? icon('arrow-right', 'mt-3 hidden h-4 w-4 text-[#A0A0A5] md:block') : ''}
            ${admin && key === 'published' && counts[key] > 0 ? icon('check', 'mt-2 h-4 w-4 text-[#DF2531]') : ''}
          </div>
          <div><h3 class="font-display text-lg font-bold text-black dark:text-white">${label}</h3>
            <p class="mt-1 text-sm leading-relaxed text-[#555555] dark:text-[#A0A0A5]">${admin ? desc : publicDesc}</p>
            ${admin ? `<p class="mt-3 text-xs font-medium text-[#DF2531]">${counts[key]} publikasi</p>` : ''}</div>`;
        return `<li class="group relative flex min-h-44 flex-col justify-between border border-[#E5E5EB] bg-white p-5 transition-colors hover:border-[#DF2531]/60 dark:border-[#242429] dark:bg-[#0D0D0E]">${admin
          ? `<a href="/admin/publications?stage=${key}" class="flex min-h-40 flex-col justify-between rounded-xs" aria-label="Lihat publikasi tahap ${label}: ${counts[key]}">${inner}</a>` : inner}</li>`;
      }).join('')}
      </ol>
    </div>
  </section>`;
}

/* ---------- Halaman publik ---------- */
const sectionHead = (kicker, title, href, linkText, extra = '') => `<div class="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
  <div><span class="text-xs font-semibold tracking-wider uppercase text-[#DF2531] font-mono">${kicker}</span>
  <h2 class="font-display text-2xl sm:text-3xl font-bold text-black dark:text-white mt-1">${title}</h2>${extra}</div>
  <a href="${href}" class="inline-flex items-center gap-1.5 text-xs font-semibold text-[#DF2531] hover:underline"><span>${linkText}</span>${icon('chevron-right', 'w-3.5 h-3.5')}</a></div>`;
const emptyBox = (title, text) => `<div class="p-10 border border-dashed border-[#DF2531]/30 bg-[#F6F6F8] dark:bg-[#0D0D0E] rounded-xs text-center space-y-3">
  <div class="w-12 h-12 rounded-xs bg-[#DF2531]/10 text-[#DF2531] flex items-center justify-center mx-auto">${icon('file-text', 'w-6 h-6')}</div>
  <h3 class="font-display font-bold text-lg text-black dark:text-white">${title}</h3><p class="text-xs text-[#77777D] max-w-md mx-auto">${text}</p></div>`;

function homePage(ctx) {
  publicPage(ctx, () => {
    const latest = ofType('magazine_issue')[0];
    const works = ofType('work').slice(0, 3);
    return `<div class="space-y-20 lg:space-y-28 pb-20">
    <section class="relative pt-8 sm:pt-14 pb-6 overflow-hidden"><div class="max-w-7xl mx-auto px-6"><div class="max-w-4xl space-y-6">
      <div class="flex items-center gap-2 text-xs font-semibold text-[#DF2531] tracking-wider uppercase font-mono"><span>Publikasi Digital Santri</span><span aria-hidden="true">·</span><span>Arsip Majalah &amp; Karya Santri</span></div>
      <h1 class="font-serif text-4xl sm:text-5xl lg:text-6xl font-bold tracking-tight text-black dark:text-white leading-[1.08] text-balance">Karya tulis dan majalah santri.</h1>
      <p class="text-base sm:text-lg leading-relaxed text-[#555555] dark:text-[#A0A0A5] max-w-2xl">Media Madrasah menerbitkan karya tulis dan arsip majalah untuk dibaca publik tanpa akun.</p>
      <div class="pt-2 flex flex-wrap items-center gap-4">
        <a href="/karya" class="inline-flex min-h-11 items-center gap-2.5 px-6 py-3 text-sm font-semibold text-white bg-[#DF2531] hover:bg-[#C01A25] rounded-xs transition-all">${icon('book-open')}<span>Baca karya digital</span>${icon('arrow-right', 'w-4 h-4 ml-1')}</a>
        <a href="/majalah" class="inline-flex min-h-11 items-center gap-2 px-5 py-3 text-sm font-medium text-black dark:text-white border border-[#E5E5EB] dark:border-[#242429] hover:bg-[#F6F6F8] dark:hover:bg-[#161618] rounded-xs transition-colors"><span>Buka arsip majalah</span></a>
      </div>
      <div class="pt-5 border-t border-[#E5E5EB] dark:border-[#242429] text-sm text-[#555555] dark:text-[#A0A0A5]">Baca terbitan langsung di browser, tanpa membuat akun.</div>
    </div></div></section>

    <section class="max-w-7xl mx-auto px-6"><div class="border-t border-[#E5E5EB] dark:border-[#242429] pt-12">
      ${sectionHead('Edisi Majalah Terbaru', 'Arsip Edisi Majalah Media Madrasah', '/majalah', 'Buka Arsip Majalah')}
      ${latest ? card(latest, 'featured') : emptyBox('Belum ada edisi majalah', 'Edisi yang telah terbit akan tersedia di arsip ini.')}
    </div></section>

    ${editorialFlow()}

    <section class="bg-[#F6F6F8] dark:bg-[#0D0D0E] border-y border-[#E5E5EB] dark:border-[#242429] py-16 lg:py-20"><div class="max-w-4xl mx-auto px-6 text-center space-y-8">
      <div class="inline-flex items-center justify-center p-3 rounded-xs bg-[#DF2531]/10 text-[#DF2531]">${icon('feather', 'w-6 h-6')}</div>
      <h2 class="font-serif text-2xl sm:text-3xl lg:text-4xl font-bold text-black dark:text-white max-w-2xl mx-auto leading-tight">Karya tulis untuk dibaca dan dibagikan</h2>
      <p class="text-sm sm:text-base leading-relaxed text-[#555555] dark:text-[#A0A0A5] max-w-2xl mx-auto">Melalui karya tulis yang tertata dan santun, santri menyebarkan gagasan bermanfaat ke ruang publik. Website ini menjadi wadah publikasi digital untuk majalah dan karya santri.</p>
      <div class="pt-2"><a href="/about" class="inline-flex items-center gap-2 text-xs font-semibold text-[#DF2531] hover:underline"><span>Pelajari Profil &amp; Identitas Media Madrasah</span>${icon('arrow-right', 'w-3.5 h-3.5')}</a></div>
    </div></section>

    <section class="max-w-7xl mx-auto px-6">
      ${sectionHead('Karya Tulis Santri', 'Katalog Publikasi Digital', '/karya', 'Buka Semua Karya', '<p class="text-xs text-[#77777D] mt-1">Karya yang diterbitkan tersedia di katalog ini.</p>')}
      ${works.length ? `<div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">${works.map((w) => card(w)).join('')}</div>` : emptyBox('Karya digital akan hadir di sini', 'Katalog ini menampilkan karya yang telah terbit.')}
    </section>

    <section class="max-w-7xl mx-auto px-6"><div class="bg-black text-white rounded-sm p-8 sm:p-12 lg:p-14 relative overflow-hidden flex flex-col md:flex-row items-center justify-between gap-8 border border-[#242429]">
      <div class="space-y-3 max-w-xl text-center md:text-left">
        <div class="inline-block px-2.5 py-0.5 bg-[#DF2531] text-white text-[11px] font-mono font-bold rounded-xs uppercase">Membaca Dan Berkarya</div>
        <h3 class="font-display text-2xl sm:text-3xl font-bold text-white">Baca karya dan majalah santri</h3>
        <p class="text-xs sm:text-sm text-[#A0A0A5] leading-relaxed">Pilih karya digital atau buka arsip edisi majalah. Terbitan dapat dibaca tanpa membuat akun.</p>
      </div>
      <div class="flex flex-col sm:flex-row items-center gap-4 shrink-0"><a href="/karya" class="px-6 py-3 text-xs font-semibold text-white bg-[#DF2531] hover:bg-[#C01A25] rounded-xs transition-colors whitespace-nowrap shadow-sm">Buka katalog karya</a></div>
    </div></section>
    </div>`;
  });
}

function aboutPage(ctx) {
  publicPage(ctx, () => {
    const pillar = (ic, title, text) => `<div class="p-6 bg-white dark:bg-[#0D0D0E] border border-[#E5E5EB] dark:border-[#242429] rounded-sm space-y-3">
      <div class="w-10 h-10 rounded-xs bg-[#DF2531]/10 text-[#DF2531] flex items-center justify-center">${icon(ic, 'w-5 h-5')}</div>
      <h4 class="font-display text-lg font-bold text-black dark:text-white">${title}</h4><p class="text-xs leading-relaxed text-[#555555] dark:text-[#A0A0A5]">${text}</p></div>`;
    return `<div class="pb-24 space-y-16 lg:space-y-24">
    <section class="pt-10 sm:pt-16 max-w-4xl mx-auto px-6 text-center space-y-6">
      <div class="inline-flex items-center gap-2 text-xs font-semibold tracking-wider uppercase text-[#DF2531] font-mono"><span>Tentang Media Madrasah</span></div>
      <h1 class="font-display text-3xl sm:text-5xl font-bold text-black dark:text-white leading-tight text-balance">Membaca Dan Berkarya: Platform Publikasi Digital Santri</h1>
      <p class="font-display text-lg sm:text-xl text-[#DF2531] font-semibold">“Menjadikan tulisan sebagai sarana dakwah serta ajakan kepada generasi muda bahwa Islam juga dapat disebarkan melalui karya tulis.”</p>
    </section>
    <section class="max-w-4xl mx-auto px-6"><div class="space-y-6 text-base sm:text-lg leading-relaxed text-[#333333] dark:text-[#CCCCCC]">
      <p><span class="font-semibold text-[#DF2531]">Media Madrasah</span> adalah platform publikasi digital yang dikelola tim santri. Majalah dan karya tulis menjadi sarana berbagi gagasan serta mengajak generasi muda untuk berkarya.</p>
      <p>Website ini menjadi rumah digital bagi katalog karya santri dan arsip edisi majalah yang dapat dibaca publik tanpa registrasi.</p>
    </div></section>
    ${editorialFlow()}
    <section class="max-w-6xl mx-auto px-6"><div class="border-t border-[#E5E5EB] dark:border-[#242429] pt-12">
      <div class="text-center max-w-2xl mx-auto mb-12 space-y-2"><h2 class="font-display text-2xl sm:text-3xl font-bold text-black dark:text-white">Prinsip dan Komitmen Publikasi</h2><p class="text-xs text-[#77777D]">Nilai fundamental dalam menyebarkan gagasan bermanfaat melalui tulisan.</p></div>
      <div class="grid grid-cols-1 md:grid-cols-3 gap-8">
        ${pillar('feather', 'Dakwah Melalui Tulisan', 'Menyebarkan pemikiran dan ajakan kebaikan lewat bahasa yang jernih, santun, dan dapat menjangkau generasi muda.')}
        ${pillar('compass', 'Tema yang Relevan', 'Setiap terbitan mengangkat gagasan yang dekat dengan kehidupan, keilmuan, dan masyarakat.')}
        ${pillar('book-open', 'Akses Terbuka &amp; Bebas', 'Seluruh karya yang diterbitkan dapat dibaca tanpa biaya dan tanpa akun pengguna, mendorong budaya literasi.')}
      </div>
    </div></section>
    <section class="max-w-4xl mx-auto px-6 text-center pt-8"><div class="p-8 border border-[#E5E5EB] dark:border-[#242429] bg-white dark:bg-[#0D0D0E] rounded-sm space-y-4">
      <h3 class="font-display text-2xl font-bold text-black dark:text-white">Ingin Menjelajahi Naskah Publikasi?</h3>
      <p class="text-xs sm:text-sm text-[#555555] dark:text-[#A0A0A5] max-w-md mx-auto">Buka katalog karya digital santri atau lihat arsip edisi semester majalah.</p>
      <div class="pt-2 flex justify-center gap-4"><a href="/karya" class="inline-flex items-center gap-2 px-5 py-2.5 text-xs font-semibold text-white bg-[#DF2531] hover:bg-[#C01A25] rounded-xs"><span>Katalog Karya Digital</span>${icon('arrow-right', 'w-3.5 h-3.5')}</a></div>
    </div></section>
  </div>`;
  }, { needsData: false });
}

const searchInput = (placeholder, value) => `<div class="relative flex-1 max-w-md">${icon('search', 'w-4 h-4 text-[#77777D] absolute left-3 top-1/2 -translate-y-1/2')}
  <input id="q" type="search" placeholder="${placeholder}" aria-label="${placeholder}" value="${esc(value)}" class="w-full pl-9 pr-4 py-2 text-xs bg-white dark:bg-[#121214] border border-[#E5E5EB] dark:border-[#242429] rounded-xs text-black dark:text-white placeholder:text-[#888890] focus:outline-none focus:border-[#DF2531]"></div>`;
const pageHead = (kicker1, kicker2, title, text) => `<div class="max-w-3xl space-y-4">
  <div class="flex items-center gap-2 text-xs font-semibold tracking-wider uppercase text-[#DF2531] font-mono"><span>${kicker1}</span><span aria-hidden="true">·</span><span>${kicker2}</span></div>
  <h1 class="font-display text-3xl sm:text-4xl lg:text-5xl font-bold text-black dark:text-white leading-tight">${title}</h1>
  <p class="text-sm sm:text-base leading-relaxed text-[#555555] dark:text-[#A0A0A5]">${text}</p></div>`;
const catalogEmpty = (ic, title, text, reset) => `<div class="py-20 text-center border border-dashed border-[#DF2531]/40 rounded-xs p-8 space-y-3 bg-[#F6F6F8] dark:bg-[#0D0D0E]">
  ${icon(ic, 'w-8 h-8 text-[#DF2531] mx-auto')}<h3 class="font-display text-lg font-bold text-black dark:text-white">${title}</h3><p class="text-xs text-[#77777D] max-w-sm mx-auto">${text}</p>
  ${reset ? `<button type="button" data-reset class="mt-2 text-xs font-semibold text-[#DF2531] underline cursor-pointer">${reset}</button>` : ''}</div>`;

const karyaState = { q: '', saved: false, sort: 'editorial', page: 1 };
function karyaPage(ctx) {
  const s = karyaState;
  if (!publicPage(ctx, () => `<div class="max-w-7xl mx-auto px-6 py-12 lg:py-16 space-y-10 pb-24">
    ${pageHead('Katalog Publikasi Santri', 'Karya Digital Santri', 'Karya Digital Santri', 'Kumpulan naskah pemikiran, risalah adab, dan catatan reflektif karya para santri. Seluruh naskah disajikan dalam format dokumen digital lengkap dengan reader terintegrasi.')}
    <div class="pt-4 border-t border-[#E5E5EB] dark:border-[#242429] space-y-4">
      <div class="flex flex-wrap items-center justify-between gap-3"><div class="text-xs font-medium text-[#555555] dark:text-[#A0A0A5]">Karya yang diterbitkan</div><button type="button" id="saved-toggle"></button></div>
      <div class="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
        ${searchInput('Cari judul atau tema karya...', s.q)}
        <div class="flex items-center gap-2 text-xs text-[#77777D] self-end sm:self-auto">${icon('arrow-up-down', 'w-3.5 h-3.5 text-[#DF2531]')}<span>Urutkan:</span>
          <select id="sort" aria-label="Urutkan" class="bg-white dark:bg-[#121214] border border-[#E5E5EB] dark:border-[#242429] rounded-xs px-2.5 py-1.5 text-xs text-black dark:text-white focus:outline-none focus:border-[#DF2531]">
            <option value="editorial" ${s.sort === 'editorial' ? 'selected' : ''}>Urutan redaksi</option><option value="title-asc" ${s.sort === 'title-asc' ? 'selected' : ''}>Judul (A-Z)</option></select></div>
      </div>
    </div>
    <div id="results" class="space-y-10"></div></div>`)) return;

  const draw = () => {
    const works = ofType('work');
    const ids = savedIds();
    const q = s.q.toLowerCase();
    let list = works.filter((w) => `${w.title}\n${w.description}\n${w.theme || ''}`.toLowerCase().includes(q) && (!s.saved || ids.includes(w.id)));
    if (s.sort === 'title-asc') list = [...list].sort((a, b) => a.title.localeCompare(b.title, 'id'));
    const total = Math.max(1, Math.ceil(list.length / 9));
    s.page = Math.min(Math.max(1, s.page), total);
    const items = list.slice((s.page - 1) * 9, s.page * 9);
    const toggle = $('#saved-toggle');
    toggle.className = `inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-xs border transition-colors ${s.saved ? 'bg-[#DF2531] text-white border-[#DF2531] font-semibold' : 'bg-white dark:bg-[#121214] border-[#E5E5EB] dark:border-[#242429] text-[#555555] dark:text-[#A0A0A5] hover:text-[#DF2531]'}`;
    toggle.innerHTML = `${icon('bookmark', 'w-3.5 h-3.5')}<span>Tersimpan (${ids.length})</span>`;
    $('#results').innerHTML = `${items.length
      ? `<div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">${items.map((w) => card(w)).join('')}</div>`
      : catalogEmpty('book-open',
        !works.length ? 'Karya digital akan hadir di sini' : s.saved ? 'Belum Ada Naskah yang Ditandai Tersimpan' : 'Tidak Ada Karya yang Sesuai',
        !works.length ? 'Katalog ini menampilkan karya yang telah terbit.' : s.saved ? 'Klik ikon bookmark pada kartu publikasi untuk menyimpannya ke daftar bacaan pribadi Anda.' : `Tidak ditemukan naskah dengan kata kunci "${esc(s.q)}" pada katalog.`,
        works.length || s.saved ? 'Tampilkan Semua Naskah' : '')}
      <div class="pt-8 border-t border-[#E5E5EB] dark:border-[#242429] text-xs text-[#77777D] font-mono">Menampilkan ${list.length ? (s.page - 1) * 9 + 1 : 0}–${Math.min(s.page * 9, list.length)} dari ${list.length} naskah katalog</div>
      ${list.length > 9 ? pagination(s.page, total) : ''}`;
    $$('#results [data-page]').forEach((b) => (b.onclick = () => { s.page = +b.dataset.page; draw(); }));
    const reset = $('#results [data-reset]');
    if (reset) reset.onclick = () => { s.q = ''; s.saved = false; s.page = 1; $('#q').value = ''; draw(); };
  };
  $('#q').oninput = (e) => { s.q = e.target.value; s.page = 1; draw(); };
  $('#sort').onchange = (e) => { s.sort = e.target.value; s.page = 1; draw(); };
  $('#saved-toggle').onclick = () => { s.saved = !s.saved; s.page = 1; draw(); };
  api.redraw = draw;
  draw();
}

const majalahState = { q: '', layout: 'featured', page: 1 };
function majalahPage(ctx) {
  const s = majalahState;
  if (!publicPage(ctx, () => `<div class="max-w-7xl mx-auto px-6 py-12 lg:py-16 space-y-10 pb-24">
    ${pageHead('Arsip Berkala Pesantren', 'Edisi Majalah Cetak', 'Arsip Edisi Majalah Media Madrasah', 'Dokumentasi berkala terbitan majalah Media Madrasah setiap semester. Setiap edisi merekam diskursus penting seputar tradisi keilmuan Islam, dinamika sosial santri, dan tantangan peradaban masa depan.')}
    <div class="pt-4 border-t border-[#E5E5EB] dark:border-[#242429] flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-4">
      ${searchInput('Cari edisi, semester, atau tema majalah...', s.q)}
      ${ofType('magazine_issue').length ? `<div class="flex items-center gap-1 bg-[#F6F6F8] dark:bg-[#121214] p-1 rounded-xs border border-[#E5E5EB] dark:border-[#242429] self-end sm:self-auto">
        <button type="button" data-layout="featured" title="Tampilan Sorotan Lengkap">${icon('list')}</button><button type="button" data-layout="grid" title="Tampilan Kotak Grid">${icon('layout-grid')}</button></div>` : ''}
    </div>
    <div id="results" class="space-y-10"></div></div>`)) return;

  const draw = () => {
    const mags = ofType('magazine_issue');
    const q = s.q.toLowerCase();
    const list = mags.filter((m) => `${m.title}\n${m.theme || ''}\n${m.semester || ''}\n${m.description}`.toLowerCase().includes(q));
    const total = Math.max(1, Math.ceil(list.length / 6));
    s.page = Math.min(Math.max(1, s.page), total);
    const items = list.slice((s.page - 1) * 6, s.page * 6);
    $$('[data-layout]').forEach((b) => (b.className = `p-1.5 rounded-xs transition-colors ${b.dataset.layout === s.layout ? 'bg-[#DF2531] text-white shadow-xs' : 'text-stone-400 hover:text-black dark:hover:text-white'}`));
    let body;
    if (!items.length) {
      body = catalogEmpty('book-marked', mags.length ? 'Tidak ada edisi yang sesuai' : 'Belum ada edisi majalah',
        mags.length ? `Tidak ditemukan edisi majalah yang cocok dengan pencarian "${esc(s.q)}".` : 'Edisi yang telah terbit akan tersedia di arsip ini.',
        mags.length ? 'Reset Pencarian' : '');
    } else if (s.layout === 'featured') {
      body = `<div class="space-y-10">${items.map((m, i) => `<div class="space-y-3"><div class="flex items-center gap-2 text-xs font-semibold text-[#DF2531] font-mono">${icon('archive', 'w-3.5 h-3.5')}<span>EDISI SEMESTER #${(s.page - 1) * 6 + i + 1}</span><span aria-hidden="true">·</span><span class="text-[#77777D]">${esc(m.semester)}</span></div>${card(m, 'featured')}</div>`).join('')}</div>`;
    } else {
      body = `<div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">${items.map((m) => card(m)).join('')}</div>`;
    }
    $('#results').innerHTML = body + (list.length > 6 ? pagination(s.page, total) : '');
    $$('#results [data-page]').forEach((b) => (b.onclick = () => { s.page = +b.dataset.page; draw(); }));
    const reset = $('#results [data-reset]');
    if (reset) reset.onclick = () => { s.q = ''; s.page = 1; $('#q').value = ''; draw(); };
  };
  $('#q').oninput = (e) => { s.q = e.target.value; s.page = 1; draw(); };
  $$('[data-layout]').forEach((b) => (b.onclick = () => { s.layout = b.dataset.layout; draw(); }));
  api.redraw = draw;
  draw();
}

/* ---------- Detail + pembaca PDF ---------- */
function detailPage(ctx, type) {
  const mag = type === 'magazine_issue';
  const base = mag ? '/majalah' : '/karya';
  const p = published().find((x) => x.slug === ctx.params[0] && x.publication_type === type)
    || published().find((x) => x.slug === ctx.params[0]);
  const ready = publicPage(ctx, () => {
    if (!p) {
      return `<div class="max-w-4xl mx-auto px-6 py-20 text-center space-y-4">
        <h2 class="font-display text-2xl font-bold text-black dark:text-white">${mag ? 'Edisi Majalah Tidak Ditemukan' : 'Karya Tidak Ditemukan'}</h2>
        <p class="text-xs text-[#77777D]">${mag ? 'Edisi majalah yang Anda cari' : 'Naskah karya santri yang Anda cari'} belum diterbitkan atau tautan telah dipindahkan.</p>
        <a href="${base}" class="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold bg-[#DF2531] text-white rounded-xs">${icon('arrow-left', 'w-3.5 h-3.5')}<span>${mag ? 'Kembali ke Arsip Majalah' : 'Kembali ke Katalog Karya'}</span></a></div>`;
    }
    const others = ofType('work').filter((w) => w.id !== p.id).slice(0, 2);
    return `<div class="max-w-7xl mx-auto px-6 py-10 space-y-12 pb-24">
      <nav class="flex items-center gap-2 text-xs text-[#77777D] font-mono"><a href="/" class="hover:text-[#DF2531]">Beranda</a><span aria-hidden="true">/</span><a href="${base}" class="hover:text-[#DF2531]">${mag ? 'Arsip Majalah' : 'Karya Digital'}</a><span aria-hidden="true">/</span><span class="text-black dark:text-white truncate max-w-xs font-medium">${esc(p.title)}</span></nav>
      <div class="space-y-4 border-b border-[#E5E5EB] dark:border-[#242429] pb-8">
        <div class="flex flex-wrap items-center gap-2 text-xs text-[#77777D]"><span class="font-semibold text-[#DF2531]">${mag ? 'Edisi Majalah Cetak' : 'Karya Digital Santri'}</span><span aria-hidden="true">·</span>${p.semester ? `<span>${esc(p.semester)}</span><span aria-hidden="true">·</span>` : ''}</div>
        <h1 class="font-display text-3xl sm:text-4xl lg:text-5xl font-bold text-black dark:text-white leading-tight">${esc(p.title)}</h1>
        ${mag && p.theme ? `<p class="text-sm sm:text-base font-semibold text-[#DF2531]">Tema Utama: ${esc(p.theme)}</p>` : ''}
        <p class="text-sm sm:text-base leading-relaxed text-[#555555] dark:text-[#A0A0A5] max-w-3xl">${esc(p.description)}</p>
      </div>
      <section class="space-y-4">
        <div class="flex items-center justify-between text-xs text-[#77777D]"><span class="font-semibold text-black dark:text-white">${mag ? 'Penampil Dokumen Digital (Edisi Majalah Lengkap)' : 'Pratinjau karya digital'}</span><span class="font-mono">${mag ? 'Baca atau unduh edisi' : 'Baca atau unduh dokumen'}</span></div>
        <div id="reader"></div>
      </section>
      ${!mag && others.length ? `<section class="pt-12 border-t border-[#E5E5EB] dark:border-[#242429] space-y-6"><div class="flex items-center justify-between"><h3 class="font-display text-xl font-bold text-black dark:text-white">Karya Santri Lainnya</h3><a href="/karya" class="text-xs font-semibold text-[#DF2531] hover:underline">Lihat Semua Katalog</a></div><div class="grid grid-cols-1 md:grid-cols-2 gap-8">${others.map((w) => card(w)).join('')}</div></section>` : ''}
      ${mag ? `<div class="pt-8 border-t border-[#E5E5EB] dark:border-[#242429]"><a href="/majalah" class="inline-flex items-center gap-2 text-xs font-semibold text-[#DF2531] hover:underline">${icon('arrow-left', 'w-3.5 h-3.5')}<span>Kembali ke Seluruh Arsip Majalah</span></a></div>` : ''}
    </div>`;
  });
  if (ready && p) pdfReader($('#reader'), p, ctx.alive);
}

async function pdfReader(box, p, alive) {
  const frame = (link, body) => `<section class="overflow-hidden rounded-sm border border-[#242429] bg-[#0C0C0D] text-white shadow-lg">
    <header class="flex flex-wrap items-center justify-between gap-3 border-b border-[#242429] bg-black px-4 py-3">
      <div class="flex min-w-0 items-center gap-3"><div class="rounded-xs bg-[#DF2531] p-1.5">${icon('file-text', 'h-4 w-4')}</div><div class="min-w-0"><div class="truncate text-sm font-semibold">${esc(p.title)}</div><div class="text-[11px] text-[#888890]">Dokumen publikasi</div></div></div>${link}
    </header>${body}</section>`;
  box.innerHTML = frame('', `<div class="flex min-h-[480px] items-center justify-center gap-2 text-sm text-[#A0A0A5]">${icon('loader-circle', 'h-5 w-5 animate-spin')}Memuat dokumen...</div>`);
  let data = null;
  let error = null;
  try { data = await apiCall(`/publications/${encodeURIComponent(p.id)}/file`); } catch (e) { error = e; }
  if (!alive()) return;
  if (error || !data?.url) {
    box.innerHTML = frame('', `<div role="alert" class="flex min-h-[320px] flex-col items-center justify-center gap-4 p-6 text-center">${icon('circle-alert', 'h-7 w-7 text-[#DF2531]')}<p class="max-w-md text-sm text-[#D0D0D6]">Dokumen tidak dapat dibuka saat ini.</p><button type="button" class="inline-flex items-center gap-2 rounded-xs border border-[#3A3A40] px-3 py-2 text-xs hover:border-[#DF2531]">${icon('refresh-cw', 'h-3.5 w-3.5')}Muat ulang</button></div>`);
    $('button', box).onclick = () => pdfReader(box, p, alive);
    return;
  }
  box.innerHTML = frame(
    `<a href="${esc(data.url)}" target="_blank" rel="noopener noreferrer" class="inline-flex items-center gap-2 rounded-xs bg-[#DF2531] px-3 py-2 text-xs font-semibold text-white hover:bg-[#C01A25]">${icon('download', 'h-3.5 w-3.5')}Buka / Unduh Dokumen</a>`,
    `<iframe src="${esc(data.url)}" title="Dokumen ${esc(p.title)}" class="h-[75vh] min-h-[480px] w-full bg-[#242429]" referrerpolicy="no-referrer"></iframe>`);
}

function notFoundPage(ctx) {
  publicPage(ctx, () => `<div class="min-h-[70vh] flex items-center justify-center px-6 py-20 text-center"><div class="max-w-md space-y-5">
    <div class="w-12 h-12 rounded-sm bg-[#14382B]/10 dark:bg-[#B48C48]/15 text-[#14382B] dark:text-[#C79E57] flex items-center justify-center mx-auto">${icon('book-x', 'w-6 h-6')}</div>
    <div class="space-y-2"><span class="text-xs font-mono uppercase tracking-widest text-[#78716C]">Galat 404 · Halaman Tidak Ditemukan</span><h1 class="font-serif text-3xl font-bold text-[#14382B] dark:text-[#FAF8F5]">Lembaran yang Dicari Tidak Ada</h1><p class="text-xs sm:text-sm text-[#57534E] dark:text-[#9EA29F] leading-relaxed">Halaman atau publikasi yang Anda tuju mungkin telah dipindahkan, berganti judul, atau tautan yang dimasukkan keliru.</p></div>
    <div class="pt-2"><a href="/" class="inline-flex items-center gap-2 px-5 py-2.5 text-xs font-semibold text-[#FAF8F5] bg-[#14382B] hover:bg-[#0F291E] dark:bg-[#2B5E4B] rounded-sm transition-colors">${icon('arrow-left', 'w-3.5 h-3.5')}<span>Kembali ke Beranda Media Madrasah</span></a></div>
  </div></div>`, { needsData: false });
}

route(/^\/$/, homePage);
route(/^\/about$/, aboutPage);
route(/^\/karya$/, karyaPage);
route(/^\/karya\/([^/]+)$/, (c) => detailPage(c, 'work'));
route(/^\/majalah$/, majalahPage);
route(/^\/majalah\/([^/]+)$/, (c) => detailPage(c, 'magazine_issue'));

/* ---------- Pilihan cookie ---------- */
function cookieNotice(force = false) {
  let choice = null;
  try { choice = localStorage.getItem('mm_cookie_consent'); } catch { /* tampilkan saja */ }
  if ($('#cookie-notice') || (!force && (choice === 'accepted' || choice === 'rejected'))) return;
  const el = document.createElement('aside');
  el.id = 'cookie-notice';
  el.setAttribute('role', 'dialog');
  el.setAttribute('aria-label', 'Pilihan cookie');
  el.className = 'fixed inset-x-4 bottom-4 z-40 mx-auto flex max-w-3xl flex-col gap-4 border border-[#E5E5EB] bg-white p-5 text-black shadow-xl dark:border-[#242429] dark:bg-[#0D0D0E] dark:text-white sm:flex-row sm:items-center sm:justify-between';
  el.innerHTML = `<div><h2 class="font-display text-base font-bold">Pilihan cookie</h2><p class="mt-1 max-w-xl text-sm leading-relaxed text-[#555555] dark:text-[#A0A0A5]">Penyimpanan esensial di browser membantu menjaga fungsi sesi. Situs ini tidak memakai cookie analitik atau iklan; pilihan Anda disimpan di browser ini.</p></div>
    <div class="flex shrink-0 gap-2"><button type="button" data-choice="rejected" class="min-h-11 border border-[#D0D0D5] px-4 text-sm font-semibold text-black transition-colors hover:border-[#DF2531] hover:text-[#DF2531] dark:border-[#424249] dark:text-white">Tolak</button>
    <button type="button" data-choice="accepted" class="min-h-11 bg-[#DF2531] px-5 text-sm font-semibold text-white transition-colors hover:bg-[#C01A25]">Terima</button></div>`;
  $$('[data-choice]', el).forEach((b) => (b.onclick = () => {
    try { localStorage.setItem('mm_cookie_consent', b.dataset.choice); } catch { /* abaikan */ }
    el.remove();
  }));
  document.body.appendChild(el);
}

/* ---------- Kejadian global ---------- */
document.addEventListener('click', (e) => {
  const t = e.target.closest('[data-theme],[data-menu],[data-share],[data-save],[data-cookie-open]');
  if (!t) return;
  if (t.hasAttribute('data-theme')) {
    document.documentElement.classList.add('theme-anim');
    document.documentElement.classList.toggle('dark');
    setTimeout(() => document.documentElement.classList.remove('theme-anim'), 400);
    $$('[data-theme]').forEach((b) => (b.innerHTML = isDark() ? icon('sun', 'w-4 h-4 text-amber-400') : icon('moon')));
  } else if (t.hasAttribute('data-menu')) {
    const drawer = $('#drawer');
    drawer.hidden = !drawer.hidden;
    t.setAttribute('aria-expanded', String(!drawer.hidden));
    t.innerHTML = icon(drawer.hidden ? 'menu' : 'x', 'w-5 h-5');
  } else if (t.hasAttribute('data-share')) {
    const url = `${location.origin}${t.dataset.share}`;
    navigator.clipboard?.writeText(url).catch(() => {});
    t.innerHTML = icon('check', 'w-3.5 h-3.5 text-[#DF2531]');
    setTimeout(() => (t.innerHTML = icon('share-2', 'w-3.5 h-3.5')), 2000);
  } else if (t.hasAttribute('data-save')) {
    toggleSaved(t.dataset.save);
    const y = window.scrollY;
    if (api.redraw) api.redraw(); else render();
    window.scrollTo(0, y);
  } else cookieNotice(true);
});

/* Tautan internal berpindah halaman tanpa memuat ulang; tautan lama berformat #/... tetap dikenali. */
document.addEventListener('click', (e) => {
  if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
  const a = e.target.closest('a[href]');
  if (!a || a.target || a.hasAttribute('download')) return;
  const u = new URL(a.href, location.href);
  if (u.origin !== location.origin || u.pathname.startsWith('/api/')) return;
  e.preventDefault();
  if (u.pathname + u.search !== location.pathname + location.search) go(u.pathname + u.search);
});
window.addEventListener('popstate', navigated);
if (location.hash.startsWith('#/')) history.replaceState(null, '', location.hash.slice(1));
lastPath = currentRoute().path;

const api = { apiCall, state, $, $$, esc, icon, logo, toast, go, route, render, refresh, checkSession, currentRoute, editorialFlow, pagination, detailPath, redraw: null };
window.MM = api;
window.addEventListener('DOMContentLoaded', () => { cookieNotice(); boot(); });
})();
