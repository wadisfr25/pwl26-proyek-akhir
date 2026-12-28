// Navigasi utama berbentuk sidebar. Laptop (>= 1024px): selalu tampil di kiri.
// HP/tablet: bilah atas dengan tombol menu; sidebar muncul sebagai laci dari kiri.
import { useEffect, useRef, useState } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router';
import { auth, useAuth } from '../services/auth.js';
import { inisial, LABEL_ROLE } from '../services/format.js';
import { kelas } from '../services/kelas.js';
import Ikon from './Ikon.jsx';

const MENU_LABORAN = [
  {
    judul: 'Utama',
    item: [
      { to: '/dasbor', label: 'Dasbor', ikon: 'dasbor' },
      { to: '/peminjaman', label: 'Peminjaman', ikon: 'daftar' },
      { to: '/alat', label: 'Katalog alat', ikon: 'katalog' },
    ],
  },
  {
    judul: 'Kelola data',
    item: [
      { to: '/kelola/alat', label: 'Kelola alat', ikon: 'kotak' },
      { to: '/kelola/master', label: 'Kategori & lab', ikon: 'tag' },
      { to: '/kelola/pengguna', label: 'Pengguna', ikon: 'pengguna' },
    ],
  },
];

const MENU_MAHASISWA = [
  {
    judul: 'Menu',
    item: [
      { to: '/alat', label: 'Katalog alat', ikon: 'katalog' },
      { to: '/pinjam', label: 'Ajukan peminjaman', ikon: 'ajukan' },
      { to: '/peminjaman', label: 'Peminjaman saya', ikon: 'daftar' },
    ],
  },
];

export default function NavBar() {
  const { user, isLaboran } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();

  const [terbuka, setTerbuka] = useState(false);
  const elTombolMenu = useRef(null);
  const elLaci = useRef(null);

  // Tutup laci setiap pindah halaman
  useEffect(() => {
    setTerbuka(false);
  }, [location]);

  // Laci baru dibuka: fokus ke tautan pertama di dalamnya
  useEffect(() => {
    if (terbuka) elLaci.current.querySelector('a')?.focus();
  }, [terbuka]);

  // Ditutup lewat Esc atau klik di luar: fokus kembali ke tombol menu
  function tutup() {
    if (!terbuka) return;
    setTerbuka(false);
    elTombolMenu.current.focus();
  }

  function keluar() {
    auth.keluar();
    navigate('/login');
  }

  return (
    <>
      <div className="bilah-atas">
        <button
          ref={elTombolMenu}
          type="button"
          className="tombol-ikon tombol-menu"
          aria-expanded={terbuka}
          aria-controls="laci-navigasi"
          onClick={() => setTerbuka(!terbuka)}
        >
          <Ikon nama={terbuka ? 'silang' : 'menu'} />
          <span className="sr-only">Menu</span>
        </button>
        <Link to="/" className="merek merek-kecil">
          <span className="logo">
            <Ikon nama="lab" ukuran={18} />
          </span>
          SiPinjam
        </Link>
        <Link to="/profil" className="avatar avatar-kecil" title={user?.nama}>
          <span aria-hidden="true">{inisial(user?.nama)}</span>
          <span className="sr-only">Profil {user?.nama}</span>
        </Link>
      </div>

      {terbuka && <div className="latar-laci" aria-hidden="true" onClick={tutup}></div>}

      <div
        id="laci-navigasi"
        ref={elLaci}
        className={kelas('sisi', terbuka && 'terbuka')}
        onKeyDown={(e) => e.key === 'Escape' && tutup()}
      >
        <Link to="/" className="merek">
          <span className="logo">
            <Ikon nama="lab" ukuran={22} />
          </span>
          <span className="merek-teks">
            SiPinjam
            <small>Peminjaman alat laboratorium</small>
          </span>
        </Link>

        <nav className="menu-sisi" aria-label="Menu utama">
          {(isLaboran ? MENU_LABORAN : MENU_MAHASISWA).map((g) => (
            <div key={g.judul} className="grup-menu">
              <p className="judul-grup">{g.judul}</p>
              <ul>
                {g.item.map((m) => (
                  <li key={m.to}>
                    {/* NavLink ikut aktif di halaman turunannya, mis. /peminjaman/3 dan /kelola/alat/baru */}
                    <NavLink to={m.to} className={({ isActive }) => kelas('tautan-menu', isActive && 'aktif')}>
                      <Ikon nama={m.ikon} />
                      <span>{m.label}</span>
                    </NavLink>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </nav>

        <div className="kartu-pengguna">
          <Link to="/profil" className="info-pengguna" title={user?.email}>
            <span className="avatar" aria-hidden="true">
              {inisial(user?.nama)}
            </span>
            <span className="teks-pengguna">
              <strong>{user?.nama}</strong>
              <small>{LABEL_ROLE[user?.role] ?? user?.role} · lihat profil</small>
            </span>
          </Link>
          <button type="button" className="tombol-keluar" onClick={keluar}>
            <Ikon nama="keluar" ukuran={18} />
            Keluar
          </button>
        </div>
      </div>
    </>
  );
}
