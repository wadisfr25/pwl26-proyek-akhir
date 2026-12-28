import HttpError from '../utils/HttpError.js';
import { OPSI_VALIDASI } from '../utils/skema.js';

// Menjalankan skema Joi pada req.body.
// Gagal -> 422 VALIDATION_ERROR dengan daftar field yang salah.
// Berhasil -> req.body diganti nilai yang sudah dibersihkan (trim, field asing dibuang).
export function validasi(skema) {
  return (req, res, next) => {
    const { error, value } = skema.validate(req.body ?? {}, OPSI_VALIDASI);
    if (error) {
      const detail = error.details.map((d) => ({ field: d.path.join('.'), pesan: d.message }));
      return next(new HttpError(422, 'VALIDATION_ERROR', 'Data yang dikirim belum valid', detail));
    }
    req.body = value;
    next();
  };
}

export default validasi;
