import { api } from '../services/api.js';
import { useMuat } from '../hooks/useMuat.js';
import { useQueryUrl } from '../hooks/useQueryUrl.js';
import { useCariTunda } from '../hooks/useCariTunda.js';
import { formatTanggal, inisial, LABEL_ROLE } from '../services/format.js';
import KeadaanMuat from '../components/KeadaanMuat.jsx';
import Paginasi from '../components/Paginasi.jsx';
import KepalaHalaman from '../components/KepalaHalaman.jsx';
import KotakCari from '../components/KotakCari.jsx';
import PilihOpsi from '../components/PilihOpsi.jsx';

const OPSI_ROLE = [
  { nilai: '', label: 'Semua role' },
  { nilai: 'mahasiswa', label: 'Mahasiswa' },
  { nilai: 'laboran', label: 'Laboran' },
];

export default function PenggunaPage() {
  const { query, search, ubahQuery } = useQueryUrl();
  const { cari, ubahCari } = useCariTunda(query.cari, (teks) => ubahQuery({ cari: teks }));

  const { data, meta, memuat, error, muat } = useMuat(
    () => api('/users', { query: { role: query.role, cari: query.cari, halaman: query.halaman } }),
    search,
  );

  return (
    <>
      <KepalaHalaman
        judul="Pengguna"
        ikon="pengguna"
        deskripsi="Akun mahasiswa dan laboran yang terdaftar di SiPinjam."
      >
        {meta && <span className="chip-info">{meta.total} pengguna</span>}
      </KepalaHalaman>

      <div className="bilah-alat">
        <KotakCari
          id="cari-pengguna"
          label="Cari nama, email, atau NIM"
          placeholder="Cari nama, email, atau NIM"
          nilai={cari}
          onUbah={ubahCari}
        />
        <div className="field field-filter">
          <label id="filter-role-label" htmlFor="filter-role" className="sr-only">
            Role
          </label>
          <PilihOpsi
            id="filter-role"
            nilai={query.role}
            onUbah={(nilai) => ubahQuery({ role: nilai })}
            opsi={OPSI_ROLE}
          />
        </div>
      </div>

      <KeadaanMuat
        memuat={memuat && !data}
        error={error}
        kosong={data?.length === 0}
        pesanKosong="Tidak ada pengguna yang cocok."
        ikonKosong="pengguna"
        onCobaLagi={muat}
      >
        <div className="bungkus-tabel">
          <table className="tabel responsif">
            <thead>
              <tr>
                <th scope="col">Pengguna</th>
                <th scope="col">NIM</th>
                <th scope="col">Role</th>
                <th scope="col">Peminjaman</th>
                <th scope="col">Terdaftar</th>
              </tr>
            </thead>
            <tbody>
              {(data ?? []).map((u) => (
                <tr key={u.id}>
                  <td data-label="Pengguna">
                    <span className="sel-orang">
                      <span className={`avatar avatar-kecil avatar-${u.role}`} aria-hidden="true">
                        {inisial(u.nama)}
                      </span>
                      <span>
                        <strong>{u.nama}</strong>
                        <span className="meta-baris">{u.email}</span>
                      </span>
                    </span>
                  </td>
                  <td data-label="NIM">{u.nim ?? '–'}</td>
                  <td data-label="Role">
                    <span className={`badge role-${u.role}`}>{LABEL_ROLE[u.role] ?? u.role}</span>
                  </td>
                  <td data-label="Peminjaman">{u._count.peminjaman}</td>
                  <td data-label="Terdaftar">{formatTanggal(u.createdAt)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <Paginasi meta={meta} onGanti={(h) => ubahQuery({ halaman: h > 1 ? h : undefined })} />
      </KeadaanMuat>
    </>
  );
}
