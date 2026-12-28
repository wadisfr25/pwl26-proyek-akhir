// Dipakai untuk /kelola/alat/baru dan /kelola/alat/:id/ubah
import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router';
import { api, errorPerField } from '../services/api.js';
import { useMuat } from '../hooks/useMuat.js';
import KeadaanMuat from '../components/KeadaanMuat.jsx';
import FormAlat from '../components/FormAlat.jsx';
import KepalaHalaman from '../components/KepalaHalaman.jsx';

export default function FormAlatPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const modeUbah = Boolean(id);

  const { data, memuat, error, muat } = useMuat(async () => {
    const [kategori, laboratorium, alat] = await Promise.all([
      api('/kategori'),
      api('/laboratorium'),
      modeUbah ? api(`/alat/${id}`) : null,
    ]);
    return { data: { kategori: kategori.data, laboratorium: laboratorium.data, alat: alat?.data ?? null } };
  });

  const [errorUmum, setErrorUmum] = useState('');
  const [mengirim, setMengirim] = useState(false);

  // Mengembalikan error per field supaya FormAlat menampilkannya di bawah isian yang salah
  async function simpan(isi) {
    setErrorUmum('');
    setMengirim(true);
    try {
      const { data: alat } = await api(modeUbah ? `/alat/${id}` : '/alat', {
        method: modeUbah ? 'PUT' : 'POST',
        body: isi,
      });
      navigate(`/kelola/alat?${new URLSearchParams({ disimpan: alat.kode })}`);
      return null;
    } catch (err) {
      setErrorUmum(err.message);
      return errorPerField(err);
    } finally {
      setMengirim(false);
    }
  }

  return (
    <>
      <KepalaHalaman
        judul={modeUbah ? 'Ubah alat' : 'Tambah alat'}
        ikon={modeUbah ? 'ubah' : 'tambah'}
        deskripsi={
          modeUbah
            ? 'Perbarui data dan stok alat. Unit yang sedang dipinjam tetap dihitung.'
            : 'Daftarkan alat baru agar bisa dipinjam mahasiswa.'
        }
        kembali={{ to: '/kelola/alat', label: 'Kembali ke kelola alat' }}
      />

      {errorUmum && (
        <p className="pesan pesan-gagal" role="alert">
          {errorUmum}
        </p>
      )}

      <KeadaanMuat memuat={memuat} error={error} onCobaLagi={muat}>
        {data?.kategori.length === 0 && (
          <p className="pesan pesan-info">
            Belum ada kategori. <Link to="/kelola/master">Tambahkan kategori dulu</Link>.
          </p>
        )}
        {data && (
          <FormAlat
            nilaiAwal={data.alat}
            kategori={data.kategori}
            laboratorium={data.laboratorium}
            mengirim={mengirim}
            onKirim={simpan}
            onBatal={() => navigate('/kelola/alat')}
          />
        )}
      </KeadaanMuat>
    </>
  );
}
