import HalamanGalat from '../components/HalamanGalat.jsx';

export default function TerlarangPage() {
  return (
    <HalamanGalat
      kode="403"
      judul="Akses ditolak"
      teks="Halaman ini hanya untuk role tertentu. Akun Anda tidak memiliki akses."
      ikon="gembok"
    />
  );
}
