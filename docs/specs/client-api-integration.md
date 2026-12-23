# Spec: Kalamora Client ↔ API Integration (`client-api-integration`)

- Status: implemented di `client/` lokal dan terverifikasi end-to-end
  (PostgreSQL + ImageKit lokal); deploy produksi belum
- Scope: mengganti data mock client dengan API Express/PostgreSQL/ImageKit
  yang sudah berjalan di lokal
- Bukan scope: deploy produksi (dikerjakan setelah integrasi lokal stabil),
  fitur AI edit, perubahan kontrak server di luar yang disebut

## Objective

Client Kalamora di `client/` memakai API nyata di `http://localhost:3000`
menggantikan mock Zustand/seed. Alur end-to-end berjalan dengan database
PostgreSQL lokal dan ImageKit nyata: auth, template admin (upload/ganti/
hapus), user memilih template, kamera asli mengambil foto, menyusun dan
menyesuaikan foto ke slot, komposisi final JPEG di-upload ke server,
galeri user, dan halaman admin.

## Prasyarat Lokal

- Postgres lokal berjalan, database `kalamora_development` sudah dimigrasi
  dan seeder admin dijalankan (`npm run db:migrate`, `npm run db:seed:admin`
  di `server/`).
- `server/.env` berisi nilai asli: `DATABASE_URL`, `CORS_ORIGIN` termasuk
  `http://localhost:5173`, `JWT_SECRET` ≥ 32 karakter, kredensial ImageKit
  (`IMAGEKIT_URL_ENDPOINT`, `IMAGEKIT_PUBLIC_KEY`, `IMAGEKIT_PRIVATE_KEY`),
  `ADMIN_USERNAME/EMAIL/PASSWORD`. Server berjalan di port 3000.
- Client memakai `VITE_API_URL=http://localhost:3000` di `client/.env.local`
  (tambahkan `client/.env.example` dengan nilai contoh; `.env.local` sudah
  di-ignore).
- Akun user dibuat lewat register; akun admin dari seeder (bukan endpoint
  publik). Tidak ada akun demo mock (`rani`/`admin` seed) di API nyata.

## Arsitektur Data Client

- **API layer** di `client/src/api/`:
  - `client.ts`: fetch wrapper dengan `baseUrl` dari `import.meta.env.VITE_API_URL`,
    header `Authorization: Bearer <token>` bila ada, dukungan JSON dan
    `FormData` (jangan set `Content-Type` untuk FormData), parsing envelope
    `{ data, meta }` dan `{ error: { code, message, details } }`, class
    `ApiError` (status, code, message, details), timeout/network error jelas.
    Handler global `401` → bersihkan sesi + arahkan ke `/login`.
  - Modul per domain: `auth.ts`, `templates.ts`, `photos.ts`, `admin.ts`.
  - Semua tipe respons server dipetakan ke tipe client (lihat bagian
    Pemetaan Data).
- **State**:
  - Zustand hanya untuk auth/session (`user`, `token`, status bootstrap),
    toast, mute. Sesi disimpan di `localStorage` bila Remember me dicentang,
    selain itu `sessionStorage`; key berbeda/format aman. Saat app load,
    panggil `GET /api/auth/me` untuk validasi token; token invalid/expired
    → logout.
  - React Query (`@tanstack/react-query`) untuk seluruh server state:
    templates, admin templates/users/photos, gallery, mutations. Pasang
    `QueryClientProvider` di `main.tsx`. Query key terstruktur; invalidasi
    setelah mutation (create/update/delete template, upload/delete foto).
  - Hapus seluruh data mock/seed user/template/photo dan logic mock auth.
    Jangan mempertahankan mode mock ganda.

## Pemetaan Data Server → Client

- **User**: `{ id:number, username, email, role:'user'|'admin', createdAt }`.
  Token disimpan terpisah dari objek user. `admin` bukan field dari register.
- **Template server**: `{ id, name, slug, imageUrl, width, height, slots:
  Array<{x,y,w,h}>, isActive, createdAt, updatedAt }`. Client memakai
  `imageUrl` (bukan data URL), `width/height` asli untuk frame/komposisi,
  `isActive` untuk status; id berupa number (string di URL params).
- **Template create**: multipart `FormData` field `image` (File upload asli),
  `name` (string), `slots` (JSON string array). **Update**: `PATCH` JSON
  `{ name?, slots?, isActive? }`. **Ganti background**: `PUT
  /api/admin/templates/:id/image` multipart `image`.
- **Photo server**: `{ id, templateId, templateName, templateSlug, fileName,
  imageUrl, downloadUrl, width, height, fileSizeBytes, createdAt, expiresAt }`.
  Galeri/modal/admin menampilkan `imageUrl` (dan `downloadUrl` untuk unduh);
  tidak ada `slots/shots/transforms` di foto nyata karena file final sudah
  dikomposisi client. `expiresAt`/`createdAt` tetap ditampilkan.
- **Admin photo list**: item yang sama + `owner: { id, username, email }`.
- **Pagination server**: `{ data: [...], meta: { page, limit, total,
  totalPages } }`. Client memakai `limit` maks 100; halaman list memakai
  paginasi sederhana/load more. Untuk mencari user berdasarkan username di
  `/admin/users/:username`, gunakan data user dari list admin (atau iterasi
  halaman `GET /api/admin/users`) lalu panggil
  `GET /api/admin/photos?userId=<id>`.

## Pemetaan Endpoint per Halaman

| Halaman/Aksi | Endpoint |
| --- | --- |
| Register | `POST /api/auth/register` |
| Login / Login admin | `POST /api/auth/login` |
| Bootstrap sesi / Me | `GET /api/auth/me` |
| Landing CTA | cek sesi Zustand (guest/user/admin), tidak fetch khusus |
| `/templates` | `GET /api/templates?page=1&limit=100` |
| Photobooth buat foto | `POST /api/photos` multipart `image` JPEG final + `templateId` + `clientRequestId` (UUID per komposisi, dipakai ulang saat Retry; idempotent di server) |
| `/gallery` | `GET /api/photos?page=&limit=`, `DELETE /api/photos/:id` |
| Admin daftar template | `GET /api/admin/templates?page=&limit=` |
| Admin buat template | `POST /api/admin/templates` multipart `image`, `name`, `slots` (JSON string) |
| Admin edit template | `PATCH /api/admin/templates/:id` JSON `{ name?, slots?, isActive? }` |
| Admin ganti background | `PUT /api/admin/templates/:id/image` multipart `image` |
| Admin hapus template | `DELETE /api/admin/templates/:id` |
| Admin daftar user | `GET /api/admin/users?page=&limit=` |
| Admin foto semua user | `GET /api/admin/photos?page=&limit=` |
| Admin foto per user | `GET /api/admin/photos?page=&limit=&userId=<id>` |
| `/admin/photos` (galeri admin sendiri) | `GET /api/photos?page=&limit=` |

## Perubahan Per Area Client

### Auth & Guard

- Hapus tombol demo fill/akun mock; form login/register memanggil API nyata,
  menampilkan error validasi server (400/409/401) dalam English.
- Register memiliki field `Confirm password` (validasi harus sama dengan
  `Password` sebelum request dikirim; nilainya tidak dikirim ke server) dan
  tombol peek/show-hide password (ikon mata, `aria-label` English,
  `aria-pressed`, target sentuh ≥44px) untuk field password/confirm; error
  mismatch English jelas tanpa menghapus input. `autocomplete="new-password"`.
- Remember me memilih storage; logout memanggil `queryClient.clear()` dan
  hapus sesi. Guard route memakai user dari `/me`; admin route cek role.
- Copy panel login (30d private gallery / 1–6 frames) tetap.

### Landing

- Tidak fetch data kecuali status sesi. CTA `Open app` mengikuti role user.
  Semua copy English dan motion tetap.

### Templates User (`Gallery: Cards`)

- Query `GET /api/templates`; tampilkan hanya template aktif dari server.
- Kartu deck tetap memakai frame fixed-aspect `object-contain`; gambar dari
  `template.imageUrl`. Loading state (BrandLoader/skeleton) dan error state
  dengan tombol Retry; empty state tetap.
- `Start photobooth` → `/photobooth/:id` (template dari cache/query).

### Template Admin

- List `GET /api/admin/templates`; buat/edit/ganti background/hapus memakai
  multipart/JSON nyata; preview local upload boleh memakai object URL
  `URL.createObjectURL` sebelum disimpan, tetapi setelah simpan tampilkan
  data server (`imageUrl`, `width`, `height`, `slots`).
- Hapus template memanggil DELETE, lalu invalidasi query admin templates +
  templates user + admin photos (`templateName` snapshot tetap di foto).
- Slot editor tetap mengirim koordinat persen; `isActive`, nama, slot
  terisi dari data server saat edit.
- `Try template` membuka `/photobooth/:id`. Keputusan: tidak ada perubahan
  server; `POST /api/photos` tetap hanya menerima template aktif. Bila admin
  membuka template nonaktif, halaman photobooth menampilkan state penghalang
  berbahasa Inggris ("This template is inactive") dengan penjelasan bahwa
  template harus diaktifkan dulu untuk menjalankan sesi dan menyimpan foto,
  plus tombol `Edit template` dan `Back`. Sesi kamera tidak dimulai.

### Photobooth Nyata

- Ganti kamera dummy dengan `navigator.mediaDevices.getUserMedia({ video:
  { facingMode } })`: dukung kamera depan/belakang (enumerate device bila
  tersedia), minta izin lewat tombol/halaman yang jelas, pesan error
  English bila izin ditolak/perangkat tidak mendukung; hentikan semua
  track kamera saat unmount/restart.
- Countdown 5 detik + jeda 2 detik + jumlah jepretan `min(2×slot,10)` tanpa
  retake tetap persis seperti prototipe; setiap jepretan diambil dari video
  ke canvas → Blob JPEG (resolusi wajar, mis. sisi terpanjang 1600px),
  tampilkan thumbnail; jangan upload foto mentah ke server.
- Pilih foto sejumlah slot; tap foto lalu tap slot; Adjust photo pan/zoom
  tetap bekerja di atas foto asli dan transform diterapkan saat komposisi.
- Komposisi final di canvas:
  1. Muat background template dari `template.imageUrl` (ImageKit) dengan
     `crossOrigin="anonymous"`/fetch blob; **uji CORS ImageKit lebih awal**.
     Bila gambar gagal dimuat → error state English + Retry, jangan upload.
  2. Canvas ukuran `template.width × template.height`; gambar background di
     0,0; untuk tiap slot, potong area slot (persen × ukuran template),
     klip, gambar foto terpilih dengan cover + transform offset/scale.
  3. Export `canvas.toBlob('image/jpeg', 0.9)`; verifikasi ukuran ≤ 5 MB.
- Eject Polaroid + upload: setelah user selesai place dan menekan aksi lanjut,
  jalankan fase `eject` (animasi kamera depan + strip keluar, durasi
  `RESULT_EJECT_MS = 2200ms`) bersamaan dengan `POST /api/photos` multipart
  (`image`: Blob JPEG final, `templateId`, `clientRequestId`). Tunggu
  **keduanya** selesai baru tampilkan preview hasil (durasi efektif =
  max(2200ms, waktu request)). `clientRequestId` dibuat sekali per komposisi
  final dan dipakai ulang pada setiap Retry sampai sukses/ganti komposisi,
  sehingga replay setelah timeout/network mengembalikan foto yang sama (`200`)
  tanpa duplikat.
  - Sukses: foto sudah tersimpan di galeri server; tampilkan preview hasil
    (boleh memakai blob lokal untuk instant preview + `imageUrl/downloadUrl`
    dari respons), tombol `Open gallery` dan `Take another` (atau `Download`
    memakai `downloadUrl`). Tidak ada upload ganda; tombol `Save to gallery`
    lama diganti karena foto sudah tersimpan saat POST sukses.
  - Gagal: tetap di fase eject/error dengan pesan error server (413/422/502/
    network), tombol `Retry` (memakai blob dan `clientRequestId` yang sama)
    dan `Back`; jangan menampilkan foto sebagai tersimpan bila POST gagal.
  - Reduced-motion: animasi eject dilewati/dipersingkat, upload tetap jalan,
    tampilkan loading sederhana sampai sukses.
  - Sesi dengan template terhapus di tengah jalan: POST 404 → pesan jelas
    “Template is no longer available” + kembali ke `/templates`.
- Hapus pemakaian dummy `DummyPhoto` untuk hasil nyata; dummy hanya boleh
  untuk placeholder UI sebelum kamera siap.

### Gallery User

- `GET /api/photos` paginasi; kartu grid hanya preview foto clickable
  memakai `photo.imageUrl` di frame fixed-aspect `object-contain`; klik buka
  modal shared layout menampilkan `imageUrl` besar, metadata dari server,
  tombol Delete → `DELETE /api/photos/:id` (ConfirmDialog permanen) →
  invalidasi query gallery; Download memakai `downloadUrl` (atau buka/tab
  unduhan ImageKit `ik-attachment=true`), loading/disabled saat proses.
- Setelah hapus sukses modal menutup; 404 (sudah terhapus/expired) → refetch
  galeri dan tutup modal. Loading/error state jelas.
- Landing/template/gallery copy English tetap.

### Admin Users/Photos

- `/admin/users`: `GET /api/admin/users` (pagination/search bila perlu);
  jumlah foto bisa dihitung dari `GET /api/admin/photos` atau ringkasan
  sederhana; username link ke `/admin/users/:username`.
- `/admin/users/:username`: cari user id dari list admin → panggil
  `GET /api/admin/photos?userId=<id>`; tampilkan foto server; error user
  tidak ditemukan → state not found.
- `/admin/photos`: hanya foto admin login (`GET /api/photos`), kartu
  `object-contain`, modal shared layout atau kartu tetap sesuai prototipe.
- Tombol `Try Photobooth` admin tetap ke `/photobooth/:id` memakai template
  aktif atau pesan jelas bila nonaktif.

## Loading, Error, dan Keamanan Client

- Semua query menampilkan loading state (BrandLoader/skeleton) dan error
  state dengan tombol Retry; mutation menampilkan loading/disabled/aria-busy
  dan mencegah double-submit.
- 401 global → clear sesi + redirect `/login`; 403 → pesan akses ditolak;
  404/409/413/422/502 → pesan sesuai kode error server, tidak menampilkan
  stack trace.
- Jangan pernah menampilkan token/secret di log/UI; `Authorization` header
  hanya ke `VITE_API_URL`; jangan kirim token ke domain ImageKit.
- Semua URL unduhan dari server (`downloadUrl`) divalidasi sebelum dipakai
  sebagai anchor: hanya scheme `http:`/`https:` (HTTP hanya untuk localhost
  dev); scheme lain ditolak dengan toast dan tidak dieksekusi.
- Upload foto memakai `clientRequestId` unik per komposisi yang dipertahankan
  saat Retry, sehingga Retry setelah timeout/network tidak menggandakan foto.
- Path media ImageKit boleh dimuat sebagai `<img>`; untuk canvas hanya
  background template yang perlu CORS (uji!). `referance/` dan file mock
  seed tetap tidak dipakai runtime.

## Urutan Implementasi (Lokal)

1. Infrastruktur: `client/.env.example` + `.env.local`, API client wrapper,
   `QueryClientProvider`, auth Zustand + storage + `me` bootstrap, hapus
   mock auth/demo, guard route.
2. Templates user real + admin templates real (list/create/edit/PUT image/
   delete) dan halaman admin users/photos real.
3. Photobooth nyata: getUserMedia, capture, selection/place, adjust, canvas
   composition, CORS ImageKit check, upload multipart + eject sinkron, error/
   retry, gallery real + modal delete/download.
4. Hapus kode mock yang tidak terpakai (`seed.ts`, dummy photos/SVG
   composition untuk hasil nyata, logic mock); pastikan tidak ada data mock
   yang masih tampil.
5. Verifikasi end-to-end lokal + gate: lint/build/sloplint, test alur dengan
   API nyata, cek 360/390/768/1280, reduced-motion, error states.

## Acceptance Criteria

- Tidak ada request API yang berjalan saat build; semua panggilan hanya ke
  `VITE_API_URL` + aset lokal/ImageKit untuk media.
- Register/login/me/logout/remember me bekerja dengan API nyata; token
  kedaluwarsa/401 mengembalikan user ke login; admin route hanya untuk role
  admin; akun demo mock tidak ada lagi.
- `/templates` menampilkan template aktif dari server dalam Gallery: Cards
  dengan frame ratio-safe; loading/error/empty state bekerja.
- Admin dapat upload PNG/JPEG/WebP sebagai template lewat multipart, edit
  nama/slots/isActive, ganti background, menghapus template; daftar dan
  halaman user/foto memakai data server.
- Photobooth memakai kamera asli, aturan 5s/2s/min(2×slot,10) tetap, adjust
  pan/zoom bekerja, komposisi final JPEG di-upload via `POST /api/photos`,
  eject 2200ms berjalan paralel dengan upload, hasil masuk galeri; error
  upload menampilkan Retry tanpa kehilangan foto.
- Galeri menampilkan foto dari server, modal shared-layout dengan delete
  (ConfirmDialog) + download (downloadUrl) bekerja; setelah delete data
  refetch; foto kedaluwarsa tidak muncul.
- Semua copy UI English; `npm run lint`, `npm run build`, `sloplint` clean;
  tidak ada error console saat alur normal; `referance/` tidak dipakai.
- CORS ImageKit untuk canvas sudah diverifikasi; bila gagal ada penanganan
  error yang jelas dan dicatat sebagai risiko/blocker.

## Catatan/Risiko

- CORS ImageKit untuk menggambar background template ke canvas harus diuji
  paling awal (`crossOrigin="anonymous"`/fetch blob); ini bisa menjadi
  blocker komposisi client.
- Server `POST /api/photos` hanya menerima template `is_active=true`. Admin
  yang membuka template nonaktif mendapat state penghalang di photobooth
  (lihat bagian Template Admin); tidak ada perubahan kontrak server.
- Semua state server harus di-invalidate setelah mutation; hindari cache
  mock/Zustand untuk data server.
