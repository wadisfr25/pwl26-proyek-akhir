import { Router } from 'express';
import * as ctrl from '../controllers/user.controller.js';
import { butuhLogin, butuhRole } from '../middleware/auth.js';

const router = Router();

router.get('/', butuhLogin, butuhRole('laboran'), ctrl.daftar);

export default router;
