// Form utama: ajukan peminjaman beberapa alat sekaligus.
// Validasi dua lapis: di browser (cepat) dan di API dengan Joi (penentu akhir).
import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router';
import { api, errorPerField } from '../services/api.js';
import { useMuat } from '../hooks/useMuat.js';
import { useQueryUrl } from '../hooks/useQueryUrl.js';
import { hariIni, geserHari, selisihHari, formatTanggal } from '../services/format.js';
import KeadaanMuat from '../components/KeadaanMuat.jsx';
import FieldForm from '../components/FieldForm.jsx';
import PilihAlat from '../components/PilihAlat.jsx';
import PilihTanggal from '../components/PilihTanggal.jsx';
import KepalaHalaman from '../components/KepalaHalaman.jsx';
import GambarAlat from '../components/GambarAlat.jsx';
import Ikon from '../components/Ikon.jsx';

const MAKS_ITEM = 10;
const MAKS_JUMLAH = 10;
const MAKS_HARI = 14;
const DURASI_CEPAT = [1, 3, 7, 14];

const BARIS_KOSONG = { alatId: '', jumlah: 1 };

function validasi(form, alatById) {
  const salah = {};
  const terpilih = form.items.filter((it) => it.alatId !== '');
  if (terpilih.length === 0) salah.items = 'Pilih minimal satu alat.';

  form.items.forEach((it, i) => {
    if (it.alatId === '') {
      if (terpilih.length > 0) salah[`items.${i}.alatId`] = 'Pilih alat atau hapus baris ini.';
      return;
    }
    const alat = alatById.get(it.alatId);
    const jumlah = Number(it.jumlah);
    if (it.jumlah === '' || !Number.isInteger(jumlah) || jumlah < 1) {
      salah[`items.${i}.jumlah`] = 'Jumlah minimal 1.';
    } else if (alat && jumlah > alat.stokTersedia) {
      salah[`items.${i}.jumlah`] = `Jumlah melebihi stok tersedia (sisa ${alat.stokTersedia}).`;
    } else if (jumlah > MAKS_JUMLAH) {
      salah[`items.${i}.jumlah`] = `Jumlah maksimal ${MAKS_JUMLAH} per alat.`;
    }
  });

  const { tanggalPinjam, tanggalRencanaKembali } = form;
  if (!tanggalPinjam) salah.tanggalPinjam = 'Tanggal pinjam wajib diisi.';
  else if (tanggalPinjam < hariIni()) salah.tanggalPinjam = 'Tanggal pinjam tidak boleh di masa lalu.';

  if (!tanggalRencanaKembali) {
    salah.tanggalRencanaKembali = 'Tanggal kembali wajib diisi.';
  } else if (tanggalPinjam && tanggalRencanaKembali < tanggalPinjam) {
    salah.tanggalRencanaKembali = 'Tanggal kembali tidak boleh sebelum tanggal pinjam.';
  } else if (tanggalPinjam && selisihHari(tanggalPinjam, tanggalRencanaKembali) > MAKS_HARI) {
    salah.tanggalRencanaKembali = `Lama pinjam maksimal ${MAKS_HARI} hari.`;
  }

  const keperluan = form.keperluan.trim();
  if (keperluan.length < 10) salah.keperluan = 'Jelaskan keperluan minimal 10 karakter.';
  else if (keperluan.length > 255) salah.keperluan = 'Keperluan maksimal 255 karakter.';

  return salah;
}

export default function AjukanPinjamPage() {
  const { query } = useQueryUrl();
  const navigate = useNavigate();

  const daftarAlat = useMuat(() => api('/alat', { query: { tersedia: 'true', ukuran: 100, urutkan: 'nama' } }));
  const semuaAlat = daftarAlat.data ?? [];
  const alatById = new Map(semuaAlat.map((a) => [a.id, a]));

  const [form, setForm] = useState(() => ({
    items: [BARIS_KOSONG],
    tanggalPinjam: hariIni(),
    tanggalRencanaKembali: geserHari(hariIni(), 3),
    keperluan: '',
  }));
  const [errors, setErrors] = useState({});
  const [errorUmum, setErrorUmum] = useState('');
  const [mengirim, setMengirim] = useState(false);

  const ubahForm = (perubahan) => setForm((lama) => ({ ...lama, ...perubahan }));

  function ubahItem(indeks, perubahan) {
    setForm((lama) => ({
      ...lama,
      items: lama.items.map((it, i) => (i === indeks ? { ...it, ...perubahan } : it)),
    }));
  }

  // Datang dari tombol "Pinjam" di katalog (?alat=ID): alat itu langsung terpilih, sekali saja
  const idDariKatalog = Number(query.alat);
  const sudahDipilihkan = useRef(false);
  useEffect(() => {
    if (!daftarAlat.data || sudahDipilihkan.current) return;
    sudahDipilihkan.current = true;
    if (daftarAlat.data.some((a) => a.id === idDariKatalog)) ubahItem(0, { alatId: idDariKatalog });
  }, [daftarAlat.data, idDariKatalog]);

  function tambahBaris() {
    if (form.items.length < MAKS_ITEM) ubahForm({ items: [...form.items, BARIS_KOSONG] });
  }

  function hapusBaris(indeks) {
    ubahForm({ items: form.items.filter((_, i) => i !== indeks) });
    setErrors({}); // nomor baris berubah, jadi pesan lama tidak lagi cocok
  }

  // Alat yang sudah dipilih di baris lain tidak ditawarkan lagi
  function opsiUntukBaris(indeks) {
    const dipakai = new Set(form.items.filter((_, i) => i !== indeks).map((it) => it.alatId));
    return semuaAlat.filter((a) => !dipakai.has(a.id));
  }

  // Lama pinjam (hari) = selisih tanggal kembali dan tanggal pinjam
  const { tanggalPinjam, tanggalRencanaKembali } = form;
  const lamaPinjam = selisihHari(tanggalPinjam, tanggalRencanaKembali);
  const teksLamaPinjam =
    lamaPinjam === 0
      ? 'Lama pinjam: kembali di hari yang sama.'
      : `Lama pinjam: ${lamaPinjam} hari (maksimal ${MAKS_HARI}).`;

  // Tanggal pinjam digeser: tanggal kembali ikut bergeser supaya lama pinjam tetap
  function ubahTanggalPinjam(baru) {
    ubahForm({ tanggalPinjam: baru, tanggalRencanaKembali: geserHari(baru, lamaPinjam) });
  }

  function aturLamaPinjam(n) {
    ubahForm({ tanggalRencanaKembali: geserHari(tanggalPinjam, n) });
    setErrors((lama) => ({ ...lama, tanggalRencanaKembali: undefined }));
  }

  // Ringkasan di samping form
  const ringkasan = form.items
    .map((it) => ({ alat: alatById.get(it.alatId), jumlah: Number(it.jumlah) || 0 }))
    .filter((x) => x.alat);
  const totalUnit = ringkasan.reduce((n, x) => n + x.jumlah, 0);

  async function kirim(e) {
    e.preventDefault();
    setErrorUmum('');
    const salah = validasi(form, alatById);
    setErrors(salah);
    if (Object.keys(salah).length > 0) {
      setErrorUmum('Periksa kembali isian yang ditandai merah.');
      return;
    }

    setMengirim(true);
    try {
      const { data } = await api('/peminjaman', {
        method: 'POST',
        body: {
          keperluan: form.keperluan.trim(),
          tanggalPinjam,
          tanggalRencanaKembali,
          items: form.items.map((it) => ({ alatId: it.alatId, jumlah: Number(it.jumlah) })),
        },
      });
      navigate(`/peminjaman/${data.id}?baru=1`);
    } catch (err) {
      setErrors(errorPerField(err)); // 422 dipetakan ke field yang sama
      setErrorUmum(err.message); // 409 STOK_TIDAK_CUKUP tampil di atas form
      if (err.kode === 'STOK_TIDAK_CUKUP') daftarAlat.muat(); // perbarui sisa stok
    } finally {
      setMengirim(false);
    }
  }

  function barisAlat(item, i) {
    const errorAlat = errors[`items.${i}.alatId`];
    const errorJumlah = errors[`items.${i}.jumlah`];
    const stok = alatById.get(item.alatId)?.stokTersedia ?? MAKS_JUMLAH;

    return (
      <div key={i} className="baris-item">
        <FieldForm id={`alat-${i}`} label={`Alat ke-${i + 1}`} error={errorAlat || errors[`items.${i}`]}>
          <PilihAlat
            id={`alat-${i}`}
            nilai={item.alatId}
            onUbah={(alatId) => ubahItem(i, { alatId })}
            daftarAlat={opsiUntukBaris(i)}
            invalid={Boolean(errorAlat)}
          />
        </FieldForm>
        {/* Label tampil singkat; nama lengkap untuk pembaca layar lewat aria-label */}
        <FieldForm id={`jumlah-${i}`} label="Jumlah" error={errorJumlah}>
          <input
            id={`jumlah-${i}`}
            value={item.jumlah}
            onChange={(e) => ubahItem(i, { jumlah: e.target.value })}
            aria-label={`Jumlah alat ke-${i + 1}`}
            type="number"
            min="1"
            max={Math.min(MAKS_JUMLAH, stok)}
            step="1"
            inputMode="numeric"
            aria-invalid={Boolean(errorJumlah)}
          />
        </FieldForm>
        {form.items.length > 1 && (
          <button
            type="button"
            className="tombol tombol-bahaya-lembut tombol-ikon-teks"
            aria-label={`Hapus alat ke-${i + 1}`}
            onClick={() => hapusBaris(i)}
          >
            <Ikon nama="hapus" ukuran={18} />
            <span className="teks-hp">Hapus</span>
          </button>
        )}
      </div>
    );
  }

  return (
    <>
      <KepalaHalaman
        judul="Ajukan peminjaman"
        ikon="ajukan"
        deskripsi="Pilih alat, tentukan tanggal, lalu jelaskan keperluannya. Laboran akan memeriksa pengajuan Anda."
      >
        <Link to="/alat" className="tombol tombol-sekunder">
          <Ikon nama="katalog" ukuran={18} />
          Lihat katalog
        </Link>
      </KepalaHalaman>

      {errorUmum && (
        <p className="pesan pesan-gagal" role="alert">
          {errorUmum}
        </p>
      )}

      <KeadaanMuat
        memuat={daftarAlat.memuat && !daftarAlat.data}
        error={daftarAlat.error}
        kosong={daftarAlat.data?.length === 0}
        pesanKosong="Saat ini tidak ada alat yang tersedia untuk dipinjam."
        onCobaLagi={daftarAlat.muat}
      >
        <form className="tata-ajukan" noValidate onSubmit={kirim}>
          <div className="tumpuk">
            <section className="kartu bagian-form">
              <fieldset className="fieldset-polos tumpuk">
                <legend className="judul-bagian">
                  <span className="nomor-bagian" aria-hidden="true">
                    1
                  </span>
                  <span>
                    <strong>Alat yang dipinjam</strong>
                    <small>
                      Maksimal {MAKS_ITEM} jenis alat, masing-masing {MAKS_JUMLAH} unit.
                    </small>
                  </span>
                </legend>
                {errors.items && (
                  <p className="pesan-error" role="alert">
                    {errors.items}
                  </p>
                )}

                {form.items.map(barisAlat)}

                {form.items.length < MAKS_ITEM && (
                  <button type="button" className="tombol-tambah-baris" onClick={tambahBaris}>
                    <Ikon nama="tambah" ukuran={18} />
                    Tambah alat
                  </button>
                )}
              </fieldset>
            </section>

            <section className="kartu bagian-form">
              <h2 className="judul-bagian">
                <span className="nomor-bagian" aria-hidden="true">
                  2
                </span>
                <span>
                  <strong>Waktu peminjaman</strong>
                  <small>Lama pinjam maksimal {MAKS_HARI} hari.</small>
                </span>
              </h2>
              <div className="dua-field">
                <FieldForm id="tanggalPinjam" label="Tanggal pinjam" error={errors.tanggalPinjam}>
                  <PilihTanggal
                    id="tanggalPinjam"
                    nilai={tanggalPinjam}
                    onUbah={ubahTanggalPinjam}
                    min={hariIni()}
                    rentang={[tanggalPinjam, tanggalRencanaKembali]}
                    judul="Pilih tanggal pinjam"
                    invalid={Boolean(errors.tanggalPinjam)}
                  />
                </FieldForm>
                <FieldForm
                  id="tanggalRencanaKembali"
                  label="Tanggal rencana kembali"
                  error={errors.tanggalRencanaKembali}
                  bantuan={teksLamaPinjam}
                >
                  <PilihTanggal
                    id="tanggalRencanaKembali"
                    nilai={tanggalRencanaKembali}
                    onUbah={(tanggal) => ubahForm({ tanggalRencanaKembali: tanggal })}
                    min={tanggalPinjam}
                    max={geserHari(tanggalPinjam, MAKS_HARI)}
                    rentang={[tanggalPinjam, tanggalRencanaKembali]}
                    judul="Pilih tanggal rencana kembali"
                    invalid={Boolean(errors.tanggalRencanaKembali)}
                  />
                  <div className="grup-chip" role="group" aria-label="Pilih cepat lama pinjam">
                    {DURASI_CEPAT.map((n) => (
                      <button
                        key={n}
                        type="button"
                        className="chip"
                        aria-pressed={lamaPinjam === n}
                        onClick={() => aturLamaPinjam(n)}
                      >
                        {n} hari
                      </button>
                    ))}
                  </div>
                </FieldForm>
              </div>
            </section>

            <section className="kartu bagian-form">
              <h2 className="judul-bagian">
                <span className="nomor-bagian" aria-hidden="true">
                  3
                </span>
                <span>
                  <strong>Untuk apa alat ini dipinjam?</strong>
                  <small>Laboran memakai keterangan ini untuk menyetujui pengajuan.</small>
                </span>
              </h2>
              <FieldForm
                id="keperluan"
                label="Keperluan"
                error={errors.keperluan}
                bantuan={`${form.keperluan.trim().length}/255 karakter, minimal 10.`}
              >
                <textarea
                  id="keperluan"
                  value={form.keperluan}
                  onChange={(e) => ubahForm({ keperluan: e.target.value })}
                  rows={4}
                  maxLength={255}
                  placeholder="mis. Praktikum Jaringan Komputer modul routing"
                  aria-invalid={Boolean(errors.keperluan)}
                />
              </FieldForm>
            </section>
          </div>

          <aside className="kartu ringkasan" aria-labelledby="judul-ringkasan">
            <h2 id="judul-ringkasan" className="judul-kecil">
              Ringkasan pengajuan
            </h2>
            {ringkasan.length > 0 ? (
              <ul className="daftar-ringkasan">
                {ringkasan.map((x) => (
                  <li key={x.alat.id}>
                    <GambarAlat alat={x.alat} ukuran="mini" />
                    <span className="opsi-teks">
                      <span className="opsi-nama">{x.alat.nama}</span>
                      <span className="opsi-meta">{x.alat.kode}</span>
                    </span>
                    <strong className="jumlah-ringkasan">×{x.jumlah}</strong>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="ringkasan-kosong">
                <Ikon nama="kotak" ukuran={22} />
                Belum ada alat yang dipilih.
              </p>
            )}
            <dl className="ringkasan-data">
              <div>
                <dt>Total unit</dt>
                <dd>{totalUnit}</dd>
              </div>
              <div>
                <dt>Tanggal pinjam</dt>
                <dd>{formatTanggal(tanggalPinjam)}</dd>
              </div>
              <div>
                <dt>Rencana kembali</dt>
                <dd>{formatTanggal(tanggalRencanaKembali)}</dd>
              </div>
              <div>
                <dt>Lama pinjam</dt>
                <dd>{lamaPinjam === 0 ? 'Hari yang sama' : `${lamaPinjam} hari`}</dd>
              </div>
            </dl>
            <p className="catatan-kecil">
              <Ikon nama="info" ukuran={16} />
              Stok baru berkurang setelah laboran menyetujui pengajuan.
            </p>
            <div className="aksi-ringkasan">
              <button type="submit" className="tombol tombol-besar" disabled={mengirim}>
                <Ikon nama="kirim" ukuran={18} />
                {mengirim ? 'Mengirim…' : 'Kirim pengajuan'}
              </button>
              <Link to="/alat" className="tombol tombol-sekunder">
                Batal
              </Link>
            </div>
          </aside>
        </form>
      </KeadaanMuat>
    </>
  );
}
