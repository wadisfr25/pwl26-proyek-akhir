# Folder gambar SiPinjam

```
gambar/
├── alat/       # foto khusus per alat
└── kategori/   # ilustrasi bawaan per kategori (dipakai jika alat belum punya foto)
```

## Menambah foto alat

1. Simpan foto di `alat/` dengan **nama file = kode alat**, misalnya `MIK-001.jpg` untuk Arduino Uno R3.
   Format yang dibaca: `.jpg`, `.jpeg`, `.png`, `.webp`, `.avif`.
2. Saat `npm run dev`, foto langsung muncul (halaman dimuat ulang otomatis).
   Untuk versi online (Railway), commit foto lalu deploy ulang front end.

Saran: rasio 4:3 (mis. 800×600 px) dan ukuran di bawah 200 KB. Gunakan foto milik sendiri
atau foto yang lisensinya mengizinkan.

Foto tampil di katalog, detail alat, dropdown pengajuan, detail peminjaman, dan tabel kelola
alat, baik untuk role mahasiswa maupun laboran.

## Ilustrasi kategori

Nama file mengikuti nama kategori dalam huruf kecil dengan tanda minus, misalnya
kategori "Alat Ukur" memakai `alat-ukur.svg`. Kategori yang belum punya ilustrasi memakai
`umum.svg`.
