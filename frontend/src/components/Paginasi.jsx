import { Fragment } from 'react';
import Ikon from './Ikon.jsx';
import { kelas } from '../services/kelas.js';

// Nomor yang ditampilkan: halaman pertama, terakhir, dan sekitar halaman sekarang.
// Contoh: 1 … 4 5 6 … 12
function nomorTampil(sekarang, jumlah) {
  return [...new Set([1, sekarang - 1, sekarang, sekarang + 1, jumlah])]
    .filter((h) => h >= 1 && h <= jumlah)
    .sort((a, b) => a - b);
}

// meta dari API: { halaman, ukuran, total, totalHalaman }
export default function Paginasi({ meta, onGanti }) {
  if (!meta || meta.totalHalaman <= 1) return null;

  const { halaman, ukuran, total, totalHalaman } = meta;
  const nomor = nomorTampil(halaman, totalHalaman);
  const awal = (halaman - 1) * ukuran + 1;
  const akhir = Math.min(halaman * ukuran, total);

  return (
    <nav className="paginasi" aria-label="Navigasi halaman">
      <p className="info-paginasi">
        Menampilkan {awal}–{akhir} dari {total} data
      </p>
      <div className="tombol-paginasi">
        <button
          type="button"
          className="nomor-halaman"
          disabled={halaman <= 1}
          aria-label="Halaman sebelumnya"
          onClick={() => onGanti(halaman - 1)}
        >
          <Ikon nama="kiri" ukuran={18} />
        </button>
        {nomor.map((h, i) => (
          <Fragment key={h}>
            {i > 0 && h - nomor[i - 1] > 1 && (
              <span className="jeda-halaman" aria-hidden="true">
                …
              </span>
            )}
            <button
              type="button"
              className={kelas('nomor-halaman', h === halaman && 'aktif')}
              aria-current={h === halaman ? 'page' : undefined}
              aria-label={`Halaman ${h}`}
              onClick={() => h !== halaman && onGanti(h)}
            >
              {h}
            </button>
          </Fragment>
        ))}
        <button
          type="button"
          className="nomor-halaman"
          disabled={halaman >= totalHalaman}
          aria-label="Halaman berikutnya"
          onClick={() => onGanti(halaman + 1)}
        >
          <Ikon nama="kanan" ukuran={18} />
        </button>
      </div>
    </nav>
  );
}
