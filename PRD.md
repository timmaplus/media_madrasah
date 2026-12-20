# PRODUCT REQUIREMENTS DOCUMENT (PRD)
# MEDIA MADRASAH — COMPLETE SEO & GOOGLE INDEXING IMPLEMENTATION

**Dokumen:** Technical SEO Implementation PRD  
**Target Developer:** VS Code GitHub Copilot  
**Project:** Media Madrasah  
**Priority:** High  
**Platform:** Web  
**Deployment:** Vercel  
**Package Manager:** Bun  
**Frontend:** React  
**Backend & Database:** Firebase  
**Search Engine Target:** Google Search

---

# 1. PROJECT OVERVIEW

## 1.1 Latar Belakang

Media Madrasah merupakan platform majalah digital yang dikembangkan untuk menjadi wadah kreativitas santri dalam menyebarkan dakwah Islam melalui tulisan.

Website ini memiliki dua bagian utama:

1. Public Website: website yang dapat diakses oleh pengunjung untuk membaca artikel, berita, informasi, dan konten Media Madrasah.
2. Admin Website: dashboard internal untuk mengelola artikel, kategori, konten, dan informasi website.

Website perlu memiliki sistem Search Engine Optimization (SEO) yang lengkap agar konten publik dapat ditemukan melalui mesin pencari, terutama Google.

Implementasi harus mencakup Technical SEO, On-Page SEO, Structured Data, Sitemap, Robots Configuration, Google Search Console readiness, dan optimasi performa.

## 1.2 Tujuan Utama

Membangun sistem SEO yang:

- Memungkinkan Google menemukan halaman publik website.
- Memungkinkan Google melakukan crawling terhadap artikel.
- Mempermudah proses indexing halaman.
- Menghasilkan sitemap secara otomatis.
- Memiliki metadata SEO yang berbeda untuk setiap halaman.
- Mendukung rich results melalui structured data yang valid.
- Mengoptimalkan tampilan hasil pencarian Google.
- Memastikan halaman administrasi tidak terindeks.
- Menyediakan konfigurasi Google Search Console.
- Mendukung pertumbuhan jumlah artikel tanpa pengelolaan SEO manual pada setiap URL.

## 1.3 Prinsip Pengembangan

Pengembangan harus mengikuti prinsip:

- Clean Architecture.
- Clean Code.
- Separation of Concerns.
- Security First.
- SEO First.
- Performance First.
- Responsive Design.
- Maintainability.
- Minimal Dependencies.

Jangan membuat implementasi yang hanya terlihat berfungsi tetapi tidak benar-benar dapat digunakan oleh mesin pencari.

---

# 2. PROJECT CONTEXT & EXISTING ENVIRONMENT

Gunakan informasi berikut sebagai konteks awal.

| Komponen | Teknologi |
|---|---|
| Frontend | React |
| UI Components | Shadcn UI |
| Styling | Tailwind CSS (apabila sudah digunakan) |
| Backend | Firebase |
| Database | Cloud Firestore |
| Authentication | Firebase Authentication |
| Password Hashing | Argon2id pada bagian backend yang relevan |
| Hosting | Vercel |
| Package Manager | Bun |
| Design Philosophy | Clean, Minimalist, Aesthetic |
| SEO Target | Google Search |

### Ketentuan penting

1. Jangan membuat repository baru.
2. Jangan menghapus struktur proyek yang sudah ada.
3. Jangan merusak komponen dan halaman yang sudah berfungsi.
4. Jangan mengganti desain website tanpa alasan teknis yang kuat.
5. Jangan melakukan migrasi framework secara sembarangan.
6. Jangan mengubah database schema tanpa memeriksa struktur yang telah digunakan.
7. Pertahankan seluruh fitur public website dan admin website.
8. Jangan memindahkan API key, service account, atau secret backend ke frontend.

### Domain

Untuk sementara, website menggunakan domain bawaan Vercel:

`https://PROJECT-NAME.vercel.app`

Jangan mengasumsikan domain custom sudah tersedia.

Buat konfigurasi domain terpusat sehingga alamat website dapat diganti dengan mudah ketika domain custom sudah tersedia.

---

# 3. INITIAL REPOSITORY AUDIT

Sebelum menulis atau mengubah kode, Copilot WAJIB melakukan audit terhadap repository.

## 3.1 Analisis struktur proyek

Periksa:

- `package.json`
- `bun.lock` atau `bun.lockb`
- `vite.config.*`
- `next.config.*` apabila tersedia
- `tsconfig.json`
- `firebase.json`
- `firestore.rules`
- Struktur folder `src`
- Struktur folder `public`
- Struktur routing
- Firebase configuration
- Sistem authentication
- Struktur data artikel
- Sistem upload gambar
- Konfigurasi deployment Vercel

## 3.2 Analisis rendering

Identifikasi apakah proyek menggunakan:

- Client-Side Rendering (CSR).
- Server-Side Rendering (SSR).
- Static Site Generation (SSG).
- Prerendering.
- Pendekatan rendering campuran.

Periksa apakah konten artikel sudah tersedia di HTML awal atau hanya ditampilkan setelah JavaScript berjalan.

## 3.3 Laporan audit

Sebelum implementasi, buat laporan:

`docs/SEO_AUDIT.md`

Laporan wajib berisi:

1. Struktur proyek saat ini.
2. Teknologi yang digunakan.
3. Sistem routing.
4. Metode rendering.
5. Kondisi metadata saat ini.
6. Kondisi sitemap.
7. Kondisi robots.txt.
8. Kondisi canonical URL.
9. Kondisi Firebase.
10. Risiko keamanan.
11. Permasalahan SEO yang ditemukan.
12. Rekomendasi implementasi.

Setelah audit, lanjutkan implementasi tanpa menunggu konfirmasi untuk perubahan yang aman dan kompatibel.

Untuk migrasi besar yang berisiko mengubah arsitektur atau merusak fitur, pilih solusi paling minimal yang memenuhi persyaratan SEO dan dokumentasikan batasannya.

---

# 4. SEO ARCHITECTURE

## 4.1 Rendering yang SEO Friendly

Implementasikan rendering yang memungkinkan mesin pencari memperoleh konten utama halaman dengan mudah.

Prioritas:

1. SSR atau SSG jika sudah didukung oleh framework.
2. Prerendering untuk halaman publik apabila menggunakan React SPA.
3. Rendering client-side sebagai enhancement, bukan satu-satunya cara mendapatkan konten artikel.

Halaman artikel harus menyediakan HTML yang berisi konten utama, bukan sekadar elemen root kosong.

Jika proyek menggunakan Vite + React:

- Evaluasi solusi prerendering atau SSR yang kompatibel.
- Gunakan package yang masih dipelihara.
- Jangan memasang banyak library SEO yang memiliki fungsi tumpang tindih.
- Pastikan routing langsung dapat diakses melalui URL artikel.
- Pastikan halaman dapat di-refresh tanpa menghasilkan 404.

Jika menggunakan framework SSR atau SSG, pertahankan solusi bawaan framework tersebut.

## 4.2 Struktur URL

Gunakan URL yang sederhana, konsisten, dan mudah dibaca.

Contoh:

```text
/
├── /tentang
├── /artikel
├── /kategori/pendidikan
├── /kategori/islam
├── /artikel/judul-artikel
├── /kontak
└── /kebijakan-privasi
```

Ketentuan:

- Gunakan slug.
- Hindari URL dengan parameter yang tidak diperlukan.
- Gunakan lowercase.
- Gunakan tanda hubung sebagai pemisah kata.
- Hindari duplikasi URL untuk konten yang sama.
- Tentukan satu canonical URL untuk setiap halaman publik.

---

# 5. AUTOMATIC SEO METADATA SYSTEM

Buat sistem metadata terpusat dan dinamis.

Nama modul yang disarankan:

`SEOHead` atau komponen metadata yang sesuai dengan arsitektur proyek.

## 5.1 Metadata wajib

Setiap halaman publik harus mempunyai:

- HTML title.
- Meta description.
- Canonical URL.
- Meta robots.
- Open Graph title.
- Open Graph description.
- Open Graph image.
- Open Graph URL.
- Open Graph type.
- Twitter Card metadata.
- Language metadata.

Contoh:

```html
<title>
  Pentingnya Literasi Islam bagi Generasi Muda | Media Madrasah
</title>

<meta
  name="description"
  content="Mengenal pentingnya literasi Islam dalam membangun generasi muda yang berilmu dan berakhlak."
/>

<link
  rel="canonical"
  href="https://example.vercel.app/artikel/literasi-islam"
/>

<meta name="robots" content="index, follow" />

<meta property="og:type" content="article" />

<meta property="og:title" content="Pentingnya Literasi Islam" />

<meta
  property="og:description"
  content="Artikel seputar literasi Islam dan generasi muda."
/>

<meta
  property="og:image"
  content="https://example.vercel.app/images/article.jpg"
/>

<meta name="twitter:card" content="summary_large_image" />
```

Contoh tersebut merupakan ilustrasi. Nilai sebenarnya harus dihasilkan secara dinamis dari data halaman.

## 5.2 Dynamic Metadata

Untuk halaman artikel, ambil metadata dari database.

Field artikel yang perlu digunakan apabila sudah tersedia:

```text
title
slug
excerpt
content
coverImage
category
author
publishedAt
updatedAt
status
```

Apabila struktur database berbeda, adaptasikan menggunakan field yang sudah ada.

Jangan membuat duplikasi field tanpa alasan.

### Aturan metadata

- Title harus unik.
- Description harus relevan dengan artikel.
- Canonical harus menggunakan URL resmi.
- Open Graph Image harus mengarah ke gambar yang valid.
- Jangan menampilkan metadata artikel lain.
- Jangan membiarkan metadata tertukar ketika berpindah halaman.
- Jangan menghasilkan title kosong.
- Gunakan fallback metadata yang sesuai untuk halaman yang belum mempunyai metadata khusus.

## 5.3 SEO Metadata pada Admin

Tambahkan field SEO pada form pembuatan dan pengeditan artikel.

Field:

1. SEO Title.
2. SEO Description.
3. SEO Image.
4. Slug.
5. Canonical URL override (opsional, hanya untuk kebutuhan khusus).
6. Indexing setting.

Fitur tambahan:

- Preview Google Search Snippet.
- Preview Open Graph.
- Character counter.
- Indikator metadata kosong.
- Peringatan slug duplikat.
- Preview URL artikel.

SEO Title dan SEO Description dapat menggunakan nilai otomatis dari judul dan ringkasan artikel apabila belum diisi.

Jangan memaksa admin mengisi semua field SEO sebelum dapat menyimpan draft.

---

# 6. AUTOMATIC XML SITEMAP

Buat sistem sitemap yang otomatis.

Endpoint utama:

`/sitemap.xml`

## 6.1 Isi Sitemap

Sitemap harus mencakup:

- Homepage.
- Halaman tentang.
- Halaman artikel.
- Halaman kategori yang memiliki konten publik.
- Halaman publik penting lainnya.

Artikel harus diambil dari Firebase.

Hanya artikel dengan status published yang boleh masuk sitemap.

Jangan masukkan:

- Draft.
- Artikel terhapus.
- Artikel privat.
- Halaman admin.
- Halaman login.
- URL preview.
- URL duplikat.
- URL yang memiliki noindex.

## 6.2 XML Format

Contoh:

```xml
<?xml version="1.0" encoding="UTF-8"?>

<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">

  <url>
    <loc>https://example.vercel.app/</loc>
    <lastmod>2026-12-20T00:00:00Z</lastmod>
  </url>

  <url>
    <loc>https://example.vercel.app/artikel/literasi-islam</loc>
    <lastmod>2026-12-20T00:00:00Z</lastmod>
  </url>

</urlset>
```

Gunakan tanggal aktual dari database, bukan tanggal buatan.

## 6.3 Automatic Update

Sitemap harus diperbarui ketika:

- Artikel dipublikasikan.
- Artikel diperbarui.
- Artikel dihapus.
- Artikel diubah menjadi draft.
- Slug artikel berubah.

Gunakan mekanisme yang sesuai dengan arsitektur proyek:

- Dynamic sitemap endpoint apabila tersedia.
- SSR/serverless function.
- Build-time generation dengan mekanisme deployment otomatis.
- Cache invalidation atau revalidation.

Jika menggunakan Vercel Deployment Hook:

- Simpan URL hook sebagai secret server-side.
- Jangan pernah menampilkannya di frontend.
- Jangan memasukkan secret ke Git.
- Pastikan mekanisme tidak dapat dipicu secara bebas oleh pengunjung.

## 6.4 Sitemap Validation

Sistem harus memastikan:

- XML valid.
- Tidak ada URL duplikat.
- URL menggunakan HTTPS pada production.
- Status artikel benar.
- Canonical URL konsisten.
- Endpoint mengembalikan HTTP 200.
- Content-Type sesuai untuk XML.

Jika jumlah URL berkembang besar, dukung sitemap index dan pembagian sitemap sesuai batas standar sitemap.

---

# 7. ROBOTS.TXT MANAGEMENT

Buat file:

`public/robots.txt`

atau implementasikan endpoint dinamis sesuai framework.

Production:

```txt
User-agent: *
Allow: /

Sitemap: https://example.vercel.app/sitemap.xml
```

## 7.1 Aturan robots.txt

Pastikan:

- Halaman publik dapat di-crawl.
- Sitemap dicantumkan.
- Resource penting untuk rendering tidak diblokir.
- Tidak memblokir seluruh website.
- Tidak menggunakan robots.txt sebagai pengganti autentikasi.

## 7.2 Development dan Preview

Environment berikut harus memiliki kebijakan berbeda:

| Environment | Indexing |
|---|---|
| Local | Noindex |
| Vercel Preview | Noindex |
| Production | Indexable |

Jangan sampai deployment preview muncul di hasil pencarian Google.

Jangan menggunakan domain preview sebagai canonical production.

Untuk private page dan admin page, gunakan meta robots noindex atau X-Robots-Tag yang sesuai, selain perlindungan autentikasi.

---

# 8. GOOGLE SEARCH CONSOLE INTEGRATION

Persiapkan website agar dapat diverifikasi melalui Google Search Console.

URL:

https://search.google.com/search-console

## 8.1 Verification

Sediakan dukungan verifikasi HTML meta tag menggunakan environment variable:

```env
GOOGLE_SITE_VERIFICATION=
```

Nilainya harus dimasukkan oleh pemilik website setelah mendapatkan kode verifikasi dari Google.

Ketentuan:

- Jangan membuat verification code sendiri.
- Jangan menggunakan kode palsu.
- Jangan memasukkan kredensial Google ke repository.
- Meta verification hanya ditampilkan ketika konfigurasi tersedia.

Dokumentasikan metode alternatif menggunakan DNS TXT record untuk Domain Property.

## 8.2 Search Console Documentation

Buat dokumentasi:

`docs/GOOGLE_SEARCH_CONSOLE_SETUP.md`

Isi dokumentasi:

1. Cara membuat property.
2. Perbedaan Domain dan URL Prefix.
3. Cara verifikasi menggunakan HTML meta tag.
4. Cara verifikasi DNS.
5. Cara mengirim sitemap.
6. Cara menggunakan URL Inspection.
7. Cara Request Indexing.
8. Cara memeriksa Page Indexing.
9. Cara mengidentifikasi masalah crawling.
10. Cara memantau performa pencarian.

Jangan mengklaim website sudah terverifikasi hanya karena meta tag sudah dibuat.

Verifikasi tetap membutuhkan tindakan pemilik website.

## 8.3 Indexing Workflow

Sediakan dokumentasi alur:

```text
Publish Article
      |
      v
Generate Public URL
      |
      v
Update Sitemap
      |
      v
Google Discovers URL
      |
      v
Google Crawls Page
      |
      v
Google Renders Content
      |
      v
Google Evaluates Indexing
```

Tidak perlu membuat integrasi Google Indexing API untuk artikel biasa.

Gunakan sitemap dan URL Inspection melalui Search Console.

Jangan menjanjikan indexing instan atau menjamin halaman pasti masuk hasil pencarian.

---

# 9. STRUCTURED DATA — JSON-LD

Implementasikan structured data agar Google dapat memahami identitas website dan jenis kontennya.

Gunakan JSON-LD.

## 9.1 Organization Schema

Pasang pada homepage.

Schema harus menggambarkan identitas Media Madrasah.

Informasi yang digunakan:

- Name: Media Madrasah.
- URL: production URL.
- Description.
- Logo.
- Image.
- Contact information apabila tersedia.

Jangan mengarang alamat atau kontak organisasi.

## 9.2 WebSite Schema

Implementasikan WebSite schema pada homepage.

Informasi:

- Name.
- URL.
- Publisher.
- InLanguage.

Jangan menambahkan SearchAction apabila fitur pencarian website belum benar-benar tersedia dan sesuai persyaratan.

## 9.3 Article Schema

Setiap halaman artikel harus mempunyai Article schema.

Contoh:

```json
{
  "@context": "https://schema.org",
  "@type": "Article",
  "headline": "Pentingnya Literasi Islam bagi Generasi Muda",
  "description": "Artikel mengenai literasi Islam.",
  "image": [
    "https://example.vercel.app/images/article.jpg"
  ],
  "datePublished": "2026-12-20T00:00:00Z",
  "dateModified": "2026-12-20T00:00:00Z",
  "author": {
    "@type": "Organization",
    "name": "Media Madrasah"
  },
  "publisher": {
    "@type": "Organization",
    "name": "Media Madrasah"
  },
  "mainEntityOfPage": {
    "@type": "WebPage",
    "@id": "https://example.vercel.app/artikel/literasi-islam"
  }
}
```

Semua properti harus menggunakan informasi sebenarnya dari database.

Gunakan NewsArticle hanya untuk konten berita yang memang memenuhi karakteristik berita.

## 9.4 BreadcrumbList Schema

Gunakan breadcrumb pada halaman artikel.

Contoh:

```text
Beranda > Artikel > Pendidikan > Judul Artikel
```

Pastikan informasi breadcrumb pada JSON-LD sesuai dengan breadcrumb yang terlihat pada halaman.

## 9.5 Structured Data Validation

Pastikan:

- JSON valid.
- Tidak ada nilai palsu.
- Tidak ada informasi yang bertentangan dengan konten.
- Tidak menghasilkan schema duplikat yang tidak diperlukan.
- Tidak menggunakan properti yang tidak relevan.

---

# 10. ON-PAGE SEO

Setiap halaman publik harus mempunyai struktur HTML semantik.

## 10.1 HTML Semantic Structure

Gunakan:

- header
- nav
- main
- article
- section
- aside jika relevan
- footer

Setiap halaman artikel harus memiliki satu heading utama H1 yang sesuai.

Gunakan H2 dan H3 secara hierarkis.

Jangan menggunakan heading hanya untuk mendapatkan ukuran font tertentu.

## 10.2 Image SEO

Setiap gambar artikel harus memiliki:

- Alt text yang deskriptif.
- URL yang valid.
- Ukuran yang sesuai.
- Width dan height apabila memungkinkan.
- Responsive image.
- Loading strategy yang sesuai.

Gunakan lazy loading untuk gambar yang berada di luar viewport awal.

Jangan menggunakan lazy loading untuk semua gambar, khususnya gambar utama yang berpotensi menjadi Largest Contentful Paint.

Pastikan gambar artikel dapat diakses oleh crawler.

## 10.3 Internal Linking

Implementasikan internal linking.

Contoh:

- Artikel terkait.
- Artikel dalam kategori yang sama.
- Navigasi breadcrumb.
- Navigasi halaman sebelumnya dan selanjutnya.

Gunakan anchor tag yang benar dan URL yang dapat di-crawl.

## 10.4 Content SEO

Berikan fasilitas kepada admin untuk mengelola:

- Judul.
- Ringkasan.
- Isi artikel.
- Kategori.
- Tag.
- Penulis.
- Tanggal publikasi.
- Gambar utama.

Jangan membuat konten otomatis yang berulang atau tidak berkualitas hanya untuk menambah jumlah halaman terindeks.

---

# 11. ADMIN SEO MANAGEMENT

Tambahkan bagian SEO pada dashboard admin tanpa merusak UI yang ada.

## 11.1 SEO Dashboard

Buat halaman:

`/admin/seo`

Tampilkan informasi:

- Production site URL.
- Sitemap endpoint.
- Robots endpoint.
- Google Search Console verification status berdasarkan konfigurasi lokal.
- Jumlah artikel published.
- Artikel yang belum memiliki SEO title.
- Artikel yang belum memiliki SEO description.
- Artikel yang tidak memiliki cover image.
- Artikel yang memiliki slug duplikat.
- Artikel yang tidak memenuhi kelengkapan metadata.

Penting:

Status konfigurasi lokal bukan bukti bahwa Google sudah mengindeks halaman.

Jangan membuat klaim indexing berdasarkan keberadaan artikel dalam database.

## 11.2 Article SEO Score

Sediakan indikator kelengkapan SEO.

Contoh pemeriksaan:

| Pemeriksaan | Kondisi |
|---|---|
| SEO Title | Tersedia |
| SEO Description | Tersedia |
| Slug | Valid |
| Cover Image | Tersedia |
| Alt Text | Tersedia |
| Published Date | Valid |
| Canonical URL | Valid |
| Heading Structure | Valid |

Indikator ini hanya untuk membantu admin memeriksa kelengkapan metadata.

Jangan mengklaim bahwa skor internal merupakan skor peringkat Google.

## 11.3 Publish Validation

Saat artikel dipublikasikan, lakukan validasi:

- Slug harus unik.
- Judul harus tersedia.
- Konten utama harus tersedia.
- Tanggal publikasi harus valid.
- Status harus berubah menjadi published.
- Metadata harus mempunyai fallback.
- Cover image diperiksa apabila diwajibkan oleh aturan website.

Admin tetap dapat menyimpan artikel sebagai draft tanpa harus memenuhi seluruh persyaratan publikasi.

---

# 12. PERFORMANCE OPTIMIZATION

SEO tidak hanya berhubungan dengan metadata.

Website harus dioptimalkan agar nyaman digunakan.

## 12.1 Core Web Vitals

Optimalkan:

- Largest Contentful Paint (LCP).
- Interaction to Next Paint (INP).
- Cumulative Layout Shift (CLS).

Target evaluasi:

- LCP: <= 2.5 detik.
- INP: <= 200 ms.
- CLS: <= 0.1.

Gunakan pengujian pada kondisi yang representatif dan jangan menjamin angka tersebut tanpa pengukuran.

## 12.2 Performance Optimization

Implementasikan:

- Code splitting.
- Lazy loading.
- Image optimization.
- Responsive images.
- Font optimization.
- Bundle optimization.
- Caching.
- Minimal JavaScript.
- Pengurangan render blocking resources.

Jangan mengorbankan desain dan aksesibilitas hanya demi mengejar skor Lighthouse.

## 12.3 Testing Tools

Dokumentasikan penggunaan:

- Google PageSpeed Insights.
- Lighthouse.
- Chrome DevTools.
- Google Search Console.

---

# 13. GOOGLE ANALYTICS 4 (OPTIONAL)

Sediakan integrasi Google Analytics 4 yang dapat diaktifkan melalui konfigurasi.

Environment variable:

```env
VITE_GA_MEASUREMENT_ID=
```

Ketentuan:

- Tracking hanya aktif ketika Measurement ID tersedia.
- Jangan mengirim data sensitif.
- Jangan memasukkan data autentikasi.
- Jangan mengirim konten privat.
- Pastikan analytics tidak menghalangi rendering halaman.
- Hindari pengiriman event duplikat akibat navigasi SPA.

Google Analytics bersifat opsional dan tidak menjadi syarat agar halaman terindeks.

---

# 14. SECURITY REQUIREMENTS

Keamanan tetap menjadi prioritas utama.

SEO tidak boleh menyebabkan data admin atau data privat dapat diakses publik.

## 14.1 Firebase Security

- Pertahankan Firebase Security Rules yang sudah benar.
- Jangan membuka seluruh database untuk publik.
- Pastikan artikel published dapat dibaca sesuai kebutuhan public website.
- Draft dan artikel privat hanya dapat diakses pihak berwenang.
- Gunakan Firebase Admin SDK hanya di lingkungan server.
- Jangan mengirim service account ke browser.

## 14.2 Environment Variables

Buat atau sesuaikan `.env.example`.

Contoh:

```env
PUBLIC_SITE_URL=https://example.vercel.app

GOOGLE_SITE_VERIFICATION=

VITE_GA_MEASUREMENT_ID=

FIREBASE_PROJECT_ID=
FIREBASE_CLIENT_EMAIL=
FIREBASE_PRIVATE_KEY=
```

Ketentuan:

- Contoh tersebut harus disesuaikan dengan implementasi aktual.
- Secret Firebase Admin harus server-only.
- Jangan menggunakan prefix VITE_ untuk secret.
- Jangan commit file `.env`.
- Jangan menampilkan credential melalui API response.
- Jangan menuliskan secret ke HTML hasil rendering.
- Jangan menampilkan konfigurasi deployment hook kepada pengunjung.

Firebase Web SDK configuration yang memang diperlukan oleh browser harus tetap dibedakan dari credential server-side dan dilindungi menggunakan Security Rules.

## 14.3 Admin Indexing Protection

Semua halaman admin harus:

- Memerlukan autentikasi.
- Menggunakan authorization yang sesuai.
- Memiliki kebijakan noindex.
- Tidak muncul dalam XML sitemap.
- Tidak mengekspos data privat dalam metadata.
- Tidak dapat dibuka hanya dengan mengetahui URL.

Robots.txt bukan mekanisme keamanan.

---

# 15. BUN PACKAGE MANAGEMENT

Gunakan Bun sebagai package manager utama.

Jalankan perintah sesuai kebutuhan:

```bash
bun install
```

Untuk menjalankan development:

```bash
bun run dev
```

Untuk production build:

```bash
bun run build
```

Untuk testing:

```bash
bun run test
```

Untuk lint:

```bash
bun run lint
```

Jangan menggunakan:

- npm install
- npm run
- yarn
- pnpm

Jangan membuat lockfile dari beberapa package manager sekaligus.

Pertahankan Bun lockfile sebagai lockfile utama.

## 15.1 Taste Skill

Gunakan skill berikut sebagai panduan desain apabila relevan:

```bash
npx skills add Leonxlnx/taste-skill
```

Perintah ini hanya untuk instalasi skill yang diminta.

Seluruh pengelolaan dependency proyek tetap menggunakan Bun.

Pertahankan karakter desain:

- Anti AI Slop.
- Clean.
- Minimalist.
- Aesthetic.
- Professional.
- Consistent.
- Comfortable to read.

Jangan mengubah keseluruhan identitas desain Media Madrasah hanya karena menambahkan fitur SEO.

---

# 16. RECOMMENDED PROJECT STRUCTURE

Struktur berikut merupakan rekomendasi dan harus disesuaikan dengan struktur repository aktual.

```text
project/
│
├── public/
│   ├── robots.txt
│   ├── favicon.ico
│   └── images/
│
├── src/
│   ├── components/
│   │   └── seo/
│   │       ├── SEOHead
│   │       ├── ArticleSchema
│   │       ├── OrganizationSchema
│   │       └── BreadcrumbSchema
│   │
│   ├── hooks/
│   │   └── useSEO
│   │
│   ├── lib/
│   │   └── seo/
│   │       ├── metadata
│   │       ├── canonical
│   │       ├── structured-data
│   │       └── validation
│   │
│   ├── services/
│   │   └── seo/
│   │       ├── sitemap
│   │       └── indexing
│   │
│   ├── pages/
│   │
│   └── ...
│
├── docs/
│   ├── SEO_AUDIT.md
│   ├── SEO_IMPLEMENTATION.md
│   ├── GOOGLE_SEARCH_CONSOLE_SETUP.md
│   └── SEO_TROUBLESHOOTING.md
│
├── .env.example
├── package.json
├── bun.lock
└── ...
```

Jangan memaksakan struktur tersebut apabila proyek memiliki pola arsitektur yang berbeda.

---

# 17. TESTING & QUALITY ASSURANCE

Copilot wajib menguji seluruh fitur yang dibuat.

## 17.1 SEO Tests

Periksa:

- Setiap halaman publik memiliki title.
- Setiap halaman publik memiliki meta description.
- Canonical URL benar.
- Meta robots benar.
- Open Graph tersedia.
- Structured data valid.
- Tidak ada metadata duplikat yang tidak disengaja.
- Sitemap dapat diakses.
- Robots.txt dapat diakses.
- Sitemap tidak memasukkan draft.
- Artikel published masuk ke sitemap.
- Admin tidak masuk ke sitemap.

## 17.2 Rendering Tests

Pastikan:

- Konten artikel muncul pada HTML yang dihasilkan server atau prerender.
- URL artikel dapat dibuka langsung.
- Refresh halaman tidak menghasilkan 404.
- Navigasi SPA tidak menyebabkan metadata halaman salah.
- Google dapat menemukan link artikel.
- Tidak ada halaman penting yang hanya dapat ditemukan melalui interaksi JavaScript yang tidak dapat di-crawl.

## 17.3 Security Tests

Pastikan:

- Secret tidak muncul pada bundle frontend.
- Admin route terlindungi.
- Draft tidak dapat dibaca secara publik.
- Sitemap tidak membocorkan artikel privat.
- Tidak ada endpoint publik yang bisa mengakses data internal.
- Tidak ada Firebase Security Rules yang menjadi lebih permisif tanpa alasan.

## 17.4 Production Tests

Uji setelah deployment:

```text
https://example.vercel.app/
https://example.vercel.app/robots.txt
https://example.vercel.app/sitemap.xml
https://example.vercel.app/artikel/contoh-artikel
```

Pastikan setiap URL memberikan status dan konten yang benar.

Gunakan Google Rich Results Test untuk menguji structured data yang relevan.

---

# 18. DOCUMENTATION REQUIREMENTS

Copilot wajib menghasilkan dokumentasi berikut:

### A. SEO_AUDIT.md

Berisi kondisi awal dan permasalahan SEO.

### B. SEO_IMPLEMENTATION.md

Berisi:

- Arsitektur SEO.
- Daftar komponen.
- Sistem metadata.
- Sitemap.
- Robots.
- Structured data.
- Perubahan Firebase.
- Konfigurasi Vercel.

### C. GOOGLE_SEARCH_CONSOLE_SETUP.md

Berisi panduan lengkap pendaftaran dan verifikasi website.

### D. SEO_TROUBLESHOOTING.md

Berisi solusi untuk:

- Sitemap tidak terbaca.
- Halaman tidak terindeks.
- URL inspection error.
- Duplicate canonical.
- Crawled - currently not indexed.
- Discovered - currently not indexed.
- Blocked by robots.txt.
- Noindex detected.
- Structured data error.

### E. README Update

Tambahkan informasi fitur SEO, environment variables, dan cara menjalankan proyek menggunakan Bun ke README utama.

---

# 19. DEVELOPMENT PHASES

Kerjakan implementasi dalam beberapa fase.

## Phase 1 — Repository Audit

- Analisis proyek.
- Identifikasi rendering.
- Identifikasi routing.
- Analisis Firebase.
- Identifikasi masalah SEO.

Deliverable: `SEO_AUDIT.md`.

## Phase 2 — SEO Foundation

- Membuat metadata system.
- Membuat canonical URL.
- Membuat robots management.
- Menambahkan Open Graph.
- Menambahkan Twitter Card metadata.

## Phase 3 — Search Engine Crawlability

- Implementasi SSR/SSG atau prerendering sesuai arsitektur.
- Memastikan HTML berisi konten artikel.
- Memastikan seluruh halaman publik dapat diakses.
- Memastikan link dapat di-crawl.

## Phase 4 — Sitemap Automation

- Implementasi sitemap.xml.
- Integrasi data Firebase.
- Filter artikel published.
- Update sitemap otomatis ketika konten berubah.
- Validasi XML.

## Phase 5 — Structured Data

- Organization.
- WebSite.
- Article.
- BreadcrumbList.

## Phase 6 — Admin SEO Dashboard

- SEO fields.
- Metadata preview.
- SEO validation.
- Article SEO completeness.
- Publish validation.

## Phase 7 — Performance & Security

- Optimasi Core Web Vitals.
- Image optimization.
- Security audit.
- Preview noindex.
- Admin protection.

## Phase 8 — Testing & Deployment

- Unit tests.
- Integration tests.
- Build tests.
- Production verification.
- Dokumentasi.

Semua fase merupakan bagian dari satu pekerjaan implementasi, bukan proyek yang terpisah.

---

# 20. ACCEPTANCE CRITERIA

Proyek hanya dapat dinyatakan selesai apabila seluruh kriteria berikut terpenuhi.

| ID | Acceptance Criteria | Status |
|---|---|---|
| SEO-001 | Homepage memiliki metadata lengkap | Required |
| SEO-002 | Artikel memiliki metadata dinamis | Required |
| SEO-003 | Canonical URL berfungsi | Required |
| SEO-004 | Open Graph tersedia | Required |
| SEO-005 | robots.txt dapat diakses | Required |
| SEO-006 | sitemap.xml dapat diakses | Required |
| SEO-007 | Sitemap otomatis mengikuti artikel published | Required |
| SEO-008 | Draft tidak masuk sitemap | Required |
| SEO-009 | Admin tidak terindeks | Required |
| SEO-010 | Artikel dapat di-render untuk crawler | Required |
| SEO-011 | Structured data valid | Required |
| SEO-012 | Google Search Console verification siap | Required |
| SEO-013 | Dokumentasi Search Console tersedia | Required |
| SEO-014 | Preview deployment noindex | Required |
| SEO-015 | Firebase tetap aman | Required |
| SEO-016 | Secret tidak terekspos ke frontend | Required |
| SEO-017 | Bun menjadi package manager utama | Required |
| SEO-018 | Production build berhasil | Required |
| SEO-019 | Seluruh fitur website lama tetap berfungsi | Required |
| SEO-020 | Dokumentasi lengkap | Required |

## Definition of Done

Implementasi dianggap selesai apabila:

1. Tidak ada error build.
2. Tidak ada fitur website lama yang rusak.
3. Sitemap menghasilkan URL publik yang benar.
4. Metadata setiap halaman berfungsi.
5. Artikel dapat ditemukan melalui sitemap.
6. Admin dan draft tidak terekspos.
7. Structured data sudah divalidasi.
8. Tidak ada credential yang bocor.
9. Dokumentasi sudah tersedia.
10. Website sudah siap didaftarkan ke Google Search Console.

Catatan: Definition of Done tidak berarti Google sudah mengindeks seluruh halaman atau website sudah mendapatkan ranking tertentu. Kedua hal tersebut bergantung pada proses dan evaluasi Google.

---

# 21. FINAL INSTRUCTIONS FOR VS CODE COPILOT

Kamu bertindak sebagai Senior Full-Stack Engineer, Technical SEO Engineer, dan Security Engineer.

Tugasmu adalah mengimplementasikan seluruh persyaratan pada PRD ini ke dalam repository Media Madrasah yang sedang terbuka.

Ikuti instruksi berikut:

1. Mulai dengan melakukan repository audit.
2. Pahami seluruh sistem yang sudah ada.
3. Buat rencana implementasi teknis berdasarkan hasil audit.
4. Pertahankan arsitektur dan desain existing apabila masih layak.
5. Implementasikan fitur SEO secara terintegrasi.
6. Gunakan Bun untuk seluruh dependency management proyek.
7. Gunakan solusi SSR, SSG, atau prerendering yang kompatibel dengan repository.
8. Jangan membuat data artikel palsu untuk memenuhi kebutuhan SEO.
9. Jangan mengekspos secret atau credential.
10. Jangan mengubah Firebase Security Rules menjadi publik tanpa justifikasi.
11. Jangan mengindeks halaman admin.
12. Jangan membuat klaim indexing yang belum diverifikasi.
13. Lakukan testing setelah setiap fase penting.
14. Perbaiki error yang ditemukan.
15. Dokumentasikan semua perubahan teknis.
16. Jangan berhenti setelah hanya membuat file atau mockup.
17. Implementasikan fungsi sebenarnya dan hubungkan dengan sistem yang sudah berjalan.

Apabila terdapat informasi yang belum diketahui, periksa repository terlebih dahulu dan gunakan pendekatan paling kompatibel dengan sistem yang sudah ada.

Jangan mengarang konfigurasi yang belum tersedia.

Apabila terdapat kebutuhan yang tidak dapat diselesaikan sepenuhnya tanpa akses akun eksternal, implementasikan seluruh persiapan teknis dan berikan instruksi manual yang jelas untuk pemilik website.

## FINAL REPORT

Setelah seluruh pekerjaan selesai, berikan laporan berisi:

- Repository audit summary.
- Teknologi yang digunakan.
- Daftar file baru.
- Daftar file yang diubah.
- Fitur SEO yang berhasil diimplementasikan.
- Konfigurasi Firebase yang diperlukan.
- Environment variables yang diperlukan.
- Cara menjalankan menggunakan Bun.
- Cara deployment ke Vercel.
- Cara verifikasi Google Search Console.
- Cara submit sitemap.
- Hasil testing.
- Permasalahan yang belum terselesaikan.
- Langkah manual yang masih perlu dilakukan pemilik website.

**FINAL GOAL:**

Menghasilkan website Media Madrasah yang mempunyai fondasi Technical SEO profesional, dapat di-crawl oleh Google, siap diajukan untuk indexing, memiliki sitemap otomatis, metadata dinamis, structured data, keamanan backend yang baik, serta dapat dikembangkan untuk kebutuhan SEO jangka panjang.

Jangan hanya membangun fitur SEO sebagai tambahan visual. Bangun sistem SEO yang benar-benar berfungsi di production.
