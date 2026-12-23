# Kalamora — Panduan Brand

Status: final, menunggu persetujuan user. Dokumen ini menjadi rujukan
identitas visual dan verbal Kalamora. Aset resmi berada di
`assets/brand/kalamora/`.

## 1. Identitas

### Nama dan makna

Kalamora adalah gabungan dua kata:

- **Kala** — waktu. Sesuatu yang terus berjalan: hitungan lima detik, masa
  galeri tiga puluh hari, urutan slot.
- **Mora** — jeda; satuan durasi bunyi terkecil. Di Kalamora, jeda bukan waktu
  menunggu, melainkan ruang yang sengaja disiapkan.

Gabungannya berarti **jeda di dalam waktu**. Janji internal brand:
*"Waktu terus berjalan. Kalamora menahannya sebentar, lalu melepaskannya dengan
rapi."*

Di teks berjalan, nama selalu ditulis **Kalamora** satu kata. Bentuk
**KALA MORA** hanya dipakai pada wordmark.

### Produk dan alur

Kalamora adalah web photobox mobile-first. Pengguna memilih template dengan
1–6 slot, mengikuti hitungan mundur 5 detik dan jeda 2 detik, lalu mendapat
jepretan sebanyak `min(2 × slot, 10)` tanpa retake. Setelah itu pengguna
memilih foto dengan mengetuk foto lalu mengetuk slot, dan hasilnya masuk galeri
pribadi selama 30 hari. Admin dapat mengedit slot template dan mencoba
photobooth.

### Positioning

Photobox yang memperlakukan sesi seperti partitur pendek: hitungan, jeda,
jepretan, dan nomor slot memakai bahasa visual yang sama. Terukur, tetapi tidak
dingin. Kalamora menjaga momen bersama kerabat dan orang terdekat, bukan
mengambil alih momen itu.

### Kepribadian

Tenang, cerdas, sedikit jenaka, hangat. Kalamora terasa seperti teman yang tahu
waktu sedang berjalan: singkat, jelas, tidak menyuruh-nyuruh, dan sesekali
bercanda tipis.

### Target

Orang yang mengabadikan momen bersama kerabat atau orang terdekat, biasanya
dari ponsel dan dalam suasana santai. Bahasa dan antarmuka tidak boleh
mengganggu kebersamaan mereka.

## 2. Voice & Tone

### Prinsip

- Pakai kalimat pendek dan kata kerja yang jelas.
- Beri tahu apa yang sedang terjadi dan apa yang bisa dilakukan berikutnya.
- Copy UI produk (landing, app, email transaksional, tombol, status) ditulis
  100% dalam bahasa Inggris. Master brand dan materi brand-level boleh
  berbahasa Indonesia.
- Untuk copy brand berbahasa Indonesia, pakai **"kalian"** atau **"kamu"**
  secara konsisten dalam satu konteks.
- Angka dan waktu selalu ditulis di mono tabular.
- Merah untuk aksen dan momen, bukan hiasan latar.
- Hindari nada menghakimi, panik, atau terlalu ceria. Jangan menambah klaim
  yang tidak ada di produk.

### Tagline

Tagline master brand (Indonesia):

> **Jeda yang jadi foto.**

Tagline UI produk (Inggris):

> **A pause, turned into a photo.**

Aturan pemakaian:

- `Jeda yang jadi foto.` adalah tagline master brand/asal untuk brand board,
  dokumen brand, dan materi brand-level berbahasa Indonesia. Tagline boleh
  berdiri sendiri tanpa wordmark, tetapi tidak digabung dengan wordmark menjadi
  satu logo baru.
- Copy UI produk memakai bahasa Inggris. Tagline yang tampil di UI (landing,
  app, footer, metadata) adalah `A pause, turned into a photo.` Tulis persis
  dengan kapitalisasi dan titik seperti di atas.
- Jangan memvariasikan atau menerjemahkan tagline di luar dua bentuk resmi
  tersebut: versi Indonesia untuk konteks brand, versi Inggris untuk konteks
  produk.
- Untuk kebutuhan ruang sempit, gunakan potongan pendukung berikut secara
  terpisah dan tidak sebagai tagline utama: "Tahan sebentar, jadi foto." /
  "Satu jeda, satu foto." / "Waktu berhenti sebentar."

### Contoh microcopy

Copy UI produk berbahasa Inggris:

| Konteks | Copy |
| --- | --- |
| Hitung mundur | "Ready? 5… 4… 3…" |
| Jeda | "Take a breath. Hold still for a second." |
| Selesai jepret | "8 shots done. Pick your favourites." |
| Izin kamera | "Allow camera access so Kalamora can take photos. You can revoke it anytime in your browser settings." |
| Galeri kosong | "No photos in your gallery yet. Your first session will appear here for 30 days." |
| Galeri terisi | "Saved to your private gallery for 30 days." |
| Tombol unduh | "Download photo" |
| Tombol hapus | "Delete photo" |
| Konfirmasi hapus | "Delete this photo from your gallery? This can't be undone." |
| Admin | "Template saved." |

Tombol memakai label pendek berisi kata kerja. Teks status tidak perlu memakai
tanda seru ganda atau huruf kapital semua, kecuali label fase di mono.

## 3. Warna

### Palet utama 60 / 30 / 10

| Peran | Nama | Hex | Porsi | Fungsi |
| --- | --- | --- | --- | --- |
| Surface | Ricotta Cream | `#F0E8D8` | 60% | Latar utama. Tenang, hangat, tidak putih steril. |
| Ink | Prussian Blue | `#1B3350` | 30% | Teks, struktur, bidang gelap. |
| Accent | Lobster Red | `#F03A2A` | 10% | Aksen momen: ketukan, flash, fokus, garis, angka besar. Bukan latar tombol CTA bertulisan cream. |
| Accent kuat | Red Strong | `#C9271A` | — | Turunan resmi Lobster Red untuk latar tombol CTA utama bertulisan cream. |

### Token semantik terang

| Token | Hex | Peran |
| --- | --- | --- |
| `--surface` | `#F0E8D8` | Latar utama (60%) |
| `--surface-raised` | `#E1DBCE` | Blok lembut |
| `--ink` | `#1B3350` | Teks utama (30%) |
| `--ink-muted` | `#46576B` | Teks sekunder |
| `--accent` | `#F03A2A` | Aksen grafis (10%) |
| `--accent-strong` | `#C9271A` | Latar tombol CTA utama bertulisan cream (AA) |
| `--border` | `#7B848D` | Batas UI |
| `--border-subtle` | `#D2CFC5` | Hairline dekoratif |
| `--focus` | `#F03A2A` | Ring fokus |
| `--danger` | `#A62A1E` | Status error |
| `--success` | `#2B5F48` | Status tersimpan |

### Token semantik gelap / inverse

| Token | Hex | Peran |
| --- | --- | --- |
| `--surface-inverse` | `#1B3350` | Latar gelap |
| `--surface-inverse-raised` | `#2C415B` | Blok di atas biru |
| `--ink-inverse` | `#F0E8D8` | Teks di atas biru |
| `--ink-inverse-muted` | `#C1C0BA` | Teks sekunder di atas biru |
| `--border-inverse` | `#7B848D` | Batas UI di atas biru |
| `--focus-inverse` | `#F03A2A` | Ring fokus di atas biru |
| `--danger-inverse` | `#F08070` | Error di atas biru |
| `--success-inverse` | `#9ED0B4` | Sukses di atas biru |

Nilai hex di atas adalah sumber kebenaran; jangan membuat turunan warna baru di
luar token ini.

### Kontras

| Pasangan | Rasio | Aturan |
| --- | --- | --- |
| Cream / Blue | 10,54:1 | Aman untuk teks dan UI. |
| Blue / Red | 3,27:1 | Hanya grafis dan teks besar. |
| Cream / Red | 3,23:1 | Hanya grafis, ikon dekoratif, dan teks besar minimal 24 px (atau 18,66 px bold). |
| Cream / Red Strong | 4,55:1 | Aman WCAG AA untuk tombol CTA utama dan teks kecil di atas merah. |
| Cream / White | 1,22:1 | Jangan dipakai untuk kontras. |

### Tombol CTA

CTA utama mengikuti referensi FOTARO: tombol merah dengan teks cream.

- Latar: `--accent-strong` `#C9271A`; teks: `--ink-inverse` `#F0E8D8`.
  Kontras 4,55:1, lolos WCAG AA untuk teks normal.
- Bentuk pill/rounded penuh, teks Instrument Sans semibold, tanpa shadow.
- Jangan memakai Lobster Red `--accent` `#F03A2A` sebagai latar tombol
  bertuliskan cream karena hanya 3,23:1.
- CTA sekunder: cream dengan border dan teks `--ink`, atau biru `--ink`
  dengan teks cream. Ring fokus memakai `--focus` dengan offset `--surface`
  2 px; di atas latar merah gunakan ring `--ink` dengan offset cream agar
  terlihat.
- Lobster Red tetap dipakai untuk aksen non-teks dan teks besar: ring fokus,
  garis, indikator, ikon dekoratif, angka besar, dan teks minimal 24 px (atau
  18,66 px bold) di atas cream.

### Aturan pakai

- Tombol utama memakai `--accent-strong` dengan teks cream sesuai aturan
  Tombol CTA di atas. Tombol sekunder memakai cream dengan garis atau teks
  biru.
- Lobster Red tidak boleh dipakai untuk body text, tombol kecil, atau latar
  tombol CTA bertulisan cream. Merah hanya untuk aksen grafis, ring fokus,
  status, dan teks besar minimal 24 px (atau 18,66 px bold).
- Merah dipakai pada momen tertentu saja: ketukan countdown, flash jepretan,
  ring fokus, garis aksen, dan angka besar. Jangan menjadikannya warna latar
  umum atau warna teks utama.
- Di atas biru, gunakan varian inverse. Jangan menaruh teks biru di atas biru
  atau merah sebagai latar teks.
- Status error/sukses memakai token `danger`/`success` sesuai latar, bukan
  merah terang untuk teks kecil.

## 4. Tipografi

Dua keluarga font, keduanya berlisensi SIL Open Font License 1.1 dan
di-self-host di `assets/brand/kalamora/fonts/`.

### Instrument Sans — display, judul, UI

- File: `InstrumentSans-latin-var.woff2` (variable, bobot 400–700).
- Grotesk berkarakter untuk display, judul, dan UI. Punya ketegangan halus di
  lengkung dan terminal, tetap terbaca di ukuran kecil.
- Fallback: `ui-sans-serif, system-ui, -apple-system, "Segoe UI", Roboto, sans-serif`.

### IBM Plex Mono — angka, waktu, metadata

- File: `IBM-Plex-Mono-400.woff2`, `IBM-Plex-Mono-500.woff2`,
  `IBM-Plex-Mono-600.woff2`.
- Mono humanis untuk countdown, jeda, jumlah jepretan, nomor slot, label fase,
  dan metadata galeri. Selalu pakai angka tabular.
- Fallback: `ui-monospace, "SFMono-Regular", Menlo, Consolas, monospace`.

### Skala

| Peran | Font | Ukuran / line-height | Bobot & catatan |
| --- | --- | --- | --- |
| Display | Instrument Sans | 40–64 / 0,95–1,0 | 600, tracking −0,04em |
| Heading | Instrument Sans | 24–32 / 1,1 | 600, tracking −0,02em |
| Body | Instrument Sans | 16 / 24 | 400, tracking 0 |
| UI | Instrument Sans | 14–16 / 20–24 | 500, label tombol jelas |
| Label fase | IBM Plex Mono | 11–12 / 16 | 500, uppercase, tracking 0,08–0,14em |
| Data / waktu | IBM Plex Mono | 14–96 / 1–1,4 | 500–600, tabular numerals |

Wordmark memakai Instrument Sans Bold. Jangan memakai font lain untuk display
atau angka.

## 5. Logo & Marka

### Konsep

Huruf K dibangun dari stem dan chevron yang dipisahkan celah selebar satu
ketuk. Celah itu jeda; bar merah di tengahnya satu ketukan. Wordmark **KALA
MORA** ditulis dengan Instrument Sans Bold; jarak antar-suku adalah satu ketuk
dengan blok merah sebagai penanda. Pada lockup horizontal, marka K Kalamora
menggantikan huruf K pertama wordmark sehingga terbaca **KALAMORA** satu kata.

Tanpa ikon kamera. Tanpa ikon pause literal. Tanpa swoosh, gradien, atau
bayangan.

### Varian file (`assets/brand/kalamora/logo/`)

Simbol:

- `kalamora-symbol-color.svg` — biru + merah.
- `kalamora-symbol-color-reverse.svg` — untuk latar biru.
- `kalamora-symbol-mono-blue.svg` — satu warna biru, tanpa tick merah.
- `kalamora-symbol-mono-cream.svg` — satu warna cream, tanpa tick merah.

Wordmark:

- `kalamora-wordmark-color.svg`
- `kalamora-wordmark-color-reverse.svg`
- `kalamora-wordmark-mono-blue.svg`
- `kalamora-wordmark-mono-cream.svg`

Lockup horizontal:

Lockup horizontal membaca **KALAMORA** sebagai satu kata: marka K Kalamora
menggantikan huruf K pertama wordmark, lalu diikuti glyph ALAMORA tanpa K
kedua. Marka diselaraskan dengan tinggi cap dan baseline ALAMORA; blok merah
tetap berada di antara A dan M. Semua varian lockup horizontal memakai
viewBox `0 0 1376 165`.

- `kalamora-lockup-horizontal-color.svg`
- `kalamora-lockup-horizontal-color-reverse.svg`
- `kalamora-lockup-horizontal-mono-blue.svg`
- `kalamora-lockup-horizontal-mono-cream.svg`

Lockup stacked:

- `kalamora-lockup-stacked-color.svg` — untuk ruang sempit.
- `kalamora-lockup-stacked-color-reverse.svg`
- `kalamora-lockup-stacked-mono-blue.svg`
- `kalamora-lockup-stacked-mono-cream.svg`

### Clear space dan ukuran minimum

- Ruang aman minimum di sekeliling logo: **1 ketuk** (satu unit celah marka).
- Lebar minimum lockup: **120 px**.
- Simbol diuji pada 48, 32, 24, dan 16 px. Gunakan varian mono untuk ukuran
  kecil dan favicon.
- App icon dan favicon tersedia di `assets/brand/kalamora/app-icon/`.

### Latar yang diizinkan

- Varian color di atas Ricotta Cream atau `surface-raised`.
- Varian color-reverse di atas Prussian Blue.
- Varian mono-blue di atas latar terang.
- Varian mono-cream di atas latar gelap.
- Jangan menempatkan varian color di atas biru tanpa versi reverse.

### Do

- Gunakan file SVG resmi tanpa mengubah proporsi.
- Beri ruang aman minimal 1 ketuk.
- Pilih varian sesuai latar dan ukuran.
- Pada ukuran 16–24 px, pakai simbol mono atau favicon/app icon.

### Don't

- Jangan menambah shadow, gradient, outline, glow, atau efek timbul.
- Jangan memutar, meregangkan, memotong, atau mengubah warna marka.
- Jangan memakai ikon kamera generik atau ikon pause literal sebagai logo.
- Jangan menggabungkan tagline ke dalam marka menjadi lockup baru.
- Jangan mengubah K menjadi huruf lain atau menutup celah jeda.
- Jangan menaruh marka K di depan wordmark KALAMORA lengkap hingga terbaca K ganda.
- Jangan memakai wordmark KALA MORA di dalam teks berjalan.

## 6. Ikon & Elemen Grafis

### Sistem ikon

Set ikon UI 24 × 24, stroke 2 px, round cap dan round join, memakai
`currentColor`. Bentuk mengikuti bahasa marka: tegas, lapang, tidak ramai. Tidak
ada bayangan.

File di `assets/brand/kalamora/icons/`:

`back.svg`, `camera.svg`, `check.svg`, `clock.svg`, `close.svg`, `delete.svg`,
`download.svg`, `edit.svg`, `flip-camera.svg`, `gallery.svg`, `move.svg`,
`plus.svg`, `resize.svg`, `save.svg`, `shutter.svg`, `timer.svg`.

Aturan:

- Ukuran display 24 px; boleh diperbesar ke kelipatan 24 px tanpa mengubah
  stroke proporsional secara manual.
- Warna mengikuti `currentColor`; jangan memberi warna kedua di luar token.
- Ikon berada di dalam area 24 × 24 dengan padding optik yang konsisten.
- Jangan menambah ikon baru dengan gaya lain; turunkan dari bahasa marka dan
  grid yang sama.

### Elemen grafis

File di `assets/brand/kalamora/graphics/`:

- `beat-ticks.svg` — ketukan turun.
- `beat-track.svg` — garis waktu.
- `slot-frame.svg` — frame slot dengan gutter 1 ketuk.
- `pattern-ticks.svg` — tile halus untuk latar.
- `sonic-cue.svg` — penanda sonic cue/instrumen kayu.

Motif inti: **tick** (ketukan waktu), **frame** (batas slot), dan **slot**
(ruang yang disiapkan). Gunakan seperlunya; pola tick adalah latar halus,
bukan elemen dekoratif yang ramai.

### Aset kamera — hero landing & photobooth

Folder `assets/brand/kalamora/landing/` berisi 10 file aset final. Semuanya
adalah hasil edit foto referensi kamera instan gaya Polaroid yang di-recolor
dan di-retouch, bukan render 3D/Three.js.

Hero (sudut 3/4):

- `camera-hero.png` — 1600 × 1600, PNG RGBA, latar transparan (termasuk
  contact shadow lembut semi-transparan).
- `camera-hero.webp` — 1600 × 1600, WebP alpha, versi teroptimasi.
- `camera-hero-cream.webp` — 1600 × 1600, latar solid Ricotta Cream `#F0E8D8`
  untuk fallback tanpa alpha.
- `camera-hero-800.webp` dan `camera-hero-cream-800.webp` — 800 × 800 untuk
  srcset/mobile.

Tampak depan (animasi eject photobooth):

- `camera-front.png` — 1600 × 1600, PNG RGBA, latar transparan. Tampak depan
  lurus, slot film hitam lebar di bagian bawah terlihat jelas.
- `camera-front.webp` — 1600 × 1600, WebP alpha.
- `camera-front-cream.webp` — 1600 × 1600, latar solid Ricotta Cream
  `#F0E8D8`.
- `camera-front-800.webp` dan `camera-front-cream-800.webp` — 800 × 800 untuk
  srcset/mobile.

Bentuk: kamera instan kompak gaya Polaroid. Bodi dan panel depan Ricotta Cream `#F0E8D8`, base, trim,
hood belakang, dan grip samping Prussian Blue `#1B3350`, lensa kaca gelap
dengan ring chrome/netral dan cincin grip gelap, flash bundar ber-ring di kiri
atas, viewfinder kotak glossy di kanan atas, sensor pill gelap, tombol power
generik, tombol shutter Lobster Red `#F03A2A` di kiri bawah. Tab tiga blok
warna brand (Prussian Blue, Lobster Red, Cream) ada di atas lensa sebagai
adaptasi strip pelangi referensi. Tidak ada teks, angka, logo, atau merek
pihak ketiga di aset: tidak ada “POLAROID”, “AUTOFOCUS”, “OneStep”, atau angka
lensa.

Pemakaian:

- `camera-hero*` dipakai di hero landing, sudut 3/4 menghadap depan-kiri dengan
  sisi Prussian Blue terlihat. Letakkan di atas `--surface` `#F0E8D8`; pakai
  versi transparan untuk komposisi fleksibel, versi cream bila komponen tidak
  mendukung alpha.
- `camera-front*` dipakai untuk animasi foto keluar dari slot film di
  photobooth. Slot hitam di base bawah adalah titik keluar foto; tampilan
  lurus depan dan lebar sehingga foto bisa muncul dari tengah slot. Jangan
  memutar, memotong, atau menutupi slot dengan elemen UI.
- Rasio aset 1:1; sisakan margin alpha di sekeliling kamera. Untuk animasi,
  posisikan tepi atas foto di garis slot (± 80–85% tinggi kanvas dari atas,
  tengah slot ± 82,5%, pada `camera-front.png`), lalu geser ke bawah.
- Jangan menambah drop-shadow, shadow UI, glow, border kartu, atau filter
  warna. Contact shadow sudah menyatu di aset.
- Jangan menempelkan teks, badge, atau logo di atas bodi kamera; biarkan copy
  berada di luar aset.
- Alt text bahasa Inggris:
  - hero: `Kalamora instant camera with cream body, blue base, and red shutter button`
  - front: `Front view of the Kalamora instant camera with a wide black film slot at the base`
  - Jika gambar murni dekoratif dan maknanya sudah diwakili headline di
    dekatnya, boleh `alt=""`.
- Aset ini dibuat dari foto referensi kamera instan gaya Polaroid yang
  di-recolor/retouch ke palet brand sebagai konsep visual landing dan
  photobooth, bukan logo, ikon, atau foto produk resmi. Bentuk mengadaptasi
  proporsi kamera instan umum tanpa menyalin
  merek, logo, atau teks pihak ketiga; pengecekan merek/legal tetap perlu
  sebelum pemakaian komersial.

## 7. Gerak & Sonic Cue

### Prinsip tempo

Satu ketuk per detik. Gerak mengikuti waktu sistem dan tidak menambah delay:
countdown tetap 5 detik, jeda tetap 2 detik. Satu fokus gerak dalam satu
momen: satu denyut, satu garis, atau satu snap. Tidak ada parallax, bounce,
atau glow.

### Tahapan

| Tahap | Gerak | Aturan |
| --- | --- | --- |
| Hitung mundur 5 → 1 | Denyut metronom ramah, satu tick per detik | Angka tabular berubah tanpa delay. |
| Jeda 2 detik | Garis tipis memendek | Bukan spinner; jeda terasa disengaja dan tidak mengulur waktu. |
| Jepret | Flash singkat 80–120 ms | Lalu kembali ke cream. Satu kilat per jepretan, intensitas rendah, aman untuk mata; bukan strobing, tanpa efek berulang. |
| Simpan / snap slot | Foto masuk slot dengan snap 160 ms ease-out | Hanya satu snap. |

### Reduced motion

Hormati `prefers-reduced-motion`. Ganti denyut, flash, dan snap dengan
perubahan state instan. Fungsionalitas tetap sama: countdown dan jeda tetap
berjalan sesuai durasi, tanpa animasi dekoratif.

### Suara

Corak instrumen kayu, pendek dan rendah. Tidak ada musik loop atau alarm.

- Tick hitung mundur: klik kayu halus, pendek (< 60 ms), satu per detik saat
  angka turun 5 → 1, volume rendah.
- Jeda 2 detik: hening; yang bergerak hanya garis visual.
- Shutter: dua bagian, klik 12 ms + badan 40 ms. Bukan suara kamera DSLR
  klise.
- Simpan: satu tick rendah.
- Audio baru aktif setelah gestur pertama pengguna.
- Selalu sediakan toggle mute yang jelas dan dapat dijangkau.

## 8. Do / Don't Global

### Do

- Gunakan Ricotta Cream, Prussian Blue, dan Lobster Red sesuai peran dan token.
- Tombol CTA utama memakai `--accent-strong` `#C9271A` dengan teks cream
  `#F0E8D8`.
- Pertahankan kontras; teks utama memakai biru di atas cream atau cream di
  atas biru.
- Beri ruang kosong yang lapang dan hierarki yang tenang.
- Pakai ikon, elemen grafis, dan gerak dari sistem ini.
- Tulis copy singkat, jujur, dan sesuai kemampuan produk.

### Don't

- Jangan memakai shadow berlebih, shadow lembut dekoratif, gradient ungu,
  glassmorphism, maupun efek AI-slop.
- Jangan memakai tekstur kertas palsu, gaya vintage palsu, atau ornamen
  dekoratif.
- Jangan memakai warna di luar token; jangan mengarang putih sebagai warna
  teks di atas cream.
- Jangan memakai Lobster Red untuk body text, tombol kecil, atau latar tombol
  CTA bertulisan cream; pakai `--accent-strong` untuk tombol CTA.
- Jangan memakai ikon kamera generik atau ikon pause literal sebagai logo.
- Jangan menambah suara alarm, musik loop, atau klaim yang tidak ada.
- Jangan menambah delay pada countdown atau jeda.

Catatan batas kerja: brand hanya membuat aset identitas. Layout halaman,
komponen, dan prototype dikerjakan oleh `frontend-engineer`. Aset brand kit
lengkap tetap di `assets/brand/kalamora/`; `client/public/brand/` dan
`client/public/fonts/` hanya memuat subset runtime yang dipakai aplikasi.

## 9. Indeks Aset

Semua path relatif terhadap root repo.

### Logo — 16 SVG

`assets/brand/kalamora/logo/`

- `kalamora-symbol-color.svg`
- `kalamora-symbol-color-reverse.svg`
- `kalamora-symbol-mono-blue.svg`
- `kalamora-symbol-mono-cream.svg`
- `kalamora-wordmark-color.svg`
- `kalamora-wordmark-color-reverse.svg`
- `kalamora-wordmark-mono-blue.svg`
- `kalamora-wordmark-mono-cream.svg`
- `kalamora-lockup-horizontal-color.svg`
- `kalamora-lockup-horizontal-color-reverse.svg`
- `kalamora-lockup-horizontal-mono-blue.svg`
- `kalamora-lockup-horizontal-mono-cream.svg`
- `kalamora-lockup-stacked-color.svg`
- `kalamora-lockup-stacked-color-reverse.svg`
- `kalamora-lockup-stacked-mono-blue.svg`
- `kalamora-lockup-stacked-mono-cream.svg`

### App icon & favicon — 11 file

`assets/brand/kalamora/app-icon/`

- `app-icon.svg`
- `app-icon-180.png`
- `app-icon-192.png`
- `app-icon-512.png`
- `app-icon-maskable.svg`
- `app-icon-maskable-512.png`
- `favicon.svg`
- `favicon.ico`
- `favicon-16.png`
- `favicon-32.png`
- `favicon-48.png`

### Ikon — 16 SVG

`assets/brand/kalamora/icons/`

- `back.svg`
- `camera.svg`
- `check.svg`
- `clock.svg`
- `close.svg`
- `delete.svg`
- `download.svg`
- `edit.svg`
- `flip-camera.svg`
- `gallery.svg`
- `move.svg`
- `plus.svg`
- `resize.svg`
- `save.svg`
- `shutter.svg`
- `timer.svg`

### Elemen grafis — 5 SVG

`assets/brand/kalamora/graphics/`

- `beat-ticks.svg`
- `beat-track.svg`
- `pattern-ticks.svg`
- `slot-frame.svg`
- `sonic-cue.svg`

### Landing — kamera hero & front (10 file)

`assets/brand/kalamora/landing/`

Hero (sudut 3/4):

- `camera-hero.png` — 1600 × 1600, PNG RGBA transparan.
- `camera-hero.webp` — 1600 × 1600, WebP alpha.
- `camera-hero-cream.webp` — 1600 × 1600, WebP latar `#F0E8D8`.
- `camera-hero-800.webp` — 800 × 800, WebP alpha.
- `camera-hero-cream-800.webp` — 800 × 800, WebP latar `#F0E8D8`.

Tampak depan (animasi eject photobooth):

- `camera-front.png` — 1600 × 1600, PNG RGBA transparan.
- `camera-front.webp` — 1600 × 1600, WebP alpha.
- `camera-front-cream.webp` — 1600 × 1600, WebP latar `#F0E8D8`.
- `camera-front-800.webp` — 800 × 800, WebP alpha.
- `camera-front-cream-800.webp` — 800 × 800, WebP latar `#F0E8D8`.

### Font — WOFF2 + lisensi

`assets/brand/kalamora/fonts/`

- `InstrumentSans-latin-var.woff2`
- `IBM-Plex-Mono-400.woff2`
- `IBM-Plex-Mono-500.woff2`
- `IBM-Plex-Mono-600.woff2`
- `OFL-InstrumentSans.txt`
- `OFL-IBMPlexMono.txt`

### Brand board

- `assets/brand/kalamora/brand-board.html`
- `assets/brand/kalamora/brand-board.png`

### Open Graph cover — 1200 × 630

- `assets/brand/kalamora/og/og-cover.png` — 1200 × 630, PNG, latar Ricotta
  Cream `#F0E8D8`, lockup horizontal color, tagline `A pause, turned into a
  photo.`, motif beat ticks, kamera `camera-hero`, dan orbit instrumen.
- Salinan runtime untuk metadata: `client/public/brand/seo/og-cover.png`
  (identik dengan file di brand kit).

## 10. Serah Terima & Legal

- Status identitas: **final, menunggu persetujuan user**.
- Frontend memakai subset runtime di `client/public/brand/` dan
  `client/public/fonts/`. Root `assets/brand/kalamora/` tetap brand kit lengkap;
  jangan mengganti isi root dengan subset runtime.
- Aset logo ditulis sebagai path vektor. Gunakan file resmi di
  `assets/brand/kalamora/` dan jangan menimpa aset tanpa persetujuan.
- Font Instrument Sans dan IBM Plex Mono berlisensi SIL Open Font License 1.1;
  teks lisensi tersimpan di folder `fonts/`.
- Warna status diturunkan dari palet dan dijelaskan di panduan ini.
- Aset `camera-hero` dan `camera-front` adalah hasil edit foto referensi kamera
  instan gaya Polaroid yang di-recolor/retouch (bukan render 3D, konsep, bukan
  foto produk resmi) tanpa
  teks atau logo merek; tetap diperiksa ulang sebelum dipakai di kampanye
  berbayar atau materi cetak.
- Pengecekan kemiripan merek dan pemeriksaan legal tetap diperlukan sebelum
  pemakaian komersial. Status final bukan pernyataan bebas masalah
  merek.
