# Kalamora — Peta Halaman (`client-prototype`)

Status: client prototype implemented di `client/`; seluruh route, komponen, state, dan motion mengikuti spec `docs/specs/client-prototype.md`. Acuan visual: `docs/brand/kalamora-brand.md`, aset `assets/brand/kalamora/` + `client/public/brand/`, dan bahasa visual **Instrumen Waktu**. Semua copy UI berbahasa Inggris. Auth memakai API server (`POST /api/auth/register`, `POST /api/auth/login`, `GET /api/auth/me`); templates, daftar user admin, foto user admin, galeri pribadi admin, galeri user `/gallery`, serta capture/upload photobooth memakai API server dan ImageKit nyata (`docs/specs/client-api-integration.md`). Tidak ada lagi data mock Zustand.

## Fondasi Visual & Motion

- **Instrumen Waktu**: cream `surface` (`#F0E8D8`), Prussian Blue `ink` (`#1B3350`), aksen merah `accent` (`#F03A2A`) / `accent-strong` (`#C9271A`), danger dan success terpisah untuk inverse surface. Border tegas 2px, sudut kotak, tanpa shadow/blur/gradient dekoratif; aksen grafis `GridLines`, `TechnicalOrbit`, `tick-pattern`, dan `slot-frame.svg`.
- **Tipografi**: Instrument Sans untuk display/heading/UI, IBM Plex Mono untuk label, data, countdown, dimensi, dan angka status. Display memakai `display-hero`, `display-section`, `display-cta`.
- **Komponen dasar**: `BrandLogo` (lockup horizontal/symbol), tombol pill `btn-primary` / `btn-secondary` / `btn-inverse` / `btn-inverse-outline` / `btn-danger` dengan target minimal 44px, focus ring 3px, state disabled, loading, dan toast global. Ikon dari `Icon` internal; tanpa library UI.
- **Motion**: `motion/react` untuk reveal/stagger/transisi komponen; `Lenis`
  (`autoRaf`, `useSmoothScroll`) untuk smooth scroll halaman dengan
  `prefers-reduced-motion`; area scroll internal memakai `data-lenis-prevent`.
  `SplitReveal` membagi heading per kata; `Reveal`/`Stagger`/`StaggerItem` untuk
  masuk viewport; hero landing memakai stagger OSS (`heroContainer`/`heroItem`,
  kamera scale 0.92→1 + y 32→0). Tidak ada transisi fade/slide antar-route.
- **Curtains Iris**: transisi clip-path hanya untuk klik anchor same-origin dari
  `/` menuju `/login` atau `/register`; navigasi lain langsung.
- **Magnetic tilt**: hanya pada gambar kamera hero landing, aktif di fine
  pointer tanpa reduced motion, memakai `useMotionValue` + `useSpring` dengan
  rentang rotasi/translate kecil; elemen lain tidak tilt.
- **Header & navigasi**: header landing, `UserLayout`, dan `AdminLayout` sticky
  (`sticky top-0 z-50`) dengan logo lockup. Landing desktop menampilkan anchor
  `How it works`, `Why Kalamora`, `The pause` plus CTA; di bawah `md` memakai
  hamburger kanan dengan drawer `role="dialog"`, backdrop, focus trap, Escape,
  dan body scroll lock. User nav: `Templates`, `Gallery`, tombol `Admin` untuk
  admin, `Log out`. Admin nav: `Templates`, `Users`, `Gallery`, `Try
  Photobooth` (bila ada template aktif, dipilih `isActive` lebih dulu), `User
  view`, `Log out`. Tab aktif memakai sliding marker `NavTab` (`layoutId`
  bersama per layout). Footer `AdminLayout` menampilkan jumlah template dan
  foto nyata dari API (`GET /api/admin/templates` dan `GET /api/photos`), tanpa
  badge angka di nav.
- **Loading, dialog, 404**: fallback lazy route memakai `LoadingPage` dengan
  `BrandLoader` (symbol + garis 7 tick, `role="status"`); aksi async memakai
  label loading dan anti double submit, upload memakai `BrandLoader inline`.
  `ConfirmDialog` berada di `z-[80]` (di atas modal galeri `z-[70]`),
  `rounded-brand`, `max-h-[calc(100dvh-2rem)]` scroll, fokus awal ke Cancel,
  tombol close X, Escape/backdrop menutup kecuali `busy`, tombol full-width
  bertumpuk di HP dan sejajar di desktop. Route `*` menampilkan halaman 404.
- **Data global**: `useAppStore` (Zustand) menyimpan sesi auth nyata (`user`,
  `token`, `authStatus`) dengan `Remember me` memilih `localStorage` atau
  `sessionStorage`, preferensi mute, dan `toast`. Semua data template, user
  admin, dan foto berasal dari API server lewat React Query (`queryKeys`),
  bukan store mock; cache dibersihkan saat login/logout/ganti akun.

## Peta Route

| Route | Akses | Ringkasan |
| --- | --- | --- |
| `/` | Publik | Landing marketing dan entry ke auth/app |
| `/login`, `/register` | Guest | Auth; user yang sudah login diarahkan sesuai role |
| `/templates`, `/gallery` | Login | Belanja template dan galeri pribadi |
| `/photobooth/:templateId` | Login | Sesi kamera → pilih → tata → preview → simpan |
| `/admin`, `/admin/templates*`, `/admin/users*`, `/admin/photos` | Admin | Manajemen template, user, dan foto admin |
| `*` | Publik | 404 |

### `/` — Landing

- **Tujuan**: Menyapa pengunjung, menjelaskan ritual Kalamora, dan mengarahkan
  ke registrasi/login atau app sesuai sesi.
- **Audiens/akses**: Publik; guest melihat `Log in` + `Create account`, user
  login melihat `Open app` ke `/templates`, admin melihat `Open app` ke
  `/admin/templates`.
- **Urutan konten**: skip link → header sticky → hero (headline
  `A pause, turned into a photo.`, subcopy, CTA `Start a session` + `See how
  it works`, meta singkat, kamera hero dengan 3 callout) → `The pause` (`Kala is
  time. Mora is the pause.`) → `How it works` (4 langkah) → `Why Kalamora`
  (panel inverse dengan grid lines, spesifikasi layout/shot/privacy/download)
  → `PhotostripPreview` → `ClosingCta` → footer (Explore, Account, Keep).
- **Aksi utama**: `Start a session` ke `/register` untuk guest atau ke app
  untuk user login; anchor header menuju `#the-pause`, `#how-it-works`,
  `#why-kalamora`; `Log in` / `Create account`.
- **State**: statis tanpa loading data; fallback lazy route `LoadingPage`;
  tidak ada empty/error data. Reduced motion mematikan reveal, tilt, dan drawer
  slide.
- **Komponen/motif**: `SplitReveal`, stagger hero OSS, `Reveal`/`Stagger`,
  `GridLines`, `TechnicalOrbit`, `BrandLogo`, `Curtains Iris` untuk link
  auth, gambar kamera WebP/PNG.
- **Responsif**: 360/390 — satu kolom, hero center, CTA full-width, nav jadi
  drawer hamburger, callout kamera disembunyikan; 768 — nav desktop tampil,
  grid konten melebar; 1280 — layout multi-kolom, kamera hero besar dengan
  callout kiri/kanan.
- **Data**: hanya status sesi `user`; tidak membaca template/foto.

### `/login` — Sign in

- **Tujuan**: Masuk ke akun terdaftar dan lanjut ke halaman sesuai role.
- **Audiens/akses**: Guest; user yang sudah login langsung `Navigate` ke
  `/templates` atau `/admin/templates`.
- **Urutan konten**: header logo → panel kiri inverse berisi brand, copy
  singkat, dan metrik → panel kanan form `Sign in` (username, password dengan
  tombol peek, `Remember me on this device`, tombol `Sign in`, link ke
  `/register`) → catatan akun/kredensial yang tersedia di halaman.
- **Aksi utama**: submit login; toggle tampil/sembunyikan password; link
  `Create account`; `Back to home`.
- **State**: tombol `Signing in…` + `aria-busy`; field `Password` memakai
  `PasswordField` dengan tombol show/hide (ikon mata buka/tutup, `aria-label`
  English `Show password`/`Hide password`, `aria-pressed`, target ≥44px,
  `type=password`/`text`, `autocomplete="current-password"`); error field
  `fieldErrors.password` tampil dengan `aria-invalid`/`aria-describedby`;
  error validasi kosong (`Username and password are required.`), error
  kredensial (`Incorrect username or password.`) via `role="alert"`; tidak ada
  password rules di login; sukses redirect sesuai role. Saat bootstrap token
  (`GET /api/auth/me`) berjalan, `LoadingPage` tampil.
- **Komponen/motif**: `PasswordField`, `SplitReveal`, `Reveal`, `GridLines`,
  `Curtains Iris` saat datang dari landing, tombol pill.
- **Responsif**: 360/390 — panel ditumpuk satu kolom, input dan tombol
  full-width; 768 — tetap satu kolom dengan padding lebih lega; 1280 — grid
  12 kolom dengan panel brand dan form berdampingan.
- **Data**: akun dari server (`POST /api/auth/login`), sesi `{ user, token }`
  ditulis ke `localStorage` bila `remember` dicentang, selain itu
  `sessionStorage`; role user diarahkan ke `/templates`, admin ke
  `/admin/templates`.

### `/register` — Create account

- **Tujuan**: Membuat akun user baru lalu langsung masuk ke `/templates`.
- **Audiens/akses**: Guest; user login diarahkan sesuai role.
- **Urutan konten**: header logo → panel kiri form `Create account` (username,
  email, password, checklist 4 aturan password: minimal 8 karakter, minimal
  satu huruf, minimal satu angka, minimal satu simbol non-spasi, confirm
  password, tombol submit) → link `Sign in` → panel kanan inverse `A private
  shelf for your sessions.` berisi langkah dan grid frame dekoratif. Field
  `Password` dan `Confirm password` memakai `autocomplete="new-password"` dan
  masing-masing punya tombol peek/show-hide password (ikon mata buka/tutup,
  `aria-label` English, `aria-pressed`, target ≥44px).
- **Aksi utama**: submit registrasi; tombol submit tetap bisa diklik untuk
  memunculkan validasi; link `Sign in` ke `/login`.
- **State**: validasi inline per field (username minimal 3 karakter, email,
  password memenuhi `passwordMeetsPolicy` termasuk guard tersembunyi maksimal
  72 byte UTF-8 yang tetap divalidasi di `passwordChecks` tetapi tidak
  ditampilkan di checklist UI, konfirmasi harus sama dengan password, username
  sudah dipakai) dan error umum; mismatch menampilkan `Passwords do not match.`
  di field Confirm password tanpa mengirim request API dan tanpa menghapus input,
  error hilang saat password atau confirm diedit; nilai confirm tidak dikirim ke
  server; checklist tetap `aria-live`; tombol `Creating account…`/`aria-busy`;
  sukses membuat user role `user` dan redirect ke `/templates`.
- **Komponen/motif**: `PasswordField`, `PasswordRules`, `SplitReveal`,
  `Reveal`, `GridLines`, daftar cek bernomor mono, tombol pill.
- **Responsif**: 360/390 — satu kolom, field dan tombol full-width; 768 — form
  nyaman dengan panel aside di bawah; 1280 — grid 12 kolom form + aside.
- **Data**: `POST /api/auth/register`; email diisi; password dikirim ke server
  tanpa nilai confirm; sukses menyimpan sesi dan mengarahkan ke `/templates`.

### `/templates` — Gallery: Carousel

- **Tujuan**: Menampilkan template aktif sebagai carousel horizontal infinite
  dengan peek slide sebelum/sesudah, lalu memulai sesi photobooth dari slide
  aktif.
- **Audiens/akses**: Login (`RequireAuth`, boleh user maupun admin sebagai
  `User view`); shell `UserLayout`.
- **Urutan konten**: header sticky + nav `Templates`/`Gallery` → header
  ringkas `Hi, {username}.` + copy English singkat (`A pause, turned into a
  photo. Pick a template, then start a photobooth session.`) → carousel
  full-width mengikuti container utama (`w-full`, sejajar header/navbar) dengan
  header `Active templates` + jumlah template ringkas → track horizontal: slide
  aktif di tengah, slide sebelumnya dan
  sesudahnya tampil sebagian sebagai peek di kiri-kanan (lebih kecil `scale-95`
  dan redup `opacity-60`, flat tanpa blur/shadow/gradient; untuk 1 template
  hanya satu slide tanpa tetangga; untuk 2 template kedua sisi peek
  menampilkan template lainnya) → tombol `Previous template`/`Next template`
  (ikon + teks desktop, `aria-label` English, target ≥44px, selalu aktif saat
  `count > 1`) → panel detail di bawah gambar mengikuti slide aktif: nama
  template, meta `{slotCount} slots · {shotCount} shots`, dan CTA
  `Start photobooth` ke `/photobooth/:id` (full-width mobile, sejajar kanan
  desktop); panel detail juga full-width sejajar container → empty state
  `No active templates yet.` bila tidak ada template.
- **Aksi utama**: swipe/drag horizontal untuk pindah slide; slide loop
  infinite (next dari terakhir kembali ke pertama, prev dari pertama kembali
  ke terakhir) lewat tombol prev/next, drag mouse, swipe touch native
  scroll-snap, dan keyboard `ArrowLeft`/`ArrowRight` saat fokus di track.
  Track memakai `role="region"`, `aria-roledescription="carousel"`, label
  English, `tabIndex=0`, dan 5 salinan loop untuk transisi mulus; posisi
  dinormalisasi diam-diam setelah scroll selesai sehingga tidak ada lompatan
  visual maupun race saat klik beruntun. Slide nonaktif `aria-hidden` dan tidak
  memiliki elemen fokusable; tidak ada indicator bernomor/dot maupun counter
  `01 / 02`.
- **State**: `BrandLoader`; error API Inggris + `Retry`; empty state
  `No active templates yet.`; transisi panel detail memakai `AnimatePresence`
  fade/slide; `prefers-reduced-motion` mematikan durasi animasi dan memakai
  scroll `auto`. Drag mouse mematikan native image drag (`draggable=false` dan
  `onDragStart` preventDefault), memakai pointer capture, menonaktifkan snap
  sementara agar `scrollLeft` benar-benar bergerak, lalu snap kembali ke slide
  target; CTA berada di luar track sehingga drag tidak memicu klik.
- **Komponen/motif**: track horizontal native scroll-snap dengan padding
  center + clone loop, pointer drag mouse, `motion` untuk transisi detail,
  `TemplateFrame` ratio-safe `frameAspect 4/5` `object-contain`,
  `SplitReveal`, `GridLines`, `BrandLogo`; scrollbar track disembunyikan tanpa
  overflow horizontal halaman.
- **Responsif**: 360/390 — header dipadatkan, slide aktif ±200–220px dengan
  peek ±45–55px di kedua sisi, tombol 44px, detail + CTA full-width; target CTA
  bottom < 800 pada 360×800; 768 — slide lebih besar dengan peek; 1280×900 —
  carousel dan panel detail full-width mengikuti container utama (±1104px di
  dalam `max-w-6xl px-6`), slide aktif ±320px di tengah dengan peek tetangga
  jelas di kiri/kanan, CTA bottom < 900 tanpa scroll halaman.
- **Data API**: `GET /api/templates` (template aktif) lewat React Query
  `templates.active`; gambar template memakai `imageUrl` server.

### `/photobooth/:templateId` — Sesi photobooth

- **Tujuan**: Menjalankan sesi foto nyata dengan kamera perangkat, menyusun hasil di canvas sesuai template, lalu mengunggah JPEG final ke `POST /api/photos`.
- **Audiens/akses**: Login; template tidak ditemukan menampilkan `Template not found.` + tombol kembali; template nonaktif (`isActive=false`, mis. dibuka admin lewat Try) menampilkan penghalang `This template is inactive` dengan penjelasan, tombol `Edit template` ke `/admin/templates/:id/edit`, dan `Back` ke `/admin/templates` (admin) atau `/templates` (user); kamera tidak diminta. Admin memakai `backTo` `/admin/templates`, user `/templates`.
- **Urutan konten & state layar**:
  1. `summary` — nama template, spesifikasi slot, shots `min(2 × slot, 10)`, countdown 5 detik, gap 2 detik, `No retake`, preview template, tombol `Start session`. Izin kamera `getUserMedia` baru diminta saat tombol ditekan (default depan, switch depan/belakang). Error kamera English untuk izin ditolak, kamera tidak ditemukan, kamera dipakai app lain, `mediaDevices`/secure context tidak tersedia, beserta tombol `Retry`.
  2. `shoot` — live preview `<video muted playsInline autoPlay>` (bukan kamera dummy), countdown 5 detik tiap shot, flash singkat (kecuali reduced motion), gap 2 detik dengan thumbnail shot asli, indikator progres shot, label kamera, status `aria-live`. Tiap jepretan diambil dari video ke canvas → JPEG Blob (sisi terpanjang maks 1280px, kualitas 0.9) + object URL; track kamera dihentikan saat pindah fase, error, restart, unmount; object URL di-revoke saat reset/unmount. Error kamera di shoot menampilkan pesan + `Retry`, countdown dijeda.
  3. `select` — grid hasil foto asli; pilih tepat sejumlah slot, status `Selected x of y`; `Arrange slots` aktif hanya saat jumlah pas. Tidak ada retake.
  4. `place` — tap foto lalu tap slot; penghitung `Filled x of y`; tap slot terisi membuka panel **Adjust photo** di atas foto asli: drag/pan di dalam slot (mouse dan touch, termasuk pada zoom 100% bila foto lebih lebar/tinggi dari slot), slider zoom 1×–3×, tombol `−`/`+`, `Reset`, `Done`, `Remove from slot`; clamp offset memakai aspect aktual tiap shot (`width`/`height` dari capture) dan preview/eject/komposisi canvas memakai cover + transform yang sama; lanjut hanya saat semua slot terisi.
  5. `eject` — komposisi final dibangun di canvas `template.width × template.height`: background `template.imageUrl` (CORS) lalu tiap slot clip + gambar cover dengan transform `offsetX/offsetY/scale`; ekspor JPEG 0.9 (fallback 0.8/0.7 bila >5 MB). Komposisi + upload `POST /api/photos` multipart (`image` JPEG final, `templateId`, `clientRequestId` unik per komposisi yang dipakai ulang saat Retry) berjalan paralel dengan animasi eject 2200ms (`RESULT_EJECT_MS`); durasi efektif `max(2200ms, request)`. Reduced motion menampilkan panel statis `Saving your photo…` tanpa animasi eject. Bila background gagal dimuat, tidak ada upload dan tampil error English + `Retry`.
  6. `preview` — `Session result`, gambar hasil dari `photo.imageUrl` server, info template/slots/dimensi/expiry, tombol `Open gallery` (`/gallery`), `Download` (fetch `downloadUrl` tanpa Authorization ke ImageKit setelah validasi scheme `https:` atau `http:` localhost → blob → object URL + anchor `download` dengan `fileName`, tanpa tab baru; state `Preparing download…` + `aria-busy`; URL tidak valid menampilkan toast `This download link is not available.`, kegagalan jaringan menampilkan `Could not download the photo. Please try again.`), dan `Take another` (reset bersih ke `summary`). Foto sudah tersimpan, tidak ada `Save to gallery` mock.
  7. `error` — gagal komposisi/upload menampilkan pesan English sesuai error (template terhapus `Template is no longer available` + `Back to templates` ke `/templates`; 413/422/502/401/network/error background); tombol `Retry` memakai ulang Blob final dan `clientRequestId` yang sama tanpa capture ulang (atau mengulang komposisi bila background gagal, lalu membuat ID baru saat komposisi berhasil) dan `Back`.
- **Aksi utama**: start, izin kamera, switch kamera, mute, pilih foto, tempatkan/atur foto, lanjut, retry upload, unduh, buka galeri, ulangi sesi.
- **State**: template hilang/nonaktif; tombol lanjut/Retry disabled saat proses; error kamera/komposisi/upload English; loading aksi lokal; setelah sukses query `photos.own` dan `admin.photos` diinvalidasi.
- **Komponen/motif**: shell inverse gelap, `TemplateArt`/`TemplateFrame` dengan foto nyata, live `<video>`, `slot-snap`, `count-tick`, animasi eject, `motion` stage transition, audio tick/shutter/save (unlock setelah start), `GridLines`, focus/status aksesibel. Struktur dipecah ke `pages/PhotoboothPage.tsx` (orchestrator) + `pages/photobooth/` (`SessionHeader`, `SessionSummary`, `CaptureStage`, `SelectStage`, `PlaceStage` + `AdjustPhotoPanel`, `EjectStage`, `ResultStage`, `UploadErrorStage`, `InactiveBarrier`, `TemplateStates`, `Shell`, hook `useCameraStream`/`useCaptureSequence`).
- **Responsif**: 360/390 — semua stage satu kolom, grid pilih 2 kolom, kontrol adjust bertumpuk, tombol full-width; 768 — grid pilih 3 kolom, area tata slot berdampingan; 1280 — grid pilih 4 kolom, summary/preview 12 kolom, area slot + panel adjust lega.
- **Data nyata**: template + slot dari API (`GET /api/templates` atau `/api/admin/templates`); foto sementara `PhotoShot` (Blob + object URL) di memori; hasil final diunggah ke server/ImageKit dan tersimpan 30 hari; tidak ada `DummyPhoto` untuk sesi nyata.

### `/gallery` — Galeri pribadi

- **Tujuan**: Melihat, mengunduh, dan menghapus hasil sesi milik user login.
- **Audiens/akses**: Login; shell `UserLayout`; hanya foto milik user login dari
  API (`GET /api/photos`, belum expired).
- **Urutan konten**: header sticky + nav → header `Gallery` dengan jumlah foto
  dari `meta.total` dan copy 30 hari → komponen bersama `PhotoGallery`: grid
  kartu foto (kartu **hanya preview clickable**, tanpa metadata/tombol di kartu;
  frame fixed-aspect 4/5 dengan `<img>` `object-contain` memakai `imageUrl`
  server) → empty state `Your gallery is empty.` dengan CTA `Pick a template`
  ke `/templates` dan grid frame dekoratif.
- **Aksi utama**: klik kartu membuka `DetailModal` shared-layout (`layoutId`
  `gallery-photo-{id}`) z-70 di bawah `ConfirmDialog` z-80. Modal desktop `lg`
  (≥1024px) dua kolom: gambar besar `object-contain` di kiri dengan tinggi
  dibatasi viewport (`max-h-[calc(100dvh-5rem)]`) dan kolom kanan detail
  (`templateName`, `Saved` dari `createdAt`, `Storage` dari `expiresAt`) plus
  tombol `Close` di header serta action bar `Delete`/`Download` tetap
  terlihat; panel kanan scroll internal bila sempit. Mobile/tablet <lg satu
  kolom: gambar di atas `max-h-[55dvh]`, detail di bawah, action bar
  `Delete`/`Download` dua kolom full-width, close accessible, scroll hanya di
  dalam modal. Modal menangani focus trap Tab/Shift+Tab, restore fokus ke
  pemicu, Escape/backdrop close (kecuali saat dialog hapus aktif), scroll lock
  body, `aria-modal`/`aria-labelledby`/`aria-describedby`, dan reduced-motion.
  `Download` memakai blob `downloadUrl` ImageKit (toast English
  sukses/gagal); `Delete` membuka `ConfirmDialog` permanen di atas modal; saat
  busy modal terkunci, sukses menutup modal + toast.
- **State**: `BrandLoader` saat memuat; error Inggris + `Retry`; empty state di
  atas; hapus sukses menginvalidasi `queryKeys.photos.own` dan
  `queryKeys.admin.photos`; 404 menutup modal, refetch, dan toast jelas; error
  lain tetap di dialog (bisa `Retry`) plus toast; lazy route fallback
  `LoadingPage`.
- **Komponen/motif**: komponen bersama `PhotoGallery` + `DetailModal`, shared
  layout `motion`, `Stagger`, `SplitReveal`, `GridLines`, `ConfirmDialog` z-80
  di atas modal z-70, border 2px tegas tanpa shadow/blur/gradient.
- **Responsif**: 360/390/768 — grid 1 kolom lalu 2 kolom, modal stacked satu
  kolom tanpa overflow horizontal; 1280 — grid 3 kolom, modal dua kolom
  dengan gambar dan action bar terlihat tanpa scroll halaman.
- **Data API**: `GET /api/photos?page=&limit=100` dengan loop aman semua
  halaman; image/download dari ImageKit; hapus lewat `DELETE /api/photos/:id`
  (`204`); tidak ada SVG mock atau foto di store.

### `/admin` — Redirect

- **Tujuan**: Pintu masuk admin.
- **Audiens/akses**: Admin via `RequireAuth adminOnly`; non-admin diarahkan ke
  `/templates`, guest ke `/login`.
- **Perilaku**: langsung `<Navigate to="/admin/templates" replace />`; tanpa UI
  sendiri; loading mengikuti fallback lazy route.

### `/admin/templates` — Daftar template

- **Tujuan**: Mengelola semua template aktif/nonaktif dengan tampilan gallery
  ringkas (tidak scroll jauh).
- **Audiens/akses**: Admin; shell `AdminLayout`.
- **Urutan konten**: header sticky dengan tick strip + badge `Admin` → judul
  `Templates` + copy pengelolaan + tombol `Add template` → ringkasan compact
  satu baris mono (Total, Active, Inactive) → daftar `All templates` dengan
  hitungan hasil (`xx of yy templates`) → toolbar search input nama
  (case-insensitive) + filter status pill `All`/`Active`/`Inactive`
  (`aria-pressed`) → grid kartu compact 2 kolom mobile, 3 kolom sm, 4 kolom
  xl: frame fixed-aspect `4/5` `TemplateFrame` `object-contain`, badge status
  Active/Inactive di preview, nama singkat truncate (`title` berisi nama
  penuh) → empty state.
- **Aksi utama**: `Add template` ke `/admin/templates/new`; klik kartu membuka
  `DetailModal` shared (desktop `lg` dua kolom: preview kiri `object-contain`
  dengan tinggi dibatasi viewport, detail + aksi kanan; mobile stacked satu
  kolom, scroll di dalam modal). Detail berisi nama, status, jumlah `Slots`,
  `Shots`, `Updated` (`updatedAt`), tombol `Edit` ke
  `/admin/templates/:id/edit`, `Try` ke `/photobooth/:id`, dan `Delete` yang
  membuka `ConfirmDialog` permanen di atas modal; saat busy modal terkunci,
  batal kembali ke modal, sukses menutup modal + toast + menginvalidasi
  `admin.templates`, `templates.active`, dan `admin.photos`; error delete
  tampil English di ConfirmDialog.
- **State**: empty state `No templates yet.` dengan grid frame dan CTA `Create
  first template`; empty hasil filter `No matching templates.` dengan tombol
  `Clear filters`; loading lazy route; busy delete di dialog; error API Inggris
  + `Retry`; loading `BrandLoader`.
- **Komponen/motif**: `DetailModal`, `ConfirmDialog`, `TemplateFrame`,
  `SplitReveal`, `Reveal`/`Stagger`, `GridLines`, status badge, toolbar search
  dan filter pill aksesibel.
- **Responsif**: 360/390 — kartu 2 kolom compact, filter wrap; 768 — kartu 3
  kolom; 1280 — kartu 4 kolom; modal desktop dua kolom.
- **Data API**: `GET /api/admin/templates` lewat React Query; gambar memakai
  `imageUrl` server; delete lewat `DELETE /api/admin/templates/:id`.

### `/admin/templates/new` & `/admin/templates/:id/edit` — Editor template

- **Tujuan**: Membuat atau mengubah template, gambar, dan slot foto.
- **Audiens/akses**: Admin; route edit menampilkan `This template doesn’t
  exist.` + `Back to templates` bila id tidak ditemukan.
- **Urutan konten**: heading + tombol kembali → form nama (maks 60), upload gambar PNG/JPEG/WebP (maks 10MB, dimensi maks 4096 px per sisi divalidasi di client sebelum upload) dengan preview dan dimensi otomatis, toggle aktif → `SlotEditor` di atas preview gambar asli (drag/resize pointer+touch, tambah/hapus slot 1–6, ukuran minimal 14%, field angka x/y/w/h, deteksi overlap) → panel `Readiness` (gambar, nama, slot 1–6, tanpa overlap dengan detail ok/fail) → aksi `Save`, `Try template`, `Cancel`, dan `Delete template` (khusus edit, lewat `ConfirmDialog`).
- **Aksi utama**: upload gambar, atur slot, simpan template, coba langsung ke
  photobooth, batal, atau hapus.
- **State**: validasi Inggris (nama kosong, nama maks 60 karakter, tipe/ukuran
  file maks 10 MB, dimensi gambar maks 4096 px per sisi, file tidak valid,
  gambar tidak ada, slot harus 1–6, overlap) termasuk pemetaan error server
  `TEMPLATE_DIMENSIONS_TOO_LARGE`; upload memakai `BrandLoader
  inline` `Reading image`; `Save`/`Try`/`Delete` busy; toast sukses; template
  wajib gambar upload, tidak bisa disimpan tanpa gambar.
- **Komponen/motif**: `SlotEditor`, `TemplateBackground`/`TemplateFrame`,
  `BrandLoader`, `GridLines`, `ConfirmDialog`, tombol pill, badge readiness.
  Struktur dipecah ke `pages/admin/AdminTemplateEditorPage.tsx` +
  `pages/admin/template-editor/` (`constants`, `useTemplateImage`,
  `TemplateImageField`, `ReadinessPanel`).
- **Responsif**: 360/390 — form satu kolom, preview dan slot editor full-width,
  tombol aksi full-width bertumpuk; 768 — preview lebih besar dan field form
  rapi; 1280 — preview asli dan panel editor/readiness berdampingan.
- **Data API**: form/upload memakai API admin templates; gambar disimpan ke
  ImageKit dan template tersimpan di server; `Try` menyimpan dulu lalu navigasi
  ke photobooth.

### `/admin/users` — Daftar user

- **Tujuan**: Melihat akun terdaftar dari API admin.
- **Audiens/akses**: Admin; shell `AdminLayout`.
- **Urutan konten**: header sticky + badge `Admin` → judul `Users` + copy dan
  ringkasan jumlah admin/member → tabel/card daftar user: username link,
  email, role badge, joined (`createdAt` server).
- **Aksi utama**: klik username menuju `/admin/users/:username`.
- **State**: `BrandLoader` saat memuat semua halaman API; error Inggris + `Retry`;
  empty `No users yet.` bila kosong; tanpa aksi destruktif.
- **Komponen/motif**: `SplitReveal`, `Reveal`, `GridLines`, role badge, tabel
  dengan label mobile, link underline aksen.
- **Responsif**: 360/390 — tabel berubah jadi baris card bertumpuk dengan label
  field (`Username`, `Email`, `Role`, `Joined`) dan link target 44px;
  768 — tabel penuh dengan kolom nomor; 1280 — tabel lega dalam container
  `max-w-7xl`.
- **Data API**: `GET /api/admin/users?page=&limit=100` dengan loop aman semua
  halaman; total count dari `meta.total`; tanpa kolom jumlah foto mock.

### `/admin/users/:username` — Foto milik user

- **Tujuan**: Meninjau identitas user dan semua foto miliknya.
- **Audiens/akses**: Admin; username tidak ditemukan menampilkan `User not
  found.` + kembali ke Users.
- **Urutan konten**: tombol `Back to Users` → header `@username` + badge role,
  email, joined (`createdAt`), jumlah foto → grid `AdminPhotoCard` fixed-aspect
  `object-contain` dari `imageUrl` (nama/slug template, saved, expires, owner
  link) → empty state `No photos from this user yet.` dengan ikon
  `slot-frame.svg`.
- **Aksi utama**: kembali ke daftar user; link owner; tidak ada aksi
  destruktif.
- **State**: `BrandLoader`; error Inggris + `Retry`; `User not found.` + `Back
  to Users` bila username tidak ada; empty state.
- **Komponen/motif**: `SplitReveal`, `Reveal`/`Stagger`, `GridLines`,
  `AdminPhotoCard`, badge role.
- **Responsif**: 360/390 — header dan metadata satu kolom, kartu 1 kolom;
  768 — metadata 2 kolom, kartu 2 kolom; 1280 — kartu 3 kolom.
- **Data API**: `GET /api/admin/users` (cache yang sama) untuk lookup username
  case-insensitive, lalu `GET /api/admin/photos?page=&limit=100&userId=<id>`
  dengan loop aman semua halaman; `password_hash` tidak pernah ditampilkan.

### `/admin/photos` — Galeri pribadi admin

- **Tujuan**: Menampilkan hanya foto milik admin yang sedang login, dengan
  skema yang sama seperti `/gallery`.
- **Audiens/akses**: Admin; shell `AdminLayout`; hanya foto milik admin yang
  login dari API.
- **Urutan konten**: judul `My gallery` + copy 30 hari + jumlah foto →
  komponen bersama `PhotoGallery`: grid kartu preview clickable fixed-aspect
  `4/5` `object-contain` → empty state `No saved photos yet.` dengan ikon
  `slot-frame.svg` dan CTA `Try a template` ke `/admin/templates`.
- **Aksi utama**: klik kartu membuka `DetailModal` shared (desktop `lg` dua
  kolom kiri preview / kanan detail `templateName`, `Saved`, `Storage` + action
  bar; mobile/tablet stacked satu kolom dengan preview `max-h-[55dvh]` dan
  tombol `Delete`/`Download` dua kolom full-width); `Close` accessible, focus
  trap/restore, Escape/backdrop, scroll lock, reduced-motion, shared layout
  `layoutId` `admin-photo-{id}`; `Download` blob; `Delete` lewat
  `ConfirmDialog` permanen z-80 di atas modal z-70.
- **State**: `BrandLoader`; error Inggris + `Retry`; empty state dengan CTA;
  hapus sukses menutup modal + menginvalidasi `queryKeys.photos.own` dan
  `queryKeys.admin.photos`; 404 menutup modal + refetch + toast; error lain di
  dialog.
- **Komponen/motif**: `PhotoGallery` + `DetailModal` shared, `SplitReveal`,
  `Reveal`/`Stagger`, `GridLines`, `ConfirmDialog`; `AdminPhotoCard` tetap
  dipakai di `/admin/users/:username`, bukan di halaman ini.
- **Responsif**: 360/390/768 — grid 1/2 kolom, modal stacked tanpa overflow;
  1280 — grid 3 kolom, modal dua kolom.
- **Data API**: `GET /api/photos?page=&limit=100` dengan loop aman semua
  halaman; owner memakai sesi admin yang login; gambar `imageUrl` server,
  download `downloadUrl` ImageKit, hapus `DELETE /api/photos/:id`, dan jumlah
  footer memakai `meta.total`.

### `*` — 404

- **Tujuan**: Menangani alamat tidak dikenal dan mengarahkan kembali ke jalur
  utama.
- **Audiens/akses**: Publik; tidak memerlukan login.
- **Urutan konten**: header logo + label `Error · 404` → angka `404` besar,
  headline `Page not found.`, copy penjelasan, CTA `Back to home` dan (untuk
  guest) `Create an account` → ornamen `TechnicalOrbit` + label `Check the
  address` → footer tagline.
- **Aksi utama**: `Back to home` menuju `/login` untuk guest, `/templates` untuk
  user, `/admin/templates` untuk admin; `Create an account` ke `/register`.
- **State**: statis; `SplitReveal` saat mount; tanpa loading/error data.
- **Komponen/motif**: `SplitReveal`, `GridLines`, `TechnicalOrbit`,
  `BrandLogo`, tombol pill.
- **Responsif**: 360/390 — konten satu kolom, CTA full-width, orbit di bawah;
  768 — tetap satu kolom dengan spacing lebih besar; 1280 — grid 12 kolom teks
  kiri dan orbit kanan.
- **Data mock**: hanya membaca `user` untuk menentukan `homePath`.
