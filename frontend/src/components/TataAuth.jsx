// Tata letak halaman login/daftar: panel merek (laptop) + kartu form (children).
import Ikon from './Ikon.jsx';
import { ilustrasiKategori } from '../services/gambar.js';

const ILUSTRASI = ['Jaringan', 'Mikrokontroler', 'Alat Ukur'].map(ilustrasiKategori);
const FITUR = [
  { ikon: 'katalog', judul: 'Cek stok kapan saja', teks: 'Lihat alat yang tersedia di setiap laboratorium.' },
  { ikon: 'ajukan', judul: 'Ajukan beberapa alat sekaligus', teks: 'Pilih alat, tanggal, dan tulis keperluannya.' },
  { ikon: 'jam', judul: 'Pantau statusnya', teks: 'Dari menunggu, disetujui, sampai dikembalikan.' },
];

export default function TataAuth({ children }) {
  return (
    <div className="tata-auth">
      <aside className="panel-merek" aria-label="Tentang SiPinjam">
        <p className="merek merek-terang">
          <span className="logo">
            <Ikon nama="lab" ukuran={22} />
          </span>
          SiPinjam
        </p>
        <p className="slogan">Pinjam alat laboratorium tanpa antre formulir kertas.</p>
        <ul className="fitur-auth">
          {FITUR.map((f) => (
            <li key={f.judul}>
              <span className="ikon-fitur">
                <Ikon nama={f.ikon} ukuran={20} />
              </span>
              <span>
                <strong>{f.judul}</strong>
                <span>{f.teks}</span>
              </span>
            </li>
          ))}
        </ul>
        <div className="kolase" aria-hidden="true">
          {ILUSTRASI.map((src, i) => (
            <img key={i} src={src} alt="" width="160" height="120" />
          ))}
        </div>
      </aside>

      <section className="panel-form">{children}</section>
    </div>
  );
}
