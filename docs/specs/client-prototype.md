# Spec: Kalamora Client Prototype (`client-prototype`)

- Status: siap dikerjakan, menunggu implementasi frontend
- Scope: prototipe desain interaktif client React dengan data dummy
- Bukan scope: integrasi API, kamera asli, upload nyata, edit AI

## Objective

Membuat prototipe client Kalamora yang bisa dinavigasi penuh di browser
memakai data dummy, supaya alur, layout, komponen, interaksi, dan penerapan
identitas **Instrumen Waktu** bisa dinilai sebelum disambungkan ke server.
Semua halaman harus nyaman di HP, termasuk halaman admin.

## Sumber Acuan Wajib

- Identitas visual: `docs/brand/kalamora-brand.md` (token warna terang/gelap,
  tipografi Instrument Sans + IBM Plex Mono, aturan logo, ikon, gerak, sonic,
  dan do/don't).
- Aset resmi: `assets/brand/kalamora/` (`logo/`, `app-icon/`, `icons/`,
  `graphics/`, `fonts/`). Salin yang diperlukan ke `client/` tanpa menggambar
  ulang; logo dan ikon memakai file SVG resmi, font di-self-host dari WOFF2
  yang tersedia.
- Produk/alur: lihat bagian alur di bawah. Kontrak API tidak dipanggil pada
  tahap ini.

## Tech Stack dan Batasan

- React 19 + Vite + TypeScript + Tailwind CSS 4, `react-router`, `zustand`
  (dan `@tanstack/react-query` yang sudah terpasang; tidak wajib dipakai bila
  tidak ada fetch).
- Jangan menambah dependency baru. Tidak ada library komponen UI.
- Jangan memanggil backend/API, jangan menambah request jaringan ke server.
  Semua data berasal dari fixture/mock store lokal.
- Jangan menyentuh `server/`, `docs/brand/`, `docs/specs/`, `assets/brand/`.
  Perubahan hanya di `client/`.
- Jangan commit/push.

## Bahasa Copy

Semua copy UI prototipe wajib berbahasa Inggris yang natural dan ringkas:
label, tombol, judul, pesan error/sukses, dialog, empty state, aria-label,
meta title/description, nama template dummy, dan notifikasi. Tidak boleh ada
sisa teks Indonesia di UI. Tagline brand ditampilkan dalam bahasa Inggris
(mis. “A pause, turned into a photo.”). Nama brand Kalamora dan istilah teknis
produk tetap seperti biasa.

## Alur dan Halaman

Route `/` adalah halaman publik yang bisa dibuka siapa saja, termasuk user
atau admin yang sudah login. Route user tetap dilindungi (belum login
diarahkan ke `/login`), user biasa diarahkan dari `/admin/*` ke `/templates`,
dan admin boleh membuka halaman user maupun admin.

### Redesign Visual Menyeluruh (Referensi `/referance/image.png`)

Semua halaman prototipe (landing, auth, templates, photobooth, gallery,
admin) wajib di-redesign agar tidak terasa flat/basi, memakai bahasa visual
referensi FOTARO di `/referance/image.png` yang disesuaikan dengan identitas
**Instrumen Waktu**:

- latar Ricotta Cream dengan garis grid/lingkaran teknis tipis dan motif
  tick/beat/slot-frame dari brand;
- tipografi display besar dan berani, label mono kecil, penomoran/indeks
  editorial, blok warna Prussian Blue dan Lobster Red yang lebih berani;
- kedalaman visual datang dari komposisi, lapisan blok, garis, dan aset 3D —
  BUKAN dari shadow lembut, glow, glassmorphism, atau gradient dekoratif
  (larangan AI-slop tetap berlaku);
- ritme tiap halaman berbeda, tidak semua halaman memakai pola card generik
  yang sama;
- tombol CTA utama memakai gaya FOTARO: latar merah dengan teks Ricotta
  Cream. Gunakan token turunan `accent-strong` yang kontrasnya lolos AA
  dengan cream (mis. `#C9271A`, 4,55:1); Lobster Red `#F03A2A` tetap untuk
  aksen grafis, tick, highlight, dan teks besar. Tombol sekunder memakai
  Prussian Blue/cream;
- tetap mobile-first, target sentuh ≥44px, kontras AA, dan tidak ada overflow.

### Landing Page Publik (`/`)

Route `/` menampilkan landing page publik yang menjelaskan Kalamora sebelum
user masuk ke login/register. User yang sudah login tetap bisa membuka `/`
dan melihat CTA yang menyesuaikan (“Open app” → `/templates` untuk user,
`/admin/templates` untuk admin); guest melihat CTA `Log in` dan
`Create account`.

Section wajib (semua copy English):
1. Header/nav: logo Kalamora, anchor `How it works`, `Why Kalamora`,
   `The pause`; tombol `Log in` dan `Create account` (atau `Open app` bila
   sudah login).
2. Hero: eyebrow kecil, headline besar “A pause, turned into a photo.”,
   subcopy singkat tentang Kala + Mora dan photobooth yang memberi jeda; CTA
   utama `Start a session` + link `See how it works`; **aset 3D kamera TLR**
   dari `assets/brand/kalamora/landing/` (gaya FOTARO, siluet
   `/referance/camera.png`, warna palet Kalamora), lingkaran/garis teknis di
   belakang, dan callout kecil berisi fakta produk (`5-second countdown`,
   `2-second pause`, `Private gallery · 30 days`).
3. Bagian “Kala + Mora”: penjelasan editorial singkat makna nama (waktu +
   jeda) dan janji merek.
4. `How it works`: 4 langkah bernomor dengan tick motif — pilih template,
   countdown 5s + pause 2s, pilih & tempatkan foto ke slot, simpan ke galeri
   pribadi 30 hari.
5. Specs/feature blocks berisi fakta nyata produk (jumlah jepretan
   `min(2×slot, 10)`, tanpa retake, template 1–6 slot, galeri 30 hari, admin
   template editor). Dilarang memakai testimoni, rating, atau angka statistik
   palsu.
6. Preview photostrip/hasil ilustratif dari aset template/dummy (boleh
   memakai komposisi brand), tanpa klaim foto user nyata.
7. CTA penutup “Take a pause.” dengan tombol register/login (atau Open app).
8. Footer lengkap: logo + tagline, kolom link (How it works, Log in, Create
   account), catatan privasi `Photos stay in your private gallery for 30
   days`, copyright Kalamora, tahun berjalan. Tanpa link sosial palsu.

### Peta Halaman (wajib sebelum/selama implementasi)

`frontend-engineer` wajib menulis `docs/design/kalamora-page-map.md` yang
merinci setiap route (`/`, `/login`, `/register`, `/templates`,
`/photobooth/:templateId`, `/gallery`, `/admin/templates`,
`/admin/templates/new`, `/admin/templates/:id/edit`, `/admin/users`,
`/admin/users/:username`, `/admin/photos`, 404): tujuan halaman, siapa yang
melihat, section/konten dari atas ke bawah, aksi utama, state
empty/loading/error, komponen brand yang dipakai, dan perilaku responsif.
Dokumen ini menjadi acuan implementasi redesign; jangan diedit oleh selain
FE pemiliknya.

### Auth (mock)

- `/login`: form username + password, checkbox **Remember me**.
  - Dicentang: sesi disimpan di `localStorage`.
  - Tidak dicentang: sesi disimpan di `sessionStorage`.
  - Sediakan akun demo (mis. user `rani` / admin `admin`) dan jalan pintas
    mengisi kredensial demo; validasi input dasar; pesan error jelas.
- `/register`: username, email, password dengan aturan kuat (min 8 karakter,
  ada huruf, angka, karakter spesial); setelah daftar langsung masuk sebagai
  user dummy.
- Logout menghapus sesi dan kembali ke `/login`.

### Halaman User

- `/templates`: sapaan, tagline “Jeda yang jadi foto.”, daftar kartu template
  aktif saja. Setiap kartu menampilkan preview background, nama template,
  jumlah slot, dan jumlah jepretan `min(2 × slot, 10)`; CTA mulai menuju
  `/photobooth/:templateId`.
- `/photobooth/:templateId`: prototype kamera **dummy** (tidak memanggil
  `getUserMedia`; tidak ada permintaan izin kamera nyata). Tahapan:
  1. Ringkasan sebelum mulai: preview template, aturan 5 detik hitung mundur,
     jeda 2 detik, jumlah jepretan, tanpa retake, kontrol suara.
  2. Pengambilan foto: countdown 5→1 dengan angka besar dan penanda waktu
     (ring/garis/tick sesuai brand), flash singkat saat capture, lalu fase
     **Jeda** 2 detik dengan thumbnail jepretan terakhir dan label `Jeda`;
     progres “Jepretan n dari N”; jumlah N = `min(2 × slot, 10)`; tidak ada
     tombol retake/pause yang mengubah aturan; kontrol ganti kamera
     depan/belakang boleh ada secara visual/dummy.
  3. Pemilihan foto: grid N jepretan dummy bernomor; user memilih tepat
     sejumlah slot; tombol lanjut nonaktif sampai jumlah tepat. Tap foto
     untuk memilih/membatalkan.
  4. Penempatan: tap foto lalu tap slot. Slot terisi menampilkan foto;
     tap slot terisi untuk mengosongkan/mengganti; semua slot wajib terisi
     sebelum lanjut.
  5. Pratinjau hasil: komposisi gambar template yang sudah diupload + foto
     dummy pada slot;
     tombol simpan menambahkan item ke galeri mock lalu arahkan ke
     `/gallery`. Sediakan tombol mulai ulang sesi.
- `/gallery`: daftar foto mock milik user (gabungan seed + hasil sesi).
  Setiap kartu menampilkan thumbnail, nama template, tanggal, sisa masa
  simpan, aksi Unduh (simulasi/unduh file dummy atau toast jelas) dan Hapus
  dengan dialog konfirmasi permanen (tidak bisa di-undo). Empty state khas
  brand.

### Halaman Admin

Admin memakai layout netral/rapat yang tetap memakai token brand, tanpa
kehilangan keterbacaan. Tersedia akses “Coba Photobooth” untuk mencoba
template/fitur.

- **Navigasi admin**: link “Gallery” diarahkan ke `/admin/photos` (galeri
  pribadi admin). Hapus tautan `/gallery` dan item duplikat “Foto/Galeri” dari
  nav admin. Akses ke halaman user (termasuk galeri pribadi admin) tetap lewat
  tombol “User view”.
- `/admin/templates`: daftar semua template termasuk nonaktif, status
  aktif/nonaktif, aksi edit dan hapus permanen (dengan konfirmasi), tombol
  tambah template. Setelah template dihapus, template hilang dari daftar admin
  dan user; foto galeri lama tetap ada beserta snapshot nama template.
- `/admin/templates/new` dan `/admin/templates/:id/edit`: form nama, **upload
  file PNG template** lewat file input (preview memakai gambar asli yang
  diupload, tampilkan dimensi; ganti background juga lewat upload), toggle
  aktif, dan **editor slot**:
  - kotak-kotak slot di atas preview gambar template asli;
  - drag untuk memindah, handle resize untuk memperbesar/memperkecil,
    bekerja dengan pointermouse dan sentuh;
  - tambah/hapus slot, batas 1–6 slot, tidak boleh keluar kanvas; beri
    umpan balik bila overlap/keluar batas;
  - tampilkan koordinat/persentase atau input numerik sebagai pendamping;
  - simpan memperbarui mock store;
  - tombol **Delete template** dengan dialog konfirmasi permanen (foto user
    tidak ikut terhapus); setelah hapus, arahkan ke `/admin/templates`;
  - tombol **Try template** membuka photobooth memakai template tersebut,
    termasuk template nonaktif untuk admin.
- `/admin/users`: tabel/kartu user dummy: username, email, role, tanggal
  bergabung; tanpa password/hash. **Username adalah link** ke
  `/admin/users/:username` yang menampilkan identitas user + semua foto milik
  user tersebut (dengan empty state bila belum ada foto). Boleh memakai ulang
  tampilan kartu galeri admin dengan filter owner.
- `/admin/photos`: **galeri foto milik admin yang sedang login saja** (hasil
  admin memakai Try Photobooth/Try template). Bukan galeri semua user; foto
  user lain diakses lewat `/admin/users` → klik username →
  `/admin/users/:username`. Setiap kartu menampilkan snapshot template, tanggal
  simpan, dan masa berlaku. Bila admin belum pernah mencoba photobooth, tampil
  empty state yang mengarahkan ke Try template. Tanpa aksi hapus foto/user di
  sini.

### Lain-lain

- Route `*` menampilkan halaman 404 yang rapi dan jalan kembali.
- Navigasi antar halaman harus bekerja tanpa reload penuh bila memungkinkan
  (SPA).
- Admin punya route `/admin/users/:username` untuk daftar foto milik satu
  user; route ini berada di dalam AdminLayout dan dijaga role admin.
- `/gallery` tetap route user di UserLayout; admin tidak diarahkan ke sana
  dari navigasi admin.

## Data Dummy dan State

- **Tidak ada dummy background template.** Semua template wajib memakai file
  gambar yang diupload admin (PNG/JPEG/WebP); tidak ada pilihan background
  dummy (Arc/Line/Midnight/Ribbon) maupun fallback background buatan sendiri.
  Konsep `BackgroundKey`/dummy background dihapus dari tipe, komponen, dan
  store. Template tidak bisa disimpan tanpa gambar yang diupload.
- **Tidak ada seed template atau seed foto galeri.** Store mulai dengan
  `templates: []` dan `photos: []`; seed user tetap ada untuk login demo dan
  daftar user admin. Admin mengupload template pertama lewat editor, lalu
  template muncul di daftar admin/user dan bisa dicoba photobooth.
- Saat store kosong, tampilkan empty state yang benar di `/templates`,
  `/gallery`, `/admin/templates`, `/admin/photos`, dan halaman foto user.
- Admin dapat mengupload file PNG template dari komputer untuk membuat atau
  mengganti gambar template di prototipe; simpan sebagai data URL/blob lokal
  di memori (tidak perlu upload ke server).
- Hapus template bersifat permanen di mock store: template hilang dari list
  admin/user dan tidak bisa dipakai sesi baru; foto lama tetap menyimpan
  snapshot template (nama, slug, ukuran, gambar) dan tetap tampil di galeri.
- Foto dummy memakai placeholder visual buatan sendiri (bentuk/warna/label
  nomor), bukan URL eksternal/stok.
- State mock (sesi, galeri, template, user) cukup dikelola Zustand/local state
  dan tidak perlu bertahan setelah refresh kecuali sesi login sesuai
  Remember me. Jangan menyentuh API.

## Ui, Brand, dan Aksesibilitas

- Mobile-first 360–430 px; tetap layak di desktop/tablet. Admin nyaman di HP.
- Gunakan token warna dari panduan brand (surface/ink/accent dan varian
  terang/gelap); Lobster Red hanya untuk aksen/elemen grafis/teks besar,
  bukan body text atau teks tombol kecil. Jangan memakai warna di luar token.
- Font Instrument Sans + IBM Plex Mono dimuat lokal dari WOFF2; tidak ada
  font CDN saat runtime.
- Kamera memakai 100dvh dan safe-area; tombol penting dalam jangkauan jempol.
- Target sentuh minimal 44×44 px; label/aria untuk ikon; focus ring jelas;
  kontras teks memenuhi AA; state tidak hanya dibedakan warna.
- Gerak mengikuti brand (countdown linear/bertahap, flash singkat, transisi
  120–200 ms, tanpa bounce); hormati `prefers-reduced-motion`.
- Suara: Web Audio API untuk tick countdown 5→1 dan bunyi shutter sesuai
  panduan sonic brand; gunakan toggle mute yang jelas dan ingat pilihan user;
  audio baru aktif setelah gestur pertama (mulai sesi). Jeda 2 detik hening.

## AI Slop Audit (WAJIB setiap selesai membuat/mengubah prototipe)

Sebelum melapor selesai, frontend wajib mengaudit hasilnya dan memperbaiki
semua pelanggaran. Audit harus diperlihatkan buktinya di laporan akhir.

Yang dilarang (harus nol pelanggaran):
- `box-shadow`, `drop-shadow`, glow, `blur`, `backdrop-filter`,
  glassmorphism, gradient dekoratif (linear/radial/conic) di UI maupun aset
  buatan FE.
- Warna di luar token brand, campuran palet random, purple-gradient, atau
  estetika cream generik di luar token yang disetujui.
- Radius default besar/pill untuk kartu/tombol kecuali aturan brand
  mengizinkannya; border/permukaan yang tidak konsisten dengan panduan.
- Emoji sebagai ikon, ikon campuran gaya, stok foto/AI imagery, gambar
  eksternal, fake testimonial/statistik, badge tanpa fungsi.
- Copy AI generik (“Elevate”, “Seamless”, “Unlock”, “Supercharge”, “Revolusi”,
  “Tingkatkan pengalaman”, kalimat puitis kosong) atau placeholder
  `Lorem ipsum` / teks bahasa Inggris liar di UI Indonesia.
- Layout bento generik tanpa hierarki, whitespace berlebihan tanpa alasan,
  animasi berat yang tidak mendukung makna waktu/jeda.
- Pelanggaran aksesibilitas: kontras rendah, tombol tanpa label, overflow
  horizontal di HP, target sentuh terlalu kecil.

Bukti audit yang wajib dilaporkan:
- hasil grep `box-shadow`, `drop-shadow`, `blur`, `gradient`,
  `backdrop-filter`, `rounded-full`/radius besar, hex/color di luar token di
  `client/src/` dan CSS;
- hasil pengecekan overflow dan tampilan minimal pada 360, 390, 768, 1280 px;
- daftar pelanggaran yang ditemukan beserta perbaikannya (atau “0 pelanggaran”
  dengan bukti command yang dijalankan).

## Acceptance Criteria

- Semua route di atas dapat dinavigasi dengan data dummy; tidak ada request
  ke backend/API dan tidak ada gambar/font dari CDN saat runtime.
- Aturan produk sesuai: jumlah jepretan `min(2×slot,10)`, countdown 5 detik,
  jeda 2 detik, tanpa retake, pilih tepat sejumlah slot, tap foto lalu tap
  slot, simpan masuk galeri mock, hapus dengan konfirmasi permanen.
- Remember me: checked disimpan di localStorage, unchecked di sessionStorage;
  perilaku bertahan/dibersihkan sesuai pilihan.
- Admin dapat mengelola template termasuk upload PNG template untuk
  preview/background (gambar wajib, tanpa dummy background), drag/resize slot
  dengan pointermouse dan sentuh (1–6 slot), menghapus template dengan
  konfirmasi permanen (foto user + snapshot tetap), dan membuka “Try
  template / Try Photobooth” memakai template tersebut.
- Navigasi admin “Gallery” menuju `/admin/photos`; tidak ada tautan admin ke
  `/gallery`; `/admin/photos` hanya menampilkan foto milik admin yang login
  (foto user lain tidak muncul di sana); klik username di `/admin/users`
  membuka `/admin/users/:username` berisi semua foto milik user itu.
- Semua copy UI berbahasa Inggris; tidak ada sisa teks Indonesia di UI.
- Aset brand resmi (logo, ikon, font, token) terpasang; tidak ada aset brand
  yang digambar ulang secara asal.
- `npm run build` dan `npm run lint` lulus.
- Laporan AI slop audit lengkap dengan bukti; 0 pelanggaran tersisa.
- Tidak ada perubahan di luar `client/`; tidak ada commit/push.
- Landing page publik `/` tampil untuk guest dan user terautentikasi; seluruh
  section + footer di atas ada, CTA menyesuaikan status login, dan aset 3D
  kamera dari `assets/brand/kalamora/landing/` terpasang dengan ukuran
  responsif.
- Semua halaman memakai redesign visual referensi FOTARO + brand Instrumen
  Waktu (grid/garis, tipografi besar, blok biru/merah, motif tick) dan tidak
  ada shadow/blur/glassmorphism/gradient dekoratif.
- Tombol CTA utama memakai merah accessible (`accent-strong` dengan teks
  cream, kontras ≥4.5:1); Lobster Red murni hanya untuk aksen/teks besar.
- `docs/design/kalamora-page-map.md` ada dan mencakup seluruh route di atas
  dengan section, aksi, state, dan catatan responsif.

## Revisi Pass Akhir (Motion, Copy, Polaroid Eject, Konsistensi)

Keputusan user terbaru yang menggantikan bagian sebelumnya bila bertentangan:

- **Motion library**: gunakan `motion` (Motion for React) + `lenis` di client
  (dependency ini disetujui user). Terapkan pola motion.dev/examples: varian
  entrance/stagger untuk teks & section, scroll reveal, hover/tap tombol,
  transisi form/dialog/toast/page, parallax kamera ringan, countdown/pause
  motion, Lenis smooth scroll. Semua motion wajib menghormati
  `prefers-reduced-motion`; jangan menambah library animasi lain.
- **Hero landing**: satu hero section besar centered seperti referensi FOTARO
  (judul, subcopy, CTA, meta di tengah; kamera 3D besar di tengah-bawah dengan
  orbit teknis + callout). Tidak boleh terlihat seperti layout grid dua kolom.
- **Eyebrow dihapus total**: semua label kecil/kicker/mono di atas heading
  atau di atas judul kartu (termasuk variasi `Kala/Mora/Kalamora`, nomor
  `01/02/03`, `Session 01`, label dekoratif lain) dihapus; hanya label
  fungsional (status, field, metadata, navigasi) yang boleh tersisa.
- **Button konsisten**: semua halaman memakai gaya tombol rounded/pill yang
  sama dengan landing page (samakan lewat class/komponen `.btn` global).
- **Copy lebih menjual**: hero/landing/spec tidak menonjolkan “5-second
  countdown” dan “2-second pause”. Ganti fokus ke manfaat: galeri pribadi
  30 hari yang bisa diunduh, banyak pilihan template (1–6 slot, gaya
  beragam), cocok untuk momen dengan kerabat/orang terdekat. Detail teknis
  countdown boleh tetap dijelaskan singkat di How it works, bukan sebagai
  selling point utama. Jangan pernah menampilkan detail implementasi internal
  (mis. “Admins upload a PNG, JPEG, or WebP background and lay out the slots”,
  nama format file, panel admin, atau mekanisme slot admin) di landing page
  publik; ganti dengan manfaat untuk pengguna seperti variasi template,
  hasil yang bisa diunduh, dan galeri pribadi.
- **Navbar admin**: hapus nomor `01/02/03` dan badge angka hitungan dari
  navigasi admin; gunakan label jelas (Templates, Users, Gallery, Try
  Photobooth, User view) tanpa angka yang membingungkan.
- **Aset 3D baru**: hero memakai kamera Polaroid-style dari
  `referance/polaroid.png` (versi brand, tanpa teks/merek) dan animasi eject
  memakai kamera depan dari `referance/polaroid-2.png`; aset disimpan di
  `assets/brand/kalamora/landing/` (`camera-hero*`, `camera-front*`).
- **Animasi eject hasil photobooth**: setelah user selesai menempatkan foto
  dan sebelum preview hasil ditampilkan, tampilkan fase loading “foto keluar
  dari polaroid”: kamera depan (`camera-front`) dengan strip foto final
  (berbingkai putih) meluncur keluar dari slot film di bawahnya, terlihat
  seperti referensi GIF; durasi animasi = durasi loading/eject (gunakan satu
  konstanta durasi yang sama untuk timer JS dan animasi CSS/motion). Setelah
  selesai, baru tampilkan preview hasil. Pada `prefers-reduced-motion`, lewati
  animasi dan tampilkan hasil (dengan loading singkat/instan).

- **Pass motion lanjutan (Motion+ style)**:
  - **Mobile header**: di breakpoint mobile, navigasi landing dan tombol
    auth (`Log in`/`Create account` atau `Open app`) masuk ke menu
    hamburger/drawer yang bisa dibuka-tutup (aria-expanded, tutup saat link
    diklik/Escape, target sentuh ≥44px). Desktop tetap menampilkan nav + CTA
    inline.
  - **Split text mask reveal**: heading utama landing/section memakai reveal
    per kata/baris dengan mask `overflow: hidden` + stagger naik dari bawah
    memakai `motion/react` (padanan komponen Motion+ SplitReveal/Split Text
    Mask Reveal). Reduced-motion langsung tampil.
  - **OSS Hero entrance**: elemen hero (judul, subcopy, CTA, meta, callout,
    kamera) masuk berurutan dengan spring/stagger khas OSS Hero; hanya sekali
    saat mount, tidak menghalangi interaksi.
  - **Curtains page transition**: pilih **Curtains: Iris (from click)** untuk
    navigasi internal (minimal dari landing ke login/register/app). Overlay
    fixed `clip-path: circle()` tumbuh dari titik klik menutupi viewport,
    route swap saat tertutup, lalu reveal mengecil; hormati reduced-motion;
    jangan ganggu anchor hash, form, drag slot, dan tombol back. Padanan
    Motion+ dibuat sendiri dengan `motion/react` (tidak menambah paket
    berbayar).
  - **Magnetic filings**: kamera hero dan/atau tick-filings di sekitarnya
    bereaksi halus terhadap arah kursor (spring tilt/rotate/translate kecil
    mengikuti pointer, plus filings kecil yang berputar mengarah kursor).
    Hanya untuk pointer halus/desktop, tanpa layout shift, tidak aktif di
    touch, dan mati saat `prefers-reduced-motion`.

## Koreksi Pass Motion (Final)

- **Curtains: Iris** hanya untuk navigasi dari landing page (`/`) ke
  `/login` atau `/register`. Navigasi internal lain setelah login memakai
  router biasa tanpa curtain.
- **Header/navbar fixed di atas** (`sticky top-0` dengan latar solid dan
  z-index di atas konten) untuk landing, layout user, dan layout admin;
  anchor scroll/offset Lenis disesuaikan agar heading tidak tertutup header.
- **Navigasi setelah login sederhana**: hilangkan transisi halaman
  fade/slide berat setelah login; penanda halaman aktif di nav user/admin
  berupa underline/marker yang **sliding** halus antar tab (Motion layoutId).
- **OSS Hero** harus benar-benar terlihat sebagai staggered spring entrance
  hero saat mount (judul/split reveal, subcopy, CTA, meta, kamera/orbit,
  callout); durasi cukup terlihat namun tidak menghalangi interaksi.
- **Magnetic filings hanya pada objek kamera**: kamera tilt/rotate/translate
  spring mengikuti kursor di desktop/fine pointer; semua filings/tick kecil
  yang mengikuti kursor di background dihapus; background kembali sederhana
  (tanpa elemen yang bereaksi terhadap kursor).

## Adjust Foto & Gallery Layout

- **Adjust photo di Photobooth**: di tahap Place, user dapat men-tap slot
  yang sudah berisi foto untuk membuka kontrol adjust: drag/pan foto di dalam
  slot, zoom (slider + pinch di touch), tombol Reset dan Done. Tanpa rotasi.
  Transform disimpan per slot `{ offsetX, offsetY, scale }` (default cover
  tengah), dijepit agar foto selalu menutup penuh slot tanpa celah, dipakai
  konsisten di preview, hasil komposisi/eject, snapshot galeri, dan unduhan.
- **Template page — Gallery: Cards**: daftar template user memakai kartu
  stack/deck ala Motion Gallery: Cards (kartu aktif di depan, kartu lain
  bertumpuk di belakang, index bernomor yang bisa diklik, drag/swipe untuk
  pindah, panel info template aktif + CTA). Semua rasio template (portrait,
  landscape, square) ditampilkan dalam frame dengan rasio tetap dan gambar
  `object-contain` di atas latar netral sehingga tidak mengubah tinggi kartu
  atau merusak layout. Admin template list juga memakai frame preview fixed
  aspect `object-contain` agar kartu sejajar.
- **Gallery user — Modal: Shared layout**: grid kartu galeri dengan frame
  fixed aspect + `object-contain`; klik foto membuka modal overlay dengan
  animasi shared layout (`layoutId` via `motion/react`) dari kartu ke foto
  besar `object-contain`. Di modal ada tombol overlay untuk Delete (konfirmasi
  permanen via ConfirmDialog) dan Download, tombol close, klik backdrop/Escape
  menutup; kembali ke kartu dengan animasi shared layout. Reduced-motion
  tanpa animasi layout.

## Non-Goals

- Integrasi API, autentikasi nyata, upload file, ImageKit, dan kamera asli
  (`getUserMedia`).
- Edit foto AI, variasi foto, dan fitur sosial.
- PWA/offline, mode gelap penuh sebagai default, atau toggle bahasa
  (copy UI hanya bahasa Inggris).
