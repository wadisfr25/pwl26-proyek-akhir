# Dokumentasi REST API SiPinjam

- Base URL lokal: `http://localhost:3000`
- Format: JSON (`Content-Type: application/json`)
- Autentikasi: semua endpoint selain `POST /auth/register` dan `POST /auth/login` membutuhkan header `Authorization: Bearer <token>`.

## Bentuk respons

Respons berhasil:

```json
{ "data": { } }
```

Respons daftar dengan paginasi:

```json
{ "data": [ ], "meta": { "halaman": 1, "ukuran": 10, "total": 20, "totalHalaman": 2 } }
```

Respons error:

```json
{
  "error": {
    "kode": "VALIDATION_ERROR",
    "pesan": "Data yang dikirim belum valid",
    "detail": [{ "field": "keperluan", "pesan": "Jelaskan keperluan minimal 10 karakter." }]
  }
}
```

`detail` hanya ada pada error validasi (422) dan sebagian error 409. `field` memakai path yang sama dengan body, misalnya `items.0.jumlah`.

| Status | Kode | Penyebab |
|--------|------|----------|
| 400 | `QUERY_TIDAK_VALID` | Query paginasi, urutan, atau filter salah |
| 400 | `JSON_TIDAK_VALID` | Body bukan JSON yang valid |
| 401 | `BUTUH_LOGIN` | Header Authorization tidak ada |
| 401 | `TOKEN_TIDAK_VALID` | Token salah atau kedaluwarsa |
| 401 | `LOGIN_GAGAL` | Email atau password salah |
| 403 | `AKSES_DITOLAK` | Role tidak sesuai |
| 404 | `TIDAK_DITEMUKAN` | Data atau route tidak ada (termasuk peminjaman milik orang lain) |
| 409 | `DATA_GANDA` | Nilai unik sudah dipakai (email, NIM, kode alat, nama kategori/lab) |
| 409 | `DATA_MASIH_DIPAKAI` | Data masih dirujuk data lain sehingga tidak bisa dihapus |
| 409 | `STOK_TIDAK_CUKUP` | Jumlah melebihi stok tersedia |
| 409 | `STOK_TIDAK_VALID` | Stok total diubah di bawah jumlah yang sedang dipinjam |
| 409 | `STATUS_TIDAK_VALID` | Perpindahan status tidak diizinkan |
| 409 | `KONFLIK_TRANSAKSI` | Transaksi bentrok dengan proses lain; coba lagi |
| 422 | `VALIDATION_ERROR` | Body tidak lolos skema Joi |
| 429 | `TERLALU_BANYAK_PERCOBAAN` | Lebih dari 10 login gagal dalam 15 menit |
| 500 | `KESALAHAN_SERVER` | Error lain; detailnya hanya ada di log server |

## Query paginasi

Query ini berlaku untuk `GET /alat`, `GET /peminjaman`, dan `GET /users`.

| Query | Bawaan | Keterangan |
|-------|--------|------------|
| `halaman` | 1 | ≥ 1 |
| `ukuran` | 10 | 1–100 |
| `urutkan` | per endpoint | Nilai di luar daftar menghasilkan 400 |
| `arah` | per endpoint | `asc` atau `desc` |

---

## Auth

### POST /auth/register — publik

Mendaftarkan akun. Role selalu `mahasiswa`; field `role` di body diabaikan.

```json
{ "nama": "Andi Pratama", "nim": "2201001", "email": "andi@kampus.ac.id", "password": "rahasia123" }
```

| Field | Aturan |
|-------|--------|
| nama | 3–100 karakter |
| nim | 5–20 angka, unik |
| email | email valid, maksimal 100 karakter, unik (disimpan huruf kecil) |
| password | 8–72 karakter |

Status: `201` user tanpa password · `409 DATA_GANDA` email/NIM sudah dipakai · `422`

### POST /auth/login — publik

```json
{ "email": "andi@sipinjam.test", "password": "mahasiswa123" }
```

`200`:

```json
{ "data": { "token": "eyJ...", "user": { "id": 2, "nama": "Andi Pratama", "email": "andi@sipinjam.test", "nim": "2201001", "role": "mahasiswa", "createdAt": "..." } } }
```

Status: `401 LOGIN_GAGAL` · `422` · `429`. Token berlaku sesuai `JWT_EXPIRES_IN` (bawaan 1 hari).

### GET /auth/saya — login

Mengembalikan profil user dari token.

---

## Alat

### GET /alat — login

| Query | Keterangan |
|-------|------------|
| `cari` | Cocok sebagian dengan nama atau kode |
| `kategoriId`, `laboratoriumId` | Filter id |
| `tersedia=true` | Hanya alat dengan `stokTersedia > 0` |
| `urutkan` | `nama` (bawaan), `kode`, `stokTersedia`, `createdAt` |
| `arah` | `asc` (bawaan) / `desc` |

Setiap item berisi `kategori { id, nama }` dan `laboratorium { id, nama, lokasi }`.

### GET /alat/:id — login

Detail alat beserta kategori dan laboratorium. Status: `404`.

### POST /alat — laboran

```json
{
  "kode": "JAR-006",
  "nama": "Router MikroTik RB951",
  "deskripsi": "opsional",
  "stokTotal": 4,
  "kondisi": "baik",
  "kategoriId": 1,
  "laboratoriumId": 1
}
```

| Field | Aturan |
|-------|--------|
| kode | 3–20 karakter (huruf, angka, `-`), unik, disimpan huruf besar |
| nama | 3–100 karakter |
| stokTotal | bilangan bulat 0–10.000 |
| kondisi | `baik` (bawaan), `rusak ringan`, atau `rusak berat` |
| kategoriId, laboratoriumId | harus ada; jika tidak, 422 pada field tersebut |

Nilai awal `stokTersedia` sama dengan `stokTotal`. Status: `201` · `409 DATA_GANDA` (kode) · `422`.

### PUT /alat/:id — laboran

Body sama dengan POST. Perubahan `stokTotal` ikut menggeser `stokTersedia` sebesar selisihnya. Jika hasilnya minus karena ada unit yang sedang dipinjam, API menjawab `409 STOK_TIDAK_VALID`.

### DELETE /alat/:id — laboran

Status: `204` · `404` · `409 DATA_MASIH_DIPAKAI` jika alat pernah dipinjam.

---

## Kategori dan laboratorium

| Method | Endpoint | Akses | Body |
|--------|----------|-------|------|
| GET | `/kategori` | login | — |
| POST | `/kategori` | laboran | `{ "nama": "Jaringan" }` (2–50 karakter, unik) |
| PUT | `/kategori/:id` | laboran | sama dengan POST |
| DELETE | `/kategori/:id` | laboran | — |
| GET | `/laboratorium` | login | — |
| POST | `/laboratorium` | laboran | `{ "nama": "Lab Jaringan", "lokasi": "Gedung A Lt. 2" }` |
| PUT | `/laboratorium/:id` | laboran | sama dengan POST |
| DELETE | `/laboratorium/:id` | laboran | — |

GET mengembalikan daftar urut nama beserta `_count.alat`. Status khusus: `409 DATA_GANDA` (nama ganda) · `409 DATA_MASIH_DIPAKAI` (masih dipakai alat) · `404`.

---

## Peminjaman

Alur status:

| Dari | Ke | Oleh | Endpoint | Transaksi |
|------|----|------|----------|-----------|
| (baru) | MENUNGGU | mahasiswa | `POST /peminjaman` | Ya |
| MENUNGGU | DISETUJUI | laboran | `PATCH /peminjaman/:id/setujui` | Ya, stok berkurang |
| DISETUJUI | DIKEMBALIKAN | laboran | `PATCH /peminjaman/:id/kembalikan` | Ya, stok bertambah |
| MENUNGGU | DITOLAK | laboran | `PATCH /peminjaman/:id/tolak` | — |
| MENUNGGU | DIBATALKAN | mahasiswa pemilik | `PATCH /peminjaman/:id/batal` | — |

Perpindahan lain menghasilkan `409 STATUS_TIDAK_VALID`.

### GET /peminjaman — login

Mahasiswa hanya melihat peminjamannya sendiri; laboran melihat semua.

| Query | Keterangan |
|-------|------------|
| `status` | `MENUNGGU`, `DISETUJUI`, `DITOLAK`, `DIBATALKAN`, `DIKEMBALIKAN` |
| `cari` | Khusus laboran: nama atau NIM peminjam |
| `urutkan` | `createdAt` (bawaan), `tanggalPinjam`, `tanggalRencanaKembali` |
| `arah` | `desc` (bawaan) / `asc` |

### GET /peminjaman/:id — pemilik atau laboran

Detail peminjaman dengan `peminjam`, `diprosesOleh`, dan `detail[]` (setiap item berisi `alat`). Jika mahasiswa membuka milik orang lain, API menjawab `404` supaya keberadaan data tidak bocor.

### POST /peminjaman — mahasiswa

```json
{
  "keperluan": "Praktikum Jaringan Komputer modul routing statis",
  "tanggalPinjam": "2026-12-10",
  "tanggalRencanaKembali": "2026-12-13",
  "items": [
    { "alatId": 1, "jumlah": 2 },
    { "alatId": 4, "jumlah": 1 }
  ]
}
```

| Field | Aturan |
|-------|--------|
| keperluan | 10–255 karakter |
| tanggalPinjam | tanggal ISO, tidak boleh sebelum hari ini (WIB) |
| tanggalRencanaKembali | tidak sebelum tanggal pinjam, maksimal 14 hari |
| items | 1–10 item, `alatId` tidak boleh dobel, `jumlah` 1–10 |

Stok belum dikurangi saat pengajuan. Status: `201` · `404` alat tidak ada · `409 STOK_TIDAK_CUKUP` · `422`.

### PATCH /peminjaman/:id/setujui — laboran

Mengurangi stok setiap alat di dalam satu transaksi. Jika satu alat saja kurang, seluruh perubahan di-rollback dan status tetap MENUNGGU. Status: `200` · `404` · `409 STATUS_TIDAK_VALID` · `409 STOK_TIDAK_CUKUP`.

### PATCH /peminjaman/:id/tolak — laboran

Body: `{ "catatanLaboran": "Alat sedang dikalibrasi" }`, 5–255 karakter dan wajib. Status: `200` · `404` · `409` · `422`.

### PATCH /peminjaman/:id/kembalikan — laboran

Mengisi `tanggalDikembalikan` dan menambah stok setiap alat di dalam satu transaksi. Status: `200` · `404` · `409`.

### PATCH /peminjaman/:id/batal — mahasiswa pemilik

Hanya untuk status MENUNGGU. Status: `200` · `404` · `409`.

---

## Pengguna dan statistik

### GET /users — laboran

Query: `role` (`mahasiswa` / `laboran`), `cari` (nama, email, atau NIM), `urutkan` (`nama` / `createdAt`), dan paginasi. Setiap item berisi `_count.peminjaman` dan tidak pernah berisi password.

### GET /statistik — laboran

```json
{
  "data": {
    "menunggu": 2,
    "dipinjam": 1,
    "terlambat": 0,
    "alatHabis": 2,
    "totalAlat": 20,
    "pengajuanTerbaru": [ ],
    "daftarAlatHabis": [
      { "id": 11, "kode": "MUL-001", "nama": "Kamera Mirrorless Sony A6400", "stokTotal": 2, "kategori": { "nama": "Multimedia" } }
    ]
  }
}
```

---

## Contoh dengan curl

```bash
# Login
curl -s -X POST http://localhost:3000/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"laboran@sipinjam.test","password":"laboran123"}'

# Pakai token
TOKEN="eyJ..."
curl -s "http://localhost:3000/alat?tersedia=true&urutkan=stokTersedia&arah=desc" \
  -H "Authorization: Bearer $TOKEN"

curl -s -X PATCH http://localhost:3000/peminjaman/1/setujui \
  -H "Authorization: Bearer $TOKEN"
```
