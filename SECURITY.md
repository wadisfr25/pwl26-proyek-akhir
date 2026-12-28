# Keamanan SiPinjam

## Melaporkan celah keamanan

Jika menemukan celah keamanan, jangan membukanya sebagai issue publik. Hubungi anggota
kelompok (lihat [README.md](README.md)) secara langsung dan sertakan langkah untuk mereproduksinya.

## Langkah pengamanan yang diterapkan

| Ancaman | Penanganan | Lokasi |
|---------|-----------|--------|
| Password bocor dari database | Password disimpan sebagai hash bcrypt (10 putaran), tidak pernah dikirim di respons API | `controllers/auth.controller.js` |
| Menebak email terdaftar dari waktu respons login | Email yang tidak terdaftar tetap dibandingkan dengan hash pengganti, sehingga lama respons sama | `controllers/auth.controller.js` |
| Brute force login | Maksimal 10 login gagal per 15 menit per IP (`express-rate-limit`), lalu 429 | `routes/auth.routes.js` |
| Token palsu | JWT diverifikasi dengan `JWT_SECRET` dan hanya algoritma HS256 (token `alg: none` ditolak) | `middleware/auth.js` |
| Mahasiswa memakai fitur laboran | Role dicek di server dengan `butuhRole(...)` di setiap route. Guard di front end hanya untuk kenyamanan. | `routes/*.routes.js` |
| Melihat data peminjaman orang lain (IDOR) | Kepemilikan dicek di controller. Milik orang lain dijawab 404 agar keberadaan data tidak bocor. | `controllers/peminjaman.controller.js` |
| Menaikkan role saat daftar (mass assignment) | Joi `stripUnknown` membuang field asing; role selalu `mahasiswa` | `utils/skema.js` |
| Input berbahaya atau tidak valid | Semua body divalidasi Joi; query paginasi dan urutan dibatasi daftar putih (mencegah `urutkan=password`) | `utils/skema.js`, `utils/paginasi.js` |
| SQL injection | Semua query lewat Prisma (parameterized) | — |
| Stok minus karena dua persetujuan bersamaan (race condition) | `updateMany` dengan syarat `stokTersedia >= jumlah` di dalam transaksi, baris dikunci berurutan per `alatId` | `controllers/peminjaman.controller.js` |
| Bocoran detail error | `errorHandler` hanya mengirim pesan umum untuk error 500; stack trace dan pesan SQL hanya ada di log server | `middleware/errorHandler.js` |
| Header HTTP lemah | `helmet` (nosniff, frameguard, HSTS, dan lain-lain); header `X-Powered-By` dihapus | `app.js` |
| Akses API dari situs lain | CORS hanya mengizinkan origin di `CORS_ORIGIN` | `app.js` |
| Body request sangat besar | `express.json({ limit: '100kb' })` | `app.js` |
| Rahasia masuk repo | `.env` ada di `.gitignore`; repo hanya berisi `.env.example`; `JWT_SECRET` tidak pernah memakai awalan `VITE_` | `.gitignore` |
| Dependensi rentan | `npm audit --omit=dev --audit-level=high` dijalankan di CI | `.github/workflows/ci.yml` |

Catatan tentang `overrides` di `backend/package.json`: paket `effect` dipaksa ke 3.22.6. Versi
3.20.0 yang dibawa Prisma 7 terkena ReDoS (GHSA-7589-6fvf-x4pw). Hapus override ini jika Prisma
sudah membawa versi yang aman.

## Keterbatasan yang diketahui

- Token JWT disimpan di `localStorage`. Token ini bisa dicuri jika ada celah XSS. React sudah
  meng-escape semua teks yang ditampilkan dan aplikasi tidak memakai `dangerouslySetInnerHTML`.
- Role di dalam token baru berubah setelah user login ulang (token berlaku 1 hari).
- Tidak ada pencabutan token sebelum kedaluwarsa (logout hanya menghapus token di browser).

## Pengujian regresi keamanan

`backend/tests/keamanan.test.js` memeriksa hal-hal berikut:

- 401 tanpa token, dengan token palsu, dan dengan `alg: none`
- 403 untuk role yang salah
- 400 untuk JSON rusak tanpa stack trace
- header helmet dan CORS
- 429 setelah 10 login gagal

`backend/tests/peminjaman.test.js` memeriksa:

- 404 saat mahasiswa membuka peminjaman milik orang lain
- rollback transaksi
- stok yang tidak bisa minus saat dua persetujuan berjalan bersamaan
