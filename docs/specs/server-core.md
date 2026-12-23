# Spec: Kalamora Server MVP

- Module id: `server-core`
- Status: draft, menunggu review manusia
- Scope: backend API dan database untuk aplikasi photobox
- Client dan fitur edit AI di luar spec ini

## Objective

Menyediakan backend untuk aplikasi photobox yang bisa dipakai dari HP maupun
desktop. Admin mengelola template photo. User mendaftar, memilih template,
mengambil dan memilih foto di client, lalu mengirim satu gambar final hasil
komposisi ke server. Server memvalidasi gambar, mengunggahnya ke ImageKit,
menyimpan metadata ke PostgreSQL, menyajikan galeri pribadi, dan menghapus foto
yang sudah lewat masa simpan 30 hari.

Komposisi template seluruhnya di client. Server hanya menerima gambar final,
tidak pernah menerima foto mentah hasil jepretan.

## Tech Stack dan Batasan

- Node.js, Express 5, PostgreSQL, Sequelize 6 dengan driver `pg`, `sequelize-cli`
- `zod` untuk validasi input dan environment
- `cors`, `multer` (memory storage), `bcryptjs`, `jsonwebtoken`, `dotenv`
- `@imagekit/nodejs` untuk upload dan hapus file di ImageKit
- Tidak menambah dependency baru tanpa persetujuan. `helmet`,
  `express-rate-limit`, dan logger boleh ditambahkan pada tahap hardening
  terpisah.
- Deploy target: Render free web service + Neon free Postgres. Service bisa
  tidur saat idle, jadi semua proses terjadwal harus tahan terhadap jeda.
- Tabel dan kolom memakai snake_case, timestamp memakai `timestamptz`.

## Aktor dan Hak Akses

| Kemampuan | Guest | User | Admin |
| --- | --- | --- | --- |
| Register, login | ya | tidak perlu | tidak perlu |
| Lihat template aktif | tidak | ya | ya |
| Kirim hasil foto, lihat dan hapus galeri sendiri | tidak | ya | ya (galeri sendiri) |
| Kelola template (buat, edit, aktif/nonaktif, ganti background) | tidak | tidak | ya |
| Lihat daftar user dan galeri semua user | tidak | tidak | ya |

- Guest bukan role yang disimpan di database. Hanya ada dua role tersimpan:
  `user` dan `admin`. Guest berarti request tanpa token valid (pengunjung
  yang belum login), yang hanya boleh mengakses register, login, dan
  `/health`. User adalah akun terdaftar dengan role `user` yang sudah login
  dan mengirim Bearer token.
- Role tidak pernah diambil dari input register. Register selalu membuat `user`.
- Admin hanya dibuat lewat seeder dari environment variable.
- Admin bisa melihat semua galeri, tetapi tidak bisa menghapus foto milik user
  lewat endpoint user. Tidak ada endpoint hapus user.
- Akses ke resource milik user lain mengembalikan `404`, bukan `403`, supaya
  keberadaan resource tidak bocor.

## Keputusan Produk yang Sudah Dikunci

- Template terdiri dari satu gambar background di ImageKit dan 1 sampai 6 slot
  foto persegi panjang. Koordinat slot disimpan dalam persen terhadap ukuran
  background: `{ "x", "y", "w", "h" }`.
- Template boleh dihapus permanen oleh admin lewat `DELETE
  /api/admin/templates/:id`. Penonaktifan tetap memakai `is_active = false`.
  Saat template dihapus, `photos.template_id` menjadi `NULL` lewat foreign key
  `ON DELETE SET NULL`; foto user dan file gambar final di ImageKit tidak ikut
  terhapus. Snapshot `template_name`, `template_slug`, `width`, dan `height` di
  `photos` tetap disimpan sebagai riwayat. Background template masuk antrean
  hapus ImageKit, dan nama/slug template boleh dipakai lagi untuk pengganti.
- Foto di galeri menyimpan snapshot `template_name`, `template_slug`, `width`,
  dan `height` saat foto dibuat. Mengubah atau menghapus template tidak
  mengubah riwayat foto.
- User memilih sendiri foto mana masuk slot mana di client. Tidak ada
  pan/zoom yang perlu dikirim ke server.
- Hasil akhir selalu JPEG. Batas ukuran gambar final 5 MB.
- Auth memakai Bearer JWT tanpa refresh token. Masa berlaku default `7d`.
- Login memakai username. Email tidak bisa dipakai sebagai identifier login.
- Register memakai username, email, dan password. Tidak ada verifikasi email,
  reset password, edit profil, atau hapus akun pada MVP.
- Masa simpan foto 30 hari sejak `created_at`. Penghapusan fisik memakai sapuan
  malas dan antrean hapus ImageKit.
- Gambar background template disimpan di folder ImageKit terpisah dan tidak
  ikut retensi 30 hari.
- Folder foto per user memakai segmen acak `storage_key` (UUID) supaya URL
  tidak mudah ditebak, tanpa mengubah format nama file.

## Alur Utama

### Register dan login

1. `POST /api/auth/register` menerima `username`, `email`, `password`.
   Username dan email dinormalisasi trim dan lowercase, dicek unik, password
   divalidasi kebijakan kekuatan password (minimal 8 karakter, maksimal 72
   byte, mengandung huruf, angka, dan karakter spesial), lalu di-hash
   bcryptjs cost 12. Respons `201` berisi data user dan token.
2. `POST /api/auth/login` menerima `username` dan `password`. Username
   dinormalisasi lowercase. Kredensial salah dibalas `401` dengan pesan generik
   yang sama untuk username tidak ada maupun password salah.
3. `GET /api/auth/me` mengembalikan user yang sedang login dari token.
4. Logout cukup dibuang di client. Tidak ada endpoint logout atau blacklist
   token.

### Admin mengelola template

1. `POST /api/admin/templates` menerima multipart field `image`, `name`, dan
   `slots` (string JSON array). Server memvalidasi file dan slots, mengunggah
   background ke ImageKit folder template, lalu menyimpan row template dengan
   `width` dan `height` dari respons ImageKit. Sisi terpanjang gambar maksimal
   4096 px; bila melebihi batas, file yang sudah terunggah dibersihkan dan
   server membalas `422` dengan code `TEMPLATE_DIMENSIONS_TOO_LARGE`.
2. `PATCH /api/admin/templates/:id` menerima JSON `{ name?, slots?, isActive? }`.
   `slots` selalu diganti seluruhnya. Perubahan nama akan membuat ulang `slug`.
3. `PUT /api/admin/templates/:id/image` mengganti gambar background. Upload
   gambar baru dulu (batas dimensi 4096 px per sisi dan pembersihan file saat
   gagal sama seperti create), update row, lalu `image_file_id` lama
   dimasukkan ke antrean hapus. Foto galeri lama tidak terpengaruh.
4. `DELETE /api/admin/templates/:id` menghapus template secara permanen.
   Dalam satu transaksi: masukkan `image_file_id` background template ke
   `image_deletion_jobs`, lalu hapus row template. FK `photos.template_id`
   otomatis mengisi `NULL` pada foto lama; foto dan snapshot template tidak
   ikut terhapus. Respons `204`; template yang tidak ada dibalas `404`.
   Setelah row terhapus, nama dan slug bisa dipakai lagi untuk template
   pengganti. Sesi photobooth yang masih memakai template terhapus akan
   ditolak saat upload (`404`/`422`) dan harus menampilkan pesan jelas di UI.
5. Semua aksi admin dicatat lewat log aplikasi biasa (actor id, aksi, resource
   id). Tidak ada tabel audit khusus pada MVP.

### User membuat foto

1. Client mengambil 10 foto, memilih foto sejumlah slot template, menyusun
   komposisi, dan menghasilkan satu JPEG final sesuai resolusi template.
2. `POST /api/photos` menerima multipart `image`, `templateId`, dan field
   opsional `clientRequestId` (8–64 karakter `[A-Za-z0-9_-]`). Template harus
   ada dan `is_active = true`. Jika `clientRequestId` sudah pernah tersimpan
   untuk user yang sama, server mengembalikan foto yang sudah ada dengan `200`
   `{ photo }` tanpa upload file baru atau row baru; unique constraint
   `(user_id, client_request_id)` menjaga balapan dua request identik.
3. Server memvalidasi tipe file, ukuran, dan magic bytes JPEG sebelum upload.
4. Server menyusun `file_name`:
   `<username>_<template-slug>_<YYYY-MM-DD-HH-mm-ss>.jpg`, waktu Asia/Jakarta
   (UTC+7). Kalau nama sudah dipakai, tambahkan suffix `_2`, `_3`, dan
   seterusnya sampai unik.
5. Server mengunggah file ke ImageKit pada path
   `<IMAGEKIT_PHOTO_FOLDER>/<user.storage_key>/<file_name>`.
6. Server membandingkan `width` dan `height` respons ImageKit dengan ukuran
   template. Kalau tidak sama, server membuang file tersebut (hapus langsung,
   dan masukkan ke antrean hapus kalau gagal) lalu membalas `422`.
7. Kalau valid, server menyimpan row `photos` dengan snapshot template dan
   `expires_at = created_at + 30 hari`, lalu membalas `201`.
8. Kalau insert DB gagal setelah upload sukses, server memasukkan `file_id`
   hasil upload ke antrean hapus.
9. Kalau upload ImageKit gagal, server membalas `502`, tidak ada row yang
   dibuat.

### Galeri dan hapus foto

1. `GET /api/photos` hanya mengembalikan foto milik user yang login dan
   `expires_at > NOW()`, urut `created_at` terbaru, dengan paginasi.
2. `DELETE /api/photos/:id` menghapus row milik user dalam transaksi lalu
   memasukkan `image_file_id` ke antrean hapus. Job dipicu segera setelah
   commit, jadi file biasanya hilang dari ImageKit dalam hitungan detik.
   Respons `204`. Foto user lain atau foto yang sudah tidak ada dibalas `404`.
3. Admin memakai `GET /api/admin/users` untuk daftar user dan
   `GET /api/admin/photos` untuk semua foto aktif (belum kedaluwarsa). Respons
   tidak pernah memuat `password_hash`.

### Retensi dan antrean hapus

- Setiap read galeri (user maupun admin) memfilter `expires_at > NOW()`, jadi
  foto kedaluwarsa langsung tidak tampil walau belum tersapu.
- Sapuan malas berjalan paling sering sekali per 10 menit per proses, dipicu
  dari request masuk tanpa menahan respons, ditambah interval saat proses
  hidup. Sapuan memakai pengunci in-process supaya tidak tumpang tindih.
- Fase sapuan: hapus batch row `photos` dengan `expires_at <= NOW()` memakai
  `RETURNING`, lalu masukkan `image_file_id` ke `image_deletion_jobs` dalam
  transaksi yang sama. Batas batch kecil, misalnya 100 row per putaran.
- Fase proses job: ambil job yang `next_attempt_at <= NOW()` dengan
  `FOR UPDATE SKIP LOCKED`. Panggil hapus file ImageKit.
  - Sukses atau respons `404` (file sudah tidak ada) berarti selesai, job
    dihapus.
  - Gagal lain: `attempts + 1`, simpan `last_error` (dipotong, misalnya 500
    karakter), geser `next_attempt_at` dengan backoff eksponensial mulai 1
    menit dan mentok 6 jam. Tidak ada batas percobaan; error dicatat ke log
    dengan `file_id` dan `attempts`.
- Job harus aman diulang. Proses yang mati setelah ImageKit menghapus file
  tetapi sebelum job terhapus akan mendapat `404` pada percobaan berikutnya
  dan dianggap selesai.
- Gambar template tidak pernah dimasukkan ke antrean retensi. Hanya gambar
  template lama yang diganti admin yang masuk antrean hapus.
- Kalau service tidur lama dan tidak ada request, sapuan tertunda sampai ada
  request berikutnya. Ini diterima.

## Data Model, Validasi, dan Constraint

Semua validasi harus ada di dua lapis: validator zod di batas API dan
validator model Sequelize, serta constraint/index di database lewat migration.
Constraint database tidak boleh digantikan hanya oleh validasi aplikasi.
Semua ID primary key integer auto increment.

### `users`

| Kolom | Tipe | Constraint |
| --- | --- | --- |
| `id` | integer | primary key |
| `username` | varchar(30) | not null, unik, lowercase, check regex |
| `email` | varchar(254) | not null, unik, lowercase, check regex email dasar |
| `password_hash` | varchar(255) | not null |
| `role` | varchar(10) | not null, default `'user'`, check `role IN ('user','admin')` |
| `storage_key` | uuid | not null, unik, diisi UUID v4 dari server |
| `created_at`, `updated_at` | timestamptz | not null |

Validasi aplikasi:

- `username`: trim, lowercase, panjang 3–30, regex
  `^[a-z0-9][a-z0-9._-]{1,28}[a-z0-9]$`. Karena lowercase, keunikan otomatis
  case-insensitive.
- `email`: trim, lowercase, valid format email, maksimal 254 karakter.
- `password`: minimal 8 karakter, maksimal 72 byte (batas bcrypt), harus
  mengandung minimal satu huruf (`a-z` atau `A-Z`), satu angka (`0-9`), dan
  satu karakter spesial (karakter selain huruf, angka, dan whitespace;
  whitespace tidak dihitung sebagai karakter spesial). Password tidak boleh
  hanya spasi. Hanya disimpan sebagai hash bcryptjs cost 12.
- Validasi kekuatan password berlaku di dua tempat: schema zod saat register
  dan validator virtual field `password` pada model `User` (field VIRTUAL,
  tidak disimpan ke kolom). Validator model harus tetap jalan walaupun model
  dibuat langsung tanpa lewat HTTP (misalnya test model atau seeder). Setelah
  di-hash, komposisi password asli tidak bisa diperiksa dari `password_hash`,
  jadi validasi harus terjadi sebelum hashing.
- `password_hash` tidak pernah dikembalikan di respons, log, atau pesan error.

### `templates`

| Kolom | Tipe | Constraint |
| --- | --- | --- |
| `id` | integer | primary key |
| `name` | varchar(60) | not null, unik case-insensitive lewat unique index `lower(name)` |
| `slug` | varchar(80) | not null, unik, check regex slug |
| `image_url` | text | not null |
| `image_file_id` | varchar(255) | not null, unik |
| `width` | integer | not null, check `width > 0` |
| `height` | integer | not null, check `height > 0` |
| `slots` | jsonb | not null, check array dan panjang 1–6 |
| `is_active` | boolean | not null, default `true` |
| `created_at`, `updated_at` | timestamptz | not null |

Validasi aplikasi:

- `name`: trim, panjang 3–60.
- `slug`: lowercase, regex `^[a-z0-9]+(-[a-z0-9]+)*$`, dibuat server dari
  `name`. Kalau bentrok dengan slug lain, tambahkan suffix `-2`, `-3`, dst.
- `slots`: array 1–6 item, tiap item objek strict hanya `x`, `y`, `w`, `h`
  berupa angka 0–100, `w > 0`, `h > 0`, `x + w <= 100`, `y + h <= 100`.
  Slot tidak boleh saling overlap; bersentuhan tepi diperbolehkan.
- Background template: JPEG, PNG, atau WebP, maksimal 10 MB, satu file,
  magic bytes harus cocok dengan MIME yang diklaim. `width` dan `height`
  diambil dari respons ImageKit dan harus bilangan bulat positif.

### `photos`

| Kolom | Tipe | Constraint |
| --- | --- | --- |
| `id` | integer | primary key |
| `user_id` | integer | not null, FK `users(id)` `ON DELETE RESTRICT` |
| `template_id` | integer | null, FK `templates(id)` `ON DELETE SET NULL` |
| `template_name` | varchar(60) | not null |
| `template_slug` | varchar(80) | not null |
| `file_name` | varchar(255) | not null, unik |
| `image_file_id` | varchar(255) | not null, unik |
| `image_url` | text | not null |
| `width` | integer | not null, check `width > 0` |
| `height` | integer | not null, check `height > 0` |
| `file_size_bytes` | integer | null, check `file_size_bytes > 0` bila diisi |
| `created_at` | timestamptz | not null, default `NOW()` |
| `expires_at` | timestamptz | not null, check `expires_at > created_at` |

Index: `(user_id, created_at DESC)`, `template_id`, `expires_at`.

Validasi aplikasi:

- `template_id` integer positif, template harus ada dan aktif.
- `image` wajib ada, satu file, JPEG, maksimal 5 MB, magic bytes `FF D8 FF`.
- `width` dan `height` harus sama dengan ukuran template. Nilai diambil dari
  respons upload ImageKit.
- `file_name` dibentuk server dengan format yang sudah dikunci, panjang
  maksimal 255, memakai timestamp server dalam WIB. Username dan slug sudah
  dibatasi regex sehingga aman untuk nama file.
- `expires_at` dihitung server: `created_at + 30 hari`.

### `image_deletion_jobs`

| Kolom | Tipe | Constraint |
| --- | --- | --- |
| `id` | integer | primary key |
| `file_id` | varchar(255) | not null, unik |
| `attempts` | integer | not null, default 0, check `attempts >= 0` |
| `next_attempt_at` | timestamptz | not null, default `NOW()` |
| `last_error` | varchar(500) | null, check `char_length(last_error) <= 500` |
| `created_at` | timestamptz | not null, default `NOW()` |

Index: `next_attempt_at`. Insert job memakai `ON CONFLICT (file_id) DO
NOTHING` supaya idempoten. `file_id` menampung ID file ImageKit, bukan nama
file.

### Matriks Validator Sequelize per Kolom

Semua kolom yang `not null` wajib punya `allowNull: false` dan validator
`notNull`. Validator di bawah ini adalah minimum; validator dengan pesan jelas
lebih baik. Kolom timestamp wajib lolos `isDate` saat diisi. `unique: true`
pada model hanya deklarasi index; keunikan tetap dijaga constraint database.

**`users`**

- `username`: `notEmpty`, `len: [3, 30]`, `isLowercase`, `is` regex
  `^[a-z0-9][a-z0-9._-]{1,28}[a-z0-9]$`.
- `email`: `notEmpty`, `len: [5, 254]`, `isEmail`, `isLowercase`.
- `password_hash`: `notEmpty`, `len: [60, 60]`, `is` pola bcrypt
  `^\$2[aby]\$\d{2}\$[./A-Za-z0-9]{53}$`.
- `role`: `isIn: [['user', 'admin']]`, default `'user'`.
- `storage_key`: `isUUID: 4` (hanya UUID v4).
- `password` (VIRTUAL, tidak disimpan): validator custom
  `isStrongPassword` yang memeriksa panjang 8 sampai 72 byte, minimal satu
  huruf, satu angka, dan satu karakter spesial. Validator ini dijalankan saat
  password diisi, sebelum hashing di hook model.

**`templates`**

- `name`: `notEmpty`, `len: [3, 60]`. Keunikan case-insensitive lewat unique
  index database `lower(name)`.
- `slug`: `notEmpty`, `len: [1, 80]`, `isLowercase`, `is` regex
  `^[a-z0-9]+(-[a-z0-9]+)*$`.
- `image_url`: `notEmpty`, `isUrl` dengan protokol https.
- `image_file_id`: `notEmpty`, `len: [1, 255]`.
- `width`, `height`: `isInt`, `min: 1`.
- `slots`: `notEmpty`, validator custom `slotsValid`: harus array dengan
  panjang 1–6; setiap item objek dengan key persis `x`, `y`, `w`, `h`; semua
  nilai angka finite 0–100; `w > 0`; `h > 0`; `x + w <= 100`; `y + h <= 100`;
  tidak ada dua slot yang overlap (bersentuhan tepi diizinkan).
- `is_active`: `isIn: [[true, false]]`, default `true`.

**`photos`**

- `user_id`, `template_id`: `isInt`, `min: 1` bila tidak null. `user_id`
  wajib; `template_id` wajib saat foto dibuat tetapi boleh `null` di data lama
  setelah template dihapus.
- `template_name`: `notEmpty`, `len: [3, 60]`.
- `template_slug`: `notEmpty`, `len: [1, 80]`, `is` regex slug yang sama
  dengan `templates.slug`.
- `file_name`: `notEmpty`, `len: [1, 255]`, `is` regex
  `^[a-z0-9._-]+\.jpg$`.
- `image_file_id`: `notEmpty`, `len: [1, 255]`.
- `image_url`: `notEmpty`, `isUrl` dengan protokol https.
- `width`, `height`: `isInt`, `min: 1`. Validator level service juga
  memastikan nilainya sama dengan `width`/`height` template pada saat foto
  dibuat.
- `file_size_bytes`: `isInt`, `min: 1` bila tidak null.
- `expires_at`: `isDate` dan validator custom yang memastikan nilainya tepat
  30 hari setelah `created_at` (`expires_at` = `created_at` + 30 hari).
- `created_at`: `isDate`.

**`image_deletion_jobs`**

- `file_id`: `notEmpty`, `len: [1, 255]`.
- `attempts`: `isInt`, `min: 0`, default 0.
- `next_attempt_at`: `isDate`.
- `last_error`: `len: [0, 500]` bila tidak null.
- `created_at`: `isDate`.

Aturan pemakaian validator:

- Konstanta aturan (panjang, regex username, regex slug, regex nama file,
  batas slot, ambang password) didefinisikan sekali dan dipakai bersama oleh
  schema zod dan validator model supaya tidak ada dua aturan yang berbeda.
- Operasi tulis data user, template, foto, dan job memakai instance model
  (`create`, `save`, `update` per instance) dengan validasi aktif. Dilarang
  melewati validator (`validate: false`) atau memakai query mentah untuk
  menulis kolom yang punya aturan.
- Validator model tidak menggantikan constraint database. Keduanya wajib ada
  dan diuji terpisah: test model membuktikan validasi aplikasi menolak data
  invalid, test database membuktikan constraint tetap menolak data invalid
  yang ditulis langsung.

## Aturan Migration, Model, dan Seeder

- Setiap migration punya `up` dan `down` yang valid. `down` menghapus tabel
  dengan urutan kebalikan dependency: `image_deletion_jobs`, `photos`,
  `templates`, `users`.
- Semua unique constraint, check constraint, foreign key, dan index dibuat di
  migration, bukan hanya di model. Model Sequelize wajib punya `validate`
  yang selaras dengan aturan di atas, selengkap matriks validator per kolom.
- Kolom `created_at` dan `updated_at` memakai timestamptz. Foreign key
  `ON DELETE RESTRICT` untuk `photos.user_id` dan `ON DELETE SET NULL` untuk
  `photos.template_id`. Perubahan FK dan nullable `photos.template_id`
  dilakukan lewat migration baru yang punya `up`/`down`, bukan mengedit
  migration yang sudah dijalankan.
- Tidak ada langkah destruktif terhadap data yang sudah ada tanpa persetujuan
  terpisah. Migration awal boleh membuat tabel baru karena database belum
  berisi data.
- Migration harus bisa dijalankan berulang dengan aman pada database kosong
  (idempotent saat deploy dingin atau cukup sekali jalan dengan status
  migration Sequelize; kegagalan parsial harus terlihat dari error dan
  tidak meninggalkan tabel setengah jadi karena dijalankan dalam transaksi).
- Seeder admin bersifat idempotent: cari berdasarkan `email`, update
  `username`, `password_hash`, dan `role = 'admin'` bila sudah ada, atau buat
  baru. Kredensial admin dibaca dari env `ADMIN_USERNAME`, `ADMIN_EMAIL`,
  `ADMIN_PASSWORD`, tidak pernah di-hardcode di repo. Seeder gagal dengan
  pesan jelas kalau env tidak lengkap atau `ADMIN_PASSWORD` tidak memenuhi
  kebijakan kekuatan password yang sama dengan register user.
- Tidak ada seeder template contoh.

## Kontrak API

- Base path: `/api`. Body dan respons JSON memakai camelCase.
- Success envelope: `{ "data": ... }`; list menambah
  `"meta": { "page", "limit", "total", "totalPages" }`.
- Error envelope: `{ "error": { "code": "STRING_CODE", "message": "...",
  "details": [...] } }`. `details` opsional, dipakai untuk error validasi.
- Paginasi: query `page` (default 1, minimal 1) dan `limit` (default 20,
  minimal 1, maksimal 100). Nilai di luar batas ditolak `400` atau dijepit
  oleh schema; spec ini memilih ditolak `400`.
- Status umum: `400` validasi, `401` token tidak ada/invalid atau kredensial
  salah, `403` role kurang, `404` resource tidak ada atau bukan milik user,
  `409` konflik unik, `413` file terlalu besar, `422` semantik tidak valid
  (misalnya dimensi gambar tidak cocok), `500` error internal tanpa stack
  trace, `502` ImageKit gagal.
- `GET /health` tanpa auth dan tanpa akses DB, membalas `200`
  `{ "data": { "status": "ok" } }` untuk pemanasan Render.

### Auth

| Method dan Path | Auth | Input | Output |
| --- | --- | --- | --- |
| `POST /api/auth/register` | publik | `{ username, email, password }` strict | `201` `{ user, token }` |
| `POST /api/auth/login` | publik | `{ username, password }` strict | `200` `{ user, token }` |
| `GET /api/auth/me` | Bearer | — | `200` `{ user }` |

Objek `user` publik: `id`, `username`, `email`, `role`, `createdAt`. Token:
JWT HS256 berisi `sub` (user id) dan `role`, `expiresIn` dari env
`JWT_EXPIRES_IN` default `7d`. Secret dari `JWT_SECRET`, minimal 32 karakter;
aplikasi gagal start kalau env wajib tidak ada.

### Template untuk user

| Method dan Path | Auth | Input | Output |
| --- | --- | --- | --- |
| `GET /api/templates` | Bearer | query paginasi | daftar template `is_active = true`, urut `name` |

Objek template publik: `id`, `name`, `slug`, `imageUrl`, `width`, `height`,
`slots`, `isActive`, `createdAt`, `updatedAt`.

### Foto user

| Method dan Path | Auth | Input | Output |
| --- | --- | --- | --- |
| `POST /api/photos` | Bearer | multipart `image`, `templateId`, `clientRequestId?` | `201` `{ photo }` (baru) / `200` `{ photo }` (replay idempotent) |
| `GET /api/photos` | Bearer | query paginasi | daftar foto milik user, belum kedaluwarsa |
| `DELETE /api/photos/:id` | Bearer | param id | `204` tanpa body |

Objek `photo`: `id`, `templateId`, `templateName`, `templateSlug`, `fileName`,
`imageUrl`, `downloadUrl`, `width`, `height`, `fileSizeBytes`, `createdAt`,
`expiresAt`. `downloadUrl` adalah `imageUrl` dengan parameter attachment
ImageKit (`ik-attachment=true`). Foto kedaluwarsa tidak pernah muncul di list
maupun bisa dihapus (dianggap tidak ada, `404`).

### Admin

| Method dan Path | Auth | Input | Output |
| --- | --- | --- | --- |
| `GET /api/admin/templates` | Bearer admin | query paginasi | semua template termasuk nonaktif |
| `POST /api/admin/templates` | Bearer admin | multipart `image`, `name`, `slots` (JSON string) | `201` `{ template }` |
| `PATCH /api/admin/templates/:id` | Bearer admin | JSON `{ name?, slots?, isActive? }` strict, minimal satu field | `200` `{ template }` |
| `PUT /api/admin/templates/:id/image` | Bearer admin | multipart `image` | `200` `{ template }` |
| `DELETE /api/admin/templates/:id` | Bearer admin | param id | `204` tanpa body; queue hapus background, foto user tetap, `template_id` jadi `null` |
| `GET /api/admin/users` | Bearer admin | query paginasi | daftar `{ id, username, email, role, createdAt }` |
| `GET /api/admin/photos` | Bearer admin | query paginasi, opsional `userId` integer positif | foto semua user yang belum kedaluwarsa, plus `owner: { id, username, email }`; bila `userId` diberikan hanya foto milik user tersebut |

Tidak ada endpoint `DELETE` untuk user. Hapus template tersedia lewat
`DELETE /api/admin/templates/:id`. Route admin wajib memeriksa role dari
token yang sudah diverifikasi, bukan dari input.

## Keamanan Data

- Password hanya disimpan sebagai hash bcryptjs cost 12 setelah lolos kebijakan
  kekuatan password (minimal 8 karakter, maksimal 72 byte, mengandung huruf,
  angka, dan karakter spesial). Plaintext tidak pernah ditulis ke DB, log,
  atau respons. Validasi kekuatan ada di schema zod dan validator virtual
  field `password` pada model `User`. `password_hash` tidak boleh ikut
  terserialisasi; model `User` memakai `defaultScope` yang mengecualikan
  `password_hash` dan query login memakai scope eksplisit.
- JWT ditandatangani dengan secret dari env, algoritma diverifikasi eksplisit,
  dan middleware auth memuat ulang user dari DB untuk memastikan akun masih
  ada dan role terkini. `401` untuk token hilang, kedaluwarsa, atau invalid.
- Register memakai schema zod strict dan selalu memaksa `role = 'user'`.
  Field asing ditolak `400`.
- Semua input divalidasi zod: body, query, params, dan field multipart. ID di
  params harus integer positif. Akses data selalu di-scope dengan
  `user_id = req.user.id` untuk endpoint user.
- Query database memakai ORM/parameter binding, tanpa interpolasi string ke
  SQL mentah.
- Upload: multer memory storage, satu file per request, batas ukuran 5 MB
  untuk foto dan 10 MB untuk template, field file dibatasi, tipe file dicek
  dari MIME dan magic bytes. Nama file tidak pernah diambil dari nama file
  kiriman client; server selalu membentuk sendiri. Error multer (terlalu
  besar, field tak dikenal) ditangani handler terpusat dan dibalas dalam
  error envelope.
- ImageKit: private key hanya di env server. Folder foto memakai
  `storage_key` UUID milik user; path tidak memakai ID berurutan. Template
  boleh di folder tetap karena bukan data pribadi. Respons error tidak
  membocorkan kredensial atau isi respons mentah ImageKit.
- CORS: origin diambil dari env `CORS_ORIGIN` berupa daftar origin dipisah
  koma; tidak boleh wildcard `*` di production. Di production setiap origin
  wajib `https://` dan tidak boleh localhost/`127.0.0.1`. Karena auth memakai
  header `Authorization` Bearer, `credentials` tidak diperlukan. Method dan
  header yang diizinkan dibatasi.
- Header keamanan respons API: `X-Content-Type-Options: nosniff`,
  `X-Frame-Options: DENY`, `Referrer-Policy: no-referrer`,
  `Permissions-Policy: camera=(self), microphone=(), geolocation=()`,
  `Content-Security-Policy: default-src 'none'; frame-ancestors 'none'`, dan
  `Cache-Control: no-store` untuk seluruh `/api`. `Strict-Transport-Security`
  ditambahkan saat `NODE_ENV=production`.
- Error handler terpusat: error tak terduga dibalas `500` dengan pesan generik,
  tanpa stack trace. Log tidak memuat password, token, private key, atau isi
  file.
- Environment: validasi dengan zod saat start, gagal cepat kalau env wajib
  kosong atau `JWT_SECRET` kurang dari 32 karakter. `.env` tidak ikut commit;
  `.env.example` memuat daftar key dengan nilai dummy.
- File kedaluwarsa disaring dari read sejak awal dan dihapus lewat antrean
  yang idempoten. Retry gagal tercatat di `attempts` dan `last_error` supaya
  kegagalan bisa diamati tanpa cek manual satu per satu.

## Konfigurasi Environment

- `PORT` (default 3000), listen di `0.0.0.0`
- `DATABASE_URL` untuk koneksi Postgres (SSL aktif di production/Neon)
- `CORS_ORIGIN` daftar origin dipisah koma
- `JWT_SECRET` minimal 32 karakter, `JWT_EXPIRES_IN` default `7d`
- `IMAGEKIT_URL_ENDPOINT`, `IMAGEKIT_PUBLIC_KEY`, `IMAGEKIT_PRIVATE_KEY`
- `IMAGEKIT_TEMPLATE_FOLDER` (default `/kalamora/templates`),
  `IMAGEKIT_PHOTO_FOLDER` (default `/kalamora/photos`)
- `ADMIN_USERNAME`, `ADMIN_EMAIL`, `ADMIN_PASSWORD` hanya untuk seeder
- Retensi 30 hari dan interval sapuan 10 menit boleh konstanta aplikasi yang
  terdokumentasi, tidak wajib env.

## Non-Goals

- Edit foto dengan AI, versi hasil AI, atau penyimpanan varian foto.
- Kode client, desain UI, kamera browser, dan komposisi canvas.
- Upload foto mentah atau penyimpanan file sementara di server.
- Refresh token, logout server-side, verifikasi email, reset password, edit
  profil, dan hapus akun.
- Bentuk slot selain persegi panjang, rotasi, atau pan/zoom yang dikirim ke
  server.
- Rename file lama ketika username atau template berubah.
- Hapus user.
- Cron eksternal, job queue terpisah, dan tabel audit khusus.

## Acceptance Criteria

### Database, model, migration, seeder

- `sequelize db:migrate` sukses pada database kosong dan `db:migrate:undo:all`
  berjalan bersih dengan urutan yang benar.
- Constraint berikut terbukti ada di database, bukan hanya di aplikasi:
  unique `users.username`, `users.email`, `users.storage_key`,
  `templates.slug`, `lower(templates.name)`, `photos.file_name`,
  `photos.image_file_id`, `templates.image_file_id`,
  `image_deletion_jobs.file_id`; check role, regex username/slug, `width > 0`,
  `height > 0`, panjang `slots` 1–6, `expires_at > created_at`,
  `attempts >= 0`; FK `photos` ke `users` dengan `ON DELETE RESTRICT` dan FK
  `photos.template_id` dengan `ON DELETE SET NULL`, kolom `template_id`
  nullable.
- Model Sequelize menolak data invalid yang sama sebelum mencapai database.
- Test model langsung (tanpa lewat HTTP) membuktikan setiap validator di
  matriks berjalan: username uppercase atau di luar regex, email tidak valid,
  role asing, `storage_key` bukan UUID v4, password tanpa huruf/angka/karakter
  spesial atau kurang dari 8 karakter atau lebih dari 72 byte, slug tidak
  valid, slots bukan array/lebih dari 6/item punya key asing/nilai di luar
  0–100/overlap, `file_name` bukan `.jpg`, `expires_at` tidak tepat 30 hari
  setelah `created_at`, `attempts` negatif, dan `last_error` lebih dari 500
  karakter.
- Test raw query ke database membuktikan constraint database tetap menolak
  data invalid walaupun validasi model dilewati: unique, check role/regex,
  `width > 0`, `height > 0`, panjang `slots`, `expires_at > created_at`,
  `attempts >= 0`, `char_length(last_error) <= 500`, dan FK `RESTRICT`.
- Seeder admin dua kali dijalankan tidak membuat duplikat dan menghasilkan
  satu user role admin yang bisa login dengan kredensial env. Seeder gagal
  kalau `ADMIN_PASSWORD` lemah.

### Auth dan keamanan

- Register dengan payload valid mengembalikan `201` dan token yang bisa
  dipakai di `/api/auth/me`.
- Register yang menyertakan `role: "admin"` ditolak `400` atau diabaikan
  tanpa pernah membuat admin.
- Register dengan password yang tidak memenuhi kebijakan (kurang dari 8
  karakter, tanpa huruf, tanpa angka, tanpa karakter spesial, hanya spasi,
  atau lebih dari 72 byte) ditolak `400` dengan pesan validasi yang jelas.
  Password kuat seperti `Rahasia1!` diterima.
- Password tersimpan sebagai hash bcrypt dan tidak muncul di respons mana pun.
- Login dengan username salah dan password salah menghasilkan status dan
  pesan yang sama.
- Endpoint admin menolak token user dengan `403`, menolak tanpa token dengan
  `401`.
- `JWT_SECRET` kosong atau kurang dari 32 karakter membuat aplikasi gagal
  start.
- CORS hanya mengizinkan origin di `CORS_ORIGIN`.

### Template admin

- Admin bisa membuat template dengan 1–6 slot valid, file background
  terunggah ke folder template, `width`/`height` tersimpan dari ImageKit.
- Slots di luar batas, overlap, jumlah 0 atau lebih dari 6, field asing, file
  non-gambar, dan file lebih dari 10 MB ditolak tanpa menyisakan file yatim di
  ImageKit.
- `PATCH` bisa mengubah nama, slots, dan `isActive`. Rename memperbarui slug
  dan tidak mengubah snapshot foto lama.
- `PUT` background mengganti file, dan `image_file_id` lama masuk antrean
  hapus.
- `DELETE /api/admin/templates/:id` menghapus row template dan memasukkan
  `image_file_id` background ke `image_deletion_jobs`; respons `204`.
  Foto user lama tetap ada dengan `template_id = NULL` dan snapshot
  `template_name`/`template_slug`/`width`/`height` utuh; file foto di ImageKit
  tidak terhapus. Template yang tidak ada dibalas `404`, non-admin `403`.
  Nama/slug template yang sudah dihapus bisa dipakai lagi untuk template baru.
- Admin bisa memfilter `GET /api/admin/photos` dengan `userId` valid dan
  hanya menerima foto milik user tersebut; `userId` invalid ditolak `400`.

### Foto user

- `POST /api/photos` dengan JPEG ukuran template yang valid menghasilkan row
  dan file ImageKit dengan nama `username_slug_YYYY-MM-DD-HH-mm-ss.jpg` dalam
  WIB, di folder `storage_key` user.
- Dua upload pada detik yang sama menghasilkan suffix `_2` tanpa gagal unik.
- Upload ulang dengan `clientRequestId` yang sama untuk user yang sama
  mengembalikan foto yang sama (`200`) tanpa row/file baru; user berbeda atau
  `clientRequestId` berbeda tetap membuat foto baru. `clientRequestId` invalid
  ditolak `400`.
- JPEG dengan dimensi berbeda dari template ditolak `422` dan file tidak
  tertinggal di ImageKit.
- File non-JPEG, lebih dari 5 MB, atau magic bytes palsu ditolak `400`/`413`.
- Upload dengan template nonaktif atau tidak ada ditolak.
- Kegagalan insert DB setelah upload sukses meninggalkan job hapus untuk file
  tersebut.
- `GET /api/photos` user A tidak pernah memuat foto user B dan tidak memuat
  foto yang `expires_at`-nya sudah lewat.
- `DELETE /api/photos/:id` milik sendiri menghapus row dan menjadwalkan file
  hapus. Menghapus foto user lain atau foto kedaluwarsa menghasilkan `404`.

### Admin read dan retensi

- Admin bisa melihat daftar user tanpa `password_hash` dan melihat foto semua
  user yang belum kedaluwarsa beserta owner dan snapshot template.
- Sapuan menghapus row kedaluwarsa, memasukkan file ke antrean, dan memproses
  hapus ImageKit. Respons `404` dari ImageKit dianggap sukses.
- Kegagalan ImageKit menaikkan `attempts`, mengisi `last_error`, dan menggeser
  `next_attempt_at`. Percobaan ulang job yang sama tidak menghapus ganda.
- Retensi tidak pernah memasukkan gambar template aktif ke antrean hapus;
  yang masuk antrean hanya background template lama yang diganti admin atau
  background template yang dihapus lewat endpoint delete.
- Menjalankan sapuan bersamaan dari dua trigger tidak membuat job atau
  penghapusan dobel.

## Asumsi dan Pertanyaan Terbuka

Tidak ada pertanyaan terbuka. Default yang dipilih manusia sudah dimasukkan ke
spec: login username saja, JWT 7 hari, folder foto per user dengan UUID,
admin boleh mengganti background template, template boleh dihapus permanen
lewat `DELETE` dengan foto user dan snapshot tetap utuh, tidak ada edit
profil, dan hasil final selalu JPEG maksimal 5 MB.
