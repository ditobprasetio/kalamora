# Kalamora — Peta Halaman & Rencana Redesign Visual

Status: Redesign tahap 1 dan 2 selesai. Fondasi visual global, landing page,
seluruh halaman app/auth/admin, loading, 404, motion system (SplitReveal, OSS
hero entrance, Curtains Iris landing→auth, magnetic tilt kamera, Lenis), dan animasi
eject Polaroid sudah diimplementasikan. Acuan visual: `/referance/image.png` (FOTARO),
token terbaru `docs/brand/kalamora-brand.md`, dan bahasa visual **Instrumen Waktu**.

## Fondasi visual global (berlaku semua route)

- Latar Ricotta Cream `--color-surface` dengan garis grid/lingkaran teknis tipis
  dan motif tick/beat/slot-frame dari brand.
- Blok warna Prussian Blue `--color-surface-inverse` dan Lobster Red untuk aksen
  grafis/angka besar; CTA utama memakai `--color-accent-strong` `#C9271A`
  dengan teks cream `--color-ink-inverse` (4,55:1) berbentuk pill.
- CTA sekunder: cream dengan border/teks Prussian Blue (`btn-secondary`), atau
  biru dengan teks cream (`btn-inverse` / `btn-inverse-outline`).
- Tipografi: Instrument Sans untuk display/heading/UI; IBM Plex Mono untuk
  label fase, angka, waktu, metadata. Skala display: `.display-hero`,
  `.display-section`, `.display-cta`.
- Kedalaman visual hanya dari komposisi, garis, blok warna, dan aset 3D. Tidak
  ada shadow, glow, blur, backdrop-filter, glassmorphism, atau gradient dekoratif.
- Target sentuh minimum 44 px, fokus keyboard terlihat, kontras AA, dan tanpa
  overflow horizontal pada 360–430 px.
- Copy UI wajib English; istilah teknis dan brand tetap.
- Semua tombol memakai `.btn` berbentuk pill (`rounded-pill`), termasuk CTA
  sekunder dan tombol kecil di navbar/header.
- Motion system: `motion/react` untuk reveal/stagger/transition komponen,
  `Lenis` (`autoRaf`, `useSmoothScroll`) untuk smooth scroll halaman, dan
  `MotionConfig reducedMotion="user"` + hook `useReducedMotion`. Hormati
  `prefers-reduced-motion`: animasi dekoratif dan smooth scroll dimatikan.
- Landing motion terbaru: heading memakai `SplitReveal` per kata; hero memakai
  stagger entrance OSS (`heroContainer`/`heroItem`); header mobile memakai
  drawer hamburger kanan (backdrop + dialog `role="dialog"`, Escape/trap fokus,
  `md:hidden`); hero memakai entrance OSS eksplisit saat mount (stagger
  headline `SplitReveal`, subcopy, CTA, meta, kamera scale 0.92→1 + y 32→0 +
  opacity, callout kiri/kanan delay, total ±1 detik) tanpa `whileInView`.
- **Magnetic filings hanya kamera**: pointer fine/desktop menggerakkan rotasi
  kecil `rotateX ±6°`, `rotateY ±7°`, `rotateZ ±1.5°`, dan translate `±8px`
  pada kamera hero saja memakai `useMotionValue` + `useSpring` (stiffness 140,
  damping 18, mass 0.45), kembali ke rest saat pointer leave; tidak ada tick/
  filings di background. Nonaktif di touch/coarse pointer dan reduced-motion.
- Transisi halaman: `CurtainTransition` memakai **Curtains: Iris** hanya untuk
  navigasi dari landing `/` ke `/login` atau `/register` — `clip-path`
  lingkaran membuka dari titik klik/route lalu menutup-reveal ke halaman baru.
  Navigasi internal lain (termasuk setelah login, `/login`↔`/register`, admin,
  gallery, back/forward) langsung normal tanpa overlay; tetap menghormati
  reduced-motion dan anchor scroll Lenis.
- **Sticky header**: header landing, `UserLayout`, dan `AdminLayout` (termasuk
  strip brand admin) memakai `sticky top-0 z-50` dengan background solid dan
  border; drawer/backdrop mobile di atas header tetapi di bawah overlay Iris
  `z-[100]`. Offset anchor Lenis memperhitungkan tinggi header.
- **Navigasi setelah login**: tanpa transisi fade/y route; tab Templates/
  Gallery (user) dan Templates/Users/Gallery (admin) memakai indikator
  underline sliding (`layoutId` Motion), tanpa border statis ganda; langsung
  final saat reduced-motion.
- Loading global memakai `BrandLoader` / `LoadingPage` (logo + label mono +
  detail) pada fallback `Suspense` lazy route dan bacaan gambar di editor
  template.
- Navbar admin menampilkan menu Templates / Users / Gallery / Try Photobooth
  tanpa angka badge jumlah; angka tidak ditampilkan di navigasi.

## Ringkasan route

| Route | Akses | Status redesign |
| --- | --- | --- |
| `/` | Publik; guest, user, admin | Selesai |
| `/login` | Guest; user login diarahkan ke daftar template sesuai role | Selesai |
| `/register` | Guest; user login diarahkan ke daftar template sesuai role | Selesai |
| `/templates` | User login (admin boleh lewat akses admin) | Selesai |
| `/photobooth/:templateId` | User login; admin boleh mencoba template nonaktif | Selesai |
| `/gallery` | User login | Selesai |
| `/admin` | Admin; redirect ke `/admin/templates` | Selesai |
| `/admin/templates` | Admin | Selesai |
| `/admin/templates/new` | Admin | Selesai |
| `/admin/templates/:id/edit` | Admin | Selesai |
| `/admin/users` | Admin | Selesai |
| `/admin/users/:username` | Admin | Selesai |
| `/admin/photos` | Admin | Selesai |
| `*` (404) | Publik | Selesai |

---

## `/` — Landing page publik

- **Tujuan**: Menjelaskan Kalamora sebelum masuk ke akun: photobooth dengan
  countdown 5 detik, jeda 2 detik, dan galeri pribadi 30 hari.
- **Audiens / akses**: Semua orang. Guest melihat CTA `Log in` +
  `Create account`; user login melihat `Open app` ke `/templates`; admin login
  melihat `Open app` ke `/admin/templates`. Route ini tidak pernah redirect.
- **Urutan section**:
  1. Header: logo Kalamora (link ke `/`), anchor `How it works`,
     `Why Kalamora`, `The pause`, tombol auth sesuai status login.
  2. Hero terpusat (single-column centered): headline display besar “A pause,
     turned into a photo.” dengan `SplitReveal`, subcopy baru tentang layout
     1–6 frame, strip siap diunduh, dan galeri pribadi 30 hari, CTA utama
     `Start a session` pill, tombol sekunder `See how it works`, daftar fakta
     singkat (`Layouts for 1–6 frames`, `Download your finished strip`,
     `Private gallery for 30 days`), aset kamera `camera-hero` (WebP srcset +
     fallback PNG) dengan lingkaran/garis teknis statis dan tilt/translate
     spring kamera mengikuti kursor desktop.
  3. `#the-pause`: arti Kala, Mora, dan Kalamora; band Prussian Blue dengan
     angka `2s` Lobster Red sebagai penegas jeda.
  4. `#how-it-works`: empat langkah bernomor (pilih template, countdown + pause,
     pilih & tempatkan frame, simpan ke galeri).
  5. `#why-kalamora`: blok Prussian Blue berisi spesifikasi produk nyata
     (countdown, jumlah shot, template 1–6 slot, galeri 30 hari).
  6. Preview photostrip ilustratif memakai komposisi brand dan nomor frame.
  7. CTA penutup “Take a pause.” dengan tombol register/login atau `Open app`.
  8. Footer: logo + tagline, kolom Explore/Account/Keep, catatan private
     gallery 30 days, copyright tahun berjalan.
- **Aksi utama**: `Start a session` / `Create account` untuk guest;
  `Open app` untuk user login; `See how it works` menggulir ke langkah.
- **State**: Stateless. Tidak ada loading/error data. Anchor yang tidak ada
  dicegah lewat daftar section tetap. Tombol auth mengikuti sesi yang tersimpan
  (localStorage/sessionStorage).
- **Komponen brand / motif**: `BrandLogo` lockup, `pattern-ticks.svg`, garis
  grid tipis SVG, lingkaran teknis SVG, callout garis + dot, blok Prussian Blue,
  aksen Lobster Red, angka mono besar, aset `camera-hero` dan `camera-front`.
- **Responsif**: Mobile-first 360–430 px; hero tetap terpusat dan daftar fakta
  membungkus ke baris baru. Desktop 1280+ memakai komposisi centered dengan
  visual kamera di bawah teks/CTA. Nav desktop tampil mulai `md`; di mobile
  nav dibuka lewat tombol hamburger menjadi drawer kanan dengan backdrop,
  penutupan Escape/klik backdrop, dan fokus terkunci di panel. Magnetic tilt
  hanya berlaku pada kamera di pointer fine/desktop dan nonaktif di touch/coarse
  atau reduced-motion.

## `/login` — Sign in

- **Tujuan**: Masuk dengan username dan password, dengan pilihan **Remember me**.
- **Audiens / akses**: Guest. User yang sudah login langsung diarahkan ke
  `/admin/templates` (admin) atau `/templates` (user).
- **Urutan section**: Logo lockup → heading `Sign in to Kalamora` + tagline →
  form username/password → checkbox Remember me → tombol submit primer →
  link ke register → panel akun demo (username/password demo, tombol isi cepat).
- **Aksi utama**: Submit login. Remember me checked menyimpan sesi di
  localStorage; unchecked menyimpan di sessionStorage.
- **State**:
  - Loading: tombol disabled saat proses singkat mock auth.
  - Error: pesan validasi field kosong dan `Incorrect username or password.`
  - Empty: tidak ada data yang perlu dimuat.
- **Brand / motif**: Kartu form dengan border tegas, label mono, aksen grid
  tipis dan motif tick di latar; CTA merah pill; blok angka/indeks editorial.
- **Responsif**: Form satu kolom penuh di 360–430 px; panel demo disusun ulang
  di bawah form. Desktop memakai komposisi asimetris: panel visual/editorial di
  kiri, form di kanan.

## `/register` — Create account

- **Tujuan**: Membuat akun baru (username, email, password) dengan aturan
  password yang jelas.
- **Audiens / akses**: Guest. User login diarahkan ke halaman app sesuai role.
- **Urutan section**: Logo lockup → heading `Sign up for Kalamora` → form
  username/email/password → daftar syarat password → tombol submit primer →
  link ke login.
- **Aksi utama**: Submit registrasi; sukses menampilkan toast dan masuk ke
  aplikasi.
- **State**:
  - Loading: tombol disabled selama proses.
  - Error: error per field (username minimal 3 karakter, email valid, password
    memenuhi syarat) dan pesan umum `Sign up failed. Try again.`
  - Empty: tidak ada data awal.
- **Brand / motif**: Sama dengan `/login`: grid tipis, label mono, blok warna
  Prussian Blue/Lobster Red, CTA merah pill.
- **Responsif**: Satu kolom di mobile; desktop dua panel asimetris dengan form
  tetap mudah dipindai.

## `/templates` — User home / pilih template

- **Tujuan**: Menyapa user dan menampilkan template aktif yang bisa dicoba.
- **Audiens / akses**: User login. Admin memakai area admin, tetapi route ini
  tetap mengikuti sesi user login.
- **Urutan section**: Sapaan + tagline “A pause, turned into a photo.” →
  ringkasan jumlah template aktif → daftar kartu template (preview background,
  nama, jumlah slot, tombol `Start`) → empty state jika belum ada template.
- **Aksi utama**: Mulai sesi photobooth ke `/photobooth/:templateId`.
- **State**:
  - Empty: pesan `No active templates yet.` dengan arahan ke admin untuk
    mengunggah template.
  - Error: template yang tidak aktif/tidak ada ditangani di route photobooth.
  - Loading: data store lokal; tidak ada fetch async.
- **Brand / motif**: Header section dengan nomor editorial, kartu border tegas
  (tanpa shadow), preview template memakai `TemplateArt`, label slot mono,
  tombol CTA merah.
- **Responsif**: Grid 1 kolom di 360 px, 2 kolom di tablet, 3 kolom di desktop;
  tombol kartu lebar penuh di mobile.

## `/photobooth/:templateId` — Sesi photobooth

- **Tujuan**: Menjalankan sesi foto: countdown 5 detik, jeda 2 detik, jepretan
  tanpa retake, lalu memilih frame dan menempatkannya ke slot template.
- **Audiens / akses**: User login. Admin boleh membuka template nonaktif untuk
  mencoba.
- **Urutan section**:
  1. Header sesi: tombol kembali ke `/templates` atau `/admin/templates`,
     toggle suara.
  2. Fase siap: preview template + instruksi + tombol mulai.
  3. Fase hitung mundur: angka mono besar, label fase, progress tick.
  4. Fase jeda: teks `Pause`, garis waktu 2 detik, indikator tenang.
  5. Fase jepretan: jumlah shot sesuai slot (2×slot, maksimal 10), kilat
     singkat, tanpa retake.
  6. Fase pemilihan: grid shot bernomor; pilih tepat sejumlah slot.
  7. Fase penempatan: preview template dengan kotak slot; tap foto lalu tap
     slot untuk mengisi/mengganti slot; semua slot wajib terisi. Tap slot
     terisi membuka panel `Adjust photo` (slot aktif ditandai border aksen dan
     label `Adjusting`): drag foto di dalam slot (pointer mouse/touch,
     `touch-action: none`), slider zoom 1×–3× dengan tombol −/+, `Reset`
     (kembali 0,0,1), `Done`, dan `Remove from slot`. Offset dijepit
     berdasarkan rasio cover slot × scale agar foto selalu menutup penuh tanpa
     celah; pada scale 1 offset = 0. Tanpa rotasi. Panel berada di alur panel
     kanan (tidak menutupi tombol `View result`).
  8. Fase eject Polaroid: setelah `Continue`, panggung menampilkan kamera
     `camera-front` (WebP srcset + fallback PNG) dan strip foto bergerak keluar
     dari slot film bawah kamera (±82% tinggi gambar)
     (`.eject-strip`, animasi 2200 ms, `RESULT_EJECT_MS`), lalu otomatis masuk
     preview. Dengan `prefers-reduced-motion`, `onContinue` langsung membuka
     preview tanpa animasi/timer.
  9. Preview akhir + aksi simpan ke galeri lalu lanjut ke `/gallery`.
     Preview, eject, snapshot galeri, dan unduhan SVG memakai transform slot
     yang sama (`transforms` sejajar `slots`: offsetX/offsetY fraksi slot +
     scale, clip slot + cover + translate/scale).
- **Aksi utama**: Mulai sesi, pilih frame, tempatkan ke slot, simpan.
- **State**:
  - Error: template tidak ditemukan / nonaktif untuk user → pesan
    `This template isn’t available.` + tombol kembali.
  - Loading: tidak ada fetch async; aset template diambil dari store; route
    lazy menampilkan `LoadingPage`/`BrandLoader`.
  - Empty: jika slot/frame belum lengkap, tombol lanjut/simpan disabled dengan
    petunjuk jumlah yang kurang.
- **Brand / motif**: Latar gelap Prussian Blue untuk pengalaman kamera, angka
  mono besar, aksen Lobster Red untuk fase pause/flash/ketukan, slot-frame,
  garis tick, tombol inverse cream/biru.
- **Responsif**: Mobile-first satu kolom; preview dan kontrol tidak boleh
  overflow di 360 px. Desktop memakai area panggung besar di kiri dan panel
  instruksi/kontrol di kanan.

## `/gallery` — Galeri pribadi

- **Tujuan**: Melihat, mengunduh, dan menghapus foto milik user yang login.
- **Audiens / akses**: User login (foto difilter berdasarkan username).
- **Urutan section**: Header `Gallery` + jumlah foto → daftar kartu foto
  (preview strip, nama template, tanggal, sisa hari, tombol download/hapus) →
  dialog konfirmasi hapus → empty state.
- **Aksi utama**: Download SVG atau hapus foto.
- **State**:
  - Empty: ilustrasi/ikon `slot-frame.svg`, pesan belum ada foto, CTA ke
    `/templates`.
  - Error: gagal download atau hapus ditampilkan lewat toast.
  - Loading: data store lokal.
- **Brand / motif**: Grid kartu editorial, label mono untuk tanggal/sisa hari,
  tombol CTA merah, motif slot-frame dan tick.
- **Responsif**: Satu kolom di mobile, grid 2–3 kolom di desktop; tombol kartu
  tetap ≥44 px dan tidak terpotong.

## `/admin` — Redirect admin

- **Tujuan**: Pintu masuk admin.
- **Akses**: Admin login; selain itu diarahkan ke login.
- **Perilaku**: Redirect ke `/admin/templates`.

## `/admin/templates` — Daftar template admin

- **Tujuan**: Mengelola template: lihat status aktif/nonaktif, tambah, edit,
  hapus, dan coba photobooth.
- **Audiens / akses**: Admin login.
- **Urutan section**: Judul `Templates` + ringkasan jumlah aktif/total →
  tombol `New template` → daftar kartu template (preview background, nama,
  jumlah slot, status aktif, aksi Edit/Delete/Try) → dialog konfirmasi hapus →
  empty state.
- **Aksi utama**: Buat template baru, edit, hapus, atau coba photobooth.
- **State**:
  - Empty: pesan belum ada template + CTA membuat template pertama.
  - Error: konfirmasi hapus mencegah aksi tidak sengaja; toast untuk hasil.
  - Loading: data store lokal.
- **Brand / motif**: Layout admin rapat namun editorial: header ber-atas garis
  tebal, nomor indeks, label mono status, tombol merah untuk aksi utama.
- **Responsif**: Nyaman di HP; kartu bertumpuk satu kolom di 360 px, aksi kartu
  wrap tanpa overflow.

## `/admin/templates/new` — Editor template baru

- **Tujuan**: Membuat template dengan nama, upload background wajib, dan
  penempatan slot.
- **Audiens / akses**: Admin login.
- **Urutan section**: Header editor → form nama → upload gambar
  (PNG/JPEG/WebP, maks 8 MB) dengan preview background → editor slot
  (tambah/hapus, drag, resize) → toggle aktif → tombol simpan dan batal.
- **Aksi utama**: Simpan template; template wajib memiliki gambar.
- **State**:
  - Error: validasi tipe/ukuran file, file tidak valid, nama kosong, gambar
    belum diunggah, jumlah slot di luar batas.
  - Loading: membaca file gambar lewat FileReader (proses async singkat) dengan
    status yang jelas.
  - Empty: belum ada gambar → area upload kosong, tidak memakai dummy
    background.
- **Brand / motif**: Kanvas preview netral, garis bantu slot dan tick, label
  mono untuk koordinat/ukuran, tombol CTA merah.
- **Responsif**: Form satu kolom di mobile; editor slot dan preview tetap
  terlihat tanpa overflow; tombol simpan berada dalam jangkauan.

## `/admin/templates/:id/edit` — Editor template

- **Tujuan**: Mengubah template yang sudah ada.
- **Audiens / akses**: Admin login.
- **Urutan section**: Sama dengan editor baru, memakai data template yang ada
  (nama, gambar, slot, status aktif) + aksi hapus dengan konfirmasi.
- **Aksi utama**: Simpan perubahan atau hapus template.
- **State**:
  - Error: template tidak ditemukan → tampilan kembali/not found di dalam area
    admin; validasi sama dengan editor baru.
  - Loading: baca gambar relatif terhadap data lokal; tidak ada fetch async.
  - Empty: jika gambar/template belum ada, validasi mencegah simpan.
- **Brand / motif**: Sama dengan `/admin/templates/new`; penomoran section dan
  garis editorial.
- **Responsif**: Sama dengan editor baru.

## `/admin/users` — Daftar user admin

- **Tujuan**: Melihat semua akun dan membuka foto milik user tertentu.
- **Audiens / akses**: Admin login.
- **Urutan section**: Judul `Users` + catatan prototipe → tabel/daftar user
  (username, email, role, tanggal bergabung, jumlah foto) → link tiap user ke
  `/admin/users/:username`.
- **Aksi utama**: Buka detail user.
- **State**:
  - Empty: daftar kosong menampilkan pesan netral (seed user biasanya ada).
  - Error: tidak ada aksi destruktif; data store lokal.
  - Loading: tidak ada fetch async.
- **Brand / motif**: Tabel editorial dengan garis tipis, label mono, nomor
  baris; role admin ditandai label border.
- **Responsif**: Tabel menjadi daftar bertumpuk/scroll aman di mobile; target
  sentuh baris ≥44 px; tidak ada overflow horizontal.

## `/admin/users/:username` — Foto milik satu user

- **Tujuan**: Melihat daftar foto milik user tertentu.
- **Audiens / akses**: Admin login.
- **Urutan section**: Tombol kembali ke `/admin/users` → header username /
  info ringkas → grid kartu foto (snapshot template, tanggal, sisa hari) →
  empty state.
- **Aksi utama**: Kembali ke daftar user atau melihat snapshot foto.
- **State**:
  - Error: username tidak ditemukan → tampilan not found dengan tombol kembali.
  - Empty: belum ada foto → pesan empty state.
  - Loading: data store lokal.
- **Brand / motif**: Header editorial bernomor, kartu foto tanpa shadow,
  metadata mono.
- **Responsif**: Grid 1 kolom di mobile, 2–3 kolom di desktop.

## `/admin/photos` — Foto milik admin

- **Tujuan**: Melihat foto yang dibuat oleh akun admin yang sedang login.
- **Audiens / akses**: Admin login.
- **Urutan section**: Judul `My photos` (atau padanan yang sudah ada) → grid
  kartu foto milik admin → empty state dengan CTA ke `/admin/templates`.
- **Aksi utama**: Kembali ke template atau membuka sesi dari template.
- **State**:
  - Empty: pesan belum ada foto + tombol ke `/admin/templates`.
  - Error: data lokal, tanpa aksi destruktif.
  - Loading: tidak ada fetch async.
- **Brand / motif**: Konsisten dengan galeri user: garis, label mono, kartu
  border tegas.
- **Responsif**: Satu kolom di mobile, grid di desktop.

## `*` — 404

- **Tujuan**: Menjelaskan bahwa halaman tidak ada dan memberi jalan kembali.
- **Audiens / akses**: Publik.
- **Urutan section**: Simbol Kalamora → kode `404` besar mono → heading pesan
  singkat → tombol kembali ke home sesuai sesi (`/`, atau app admin/user) →
  tautan sekunder ke `/register` atau halaman relevan → catatan mono kecil.
- **Aksi utama**: Kembali ke halaman utama.
- **State**: Stateless.
- **Brand / motif**: Nomor besar Lobster Red/Prussian Blue, grid tipis, motif
  tick, tombol CTA merah.
- **Responsif**: Tertumpuk rapi di 360 px, teks tidak overflow.

---

## Catatan implementasi

- Fondasi visual yang sama (token, tombol pill, display scale, grid/garis,
  label mono, blok Prussian Blue/Lobster Red, motif tick/beat/slot-frame) sudah
  diterapkan ke seluruh halaman app dan auth tanpa mengubah alur, label
  fungsional, atau validasi.
- Motion system memakai Motion + Lenis dengan dukungan reduced-motion; loading
  memakai `BrandLoader`/`LoadingPage`, termasuk halaman 404 yang sudah
  di-redesign. Landing mencakup SplitReveal, OSS hero entrance, drawer mobile,
  magnetic tilt khusus kamera, dan Curtains Iris hanya dari landing ke
  `/login`/`/register`; header sticky di landing/user/admin, marker tab aktif
  sliding di layout user/admin, tanpa transisi route setelah login.
- Navbar admin menampilkan menu tanpa angka badge jumlah; tombol pill konsisten
  di seluruh header/navbar.
- Aset kamera: `public/brand/landing/camera-hero` untuk landing (WebP + PNG,
  termasuk varian 800) dan `camera-front` untuk animasi eject photobooth
  (masing-masing WebP + PNG).
