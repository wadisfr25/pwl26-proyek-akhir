import prisma from '../lib/prisma.js';
import { bacaPaginasi, buatMeta, bacaPilihan, bacaTeks } from '../utils/paginasi.js';

const ROLE = ['mahasiswa', 'laboran'];

// GET /users?role&cari&halaman&ukuran&urutkan&arah — khusus laboran
export async function daftar(req, res) {
  const p = bacaPaginasi(req.query, { urutanBoleh: ['nama', 'createdAt'], urutanBawaan: 'nama' });

  const where = {};
  const role = bacaPilihan(req.query.role, 'role', ROLE);
  if (role) where.role = role;
  const cari = bacaTeks(req.query.cari, 'cari');
  if (cari) {
    where.OR = [{ nama: { contains: cari } }, { email: { contains: cari } }, { nim: { contains: cari } }];
  }

  const [data, total] = await Promise.all([
    prisma.user.findMany({
      where,
      select: {
        id: true,
        nama: true,
        email: true,
        nim: true,
        role: true,
        createdAt: true,
        _count: { select: { peminjaman: true } },
      },
      orderBy: p.orderBy,
      skip: p.skip,
      take: p.take,
    }),
    prisma.user.count({ where }),
  ]);

  res.json({ data, meta: buatMeta(p, total) });
}
