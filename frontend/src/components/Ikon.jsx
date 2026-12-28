import { kelas } from '../services/kelas.js';

// Set ikon garis sederhana (24×24, mengikuti warna teks). Selalu dekoratif:
// teks di sebelahnya atau aria-label pada tombol yang memberi nama.
const lingkaran = (cx, cy, r) => `M${cx - r} ${cy}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0`;
const kotak = (x, y, w, h, r) =>
  `M${x + r} ${y}h${w - 2 * r}a${r} ${r} 0 0 1 ${r} ${r}v${h - 2 * r}a${r} ${r} 0 0 1 ${-r} ${r}` +
  `h${-(w - 2 * r)}a${r} ${r} 0 0 1 ${-r} ${-r}v${-(h - 2 * r)}a${r} ${r} 0 0 1 ${r} ${-r}z`;
const papanKlip = [kotak(5, 4, 14, 17, 2), 'M9 2.5h6v3H9z'];

const IKON = {
  kembali: ['M19 12H5', 'M11 18l-6-6 6-6'],
  lanjut: ['M5 12h14', 'M13 6l6 6-6 6'],
  kiri: ['M15 18l-6-6 6-6'],
  kanan: ['M9 18l6-6-6-6'],
  bawah: ['M6 9l6 6 6-6'],
  katalog: [kotak(3, 3, 7.5, 7.5, 1.5), kotak(13.5, 3, 7.5, 7.5, 1.5), kotak(3, 13.5, 7.5, 7.5, 1.5), kotak(13.5, 13.5, 7.5, 7.5, 1.5)],
  dasbor: [kotak(3, 3, 8, 9, 1.5), kotak(13, 3, 8, 5, 1.5), kotak(13, 12, 8, 9, 1.5), kotak(3, 16, 8, 5, 1.5)],
  daftar: [...papanKlip, 'M9 11h6', 'M9 15h4'],
  ajukan: [...papanKlip, 'M12 10v6', 'M9 13h6'],
  tambah: ['M12 5v14', 'M5 12h14'],
  ubah: ['M4 20h4L19 9a2.83 2.83 0 0 0-4-4L4 16z', 'M13.5 6.5l4 4'],
  hapus: ['M4 7h16', 'M10 11v6', 'M14 11v6', 'M6 7l1 13a1 1 0 0 0 1 1h8a1 1 0 0 0 1-1l1-13', 'M9 7V4h6v3'],
  cari: [lingkaran(11, 11, 7), 'M20 20l-3.5-3.5'],
  filter: ['M4 6h16', 'M7 12h10', 'M10 18h4'],
  kalender: [kotak(3, 5, 18, 16, 2.5), 'M3 10h18', 'M8 3v4', 'M16 3v4'],
  centang: ['M5 12.5l4.5 4.5L19 7.5'],
  silang: ['M6 6l12 12', 'M18 6L6 18'],
  jam: [lingkaran(12, 12, 9), 'M12 7v5l3 2'],
  kotak: ['M3 7.5L12 3l9 4.5-9 4.5z', 'M3 7.5v9L12 21l9-4.5v-9', 'M12 12v9'],
  peringatan: ['M10.3 3.9L2.4 18a2 2 0 0 0 1.7 3h15.8a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0z', 'M12 9v4', 'M12 17h.01'],
  pengguna: [lingkaran(9, 8, 3.5), 'M2.5 20a6.5 6.5 0 0 1 13 0', 'M16 4.6a3.5 3.5 0 0 1 0 6.8', 'M18 14.2a6.5 6.5 0 0 1 3.5 5.8'],
  profil: [lingkaran(12, 8, 4), 'M4 21a8 8 0 0 1 16 0'],
  lab: ['M9 3h6', 'M10 3v6.5L4.3 18.6A1.6 1.6 0 0 0 5.7 21h12.6a1.6 1.6 0 0 0 1.4-2.4L14 9.5V3', 'M7.2 15h9.6'],
  tag: ['M3 12.6V4a1 1 0 0 1 1-1h8.6a1 1 0 0 1 .7.3l7.4 7.4a1 1 0 0 1 0 1.4l-8.6 8.6a1 1 0 0 1-1.4 0l-7.4-7.4a1 1 0 0 1-.3-.7z', lingkaran(8, 8, 1.5)],
  keluar: ['M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4', 'M16 17l5-5-5-5', 'M21 12H9'],
  masuk: ['M15 3h4a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-4', 'M10 17l5-5-5-5', 'M15 12H3'],
  menu: ['M4 6h16', 'M4 12h16', 'M4 18h16'],
  kembalikan: ['M4 10h11a5 5 0 0 1 0 10H9', 'M8 6l-4 4 4 4'],
  mata: ['M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z', lingkaran(12, 12, 3)],
  info: [lingkaran(12, 12, 9), 'M12 11v5', 'M12 8h.01'],
  rumah: ['M3 10.5L12 3l9 7.5', 'M5 9v11h14V9', 'M10 20v-6h4v6'],
  gembok: [kotak(4, 11, 16, 10, 2), 'M8 11V7a4 4 0 0 1 8 0v4'],
  surat: [kotak(3, 5, 18, 14, 2), 'M3 7l9 6 9-6'],
  kartuId: [kotak(3, 5, 18, 14, 2), lingkaran(9, 11, 2), 'M6 16a3 3 0 0 1 6 0', 'M15 10h3', 'M15 14h3'],
  perisai: ['M12 3l8 3v6c0 4.5-3.4 8-8 9-4.6-1-8-4.5-8-9V6z', 'M9 12l2 2 4-4'],
  lokasi: ['M12 21s-7-6.1-7-11.5a7 7 0 0 1 14 0C19 14.9 12 21 12 21z', lingkaran(12, 9.5, 2.5)],
  kirim: ['M21 3L10 14', 'M21 3l-7 18-4-7-7-4z'],
  catatan: ['M4 4h16v12H8l-4 4z', 'M8 9h8', 'M8 12h5'],
  ulang: ['M20 11a8 8 0 1 0-2.3 5.7', 'M20 4v7h-7'],
  gambar: [kotak(3, 4, 18, 16, 2), lingkaran(8.5, 9.5, 1.8), 'M21 16l-5-5-9 9'],
  kompas: [lingkaran(12, 12, 9), 'M15.5 8.5l-2 5-5 2 2-5z'],
};

export default function Ikon({ nama, ukuran = 20, tebal = 2, className }) {
  return (
    <svg
      className={kelas('ikon', className)}
      width={ukuran}
      height={ukuran}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={tebal}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
    >
      {(IKON[nama] ?? []).map((d, i) => (
        <path key={i} d={d} />
      ))}
    </svg>
  );
}
