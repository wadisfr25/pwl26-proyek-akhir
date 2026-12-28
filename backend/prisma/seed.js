// Data demo SiPinjam. Aman dijalankan berulang: semua data lama DIHAPUS dulu
// (anak dulu, lalu induk), kemudian diisi ulang dengan id tetap.
// PERINGATAN: jangan jalankan di database yang sudah berisi data asli.

import 'dotenv/config';
import bcrypt from 'bcrypt';
import prisma from '../src/lib/prisma.js';
import { hariIni, geserHari, keTanggal } from '../src/utils/tanggal.js';

const PASSWORD_LABORAN = 'laboran123';
const PASSWORD_MAHASISWA = 'mahasiswa123';

const users = [
  { id: 1, nama: 'Laboran Demo', email: 'laboran@sipinjam.test', nim: null, role: 'laboran' },
  { id: 2, nama: 'Andi Pratama', email: 'andi@sipinjam.test', nim: '2201001', role: 'mahasiswa' },
  { id: 3, nama: 'Budi Santoso', email: 'budi@sipinjam.test', nim: '2201002', role: 'mahasiswa' },
  { id: 4, nama: 'Citra Lestari', email: 'citra@sipinjam.test', nim: '2201003', role: 'mahasiswa' },
];

const laboratorium = [
  { id: 1, nama: 'Lab Jaringan Komputer', lokasi: 'Gedung A Lantai 2' },
  { id: 2, nama: 'Lab Rekayasa Perangkat Lunak', lokasi: 'Gedung A Lantai 3' },
  { id: 3, nama: 'Lab Multimedia', lokasi: 'Gedung B Lantai 1' },
];

const kategori = [
  { id: 1, nama: 'Jaringan' },
  { id: 2, nama: 'Mikrokontroler' },
  { id: 3, nama: 'Multimedia' },
  { id: 4, nama: 'Komputer' },
  { id: 5, nama: 'Alat Ukur' },
];

// [id, kode, nama, stokTotal, kategoriId, laboratoriumId, kondisi?, deskripsi?]
const alat = [
  [1, 'JAR-001', 'Router MikroTik hAP ac2', 6, 1, 1],
  [2, 'JAR-002', 'Switch Cisco Catalyst 2960 24 Port', 4, 1, 1],
  [3, 'JAR-003', 'Kabel UTP Cat6 Gulungan 50 m', 10, 1, 1],
  [4, 'JAR-004', 'Tang Crimping RJ45', 8, 1, 1],
  [5, 'JAR-005', 'Access Point Ubiquiti UniFi', 3, 1, 1],
  [6, 'MIK-001', 'Arduino Uno R3', 15, 2, 2],
  [7, 'MIK-002', 'ESP32 DevKit V1', 12, 2, 2],
  [8, 'MIK-003', 'Raspberry Pi 4 Model B 4GB', 5, 2, 2],
  [9, 'MIK-004', 'Kit Sensor 37 in 1', 4, 2, 2],
  [10, 'MIK-005', 'Breadboard 830 Titik', 20, 2, 2],
  [11, 'MUL-001', 'Kamera Mirrorless Sony A6400', 2, 3, 3],
  [12, 'MUL-002', 'Tripod Kamera', 4, 3, 3],
  [13, 'MUL-003', 'Mikrofon Kondenser USB', 3, 3, 3],
  [14, 'MUL-004', 'Lampu LED Studio (1 set)', 2, 3, 3],
  [15, 'KOM-001', 'Laptop Lenovo ThinkPad E14', 6, 4, 2],
  [16, 'KOM-002', 'Proyektor Epson EB-X500', 3, 4, 3],
  [17, 'KOM-003', 'Monitor Portabel 15,6 inci', 4, 4, 2],
  [18, 'UKR-001', 'Multimeter Digital', 10, 5, 1],
  [19, 'UKR-002', 'Osiloskop Digital 4 Kanal', 2, 5, 1],
  [20, 'UKR-003', 'LAN Tester', 3, 5, 1, 'rusak ringan', 'Satu unit lampu indikator pin 7 redup.'],
];

const hari = hariIni();
const tgl = (geser) => keTanggal(geserHari(hari, geser));

// 6 peminjaman yang mewakili semua status
const peminjaman = [
  {
    id: 1, peminjamId: 2, status: 'MENUNGGU', dibuat: -1, pinjam: 1, kembali: 4,
    keperluan: 'Praktikum Jaringan Komputer modul routing statis',
    items: [[1, 2], [4, 2]],
  },
  {
    id: 2, peminjamId: 3, status: 'MENUNGGU', dibuat: 0, pinjam: 2, kembali: 6,
    keperluan: 'Proyek akhir IoT pemantauan suhu ruangan',
    items: [[7, 3], [10, 3]],
  },
  {
    id: 3, peminjamId: 2, status: 'DISETUJUI', dibuat: -3, pinjam: -2, kembali: 3, diproses: 1,
    keperluan: 'Dokumentasi video kegiatan himpunan mahasiswa',
    items: [[11, 2], [12, 1], [19, 2]],
  },
  {
    id: 4, peminjamId: 4, status: 'DITOLAK', dibuat: -2, pinjam: 1, kembali: 3, diproses: 1,
    keperluan: 'Peminjaman laptop untuk latihan lomba pemrograman',
    catatan: 'Laptop sedang dipakai untuk ujian praktikum minggu ini.',
    items: [[15, 3]],
  },
  {
    id: 5, peminjamId: 3, status: 'DIBATALKAN', dibuat: -4, pinjam: 3, kembali: 5,
    keperluan: 'Belajar Raspberry Pi untuk tugas Sistem Tertanam',
    items: [[8, 1]],
  },
  {
    id: 6, peminjamId: 4, status: 'DIKEMBALIKAN', dibuat: -12, pinjam: -10, kembali: -7, dikembalikan: -7, diproses: 1,
    keperluan: 'Pengukuran rangkaian penguat untuk tugas Elektronika Dasar',
    items: [[18, 2], [6, 2]],
  },
];

async function main() {
  // 1. Hapus data lama: anak dulu, lalu induk
  await prisma.detailPeminjaman.deleteMany();
  await prisma.peminjaman.deleteMany();
  await prisma.alat.deleteMany();
  await prisma.kategori.deleteMany();
  await prisma.laboratorium.deleteMany();
  await prisma.user.deleteMany();

  // 2. Users
  const [hashLaboran, hashMahasiswa] = await Promise.all([
    bcrypt.hash(PASSWORD_LABORAN, 10),
    bcrypt.hash(PASSWORD_MAHASISWA, 10),
  ]);
  await prisma.user.createMany({
    data: users.map((u) => ({ ...u, password: u.role === 'laboran' ? hashLaboran : hashMahasiswa })),
  });

  // 3. Data master
  await prisma.laboratorium.createMany({ data: laboratorium });
  await prisma.kategori.createMany({ data: kategori });

  // stokTersedia = stokTotal - jumlah yang sedang dipinjam (status DISETUJUI)
  const sedangDipinjam = new Map();
  for (const p of peminjaman.filter((x) => x.status === 'DISETUJUI')) {
    for (const [alatId, jumlah] of p.items) {
      sedangDipinjam.set(alatId, (sedangDipinjam.get(alatId) ?? 0) + jumlah);
    }
  }
  await prisma.alat.createMany({
    data: alat.map(([id, kode, nama, stokTotal, kategoriId, laboratoriumId, kondisi = 'baik', deskripsi = null]) => ({
      id,
      kode,
      nama,
      deskripsi,
      stokTotal,
      stokTersedia: stokTotal - (sedangDipinjam.get(id) ?? 0),
      kondisi,
      kategoriId,
      laboratoriumId,
    })),
  });

  // 4. Peminjaman + detail
  const JAM = 3600_000;
  await prisma.peminjaman.createMany({
    data: peminjaman.map((p) => {
      const createdAt = new Date(tgl(p.dibuat).getTime() + 2 * JAM); // 09.00 WIB
      const tanggalDikembalikan = p.dikembalikan === undefined ? null : new Date(tgl(p.dikembalikan).getTime() + 7 * JAM);
      // Waktu status terakhir berubah: saat dikembalikan, atau sehari setelah diajukan
      const updatedAt = p.status === 'MENUNGGU' ? createdAt : (tanggalDikembalikan ?? new Date(createdAt.getTime() + 24 * JAM));
      return {
        id: p.id,
        peminjamId: p.peminjamId,
        diprosesOlehId: p.diproses ?? null,
        keperluan: p.keperluan,
        tanggalPinjam: tgl(p.pinjam),
        tanggalRencanaKembali: tgl(p.kembali),
        tanggalDikembalikan,
        status: p.status,
        catatanLaboran: p.catatan ?? null,
        createdAt,
        updatedAt,
      };
    }),
  });
  await prisma.detailPeminjaman.createMany({
    data: peminjaman.flatMap((p) => p.items.map(([alatId, jumlah]) => ({ peminjamanId: p.id, alatId, jumlah }))),
  });

  console.log('Seed selesai:');
  console.log(`  ${users.length} user, ${laboratorium.length} laboratorium, ${kategori.length} kategori, ${alat.length} alat, ${peminjaman.length} peminjaman`);
  console.log(`  Laboran  : laboran@sipinjam.test / ${PASSWORD_LABORAN}`);
  console.log(`  Mahasiswa: andi@sipinjam.test, budi@sipinjam.test, citra@sipinjam.test / ${PASSWORD_MAHASISWA}`);
}

main()
  .catch((err) => {
    console.error(err);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
