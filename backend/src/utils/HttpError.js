// Error yang sengaja dilempar controller/middleware. errorHandler mengubahnya
// menjadi respons JSON: { error: { kode, pesan, detail? } }
//
// Contoh: throw new HttpError(404, 'TIDAK_DITEMUKAN', 'Alat tidak ditemukan');
export default class HttpError extends Error {
  constructor(status, kode, pesan, detail) {
    super(pesan);
    this.name = 'HttpError';
    this.status = status;
    this.kode = kode;
    this.detail = detail;
  }
}
