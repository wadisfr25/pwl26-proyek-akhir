import { Router } from 'express';
import * as ctrl from '../controllers/alat.controller.js';
import { butuhLogin, butuhRole } from '../middleware/auth.js';
import { validasi } from '../middleware/validasi.js';
import { simpanAlat } from '../utils/skema.js';

const router = Router();

router.get('/', butuhLogin, ctrl.daftar);
router.get('/:id', butuhLogin, ctrl.detail);
router.post('/', butuhLogin, butuhRole('laboran'), validasi(simpanAlat), ctrl.tambah);
router.put('/:id', butuhLogin, butuhRole('laboran'), validasi(simpanAlat), ctrl.ubah);
router.delete('/:id', butuhLogin, butuhRole('laboran'), ctrl.hapus);

export default router;
