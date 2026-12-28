import { Link } from 'react-router';
import { api } from '../services/api.js';
import { useAuth } from '../services/auth.js';
import { useMuat } from '../hooks/useMuat.js';
import { formatWaktu, formatTanggalPanjang, hariIni, inisial, sapaan } from '../services/format.js';
import { kelas } from '../services/kelas.js';
import KeadaanMuat from '../components/KeadaanMuat.jsx';
import GambarAlat from '../components/GambarAlat.jsx';
import Ikon from '../components/Ikon.jsx';

const KE_MENUNGGU = '/peminjaman?status=MENUNGGU';
const KE_DIPINJAM = '/peminjaman?status=DISETUJUI';
const KE_STOK_HABIS = '/alat?urutkan=stokTersedia&arah=asc';

function kartuStatistik(s) {
  return [
    { nilai: s.menunggu, label: 'Menunggu persetujuan', ikon: 'jam', warna: 'kuning', to: KE_MENUNGGU },
    { nilai: s.dipinjam, label: 'Sedang dipinjam', ikon: 'kotak', warna: 'biru', to: KE_DIPINJAM },
    {
      nilai: s.terlambat,
      label: 'Terlambat kembali',
      ikon: 'peringatan',
      warna: 'merah',
      sorot: s.terlambat > 0,
      to: KE_DIPINJAM,
    },
    { nilai: s.alatHabis, label: 'Alat stok habis', ikon: 'silang', warna: 'abu', to: KE_STOK_HABIS },
    { nilai: s.totalAlat, label: 'Total jenis alat', ikon: 'katalog', warna: 'ungu', to: '/kelola/alat' },
  ];
}

function ringkasHariIni(s) {
  const bagian = [
    s.menunggu ? `${s.menunggu} pengajuan menunggu persetujuan` : 'tidak ada pengajuan yang menunggu',
  ];
  if (s.terlambat) bagian.push(`${s.terlambat} peminjaman terlambat kembali`);
  return `Hari ini ada ${bagian.join(' dan ')}.`;
}

export default function DasborPage() {
  const { user } = useAuth();
  const { data: s, memuat, error, muat } = useMuat(() => api('/statistik'));

  return (
    <>
      <section className="sambutan" aria-labelledby="judul-dasbor">
        <div>
          <p className="tanggal-sambutan">{formatTanggalPanjang(hariIni())}</p>
          <h1 id="judul-dasbor">
            {sapaan()}, {user?.nama}
          </h1>
          {s && <p className="teks-sambutan">{ringkasHariIni(s)}</p>}
        </div>
        <div className="aksi-sambutan">
          <Link to={KE_MENUNGGU} className="tombol tombol-putih">
            <Ikon nama="daftar" ukuran={18} />
            Tinjau pengajuan
          </Link>
          <Link to="/kelola/alat/baru" className="tombol tombol-transparan">
            <Ikon nama="tambah" ukuran={18} />
            Tambah alat
          </Link>
        </div>
      </section>

      <KeadaanMuat memuat={memuat} error={error} onCobaLagi={muat}>
        {s && <IsiDasbor s={s} />}
      </KeadaanMuat>
    </>
  );
}

function IsiDasbor({ s }) {
  return (
    <>
      <div className="grid-statistik">
        {kartuStatistik(s).map((k) => (
          <Link key={k.label} to={k.to} className={kelas('kartu statistik', `warna-${k.warna}`, k.sorot && 'sorot')}>
            <span className="ikon-statistik">
              <Ikon nama={k.ikon} ukuran={22} />
            </span>
            <span className="angka">{k.nilai}</span>
            <span className="label-statistik">{k.label}</span>
          </Link>
        ))}
      </div>

      <div className="dua-kolom">
        <section className="kartu" aria-labelledby="judul-pengajuan">
          <div className="kepala-bagian">
            <h2 id="judul-pengajuan" className="judul-kecil">
              Pengajuan terlama yang menunggu
            </h2>
            <Link to={KE_MENUNGGU} className="tautan-lihat">
              Lihat semua
              <Ikon nama="lanjut" ukuran={16} />
            </Link>
          </div>
          {s.pengajuanTerbaru.length === 0 ? (
            <p className="kosong-kecil">
              <Ikon nama="centang" ukuran={22} />
              Tidak ada pengajuan yang menunggu.
            </p>
          ) : (
            <ul className="daftar-baris">
              {s.pengajuanTerbaru.map((p) => (
                <li key={p.id}>
                  <span className="avatar" aria-hidden="true">
                    {inisial(p.peminjam.nama)}
                  </span>
                  <span className="isi-baris">
                    <strong>{p.peminjam.nama}</strong>
                    <span className="meta-baris">
                      #{p.id} · {p._count.detail} jenis alat · {formatWaktu(p.createdAt)}
                    </span>
                  </span>
                  <Link
                    to={`/peminjaman/${p.id}`}
                    className="tombol tombol-sekunder tombol-kecil"
                    aria-label={`Tinjau peminjaman #${p.id} dari ${p.peminjam.nama}`}
                  >
                    Tinjau
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="kartu" aria-labelledby="judul-habis">
          <div className="kepala-bagian">
            <h2 id="judul-habis" className="judul-kecil">
              Alat stok habis
            </h2>
            <Link to={KE_STOK_HABIS} className="tautan-lihat">
              Katalog
              <Ikon nama="lanjut" ukuran={16} />
            </Link>
          </div>
          {s.daftarAlatHabis.length === 0 ? (
            <p className="kosong-kecil">
              <Ikon nama="centang" ukuran={22} />
              Semua alat masih tersedia.
            </p>
          ) : (
            <ul className="daftar-baris">
              {s.daftarAlatHabis.map((a) => (
                <li key={a.id}>
                  <GambarAlat alat={a} ukuran="mini" />
                  <span className="isi-baris">
                    <Link to={`/alat/${a.id}`} className="nama-tabel">
                      {a.nama}
                    </Link>
                    <span className="meta-baris">
                      {a.kode} · stok total {a.stokTotal}
                    </span>
                  </span>
                  <span className="badge badge-habis">Habis</span>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </>
  );
}
