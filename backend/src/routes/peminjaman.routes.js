import { Router } from 'express';
import * as ctrl from '../controllers/peminjaman.controller.js';
import { butuhLogin, butuhRole } from '../middleware/auth.js';
import { validasi } from '../middleware/validasi.js';
import { buatPeminjaman, tolakPeminjaman } from '../utils/skema.js';

const router = Router();

router.get('/', butuhLogin, ctrl.daftar);
router.get('/:id', butuhLogin, ctrl.detail);
router.post('/', butuhLogin, butuhRole('mahasiswa'), validasi(buatPeminjaman), ctrl.ajukan);
router.patch('/:id/batal', butuhLogin, butuhRole('mahasiswa'), ctrl.batal);
router.patch('/:id/setujui', butuhLogin, butuhRole('laboran'), ctrl.setujui);
router.patch('/:id/tolak', butuhLogin, butuhRole('laboran'), validasi(tolakPeminjaman), ctrl.tolak);
router.patch('/:id/kembalikan', butuhLogin, butuhRole('laboran'), ctrl.kembalikan);

export default router;
