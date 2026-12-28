// Ditampilkan router saat alamat tidak ada (404) atau sebuah halaman gagal dibuka.
import { useRouteError } from 'react-router';
import HalamanGalat from './HalamanGalat.jsx';
import TidakDitemukanPage from '../pages/TidakDitemukanPage.jsx';

export default function GalatRute() {
  const error = useRouteError();
  if (error?.status === 404) return <TidakDitemukanPage />;
  return (
    <HalamanGalat
      kode="Ups"
      judul="Halaman gagal dibuka"
      teks="Terjadi kesalahan saat menampilkan halaman ini. Muat ulang halaman lalu coba lagi."
      ikon="peringatan"
    />
  );
}
