# SEO Repository Audit

## 1. Struktur proyek saat ini

- Frontend: JavaScript vanilla tanpa React, Tailwind CSS tersusun di `style.css`, dan aset statis di root.
- Routing publik: History API SPA untuk `/`, `/about`, `/karya`, `/karya/:slug`, `/majalah`, dan `/majalah/:slug`.
- Routing admin: `/admin/*` dirender oleh `admin.js` dan diproteksi server melalui sesi cookie HttpOnly.
- Backend: satu fungsi Vercel (`api/handler.js`) dengan Neon Postgres dan Vercel Blob.
- Database publikasi: tabel `publications`; penggunaan aktual ditemukan untuk judul, slug, deskripsi, jenis publikasi, semester, tema, status, tanggal publikasi, urutan tampilan, dan lokasi sampul/PDF.
- Konfigurasi deployment: `vercel.json` menggunakan rewrite SPA dan satu fungsi API.
- Tidak ditemukan Firebase, Next.js, Vite, struktur `src`, atau struktur React dalam repository.

## 2. Rendering

Project menggunakan Client-Side Rendering sebagai perilaku utama. Sebelum implementasi ini, crawler menerima `index.html` dengan elemen `#app` kosong untuk route publik dan konten publik dimuat melalui `/api/publications` setelah JavaScript berjalan.

Implementasi kompatibel yang dipilih adalah SEO shell server-side ringan untuk rute publik: handler Vercel menghasilkan HTML awal dengan metadata, konten utama, link artikel, canonical, dan JSON-LD, kemudian SPA existing melakukan enhancement dan navigasi.

## 3. Metadata awal

Sebelum implementasi, `index.html` hanya memiliki metadata umum situs. Tidak ada canonical dinamis, metadata artikel, Open Graph per artikel, Twitter Card dinamis, robots per route, atau JSON-LD.

## 4. Routing dan crawlability

Direct URL dilayani melalui rewrite ke `index.html` atau SEO shell. Route publik belum memiliki sitemap atau robots terpusat. Route admin tidak boleh dimasukkan ke hasil pencarian dan sekarang dilindungi `noindex` serta autentikasi server.

## 5. Sitemap dan robots

Sebelum implementasi tidak ditemukan `robots.txt` maupun `sitemap.xml`. Implementasi sekarang menambahkan endpoint dinamis yang hanya memuat artikel berstatus `published` untuk lingkungan production.

## 6. Canonical

Canonical sebelumnya tidak tersedia. Implementasi menggunakan `PUBLIC_SITE_URL` sebagai origin production bila dikonfigurasi; pada preview/local handler menggunakan origin permintaan. SPA juga memperbarui canonical saat navigasi.

## 7. Kondisi Firebase

Tidak ada Firebase atau Firestore dalam repository. Backend aktual sudah menggunakan Neon dan Vercel secara benar untuk data dan Vercel Blob untuk berkas. Tidak ada migrasi Firebase yang diperlukan.

## 8. Risiko keamanan

- Draft dan publikasi privat harus tetap dilindungi dari endpoint publik.
- Database URL, SESSION_SECRET, BLOB_READ_WRITE_TOKEN, dan SETUP_TOKEN hanya boleh berada di server.
- Route admin membutuhkan sesi dan authorization, bukan robots.txt.
- Preview Vercel tidak boleh terindeks dan harus disajikan sebagai noindex.
- Sesi admin memakai cookie HttpOnly, Secure, dan SameSite=Strict; pertahankan perilaku ini.

## 9. Permasalahan SEO yang ditemukan

- Konten artikel tidak ada pada HTML awal.
- Tidak ada canonical dan sitemap.
- Tidak ada robots.txt eksplisit.
- Tidak ada structured data.
- Metadata artikel tidak dinamis.
- Tidak ada verifikasi Search Console.
- Tidak ada dashboard kelengkapan SEO.
- Metadata admin/public masih perlu sinkronisasi saat navigasi SPA.

## 10. Risiko yang tetap membutuhkan aksi pemilik

- Domain production final belum diketahui dari repository.
- Kode verifikasi Google Search Console belum tersedia.
- Indexing eksternal dan ranking tidak dapat diverifikasi tanpa akses Search Console pemilik.
- Ukuran dan dimensi gambar pada cover Blob belum selalu tersedia, sehingga fallback SEO tidak mengarang nilai gambar yang tidak diketahui.
