// Batang perbandingan stok tersedia terhadap stok total. Dekoratif: angkanya selalu tertulis di dekatnya.
import { kelas } from '../services/kelas.js';

export default function BarStok({ alat, besar = false }) {
  const persen = alat.stokTotal ? (alat.stokTersedia / alat.stokTotal) * 100 : 0;
  return (
    <span className={kelas('bar-stok', besar && 'besar')} aria-hidden="true">
      <span style={{ width: `${persen}%` }}></span>
    </span>
  );
}
