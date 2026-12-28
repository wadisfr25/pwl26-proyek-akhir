import HttpError from '../utils/HttpError.js';

export default function notFound(req, res, next) {
  next(new HttpError(404, 'TIDAK_DITEMUKAN', `Route ${req.method} ${req.path} tidak ditemukan`));
}
