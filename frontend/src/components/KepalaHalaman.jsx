// Kepala halaman seragam: tombol kembali (opsional), ikon, judul, deskripsi, dan tombol aksi di kanan (children).
import { Link } from 'react-router';
import Ikon from './Ikon.jsx';

// kembali: { to, label }
export default function KepalaHalaman({ judul, deskripsi, ikon, kembali, children }) {
  return (
    <header className="kepala-halaman">
      {kembali && (
        <Link to={kembali.to} className="tombol-kembali">
          <Ikon nama="kembali" ukuran={18} />
          {kembali.label}
        </Link>
      )}
      <div className="kepala-baris">
        <div className="kepala-judul">
          {ikon && (
            <span className="ikon-judul">
              <Ikon nama={ikon} ukuran={24} />
            </span>
          )}
          <div>
            <h1>{judul}</h1>
            {deskripsi && <p className="kepala-deskripsi">{deskripsi}</p>}
          </div>
        </div>
        {children && <div className="kepala-aksi">{children}</div>}
      </div>
    </header>
  );
}
