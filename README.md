# SiPinjam — Sistem Informasi Peminjaman Alat Laboratorium

Tugas besar Pemrograman Web Lanjut (PWL) 2026.

SiPinjam memindahkan peminjaman alat laboratorium dari buku catatan ke aplikasi web:
mahasiswa mengajukan pinjaman secara online, laboran menyetujui atau menolak, dan stok
alat berubah otomatis di dalam satu transaksi database.

## Anggota kelompok

- **Nama:** Wadis Freandly
- **NIM:** F1D02310094

## Link aplikasi

- Front end: https://pwl26-proyek-akhir-one.vercel.app/login
- REST API: https://zippy-bravery-production-e1aeb58b.up.railway.app
- Dokumentasi API: [API.md](API.md)
- Kebijakan keamanan: [SECURITY.md](SECURITY.md)
- Laporan: [docs/](docs/)

## Fitur

| Peran | Yang bisa dilakukan |
|-------|---------------------|
| Tamu | Daftar akun mahasiswa, login |
| Mahasiswa | Melihat katalog alat (cari, filter, urutkan, paginasi), mengajukan peminjaman beberapa alat sekaligus, melihat dan membatalkan peminjamannya sendiri |
| Laboran | Menyetujui, menolak, dan mencatat pengembalian; mengelola alat, kategori, dan laboratorium; melihat daftar pengguna dan dasbor ringkasan |

Ada tiga proses yang memakai transaksi database (`prisma.$transaction`):

- **Ajukan:** membuat `peminjaman` dan `detail_peminjaman`.
- **Setujui:** status berubah dan stok berkurang. Jika satu alat saja stoknya kurang, semuanya di-rollback.
- **Kembalikan:** status berubah dan stok bertambah.

Dua laboran yang menekan "Setujui" bersamaan tidak bisa membuat stok minus. Hal ini diuji di `backend/tests/peminjaman.test.js`.

## Gambar alat

Gambar disimpan di [frontend/src/assets/gambar/](frontend/src/assets/gambar/README.md) dan tampil untuk kedua peran:
mahasiswa melihatnya di katalog, detail alat, dropdown pengajuan, dan detail peminjaman; laboran juga di
tabel kelola alat, dasbor, dan pratinjau form alat.

- **Foto per alat:** simpan di `frontend/src/assets/gambar/alat/` dengan nama file = kode alat,
  misalnya `MIK-001.jpg` untuk Arduino Uno R3 (format `.jpg`, `.png`, `.webp`, `.avif`).
- **Belum ada foto:** dipakai ilustrasi kategori dari `assets/gambar/kategori/` (nama file = nama kategori,
  mis. `alat-ukur.svg`), atau `umum.svg` untuk kategori lain.

Foto ikut di-build bersama front end, jadi foto baru perlu di-commit lalu di-deploy ulang. Unggah foto lewat
aplikasi tidak dibuat karena di rancangan termasuk di luar ruang lingkup.

Form pengajuan memakai dropdown alat bergambar yang bisa dicari dan kalender berbahasa Indonesia yang
menyorot rentang tanggal pinjam. Keduanya bisa dipakai penuh dengan keyboard (panah, Enter, Esc,
PageUp/PageDown untuk ganti bulan).

## Teknologi

| Bagian | Teknologi |
|--------|-----------|
| Backend | Node.js 24, Express 5, Joi, bcrypt, jsonwebtoken, helmet, express-rate-limit |
| Database | MySQL 8 dengan Prisma 7 (driver adapter `@prisma/adapter-mariadb`) |
| Front end | React 19, Vite, React Router, helper `api()` berbasis `fetch` |
| Pengujian | `node:test` (backend), Playwright (end-to-end), GitHub Actions |
| Rilis | Railway (MySQL, Backend, Frontend) |

## Menjalankan di komputer sendiri

### Prasyarat

- Node.js **24** atau lebih baru. Prisma 7 menghasilkan klien berformat `.ts` yang dijalankan langsung oleh Node 24.
- MySQL 8, misalnya dari Laragon atau XAMPP.

### 1. Backend

```bash
cd backend
npm install                  # otomatis menjalankan prisma generate
cp .env.example .env         # lalu isi DATABASE_URL dan JWT_SECRET
```

Contoh `DATABASE_URL` untuk Laragon (user `root` tanpa password):

```
DATABASE_URL="mysql://root:@localhost:3306/sipinjam"
```

Buat `JWT_SECRET` dengan `node -p "require('crypto').randomBytes(48).toString('hex')"`, lalu jalankan:

```bash
npm run migrate:dev          # membuat database dan tabel
npm run seed                 # mengisi data demo (MENGHAPUS data lama)
npm run dev                  # API di http://localhost:3000
```

### 2. Front end

```bash
cd frontend
npm install
cp .env.example .env         # VITE_API_URL="http://localhost:3000"
npm run dev                  # buka http://localhost:5173
```

### Akun demo (dari `npm run seed`)

> Akun ini khusus data demo. Jangan pakai password ini di database produksi yang berisi data asli.

| Role | Email | Password |
|------|-------|----------|
| Laboran | laboran@sipinjam.test | laboran123 |
| Mahasiswa | andi@sipinjam.test | mahasiswa123 |
| Mahasiswa | budi@sipinjam.test | mahasiswa123 |
| Mahasiswa | citra@sipinjam.test | mahasiswa123 |

Data seed berisi 3 laboratorium, 5 kategori, dan 20 alat (2 di antaranya stok habis), serta 6 peminjaman yang mewakili semua status.

## Pengujian

```bash
# Backend: skema Joi, regresi keamanan, transaksi peminjaman (butuh database dari .env)
cd backend && npm test

# End-to-end: alur ajukan -> setujui -> kembalikan, pesan error form, kalender, guard login
cd frontend
npx playwright install chromium   # sekali saja
npm run test:e2e                  # backend & front end dinyalakan otomatis
```

GitHub Actions ([.github/workflows/ci.yml](.github/workflows/ci.yml)) menjalankan audit dependensi, tes backend, dan tes end-to-end dengan MySQL sementara di setiap push.

## Perintah penting

| Folder | Perintah | Fungsi |
|--------|----------|--------|
| backend | `npm run dev` | Server dengan auto-reload |
| backend | `npm start` | Server produksi |
| backend | `npm run migrate:dev` | Membuat migrasi baru saat `schema.prisma` berubah |
| backend | `npm run migrate` | Menerapkan migrasi (`prisma migrate deploy`), dipakai di Railway |
| backend | `npm run seed` | Mengisi ulang data demo |
| backend | `npm run studio` | Membuka Prisma Studio |
| frontend | `npm run build` | Build produksi ke `dist/` |

## Struktur folder

```
pwl26-proyek-akhir/
├── backend/
│   ├── prisma/
│   │   ├── schema.prisma          # 6 model: users, laboratorium, kategori, alat, peminjaman, detail_peminjaman
│   │   ├── migrations/
│   │   └── seed.js                # akun demo, lab, kategori, alat, peminjaman
│   ├── prisma.config.js           # konfigurasi Prisma 7 (URL database dari env)
│   ├── src/
│   │   ├── controllers/           # auth, alat, kategori, laboratorium, peminjaman, user, statistik
│   │   ├── routes/                # satu file per kelompok endpoint + index.js
│   │   ├── middleware/            # auth (butuhLogin, butuhRole), validasi, errorHandler, notFound
│   │   ├── utils/                 # HttpError, skema (Joi), paginasi, tanggal, bacaId
│   │   ├── lib/prisma.js          # PrismaClient + adapter MySQL
│   │   ├── app.js                 # helmet, cors, json, routes, notFound, errorHandler
│   │   └── server.js              # app.listen(PORT)
│   └── tests/                     # skema, keamanan, peminjaman (node:test)
├── frontend/
│   ├── src/
│   │   ├── pages/                 # 15 halaman (lihat tabel di bawah)
│   │   ├── components/            # NavBar (sidebar), KepalaHalaman, PilihOpsi (dropdown seragam), PilihAlat, PilihTanggal, Ikon, ...
│   │   ├── hooks/                 # useMuat (4 keadaan data), useAksiPeminjaman, useQueryUrl, useCariTunda
│   │   ├── router/index.js        # daftar route + guard login dan role
│   │   ├── services/              # api.js, auth.js, format.js, gambar.js, ...
│   │   └── assets/
│   │       ├── gambar/            # alat/ (foto per kode alat), kategori/ (ilustrasi bawaan)
│   │       └── style.css          # CSS mobile-first
│   └── e2e/peminjaman.spec.js     # Playwright
├── docs/                          # laporan PDF
├── API.md
├── SECURITY.md
└── .github/workflows/ci.yml
```

### Halaman front end

| Path | Halaman | Akses |
|------|---------|-------|
| `/login`, `/daftar` | Login dan daftar akun | tamu |
| `/alat` | Katalog alat: cari, filter, urutkan, paginasi | login |
| `/alat/:id` | Detail alat | login |
| `/pinjam` | Form pengajuan peminjaman | mahasiswa |
| `/peminjaman` | Daftar peminjaman (mahasiswa: miliknya, laboran: semua + tombol proses) | login |
| `/peminjaman/:id` | Detail peminjaman dan riwayat status | pemilik atau laboran |
| `/kelola/alat`, `/kelola/alat/baru`, `/kelola/alat/:id/ubah` | Kelola alat | laboran |
| `/kelola/master` | Kategori dan laboratorium (dua tab) | laboran |
| `/kelola/pengguna` | Daftar pengguna | laboran |
| `/dasbor` | Ringkasan laboran | laboran |
| `/profil` | Profil | login |
| `/terlarang`, lainnya | Halaman 403 dan 404 | semua |

## Rilis ke Railway

1. Push repo ini ke GitHub.
2. Buat project Railway kosong, lalu tambah layanan **MySQL**.
3. Buat layanan **Backend** dari repo dengan:
   - Root Directory `/backend`
   - Pre-deploy Command `npm run migrate`
   - Generate domain
4. Buat layanan **Frontend** dari repo yang sama dengan Root Directory `/frontend`, isi `VITE_API_URL`, lalu generate domain.
5. Isi `CORS_ORIGIN` di Backend, lalu redeploy.
6. Jalankan seed sekali: ganti sementara Pre-deploy Command ke `npm run seed`, lalu kembalikan ke `npm run migrate`.
7. Uji dengan `curl` ke API, login dari HP, lalu jalankan alur ajukan → setujui → kembalikan.

| Variabel | Layanan | Nilai di Railway |
|----------|---------|------------------|
| `DATABASE_URL` | Backend | `${{MySQL.MYSQL_URL}}` |
| `JWT_SECRET` | Backend | string acak 48 byte, berbeda dari nilai lokal |
| `CORS_ORIGIN` | Backend | `https://${{Frontend.RAILWAY_PUBLIC_DOMAIN}}` (tanpa `/` di akhir) |
| `NODE_ENV` | Backend | `production` |
| `RAILPACK_NODE_VERSION` | Backend | `24` |
| `VITE_API_URL` | Frontend | `https://${{Backend.RAILWAY_PUBLIC_DOMAIN}}`. Ditanam saat build; jika diubah, front end harus di-redeploy. |

## Pembagian tugas

- Skema database, seed, autentikasi, transaksi peminjaman
- CRUD API, dokumentasi (API.md), pengujian
- Front end dan tampilan responsif
- Rilis ke Railway dan latihan demo

## Deklarasi penggunaan AI

Saya memakai AI sebagai alat bantu belajar. Tabel ini mencatat di bagian mana AI dipakai, untuk apa, dan bagaimana saya memeriksa hasilnya.

| Alat AI | Bagian (file / fitur) | Untuk apa | Cara saya memeriksa hasilnya |
|---------|-----------------------|-----------|------------------------------|
| Claude Code (Anthropic) | Struktur folder `backend/` dan `frontend/` | Menyusun struktur folder dan pembagian file proyek | Menelusuri satu request dari awal sampai akhir (`routes` → middleware → `controllers` → `lib/prisma.js`) dan memastikan bisa menjelaskan fungsi setiap folder|
| Claude Code (Anthropic) | Database: `backend/prisma/schema.prisma`, `prisma/migrations/`, `prisma/seed.js` | Membuat skema 6 tabel beserta relasinya, migrasi awal, dan data demo | Menjalankan `npm run migrate:dev` dan `npm run seed` di MySQL lokal, lalu memeriksa tabel, relasi, dan data demo lewat Prisma Studio (`npm run studio`), termasuk relasi banyak-ke-banyak `peminjaman` ↔ `alat` lewat `detail_peminjaman` |
| Claude Code (Anthropic) | API: `backend/src/` (controllers, routes, middleware, `utils/skema.js`) | Membuat login/daftar dengan JWT, CRUD alat, kategori, lab, dan pengguna, transaksi ajukan–setujui–tolak–kembalikan beserta pengecekan stok, validasi Joi, penanganan error, rate limit, helmet, dan CORS | Menjalankan `npm test` sampai semua tes lulus; mencoba endpoint langsung dengan curl/Postman (tanpa token → 401, role salah → 403, stok kurang → 409, body salah → 422); dan membaca fungsi `setujui` baris per baris sampai bisa menjelaskan transaksi dan pengecekan stoknya |
| Claude Code (Anthropic) | Front end: `frontend/src/pages/`, `components/`, `router/`, `services/`, `hooks/` | Membuat 15 halaman React, guard login dan role di router, helper pemanggil API, dropdown (`PilihOpsi`, `PilihAlat`), kalender (`PilihTanggal`), sidebar, tabel, dan dialog | Mencoba semua halaman sebagai mahasiswa dan laboran di laptop dan HP; membuka halaman laboran saat login sebagai mahasiswa (harus diarahkan ke halaman Akses ditolak); dan memakai dropdown serta kalender dengan keyboard |