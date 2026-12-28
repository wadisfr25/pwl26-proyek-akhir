import prisma from '../lib/prisma.js';
import { bacaId } from '../utils/bacaId.js';

// GET /laboratorium — untuk dropdown filter dan form, beserta jumlah alat
export async function daftar(req, res) {
  const data = await prisma.laboratorium.findMany({
    orderBy: { nama: 'asc' },
    include: { _count: { select: { alat: true } } },
  });
  res.json({ data });
}

// POST /laboratorium — nama ganda -> P2002 -> 409 DATA_GANDA
export async function tambah(req, res) {
  const { nama, lokasi } = req.body;
  const data = await prisma.laboratorium.create({ data: { nama, lokasi } });
  res.status(201).json({ data });
}

// PUT /laboratorium/:id — tidak ada -> P2025 -> 404
export async function ubah(req, res) {
  const { nama, lokasi } = req.body;
  const data = await prisma.laboratorium.update({
    where: { id: bacaId(req.params.id) },
    data: { nama, lokasi },
  });
  res.json({ data });
}

// DELETE /laboratorium/:id — masih dipakai alat -> P2003 -> 409 DATA_MASIH_DIPAKAI
export async function hapus(req, res) {
  await prisma.laboratorium.delete({ where: { id: bacaId(req.params.id) } });
  res.status(204).end();
}
