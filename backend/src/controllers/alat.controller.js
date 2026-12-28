import prisma from '../lib/prisma.js';
import HttpError from '../utils/HttpError.js';
import { bacaId } from '../utils/bacaId.js';
import { bacaPaginasi, buatMeta, bacaFilterId, bacaTeks } from '../utils/paginasi.js';

const URUTAN_BOLEH = ['nama', 'kode', 'stokTersedia', 'createdAt'];

const includeAlat = {
  kategori: { select: { id: true, nama: true } },
  laboratorium: { select: { id: true, nama: true, lokasi: true } },
};

function dataAlat(body) {
  return {
    kode: body.kode.toUpperCase(),
    nama: body.nama,
    deskripsi: body.deskripsi || null,
    stokTotal: body.stokTotal,
    kondisi: body.kondisi,
    kategoriId: body.kategoriId,
    laboratoriumId: body.laboratoriumId,
  };
}

// Kategori/lab yang dipilih harus ada; kalau tidak, tampilkan sebagai error field.
async function pastikanRelasiAda({ kategoriId, laboratoriumId }) {
  const [kategori, laboratorium] = await Promise.all([
    prisma.kategori.findUnique({ where: { id: kategoriId }, select: { id: true } }),
    prisma.laboratorium.findUnique({ where: { id: laboratoriumId }, select: { id: true } }),
  ]);
  const detail = [];
  if (!kategori) detail.push({ field: 'kategoriId', pesan: 'Kategori tidak ditemukan' });
  if (!laboratorium) detail.push({ field: 'laboratoriumId', pesan: 'Laboratorium tidak ditemukan' });
  if (detail.length) {
    throw new HttpError(422, 'VALIDATION_ERROR', 'Data yang dikirim belum valid', detail);
  }
}

// GET /alat?halaman&ukuran&cari&kategoriId&laboratoriumId&tersedia&urutkan&arah
export async function daftar(req, res) {
  const p = bacaPaginasi(req.query, { urutanBoleh: URUTAN_BOLEH, urutanBawaan: 'nama' });

  const where = {};
  const cari = bacaTeks(req.query.cari, 'cari');
  if (cari) where.OR = [{ nama: { contains: cari } }, { kode: { contains: cari } }];
  const kategoriId = bacaFilterId(req.query.kategoriId, 'kategoriId');
  if (kategoriId) where.kategoriId = kategoriId;
  const laboratoriumId = bacaFilterId(req.query.laboratoriumId, 'laboratoriumId');
  if (laboratoriumId) where.laboratoriumId = laboratoriumId;
  if (req.query.tersedia === 'true') where.stokTersedia = { gt: 0 };

  const [data, total] = await Promise.all([
    prisma.alat.findMany({ where, include: includeAlat, orderBy: p.orderBy, skip: p.skip, take: p.take }),
    prisma.alat.count({ where }),
  ]);

  res.json({ data, meta: buatMeta(p, total) });
}

// GET /alat/:id
export async function detail(req, res) {
  const alat = await prisma.alat.findUnique({
    where: { id: bacaId(req.params.id) },
    include: includeAlat,
  });
  if (!alat) throw new HttpError(404, 'TIDAK_DITEMUKAN', 'Alat tidak ditemukan');
  res.json({ data: alat });
}

// POST /alat — stokTersedia awal = stokTotal
export async function tambah(req, res) {
  await pastikanRelasiAda(req.body);
  const data = dataAlat(req.body);
  const alat = await prisma.alat.create({
    data: { ...data, stokTersedia: data.stokTotal },
    include: includeAlat,
  });
  res.status(201).json({ data: alat });
}

// PUT /alat/:id — perubahan stokTotal ikut menggeser stokTersedia.
// Contoh: total 5, tersedia 2 (3 dipinjam). Total diubah ke 4 -> tersedia 1.
// Total diubah ke 2 -> tersedia -1 -> ditolak 409.
export async function ubah(req, res) {
  const id = bacaId(req.params.id);
  await pastikanRelasiAda(req.body);
  const data = dataAlat(req.body);

  const alat = await prisma.$transaction(async (tx) => {
    const lama = await tx.alat.findUnique({
      where: { id },
      select: { stokTotal: true, stokTersedia: true },
    });
    if (!lama) throw new HttpError(404, 'TIDAK_DITEMUKAN', 'Alat tidak ditemukan');

    const selisih = data.stokTotal - lama.stokTotal;
    // Syarat di where: stok tersedia setelah digeser tidak boleh minus
    const hasil = await tx.alat.updateMany({
      where: { id, stokTersedia: { gte: -selisih } },
      data: { ...data, stokTersedia: { increment: selisih } },
    });
    if (hasil.count === 0) {
      const dipinjam = lama.stokTotal - lama.stokTersedia;
      const pesan = `Stok total minimal ${dipinjam} karena ${dipinjam} unit sedang dipinjam`;
      throw new HttpError(409, 'STOK_TIDAK_VALID', pesan, [{ field: 'stokTotal', pesan }]);
    }

    return tx.alat.findUnique({ where: { id }, include: includeAlat });
  });

  res.json({ data: alat });
}

// DELETE /alat/:id — alat yang pernah dipinjam ditolak (P2003 -> 409 di errorHandler)
export async function hapus(req, res) {
  await prisma.alat.delete({ where: { id: bacaId(req.params.id) } });
  res.status(204).end();
}
