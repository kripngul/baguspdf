# BagusPDF

Alat PDF gratis berbahasa Indonesia: https://baguspdf.com

Semua file diproses di browser pengguna, tidak diunggah ke server.

## Struktur

- `olahpdf.html`: sumber utama (semua alat, tampilan, dan logika)
- `deploy/build.mjs`: membuat halaman per alat, panduan, dan sitemap ke `deploy/public`
- `deploy/src/worker.js`: Cloudflare Worker (fitur AI dan batas pemakaian)
- `deploy/wrangler.toml`: pengaturan Cloudflare

## Build & unggah

```
node deploy/build.mjs
npx wrangler deploy -c deploy/wrangler.toml
```

Kunci API Gemini disimpan sebagai secret di Cloudflare, bukan di repo ini.
