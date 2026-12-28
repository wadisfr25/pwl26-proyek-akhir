import HttpError from './HttpError.js';

const INT_MAKS = 2_147_483_647; // batas kolom INT di MySQL

// Mengubah req.params.id menjadi angka. Id yang tidak masuk akal dianggap
// "tidak ditemukan" supaya tidak sampai ke database.
export function bacaId(nilai) {
  const id = Number(nilai);
  if (!Number.isInteger(id) || id < 1 || id > INT_MAKS) {
    throw new HttpError(404, 'TIDAK_DITEMUKAN', 'Data tidak ditemukan');
  }
  return id;
}
