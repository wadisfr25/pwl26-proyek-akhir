import HalamanGalat from '../components/HalamanGalat.jsx';

export default function TidakDitemukanPage() {
  return (
    <HalamanGalat
      kode="404"
      judul="Halaman tidak ditemukan"
      teks="Alamat yang Anda buka tidak ada di SiPinjam. Periksa kembali tautannya."
      ikon="kompas"
    />
  );
}
