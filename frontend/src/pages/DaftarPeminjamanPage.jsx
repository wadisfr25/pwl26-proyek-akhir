import { useState } from 'react';
import { Link } from 'react-router';
import { api } from '../services/api.js';
import { useAuth } from '../services/auth.js';
import { kelas } from '../services/kelas.js';
import { useMuat } from '../hooks/useMuat.js';
import { useAksiPeminjaman } from '../hooks/useAksiPeminjaman.js';
import { teksQuery, useQueryUrl } from '../hooks/useQueryUrl.js';
import { useCariTunda } from '../hooks/useCariTunda.js';
import KeadaanMuat from '../components/KeadaanMuat.jsx';
import TabelPeminjaman from '../components/TabelPeminjaman.jsx';
import Paginasi from '../components/Paginasi.jsx';
import DialogTolak from '../components/DialogTolak.jsx';
import KepalaHalaman from '../components/KepalaHalaman.jsx';
import KotakCari from '../components/KotakCari.jsx';
import Ikon from '../components/Ikon.jsx';

const TAB = [
  { nilai: undefined, label: 'Semua', ikon: 'daftar' },
  { nilai: 'MENUNGGU', label: 'Menunggu', ikon: 'jam' },
  { nilai: 'DISETUJUI', label: 'Sedang dipinjam', ikon: 'kotak' },
  { nilai: 'DIKEMBALIKAN', label: 'Dikembalikan', ikon: 'kembalikan' },
  { nilai: 'DITOLAK', label: 'Ditolak', ikon: 'silang' },
  { nilai: 'DIBATALKAN', label: 'Dibatalkan', ikon: 'silang' },
];

export default function DaftarPeminjamanPage() {
  const { isLaboran, isMahasiswa } = useAuth();
  const { query, search, ubahQuery } = useQueryUrl();
  // Pencarian peminjam hanya tampil untuk laboran
  const { cari, ubahCari } = useCariTunda(query.cari, (teks) => ubahQuery({ cari: teks }));

  const { data, meta, memuat, error, muat } = useMuat(
    () => api('/peminjaman', { query: { status: query.status, halaman: query.halaman, cari: query.cari } }),
    search,
  );
  const { memproses, errorAksi, pesanAksi, hapusErrorAksi, setujui, tolak, kembalikan, batal } =
    useAksiPeminjaman(() => muat());

  const [idTolak, setIdTolak] = useState(null); // peminjaman yang sedang ditolak lewat dialog

  function bukaTolak(id) {
    hapusErrorAksi();
    setIdTolak(id);
  }

  async function kirimTolak(catatan) {
    if (await tolak(idTolak, catatan)) setIdTolak(null);
  }

  function batalkan(p) {
    if (window.confirm(`Batalkan pengajuan #${p.id}?`)) batal(p.id);
  }

  let pesanKosong = 'Belum ada peminjaman.';
  if (query.status || query.cari) pesanKosong = 'Tidak ada peminjaman yang cocok dengan filter ini.';
  else if (isMahasiswa) pesanKosong = 'Belum ada peminjaman. Ajukan dari katalog alat.';

  // Tombol yang tampil di setiap baris bergantung pada role dan status peminjaman
  function tombolAksi(p) {
    const sibuk = memproses === p.id;
    if (isLaboran && p.status === 'MENUNGGU') {
      return (
        <>
          <button
            type="button"
            className="tombol tombol-sukses tombol-kecil"
            disabled={sibuk}
            onClick={() => setujui(p.id)}
          >
            <Ikon nama="centang" ukuran={16} />
            Setujui
          </button>
          <button
            type="button"
            className="tombol tombol-bahaya-lembut tombol-kecil"
            disabled={sibuk}
            onClick={() => bukaTolak(p.id)}
          >
            <Ikon nama="silang" ukuran={16} />
            Tolak
          </button>
        </>
      );
    }
    if (isLaboran && p.status === 'DISETUJUI') {
      return (
        <button type="button" className="tombol tombol-kecil" disabled={sibuk} onClick={() => kembalikan(p.id)}>
          <Ikon nama="kembalikan" ukuran={16} />
          Catat kembali
        </button>
      );
    }
    if (isMahasiswa && p.status === 'MENUNGGU') {
      return (
        <button
          type="button"
          className="tombol tombol-bahaya-lembut tombol-kecil"
          disabled={sibuk}
          onClick={() => batalkan(p)}
        >
          <Ikon nama="silang" ukuran={16} />
          Batalkan
        </button>
      );
    }
    return null;
  }

  return (
    <>
      <KepalaHalaman
        judul={isLaboran ? 'Semua peminjaman' : 'Peminjaman saya'}
        ikon="daftar"
        deskripsi={
          isLaboran
            ? 'Setujui, tolak, dan catat pengembalian alat dari satu tempat.'
            : 'Pantau status pengajuan Anda dari menunggu sampai dikembalikan.'
        }
      >
        {isMahasiswa && (
          <Link to="/pinjam" className="tombol">
            <Ikon nama="tambah" ukuran={18} />
            Ajukan peminjaman
          </Link>
        )}
      </KepalaHalaman>

      <div className="bilah-alat">
        <nav className="tab-pil" aria-label="Filter status">
          {TAB.map((t) => (
            <Link
              key={t.label}
              to={{ search: teksQuery({ ...query, status: t.nilai, halaman: undefined }) }}
              preventScrollReset
              className={kelas(query.status === t.nilai && 'aktif')}
              aria-current={query.status === t.nilai ? 'page' : undefined}
            >
              <Ikon nama={t.ikon} ukuran={16} />
              {t.label}
            </Link>
          ))}
        </nav>
        {isLaboran && (
          <KotakCari
            id="cari-peminjam"
            label="Cari nama atau NIM peminjam"
            placeholder="Cari nama atau NIM peminjam"
            nilai={cari}
            onUbah={ubahCari}
          />
        )}
      </div>

      {pesanAksi && (
        <p className="pesan pesan-sukses" role="status">
          {pesanAksi}
        </p>
      )}
      {errorAksi && idTolak === null && (
        <p className="pesan pesan-gagal" role="alert">
          {errorAksi.message}
        </p>
      )}

      <KeadaanMuat
        memuat={memuat && !data}
        error={error}
        kosong={data?.length === 0}
        pesanKosong={pesanKosong}
        ikonKosong="daftar"
        aksiKosong={
          isMahasiswa && (
            <Link to="/alat" className="tombol tombol-sekunder">
              <Ikon nama="katalog" ukuran={18} />
              Buka katalog alat
            </Link>
          )
        }
        onCobaLagi={muat}
      >
        <TabelPeminjaman items={data ?? []} tampilkanPeminjam={isLaboran} aksi={tombolAksi} />
        <Paginasi meta={meta} onGanti={(h) => ubahQuery({ halaman: h > 1 ? h : undefined })} />
      </KeadaanMuat>

      <DialogTolak
        idPeminjaman={idTolak}
        mengirim={memproses !== null}
        error={errorAksi}
        onTutup={() => setIdTolak(null)}
        onKirim={kirimTolak}
      />
    </>
  );
}
