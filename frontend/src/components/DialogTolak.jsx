import { useEffect, useRef, useState } from 'react';
import { errorPerField } from '../services/api.js';
import { kelas } from '../services/kelas.js';
import Ikon from './Ikon.jsx';

// idPeminjaman null = dialog tertutup
export default function DialogTolak({ idPeminjaman, mengirim, error, onTutup, onKirim }) {
  const dialog = useRef(null);
  const terbuka = idPeminjaman !== null;

  useEffect(() => {
    if (terbuka && !dialog.current.open) dialog.current.showModal();
    if (!terbuka && dialog.current.open) dialog.current.close();
  }, [terbuka]);

  return (
    <dialog
      ref={dialog}
      className="dialog"
      aria-labelledby="judul-tolak"
      onCancel={(e) => {
        e.preventDefault(); // tombol Esc: ditutup lewat state, bukan langsung oleh browser
        onTutup();
      }}
    >
      {/* Form dibuat baru setiap dialog dibuka, jadi isiannya selalu mulai kosong */}
      {terbuka && (
        <FormTolak
          idPeminjaman={idPeminjaman}
          mengirim={mengirim}
          error={error}
          onTutup={onTutup}
          onKirim={onKirim}
        />
      )}
    </dialog>
  );
}

function FormTolak({ idPeminjaman, mengirim, error, onTutup, onKirim }) {
  const [catatan, setCatatan] = useState('');
  const [errorKlien, setErrorKlien] = useState('');

  const pesanError = errorKlien || (error ? (errorPerField(error).catatanLaboran ?? error.message) : '');

  function kirim(e) {
    e.preventDefault();
    const isi = catatan.trim();
    if (isi.length < 5) {
      setErrorKlien('Tuliskan alasan penolakan minimal 5 karakter.');
      return;
    }
    setErrorKlien('');
    onKirim(isi);
  }

  return (
    <form noValidate onSubmit={kirim}>
      <div className="kepala-dialog">
        <span className="ikon-dialog ikon-dialog-bahaya">
          <Ikon nama="silang" ukuran={22} />
        </span>
        <div>
          <h2 id="judul-tolak">Tolak peminjaman #{idPeminjaman}</h2>
          <p className="teks-lemah">Stok alat tidak berubah. Mahasiswa akan melihat alasan yang Anda tulis.</p>
        </div>
      </div>
      <div className={kelas('field', pesanError && 'salah')}>
        <label htmlFor="catatan-tolak">Alasan penolakan</label>
        <textarea
          id="catatan-tolak"
          value={catatan}
          onChange={(e) => setCatatan(e.target.value)}
          rows={3}
          maxLength={255}
          aria-invalid={Boolean(pesanError)}
          aria-describedby="catatan-tolak-info"
        />
        <p id="catatan-tolak-info" className={pesanError ? 'pesan-error' : 'bantuan'}>
          {pesanError || 'Minimal 5 karakter, mis. "Alat sedang dipakai praktikum".'}
        </p>
      </div>
      <div className="aksi-form">
        <button type="button" className="tombol tombol-sekunder" onClick={onTutup}>
          Batal
        </button>
        <button type="submit" className="tombol tombol-bahaya" disabled={mengirim}>
          <Ikon nama="silang" ukuran={18} />
          {mengirim ? 'Mengirim…' : 'Tolak peminjaman'}
        </button>
      </div>
    </form>
  );
}
