import { Router } from 'express';
import * as ctrl from '../controllers/statistik.controller.js';
import { butuhLogin, butuhRole } from '../middleware/auth.js';

const router = Router();

router.get('/', butuhLogin, butuhRole('laboran'), ctrl.ringkasan);

export default router;
