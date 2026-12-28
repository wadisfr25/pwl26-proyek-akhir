// Dropdown pemilihan alat: PilihOpsi dengan gambar, kode, kategori, dan sisa stok.
import PilihOpsi from './PilihOpsi.jsx';
import GambarAlat from './GambarAlat.jsx';

// daftarAlat: data dari GET /alat. nilai: id alat terpilih, '' jika belum ada
export default function PilihAlat({ id, nilai, onUbah, daftarAlat, invalid }) {
  const opsi = daftarAlat.map((a) => ({
    nilai: a.id,
    label: a.nama,
    kataKunci: [a.kode, a.kategori?.nama, a.laboratorium?.nama].join(' '),
    alat: a,
  }));

  return (
    <PilihOpsi
      id={id}
      nilai={nilai}
      onUbah={onUbah}
      opsi={opsi}
      invalid={invalid}
      besar
      bisaCari
      placeholder="Pilih alat"
      labelCari="Cari alat"
      placeholderCari="Cari nama, kode, atau kategori…"
      pesanKosong="Semua alat yang tersedia sudah dipilih."
      tampilNilai={({ alat }) => (
        <>
          <GambarAlat alat={alat} ukuran="mini" />
          <span className="pemicu-teks">
            <span className="pemicu-utama">{alat.nama}</span>
            <span className="pemicu-sub">
              {alat.kode} · sisa {alat.stokTersedia}
            </span>
          </span>
        </>
      )}
      tampilOpsi={({ alat }) => (
        <>
          <GambarAlat alat={alat} ukuran="mini" />
          <span className="opsi-teks">
            <span className="opsi-nama">{alat.nama}</span>
            <span className="opsi-meta">
              {alat.kode} · {alat.kategori?.nama} · {alat.laboratorium?.nama}
            </span>
          </span>
          <span className="badge badge-tersedia">sisa {alat.stokTersedia}</span>
        </>
      )}
    />
  );
}
