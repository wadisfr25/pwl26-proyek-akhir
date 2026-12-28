// Tampilan halaman 403 dan 404
import { Link, useNavigate } from 'react-router';
import Ikon from './Ikon.jsx';

export default function HalamanGalat({ kode, judul, teks, ikon = 'kompas' }) {
  const navigate = useNavigate();

  return (
    <section className="halaman-galat">
      <span className="ikon-galat">
        <Ikon nama={ikon} ukuran={36} />
      </span>
      <p className="kode-galat">{kode}</p>
      <h1>{judul}</h1>
      <p className="teks-lemah">{teks}</p>
      <div className="grup-tombol">
        <Link to="/" className="tombol">
          <Ikon nama="rumah" ukuran={18} />
          Kembali ke beranda
        </Link>
        <button type="button" className="tombol tombol-sekunder" onClick={() => navigate(-1)}>
          <Ikon nama="kembali" ukuran={18} />
          Halaman sebelumnya
        </button>
      </div>
    </section>
  );
}
