# Google Search Console Setup

## 1. Pilih property

Untuk domain produksi custom, Domain Property mencakup semua subdomain dan protokol. Untuk domain Vercel bawaan, URL-prefix Property dapat digunakan untuk origin exact seperti `https://PROJECT-NAME.vercel.app`.

## 2. Verifikasi HTML-tag

1. Tambahkan property di Google Search Console.
2. Pilih metode HTML tag dan salin hanya nilai `content`, bukan tag lengkap.
3. Set environment variable Vercel:

```env
GOOGLE_SITE_VERIFICATION=nilai-kode-verifikasi
PUBLIC_SITE_URL=https://PROJECT-NAME.vercel.app
```

4. Deploy production.
5. Klik Verify di Search Console.

Handler hanya menampilkan meta verification jika environment variable tersedia; repository tidak memerlukan Google credential.

## 3. Verifikasi DNS alternative

Domain owner dapat memilih metode DNS TXT pada domain provider. Jangan menambahkan key Google atau file credential ke repository.

## 4. Kirim sitemap

Setelah property terverifikasi:

1. Buka Sitemaps.
2. Kirim `https://domain-produksi/sitemap.xml`.
3. Tunggu Google memproses dan gunakan laporan Sitemap untuk memeriksa error.

## 5. URL Inspection

Gunakan URL Inspection pada URL homepage dan satu URL artikel published. Periksa availability, rendering, canonical, dan indexing. Gunakan Request Indexing hanya untuk halaman yang benar-benar berubah dan tetap patuhi batas Google.

## 6. Monitoring

Pantau Coverage/Page Indexing, Core Web Vitals, Sitemap, Mobile Usability, dan Search Performance. Tidak ada jaminan bahwa submit otomatis membuat halaman langsung terindeks atau mendapatkan ranking.
