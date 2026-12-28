import { useState } from 'react';
import { Link, useParams } from 'react-router';
import { api } from '../services/api.js';
import { useAuth } from '../services/auth.js';
import { useMuat } from '../hooks/useMuat.js';
import { useAksiPeminjaman } from '../hooks/useAksiPeminjaman.js';
import { useQueryUrl } from '../hooks/useQueryUrl.js';
import { formatTanggal, formatWaktu, terlambat, selisihHari, inisial, LABEL_STATUS } from '../services/format.js';
import KeadaanMuat from '../components/KeadaanMuat.jsx';
import StatusBadge from '../components/StatusBadge.jsx';
import DialogTolak from '../components/DialogTolak.jsx';
import GambarAlat from '../components/GambarAlat.jsx';
import Ikon from '../components/Ikon.jsx';

// Riwayat status disusun dari kolom yang ada (createdAt, updatedAt, tanggalDikembalikan)
function susunRiwayat(p) {
  const pemroses = p.diprosesOleh?.nama;
  const daftar = [{ label: 'Diajukan', waktu: p.createdAt, oleh: p.peminjam?.nama }];
  if (p.status === 'DISETUJUI') {
    daftar.push({ label: 'Disetujui, alat sedang dipinjam', waktu: p.updatedAt, oleh: pemroses });
  }
  if (p.status === 'DIKEMBALIKAN') {
    daftar.push({ label: 'Disetujui', oleh: pemroses });
    daftar.push({ label: 'Alat dikembalikan', waktu: p.tanggalDikembalikan });
  }
  if (p.status === 'DITOLAK') daftar.push({ label: 'Ditolak', waktu: p.updatedAt, oleh: pemroses });
  if (p.status === 'DIBATALKAN') daftar.push({ label: 'Dibatalkan oleh peminjam', waktu: p.updatedAt });
  return daftar;
}

export default function DetailPeminjamanPage() {
  const { id } = useParams();
  const { query } = useQueryUrl();
  const { isLaboran, isMahasiswa } = useAuth();

  const { data: p, memuat, error, muat, setData } = useMuat(() => api(`/peminjaman/${id}`));
  // Hasil aksi langsung dipakai sebagai data terbaru (API mengembalikan detail lengkap)
  const { memproses, errorAksi, pesanAksi, hapusErrorAksi, setujui, tolak, kembalikan, batal } =
    useAksiPeminjaman(setData);

  const [tampilTolak, setTampilTolak] = useState(false);

  function bukaTolak() {
    hapusErrorAksi();
    setTampilTolak(true);
  }

  async function kirimTolak(catatan) {
    if (await tolak(p.id, catatan)) setTampilTolak(false);
  }

  function batalkan() {
    if (window.confirm(`Batalkan pengajuan #${p.id}?`)) batal(p.id);
  }

  // Tombol di bawah detail bergantung pada role dan status peminjaman
  function bilahAksi() {
    const sibuk = memproses !== null;
    if (isLaboran && p.status === 'MENUNGGU') {
      return (
        <div className="bilah-aksi">
          <button type="button" className="tombol tombol-sukses" disabled={sibuk} onClick={() => setujui(p.id)}>
            <Ikon nama="centang" ukuran={18} />
            Setujui
          </button>
          <button type="button" className="tombol tombol-bahaya-lembut" disabled={sibuk} onClick={bukaTolak}>
            <Ikon nama="silang" ukuran={18} />
            Tolak
          </button>
        </div>
      );
    }
    if (isLaboran && p.status === 'DISETUJUI') {
      return (
        <div className="bilah-aksi">
          <button type="button" className="tombol" disabled={sibuk} onClick={() => kembalikan(p.id)}>
            <Ikon nama="kembalikan" ukuran={18} />
            Catat pengembalian
          </button>
        </div>
      );
    }
    if (isMahasiswa && p.status === 'MENUNGGU') {
      return (
        <div className="bilah-aksi">
          <button type="button" className="tombol tombol-bahaya-lembut" disabled={sibuk} onClick={batalkan}>
            <Ikon nama="silang" ukuran={18} />
            Batalkan pengajuan
          </button>
        </div>
      );
    }
    return null;
  }

  return (
    <>
      <Link to="/peminjaman" className="tombol-kembali">
        <Ikon nama="kembali" ukuran={18} />
        Kembali ke daftar peminjaman
      </Link>

      {query.baru && p?.status === 'MENUNGGU' && !pesanAksi && (
        <p className="pesan pesan-sukses" role="status">
          <Ikon nama="centang" ukuran={18} />
          Pengajuan berhasil dikirim. Tunggu persetujuan laboran.
        </p>
      )}
      {pesanAksi && (
        <p className="pesan pesan-sukses" role="status">
          {pesanAksi}
        </p>
      )}
      {errorAksi && !tampilTolak && (
        <p className="pesan pesan-gagal" role="alert">
          {errorAksi.message}
        </p>
      )}

      <KeadaanMuat memuat={memuat} error={error} onCobaLagi={muat}>
        {p && (
          <div className="dua-kolom">
            <RincianPeminjaman p={p} tampilkanPeminjam={isLaboran}>
              {bilahAksi()}
            </RincianPeminjaman>

            <aside className="kartu" aria-labelledby="judul-riwayat">
              <h2 id="judul-riwayat" className="judul-kecil">
                Riwayat status
              </h2>
              <ol className="riwayat">
                {susunRiwayat(p).map((r) => (
                  <li key={r.label}>
                    <strong>{r.label}</strong>
                    {r.oleh && <span className="waktu">oleh {r.oleh}</span>}
                    {r.waktu && <span className="waktu">{formatWaktu(r.waktu)}</span>}
                  </li>
                ))}
              </ol>
              <p className="teks-lemah">
                Status sekarang: <strong>{LABEL_STATUS[p.status]}</strong>
              </p>
            </aside>
          </div>
        )}
      </KeadaanMuat>

      <DialogTolak
        idPeminjaman={tampilTolak && p ? p.id : null}
        mengirim={memproses !== null}
        error={errorAksi}
        onTutup={() => setTampilTolak(false)}
        onKirim={kirimTolak}
      />
    </>
  );
}

// Kartu kiri: data peminjaman dan daftar alatnya. children = tombol aksi di bagian bawah
function RincianPeminjaman({ p, tampilkanPeminjam, children }) {
  const lamaPinjam = selisihHari(p.tanggalPinjam.slice(0, 10), p.tanggalRencanaKembali.slice(0, 10));
  const totalUnit = p.detail.reduce((n, d) => n + d.jumlah, 0);

  return (
    <article className="kartu tumpuk">
      <div className="kepala-kartu">
        <div>
          <span className="label-atas">Diajukan {formatWaktu(p.createdAt)}</span>
          <h1>Peminjaman #{p.id}</h1>
        </div>
        <span data-testid="status-peminjaman" data-status={p.status}>
          <StatusBadge status={p.status} terlambat={terlambat(p)} />
        </span>
      </div>

      {tampilkanPeminjam && (
        <div className="sel-orang kotak-peminjam">
          <span className="avatar" aria-hidden="true">
            {inisial(p.peminjam.nama)}
          </span>
          <span>
            <strong>{p.peminjam.nama}</strong>
            <span className="meta-baris">
              NIM {p.peminjam.nim} · {p.peminjam.email}
            </span>
          </span>
        </div>
      )}

      <dl className="grid-info tiga">
        <div>
          <dt>
            <Ikon nama="kalender" ukuran={16} /> Tanggal pinjam
          </dt>
          <dd>{formatTanggal(p.tanggalPinjam)}</dd>
        </div>
        <div>
          <dt>
            <Ikon nama="kalender" ukuran={16} /> Rencana kembali
          </dt>
          <dd>{formatTanggal(p.tanggalRencanaKembali)}</dd>
        </div>
        <div>
          <dt>
            <Ikon nama="jam" ukuran={16} /> Lama pinjam
          </dt>
          <dd>{lamaPinjam === 0 ? 'Hari yang sama' : `${lamaPinjam} hari`}</dd>
        </div>
        {p.tanggalDikembalikan && (
          <div>
            <dt>
              <Ikon nama="kembalikan" ukuran={16} /> Dikembalikan
            </dt>
            <dd>{formatWaktu(p.tanggalDikembalikan)}</dd>
          </div>
        )}
      </dl>

      <div>
        <h2 className="judul-kecil">Keperluan</h2>
        <p className="kutipan">{p.keperluan}</p>
      </div>
      {p.catatanLaboran && (
        <p className="pesan pesan-peringatan">
          <Ikon nama="catatan" ukuran={18} />
          <span>
            <strong>Catatan laboran:</strong> {p.catatanLaboran}
          </span>
        </p>
      )}

      <div>
        <h2 className="judul-kecil">Daftar alat ({totalUnit} unit)</h2>
        <div className="bungkus-tabel datar">
          <table className="tabel responsif">
            <thead>
              <tr>
                <th scope="col">Alat</th>
                <th scope="col">Laboratorium</th>
                <th scope="col">Jumlah</th>
              </tr>
            </thead>
            <tbody>
              {p.detail.map((d) => (
                <tr key={d.alatId}>
                  <td data-label="Alat">
                    <span className="sel-alat">
                      <GambarAlat alat={d.alat} ukuran="mini" />
                      <span>
                        <Link to={`/alat/${d.alat.id}`} className="nama-tabel">
                          {d.alat.nama}
                        </Link>
                        <span className="meta-baris kode">{d.alat.kode}</span>
                      </span>
                    </span>
                  </td>
                  <td data-label="Laboratorium">{d.alat.laboratorium?.nama}</td>
                  <td data-label="Jumlah">
                    <span className="badge badge-netral">{d.jumlah} unit</span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {children}
    </article>
  );
}
