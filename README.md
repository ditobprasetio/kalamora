# Kalamora

Photobox web mobile-first: user memilih template, mengambil foto di photobooth,
lalu melihat dan mengunduh hasilnya di galeri. Admin mengelola template dan
melihat foto user. Repo ini monorepo berisi client, server API, dan dokumen
produk.

Status saat ini:

- `server/` — API MVP (Express 5 + PostgreSQL/Sequelize + ImageKit) berjalan
  dan teruji: auth real, templates admin/user, upload/ganti/hapus gambar ke
  ImageKit, upload foto user, galeri retensi 30 hari, hapus foto + antrean
  hapus ImageKit, serta halaman admin users/photos.
- `client/` — React 19 + Vite + TypeScript + Tailwind 4 sudah terintegrasi ke
  API lokal: auth real, template admin/user dengan upload ImageKit, photobooth
  kamera asli + komposisi canvas + upload `POST /api/photos`, galeri 30 hari
  real, dan halaman admin.
- Integrasi lokal sudah terverifikasi end-to-end. Deploy produksi belum
  dikerjakan. Detail kontrak ada di `docs/specs/client-api-integration.md` dan
  `docs/specs/server-core.md`.

## Struktur repo

```
client/                  React 19 + Vite + TypeScript + Tailwind 4 (API real)
server/                  Express 5 + Sequelize 6/pg + Zod + Multer + ImageKit
  postman/               koleksi Postman endpoint server
docs/specs/              spec server-core, client-api-integration, dll.
docs/design/             peta halaman dan catatan desain
docs/brand/              panduan brand
assets/brand/kalamora/   brand kit
referance/               referensi lokal (di-ignore)
```

## Prasyarat

- Node.js 20+ dan npm
- PostgreSQL lokal (database development dan test)
- Akun ImageKit (url endpoint, public key, private key)

## Menjalankan server lokal

```bash
cd server
npm install
cp .env.example .env
```

Isi `server/.env` dengan nilai asli Anda (contoh placeholder):

```env
DATABASE_URL=postgres://USER:PASSWORD@localhost:5432/kalamora_development
CORS_ORIGIN=http://localhost:5173
JWT_SECRET=isi-dengan-secret-minimal-32-karakter
IMAGEKIT_URL_ENDPOINT=https://ik.imagekit.io/your_id
IMAGEKIT_PUBLIC_KEY=your_public_key
IMAGEKIT_PRIVATE_KEY=your_private_key
ADMIN_USERNAME=admin
ADMIN_EMAIL=admin@example.com
ADMIN_PASSWORD=isi-password-admin-kuat
```

Jangan commit `server/.env`; hanya `.env.example` yang masuk repo. Secret asli
tidak boleh ditulis di README atau file tracked lain. Kredensial admin dibuat
dari `ADMIN_USERNAME`/`ADMIN_EMAIL`/`ADMIN_PASSWORD` di env saat seeder
dijalankan; gunakan nilai itu untuk login admin.

Siapkan database lalu jalankan migrasi, seed admin, dan server:

```bash
createdb kalamora_development
npm run db:migrate
npm run db:seed:admin
npm run dev
```

Server berjalan di `http://localhost:3000`. Migrasi bisa di-rollback dengan
`npm run db:migrate:undo`. Kontrak endpoint lengkap ada di
`docs/specs/server-core.md`; koleksi siap pakai ada di
`server/postman/kalamora.postman_collection.json`.

## Menjalankan client lokal

```bash
cd client
npm install
cp .env.example .env.local
```

Isi `client/.env.local` (masuk `.gitignore`):

```env
VITE_API_URL=http://localhost:3000
```

Jalankan client:

```bash
npm run dev
```

Buka `http://localhost:5173` dengan server API tetap berjalan. Kamera asli
membutuhkan konteks aman: `http://localhost` atau HTTPS, plus izin kamera dari
browser. Jika izin ditolak atau kamera tidak tersedia, photobooth menampilkan
pesan error dan tombol untuk mencoba lagi. Font dan aset dipakai dari lokal.

## Test dan build

Server (butuh database PostgreSQL `kalamora_test`; schema test dibuat otomatis
oleh helper):

```bash
cd server
npm test          # Jest + Supertest, 9 suite / 24 test
```

Client:

```bash
cd client
npm run lint
npm run build
```

Gate tambahan bila `sloplint` tersedia di environment Anda: jalankan `sloplint`
dari root repo. Semua gate harus bersih sebelum menyerahkan perubahan.

## Catatan branch dan ignore

- Branch pengembangan utama: `development`. Jangan commit/push tanpa instruksi.
- Yang di-ignore antara lain `node_modules/`, `dist/`, `coverage/`, `*.local`,
  `.env` / `.env.*` (kecuali `.env.example`), serta folder lokal `referance/`
  (dan `template/` bila dipakai lokal).
- Jangan mengubah `docs/specs/` (milik PM), `docs/brand/`, atau `docs/design/`
  tanpa koordinasi; perubahan server dicatat di kontrak/spec terkait.
