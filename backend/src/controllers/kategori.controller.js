import prisma from '../lib/prisma.js';
import { bacaId } from '../utils/bacaId.js';

// GET /kategori — untuk dropdown filter dan form, beserta jumlah alat
export async function daftar(req, res) {
  const data = await prisma.kategori.findMany({
    orderBy: { nama: 'asc' },
    include: { _count: { select: { alat: true } } },
  });
  res.json({ data });
}

// POST /kategori — nama ganda -> P2002 -> 409 DATA_GANDA
export async function tambah(req, res) {
  const data = await prisma.kategori.create({ data: { nama: req.body.nama } });
  res.status(201).json({ data });
}

// PUT /kategori/:id — tidak ada -> P2025 -> 404
export async function ubah(req, res) {
  const data = await prisma.kategori.update({
    where: { id: bacaId(req.params.id) },
    data: { nama: req.body.nama },
  });
  res.json({ data });
}

// DELETE /kategori/:id — masih dipakai alat -> P2003 -> 409 DATA_MASIH_DIPAKAI
export async function hapus(req, res) {
  await prisma.kategori.delete({ where: { id: bacaId(req.params.id) } });
  res.status(204).end();
}
