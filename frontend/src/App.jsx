// Kerangka semua halaman: sidebar (jika sudah login), isi halaman, dan kaki.
import { Outlet, ScrollRestoration, useLocation } from 'react-router';
import { useAuth } from './services/auth.js';
import NavBar from './components/NavBar.jsx';

export default function App() {
  const { sudahLogin } = useAuth();
  const { pathname } = useLocation();

  return (
    <>
      <a className="lewati" href="#konten">
        Langsung ke konten utama
      </a>
      <div className={sudahLogin ? 'tata-aplikasi' : 'tata-tamu'}>
        {sudahLogin && <NavBar />}
        <div className="kolom-utama">
          <main id="konten" className="wadah" tabIndex={-1}>
            {/* key = path: halaman dibuat ulang saat id berubah (mis. /alat/1 -> /alat/2),
                tetapi tidak saat hanya query yang berubah (filter, halaman) */}
            <Outlet key={pathname} />
          </main>
          <footer className="kaki">SiPinjam · Sistem Informasi Peminjaman Alat Laboratorium</footer>
        </div>
      </div>
      {/* Pindah halaman: gulir ke atas. Tombol Back: kembali ke posisi gulir sebelumnya */}
      <ScrollRestoration />
    </>
  );
}
