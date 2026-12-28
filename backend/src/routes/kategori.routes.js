import { Router } from 'express';
import * as ctrl from '../controllers/kategori.controller.js';
import { butuhLogin, butuhRole } from '../middleware/auth.js';
import { validasi } from '../middleware/validasi.js';
import { simpanKategori } from '../utils/skema.js';

const router = Router();

router.get('/', butuhLogin, ctrl.daftar);
router.post('/', butuhLogin, butuhRole('laboran'), validasi(simpanKategori), ctrl.tambah);
router.put('/:id', butuhLogin, butuhRole('laboran'), validasi(simpanKategori), ctrl.ubah);
router.delete('/:id', butuhLogin, butuhRole('laboran'), ctrl.hapus);

export default router;
