import { useState } from 'react';
import { Link } from 'react-router';
import { api } from '../services/api.js';
import { kelas } from '../services/kelas.js';
import { useMuat } from '../hooks/useMuat.js';
import { useQueryUrl } from '../hooks/useQueryUrl.js';
import { useCariTunda } from '../hooks/useCariTunda.js';
import KeadaanMuat from '../components/KeadaanMuat.jsx';
import Paginasi from '../components/Paginasi.jsx';
import GambarAlat from '../components/GambarAlat.jsx';
import BarStok from '../components/BarStok.jsx';
import KepalaHalaman from '../components/KepalaHalaman.jsx';
import KotakCari from '../components/KotakCari.jsx';
import Ikon from '../components/Ikon.jsx';

export default function KelolaAlatPage() {
  const { query, search, ubahQuery } = useQueryUrl();
  // ?disimpan=KODE dari halaman form dibuang begitu daftar difilter atau pindah halaman
  const saring = (perubahan) => ubahQuery({ disimpan: undefined, ...perubahan });
  const { cari, ubahCari } = useCariTunda(query.cari, (teks) => saring({ cari: teks }));

  const { data, meta, memuat, error, muat } = useMuat(
    () => api('/alat', { query: { halaman: query.halaman, cari: query.cari, urutkan: 'kode' } }),
    search,
  );

  const [pesan, setPesan] = useState(query.disimpan ? `Alat ${query.disimpan} berhasil disimpan.` : '');
  const [errorAksi, setErrorAksi] = useState('');
  const [menghapus, setMenghapus] = useState(null); // id alat yang sedang dihapus

  async function hapus(alat) {
    if (!window.confirm(`Hapus alat ${alat.kode} — ${alat.nama}?`)) return;
    setPesan('');
    setErrorAksi('');
    setMenghapus(alat.id);
    try {
      await api(`/alat/${alat.id}`, { method: 'DELETE' });
      setPesan(`Alat ${alat.kode} dihapus.`);
      await muat();
    } catch (err) {
      setErrorAksi(
        err.kode === 'DATA_MASIH_DIPAKAI'
          ? `Alat ${alat.kode} tidak bisa dihapus karena pernah dipinjam. Ubah kondisinya jika tidak dipakai lagi.`
          : err.message,
      );
    } finally {
      setMenghapus(null);
    }
  }

  return (
    <>
      <KepalaHalaman judul="Kelola alat" ikon="kotak" deskripsi="Tambah, ubah, dan hapus data alat beserta stoknya.">
        <Link to="/kelola/alat/baru" className="tombol">
          <Ikon nama="tambah" ukuran={18} />
          Tambah alat
        </Link>
      </KepalaHalaman>

      <div className="bilah-alat">
        <KotakCari
          id="cari-alat"
          label="Cari nama atau kode"
          placeholder="Cari nama atau kode alat"
          nilai={cari}
          onUbah={ubahCari}
        />
        {meta && <span className="chip-info">{meta.total} alat</span>}
      </div>

      {pesan && (
        <p className="pesan pesan-sukses" role="status">
          <Ikon nama="centang" ukuran={18} />
          {pesan}
        </p>
      )}
      {errorAksi && (
        <p className="pesan pesan-gagal" role="alert">
          {errorAksi}
        </p>
      )}

      <KeadaanMuat
        memuat={memuat && !data}
        error={error}
        kosong={data?.length === 0}
        pesanKosong={query.cari ? 'Tidak ada alat yang cocok.' : 'Belum ada alat. Tambahkan alat pertama.'}
        onCobaLagi={muat}
      >
        <div className="bungkus-tabel">
          <table className="tabel responsif">
            <thead>
              <tr>
                <th scope="col">Alat</th>
                <th scope="col">Kategori</th>
                <th scope="col">Laboratorium</th>
                <th scope="col">Stok</th>
                <th scope="col">Kondisi</th>
                <th scope="col">
                  <span className="sr-only">Aksi</span>
                </th>
              </tr>
            </thead>
            <tbody>
              {(data ?? []).map((a) => (
                <tr key={a.id}>
                  <td data-label="Alat">
                    <span className="sel-alat">
                      <GambarAlat alat={a} ukuran="mini" />
                      <span>
                        <Link to={`/alat/${a.id}`} className="nama-tabel">
                          {a.nama}
                        </Link>
                        <span className="meta-baris kode">{a.kode}</span>
                      </span>
                    </span>
                  </td>
                  <td data-label="Kategori">{a.kategori?.nama}</td>
                  <td data-label="Laboratorium">{a.laboratorium?.nama}</td>
                  <td data-label="Stok">
                    <span className="sel-stok">
                      <span className={kelas(a.stokTersedia === 0 && 'teks-bahaya')}>
                        <strong>{a.stokTersedia}</strong> / {a.stokTotal}
                      </span>
                      <BarStok alat={a} />
                    </span>
                  </td>
                  <td data-label="Kondisi">
                    <span className={`badge kondisi-${a.kondisi.replace(' ', '-')}`}>{a.kondisi}</span>
                  </td>
                  <td data-label="Aksi" className="sel-aksi">
                    <div className="grup-tombol">
                      <Link
                        to={`/kelola/alat/${a.id}/ubah`}
                        className="tombol tombol-sekunder tombol-kecil"
                        aria-label={`Ubah ${a.nama}`}
                      >
                        <Ikon nama="ubah" ukuran={16} />
                        Ubah
                      </Link>
                      <button
                        type="button"
                        className="tombol tombol-bahaya-lembut tombol-kecil"
                        disabled={menghapus === a.id}
                        aria-label={`Hapus ${a.nama}`}
                        onClick={() => hapus(a)}
                      >
                        <Ikon nama="hapus" ukuran={16} />
                        Hapus
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <Paginasi meta={meta} onGanti={(h) => saring({ halaman: h > 1 ? h : undefined })} />
      </KeadaanMuat>
    </>
  );
}
