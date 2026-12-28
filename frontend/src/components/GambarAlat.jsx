// Foto alat (jika ada di assets/gambar/alat) atau ilustrasi kategorinya.
import { useState } from 'react';
import { gambarAlat, ilustrasiKategori } from '../services/gambar.js';
import { kelas } from '../services/kelas.js';

// Ukuran asli (rasio 4:3) supaya tata letak tidak bergeser saat gambar dimuat
const DIMENSI = { kartu: [400, 300], detail: [800, 600], mini: [64, 48] };

// - alat: dipakai kode, nama, kategori.nama
// - ukuran: kartu | detail | mini
// - bermakna: hanya gambar yang menjadi isi utama (halaman detail) yang diberi teks alternatif.
//   Di kartu dan daftar, nama alat sudah tertulis di sebelahnya.
export default function GambarAlat({ alat, ukuran = 'kartu', bermakna = false }) {
  const [srcGagal, setSrcGagal] = useState(null); // alamat foto yang gagal dimuat

  const namaKategori = alat?.kategori?.nama ?? '';
  const utama = gambarAlat(alat?.kode, namaKategori);
  const gambar = utama.src === srcGagal ? { src: ilustrasiKategori(namaKategori), foto: false } : utama;
  const [lebar, tinggi] = DIMENSI[ukuran];

  let alt = '';
  if (bermakna) {
    alt = gambar.foto ? `Foto ${alat.nama}` : `Ilustrasi kategori ${namaKategori || 'alat'} (belum ada foto)`;
  }

  return (
    <img
      loading={ukuran === 'detail' ? 'eager' : 'lazy'}
      decoding="async"
      src={gambar.src}
      alt={alt}
      width={lebar}
      height={tinggi}
      className={kelas('gambar-alat', `gambar-${ukuran}`, !gambar.foto && 'ilustrasi')}
      onError={() => setSrcGagal(utama.src)}
    />
  );
}
