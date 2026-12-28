// Empat keadaan data (Materi 12): memuat -> error -> kosong -> data (children).
// children tetap dievaluasi walau belum ditampilkan, jadi pemanggil harus aman saat data masih null.
import Ikon from './Ikon.jsx';

export default function KeadaanMuat({
  memuat = false,
  error = null,
  kosong = false,
  pesanKosong = 'Belum ada data.',
  ikonKosong = 'kotak',
  aksiKosong = null, // tombol tambahan di bawah pesan kosong
  onCobaLagi,
  children,
}) {
  if (memuat) {
    return (
      <div className="keadaan" role="status" aria-live="polite">
        <span className="pemutar" aria-hidden="true"></span>
        <p>Memuat data…</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="keadaan keadaan-error" role="alert">
        <span className="ikon-keadaan">
          <Ikon nama="peringatan" ukuran={28} />
        </span>
        <p className="judul-keadaan">Data gagal dimuat</p>
        <p>{error.status === 0 ? 'Tidak dapat terhubung ke server. Periksa koneksi Anda.' : error.message}</p>
        <button type="button" className="tombol tombol-sekunder" onClick={() => onCobaLagi()}>
          <Ikon nama="ulang" ukuran={18} />
          Coba lagi
        </button>
      </div>
    );
  }

  if (kosong) {
    return (
      <div className="keadaan">
        <span className="ikon-keadaan">
          <Ikon nama={ikonKosong} ukuran={28} />
        </span>
        <p>{pesanKosong}</p>
        {aksiKosong}
      </div>
    );
  }

  return children;
}
