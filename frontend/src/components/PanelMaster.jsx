// Daftar + tambah + ubah + hapus untuk data master sederhana (kategori, laboratorium).
import { useState } from 'react';
import { api, errorPerField } from '../services/api.js';
import { kelas } from '../services/kelas.js';
import { useMuat } from '../hooks/useMuat.js';
import KeadaanMuat from './KeadaanMuat.jsx';
import Ikon from './Ikon.jsx';

// - endpoint: mis. '/kategori'
// - namaData: mis. 'kategori'
// - kolom: [{ nama, label, min, max }]
export default function PanelMaster({ endpoint, namaData, kolom, ikon = 'tag' }) {
  const { data, memuat, error, muat } = useMuat(() => api(endpoint));

  // Ambil hanya kolom yang dikelola: { nama: '…', lokasi: '…' }
  const isiKolom = (ambil) => Object.fromEntries(kolom.map((k) => [k.nama, ambil(k.nama)]));

  const [formBaru, setFormBaru] = useState(() => isiKolom(() => ''));
  const [errorBaru, setErrorBaru] = useState({});
  const [idUbah, setIdUbah] = useState(null); // baris yang sedang diubah
  const [formUbah, setFormUbah] = useState({});
  const [errorUbah, setErrorUbah] = useState({});
  const [mengirim, setMengirim] = useState(false);
  const [errorAksi, setErrorAksi] = useState('');
  const [pesan, setPesan] = useState('');

  function validasi(isi) {
    const salah = {};
    for (const k of kolom) {
      const nilai = isi[k.nama];
      if (!nilai) salah[k.nama] = `${k.label} wajib diisi.`;
      else if (nilai.length < k.min) salah[k.nama] = `${k.label} minimal ${k.min} karakter.`;
      else if (nilai.length > k.max) salah[k.nama] = `${k.label} maksimal ${k.max} karakter.`;
    }
    return salah;
  }

  async function kirim(method, path, form, setErrors, setelahBerhasil) {
    setPesan('');
    setErrorAksi('');
    const isi = isiKolom((nama) => form[nama].trim());
    const salah = validasi(isi);
    setErrors(salah);
    if (Object.keys(salah).length > 0) return;

    setMengirim(true);
    try {
      const { data: hasil } = await api(path, { method, body: isi });
      setelahBerhasil(hasil);
      await muat();
    } catch (err) {
      const perField = errorPerField(err);
      if (Object.keys(perField).length > 0) setErrors(perField);
      else setErrorAksi(err.message);
    } finally {
      setMengirim(false);
    }
  }

  function tambah(e) {
    e.preventDefault();
    kirim('POST', endpoint, formBaru, setErrorBaru, (hasil) => {
      setPesan(`${namaData} "${hasil.nama}" ditambahkan.`);
      setFormBaru(isiKolom(() => ''));
    });
  }

  function mulaiUbah(item) {
    setIdUbah(item.id);
    setFormUbah(isiKolom((nama) => item[nama]));
    setErrorUbah({});
  }

  function simpanUbah() {
    kirim('PUT', `${endpoint}/${idUbah}`, formUbah, setErrorUbah, (hasil) => {
      setPesan(`${namaData} "${hasil.nama}" diperbarui.`);
      setIdUbah(null);
    });
  }

  async function hapus(item) {
    if (!window.confirm(`Hapus ${namaData} "${item.nama}"?`)) return;
    setPesan('');
    setErrorAksi('');
    try {
      await api(`${endpoint}/${item.id}`, { method: 'DELETE' });
      setPesan(`${namaData} "${item.nama}" dihapus.`);
      await muat();
    } catch (err) {
      setErrorAksi(
        err.kode === 'DATA_MASIH_DIPAKAI'
          ? `${namaData} "${item.nama}" masih dipakai oleh ${item._count?.alat ?? 'beberapa'} alat sehingga tidak bisa dihapus.`
          : err.message,
      );
    }
  }

  function barisTampil(item) {
    return (
      <>
        {kolom.map((k, i) => (
          <td key={k.nama} data-label={k.label}>
            {i === 0 ? (
              <span className="sel-orang">
                <span className="ikon-judul mini">
                  <Ikon nama={ikon} ukuran={16} />
                </span>
                <strong>{item[k.nama]}</strong>
              </span>
            ) : (
              item[k.nama]
            )}
          </td>
        ))}
        <td data-label="Jumlah alat">
          <span className="badge badge-netral">{item._count?.alat ?? 0} alat</span>
        </td>
        <td data-label="Aksi" className="sel-aksi">
          <div className="grup-tombol">
            <button
              type="button"
              className="tombol tombol-sekunder tombol-kecil"
              aria-label={`Ubah ${item.nama}`}
              onClick={() => mulaiUbah(item)}
            >
              <Ikon nama="ubah" ukuran={16} />
              Ubah
            </button>
            <button
              type="button"
              className="tombol tombol-bahaya-lembut tombol-kecil"
              aria-label={`Hapus ${item.nama}`}
              onClick={() => hapus(item)}
            >
              <Ikon nama="hapus" ukuran={16} />
              Hapus
            </button>
          </div>
        </td>
      </>
    );
  }

  function barisUbah(item) {
    return (
      <>
        {kolom.map((k) => (
          <td key={k.nama} data-label={k.label}>
            <label className="sr-only" htmlFor={`${namaData}-ubah-${k.nama}`}>
              {k.label}
            </label>
            <input
              id={`${namaData}-ubah-${k.nama}`}
              value={formUbah[k.nama]}
              onChange={(e) => setFormUbah({ ...formUbah, [k.nama]: e.target.value })}
              className={kelas('input', errorUbah[k.nama] && 'salah')}
              maxLength={k.max}
            />
            {errorUbah[k.nama] && <p className="pesan-error">{errorUbah[k.nama]}</p>}
          </td>
        ))}
        <td data-label="Jumlah alat">
          <span className="badge badge-netral">{item._count?.alat ?? 0} alat</span>
        </td>
        <td data-label="Aksi" className="sel-aksi">
          <div className="grup-tombol">
            <button type="button" className="tombol tombol-kecil" disabled={mengirim} onClick={simpanUbah}>
              <Ikon nama="centang" ukuran={16} />
              Simpan
            </button>
            <button type="button" className="tombol tombol-sekunder tombol-kecil" onClick={() => setIdUbah(null)}>
              Batal
            </button>
          </div>
        </td>
      </>
    );
  }

  return (
    <div className="tata-master">
      <form className="kartu form form-samping" noValidate onSubmit={tambah}>
        <div className="kepala-kartu-kecil">
          <span className="ikon-judul kecil">
            <Ikon nama="tambah" ukuran={20} />
          </span>
          <h2>Tambah {namaData}</h2>
        </div>
        {kolom.map((k) => (
          <div key={k.nama} className={kelas('field', errorBaru[k.nama] && 'salah')}>
            <label htmlFor={`${namaData}-baru-${k.nama}`}>{k.label}</label>
            <input
              id={`${namaData}-baru-${k.nama}`}
              value={formBaru[k.nama]}
              onChange={(e) => setFormBaru({ ...formBaru, [k.nama]: e.target.value })}
              maxLength={k.max}
              aria-invalid={Boolean(errorBaru[k.nama])}
            />
            {errorBaru[k.nama] && <p className="pesan-error">{errorBaru[k.nama]}</p>}
          </div>
        ))}
        <button type="submit" className="tombol" disabled={mengirim}>
          <Ikon nama="tambah" ukuran={18} />
          Tambah {namaData}
        </button>
      </form>

      <section className="tumpuk" aria-label={`Daftar ${namaData}`}>
        {pesan && (
          <p className="pesan pesan-sukses" role="status">
            {pesan}
          </p>
        )}
        {errorAksi && (
          <p className="pesan pesan-gagal" role="alert">
            {errorAksi}
          </p>
        )}

        <KeadaanMuat
          memuat={memuat && !data}
          error={error}
          kosong={data?.length === 0}
          pesanKosong={`Belum ada ${namaData}.`}
          ikonKosong={ikon}
          onCobaLagi={muat}
        >
          <div className="bungkus-tabel">
            <table className="tabel responsif">
              <thead>
                <tr>
                  {kolom.map((k) => (
                    <th key={k.nama} scope="col">
                      {k.label}
                    </th>
                  ))}
                  <th scope="col">Jumlah alat</th>
                  <th scope="col">
                    <span className="sr-only">Aksi</span>
                  </th>
                </tr>
              </thead>
              <tbody>
                {(data ?? []).map((item) => (
                  <tr key={item.id} className={kelas(idUbah === item.id && 'baris-ubah')}>
                    {idUbah === item.id ? barisUbah(item) : barisTampil(item)}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </KeadaanMuat>
      </section>
    </div>
  );
}
