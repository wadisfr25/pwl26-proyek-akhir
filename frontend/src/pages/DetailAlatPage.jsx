import { Link, useParams } from 'react-router';
import { api } from '../services/api.js';
import { useAuth } from '../services/auth.js';
import { useMuat } from '../hooks/useMuat.js';
import { fotoAlat } from '../services/gambar.js';
import { kelas } from '../services/kelas.js';
import KeadaanMuat from '../components/KeadaanMuat.jsx';
import GambarAlat from '../components/GambarAlat.jsx';
import BarStok from '../components/BarStok.jsx';
import Ikon from '../components/Ikon.jsx';

export default function DetailAlatPage() {
  const { id } = useParams();
  const { data: alat, memuat, error, muat } = useMuat(() => api(`/alat/${id}`));

  return (
    <>
      <Link to="/alat" className="tombol-kembali">
        <Ikon nama="kembali" ukuran={18} />
        Kembali ke katalog
      </Link>

      <KeadaanMuat memuat={memuat} error={error} onCobaLagi={muat}>
        {alat && <DetailAlat alat={alat} />}
      </KeadaanMuat>
    </>
  );
}

function DetailAlat({ alat }) {
  const { isMahasiswa, isLaboran } = useAuth();
  const tersedia = alat.stokTersedia > 0;

  return (
    <article className={kelas('kartu detail-alat', !tersedia && 'habis')}>
      <figure className="media-detail">
        <GambarAlat alat={alat} ukuran="detail" bermakna />
        {isLaboran && !fotoAlat(alat.kode) && (
          <figcaption className="bantuan">
            <Ikon nama="info" ukuran={16} />
            <span>
              Belum ada foto. Simpan foto sebagai <code>frontend/src/assets/gambar/alat/{alat.kode}.jpg</code> agar
              tampil di sini.
            </span>
          </figcaption>
        )}
      </figure>

      <div className="tumpuk">
        <div className="kepala-kartu">
          <div>
            <span className="kode">{alat.kode}</span>
            <h1>{alat.nama}</h1>
          </div>
          <span className={kelas('badge', tersedia ? 'badge-tersedia' : 'badge-habis')}>
            {tersedia ? 'Tersedia' : 'Stok habis'}
          </span>
        </div>

        <div className="kotak-stok">
          <p>
            <strong data-testid="stok-tersedia">{alat.stokTersedia}</strong> dari {alat.stokTotal} unit tersedia
          </p>
          <BarStok alat={alat} besar />
        </div>

        <dl className="grid-info">
          <div>
            <dt>
              <Ikon nama="tag" ukuran={16} /> Kategori
            </dt>
            <dd>{alat.kategori.nama}</dd>
          </div>
          <div>
            <dt>
              <Ikon nama="perisai" ukuran={16} /> Kondisi
            </dt>
            <dd>
              <span className={`badge kondisi-${alat.kondisi.replace(' ', '-')}`}>{alat.kondisi}</span>
            </dd>
          </div>
          <div>
            <dt>
              <Ikon nama="lab" ukuran={16} /> Laboratorium
            </dt>
            <dd>{alat.laboratorium.nama}</dd>
          </div>
          <div>
            <dt>
              <Ikon nama="lokasi" ukuran={16} /> Lokasi
            </dt>
            <dd>{alat.laboratorium.lokasi}</dd>
          </div>
        </dl>

        <div>
          <h2 className="judul-kecil">Deskripsi</h2>
          <p className="teks-lemah">{alat.deskripsi || 'Belum ada deskripsi untuk alat ini.'}</p>
        </div>

        <div className="grup-tombol">
          {isMahasiswa && tersedia && (
            <Link to={`/pinjam?alat=${alat.id}`} className="tombol">
              <Ikon nama="ajukan" ukuran={18} />
              Pinjam alat ini
            </Link>
          )}
          {isMahasiswa && !tersedia && (
            <p className="pesan pesan-peringatan">
              <Ikon nama="jam" ukuran={18} />
              Stok sedang habis. Coba lagi setelah ada yang mengembalikan.
            </p>
          )}
          {isLaboran && (
            <Link to={`/kelola/alat/${alat.id}/ubah`} className="tombol tombol-sekunder">
              <Ikon nama="ubah" ukuran={18} />
              Ubah data alat
            </Link>
          )}
        </div>
      </div>
    </article>
  );
}
