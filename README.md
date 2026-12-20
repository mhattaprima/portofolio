# Portfolio — Muhammad Hatta (`@mhattaprima`)

Portfolio bergaya **Kinetic Editorial** yang dibuat ulang melalui inspeksi REA MCP terhadap referensi `seyi-editorial` (diadaptasi dari [oluwadareseyi/folio-v2](https://github.com/oluwadareseyi/folio-v2) · MIT, desain oleh [Isaac Fayemi](https://fayemi.design/)), dan tersambung langsung ke GitHub **`@mhattaprima`**.

## Fitur Utama

- **Terhubung langsung ke GitHub (`src/lib/github.js`)**:
  - Mengambil profil, repositori publik, bintang, fork, bahasa, dan tanggal update terbaru dari GitHub REST API (`api.github.com`) dengan cache `localStorage` 15 menit.
  - Fallback otomatis ke snapshot terverifikasi `public/data/github-profile.json` saat API GitHub terkena rate-limit atau offline.
  - Mendukung ganti profil cepat lewat URL query: `?username=nama_github`.
- **Heatmap Kontribusi 365 Hari**:
  - Diambil langsung dari kalender kontribusi publik GitHub (atau GraphQL saat `GITHUB_TOKEN` tersedia di GitHub Actions) dengan tooltip interaktif tanggal & jumlah kontribusi.
- **Repository README Drawer**:
  - Klik **Inspect README** pada proyek mana pun untuk memuat `README.md` langsung dari `raw.githubusercontent.com`, lengkap dengan sanitasi `DOMPurify` dan perbaikan URL gambar relatif.
- **Jam Lokal Real-Time (`Asia/Jakarta` / WIB)**:
  - Memperbaiki bug zona waktu hardcoded `Europe/London` pada template referensi.
- **Siap Deploy ke GitHub Pages**:
  - Workflow `.github/workflows/deploy-pages.yml` otomatis menjalankan sync GitHub (pakai `GITHUB_TOKEN` bawaan repo), build Vite (`base: './'`), dan deploy ke GitHub Pages setiap push ke `main` maupun terjadwal tiap hari pukul `07:00 WIB`.

## Menjalankan Secara Lokal

```bash
npm install
npm run sync:github   # memperbarui public/data/github-profile.json
npm run dev           # server lokal di http://localhost:4173
npm run build         # hasil produksi di folder dist/
```

## Kustomisasi

Edit [`src/config/site.js`](src/config/site.js) untuk mengatur:
- `username` GitHub default
- `defaultBio`, `defaultLocation`, `timeZone`
- `contactEmail` (jika ingin menampilkan `mailto:` alih-alih link GitHub)
- `repoNotes` (deskripsi fallback bila deskripsi repo di GitHub masih kosong)

## Cara Publikasi ke GitHub Pages

1. Buat repo baru di GitHub (misalnya `mhattaprima.github.io` atau `portfolio`).
2. Push folder proyek ini ke branch `main`:
   ```bash
   git init
   git add .
   git commit -m "feat: kinetic editorial GitHub portfolio"
   git branch -M main
   git remote add origin https://github.com/mhattaprima/<NAMA-REPO>.git
   git push -u origin main
   ```
3. Buka **Settings → Pages → Build and deployment → Source: GitHub Actions**.
4. Workflow **Sync GitHub & Deploy Pages** akan berjalan otomatis dan memublikasikan website yang selalu tersinkron ke akun GitHub kamu.
