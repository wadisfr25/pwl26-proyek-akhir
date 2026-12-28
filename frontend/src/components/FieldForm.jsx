// Pembungkus label + input + pesan error. Input diletakkan sebagai children dengan id yang sama.
// Label juga diberi id `${id}-label` untuk kontrol khusus (PilihAlat, PilihTanggal)
// yang menyusun namanya lewat aria-labelledby.
import { kelas } from '../services/kelas.js';

export default function FieldForm({ id, label, error, bantuan, children }) {
  return (
    <div className={kelas('field', error && 'salah')}>
      <label id={`${id}-label`} htmlFor={id}>
        {label}
      </label>
      {children}
      {error ? (
        <p id={`${id}-error`} className="pesan-error">
          {error}
        </p>
      ) : (
        bantuan && (
          <p id={`${id}-bantuan`} className="bantuan">
            {bantuan}
          </p>
        )
      )}
    </div>
  );
}
