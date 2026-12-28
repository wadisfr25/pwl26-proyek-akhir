// Kotak pencarian di atas tabel. Labelnya hanya untuk pembaca layar.
import Ikon from './Ikon.jsx';

export default function KotakCari({ id, label, placeholder, nilai, onUbah }) {
  return (
    <div className="field field-cari">
      <label htmlFor={id} className="sr-only">
        {label}
      </label>
      <span className="input-ikon">
        <Ikon nama="cari" ukuran={18} />
        <input
          id={id}
          type="search"
          placeholder={placeholder}
          value={nilai}
          onChange={(e) => onUbah(e.target.value)}
        />
      </span>
    </div>
  );
}
