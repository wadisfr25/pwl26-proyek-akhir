import { Router } from 'express';
import * as ctrl from '../controllers/laboratorium.controller.js';
import { butuhLogin, butuhRole } from '../middleware/auth.js';
import { validasi } from '../middleware/validasi.js';
import { simpanLaboratorium } from '../utils/skema.js';

const router = Router();

router.get('/', butuhLogin, ctrl.daftar);
router.post('/', butuhLogin, butuhRole('laboran'), validasi(simpanLaboratorium), ctrl.tambah);
router.put('/:id', butuhLogin, butuhRole('laboran'), validasi(simpanLaboratorium), ctrl.ubah);
router.delete('/:id', butuhLogin, butuhRole('laboran'), ctrl.hapus);

export default router;
