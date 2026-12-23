# Spec: Kalamora Client Prototype (`client-prototype`)

- Status: arsip spec prototipe (desain/perilaku tetap berlaku). Lapisan data
  mock sudah diganti API nyata di client sesuai
  `docs/specs/client-api-integration.md`.
- Scope: prototipe interaktif React mobile-first untuk alur photobooth
- Bukan scope: API nyata, kamera asli, edit foto AI (integrasi API di spec
  terpisah)

## Objective

Client Kalamora yang bisa dinavigasi penuh di browser dengan data mock,
memakai identitas **Instrumen Waktu**, bahasa UI Inggris, dan motion yang
mengikuti pola motion.dev (Motion + Lenis). Semua halaman nyaman di HP,
termasuk admin.

## Stack dan Acuan

- React 19, Vite 8, TypeScript, Tailwind CSS 4, react-router, zustand,
  `@tanstack/react-query` (terpasang; belum dipakai untuk data mock),
  `motion`, `lenis`.
- Identitas: `docs/brand/kalamora-brand.md` + `assets/brand/kalamora/`.
- Peta halaman: `docs/design/kalamora-page-map.md`.
- Font Instrument Sans + IBM Plex Mono di-self-host di
  `client/public/fonts/`. Aset runtime di `client/public/brand/` dan
  `client/src/assets/brand/`.
- Copy UI 100% bahasa Inggris. Tagline UI: “A pause, turned into a photo.”
- Tanpa library komponen UI; tanpa shadow/blur/gradient dekoratif; tanpa
  eyebrow/kicker dekoratif di atas heading; tombol global pill.

## Route dan Halaman

### `/` — Landing publik

- Bisa dibuka guest maupun user/admin yang sudah login.
- Header sticky di atas (`sticky top-0`), logo lockup horizontal Kalamora.
  Desktop menampilkan anchor `How it works`, `Why Kalamora`, `The pause` +
  tombol auth/CTA. Mobile (< `md`) memindahkan nav + tombol auth ke drawer
  kanan lewat tombol hamburger 44×44 (backdrop, `aria-expanded`,
  `aria-controls`, tutup saat link/Escape/backdrop/route berubah, fokus
  kembali ke hamburger).
- Hero centered: headline SplitReveal “A pause, turned into a photo.”,
  subcopy, CTA utama (`Start a session` → `/register` untuk guest, `Open app`
  → `/templates` user atau `/admin/templates` admin), link `See how it
  works`, fakta produk berbasis manfaat (bukan 5s/2s), kamera 3D kandidat B
  (`camera-hero*`) dengan orbit teknis + callout, OSS Hero stagger spring.
- Section: Kala + Mora/The pause (tanpa blok 2s), How it works (4 langkah),
  Why Kalamora, preview strip ilustratif, CTA penutup “Take a pause.”,
  footer lengkap (logo/tagline, link, catatan galeri privat 30 hari,
  copyright).
- Motion: SplitReveal per kata untuk heading, OSS Hero stagger, Lenis smooth
  scroll untuk anchor (offset header), Magnetic filings hanya tilt/rotate
  kamera mengikuti kursor (desktop/fine pointer; background statis; mati di
  touch/reduced-motion).
- `Curtains: Iris (from click)` hanya untuk link dari `/` ke `/login` atau
  `/register`; navigasi internal lain tidak memakai curtain.

### `/login` dan `/register`

- Copy English; tagline + panel manfaat login: `30d Private gallery`,
  `1-6 Frames per layout`, dan kalimat `Pick a layout, take your shots, and
  keep the finished strip for 30 days.`
- Login: username + password, Remember me. Checked → sesi di `localStorage`,
  unchecked → `sessionStorage`. Ada tombol demo fill (mock saja; akan
  dihapus saat API integration).
- Register: username, email, password dengan aturan kuat (min 8 karakter,
  huruf, angka, karakter spesial).
- Loading state tombol + anti double submit; error English; redirect sesuai
  role ke `/templates` atau `/admin/templates`.

### `/templates` — Pilih template (user)

- Hanya menampilkan template aktif.
- **Gallery: Cards**: kartu deck/stack (kartu aktif di depan, kartu lain
  bertumpuk di belakang), index nomor clickable, drag/swipe kiri-kanan,
  tombol prev/next, keyboard arrow, panel info template aktif (nama, slot,
  jumlah jepretan `min(2×slot,10)`), CTA `Start photobooth`.
- Semua preview memakai frame rasio tetap dengan gambar `object-contain`
  sehingga template portrait/landscape/square tidak merusak tinggi/layout.
- Empty state English bila belum ada template aktif.

### `/photobooth/:templateId` — Sesi photobooth

- Prototipe kamera dummy (belum `getUserMedia`).
- Tahapan: ringkasan aturan (countdown 5 detik, jeda 2 detik, N jepretan,
  tanpa retake, sound toggle) → pengambilan N = `min(2×slot, 10)` jepretan
  dengan countdown + flash + fase jeda 2 detik berlabel jeda dan thumbnail
  terakhir → pemilihan tepat sejumlah slot → penempatan (tap foto lalu tap
  slot) → eject → preview → simpan ke galeri mock.
- **Adjust photo**: tap slot terisi membuka panel adjust — drag/pan, zoom
  slider 1×–3×, tombol −/+, `Reset`, `Done`, `Remove from slot`. Transform
  `{ offsetX, offsetY, scale }` per slot (default cover center, offset 0 saat
  scale 1) dijepit sesuai rasio slot+cover agar tidak ada celah. Dipakai
  konsisten di preview, eject, snapshot galeri, kartu admin, dan unduhan
  SVG (`GalleryPhoto.transforms`).
- **Eject Polaroid**: setelah place, sebelum preview, tampil kamera depan
  `camera-front*` dengan strip foto meluncur keluar dari slot film selama
  `RESULT_EJECT_MS = 2200ms`; setelah selesai baru preview. Reduced-motion
  langsung preview.
- Audio Web Audio: tick countdown dan shutter, mute toggle, hanya mulai
  setelah gestur user.

### `/gallery` — Galeri pribadi user

- Grid kartu hanya berisi preview foto clickable (tanpa detail/tombol
  berulang di kartu); empty state English.
- Klik foto membuka **Modal: Shared layout** (`layoutId` motion/react):
  foto membesar `object-contain`, detail nama template/tanggal/sisa masa
  simpan, tombol overlay `Delete` (ConfirmDialog permanen), `Download`,
  `Close`; klik backdrop/Escape menutup; modal z di atas header di bawah
  ConfirmDialog; reduced-motion tanpa animasi layout.

### Halaman Admin

- Header sticky, nav bersih tanpa nomor/badge angka: `Templates`, `Users`,
  `Gallery`, `Try Photobooth` (bila template tersedia), `User view`,
  `Log out`; tab aktif punya marker sliding (`NavTab` `layoutId`).
- `/admin/templates`: daftar semua template aktif/nonaktif dalam kartu
  fixed-aspect `object-contain`; aksi Edit, Try, Delete (dialog konfirmasi
  permanen).
- `/admin/templates/new` & `/:id/edit`: upload PNG/JPEG/WebP lewat file input
  (preview gambar asli, dimensi otomatis, ganti background via upload),
  nama, toggle aktif, editor slot drag/resize pointer+touch 1–6 slot di
  atas preview asli, validasi, Readiness panel, `Save`, `Try template`,
  `Cancel`, `Delete template`. Tidak ada dummy background; template tidak
  bisa disimpan tanpa gambar.
- `/admin/users`: daftar user (username, email, role, joined, jumlah foto),
  username link ke `/admin/users/:username`.
- `/admin/users/:username`: identitas user + semua foto milik user tersebut,
  empty state, tombol kembali ke Users.
- `/admin/photos`: **galeri pribadi admin saja** (`owner === admin login`),
  kartu fixed-aspect `object-contain`, empty state dengan CTA ke templates.
- `/admin` redirect ke `/admin/templates`.
- `*` → halaman 404 dengan CTA ke landing / halaman utama sesuai login.

## Loading, Dialog, dan Motion

- `BrandLoader`/`LoadingPage` (motif tick/logo) untuk fallback lazy route
  dan loading state aksi (login/register, upload template, save/delete,
  download).
- `ConfirmDialog` memakai `rounded-brand`, backdrop `z-[80]`, panel
  `max-h-[calc(100dvh-2rem)]` + scroll, tombol aksi full-width di HP /
  sejajar di desktop, fokus ke Cancel, Escape/backdrop menutup kecuali busy.
- Motion memakai `motion` + `lenis`: SplitReveal, OSS Hero stagger, hover/tap
  tombol, form focus, dialog/toast enter-exit, stagger list, magnetic tilt
  kamera hero, sliding nav marker. Tidak ada transisi route fade/slide
  setelah login; Curtains Iris hanya landing→auth. Semua hormat
  `prefers-reduced-motion` dan konten tetap terlihat.

## Status Data Setelah Integrasi API

- Lapisan mock prototipe (state `users`/`templates`/`photos`, `seed.ts`,
  `art.ts`, `DummyPhoto.tsx`) sudah dihapus. Zustand hanya menyimpan
  auth/session, toast, dan mute; seluruh data server memakai React Query +
  `client/src/api/`.
- Perilaku UI, route, modal, Adjust photo, eject Polaroid, loading, dan
  ConfirmDialog yang dijelaskan di atas dipertahankan; sumber data dan
  kamera/komposisi/upload mengikuti
  `docs/specs/client-api-integration.md`.
- Foto final adalah JPEG hasil komposisi canvas yang diunggah ke server
  (`POST /api/photos`) dan ditampilkan dari `imageUrl`/`downloadUrl` ImageKit.

## Non-Goals Prototipe

- API nyata, kamera `getUserMedia`, upload ImageKit, edit foto AI.
- PWA/offline, mode gelap default, toggle bahasa (copy English saja).
- Dummy background template dan seed template/foto.
