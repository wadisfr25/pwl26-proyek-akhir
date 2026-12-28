import { Router } from 'express';
import authRoutes from './auth.routes.js';
import alatRoutes from './alat.routes.js';
import kategoriRoutes from './kategori.routes.js';
import laboratoriumRoutes from './laboratorium.routes.js';
import peminjamanRoutes from './peminjaman.routes.js';
import userRoutes from './user.routes.js';
import statistikRoutes from './statistik.routes.js';

const router = Router();

// Cek cepat bahwa API hidup (dipakai juga sebagai healthcheck)
router.get('/', (req, res) => {
  res.json({ data: { aplikasi: 'SiPinjam API', status: 'ok' } });
});

router.use('/auth', authRoutes);
router.use('/alat', alatRoutes);
router.use('/kategori', kategoriRoutes);
router.use('/laboratorium', laboratoriumRoutes);
router.use('/peminjaman', peminjamanRoutes);
router.use('/users', userRoutes);
router.use('/statistik', statistikRoutes);

export default router;
