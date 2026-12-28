import { useState } from 'react';
import FieldForm from './FieldForm.jsx';
import GambarAlat from './GambarAlat.jsx';
import PilihOpsi from './PilihOpsi.jsx';
import Ikon from './Ikon.jsx';
import { KONDISI_ALAT } from '../services/format.js';
import { fotoAlat } from '../services/gambar.js';

const OPSI_KONDISI = KONDISI_ALAT.map((k) => ({ nilai: k, label: k[0].toUpperCase() + k.slice(1) }));

// - nilaiAwal: data alat yang diubah, null = tambah baru
// - onKirim(data): menyimpan ke API; mengembalikan { namaField: pesan } jika API menolak (422/409)
export default function FormAlat({ nilaiAwal, kategori, laboratorium, mengirim, onKirim, onBatal }) {
  const [form, setForm] = useState({
    kode: nilaiAwal?.kode ?? '',
    nama: nilaiAwal?.nama ?? '',
    deskripsi: nilaiAwal?.deskripsi ?? '',
    stokTotal: nilaiAwal?.stokTotal ?? 1,
    kondisi: nilaiAwal?.kondisi ?? 'baik',
    kategoriId: nilaiAwal?.kategoriId ?? '',
    laboratoriumId: nilaiAwal?.laboratoriumId ?? '',
  });
  const [errors, setErrors] = useState({});

  const ubah = (nama, nilai) => setForm((lama) => ({ ...lama, [nama]: nilai }));

  // Unit yang sedang dipinjam: stok total tidak boleh di bawah angka ini
  const stokDipinjam = nilaiAwal ? nilaiAwal.stokTotal - nilaiAwal.stokTersedia : 0;

  // Pratinjau gambar mengikuti kode dan kategori yang sedang diisi
  const kodeRapi = form.kode.trim().toUpperCase();
  const pratinjau = {
    kode: kodeRapi,
    nama: form.nama.trim() || 'alat baru',
    kategori: { nama: kategori.find((k) => k.id === form.kategoriId)?.nama ?? '' },
  };

  function validasi() {
    const salah = {};
    const kode = form.kode.trim();
    const nama = form.nama.trim();
    const stok = Number(form.stokTotal);

    if (!kode) salah.kode = 'Kode wajib diisi.';
    else if (!/^[A-Za-z0-9-]{3,20}$/.test(kode)) salah.kode = 'Kode 3–20 karakter: huruf, angka, atau tanda minus.';

    if (nama.length < 3) salah.nama = 'Nama minimal 3 karakter.';
    else if (nama.length > 100) salah.nama = 'Nama maksimal 100 karakter.';

    if (form.stokTotal === '' || !Number.isInteger(stok) || stok < 0 || stok > 10000) {
      salah.stokTotal = 'Stok total harus bilangan bulat 0–10.000.';
    } else if (stok < stokDipinjam) {
      salah.stokTotal = `Stok total minimal ${stokDipinjam} karena ${stokDipinjam} unit sedang dipinjam.`;
    }

    if (!form.kategoriId) salah.kategoriId = 'Pilih kategori.';
    if (!form.laboratoriumId) salah.laboratoriumId = 'Pilih laboratorium.';
    if (form.deskripsi.length > 2000) salah.deskripsi = 'Deskripsi maksimal 2000 karakter.';

    return salah;
  }

  async function kirim(e) {
    e.preventDefault();
    const salah = validasi();
    setErrors(salah);
    if (Object.keys(salah).length > 0) return;

    const errorServer = await onKirim({
      kode: kodeRapi,
      nama: form.nama.trim(),
      deskripsi: form.deskripsi.trim() || null,
      stokTotal: Number(form.stokTotal),
      kondisi: form.kondisi,
      kategoriId: form.kategoriId,
      laboratoriumId: form.laboratoriumId,
    });
    if (errorServer) setErrors(errorServer); // ditampilkan di field yang sama
  }

  return (
    <form className="kartu form form-dua-kolom" noValidate onSubmit={kirim}>
      <FieldForm id="kode" label="Kode alat" error={errors.kode} bantuan="Contoh: JAR-006">
        <input
          id="kode"
          value={form.kode}
          onChange={(e) => ubah('kode', e.target.value)}
          maxLength={20}
          aria-invalid={Boolean(errors.kode)}
        />
      </FieldForm>

      <FieldForm id="nama" label="Nama alat" error={errors.nama}>
        <input
          id="nama"
          value={form.nama}
          onChange={(e) => ubah('nama', e.target.value)}
          maxLength={100}
          aria-invalid={Boolean(errors.nama)}
        />
      </FieldForm>

      <FieldForm id="kategoriId" label="Kategori" error={errors.kategoriId}>
        <PilihOpsi
          id="kategoriId"
          nilai={form.kategoriId}
          onUbah={(nilai) => ubah('kategoriId', nilai)}
          opsi={kategori.map((k) => ({ nilai: k.id, label: k.nama }))}
          placeholder="Pilih kategori"
          pesanKosong="Belum ada kategori."
          invalid={Boolean(errors.kategoriId)}
        />
      </FieldForm>

      <FieldForm id="laboratoriumId" label="Laboratorium" error={errors.laboratoriumId}>
        <PilihOpsi
          id="laboratoriumId"
          nilai={form.laboratoriumId}
          onUbah={(nilai) => ubah('laboratoriumId', nilai)}
          opsi={laboratorium.map((l) => ({ nilai: l.id, label: l.nama, keterangan: l.lokasi }))}
          placeholder="Pilih laboratorium"
          pesanKosong="Belum ada laboratorium."
          invalid={Boolean(errors.laboratoriumId)}
        />
      </FieldForm>

      <FieldForm
        id="stokTotal"
        label="Stok total"
        error={errors.stokTotal}
        bantuan={
          nilaiAwal
            ? `Sedang dipinjam: ${stokDipinjam} unit. Stok tersedia ikut menyesuaikan.`
            : 'Stok tersedia awal sama dengan stok total.'
        }
      >
        <input
          id="stokTotal"
          value={form.stokTotal}
          onChange={(e) => ubah('stokTotal', e.target.value)}
          type="number"
          min="0"
          max="10000"
          step="1"
          inputMode="numeric"
          aria-invalid={Boolean(errors.stokTotal)}
        />
      </FieldForm>

      <FieldForm id="kondisi" label="Kondisi" error={errors.kondisi}>
        <PilihOpsi
          id="kondisi"
          nilai={form.kondisi}
          onUbah={(nilai) => ubah('kondisi', nilai)}
          opsi={OPSI_KONDISI}
        />
      </FieldForm>

      <div className="penuh">
        <FieldForm id="deskripsi" label="Deskripsi (opsional)" error={errors.deskripsi}>
          <textarea
            id="deskripsi"
            value={form.deskripsi}
            onChange={(e) => ubah('deskripsi', e.target.value)}
            rows={3}
            maxLength={2000}
          />
        </FieldForm>
      </div>

      <div className="pratinjau-gambar penuh">
        <GambarAlat alat={pratinjau} />
        <div>
          <p className="label">
            <Ikon nama="gambar" ukuran={18} /> Gambar alat
          </p>
          {fotoAlat(kodeRapi) ? (
            <p className="bantuan">Foto untuk kode {kodeRapi} ditemukan dan tampil di katalog.</p>
          ) : (
            <p className="bantuan">
              Belum ada foto{kodeRapi && ` untuk kode ${kodeRapi}`}, jadi dipakai ilustrasi kategori. Untuk memakai
              foto, simpan file di <code>frontend/src/assets/gambar/alat/</code> dengan nama{' '}
              <code>{kodeRapi || 'KODE'}.jpg</code> (atau .png/.webp).
            </p>
          )}
        </div>
      </div>

      <div className="aksi-form penuh">
        <button type="button" className="tombol tombol-sekunder" onClick={onBatal}>
          Batal
        </button>
        <button type="submit" className="tombol" disabled={mengirim}>
          <Ikon nama="centang" ukuran={18} />
          {mengirim ? 'Menyimpan…' : 'Simpan alat'}
        </button>
      </div>
    </form>
  );
}
