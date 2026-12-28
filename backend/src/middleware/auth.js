import jwt from 'jsonwebtoken';
import HttpError from '../utils/HttpError.js';

// Wajib login: membaca header "Authorization: Bearer <token>".
// Data user dari token disimpan di req.user = { id, role, nama }.
export function butuhLogin(req, res, next) {
  const [skema, token] = (req.headers.authorization ?? '').split(' ');
  if (skema !== 'Bearer' || !token) {
    return next(new HttpError(401, 'BUTUH_LOGIN', 'Silakan login terlebih dahulu'));
  }

  try {
    const isi = jwt.verify(token, process.env.JWT_SECRET, { algorithms: ['HS256'] });
    req.user = { id: Number(isi.sub), role: isi.role, nama: isi.nama };
    next();
  } catch {
    next(new HttpError(401, 'TOKEN_TIDAK_VALID', 'Sesi tidak valid atau sudah berakhir, silakan login ulang'));
  }
}

// Wajib role tertentu. Dipasang SETELAH butuhLogin.
// Contoh: router.post('/', butuhLogin, butuhRole('laboran'), ...)
export function butuhRole(...roleBoleh) {
  return (req, res, next) => {
    if (!req.user || !roleBoleh.includes(req.user.role)) {
      return next(new HttpError(403, 'AKSES_DITOLAK', 'Anda tidak memiliki akses ke fitur ini'));
    }
    next();
  };
}
