# Media Madrasah (HTML, CSS, JS + Neon + Vercel Blob)

Situs statis dengan satu fungsi API kecil. Data di **Neon** (Postgres), PDF dan sampul di **Vercel Blob** (private).
Harus di-host di **Vercel** (GitHub Pages tidak bisa, karena butuh API). Kodenya boleh tetap disimpan di GitHub dan disambungkan ke Vercel.

## Isi folder
| Berkas | Fungsi |
|---|---|
| `index.html`, `style.css`, `app.js`, `admin.js`, `logo.svg` | Situs publik dan panel admin |
| `blob-client.js` | Pustaka unggah Vercel Blob (sudah dibundel, tidak perlu build) |
| `api/handler.js` | Satu-satunya fungsi server: login, data, token unggahan, tautan berkas |
| `neon-setup.sql` | Tabel database (dijalankan sekali) |
| `package.json`, `vercel.json` | Dependensi server dan pengaturan Vercel |
| `.gitignore` | Mencegah `.env` dan `node_modules` ikut terunggah |

## Langkah pasang
1. **Neon**: buat project, lalu **SQL Editor** > tempel seluruh `neon-setup.sql` > **Run**.
   Salin *connection string* (Dashboard > **Connect**), bentuknya `postgresql://...neon.tech/...?sslmode=require`.
2. **GitHub**: unggah semua berkas di folder ini ke repo (di root repo, bukan di dalam subfolder).
3. **Vercel**: **Add New > Project** > pilih repo. *Framework Preset*: **Other**. Kosongkan Build Command dan Output Directory.
4. **Vercel > Settings > Environment Variables** (rahasia, hanya ada di server):
   | Nama | Isi |
   |---|---|
   | `DATABASE_URL` | connection string Neon |
   | `SESSION_SECRET` | acak, minimal 32 karakter. Contoh: `openssl rand -base64 48` |
   | `SETUP_TOKEN` | acak, minimal 16 karakter. Dipakai sekali untuk membuat super admin pertama |
5. **Vercel > Storage > Create > Blob**, pilih akses **Private**, lalu hubungkan ke project ini dan **centang pembuatan read-write token**
   (menghasilkan `BLOB_READ_WRITE_TOKEN` otomatis).
6. **Deploy ulang** (Deployments > ... > Redeploy). Variabel baru baru terbaca setelah deploy ulang.
7. Buka `https://domain-anda/#/admin`, klik **Belum ada super admin? Buat akun pertama**, isi `SETUP_TOKEN`, username, dan password
   (minimal 12 karakter). Setelah itu hapus `SETUP_TOKEN` dari Vercel; halaman itu juga otomatis mati begitu super admin ada.
8. Masuk, unggah satu PDF dan satu sampul JPG sebagai uji, terbitkan, lalu buka halaman publiknya.

## Cara kerja singkat
- Browser **tidak pernah** memegang kunci Neon atau Blob. Semua lewat `/api`.
- Login memakai cookie `HttpOnly`, `Secure`, `SameSite=Strict`, berlaku 8 jam. Password disimpan sebagai hash scrypt.
  Ganti password, nonaktifkan akun, atau atur ulang password mencabut sesi lama. Login dibatasi 10 percobaan salah per username / 15 menit dan 30 per IP.
- Unggah PDF/sampul langsung dari browser ke Blob; server hanya memberi token ke admin yang masuk, dengan batas tipe dan ukuran.
  Setelah itu server memeriksa isi berkas (`%PDF-` dan JPEG, ukuran) sebelum publikasi tersimpan.
- Pembaca publik hanya mendapat tautan berkas **berumur 2 jam** untuk publikasi yang berstatus terbit. Draf tidak bisa dibuka tanpa login admin.
- Batas: PDF 500 MB, sampul JPEG 5 MiB (batas paket Vercel Blob Anda tetap berlaku).

## Bila PDF tidak tampil di dalam halaman
Tombol **Buka / Unduh Dokumen** tetap tersedia. Bila bingkai PDF kosong atau ditolak browser, tambahkan variabel `FILE_MODE` = `proxy`
di Vercel lalu deploy ulang: berkas akan dialirkan lewat `/api` (lebih lambat untuk PDF besar, tetapi tanpa tautan bertanda tangan).

## Perlu diketahui
- Data lama (Supabase) **tidak ikut**. Publikasi perlu diunggah ulang. Akun admin lama juga dibuat ulang.
- Alamat halaman memakai `#`, mis. `/#/karya`.
- Bila unggahan terputus di tengah jalan (tab ditutup), berkas yatim bisa tertinggal di Blob. Tidak tampil di situs; hapus lewat dashboard Blob bila perlu.
- Jangan unggah `.env.local` dari proyek lama ke GitHub (berisi kunci rahasia).
- Galat `relation "admins" does not exist` = `neon-setup.sql` belum dijalankan di database yang sama dengan `DATABASE_URL`.
  Galat 500 saat unggah = periksa `BLOB_READ_WRITE_TOKEN` dan bahwa store-nya **Private**.
