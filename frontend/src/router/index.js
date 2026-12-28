import { createBrowserRouter, data, redirect } from 'react-router';
import { auth, halamanAwal } from '../services/auth.js';
import App from '../App.jsx';
import GalatRute from '../components/GalatRute.jsx';
import TidakDitemukanPage from '../pages/TidakDitemukanPage.jsx';

const LABORAN = ['laboran'];
const MAHASISWA = ['mahasiswa'];
const JUDUL_404 = 'Halaman tidak ditemukan';

// Guard ini hanya untuk kenyamanan; perlindungan sebenarnya tetap respons 401/403 dari API.
// Dijalankan sebagai loader, yaitu sebelum halaman ditampilkan.
function jaga({ url, params }, { butuhLogin, role, tamu }) {
  if (params.id !== undefined && !/^\d+$/.test(params.id)) {
    throw data(null, { status: 404 }); // mis. /alat/abc: ditampilkan GalatRute sebagai halaman 404
  }
  if (butuhLogin && !auth.sudahLogin) {
    return redirect(`/login?${new URLSearchParams({ dari: url.pathname + url.search })}`);
  }
  if (tamu && auth.sudahLogin) {
    return redirect(halamanAwal());
  }
  if (role && !role.includes(auth.user?.role)) {
    return redirect('/terlarang');
  }
  return null;
}

// aturan.butuhLogin: wajib login; aturan.role: role yang boleh; aturan.tamu: hanya untuk yang belum login.
// `lazy` membuat kode tiap halaman baru diunduh saat halamannya dibuka.
function halaman(path, impor, { judul, ...aturan }) {
  return {
    path,
    handle: { judul },
    loader: (args) => jaga(args, aturan),
    // Cukup diperiksa saat pindah halaman, tidak setiap filter di URL berubah
    shouldRevalidate: ({ currentUrl, nextUrl }) => currentUrl.pathname !== nextUrl.pathname,
    lazy: { Component: async () => (await impor()).default },
  };
}

const daftarHalaman = [
  { index: true, loader: () => redirect(auth.sudahLogin ? halamanAwal() : '/login') },

  halaman('/login', () => import('../pages/LoginPage.jsx'), { tamu: true, judul: 'Masuk' }),
  halaman('/daftar', () => import('../pages/DaftarPage.jsx'), { tamu: true, judul: 'Daftar akun' }),

  halaman('/alat', () => import('../pages/KatalogAlatPage.jsx'), { butuhLogin: true, judul: 'Katalog alat' }),
  halaman('/alat/:id', () => import('../pages/DetailAlatPage.jsx'), { butuhLogin: true, judul: 'Detail alat' }),
  halaman('/pinjam', () => import('../pages/AjukanPinjamPage.jsx'), {
    butuhLogin: true,
    role: MAHASISWA,
    judul: 'Ajukan peminjaman',
  }),
  halaman('/peminjaman', () => import('../pages/DaftarPeminjamanPage.jsx'), { butuhLogin: true, judul: 'Peminjaman' }),
  halaman('/peminjaman/:id', () => import('../pages/DetailPeminjamanPage.jsx'), {
    butuhLogin: true,
    judul: 'Detail peminjaman',
  }),

  halaman('/kelola/alat', () => import('../pages/KelolaAlatPage.jsx'), {
    butuhLogin: true,
    role: LABORAN,
    judul: 'Kelola alat',
  }),
  halaman('/kelola/alat/baru', () => import('../pages/FormAlatPage.jsx'), {
    butuhLogin: true,
    role: LABORAN,
    judul: 'Tambah alat',
  }),
  halaman('/kelola/alat/:id/ubah', () => import('../pages/FormAlatPage.jsx'), {
    butuhLogin: true,
    role: LABORAN,
    judul: 'Ubah alat',
  }),
  halaman('/kelola/master', () => import('../pages/KelolaMasterPage.jsx'), {
    butuhLogin: true,
    role: LABORAN,
    judul: 'Kategori & laboratorium',
  }),
  halaman('/kelola/pengguna', () => import('../pages/PenggunaPage.jsx'), {
    butuhLogin: true,
    role: LABORAN,
    judul: 'Pengguna',
  }),
  halaman('/dasbor', () => import('../pages/DasborPage.jsx'), { butuhLogin: true, role: LABORAN, judul: 'Dasbor' }),

  halaman('/profil', () => import('../pages/ProfilPage.jsx'), { butuhLogin: true, judul: 'Profil' }),
  halaman('/terlarang', () => import('../pages/TerlarangPage.jsx'), { judul: 'Akses ditolak' }),
  { path: '*', Component: TidakDitemukanPage, handle: { judul: JUDUL_404 } },
];

const router = createBrowserRouter([
  {
    path: '/',
    Component: App,
    HydrateFallback: () => null, // kosong sebentar saat halaman pertama masih diunduh
    // ErrorBoundary dipasang di dalam App supaya sidebar tetap tampil saat sebuah halaman gagal
    children: [{ ErrorBoundary: GalatRute, children: daftarHalaman }],
  },
]);

// Judul tab browser mengikuti halaman yang sedang tampil
function perbaruiJudul({ matches, errors }) {
  const tidakAda = Object.values(errors ?? {}).some((e) => e?.status === 404);
  const judul = tidakAda ? JUDUL_404 : matches.at(-1)?.route.handle?.judul;
  document.title = judul ? `${judul} · SiPinjam` : 'SiPinjam';
}
router.subscribe(perbaruiJudul);
perbaruiJudul(router.state); // halaman pertama yang dibuka

export default router;
