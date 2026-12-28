import { Prisma } from '../generated/prisma/client.ts';
import HttpError from '../utils/HttpError.js';

// Semua error berakhir di sini (Express 5 juga meneruskan error dari handler async).
// Bentuk respons: { error: { kode, pesan, detail? } }
// Detail error server (stack trace, pesan SQL) hanya ditulis ke log, tidak dikirim ke klien.
// eslint-disable-next-line no-unused-vars
export default function errorHandler(err, req, res, next) {
  if (res.headersSent) return next(err);

  const { status, kode, pesan, detail } = petakanError(err);
  if (status >= 500) console.error(err);

  res.status(status).json({ error: { kode, pesan, ...(detail ? { detail } : {}) } });
}

function petakanError(err) {
  if (err instanceof HttpError) {
    return { status: err.status, kode: err.kode, pesan: err.message, detail: err.detail };
  }

  if (err instanceof Prisma.PrismaClientKnownRequestError) {
    switch (err.code) {
      case 'P2002': {
        const kolom = kolomUnik(err);
        return {
          status: 409,
          kode: 'DATA_GANDA',
          pesan: kolom ? `Nilai ${kolom} sudah dipakai` : 'Data dengan nilai yang sama sudah ada',
          detail: kolom ? [{ field: kolom, pesan: `${kolom} sudah dipakai` }] : undefined,
        };
      }
      case 'P2003':
        return {
          status: 409,
          kode: 'DATA_MASIH_DIPAKAI',
          pesan: 'Data masih dipakai oleh data lain sehingga tidak bisa dihapus',
        };
      case 'P2025':
        return { status: 404, kode: 'TIDAK_DITEMUKAN', pesan: 'Data tidak ditemukan' };
      case 'P2034':
        return {
          status: 409,
          kode: 'KONFLIK_TRANSAKSI',
          pesan: 'Data sedang diproses bersamaan, silakan coba lagi',
        };
    }
  }

  // Error dari express.json()
  if (err.type === 'entity.parse.failed') {
    return { status: 400, kode: 'JSON_TIDAK_VALID', pesan: 'Body request bukan JSON yang valid' };
  }
  if (err.expose && err.status >= 400 && err.status < 500) {
    return { status: err.status, kode: 'REQUEST_TIDAK_VALID', pesan: err.message };
  }

  return { status: 500, kode: 'KESALAHAN_SERVER', pesan: 'Terjadi kesalahan pada server' };
}

// Ambil nama kolom dari error unik, mis. indeks "users_email_key" -> "email"
function kolomUnik(err) {
  const batasan = err.meta?.driverAdapterError?.cause?.constraint;
  if (batasan?.fields?.length) return batasan.fields.join(', ');
  const indeks = batasan?.index ?? (typeof err.meta?.target === 'string' ? err.meta.target : undefined);
  return indeks?.match(/^[a-z]+_(\w+)_key$/i)?.[1];
}
