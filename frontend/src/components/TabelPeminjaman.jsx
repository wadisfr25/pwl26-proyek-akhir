import { Link } from 'react-router';
import StatusBadge from './StatusBadge.jsx';
import GambarAlat from './GambarAlat.jsx';
import Ikon from './Ikon.jsx';
import { formatRentang, ringkasAlat, terlambat, selisihHari, inisial } from '../services/format.js';

function lamaPinjam(p) {
  const n = selisihHari(p.tanggalPinjam.slice(0, 10), p.tanggalRencanaKembali.slice(0, 10));
  return n === 0 ? 'hari yang sama' : `${n} hari`;
}

// Kolom alat dibuat ringkas: nama alat pertama + "N alat lain"; daftar lengkap ada di halaman detail
function alatUtama(p) {
  const d = p.detail?.[0];
  return d ? (d.alat?.nama ?? `Alat #${d.alatId}`) : '–';
}

function metaAlat(p) {
  const detail = p.detail ?? [];
  const unit = detail.reduce((t, d) => t + d.jumlah, 0);
  const lain = detail.length - 1;
  return lain > 0 ? `+${lain} alat lain · total ${unit} unit` : `${unit} unit`;
}

// aksi(p): tombol tambahan untuk peminjaman p, mis. Setujui dan Tolak
export default function TabelPeminjaman({ items, tampilkanPeminjam = false, aksi }) {
  return (
    <div className="bungkus-tabel">
      <table className="tabel responsif tabel-pinjam">
        <thead>
          <tr>
            <th scope="col">No.</th>
            {tampilkanPeminjam && <th scope="col">Peminjam</th>}
            <th scope="col">Alat</th>
            <th scope="col">Masa pinjam</th>
            <th scope="col">Status</th>
            <th scope="col">
              <span className="sr-only">Aksi</span>
            </th>
          </tr>
        </thead>
        <tbody>
          {items.map((p) => (
            <tr key={p.id}>
              <td data-label="No.">
                <Link to={`/peminjaman/${p.id}`} className="nomor-pinjam">
                  #{p.id}
                </Link>
              </td>
              {tampilkanPeminjam && (
                <td data-label="Peminjam">
                  <span className="sel-orang">
                    <span className="avatar avatar-kecil" aria-hidden="true">
                      {inisial(p.peminjam?.nama)}
                    </span>
                    <span>
                      <strong className="nama-orang">{p.peminjam?.nama}</strong>
                      <span className="meta-baris">{p.peminjam?.nim}</span>
                    </span>
                  </span>
                </td>
              )}
              <td data-label="Alat">
                <span className="sel-alat" title={ringkasAlat(p)}>
                  <span className="tumpukan-gambar" aria-hidden="true">
                    {(p.detail ?? []).slice(0, 2).map((d) => (
                      <GambarAlat key={d.alatId} alat={d.alat} ukuran="mini" />
                    ))}
                  </span>
                  <span className="teks-alat">
                    {alatUtama(p)}
                    <span className="meta-baris">{metaAlat(p)}</span>
                  </span>
                </span>
              </td>
              <td data-label="Masa pinjam" className="sel-tanggal">
                <span>
                  {formatRentang(p.tanggalPinjam, p.tanggalRencanaKembali)}
                  <span className="meta-baris">{lamaPinjam(p)}</span>
                </span>
              </td>
              <td data-label="Status">
                <StatusBadge status={p.status} terlambat={terlambat(p)} />
              </td>
              <td data-label="Aksi" className="sel-aksi">
                <div className="grup-tombol">
                  {aksi?.(p)}
                  <Link
                    to={`/peminjaman/${p.id}`}
                    className="tombol tombol-sekunder tombol-kecil tombol-detail"
                    aria-label={`Detail peminjaman #${p.id}`}
                    title="Lihat detail"
                  >
                    <Ikon nama="mata" ukuran={16} />
                    <span className="teks-hp">Detail</span>
                  </Link>
                </div>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
