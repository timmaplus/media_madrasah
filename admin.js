/* Media Madrasah — panel admin. Semua hak akses ditegakkan oleh server (/api): sesi cookie HttpOnly, peran, dan pemeriksaan berkas. */
'use strict';
(() => {
const { apiCall, state, $, $$, esc, icon, logo, toast, go, route, render, refresh, checkSession, currentRoute, editorialFlow, pagination, detailPath } = window.MM;

const PDF_MAX = 500 * 1024 * 1024;
const COVER_MAX = 5 * 1024 * 1024;
const INPUT = 'w-full px-3 py-2 text-xs bg-[#F6F6F8] dark:bg-[#141416] border border-[#E5E5EB] dark:border-[#242429] rounded-xs text-black dark:text-white focus:outline-none focus:border-[#DF2531]';
const LABEL = 'block space-y-1.5 text-xs font-semibold text-black dark:text-white';
const PANEL = 'bg-white dark:bg-[#0C0C0D] border border-[#E5E5EB] dark:border-[#242429] rounded-sm';
const PRIMARY = 'inline-flex min-h-11 items-center justify-center gap-2 rounded-xs bg-[#DF2531] px-4 py-2 text-xs font-semibold text-white hover:bg-[#C01A25] disabled:cursor-not-allowed disabled:opacity-50';
const SECONDARY = 'inline-flex min-h-11 items-center justify-center gap-1.5 rounded-xs border border-[#E5E5EB] px-4 py-2 text-xs font-semibold hover:border-[#DF2531] hover:text-[#DF2531] disabled:opacity-50 dark:border-[#242429]';

const option = (value, label, current) => `<option value="${value}" ${value === current ? 'selected' : ''}>${label}</option>`;
const stageOf = (p) => p.editorial_stage ?? (p.status === 'published' ? 'published' : 'review');
const typeLabel = (p) => (p.publication_type === 'magazine_issue' ? 'Majalah Cetak' : 'Karya Digital');
const badge = (published) => (published
  ? 'bg-red-50 text-[#DF2531] dark:bg-[#1E080A] dark:text-[#DF2531] border border-red-200 dark:border-[#641116]'
  : 'bg-amber-50 text-amber-800 dark:bg-amber-950/60 dark:text-amber-400 border border-amber-200 dark:border-amber-900');
const showError = (id, message) => { const el = $(id); if (el) { el.textContent = message || ''; el.hidden = !message; } };
const errorLine = (id) => `<p id="${id}" role="alert" hidden class="text-xs text-[#DF2531]"></p>`;
const toSlug = (title) => (title.normalize('NFKD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 180).replace(/-+$/g, '') || 'publikasi');

/* ---------- Berkas ---------- */
async function hasSignature(file, bytes) {
  const head = new Uint8Array(await file.slice(0, bytes.length).arrayBuffer());
  return bytes.every((b, i) => head[i] === b);
}
async function checkPdf(file) {
  if (!/\.pdf$/i.test(file.name) || (file.type && file.type !== 'application/pdf')) throw new Error('Pilih berkas PDF dengan tipe application/pdf.');
  if (!file.size || file.size > PDF_MAX) throw new Error('Ukuran berkas melebihi batas yang diizinkan.');
  if (file.name.length > 200) throw new Error('Nama berkas maksimal 200 karakter.');
  if (!(await hasSignature(file, [0x25, 0x50, 0x44, 0x46, 0x2d]))) throw new Error('Isi berkas tidak memiliki tanda tangan PDF yang valid.');
}
async function checkCover(file) {
  if (!/\.jpe?g$/i.test(file.name) || (file.type && file.type !== 'image/jpeg')) throw new Error('Pilih gambar sampul berformat JPG atau JPEG.');
  if (!file.size || file.size > COVER_MAX) throw new Error('Ukuran gambar sampul harus lebih dari 0 dan maksimal 5 MiB.');
  if (!(await hasSignature(file, [0xff, 0xd8, 0xff]))) throw new Error('Isi berkas tidak memiliki tanda tangan JPEG yang valid.');
}
/* Unggah langsung dari browser ke Vercel Blob. Token unggahan hanya diberikan server kepada admin yang masuk. */
async function upload(folder, ext, file, contentType, onProgress) {
  if (!window.MMBlob) throw new Error('Pustaka unggah tidak dimuat. Muat ulang halaman.');
  const pathname = `${folder}/${crypto.randomUUID()}.${ext}`;
  try {
    await window.MMBlob.upload(pathname, file, {
      access: 'private', handleUploadUrl: '/api/blob', contentType, multipart: file.size > 8 * 1024 * 1024,
      onUploadProgress: onProgress ? (e) => onProgress(e.percentage) : undefined,
    });
  } catch (e) {
    throw new Error(/not authorized|unauthor|401|sesi/i.test(e.message) ? 'Sesi admin berakhir. Masuk kembali lalu ulangi.' : 'Unggahan ke Vercel Blob gagal. Periksa koneksi dan pengaturan Blob.');
  }
  return pathname;
}
const discard = (...paths) => apiCall('/admin/discard', { method: 'POST', body: { paths: paths.filter(Boolean) } }).catch(() => {});

function dropZone(button, input, onFile) {
  button.onclick = () => input.click();
  button.ondragover = (e) => e.preventDefault();
  button.ondrop = (e) => { e.preventDefault(); if (!button.disabled && e.dataTransfer.files[0]) onFile(e.dataTransfer.files[0]); };
  input.onchange = () => { const f = input.files[0]; input.value = ''; if (f) onFile(f); };
}

/* ---------- Aksi publikasi ---------- */
async function updatePublication(id, values) {
  await apiCall(`/admin/publications/${encodeURIComponent(id)}`, { method: 'PATCH', body: values });
  await refresh();
}
async function deletePublication(p) {
  const r = await apiCall(`/admin/publications/${encodeURIComponent(p.id)}`, { method: 'DELETE' });
  if (!r.files_cleaned) toast('Publikasi terhapus, tetapi berkasnya belum berhasil dibersihkan di Vercel Blob.', 'warning');
  await refresh();
}

function confirmDialog(title, html, confirmLabel, onConfirm) {
  const dialog = document.createElement('dialog');
  dialog.className = 'm-auto w-full max-w-md rounded-sm border border-red-200 bg-white p-6 text-black shadow-xl backdrop:bg-black/60 dark:border-[#641116] dark:bg-[#0C0C0D] dark:text-white';
  dialog.innerHTML = `<div class="space-y-4"><h3 class="flex items-center gap-2 font-display text-lg font-bold">${icon('triangle-alert', 'w-5 h-5 text-[#DF2531]')}${title}</h3>
    <p class="text-xs leading-relaxed text-[#555555] dark:text-[#A0A0A5]">${html}</p>
    <div class="flex justify-end gap-3"><button type="button" data-no class="${SECONDARY}">Batal</button><button type="button" data-yes class="${PRIMARY}">${confirmLabel}</button></div></div>`;
  document.body.appendChild(dialog);
  dialog.onclose = () => dialog.remove();
  $('[data-no]', dialog).onclick = () => dialog.close();
  $('[data-yes]', dialog).onclick = async (e) => { e.target.disabled = true; await onConfirm(); dialog.close(); };
  dialog.showModal();
}

async function logout() {
  await apiCall('/logout', { method: 'POST', body: {} });
  state.admin = null;
  await refresh();
}

/* ---------- Kerangka panel admin ---------- */
function guard(ctx, superOnly = false) {
  if (state.loading) {
    ctx.app.innerHTML = `<div role="status" class="min-h-screen flex items-center justify-center gap-3 bg-[#F6F6F8] dark:bg-black text-sm text-[#77777D]">${icon('loader-circle', 'h-5 w-5 animate-spin text-[#DF2531]')}Memeriksa sesi admin…</div>`;
    return false;
  }
  if (!state.admin) { go('/admin', true); return false; }
  if (superOnly && state.admin.role !== 'super_admin') { go('/admin/dashboard', true); return false; }
  return true;
}

function layout(ctx, title, html) {
  const sup = state.admin.role === 'super_admin';
  const nav = [['Ringkasan Dashboard', '/admin/dashboard', 'layout-dashboard'], ['Kelola Publikasi', '/admin/publications', 'file-text'],
    ['Tambah Publikasi', '/admin/publications/new', 'cloud-upload'], ['SEO Website', '/admin/seo', 'search'], ['Ganti Password', '/admin/password', 'key-round']];
  if (sup) nav.push(['Kelola Akun Admin', '/admin/accounts', 'shield-check']);
  const count = (s) => state.pubs.filter((p) => p.status === s).length;
  const metric = (label, value, cls) => `<div class="flex justify-between text-stone-400"><span>${label}</span><span class="font-bold tabular-nums ${cls}">${value}</span></div>`;
  ctx.app.innerHTML = `<div class="min-h-screen bg-[#F6F6F8] dark:bg-[#000000] text-black dark:text-white flex flex-col md:flex-row">
    <aside class="w-full md:w-64 bg-black text-white flex flex-col justify-between shrink-0 border-r border-[#242429]"><div>
      <div class="p-6 border-b border-[#242429]"><div class="flex items-center gap-3">${logo('h-7 w-8 shrink-0 rounded-xs object-contain')}<div><h2 class="font-display font-bold text-sm text-white tracking-wide">Media Madrasah</h2><span class="text-[10px] tracking-wider uppercase text-[#DF2531] font-mono font-semibold">Panel Kurasi Redaksi</span></div></div></div>
      <nav class="p-4 space-y-1 text-xs">${nav.map(([label, href, ic]) => `<a href="${href}" class="flex items-center gap-3 px-3.5 py-2.5 rounded-xs transition-colors ${ctx.path === href ? 'bg-[#DF2531] text-white font-semibold shadow-xs' : 'text-stone-300 hover:bg-[#161618] hover:text-white'}">${icon(ic)}<span>${label}</span></a>`).join('')}</nav>
      <div class="mx-4 my-2 p-3 bg-[#0D0D0E] rounded-xs border border-[#242429] text-[11px] space-y-1.5 text-stone-300">${metric('Total Naskah:', state.pubs.length, 'text-white')}${metric('Terbit (Published):', count('published'), 'text-[#DF2531]')}${metric('Draf (Draft):', count('draft'), 'text-amber-400')}</div>
    </div>
    <div class="p-4 border-t border-[#242429] space-y-3">
      <div class="flex items-center justify-between text-xs text-stone-300"><div class="flex items-center gap-2"><div class="w-2 h-2 rounded-full bg-[#DF2531]"></div><span class="font-medium truncate max-w-[120px]">${esc(state.admin.username)}</span></div><span class="text-[10px] text-stone-400 uppercase font-mono">Aman</span></div>
      <div class="flex items-center gap-2 pt-1"><a href="/" class="flex-1 inline-flex items-center justify-center gap-1.5 px-2.5 py-1.5 text-[11px] bg-[#161618] hover:bg-[#202024] rounded-xs transition-colors text-white">${icon('arrow-left', 'w-3 h-3 text-[#DF2531]')}<span>Kembali ke Beranda</span></a>
      <button type="button" id="logout" class="inline-flex items-center justify-center p-1.5 bg-[#29080A] hover:bg-[#DF2531] border border-[#641116] rounded-xs text-stone-200 transition-colors cursor-pointer" title="Keluar dari Panel Admin" aria-label="Keluar">${icon('log-out', 'w-3.5 h-3.5')}</button></div>
    </div></aside>
    <div class="flex-1 flex flex-col min-w-0">
      <header class="bg-white dark:bg-[#0C0C0D] border-b border-[#E5E5EB] dark:border-[#242429] px-6 py-4 flex items-center justify-between gap-3">
        <h1 class="font-display text-lg font-bold text-black dark:text-white">${esc(title)}</h1>
        <span class="text-xs px-2 py-1 bg-[#F6F6F8] dark:bg-[#161618] text-[#555555] dark:text-[#A0A0A5] rounded-xs border border-[#E5E5EB] dark:border-[#242429] font-mono whitespace-nowrap">Role: ${sup ? 'Super Admin' : 'Admin'}</span></header>
      ${state.pubsError ? `<p role="alert" class="px-6 pt-4 text-xs text-red-700 dark:text-red-300">${esc(state.pubsError)}</p>` : ''}
      <main class="p-6 lg:p-8 flex-1 overflow-auto">${html}</main>
    </div></div>`;
  $('#logout').onclick = async () => {
    try { await logout(); go('/admin'); } catch (e) { toast(e.message, 'error'); }
  };
}

/* ---------- Login ---------- */
route(/^\/admin$/, (ctx) => {
  if (state.loading) { guard(ctx); return; }
  if (state.admin) { go('/admin/dashboard', true); return; }
  const field = (id, label, type, ic, autocomplete, placeholder) => `<div class="space-y-1.5"><label for="${id}" class="block text-xs font-semibold">${label}</label><div class="relative">${icon(ic, 'absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#77777D]')}
    <input id="${id}" type="${type}" autocomplete="${autocomplete}" spellcheck="false" required placeholder="${placeholder}" class="w-full rounded-xs border border-[#E5E5EB] bg-[#F6F6F8] py-2 pl-9 pr-10 text-xs text-black focus:border-[#DF2531] focus:outline-none dark:border-[#242429] dark:bg-[#161618] dark:text-white">
    ${id === 'password' ? `<button type="button" id="peek" aria-label="Tampilkan kata sandi" class="absolute right-3 top-1/2 -translate-y-1/2 text-[#77777D] hover:text-black dark:hover:text-white">${icon('eye')}</button>` : ''}</div></div>`;
  ctx.app.innerHTML = `<main class="min-h-screen flex flex-col justify-center bg-[#F6F6F8] px-4 py-12 text-black dark:bg-black dark:text-white sm:px-6 lg:px-8"><div class="w-full sm:mx-auto sm:max-w-md">
    <header class="space-y-3 text-center">${logo('mx-auto h-10 w-12 object-contain')}<h1 class="font-display text-2xl font-bold tracking-tight">Media Madrasah — Admin CMS</h1><p class="text-xs text-[#77777D]">Masuk ke area pengelolaan publikasi dan berkas redaksi.</p></header>
    <section class="mt-8"><a href="/" class="mb-4 inline-flex min-h-11 items-center gap-2 text-xs font-semibold text-[#555555] hover:text-[#DF2531] dark:text-[#A0A0A5]">${icon('arrow-left')}Kembali ke halaman utama</a>
    <div class="mt-4 rounded-sm border border-[#E5E5EB] bg-white px-6 py-8 shadow-sm sm:px-10 dark:border-[#242429] dark:bg-[#0C0C0D]">
      <p id="login-error" role="alert" hidden class="mb-6 rounded-xs border border-red-200 bg-red-50 p-3 text-xs text-red-800 dark:border-[#641116] dark:bg-[#1E080A] dark:text-red-300"></p>
      ${state.authError || state.pubsError ? `<div role="alert" class="mb-6 rounded-xs border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900 dark:border-[#644B16] dark:bg-[#1E1708] dark:text-amber-200">${esc(state.authError || state.pubsError)}</div>` : ''}
      <form id="login" class="space-y-5">
        ${field('username', 'Nama Pengguna (Username)', 'text', 'user', 'username', 'Masukkan nama pengguna')}
        ${field('password', 'Kata Sandi (Password)', 'password', 'lock', 'current-password', 'Masukkan kata sandi')}
        <button type="submit" class="${PRIMARY} w-full">Masuk ke Panel Admin</button>
      </form>
      ${state.needsSetup ? `<p class="mt-4 text-center text-xs"><a href="/admin/setup" class="font-semibold text-[#DF2531] hover:underline">Belum ada super admin? Buat akun pertama</a></p>` : ''}
      <div class="mt-6 border-t border-[#E5E5EB] pt-4 text-center dark:border-[#242429]"><p class="text-[11px] text-[#77777D]">Sesi dilindungi cookie HttpOnly. Hak akses mengikuti peran administrator.</p></div>
    </div></section></div></main>`;
  $('#peek').onclick = (e) => {
    const input = $('#password');
    const show = input.type === 'password';
    input.type = show ? 'text' : 'password';
    e.currentTarget.innerHTML = icon(show ? 'eye-off' : 'eye');
    e.currentTarget.setAttribute('aria-label', show ? 'Sembunyikan kata sandi' : 'Tampilkan kata sandi');
  };
  $('#login').onsubmit = async (event) => {
    event.preventDefault();
    const button = $('#login button[type=submit]');
    const username = $('#username').value.trim();
    const password = $('#password').value;
    showError('#login-error', '');
    button.disabled = true;
    button.textContent = 'Memverifikasi...';
    try {
      await apiCall('/login', { method: 'POST', body: { username, password } });
      await checkSession();
      if (!state.admin) throw new Error('Sesi tidak terbentuk. Pastikan browser menerima cookie.');
      await refresh();
      go('/admin/dashboard');
    } catch (e) {
      showError('#login-error', e.message);
      button.disabled = false;
      button.textContent = 'Masuk ke Panel Admin';
    }
  };
});

/* ---------- Pengaturan awal: super admin pertama ---------- */
route(/^\/admin\/setup$/, (ctx) => {
  if (state.loading) { guard(ctx); return; }
  if (state.admin) { go('/admin/dashboard', true); return; }
  if (!state.needsSetup) { go('/admin', true); return; }
  ctx.app.innerHTML = `<main class="min-h-screen flex flex-col justify-center bg-[#F6F6F8] px-4 py-12 text-black dark:bg-black dark:text-white sm:px-6 lg:px-8"><div class="w-full sm:mx-auto sm:max-w-md">
    <header class="space-y-3 text-center">${logo('mx-auto h-10 w-12 object-contain')}<h1 class="font-display text-2xl font-bold tracking-tight">Pengaturan awal</h1><p class="text-xs text-[#77777D]">Buat akun super admin pertama. Halaman ini hanya berlaku selama belum ada super admin.</p></header>
    <div class="mt-8 rounded-sm border border-[#E5E5EB] bg-white px-6 py-8 shadow-sm sm:px-10 dark:border-[#242429] dark:bg-[#0C0C0D]">
      ${errorLine('setup-error')}
      <form id="setup" class="space-y-4">
        <label class="${LABEL}">Kode pengaturan awal (SETUP_TOKEN di Vercel)<input id="setup-token" type="password" autocomplete="off" required class="${INPUT}"></label>
        <label class="${LABEL}">Username super admin<input id="setup-username" required maxlength="64" pattern="[A-Za-z0-9._\\-]{3,64}" autocomplete="username" class="${INPUT}"></label>
        ${passwordInput('setup-password', 'Password (minimal 12 karakter)', 'new-password')}
        ${passwordInput('setup-confirm', 'Konfirmasi password', 'new-password')}
        <button type="submit" class="${PRIMARY} w-full">Buat super admin</button>
      </form>
      <p class="mt-4 text-center text-xs"><a href="/admin" class="text-[#77777D] hover:underline">Kembali ke halaman masuk</a></p>
    </div></div></main>`;
  $('#setup').onsubmit = async (event) => {
    event.preventDefault();
    const button = $('#setup button[type=submit]');
    const problem = newPasswordError($('#setup-password').value, $('#setup-confirm').value);
    showError('#setup-error', problem);
    if (problem) return;
    button.disabled = true;
    try {
      await apiCall('/setup', { method: 'POST', body: { token: $('#setup-token').value, username: $('#setup-username').value.trim(), password: $('#setup-password').value } });
      await checkSession();
      toast('Super admin dibuat. Silakan masuk.');
      go('/admin');
    } catch (e) { showError('#setup-error', e.message); button.disabled = false; }
  };
});

/* ---------- Dashboard ---------- */
route(/^\/admin\/dashboard$/, (ctx) => {
  if (!guard(ctx)) return;
  const pubs = state.pubs;
  const counts = { review: 0, editing: 0, published: 0 };
  pubs.forEach((p) => counts[stageOf(p)]++);
  const recent = [...pubs].sort((a, b) => new Date(b.updated_at || b.created_at) - new Date(a.updated_at || a.created_at)).slice(0, 5);
  const stat = (href, label, ic, value) => `<a href="${href}" class="border border-[#E5E5EB] bg-white p-5 transition-colors hover:border-[#DF2531]/60 dark:border-[#242429] dark:bg-[#0C0C0D]"><div class="flex items-center justify-between text-sm text-[#555555] dark:text-[#A0A0A5]"><span>${label}</span>${icon(ic, 'h-4 w-4 text-[#DF2531]')}</div><div class="mt-2 font-display text-3xl font-bold text-black dark:text-white tabular-nums">${value}</div></a>`;
  layout(ctx, 'Ringkasan Dashboard Redaksi', `<div class="space-y-8 max-w-6xl">
    <div class="${PANEL} p-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4"><div class="space-y-1"><h2 class="font-display text-xl font-bold">Ringkasan alur penerbitan</h2><p class="text-xs text-[#77777D]">Pantau naskah dari kurasi hingga terbit.</p></div><a href="/admin/publications/new" class="${PRIMARY}">${icon('plus', 'w-3.5 h-3.5')}<span>Tambah Publikasi</span></a></div>
    <div class="grid gap-3 sm:grid-cols-3">
      ${stat('/admin/publications', 'Total publikasi', 'file-text', pubs.length)}
      ${stat('/admin/publications?type=work', 'Karya digital', 'book-open', pubs.filter((p) => p.publication_type === 'work').length)}
      ${stat('/admin/publications?type=magazine_issue', 'Edisi majalah', 'newspaper', pubs.filter((p) => p.publication_type === 'magazine_issue').length)}
    </div>
    ${editorialFlow(counts)}
    <div class="${PANEL} overflow-hidden">
      <div class="p-5 border-b border-[#E5E5EB] dark:border-[#242429] flex items-center justify-between gap-3"><div><h3 class="font-display text-base font-bold">Daftar Publikasi Terbaru</h3><p class="text-xs text-[#77777D]">Naskah majalah dan karya digital yang paling akhir diperbarui.</p></div><a href="/admin/publications" class="text-xs font-semibold text-[#DF2531] hover:underline">Lihat Semua Publikasi</a></div>
      <div class="overflow-x-auto"><table class="w-full text-left text-xs">
        <thead class="bg-[#F6F6F8] dark:bg-[#050506] text-[#77777D] border-b border-[#E5E5EB] dark:border-[#242429] font-semibold"><tr><th class="p-3.5 pl-5">Judul &amp; Berkas</th><th class="p-3.5">Jenis</th><th class="p-3.5">Semester / Tema</th><th class="p-3.5">Status</th><th class="p-3.5 pr-5 text-right">Aksi</th></tr></thead>
        <tbody class="divide-y divide-[#E5E5EB] dark:divide-[#242429]">${recent.length ? recent.map((p) => `<tr class="hover:bg-[#F6F6F8] dark:hover:bg-[#141416]">
          <td class="p-3.5 pl-5"><div class="font-semibold truncate max-w-xs">${esc(p.title)}</div><div class="text-[11px] text-[#77777D] font-mono">${esc(p.original_filename || 'Berkas PDF')}</div></td>
          <td class="p-3.5 text-[#555555] dark:text-[#A0A0A5]">${typeLabel(p)}</td>
          <td class="p-3.5"><div class="text-[#555555] dark:text-[#A0A0A5]">${esc(p.semester || '-')}</div>${p.theme ? `<div class="text-[11px] text-[#77777D] italic truncate max-w-xs">${esc(p.theme)}</div>` : ''}</td>
          <td class="p-3.5"><span class="inline-flex items-center px-2 py-0.5 rounded-xs text-[10px] font-semibold ${badge(p.status === 'published')}">${p.status === 'published' ? 'Published' : 'Draft'}</span></td>
          <td class="p-3.5 pr-5 text-right"><a href="/admin/publications/${p.id}/edit" class="font-semibold text-[#DF2531] hover:underline">Kelola</a></td></tr>`).join('')
          : `<tr><td colspan="5" class="p-10 text-center"><div class="space-y-3">${icon('file-text', 'w-8 h-8 text-[#77777D] mx-auto')}<div class="text-xs font-semibold">Belum ada publikasi yang diunggah</div><p class="text-[11px] text-[#77777D]">Mulai dengan menambahkan karya digital atau edisi majalah.</p><a href="/admin/publications/new" class="${PRIMARY}">${icon('plus', 'w-3.5 h-3.5')}Tambah Publikasi Pertama</a></div></td></tr>`}
        </tbody></table></div>
    </div></div>`);
});

/* ---------- Kelola publikasi ---------- */
const list = { q: '', status: 'all', page: 1 };
route(/^\/admin\/publications$/, (ctx) => {
  if (!guard(ctx)) return;
  const type = ['work', 'magazine_issue'].includes(ctx.query.get('type')) ? ctx.query.get('type') : 'all';
  const stage = ['review', 'editing', 'published'].includes(ctx.query.get('stage')) ? ctx.query.get('stage') : 'all';
  const select = (id, label, options) => `<select id="${id}" aria-label="${label}" class="px-2.5 py-2 text-xs bg-white dark:bg-[#0C0C0D] border border-[#E5E5EB] dark:border-[#242429] rounded-xs text-black dark:text-white">${options}</select>`;
  layout(ctx, 'Manajemen Publikasi & Berkas Redaksi', `<div class="space-y-6 max-w-6xl">
    ${errorLine('action-error')}
    <div class="flex flex-col md:flex-row items-stretch md:items-center justify-between gap-4">
      <div class="relative w-full md:w-72">${icon('search', 'w-4 h-4 text-[#77777D] absolute left-3 top-1/2 -translate-y-1/2')}<input id="q" type="search" placeholder="Cari judul, berkas, atau semester..." aria-label="Cari publikasi" value="${esc(list.q)}" class="w-full pl-9 pr-3 py-2 text-xs bg-white dark:bg-[#0C0C0D] border border-[#E5E5EB] dark:border-[#242429] rounded-xs focus:outline-none focus:border-[#DF2531]"></div>
      <div class="flex flex-wrap items-center gap-2.5">
        ${select('type', 'Filter jenis publikasi', option('all', 'Semua Jenis', type) + option('magazine_issue', 'Majalah Cetak', type) + option('work', 'Karya Digital Santri', type))}
        ${select('status', 'Filter status publikasi', option('all', 'Semua Status', list.status) + option('published', 'Diterbitkan', list.status) + option('draft', 'Draf', list.status))}
        ${select('stage', 'Filter tahap editorial', option('all', 'Semua Tahap', stage) + option('review', 'Kurasi', stage) + option('editing', 'Penyuntingan', stage) + option('published', 'Terbit', stage))}
        ${state.pubs.length ? `<button type="button" id="export" class="${SECONDARY}">${icon('download', 'w-3.5 h-3.5 text-[#DF2531]')}<span class="hidden sm:inline">Ekspor JSON</span></button>` : ''}
        <a href="/admin/publications/new" class="${PRIMARY}">${icon('plus', 'w-3.5 h-3.5')}<span>Unggah Naskah</span></a>
      </div>
    </div>
    <div id="table" class="${PANEL} overflow-hidden shadow-xs"></div></div>`);

  const draw = () => {
    const q = list.q.toLowerCase();
    const rows = state.pubs.filter((p) => `${p.title}\n${p.original_filename || ''}\n${p.semester || ''}`.toLowerCase().includes(q)
      && (type === 'all' || p.publication_type === type) && (list.status === 'all' || p.status === list.status) && (stage === 'all' || stageOf(p) === stage));
    const total = Math.ceil(rows.length / 8) || 1;
    list.page = Math.min(Math.max(1, list.page), total);
    const items = rows.slice((list.page - 1) * 8, list.page * 8);
    const action = 'inline-flex min-h-10 min-w-10 items-center justify-center rounded-xs text-stone-600 dark:text-stone-300 hover:text-[#DF2531] disabled:opacity-30';
    $('#table').innerHTML = `<div class="overflow-x-auto"><table class="w-full text-left text-xs">
      <thead class="bg-[#F6F6F8] dark:bg-[#050506] text-[#77777D] border-b border-[#E5E5EB] dark:border-[#242429] font-semibold"><tr><th class="p-3.5 pl-5">Judul Publikasi</th><th class="p-3.5">Jenis</th><th class="p-3.5">Semester &amp; Tema</th><th class="p-3.5">Status Publikasi</th><th class="p-3.5 pr-5 text-right">Aksi</th></tr></thead>
      <tbody class="divide-y divide-[#E5E5EB] dark:divide-[#242429]">${items.length ? items.map((p) => {
        const pub = p.status === 'published';
        const i = state.pubs.indexOf(p);
        return `<tr data-id="${p.id}" class="hover:bg-[#F6F6F8] dark:hover:bg-[#141416]">
          <td class="p-3.5 pl-5"><div class="font-semibold truncate max-w-sm">${esc(p.title)}</div><div class="text-[11px] text-[#77777D] font-mono truncate max-w-xs">${esc(p.original_filename || 'Berkas PDF')}</div></td>
          <td class="p-3.5 text-[#555555] dark:text-[#A0A0A5]">${typeLabel(p)}</td>
          <td class="p-3.5"><div class="text-[#555555] dark:text-[#A0A0A5]">${esc(p.semester || '-')}</div>${p.theme ? `<div class="text-[11px] text-[#77777D] italic truncate max-w-[200px]">${esc(p.theme)}</div>` : ''}</td>
          <td class="p-3.5"><button type="button" data-act="toggle" class="inline-flex items-center px-2.5 py-1 rounded-xs text-[11px] font-semibold cursor-pointer ${badge(pub)}" title="Klik untuk mengubah status draf / terbit">${pub ? 'Published' : 'Draft'}</button></td>
          <td class="p-3.5 pr-5"><div class="flex items-center justify-end gap-1">
            ${pub ? `<a href="${esc(detailPath(p))}" target="_blank" rel="noopener" class="${action}" title="Lihat di Halaman Pembaca">${icon('external-link', 'w-3.5 h-3.5')}</a>` : ''}
            <a href="/admin/publications/${p.id}/edit" class="${action}" title="Edit Metadata">${icon('pen-square', 'w-3.5 h-3.5')}</a>
            <button type="button" data-act="up" class="${action}" title="Pindahkan ke atas" ${i === 0 ? 'disabled' : ''}>${icon('arrow-up', 'w-3.5 h-3.5')}</button>
            <button type="button" data-act="down" class="${action}" title="Pindahkan ke bawah" ${i === state.pubs.length - 1 ? 'disabled' : ''}>${icon('arrow-down', 'w-3.5 h-3.5')}</button>
            <button type="button" data-act="delete" class="${action}" title="Hapus Publikasi">${icon('trash-2', 'w-3.5 h-3.5')}</button>
          </div></td></tr>`;
      }).join('') : `<tr><td colspan="5" class="p-12 text-center text-[#77777D]"><div class="space-y-3">${icon('file-text', 'w-8 h-8 mx-auto')}<div class="text-xs font-semibold text-black dark:text-white">Tidak ada naskah publikasi ditemukan</div><p class="text-[11px]">Belum ada publikasi yang tersimpan di sistem atau hasil pencarian nihil.</p></div></td></tr>`}</tbody></table></div>
      <div class="p-4 border-t border-[#E5E5EB] dark:border-[#242429] flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-[#77777D] font-mono">
        <div>Menampilkan ${rows.length ? (list.page - 1) * 8 + 1 : 0} - ${Math.min(list.page * 8, rows.length)} dari ${rows.length} publikasi</div>${pagination(list.page, total, `Hal ${list.page} dari ${total}`)}</div>`;

    $$('#table [data-page]').forEach((b) => (b.onclick = () => { list.page = +b.dataset.page; draw(); }));
    $$('#table [data-act]').forEach((b) => (b.onclick = async () => {
      const p = state.pubs.find((x) => x.id === b.closest('tr').dataset.id);
      const run = async (task, okMessage) => {
        try { await task(); if (okMessage) toast(okMessage); render(); }
        catch (e) { showError('#action-error', e.message); toast(e.message, 'error'); b.disabled = false; }
      };
      if (b.dataset.act === 'delete') {
        confirmDialog('Konfirmasi Hapus Publikasi', `Apakah Anda yakin ingin menghapus publikasi <strong>${esc(p.title)}</strong>? Metadata, berkas PDF, dan gambar sampul akan dihapus.`,
          'Hapus publikasi', () => run(() => deletePublication(p), 'Publikasi dan berkasnya berhasil dihapus.'));
        return;
      }
      b.disabled = true;
      if (b.dataset.act === 'toggle') await run(() => updatePublication(p.id, { status: p.status === 'published' ? 'draft' : 'published' }));
      else {
        await run(async () => {
          await apiCall(`/admin/publications/${encodeURIComponent(p.id)}/move`, { method: 'POST', body: { direction: b.dataset.act } });
          await refresh();
        });
      }
    }));
  };

  $('#q').oninput = (e) => { list.q = e.target.value; list.page = 1; draw(); };
  $('#status').onchange = (e) => { list.status = e.target.value; list.page = 1; draw(); };
  const setFilter = () => {
    const params = new URLSearchParams();
    for (const id of ['type', 'stage']) if ($('#' + id).value !== 'all') params.set(id, $('#' + id).value);
    list.page = 1;
    go('/admin/publications' + (params.size ? '?' + params : ''), true);
  };
  $('#type').onchange = setFilter;
  $('#stage').onchange = setFilter;
  if ($('#export')) {
    $('#export').onclick = () => {
      const rows = state.pubs.map(({ cover_url, ...p }) => p);
      const a = document.createElement('a');
      a.href = URL.createObjectURL(new Blob([JSON.stringify(rows, null, 2)], { type: 'application/json' }));
      a.download = `media_madrasah_backup_${new Date().toISOString().slice(0, 10)}.json`;
      a.click();
      URL.revokeObjectURL(a.href);
      toast('Cadangan berkas metadata JSON berhasil diunduh.');
    };
  }
  draw();
});

/* ---------- Unggah ---------- */
route(/^\/admin\/publications\/new$/, (ctx) => {
  if (!guard(ctx)) return;
  let pdf = null;
  let cover = null;
  const zone = 'flex min-h-40 w-full flex-col items-center justify-center gap-2 rounded-xs border-2 border-dashed border-[#D0D0D5] bg-[#F6F6F8] p-6 text-center text-xs transition-colors hover:border-[#DF2531] disabled:opacity-60 dark:border-[#28282E] dark:bg-[#141416]';
  const prompt = (title, hint) => `${icon('cloud-upload', 'h-8 w-8 text-[#DF2531]')}<span class="font-semibold">${title}</span><span class="text-[#77777D]">${hint}</span>`;
  layout(ctx, 'Unggah Publikasi', `<div class="max-w-3xl space-y-8">
    <a href="/admin/publications" class="flex items-center gap-1 text-xs text-[#77777D] hover:underline">${icon('arrow-left', 'h-3.5 w-3.5')}Kembali ke Daftar Publikasi</a>
    <div class="${PANEL} space-y-6 p-6 shadow-xs sm:p-8">
      <div class="border-b border-[#E5E5EB] pb-4 dark:border-[#242429]"><h2 class="font-display text-lg font-bold">Unggah PDF untuk publikasi</h2><p class="mt-1 text-xs text-[#77777D]">Berkas diperiksa sebelum publikasi tersedia di katalog.</p></div>
      <form id="upload" class="space-y-6">
        <div class="space-y-2"><span class="block text-xs font-semibold">Berkas PDF <span class="text-[#DF2531]">*</span></span>
          <input id="pdf" type="file" accept=".pdf,application/pdf" hidden><button type="button" id="pdf-zone" class="${zone}">${prompt('Klik atau seret PDF ke sini', 'Pilih berkas publikasi untuk dilanjutkan.')}</button>
          <p class="text-xs text-[#77777D]">Sampul tidak dibuat dari PDF. Pilih gambar JPG/JPEG secara terpisah.</p></div>
        <div class="space-y-2"><span class="block text-xs font-semibold">Gambar sampul manual <span class="text-[#DF2531]">*</span></span>
          <input id="cover" type="file" accept=".jpg,.jpeg,image/jpeg" hidden><button type="button" id="cover-zone" class="${zone}">${prompt('Pilih atau seret gambar sampul ke sini', 'JPG/JPEG, maksimal 5 MiB')}</button></div>
        <div class="grid gap-4 sm:grid-cols-2">
          <label class="${LABEL}">Jenis Publikasi<select id="type" class="${INPUT}"><option value="work">Karya Digital Santri</option><option value="magazine_issue">Edisi Majalah Cetak</option></select></label>
          <label class="${LABEL}">Status Awal<select id="status" class="${INPUT}"><option value="draft">Draf — privat</option><option value="published">Terbit — publik</option></select></label></div>
        <label class="${LABEL}">Judul Publikasi<input id="title" required maxlength="200" class="${INPUT}"></label>
        <label class="${LABEL}">Deskripsi / Sinopsis<textarea id="description" maxlength="5000" rows="4" placeholder="Kosongkan untuk mengisi deskripsi singkat otomatis berdasarkan judul dan jenis publikasi." class="${INPUT}"></textarea></label>
        <div class="grid gap-4 sm:grid-cols-2">
          <label class="${LABEL}">Semester Terbit<select id="semester" class="${INPUT}"><option>Semester Ganjil</option><option>Semester Genap</option></select></label>
          <label class="${LABEL}">Tema Edisi<input id="theme" maxlength="200" class="${INPUT}"></label></div>
        <label class="${LABEL}">Slug URL (otomatis)<input id="slug" readonly value="publikasi" class="${INPUT} font-mono"></label>
        <section class="space-y-3 rounded-xs border border-[#E5E5EB] p-4 dark:border-[#242429]">
          <div class="flex items-center justify-between"><h3 class="font-display text-sm font-bold">Pratinjau SEO</h3><span id="desc-count" class="text-xs text-[#77777D]">0/160 karakter</span></div>
          <div class="rounded border border-[#E5E5EB] bg-white p-3 dark:border-[#242429] dark:bg-[#080809]"><div id="seo-preview-title" class="text-sm font-medium text-[#1A0DAB] dark:text-[#8AB4F8]">Publikasi | Media Madrasah</div><div id="seo-preview-url" class="mt-1 break-all text-xs text-[#006621] dark:text-[#81C995]"></div><div id="seo-preview-desc" class="mt-1 text-xs text-[#555555] dark:text-[#A0A0A5]">Deskripsi otomatis akan digunakan bila bagian deskripsi kosong.</div></div>
        </section>
        ${errorLine('file-error')}
        <div class="bar-track" id="bar-track" hidden><div class="bar-fill" id="bar"></div></div>
        <p id="progress" role="status" aria-live="polite" class="text-xs text-[#DF2531]"></p>
        <div class="flex justify-end gap-3 border-t border-[#E5E5EB] pt-4 dark:border-[#242429]"><a href="/admin/publications" class="${SECONDARY}">Batal</a><button type="submit" id="submit" class="${PRIMARY}">Unggah &amp; Simpan</button></div>
      </form></div></div>`);

  dropZone($('#pdf-zone'), $('#pdf'), async (file) => {
    pdf = null;
    showError('#file-error', '');
    try {
      await checkPdf(file);
      pdf = file;
      $('#pdf-zone').innerHTML = `${icon('file-text', 'h-8 w-8 text-[#DF2531]')}<span class="font-semibold">${esc(file.name)}</span><span class="text-[#77777D]">${(file.size / 1048576).toFixed(1)} MB · PDF valid</span>`;
    } catch (e) {
      $('#pdf-zone').innerHTML = prompt('Klik atau seret PDF ke sini', 'Pilih berkas publikasi untuk dilanjutkan.');
      showError('#file-error', e.message);
    }
  });
  let preview = '';
  dropZone($('#cover-zone'), $('#cover'), async (file) => {
    cover = null;
    showError('#file-error', '');
    if (preview) URL.revokeObjectURL(preview);
    try {
      await checkCover(file);
      cover = file;
      preview = URL.createObjectURL(file);
      $('#cover-zone').innerHTML = `<img src="${preview}" alt="Pratinjau gambar sampul" class="h-40 max-w-full rounded border border-[#E5E5EB] object-contain"><span class="font-semibold">${esc(file.name)}</span>`;
    } catch (e) {
      $('#cover-zone').innerHTML = prompt('Pilih atau seret gambar sampul ke sini', 'JPG/JPEG, maksimal 5 MiB');
      showError('#file-error', e.message);
    }
  });
  const updateSeoPreview = () => {
    const title = $('#title').value.trim() || 'Publikasi';
    const slug = toSlug(title);
    const desc = $('#description').value.trim() || `${$('#type').value === 'magazine_issue' ? 'Arsip edisi majalah' : 'Karya digital santri'} berjudul "${title}".`;
    $('#slug').value = slug;
    $('#seo-preview-title').textContent = `${title} | Media Madrasah`;
    $('#seo-preview-url').textContent = `${location.origin}/${$('#type').value === 'magazine_issue' ? 'majalah' : 'karya'}/${slug}`;
    $('#seo-preview-desc').textContent = desc.slice(0, 160);
    $('#desc-count').textContent = `${desc.length}/160 karakter`;
  };
  $('#title').oninput = updateSeoPreview;
  $('#description').oninput = updateSeoPreview;
  $('#type').onchange = updateSeoPreview;

  $('#upload').onsubmit = async (event) => {
    event.preventDefault();
    showError('#file-error', '');
    const title = $('#title').value.trim();
    if (!pdf || !cover) return showError('#file-error', 'Pilih berkas PDF dan gambar sampul manual sebelum mengunggah.');
    if (!title) return showError('#file-error', 'Judul publikasi wajib diisi.');
    const submit = $('#submit');
    const progress = $('#progress');
    const type = $('#type').value;
    const slug = toSlug(title);
    const conflict = 'Publikasi dengan judul ini sudah ada.';
    submit.disabled = true;
    const setBar = (n) => { $('#bar-track').hidden = n <= 0; $('#bar').style.width = `${n}%`; };
    setBar(2);
    let pdfPath = '';
    let coverPath = '';
    try {
      if (state.pubs.some((p) => p.slug === slug)) throw new Error(conflict);
      progress.textContent = 'Mengunggah PDF ke Vercel Blob… 0%';
      pdfPath = await upload('pdfs', 'pdf', pdf, 'application/pdf', (pct) => { progress.textContent = `Mengunggah PDF ke Vercel Blob… ${Math.round(pct)}%`; setBar(Math.max(2, pct * 0.9)); });
      progress.textContent = 'Mengunggah gambar sampul…';
      setBar(93);
      coverPath = await upload('covers', 'jpg', cover, 'image/jpeg');
      progress.textContent = 'Memeriksa dan menyimpan publikasi…';
      setBar(97);
      await apiCall('/admin/publications', { method: 'POST', body: {
        title, publication_type: type, description: $('#description').value.trim(),
        semester: $('#semester').value || null, theme: $('#theme').value.trim() || null,
        status: $('#status').value, original_filename: pdf.name, pdf_path: pdfPath, cover_path: coverPath,
      } });
      await refresh();
      setBar(100);
      progress.textContent = 'PDF dan gambar sampul berhasil disimpan.';
      toast('PDF dan sampul berhasil ditambahkan ke website.');
      setTimeout(() => ctx.alive() && go('/admin/publications'), 700);
    } catch (e) {
      await discard(pdfPath, coverPath);
      progress.textContent = '';
      setBar(0);
      submit.disabled = false;
      showError('#file-error', e.message);
      toast(e.message, 'error');
    }
  };
});

/* ---------- Sunting ---------- */
route(/^\/admin\/publications\/([^/]+)\/edit$/, (ctx) => {
  if (!guard(ctx)) return;
  const p = state.pubs.find((x) => x.id === ctx.params[0]);
  if (!p) {
    layout(ctx, 'Publikasi Tidak Ditemukan', `<div class="p-8 text-center space-y-4"><p class="text-xs text-[#77777D]">Publikasi tidak ditemukan.</p><a href="/admin/publications" class="${PRIMARY}">Kembali ke Daftar Publikasi</a></div>`);
    return;
  }
  const preview = (src) => src
    ? `<img src="${esc(src)}" alt="Pratinjau sampul ${esc(p.title)}" class="h-48 w-36 rounded-xs border border-[#E5E5EB] bg-[#F6F6F8] object-contain dark:border-[#242429] dark:bg-[#141416]">`
    : '<div class="flex h-48 w-36 items-center justify-center rounded-xs border border-dashed border-[#D0D0D5] text-xs text-[#77777D]">Belum ada sampul</div>';
  layout(ctx, `Sunting Publikasi: ${p.title}`, `<div class="max-w-3xl space-y-6">
    <div class="flex items-center justify-between text-xs text-[#77777D]"><a href="/admin/publications" class="hover:underline flex items-center gap-1">${icon('arrow-left', 'w-3.5 h-3.5')}<span>Kembali ke Daftar Publikasi</span></a>
      <button type="button" id="delete" class="text-[#DF2531] hover:underline font-semibold flex items-center gap-1">${icon('trash-2', 'w-3.5 h-3.5')}<span>Hapus Publikasi Ini</span></button></div>
    <div class="${PANEL} p-4 flex items-center justify-between gap-3"><div class="flex items-center gap-3"><div class="p-2 bg-[#DF2531] text-white rounded-xs">${icon('file-text', 'w-5 h-5')}</div><div><div class="text-xs font-bold">${esc(p.original_filename || 'Berkas PDF')}</div><div class="text-[11px] text-[#77777D] font-mono">Berkas publikasi</div></div></div><span class="text-[10px] font-mono px-2 py-0.5 rounded-xs bg-red-50 text-[#DF2531] dark:bg-[#1E080A]">PDF tersimpan</span></div>
    <section class="${PANEL} space-y-4 p-5"><div><h2 class="text-sm font-bold">Gambar sampul</h2><p class="mt-1 text-xs text-[#77777D]">Pilih sampul sendiri dalam format JPG/JPEG, maksimal 5 MiB. Gambar tidak dibuat dari PDF.</p></div>
      <div class="flex flex-col items-start gap-4 sm:flex-row sm:items-center"><div id="cover-preview">${preview(p.cover_url)}</div>
        <div class="space-y-3"><input id="cover" type="file" accept=".jpg,.jpeg,image/jpeg" hidden>
          <button type="button" id="cover-pick" class="${SECONDARY}">${icon('cloud-upload', 'h-4 w-4 text-[#DF2531]')}Pilih gambar sampul</button>
          <p id="cover-name" class="text-xs text-[#555555] dark:text-[#A0A0A5]"></p>${errorLine('cover-error')}
          <button type="button" id="cover-save" class="${PRIMARY}" disabled>${icon('cloud-upload')}Simpan gambar sampul</button></div></div></section>
    <div class="${PANEL} p-6 sm:p-8 space-y-6 shadow-xs">${errorLine('action-error')}
      <form id="edit" class="space-y-5">
        <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <label class="${LABEL}">Tahap Editorial<select id="stage" class="${INPUT}">${option('review', 'Kurasi', stageOf(p))}${option('editing', 'Penyuntingan', stageOf(p))}${option('published', 'Terbit', stageOf(p))}</select></label>
          <label class="${LABEL}">Jenis Publikasi<select id="type" class="${INPUT}">${option('work', 'Karya Digital Santri', p.publication_type)}${option('magazine_issue', 'Edisi Majalah Cetak', p.publication_type)}</select></label></div>
        <label class="${LABEL}">Judul Publikasi<input id="title" required maxlength="200" value="${esc(p.title)}" class="${INPUT}"></label>
        <label class="${LABEL}">Slug URL<input readonly value="${esc(p.slug)}" class="${INPUT} font-mono"></label>
        <label class="${LABEL}">Deskripsi / Sinopsis<textarea id="description" required maxlength="5000" rows="3" class="${INPUT}">${esc(p.description)}</textarea></label>
        <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <label class="${LABEL}">Semester Terbit<input id="semester" maxlength="100" value="${esc(p.semester)}" class="${INPUT}"></label>
          <label class="${LABEL}">Tema Edisi<input id="theme" maxlength="200" value="${esc(p.theme)}" class="${INPUT}"></label></div>
        <div class="pt-4 border-t border-[#E5E5EB] dark:border-[#242429] flex justify-end gap-3"><a href="/admin/publications" class="${SECONDARY}">Batal</a><button type="submit" id="save" class="${PRIMARY}">${icon('save', 'w-3.5 h-3.5')}<span>Simpan Perubahan</span></button></div>
      </form></div></div>`);

  let cover = null;
  let url = '';
  dropZone($('#cover-pick'), $('#cover'), async (file) => {
    cover = null;
    $('#cover-save').disabled = true;
    showError('#cover-error', '');
    if (url) URL.revokeObjectURL(url);
    try {
      await checkCover(file);
      cover = file;
      url = URL.createObjectURL(file);
      $('#cover-preview').innerHTML = preview(url);
      $('#cover-name').textContent = `${file.name} · ${(file.size / 1024).toFixed(0)} KiB`;
      $('#cover-save').disabled = false;
    } catch (e) {
      $('#cover-preview').innerHTML = preview(p.cover_url);
      $('#cover-name').textContent = '';
      showError('#cover-error', e.message);
    }
  });
  $('#cover-save').onclick = async () => {
    if (!cover) return;
    const button = $('#cover-save');
    button.disabled = true;
    showError('#cover-error', '');
    let path = '';
    try {
      path = await upload('covers', 'jpg', cover, 'image/jpeg');
      await updatePublication(p.id, { cover_path: path });
      toast('Gambar sampul berhasil disimpan.');
      render();
    } catch (e) {
      await discard(path);
      showError('#cover-error', e.message);
      button.disabled = false;
    }
  };
  $('#edit').onsubmit = async (event) => {
    event.preventDefault();
    const save = $('#save');
    save.disabled = true;
    showError('#action-error', '');
    try {
      const title = $('#title').value.trim();
      const description = $('#description').value.trim();
      if (!title || !description) throw new Error('Judul dan deskripsi wajib diisi.');
      await updatePublication(p.id, {
        title, description, publication_type: $('#type').value, editorial_stage: $('#stage').value,
        semester: $('#semester').value.trim() || null, theme: $('#theme').value.trim() || null,
      });
      toast('Perubahan metadata publikasi berhasil disimpan!');
      go('/admin/publications');
    } catch (e) {
      showError('#action-error', e.message);
      save.disabled = false;
    }
  };
  $('#delete').onclick = () => confirmDialog('Hapus Publikasi Ini?', `Apakah Anda yakin ingin menghapus publikasi <strong>"${esc(p.title)}"</strong>? Berkas PDF dan catatan metadata akan dihapus secara permanen.`, 'Ya, Hapus Sekarang', async () => {
    try { await deletePublication(p); go('/admin/publications'); }
    catch (e) { showError('#action-error', e.message); }
  });
});

/* ---------- Ganti password ---------- */
function newPasswordError(password, confirmation) {
  if (password.length < 12) return 'Password baru harus memiliki minimal 12 karakter.';
  if (new TextEncoder().encode(password).length > 72) return 'Password maksimal 72 karakter.';
  return password === confirmation ? '' : 'Konfirmasi password tidak cocok.';
}
const passwordInput = (id, label, autocomplete) => `<label class="${LABEL}">${label}<input id="${id}" type="password" autocomplete="${autocomplete}" required maxlength="72" class="${INPUT}"></label>`;

route(/^\/admin\/password$/, (ctx) => {
  if (!guard(ctx)) return;
  layout(ctx, 'Ganti Password', `<div class="${PANEL} max-w-2xl p-6 space-y-5"><div><h2 class="font-display text-lg font-bold">Perbarui password akun</h2><p class="text-sm text-[#77777D]">Masukkan password saat ini. Perubahan akan mencabut sesi sebelumnya.</p></div>
    <form id="password-form" class="space-y-5">${passwordInput('current', 'Password saat ini', 'current-password')}${passwordInput('next', 'Password baru (minimal 12 karakter)', 'new-password')}${passwordInput('confirm', 'Konfirmasi password baru', 'new-password')}
    ${errorLine('password-error')}<button type="submit" class="${PRIMARY}">Simpan password</button></form></div>`);
  $('#password-form').onsubmit = async (event) => {
    event.preventDefault();
    const button = $('#password-form button');
    const current = $('#current').value;
    const next = $('#next').value;
    const problem = newPasswordError(next, $('#confirm').value) || (current === next ? 'Password baru harus berbeda.' : '');
    showError('#password-error', problem);
    if (problem) return;
    button.disabled = true;
    try {
      await apiCall('/password', { method: 'POST', body: { current, next } });
      state.admin = null;
      await refresh();
      toast('Password berhasil diperbarui. Silakan masuk kembali.');
      go('/admin');
    } catch (e) {
      showError('#password-error', e.message);
      button.disabled = false;
    }
  };
});

/* ---------- Ringkasan SEO ---------- */
route(/^\/admin\/seo$/, (ctx) => {
  if (!guard(ctx)) return;
  layout(ctx, 'SEO Website', `<div class="mx-auto max-w-6xl space-y-6">
    <header class="space-y-2"><h2 class="font-display text-xl font-bold">Ringkasan SEO publik</h2><p class="text-sm text-[#77777D]">Konfigurasi lokal dan kelengkapan metadata. Status ini bukan bukti bahwa Google telah mengindeks situs.</p></header>
    ${errorLine('seo-error')}<section id="seo-summary" class="${PANEL} p-6"><p role="status" class="text-sm text-[#77777D]">Memuat ringkasan SEO…</p></section>
  </div>`);
  (async () => {
    let data;
    try { data = await apiCall('/admin/seo'); } catch (e) { showError('#seo-error', e.message); return; }
    if (!ctx.alive()) return;
    const metric = (label, value) => `<div class="rounded-xs border border-[#E5E5EB] p-4 dark:border-[#242429]"><div class="text-xs text-[#77777D]">${label}</div><div class="mt-1 text-2xl font-bold">${value}</div></div>`;
    $('#seo-summary').innerHTML = `<div class="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
      ${metric('Publikasi published', data.published_count)}${metric('Tanpa deskripsi', data.missing_seo_description)}${metric('Tanpa cover', data.missing_cover)}${metric('Slug duplikat', data.duplicate_slugs.length)}</div>
      <dl class="mt-6 grid gap-4 border-t border-[#E5E5EB] pt-6 text-sm dark:border-[#242429] md:grid-cols-2">
        <div><dt class="text-[#77777D]">Production site URL</dt><dd class="mt-1 break-all font-medium">${esc(data.production_site_url || 'Belum dikonfigurasi')}</dd></div>
        <div><dt class="text-[#77777D]">Google verification</dt><dd class="mt-1 font-medium">${data.google_verification_configured ? 'Kode terkonfigurasi' : 'Belum dikonfigurasi'}</dd></div>
        <div><dt class="text-[#77777D]">Sitemap</dt><dd class="mt-1 break-all"><a class="text-[#DF2531] hover:underline" href="${esc(data.sitemap_url)}" target="_blank" rel="noopener noreferrer">${esc(data.sitemap_url)}</a></dd></div>
        <div><dt class="text-[#77777D]">Robots</dt><dd class="mt-1 break-all"><a class="text-[#DF2531] hover:underline" href="${esc(data.robots_url)}" target="_blank" rel="noopener noreferrer">${esc(data.robots_url)}</a></dd></div>
      </dl>
      ${data.incomplete_metadata.length ? `<div class="mt-6 border-t border-[#E5E5EB] pt-6 dark:border-[#242429]"><h3 class="font-display font-bold">Publikasi belum lengkap</h3><ul class="mt-3 space-y-2 text-sm">${data.incomplete_metadata.map((p) => `<li><a class="hover:text-[#DF2531]" href="/admin/publications/${encodeURIComponent(p.id)}/edit">${esc(p.title || 'Tanpa judul')} — ${esc(p.slug || 'tanpa slug')}</a></li>`).join('')}</ul></div>` : ''}`;
  })();
});

/* ---------- Akun admin (khusus super admin) ---------- */
let accountPage = 1;
route(/^\/admin\/accounts$/, (ctx) => {
  if (!guard(ctx, true)) return;
  layout(ctx, 'Kelola Akun Admin', `<div class="mx-auto max-w-6xl space-y-6">
    <header class="flex items-start gap-3">${icon('shield-check', 'mt-1 h-5 w-5 shrink-0 text-[#DF2531]')}<div><h2 class="font-display text-xl font-bold">Akun administrator</h2><p class="mt-1 text-sm text-[#77777D]">Buat, nonaktifkan, aktifkan, atau atur ulang password admin biasa. Superadmin tidak dapat dibuat dari halaman ini.</p></div></header>
    ${errorLine('account-error')}
    <section class="${PANEL} p-5"><form id="create" class="grid gap-3 md:grid-cols-[1fr_1fr_1fr_auto] md:items-end">
      <label class="${LABEL}">Username<input id="new-username" required maxlength="64" pattern="[A-Za-z0-9._\\-]{3,64}" title="Huruf, angka, titik, garis bawah, atau tanda hubung" autocomplete="off" class="${INPUT}"></label>
      ${passwordInput('new-password', 'Password (min. 12)', 'new-password')}${passwordInput('new-confirm', 'Konfirmasi password', 'new-password')}
      <button type="submit" class="${PRIMARY}">${icon('user-plus')}Buat akun admin</button></form></section>
    <section id="accounts" class="${PANEL}"></section></div>`);

  const draw = async () => {
    const box = $('#accounts');
    box.innerHTML = '<p role="status" class="p-8 text-center text-sm text-[#77777D]">Memuat akun admin…</p>';
    let accounts;
    try { accounts = (await apiCall('/admin/accounts')).accounts; }
    catch (e) { if (ctx.alive()) box.innerHTML = `<p role="alert" class="p-5 text-sm text-red-700">${esc(e.message)}</p>`; return; }
    if (!ctx.alive()) return;
    const total = Math.max(1, Math.ceil(accounts.length / 50));
    accountPage = Math.min(accountPage, total);
    const date = new Intl.DateTimeFormat('id-ID', { dateStyle: 'medium', timeStyle: 'short' });
    box.innerHTML = `<div class="border-b border-[#E5E5EB] p-5 dark:border-[#242429]"><h3 class="font-display text-base font-bold">Daftar akun admin</h3><p class="mt-1 text-sm text-[#77777D]">${accounts.length} akun</p></div>
      ${accounts.length ? `<div class="overflow-x-auto"><table class="w-full min-w-[760px] text-left text-sm">
        <thead class="border-b border-[#E5E5EB] bg-[#F6F6F8] text-[#555555] dark:border-[#242429] dark:bg-[#050506] dark:text-[#A0A0A5]"><tr><th class="p-4">Username</th><th class="p-4">Peran</th><th class="p-4">Status</th><th class="p-4">Dibuat</th><th class="p-4 text-right">Aksi</th></tr></thead>
        <tbody class="divide-y divide-[#E5E5EB] dark:divide-[#242429]">${accounts.slice((accountPage - 1) * 50, accountPage * 50).map((a) => `<tr data-id="${a.id}">
          <td class="p-4 font-semibold">${esc(a.username)}</td><td class="p-4">Admin</td>
          <td class="p-4"><span class="inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ${a.is_active ? 'bg-green-50 text-green-800 dark:bg-green-950/50 dark:text-green-300' : 'bg-stone-100 text-stone-700 dark:bg-stone-800 dark:text-stone-300'}">${a.is_active ? 'Aktif' : 'Nonaktif'}</span></td>
          <td class="p-4 text-[#77777D]">${date.format(new Date(a.created_at))}</td>
          <td class="p-4"><div class="flex justify-end gap-2"><button type="button" data-act="active" class="${SECONDARY}">${icon(a.is_active ? 'user-round-x' : 'user-round-check')}${a.is_active ? 'Nonaktifkan' : 'Aktifkan'}</button><button type="button" data-act="reset" class="${SECONDARY}">Atur password</button></div></td></tr>`).join('')}</tbody></table></div>
        ${total > 1 ? `<div class="p-4">${pagination(accountPage, total)}</div>` : ''}`
      : '<div class="p-8 text-center"><p class="font-semibold">Belum ada akun admin biasa.</p><p class="mt-1 text-sm text-[#77777D]">Buat akun pertama melalui formulir di atas.</p></div>'}`;
    $$('[data-page]', box).forEach((b) => (b.onclick = () => { accountPage = +b.dataset.page; draw(); }));
    $$('[data-act]', box).forEach((b) => (b.onclick = async () => {
      const row = b.closest('tr');
      const a = accounts.find((x) => x.id === row.dataset.id);
      showError('#account-error', '');
      if (b.dataset.act === 'active') {
        if (!confirm(a.is_active ? `Nonaktifkan akun ${a.username}? Sesi yang sedang berjalan akan dicabut.` : `Aktifkan kembali akun ${a.username}?`)) return;
        b.disabled = true;
        try {
          await apiCall(`/admin/accounts/${encodeURIComponent(a.id)}`, { method: 'PATCH', body: { is_active: !a.is_active } });
          toast(`Akun ${a.username} berhasil ${a.is_active ? 'dinonaktifkan' : 'diaktifkan'}.`);
          draw();
        } catch (e) { showError('#account-error', e.message); b.disabled = false; }
        return;
      }
      if ($('#reset-row')) { const same = $('#reset-row').previousElementSibling === row; $('#reset-row').remove(); if (same) return; }
      row.insertAdjacentHTML('afterend', `<tr id="reset-row"><td colspan="5" class="bg-[#F6F6F8] p-4 dark:bg-[#111113]"><form class="grid gap-3 md:grid-cols-[1fr_1fr_auto] md:items-end">
        ${passwordInput('reset-password', 'Password baru (minimal 12 karakter)', 'new-password')}${passwordInput('reset-confirm', 'Konfirmasi password', 'new-password')}<button type="submit" class="${PRIMARY}">Simpan password</button></form></td></tr>`);
      $('#reset-row form').onsubmit = async (event) => {
        event.preventDefault();
        const password = $('#reset-password').value;
        const problem = newPasswordError(password, $('#reset-confirm').value);
        showError('#account-error', problem);
        if (problem) return;
        try {
          await apiCall(`/admin/accounts/${encodeURIComponent(a.id)}/password`, { method: 'POST', body: { password } });
          toast(`Password akun ${a.username} berhasil diubah. Sesi sebelumnya telah dicabut.`);
          draw();
        } catch (e) { showError('#account-error', e.message); }
      };
    }));
  };
  $('#create').onsubmit = async (event) => {
    event.preventDefault();
    const button = $('#create button');
    const username = $('#new-username').value.trim();
    const password = $('#new-password').value;
    const problem = newPasswordError(password, $('#new-confirm').value);
    showError('#account-error', problem);
    if (problem) return;
    button.disabled = true;
    try {
      await apiCall('/admin/accounts', { method: 'POST', body: { username, password } });
      $('#create').reset();
      accountPage = 1;
      toast('Akun admin berhasil dibuat.');
      draw();
    } catch (e) { showError('#account-error', e.message); }
    button.disabled = false;
  };
  draw();
});
})();
