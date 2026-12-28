import { Link } from 'react-router';
import { api } from '../services/api.js';
import { useAuth } from '../services/auth.js';
import { useMuat } from '../hooks/useMuat.js';
import { useQueryUrl } from '../hooks/useQueryUrl.js';
import { useCariTunda } from '../hooks/useCariTunda.js';
import KeadaanMuat from '../components/KeadaanMuat.jsx';
import KartuAlat from '../components/KartuAlat.jsx';
import Paginasi from '../components/Paginasi.jsx';
import KepalaHalaman from '../components/KepalaHalaman.jsx';
import FieldForm from '../components/FieldForm.jsx';
import PilihOpsi from '../components/PilihOpsi.jsx';
import Ikon from '../components/Ikon.jsx';

const UKURAN = 12; // habis dibagi 1, 2, dan 3 kolom
const OPSI_URUT = [
  { nilai: 'nama:asc', label: 'Nama (A–Z)' },
  { nilai: 'nama:desc', label: 'Nama (Z–A)' },
  { nilai: 'stokTersedia:desc', label: 'Stok terbanyak' },
  { nilai: 'stokTersedia:asc', label: 'Stok paling sedikit' },
  { nilai: 'kode:asc', label: 'Kode' },
  { nilai: 'createdAt:desc', label: 'Terbaru ditambahkan' },
];

export default function KatalogAlatPage() {
  const { isMahasiswa } = useAuth();
  const { query, search, ubahQuery, gantiQuery } = useQueryUrl();
  const { cari, ubahCari, kosongkanCari } = useCariTunda(query.cari, (teks) => ubahQuery({ cari: teks }));

  const alat = useMuat(
    () =>
      api('/alat', {
        query: {
          halaman: query.halaman,
          ukuran: UKURAN,
          cari: query.cari,
          kategoriId: query.kategoriId,
          laboratoriumId: query.laboratoriumId,
          tersedia: query.tersedia,
          urutkan: query.urutkan,
          arah: query.arah,
        },
      }),
    search,
  );
  const kategori = useMuat(() => api('/kategori'));
  const lab = useMuat(() => api('/laboratorium'));

  const opsiKategori = [
    { nilai: '', label: 'Semua kategori' },
    ...(kategori.data ?? []).map((k) => ({
      nilai: String(k.id),
      label: k.nama,
      keterangan: `${k._count?.alat ?? 0} alat`,
    })),
  ];
  const opsiLab = [
    { nilai: '', label: 'Semua laboratorium' },
    ...(lab.data ?? []).map((l) => ({ nilai: String(l.id), label: l.nama, keterangan: l.lokasi })),
  ];

  const urutan = `${query.urutkan ?? 'nama'}:${query.arah ?? 'asc'}`;
  const adaFilter = Boolean(query.cari || query.kategoriId || query.laboratoriumId || query.tersedia);

  function ubahUrutan(nilai) {
    const [urutkan, arah] = nilai.split(':');
    ubahQuery({ urutkan, arah });
  }

  function resetFilter() {
    kosongkanCari();
    gantiQuery({});
  }

  return (
    <>
      <KepalaHalaman
        judul="Katalog alat"
        ikon="katalog"
        deskripsi={
          isMahasiswa
            ? 'Cari alat yang tersedia, lalu ajukan peminjaman.'
            : 'Semua alat dari setiap laboratorium beserta stoknya.'
        }
      >
        {alat.meta && <span className="chip-info">{alat.meta.total} alat</span>}
        {isMahasiswa && (
          <Link to="/pinjam" className="tombol">
            <Ikon nama="ajukan" ukuran={18} />
            Ajukan peminjaman
          </Link>
        )}
      </KepalaHalaman>

      <div className="tata-katalog">
        <aside className="kartu panel-filter" aria-label="Filter katalog">
          <div className="kepala-filter">
            <p className="judul-filter">
              <Ikon nama="filter" ukuran={18} /> Filter
            </p>
            {adaFilter && (
              <button type="button" className="tombol-teks" onClick={resetFilter}>
                Hapus semua
              </button>
            )}
          </div>
          <FieldForm id="cari" label="Cari nama atau kode">
            <span className="input-ikon">
              <Ikon nama="cari" ukuran={18} />
              <input
                id="cari"
                value={cari}
                onChange={(e) => ubahCari(e.target.value)}
                type="search"
                placeholder="mis. Arduino"
              />
            </span>
          </FieldForm>
          <FieldForm id="filter-kategori" label="Kategori">
            <PilihOpsi
              id="filter-kategori"
              nilai={query.kategoriId}
              onUbah={(nilai) => ubahQuery({ kategoriId: nilai })}
              opsi={opsiKategori}
            />
          </FieldForm>
          <FieldForm id="filter-lab" label="Laboratorium">
            <PilihOpsi
              id="filter-lab"
              nilai={query.laboratoriumId}
              onUbah={(nilai) => ubahQuery({ laboratoriumId: nilai })}
              opsi={opsiLab}
            />
          </FieldForm>
          <FieldForm id="urutkan" label="Urutkan">
            <PilihOpsi id="urutkan" nilai={urutan} onUbah={ubahUrutan} opsi={OPSI_URUT} />
          </FieldForm>
          <label className="saklar">
            <input
              type="checkbox"
              checked={query.tersedia === 'true'}
              onChange={(e) => ubahQuery({ tersedia: e.target.checked ? 'true' : undefined })}
            />
            <span>Hanya yang tersedia</span>
          </label>
        </aside>

        <section aria-label="Daftar alat">
          <KeadaanMuat
            memuat={alat.memuat}
            error={alat.error}
            kosong={alat.data?.length === 0}
            pesanKosong={adaFilter ? 'Tidak ada alat yang cocok dengan filter.' : 'Belum ada alat di katalog.'}
            ikonKosong="cari"
            aksiKosong={
              adaFilter && (
                <button type="button" className="tombol tombol-sekunder" onClick={resetFilter}>
                  Hapus filter
                </button>
              )
            }
            onCobaLagi={alat.muat}
          >
            <div className="grid-alat">
              {(alat.data ?? []).map((a) => (
                <KartuAlat key={a.id} alat={a} bisaPinjam={isMahasiswa} />
              ))}
            </div>
            <Paginasi meta={alat.meta} onGanti={(h) => ubahQuery({ halaman: h > 1 ? h : undefined })} />
          </KeadaanMuat>
        </section>
      </div>
    </>
  );
}
