# Media Madrasah

Platform publikasi majalah dan karya digital santri menggunakan JavaScript vanilla, Neon Postgres, Vercel Blob, dan satu fungsi API Vercel.

## Jalankan dengan Bun

```bash
bun install
bun run dev
```

## Build dan test

```bash
bun run build
bun run test
bun run lint
```

Bun adalah package manager utama proyek. `bun.lockb`/`bun.lock` dipakai sebagai lockfile bila tersedia.

## Environment

Salin `.env.example` ke environment Vercel atau `.env.local` lalu isi secret yang diperlukan. Jangan commit secret database, sesi, Blob, setup, atau credential Google.

Variabel SEO utama:

- `PUBLIC_SITE_URL`: origin production canonical.
- `GOOGLE_SITE_VERIFICATION`: nilai meta verification Google Search Console.
- `VITE_GA_MEASUREMENT_ID`: optional Google Analytics 4 measurement ID.

## SEO

Website menyediakan metadata dinamis, canonical, robots, sitemap, structured data, SEO shell untuk route publik, dan noindex untuk preview/admin.

Dokumentasi: [SEO Audit](docs/SEO_AUDIT.md), [SEO Implementation](docs/SEO_IMPLEMENTATION.md), [Google Search Console Setup](docs/GOOGLE_SEARCH_CONSOLE_SETUP.md), dan [SEO Troubleshooting](docs/SEO_TROUBLESHOOTING.md).
