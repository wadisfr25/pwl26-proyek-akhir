// Kolom tanggal pinjam/kembali disimpan sebagai tengah malam UTC, jadi
// diformat dengan zona UTC supaya tidak bergeser sehari.
const fmtTanggal = new Intl.DateTimeFormat('id-ID', {
  day: 'numeric',
  month: 'short',
  year: 'numeric',
  timeZone: 'UTC',
});
const fmtWaktu = new Intl.DateTimeFormat('id-ID', {
  day: 'numeric',
  month: 'short',
  year: 'numeric',
  hour: '2-digit',
  minute: '2-digit',
});

const fmtTanggalPanjang = new Intl.DateTimeFormat('id-ID', {
  weekday: 'long',
  day: 'numeric',
  month: 'long',
  year: 'numeric',
  timeZone: 'UTC',
});

const fmtHariBulan = new Intl.DateTimeFormat('id-ID', { day: 'numeric', month: 'short', timeZone: 'UTC' });

export const formatTanggal = (iso) => (iso ? fmtTanggal.format(new Date(iso)) : '–');

// Rentang ringkas: "10–13 Des 2026", "30 Nov – 3 Des 2026", "28 Des 2026 – 2 Jan 2027"
export function formatRentang(dariIso, sampaiIso) {
  const a = new Date(dariIso);
  const b = new Date(sampaiIso);
  if (a.getUTCFullYear() !== b.getUTCFullYear()) return `${formatTanggal(dariIso)} – ${formatTanggal(sampaiIso)}`;
  if (a.getUTCMonth() !== b.getUTCMonth()) return `${fmtHariBulan.format(a)} – ${formatTanggal(sampaiIso)}`;
  if (a.getUTCDate() !== b.getUTCDate()) return `${a.getUTCDate()}–${formatTanggal(sampaiIso)}`;
  return formatTanggal(sampaiIso);
}
export const formatWaktu = (iso) => (iso ? fmtWaktu.format(new Date(iso)) : '–');
// 'YYYY-MM-DD' -> "Kamis, 10 Desember 2026"
export const formatTanggalPanjang = (tgl) => (tgl ? fmtTanggalPanjang.format(new Date(`${tgl.slice(0, 10)}T00:00:00Z`)) : '–');

const dua = (n) => String(n).padStart(2, '0');

// 'YYYY-MM-DD' hari ini menurut jam perangkat
export function hariIni() {
  const d = new Date();
  return `${d.getFullYear()}-${dua(d.getMonth() + 1)}-${dua(d.getDate())}`;
}

export function geserHari(tanggal, jumlah) {
  const d = new Date(`${tanggal}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + jumlah);
  return d.toISOString().slice(0, 10);
}

export function selisihHari(dari, sampai) {
  return Math.round((Date.parse(`${sampai}T00:00:00Z`) - Date.parse(`${dari}T00:00:00Z`)) / 86_400_000);
}

export function terlambat(peminjaman) {
  return peminjaman.status === 'DISETUJUI' && peminjaman.tanggalRencanaKembali.slice(0, 10) < hariIni();
}

export const LABEL_STATUS = {
  MENUNGGU: 'Menunggu',
  DISETUJUI: 'Disetujui',
  DIKEMBALIKAN: 'Dikembalikan',
  DITOLAK: 'Ditolak',
  DIBATALKAN: 'Dibatalkan',
};

export const KONDISI_ALAT = ['baik', 'rusak ringan', 'rusak berat'];

export const LABEL_ROLE = { laboran: 'Laboran', mahasiswa: 'Mahasiswa' };

// "Andi Pratama" -> "AP"
export function inisial(nama) {
  const kata = String(nama ?? '').trim().split(/\s+/).filter(Boolean);
  return ((kata[0]?.[0] ?? '?') + (kata.length > 1 ? kata[kata.length - 1][0] : '')).toUpperCase();
}

// Sapaan sesuai jam perangkat
export function sapaan(jam = new Date().getHours()) {
  if (jam < 11) return 'Selamat pagi';
  if (jam < 15) return 'Selamat siang';
  if (jam < 18) return 'Selamat sore';
  return 'Selamat malam';
}

// "Router ×2, Tang Crimping ×1"
export function ringkasAlat(peminjaman) {
  return (peminjaman.detail ?? []).map((d) => `${d.alat?.nama ?? `Alat #${d.alatId}`} ×${d.jumlah}`).join(', ');
}
