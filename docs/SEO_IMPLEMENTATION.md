# SEO Implementation

## Architecture

Media Madrasah tetap menggunakan vanilla JavaScript, Neon Postgres, Vercel Blob, dan Vercel serverless function. SEO tidak dimigrasikan ke React atau Firebase.

## Public rendering

`vercel.json` mengarahkan route `/`, `/about`, `/karya`, `/karya/:slug`, `/majalah`, dan `/majalah/:slug` ke `api/handler.js`. Handler menghasilkan HTML awal yang berisi metadata, canonical, main content/link, robots, dan JSON-LD. Browser kemudian menjalankan SPA existing untuk navigasi interaktif.

## Metadata

Metadata terpusat di handler server untuk direct render. `app.js` menyinkronkan title, description, canonical, robots, Open Graph, Twitter Card, dan JSON-LD saat navigasi SPA.

## Domain

Set `PUBLIC_SITE_URL` ke origin production, termasuk `https://` dan tanpa trailing slash. Bila belum dikonfigurasi, handler memakai origin permintaan. Jangan memakai URL preview sebagai canonical production.

## Sitemap

`/sitemap.xml` ditulis oleh handler dari Neon. Hanya publikasi berstatus `published` yang dimasukkan. URL draft, admin, privat, dan API tidak dimasukkan. Output memakai cache pendek dan format XML sitemap standar.

## Robots

`/robots.txt` membuka crawling produksi sambil memblokir `/admin/` dan `/api/`. Preview/local environment menghasilkan `Disallow: /` dan `X-Robots-Tag: noindex, nofollow, noarchive`.

## Structured data

Homepage menghasilkan Organization dan WebSite schema. Halaman detail menghasilkan Article schema dan BreadcrumbList. JSON-LD hanya memakai field nyata dari database.

## Admin

Admin dan seluruh `/admin/*` mendapat noindex melalui Vercel headers dan sinkronisasi SPA. Autentikasi tetap ditegakkan oleh API; robots bukan mekanisme keamanan.

## Environment

Lihat `.env.example`. Secret tidak pernah ditulis ke frontend atau HTML. `GOOGLE_SITE_VERIFICATION` hanya menambahkan meta tag saat bernilai.

## Files

- `api/handler.js`: metadata shell, robots, sitemap, SEO server routes
- `app.js`: metadata SPA dan navigasi
- `vercel.json`: public route rewrites dan admin noindex headers
- `docs/SEO_AUDIT.md`: audit awal
