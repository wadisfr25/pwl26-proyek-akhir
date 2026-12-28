import prisma from '../lib/prisma.js';
import { hariIni, keTanggal } from '../utils/tanggal.js';

// GET /statistik — ringkasan untuk dasbor laboran
export async function ringkasan(req, res) {
  const hari = keTanggal(hariIni());

  const [menunggu, dipinjam, terlambat, alatHabis, totalAlat, pengajuanTerbaru, daftarAlatHabis] =
    await Promise.all([
      prisma.peminjaman.count({ where: { status: 'MENUNGGU' } }),
      prisma.peminjaman.count({ where: { status: 'DISETUJUI' } }),
      prisma.peminjaman.count({ where: { status: 'DISETUJUI', tanggalRencanaKembali: { lt: hari } } }),
      prisma.alat.count({ where: { stokTersedia: 0 } }),
      prisma.alat.count(),
      prisma.peminjaman.findMany({
        where: { status: 'MENUNGGU' },
        orderBy: { createdAt: 'asc' },
        take: 5,
        include: { peminjam: { select: { nama: true, nim: true } }, _count: { select: { detail: true } } },
      }),
      prisma.alat.findMany({
        where: { stokTersedia: 0 },
        orderBy: { nama: 'asc' },
        take: 5,
        select: { id: true, kode: true, nama: true, stokTotal: true, kategori: { select: { nama: true } } },
      }),
    ]);

  res.json({
    data: {
      menunggu,
      dipinjam,
      terlambat,
      alatHabis,
      totalAlat,
      pengajuanTerbaru,
      daftarAlatHabis,
    },
  });
}
