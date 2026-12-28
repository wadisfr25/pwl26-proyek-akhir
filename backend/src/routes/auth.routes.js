import { Router } from 'express';
import rateLimit from 'express-rate-limit';
import * as ctrl from '../controllers/auth.controller.js';
import { butuhLogin } from '../middleware/auth.js';
import { validasi } from '../middleware/validasi.js';
import { register, login } from '../utils/skema.js';

const router = Router();

// Maksimal 10 percobaan login GAGAL per 15 menit per IP (login berhasil tidak dihitung)
const batasLogin = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  skipSuccessfulRequests: true,
  standardHeaders: 'draft-8',
  legacyHeaders: false,
  message: {
    error: {
      kode: 'TERLALU_BANYAK_PERCOBAAN',
      pesan: 'Terlalu banyak percobaan login. Coba lagi dalam 15 menit.',
    },
  },
});

router.post('/register', validasi(register), ctrl.register);
router.post('/login', batasLogin, validasi(login), ctrl.login);
router.get('/saya', butuhLogin, ctrl.saya);

export default router;
