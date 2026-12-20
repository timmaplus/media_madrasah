# SEO Troubleshooting

## Sitemap tidak terbaca

- Periksa `/sitemap.xml` memberi HTTP 200 dan `Content-Type: application/xml`.
- Pastikan `DATABASE_URL` tersedia di production.
- Pastikan hanya publikasi berstatus `published` yang ada.
- Jangan gunakan URL preview sebagai canonical production.

## Robots atau noindex tidak berubah

- Hapus cache deployment/browser.
- Pastikan preview menggunakan `VERCEL_ENV=preview` atau environment deployment yang bukan production.
- Periksa header `X-Robots-Tag` pada `/admin/*` dan halaman preview.
- Robots.txt bukan perlindungan autentikasi.

## Halaman tidak terindeks

- Periksa robots dan canonical melalui URL Inspection.
- Pastikan halaman dipublikasi dan tersedia melalui direct URL.
- Kirim ulang sitemap setelah halaman dipublikasikan.
- Waktu indexing sepenuhnya ditentukan oleh Google dan tidak dapat dijamin.

## Duplicate canonical

- Set `PUBLIC_SITE_URL` ke satu origin production.
- Pastikan canonical tidak menunjuk ke URL preview atau trailing slash yang berbeda.
- Gunakan slug yang konsisten dan hindari URL duplikat.

## Crawled — currently not indexed

- Periksa kualitas dan kelengkapan konten.
- Pastikan artikel mempunyai deskripsi, cover, judul, dan satu H1.
- Periksa apakah halaman mengandung noindex atau canonical yang salah.
- Request indexing setelah masalah diperbaiki.

## Blocked by robots.txt

- Pastikan robots production memakai `Allow: /` dan hanya memblokir `/admin/` serta `/api/`.
- Jangan blokir `/style.css`, `/app.js`, `/blob-client.js`, atau aset yang dibutuhkan rendering.

## Structured data error

- Gunakan Google Rich Results Test pada URL production.
- Pastikan nilai berasal dari database; jangan menggunakan placeholder atau data palsu.
- Periksa JSON-LD duplicate dan hubungkan article/image/author secara konsisten.
