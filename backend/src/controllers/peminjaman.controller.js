import prisma from '../lib/prisma.js';
import HttpError from '../utils/HttpError.js';
import { bacaId } from '../utils/bacaId.js';
import { bacaPaginasi, buatMeta, bacaPilihan, bacaTeks } from '../utils/paginasi.js';
import { hariIni, keTanggal, keTeks, selisihHari } from '../utils/tanggal.js';

export const STATUS = ['MENUNGGU', 'DISETUJUI', 'DITOLAK', 'DIBATALKAN', 'DIKEMBALIKAN'];
const MAKS_HARI_PINJAM = 14;
const URUTAN_BOLEH = ['createdAt', 'tanggalPinjam', 'tanggalRencanaKembali'];

const pilihPeminjam = { select: { id: true, nama: true, nim: true, email: true } };

const includeDaftar = {
  peminjam: pilihPeminjam,
  detail: { include: { alat: { select: { id: true, kode: true, nama: true, kategori: { select: { nama: true } } } } } },
};

const includeDetail = {
  peminjam: pilihPeminjam,
  diprosesOleh: { select: { id: true, nama: true } },
  detail: {
    include: {
      alat: {
        select: {
          id: true,
          kode: true,
          nama: true,
          stokTersedia: true,
          kategori: { select: { nama: true } },
          laboratorium: { select: { nama: true } },
        },
      },
    },
  },
};

function tidakDitemukan() {
  return new HttpError(404, 'TIDAK_DITEMUKAN', 'Peminjaman tidak ditemukan');
}

function statusTidakValid(statusSekarang, harus) {
  return new HttpError(
    409,
    'STATUS_TIDAK_VALID',
    `Aksi hanya untuk peminjaman berstatus ${harus} (status sekarang ${statusSekarang})`,
  );
}

// Mahasiswa hanya boleh melihat miliknya sendiri. Milik orang lain dijawab 404
// (bukan 403) supaya keberadaan data tidak bocor.
async function ambilYangBolehDilihat(id, user, include) {
  const p = await prisma.peminjaman.findUnique({ where: { id }, include });
  if (!p) throw tidakDitemukan();
  if (user.role === 'mahasiswa' && p.peminjamId !== user.id) throw tidakDitemukan();
  return p;
}

// Aturan yang bergantung pada "hari ini" dicek di sini, bukan di Joi,
// karena nilai hari ini di skema Joi hanya dihitung sekali saat server menyala.
function cekAturanTanggal(tanggalPinjam, tanggalRencanaKembali) {
  const pinjam = keTeks(tanggalPinjam);
  const kembali = keTeks(tanggalRencanaKembali);
  const detail = [];
  if (pinjam < hariIni()) {
    detail.push({ field: 'tanggalPinjam', pesan: 'Tanggal pinjam tidak boleh di masa lalu.' });
  }
  if (selisihHari(pinjam, kembali) > MAKS_HARI_PINJAM) {
    detail.push({ field: 'tanggalRencanaKembali', pesan: `Lama pinjam maksimal ${MAKS_HARI_PINJAM} hari.` });
  }
  if (detail.length) {
    throw new HttpError(422, 'VALIDATION_ERROR', 'Data yang dikirim belum valid', detail);
  }
  return { pinjam, kembali };
}

// GET /peminjaman — mahasiswa: miliknya; laboran: semua. Filter status, cari (laboran), paginasi.
export async function daftar(req, res) {
  const p = bacaPaginasi(req.query, {
    urutanBoleh: URUTAN_BOLEH,
    urutanBawaan: 'createdAt',
    arahBawaan: 'desc',
  });

  const where = {};
  if (req.user.role === 'mahasiswa') where.peminjamId = req.user.id;
  const status = bacaPilihan(req.query.status, 'status', STATUS);
  if (status) where.status = status;
  const cari = bacaTeks(req.query.cari, 'cari');
  if (cari && req.user.role === 'laboran') {
    where.peminjam = { OR: [{ nama: { contains: cari } }, { nim: { contains: cari } }] };
  }

  const [data, total] = await Promise.all([
    prisma.peminjaman.findMany({ where, include: includeDaftar, orderBy: p.orderBy, skip: p.skip, take: p.take }),
    prisma.peminjaman.count({ where }),
  ]);

  res.json({ data, meta: buatMeta(p, total) });
}

// GET /peminjaman/:id
export async function detail(req, res) {
  const p = await ambilYangBolehDilihat(bacaId(req.params.id), req.user, includeDetail);
  res.json({ data: p });
}

// POST /peminjaman — TRANSAKSI 1: cek alat & stok, lalu buat peminjaman + detail_peminjaman.
// Stok belum dikurangi karena pengajuan bisa saja ditolak.
export async function ajukan(req, res) {
  const { keperluan, tanggalPinjam, tanggalRencanaKembali, items } = req.body;
  const { pinjam, kembali } = cekAturanTanggal(tanggalPinjam, tanggalRencanaKembali);

  const hasil = await prisma.$transaction(async (tx) => {
    const daftarAlat = await tx.alat.findMany({
      where: { id: { in: items.map((i) => i.alatId) } },
      select: { id: true, nama: true, stokTersedia: true },
    });

    for (const item of items) {
      const alat = daftarAlat.find((a) => a.id === item.alatId);
      if (!alat) {
        throw new HttpError(404, 'TIDAK_DITEMUKAN', `Alat #${item.alatId} tidak ditemukan`);
      }
      if (item.jumlah > alat.stokTersedia) {
        throw new HttpError(
          409,
          'STOK_TIDAK_CUKUP',
          `Stok ${alat.nama} tidak mencukupi (sisa ${alat.stokTersedia})`,
          [{ alatId: alat.id, stokTersedia: alat.stokTersedia }],
        );
      }
    }

    return tx.peminjaman.create({
      data: {
        peminjamId: req.user.id,
        keperluan,
        tanggalPinjam: keTanggal(pinjam),
        tanggalRencanaKembali: keTanggal(kembali),
        detail: { create: items.map((i) => ({ alatId: i.alatId, jumlah: i.jumlah })) },
      },
      include: includeDetail,
    });
  });

  res.status(201).json({ data: hasil });
}

// PATCH /peminjaman/:id/batal — hanya pemilik, hanya jika MENUNGGU
export async function batal(req, res) {
  const id = bacaId(req.params.id);
  const p = await ambilYangBolehDilihat(id, req.user);

  const ubah = await prisma.peminjaman.updateMany({
    where: { id, status: 'MENUNGGU' },
    data: { status: 'DIBATALKAN' },
  });
  if (ubah.count === 0) throw statusTidakValid(p.status, 'MENUNGGU');

  res.json({ data: await prisma.peminjaman.findUnique({ where: { id }, include: includeDetail }) });
}

// PATCH /peminjaman/:id/setujui — TRANSAKSI 2: status -> DISETUJUI, stok setiap alat berkurang.
// Kalau satu alat saja stoknya kurang, seluruh transaksi di-rollback.
export async function setujui(req, res) {
  const id = bacaId(req.params.id);

  const hasil = await prisma.$transaction(async (tx) => {
    const p = await tx.peminjaman.findUnique({ where: { id }, include: { detail: true } });
    if (!p) throw tidakDitemukan();

    // Kunci status: hanya berhasil jika masih MENUNGGU (mencegah disetujui dua kali)
    const ubah = await tx.peminjaman.updateMany({
      where: { id, status: 'MENUNGGU' },
      data: { status: 'DISETUJUI', diprosesOlehId: req.user.id },
    });
    if (ubah.count === 0) throw statusTidakValid(p.status, 'MENUNGGU');

    // Diurutkan per alatId supaya dua transaksi selalu mengunci baris dengan urutan sama (cegah deadlock)
    const detailUrut = [...p.detail].sort((a, b) => a.alatId - b.alatId);
    for (const d of detailUrut) {
      // Kurangi stok hanya jika cukup, supaya stok tidak pernah minus
      const kurangi = await tx.alat.updateMany({
        where: { id: d.alatId, stokTersedia: { gte: d.jumlah } },
        data: { stokTersedia: { decrement: d.jumlah } },
      });
      if (kurangi.count === 0) {
        const alat = await tx.alat.findUnique({ where: { id: d.alatId }, select: { nama: true, stokTersedia: true } });
        throw new HttpError(
          409,
          'STOK_TIDAK_CUKUP',
          `Stok ${alat?.nama ?? `alat #${d.alatId}`} tidak mencukupi (sisa ${alat?.stokTersedia ?? 0}, diminta ${d.jumlah})`,
        );
      }
    }

    return tx.peminjaman.findUnique({ where: { id }, include: includeDetail });
  });

  res.json({ data: hasil });
}

// PATCH /peminjaman/:id/tolak — body { catatanLaboran } wajib
export async function tolak(req, res) {
  const id = bacaId(req.params.id);

  const ubah = await prisma.peminjaman.updateMany({
    where: { id, status: 'MENUNGGU' },
    data: { status: 'DITOLAK', catatanLaboran: req.body.catatanLaboran, diprosesOlehId: req.user.id },
  });
  if (ubah.count === 0) {
    const p = await prisma.peminjaman.findUnique({ where: { id }, select: { status: true } });
    if (!p) throw tidakDitemukan();
    throw statusTidakValid(p.status, 'MENUNGGU');
  }

  res.json({ data: await prisma.peminjaman.findUnique({ where: { id }, include: includeDetail }) });
}

// PATCH /peminjaman/:id/kembalikan — TRANSAKSI 3: status -> DIKEMBALIKAN, stok setiap alat bertambah
export async function kembalikan(req, res) {
  const id = bacaId(req.params.id);

  const hasil = await prisma.$transaction(async (tx) => {
    const p = await tx.peminjaman.findUnique({ where: { id }, include: { detail: true } });
    if (!p) throw tidakDitemukan();

    const ubah = await tx.peminjaman.updateMany({
      where: { id, status: 'DISETUJUI' },
      data: { status: 'DIKEMBALIKAN', tanggalDikembalikan: new Date() },
    });
    if (ubah.count === 0) throw statusTidakValid(p.status, 'DISETUJUI');

    const detailUrut = [...p.detail].sort((a, b) => a.alatId - b.alatId);
    for (const d of detailUrut) {
      await tx.alat.update({
        where: { id: d.alatId },
        data: { stokTersedia: { increment: d.jumlah } },
      });
    }

    return tx.peminjaman.findUnique({ where: { id }, include: includeDetail });
  });

  res.json({ data: hasil });
}
