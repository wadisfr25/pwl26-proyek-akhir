// Kolom tanggal (@db.Date) disimpan sebagai tengah malam UTC.
// "Hari ini" dihitung di zona waktu Indonesia (WIB), bukan zona server
// (server Railway memakai UTC).

const ZONA_WAKTU = 'Asia/Jakarta';
const SATU_HARI = 24 * 60 * 60 * 1000;

// 'YYYY-MM-DD' hari ini di WIB
export function hariIni() {
  return new Intl.DateTimeFormat('en-CA', { timeZone: ZONA_WAKTU }).format(new Date());
}

// Date -> 'YYYY-MM-DD'
export function keTeks(tanggal) {
  return tanggal.toISOString().slice(0, 10);
}

// 'YYYY-MM-DD' -> Date tengah malam UTC
export function keTanggal(teks) {
  return new Date(`${teks}T00:00:00.000Z`);
}

export function geserHari(teks, jumlahHari) {
  return keTeks(new Date(keTanggal(teks).getTime() + jumlahHari * SATU_HARI));
}

export function selisihHari(dariTeks, sampaiTeks) {
  return Math.round((keTanggal(sampaiTeks) - keTanggal(dariTeks)) / SATU_HARI);
}
