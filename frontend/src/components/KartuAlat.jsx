import { Link } from 'react-router';
import GambarAlat from './GambarAlat.jsx';
import BarStok from './BarStok.jsx';
import Ikon from './Ikon.jsx';
import { kelas } from '../services/kelas.js';

export default function KartuAlat({ alat, bisaPinjam = false }) {
  const tersedia = alat.stokTersedia > 0;

  return (
    <article className={kelas('kartu kartu-alat', !tersedia && 'habis')}>
      {/* Gambar ikut menjadi tautan ke detail, tapi disembunyikan dari pembaca layar dan Tab
          karena judul di bawahnya sudah menautkan ke halaman yang sama */}
      <Link to={`/alat/${alat.id}`} className="kartu-alat-media" tabIndex={-1} aria-hidden="true">
        <GambarAlat alat={alat} />
        <span className="label-kategori">{alat.kategori?.nama}</span>
      </Link>
      <div className="kartu-alat-isi">
        <div className="kartu-alat-kepala">
          <span className="kode">{alat.kode}</span>
          <span className={kelas('badge', tersedia ? 'badge-tersedia' : 'badge-habis')}>
            {tersedia ? `Tersedia ${alat.stokTersedia}` : 'Habis'}
          </span>
        </div>
        <h3>
          <Link to={`/alat/${alat.id}`}>{alat.nama}</Link>
        </h3>
        <p className="meta-alat">
          <Ikon nama="lokasi" ukuran={15} />
          {alat.laboratorium?.nama}
        </p>
        <BarStok alat={alat} />
        <p className="meta-alat">
          Stok {alat.stokTersedia} dari {alat.stokTotal} · Kondisi {alat.kondisi}
        </p>
        <div className="kartu-aksi">
          <Link
            to={`/alat/${alat.id}`}
            className="tombol tombol-sekunder tombol-kecil"
            aria-label={`Detail ${alat.nama}`}
          >
            <Ikon nama="mata" ukuran={16} />
            Detail
          </Link>
          {bisaPinjam && tersedia && (
            <Link to={`/pinjam?alat=${alat.id}`} className="tombol tombol-kecil" aria-label={`Pinjam ${alat.nama}`}>
              <Ikon nama="ajukan" ukuran={16} />
              Pinjam
            </Link>
          )}
        </div>
      </div>
    </article>
  );
}
